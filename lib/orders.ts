import "server-only";
import type Stripe from "stripe";
import { testCoupon } from "@/lib/essai";
import { euros } from "@/lib/format";
import { notifyAdmins, notifyOrder } from "@/lib/notify";
import { LabelRefused, cancelLabel, orderLabel, track, type Party, type Relay } from "@/lib/colis";
import { CHECK_DAYS, PARCEL_CHECK_DAYS, PARCEL_LOST_DAYS, SHIP_DAYS, cents, sellerFee, totals } from "@/lib/pricing";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import type { Order } from "@/types/database";

/** Colonnes réservées au serveur, en plus de celles que voient les membres. */
export type FullOrder = Order & {
  stripe_session_id: string | null; stripe_payment_intent_id: string | null; stripe_charge_id: string | null;
  stripe_transfer_id: string | null; stripe_refund_id: string | null; reminder_sent_at: string | null;
  recipient: { name: string; line1: string; line2: string | null; postal_code: string; city: string; phone: string | null; email: string | null } | null;
  label_id: string | null; label_at: string | null; label_cost: number | null;
};
export const orderHref = (id: string) => `/commandes/${id}`;
const now = () => new Date().toISOString();
const DAY = 86_400_000;
/** Marque « versement » d'une commande d'essai : rien n'est jamais envoyé. */
const NO_MONEY = "essai";

const tell = (o: FullOrder, to: string, n: Parameters<typeof notifyOrder>[1]) =>
  notifyOrder(to, o.is_test ? { ...n, subject: `[Essai] ${n.subject}`, title: `[Essai, sans argent] ${n.title}` } : n);

export async function loadOrder(id: string) {
  const { data } = await db.from("transactions").select("*").eq("id", id).in("type", ["listing", "gig"]).maybeSingle();
  return data as FullOrder | null;
}

/** Passe la commande d'un état à un autre. Un seul appel peut réussir : pas de double versement ni de double remboursement. */
async function move(id: string, from: string[], values: Record<string, unknown>) {
  const { data, error } = await db.from("transactions").update(values).eq("id", id).in("status", from).select("*").maybeSingle();
  if (error) throw new Error(`commande ${id} : ${error.message}`);
  return data as FullOrder | null;
}

const closeDispute = (id: string, status: string) =>
  db.from("disputes").update({ status, resolved_at: now() }).eq("transaction_id", id).eq("status", "open");

/** L'objet ou la demande redevient disponible. */
const reopen = (o: FullOrder) => o.type === "gig"
  ? db.from("gigs").update({ status: "open", worker_id: null }).eq("id", o.reference_id).eq("status", "in_progress")
  : db.from("listings").update({ status: "active" }).eq("id", o.reference_id).eq("status", "reserved");

/** Crée la commande et le formulaire de paiement Stripe affiché dans FIGO, aux couleurs du site. */
export async function startCheckout(o: {
  type: "listing" | "gig"; referenceId: string; buyerId: string; buyerEmail: string | null; sellerId: string;
  title: string; price: number; shipping: number; delivery: "hand" | "post" | "service"; test?: boolean;
  offerId?: string | null; parcel?: number | null; relay?: Relay | null;
}) {
  const t = totals(o.price, o.shipping);
  const coupon = o.test ? await testCoupon() : null;
  const { data: tx, error } = await db.from("transactions").insert({
    type: o.type, reference_id: o.referenceId, buyer_id: o.buyerId, seller_id: o.sellerId, title: o.title,
    amount: t.price, shipping: t.shipping, platform_fee: t.fee, delivery: o.delivery, status: "pending", is_test: !!coupon,
    seller_fee: sellerFee(t.price), offer_id: o.offerId ?? null, parcel_g: o.parcel ?? null, relay: o.relay ?? null,
  }).select("id").single();
  if (error || !tx) throw new Error("commande non créée");

  const line = (name: string, amount: number) => ({ quantity: 1, price_data: { currency: "eur", unit_amount: cents(amount), product_data: { name } } });
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    locale: "fr",
    allowed_payment_method_types: ["card"],
    client_reference_id: tx.id,
    customer_email: o.buyerEmail ?? undefined,
    line_items: [line(o.title, t.price), ...(t.shipping ? [line(o.relay ? "Livraison en point relais" : "Frais d'envoi", t.shipping)] : []), line("Protection acheteur FIGO", t.fee)],
    ...(coupon ? { discounts: [{ coupon }] } : {}),
    ...(o.delivery === "post" ? { shipping_address_collection: { allowed_countries: ["FR"] as const } } : {}),
    ...(o.parcel ? { phone_number_collection: { enabled: true } } : {}),
    metadata: { transaction_id: tx.id },
    payment_intent_data: { transfer_group: tx.id, metadata: { transaction_id: tx.id } },
    expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
    ui_mode: "embedded_page",
    redirect_on_completion: "never",
    branding_settings: { display_name: "FIGO", background_color: "#1a1c38", button_color: "#ffe14d", border_style: "rounded" },
  } as Stripe.Checkout.SessionCreateParams, { idempotencyKey: `checkout-${tx.id}` });
  if (coupon && session.amount_total !== 0) throw new Error("la commande d'essai n'est pas à 0 €");
  const { error: saved } = await db.from("transactions").update({ stripe_session_id: session.id }).eq("id", tx.id);
  if (saved || !session.client_secret) throw new Error("formulaire de paiement non créé");
  return { secret: session.client_secret, order: tx.id as string };
}

