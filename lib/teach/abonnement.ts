import "server-only";
import type Stripe from "stripe";
import { isTestCode } from "@/lib/essai";
import { cents } from "@/lib/pricing";
import { appUrl, stripe } from "@/lib/stripe";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import type { UserProfile } from "@/types/database";
import { TEACH_PRICE } from "./commun";
import { audit, canSubscribe, subActive, subscription, type Sub } from "./serveur";

/** Réduction d'essai propre à Teach : 0 € du début à la fin, l'essai s'arrête seul après un mois. */
const COUPON = "FIGO_TEACH_TEST100";
async function testCoupon() {
  try {
    const c = await stripe.coupons.retrieve(COUPON);
    if (c.valid && c.percent_off === 100 && c.duration === "forever") return COUPON;
  } catch (e) {
    if ((e as { code?: string }).code !== "resource_missing") throw e;
    await stripe.coupons.create({ id: COUPON, percent_off: 100, duration: "forever", name: "TEST100 Teach" });
    return COUPON;
  }
  throw new Error("réduction d'essai inutilisable");
}

/** Un seul produit « FIGO Teach » dans Stripe, réutilisé par chaque abonnement. */
const PRODUCT = "figo_teach";
async function teachProduct() {
  try { await stripe.products.retrieve(PRODUCT); }
  catch (e) {
    if ((e as { code?: string }).code !== "resource_missing") throw e;
    await stripe.products.create({ id: PRODUCT, name: "FIGO Teach, abonnement mensuel", description: "Correction de copies d'examen et suivi des notes" })
      .catch((x) => { if ((x as { code?: string }).code !== "resource_already_exists") throw x; }); // deux personnes au même instant
  }
  return PRODUCT;
}

type Me = Pick<UserProfile, "id" | "email" | "is_admin" | "pay_test">;
/** TEST100 donne un vrai mois d'accès : réservé aux comptes d'essai et à l'administrateur, même avant l'ouverture. */
export const canTestTeach = (me: Me) => me.is_admin || me.pay_test;
export class SubError extends Error {}

const save = async (userId: string, values: Partial<Sub>) => {
  const { error } = await db.from("internal_teach_subscriptions").upsert({ user_id: userId, ...values, updated_at: new Date().toISOString() });
  if (error) throw new Error(`abonnement : ${error.message}`);
};
const idOf = (v: string | { id: string } | null | undefined) => (typeof v === "string" ? v : v?.id ?? null);

/** Ouvre le formulaire d'abonnement affiché dans FIGO. */
export async function subscribe(me: Me, code?: string) {
  const test = !!code;
  if (test && !(isTestCode(code) && canTestTeach(me))) throw new SubError("Ce code n'est pas valable.");
  if (!test && !(await canSubscribe(me))) throw new SubError("L'abonnement ouvre bientôt.");
  // Un formulaire laissé ouvert a pu être payé entre-temps : on vérifie, puis on le ferme. Jamais deux abonnements.
  await settleSession(me.id);
  const old = await subscription(me.id);
  if (subActive(old) || old?.status === "past_due") throw new SubError("Tu es déjà abonné à Teach.");
  if (old?.session_id) await stripe.checkout.sessions.expire(old.session_id).catch(() => undefined);

  const [product, coupon] = await Promise.all([teachProduct(), test ? testCoupon() : null]);
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    locale: "fr",
    allowed_payment_method_types: ["card"],
    client_reference_id: me.id,
    ...(old?.stripe_customer_id ? { customer: old.stripe_customer_id } : { customer_email: me.email ?? undefined }),
    line_items: [{ quantity: 1, price_data: { currency: "eur", unit_amount: cents(TEACH_PRICE), recurring: { interval: "month" }, product } }],
    ...(coupon ? { discounts: [{ coupon }], payment_method_collection: "if_required" } : {}),
    metadata: { teach_user: me.id, essai: test ? "oui" : "non" },
    subscription_data: { metadata: { teach_user: me.id, essai: test ? "oui" : "non" } },
    expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
    ui_mode: "form",
    return_url: `${appUrl()}/teach`,
  } as Stripe.Checkout.SessionCreateParams);
  if (!session.client_secret) throw new Error("formulaire d'abonnement non créé");
  if (coupon && session.amount_total !== 0) throw new Error("l'abonnement d'essai n'est pas à 0 €");
  await save(me.id, { session_id: session.id, is_test: test });
  return { secret: session.client_secret };
}