/** Vérifie auprès de Stripe si la commande est payée. Appelé par le webhook, la page de retour et la tâche planifiée. */
export async function settle(id: string) {
  const o = await loadOrder(id);
  if (!o || !["pending", "failed"].includes(o.status) || !o.stripe_session_id) return;
  const s = await stripe.checkout.sessions.retrieve(o.stripe_session_id, { expand: ["payment_intent"] });
  if (s.status === "expired") { await move(id, ["pending"], { status: "failed", closed_at: now() }); return; }
  // Un essai doit être terminé et à 0 € ; une vraie commande doit être payée en entier.
  if (o.is_test ? s.status !== "complete" : s.payment_status !== "paid") return;

  const pi = s.payment_intent as Stripe.PaymentIntent | null;
  const charge = typeof pi?.latest_charge === "string" ? pi.latest_charge : pi?.latest_charge?.id ?? null;
  const due = o.is_test ? 0 : cents(o.amount) + cents(o.shipping) + cents(o.platform_fee);
  if (s.amount_total !== due || s.currency !== "eur") throw new Error(`commande ${id} : montant inattendu`);
  const old = (s as unknown as { shipping_details?: Stripe.Checkout.Session.CollectedInformation.ShippingDetails | null }).shipping_details;
  const ship = s.collected_information?.shipping_details ?? old ?? null;
  const address = o.delivery === "post" && ship ? {
    name: ship.name, line1: ship.address?.line1, line2: ship.address?.line2 ?? null, postal_code: ship.address?.postal_code, city: ship.address?.city,
    ...(o.parcel_g ? { phone: s.customer_details?.phone ?? null, email: s.customer_details?.email ?? null } : {}),
  } : null;

  const { data: result, error } = await db.rpc("order_paid", { p_tx: id, p_pi: pi?.id ?? null, p_charge: charge, p_address: address });
  // Index unique : quelqu'un d'autre a payé au même instant.
  if (error && error.code !== "23505") throw new Error(`commande ${id} : ${error.message}`);
  if (error || result === "conflict") {
    if (error) await db.from("transactions").update({ stripe_payment_intent_id: pi?.id ?? null, stripe_charge_id: charge }).eq("id", id);
    await refund(id, ["pending", "failed"], o.type === "gig" ? "Cette demande n'était plus disponible." : "Quelqu'un a acheté cet objet juste avant toi, ou l'annonce a changé.");
    return;
  }
  if (result !== "held") return;
  const href = orderHref(id);
  await Promise.all([
    tell(o, o.seller_id, {
      kind: "order_paid", href, subject: o.type === "gig" ? "Tu as été choisi sur FIGO" : "Ton objet est vendu sur FIGO",
      title: o.type === "gig" ? `Tu as été choisi·e pour « ${o.title} ». Le paiement est bloqué chez FIGO.`
        : `« ${o.title} » est payé. ${o.parcel_g ? "Imprime ton bordereau et dépose le colis" : o.delivery === "post" ? "Envoie-le" : "Remets-le"} sous ${SHIP_DAYS} jours.`,
    }),
    tell(o, o.buyer_id, {
      kind: "order_paid", href, subject: "Ton paiement est protégé",
      title: `Paiement reçu pour « ${o.title} ». L'argent reste bloqué jusqu'à ce que tu confirmes.`,
    }),
  ]);
}