/** Relit l'abonnement chez Stripe : c'est lui qui fait foi, jamais le navigateur. */
async function sync(userId: string, sub: Stripe.Subscription) {
  if (sub.metadata.teach_user !== userId) throw new Error("abonnement d'une autre personne");
  const before = await subscription(userId);
  // Un ancien abonnement terminé ne doit pas effacer celui en cours.
  if (before?.stripe_subscription_id && before.stripe_subscription_id !== sub.id && subActive(before)) return;
  const test = sub.metadata.essai === "oui";
  let s = sub;
  if (test && s.status === "active" && !s.cancel_at_period_end) s = await stripe.subscriptions.update(s.id, { cancel_at_period_end: true });
  const end = s.items.data[0]?.current_period_end;
  await save(userId, {
    stripe_subscription_id: s.id, stripe_customer_id: idOf(s.customer), status: s.status, session_id: null, is_test: test,
    current_period_end: end ? new Date(end * 1000).toISOString() : null, cancel_at_period_end: s.cancel_at_period_end || !!s.cancel_at,
  });
  if (before?.status !== s.status) await audit(`teach.abonnement.${s.status}`, userId, `${s.id}:${s.status}:${end ?? 0}`, "stripe", test ? "essai" : undefined);
}

/** Formulaire rempli ? Appelé au retour sur Teach, par le message de Stripe et par la tâche planifiée. */
export async function settleSession(userId: string) {
  const row = await subscription(userId);
  if (!row?.session_id) return;
  const s = await stripe.checkout.sessions.retrieve(row.session_id, { expand: ["subscription"] });
  if (s.metadata?.teach_user !== userId) throw new Error("formulaire d'une autre personne");
  if (s.status === "expired") return save(userId, { session_id: null });
  if (s.status !== "complete" || !s.subscription) return;
  await sync(userId, typeof s.subscription === "string" ? await stripe.subscriptions.retrieve(s.subscription) : s.subscription);
}

export async function syncSubscription(id: string) {
  const sub = await stripe.subscriptions.retrieve(id);
  const user = sub.metadata.teach_user;
  if (user) await sync(user, sub);
}

/** Résilier garde l'accès jusqu'à la fin du mois payé. Reprendre annule la résiliation. */
export async function setCancel(userId: string, cancel: boolean) {
  const row = await subscription(userId);
  if (!row?.stripe_subscription_id || !(subActive(row) || row.status === "past_due")) throw new SubError("Tu n'as pas d'abonnement en cours.");
  if (row.is_test && !cancel) throw new SubError("Un essai s'arrête tout seul après un mois.");
  await sync(userId, await stripe.subscriptions.update(row.stripe_subscription_id, { cancel_at_period_end: cancel }));
  await audit(cancel ? "teach.resiliation" : "teach.reprise", userId, `${row.stripe_subscription_id}:${cancel ? "fin" : "reprise"}:${Date.now()}`);
}

/** Compte supprimé : plus aucun prélèvement. */
export async function stopNow(userId: string) {
  await settleSession(userId);
  const row = await subscription(userId);
  if (!row) return;
  if (row.session_id) await stripe.checkout.sessions.expire(row.session_id).catch(() => undefined);
  if (row.stripe_subscription_id && !["canceled", "incomplete_expired"].includes(row.status)) {
    try { await stripe.subscriptions.cancel(row.stripe_subscription_id); }
    catch (e) { if ((e as { code?: string }).code !== "resource_missing") throw e; }
    await audit("teach.abonnement.arrete", userId, `${row.stripe_subscription_id}:arrete`, "figo", "compte supprimé");
  }
  await db.from("internal_teach_subscriptions").delete().eq("user_id", userId);
}

/** Tâche planifiée : rattrape un message perdu, les renouvellements et les comptes supprimés. */
export async function runSubscriptions() {
  const done = { verifies: 0, arretes: 0, erreurs: 0 };
  // Un membre résilié qui se réabonne garde l'ancien état tant que son formulaire n'est pas relu.
  const { data, error: unread } = await db.from("internal_teach_subscriptions").select("*").or("session_id.not.is.null,status.not.in.(canceled,incomplete_expired)").order("updated_at").limit(500);
  if (unread) throw new Error(`abonnements : ${unread.message}`);
  const rows = (data ?? []) as Sub[];
  const alive = new Set<string>();
  for (let i = 0; i < rows.length; i += 100) {
    const { data: u, error } = await db.from("users").select("id").in("id", rows.slice(i, i + 100).map((r) => r.user_id)).is("deleted_at", null);
    if (error) throw new Error(`comptes : ${error.message}`); // sans cette liste, on n'arrête aucun abonnement
    u.forEach((x) => alive.add(x.id as string));
  }
  for (const r of rows) {
    try {
      if (!alive.has(r.user_id)) { await stopNow(r.user_id); done.arretes++; continue; }
      if (r.session_id) { await settleSession(r.user_id); done.verifies++; }
      else if (r.stripe_subscription_id && (r.status !== "active" || !r.current_period_end || new Date(r.current_period_end) < new Date())) { await syncSubscription(r.stripe_subscription_id); done.verifies++; }
    } catch (e) { done.erreurs++; console.error("[teach abonnement]", r.user_id, (e as Error).message); }
  }
  return done;
}