/** L'acheteur est satisfait (ou le délai est passé) : l'argent est dû au vendeur. */
export async function release(id: string, from: string[], reason: string) {
  const o = await move(id, from, { status: "released", released_at: now(), closed_at: now(), close_reason: reason });
  if (!o) return false;
  await closeDispute(id, "released");
  if (!o.is_test) await db.from(o.type === "gig" ? "gigs" : "listings").update({ status: o.type === "gig" ? "completed" : "sold" }).eq("id", o.reference_id);
  else await reopen(o); // rien n'a été vendu : l'annonce revient en ligne
  const paid = await payout(o).catch((e) => { console.error("[versement]", id, e.message); return false; });
  const sum = euros(o.seller_total);
  await tell(o, o.seller_id, {
    kind: "payout", href: paid ? orderHref(id) : "/commandes", subject: "Ton argent est disponible",
    title: paid ? `« ${o.title} » : ${sum} partent vers ton compte bancaire.` : `« ${o.title} » : ${sum} t'attendent. Ajoute ton compte bancaire pour les recevoir.`,
  });
  return true;
}

/** Verse sa part au vendeur. Sans compte bancaire vérifié, l'argent attend et la tâche planifiée réessaie. */
export async function payout(o: FullOrder) {
  if (o.status !== "released" || o.stripe_transfer_id) return !!o.stripe_transfer_id;
  if (o.is_test) {
    await db.from("transactions").update({ stripe_transfer_id: NO_MONEY }).eq("id", o.id);
    return true;
  }
  const { data: s } = await db.from("users").select("stripe_account_id, payouts_enabled, is_banned").eq("id", o.seller_id).maybeSingle();
  if (!s?.stripe_account_id || !s.payouts_enabled || s.is_banned) return false;
  // Un versement déjà parti mais pas encore noté ici ne doit jamais partir deux fois.
  const seen = await stripe.transfers.list({ transfer_group: o.id, limit: 1 });
  const t = seen.data[0] ?? await stripe.transfers.create({
    amount: cents(o.seller_total), currency: "eur", destination: s.stripe_account_id,
    transfer_group: o.id, source_transaction: o.stripe_charge_id ?? undefined, metadata: { transaction_id: o.id },
  }, { idempotencyKey: `versement-${o.id}` });
  await db.from("transactions").update({ stripe_transfer_id: t.id }).eq("id", o.id);
  return true;
}

/** Rend tout à l'acheteur, protection comprise, et remet l'annonce en ligne. */
export async function refund(id: string, from: string[], reason: string) {
  const o = await move(id, from, { status: "refunded", closed_at: now(), close_reason: reason });
  if (!o) return false;
  if (o.held_at) {
    await closeDispute(id, "refunded");
    await reopen(o);
    if (o.label_id && !o.shipped_at) await cancelLabel(o.is_test, o.label_id).catch((e) => console.error("[bordereau]", id, e.message));
  }
  await sendRefund(o).catch((e) => console.error("[remboursement]", id, e.message));
  const sum = euros((cents(o.amount) + cents(o.shipping) + cents(o.platform_fee)) / 100);
  await tell(o, o.buyer_id, { kind: "refund", href: orderHref(id), subject: "Tu es remboursé", title: `« ${o.title} » : ${sum} te sont rendus. ${reason}` });
  if (o.held_at) await tell(o, o.seller_id, { kind: "refund", href: orderHref(id), subject: "Vente annulée", title: `« ${o.title} » : l'acheteur est remboursé. ${reason}` });
  return true;
}

export async function sendRefund(o: FullOrder) {
  if (o.stripe_refund_id || !o.stripe_payment_intent_id) return;
  const seen = await stripe.refunds.list({ payment_intent: o.stripe_payment_intent_id, limit: 1 });
  const r = seen.data[0] ?? await stripe.refunds.create({ payment_intent: o.stripe_payment_intent_id, metadata: { transaction_id: o.id } }, { idempotencyKey: `remboursement-${o.id}` });
  await db.from("transactions").update({ stripe_refund_id: r.id }).eq("id", o.id);
}

/** Commande le bordereau prépayé. Une seule tentative à la fois, pour ne jamais payer deux étiquettes. */
export async function createLabel(o: FullOrder, from: Party): Promise<"ok" | "busy" | "refused" | "unsure"> {
  const r = o.recipient, relay = o.relay;
  if (!r?.phone || !r.email || !relay || !o.parcel_g) return "refused";
  const { data: claimed } = await db.from("transactions").update({ label_at: now() })
    .eq("id", o.id).eq("status", "held").is("shipped_at", null).is("label_at", null).select("id").maybeSingle();
  if (!claimed) return "busy";
  const names = r.name.trim().split(/\s+/);
  const first = names[0], last = names.slice(1).join(" ") || first;
  try {
    const l = await orderLabel({
      test: o.is_test, id: o.id, title: o.title, value: Number(o.amount), parcel: o.parcel_g, relay: relay.code, from,
      to: { first, last, email: r.email, phone: r.phone, line1: r.line1, postal_code: r.postal_code, city: r.city },
    });
    const { error } = await db.from("transactions").update({ label_id: l.id, label_cost: l.cost }).eq("id", o.id);
    if (error) throw new Error(error.message);
    if (l.cost !== null && !o.is_test && l.cost * 1.2 > Number(o.shipping)) {
      await notifyAdmins({ kind: "label", title: `Bordereau de « ${o.title} » : ${euros(l.cost)} hors taxes, pour ${euros(o.shipping)} payés par l'acheteur. Revois la grille.` });
    }
    return "ok";
  } catch (e) {
    console.error("[bordereau]", o.id, (e as Error).message);
    if (e instanceof LabelRefused) {
      await db.from("transactions").update({ label_at: null }).eq("id", o.id);
      return "refused";
    }
    // Réponse perdue : une étiquette a peut-être été payée. Personne ne recommande sans vérifier.
    await notifyAdmins({ kind: "label", title: `Bordereau de « ${o.title} » à vérifier chez Boxtal (commande ${o.id}).` });
    return "unsure";
  }
}

/** Relit le suivi d'un colis FIGO : dépôt et retrait sont notés tout seuls. */
export async function followParcel(o: FullOrder) {
  const t = o.label_id ? await track(o.is_test, o.label_id) : null;
  if (!t || o.status !== "held") return t;
  if (!o.shipped_at && t.moving) await markSent(o.id, t.number);
  if (t.status === "DELIVERED" && !o.delivered_at) await db.from("transactions").update({ delivered_at: now() }).eq("id", o.id).is("delivered_at", null);
  return t;
}

/** Le vendeur a envoyé ou remis l'objet, ou terminé le service : le délai de vérification commence. */
export async function markSent(id: string, tracking: string | null) {
  const { data } = await db.from("transactions").update({ shipped_at: now(), tracking, reminder_sent_at: null })
    .eq("id", id).eq("status", "held").is("shipped_at", null).select("*").maybeSingle();
  const o = data as FullOrder | null;
  if (!o) return false;
  const days = o.parcel_g ? PARCEL_CHECK_DAYS : CHECK_DAYS[o.delivery];
  const what = o.delivery === "post" ? `est envoyé${tracking ? ` (suivi ${tracking})` : ""}` : o.delivery === "hand" ? "t'a été remis" : "est terminé";
  await tell(o, o.buyer_id, {
    kind: "order_sent", href: orderHref(id), subject: o.delivery === "post" ? "Ton colis est en route" : "Tout est bon ?",
    title: `« ${o.title} » ${what}. ${o.parcel_g ? `Va le chercher au point relais, puis confirme ou signale un problème sous ${days} jours.` : `Confirme, ou signale un problème sous ${days} jours.`} Sans réponse, la personne est payée.`,
  });
  return true;
}

export async function openDispute(o: FullOrder, by: string, reason: string, details: string) {
  if (!(await move(o.id, ["held"], { status: "disputed" }))) return false;
  await db.from("disputes").upsert({ transaction_id: o.id, opened_by: by, reason, details: details || null, status: "open" }, { onConflict: "transaction_id" });
  await Promise.all([
    tell(o, o.seller_id, { kind: "dispute", href: orderHref(o.id), subject: "Un problème est signalé", title: `L'acheteur signale un problème sur « ${o.title} ». L'argent reste bloqué le temps de l'examen.` }),
    notifyAdmins({ kind: "dispute", href: "/admin?tab=litiges", title: `Litige à examiner : « ${o.title} »` }),
  ]);
  return true;
}

/** Compte bancaire du vendeur chez Stripe : à jour, puis versement de ce qui l'attend. */
export async function refreshSeller(userId: string, accountId: string) {
  const a = await stripe.accounts.retrieve(accountId);
  const ready = a.capabilities?.transfers === "active" && !!a.payouts_enabled;
  await db.from("users").update({ payouts_enabled: ready }).eq("id", userId);
  if (ready) {
    const { data } = await db.from("transactions").select("*").eq("seller_id", userId).eq("status", "released").is("stripe_transfer_id", null).limit(50);
    for (const o of (data ?? []) as FullOrder[]) await payout(o).catch((e) => console.error("[versement]", o.id, e.message));
  }
  return { ready, started: !!a.details_submitted };
}

/** Tâche planifiée : paiements oubliés, rappels, délais dépassés, versements et remboursements à relancer, adresses à effacer. */
export async function runOrders() {
  const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();
  const done: Record<string, number> = { verifies: 0, rembourses: 0, payes: 0, rappels: 0, relances: 0, suivis: 0, erreurs: 0 };
  const each = async (rows: unknown[] | null, key: string, fn: (o: FullOrder) => Promise<unknown>) => {
    for (const o of (rows ?? []) as FullOrder[]) {
      try { if (await fn(o) !== false) done[key]++; } catch (e) { done.erreurs++; console.error("[commandes]", o.id, (e as Error).message); }
    }
  };
  const all = () => db.from("transactions").select("*").in("type", ["listing", "gig"]).order("created_at").limit(200);

  await each((await all().eq("status", "pending").lt("created_at", ago(35 / 1440))).data, "verifies", (o) =>
    o.stripe_session_id ? settle(o.id) : move(o.id, ["pending"], { status: "failed", closed_at: now() }));
  await each((await all().eq("status", "held").not("label_id", "is", null).is("delivered_at", null)).data, "suivis", async (o) => { await followParcel(o); });
  await each((await all().eq("status", "held").is("shipped_at", null).lt("held_at", ago(SHIP_DAYS))).data, "rembourses", (o) =>
    refund(o.id, ["held"], `Rien n'a été envoyé ni remis en ${SHIP_DAYS} jours.`));
  for (const [mode, days] of Object.entries(CHECK_DAYS)) {
    await each((await all().eq("status", "held").eq("delivery", mode).is("parcel_g", null).lt("shipped_at", ago(days))).data, "payes", (o) =>
      release(o.id, ["held"], `Aucun problème signalé en ${days} jours.`));
  }
  await each((await all().eq("status", "held").not("parcel_g", "is", null).lt("delivered_at", ago(PARCEL_CHECK_DAYS))).data, "payes", (o) =>
    release(o.id, ["held"], `Aucun problème signalé ${PARCEL_CHECK_DAYS} jours après le retrait.`));
  await each((await all().eq("status", "held").not("parcel_g", "is", null).is("delivered_at", null).lt("shipped_at", ago(PARCEL_LOST_DAYS))).data, "suivis", (o) =>
    openDispute(o, o.buyer_id, "no_show", `Colis non retiré ou perdu ${PARCEL_LOST_DAYS} jours après le dépôt.`));
  await each((await all().eq("status", "held").is("shipped_at", null).is("reminder_sent_at", null).lt("held_at", ago(SHIP_DAYS - 3))).data, "rappels", async (o) => {
    await db.from("transactions").update({ reminder_sent_at: now() }).eq("id", o.id);
    await tell(o, o.seller_id, { kind: "reminder", href: orderHref(o.id), subject: "Plus que 3 jours", title: `« ${o.title} » : il te reste 3 jours, sinon l'acheteur est remboursé.` });
  });
  await each((await all().eq("status", "held").eq("delivery", "post").is("parcel_g", null).is("reminder_sent_at", null).lt("shipped_at", ago(CHECK_DAYS.post - 3))).data, "rappels", async (o) => {
    await db.from("transactions").update({ reminder_sent_at: now() }).eq("id", o.id);
    await tell(o, o.buyer_id, { kind: "reminder", href: orderHref(o.id), subject: "As-tu reçu ton colis ?", title: `« ${o.title} » : confirme ou signale un problème sous 3 jours. Après, le vendeur est payé.` });
  });
  await each((await all().eq("status", "released").is("stripe_transfer_id", null)).data, "relances", payout);
  await each((await all().eq("status", "refunded").is("stripe_refund_id", null).not("stripe_payment_intent_id", "is", null)).data, "relances", sendRefund);
  await db.from("transactions").update({ ship_address: null, recipient: null }).lt("closed_at", ago(180)).or("ship_address.not.is.null,recipient.not.is.null");
  return done;
}

/** Contestation ouverte à la banque : l'argent est gelé et l'équipe prévenue. */
export async function bankDispute(paymentIntent: string) {
  const { data } = await db.from("transactions").select("*").eq("stripe_payment_intent_id", paymentIntent).maybeSingle();
  const o = data as FullOrder | null;
  if (!o) return;
  await openDispute(o, o.buyer_id, "other", "Contestation ouverte auprès de la banque. Réponds dans Stripe et ne rembourse pas ici en plus.");
  if (o.status !== "held") await notifyAdmins({ kind: "dispute", title: `Contestation bancaire sur « ${o.title} », commande déjà close. À traiter dans Stripe.` });
}

