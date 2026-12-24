import Link from "next/link";
import { notFound } from "next/navigation";
import { LabelForm } from "@/components/orders/LabelForm";
import { OrderActions } from "@/components/orders/OrderActions";
import { euros } from "@/lib/format";
import { isId } from "@/lib/listings";
import { dateOf, nextStep, stateLabel } from "@/lib/order-text";
import { labelUrl } from "@/lib/colis";
import { followParcel, loadOrder, settle } from "@/lib/orders";
import { SELLER_PERCENT } from "@/lib/pricing";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireProfile } from "@/lib/supabase/server";

export const metadata = { title: "Ma commande | FIGO" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireProfile();
  if (!isId(id)) notFound();
  let o = await loadOrder(id);
  if (!o || (o.buyer_id !== me.id && o.seller_id !== me.id)) notFound();
  const seller = o.seller_id === me.id;
  if (seller && !o.held_at) notFound(); // un achat commencé mais non payé ne regarde pas le vendeur
  if (o.status === "pending") {
    // Retour de la page de paiement : on vérifie tout de suite, sans attendre le message de Stripe.
    await settle(id).catch((e) => console.error("[retour paiement]", id, e.message));
    o = (await loadOrder(id))!;
  }
  // Colis FIGO : suivi relu chez le transporteur, ce qui peut faire avancer la commande.
  const going = !!o.label_id && ["held", "disputed"].includes(o.status);
  const [parcel, label] = going ? await Promise.all([followParcel(o), seller && !o.shipped_at ? labelUrl(o.is_test, o.label_id!) : null]) : [null, null];
  if (going) o = (await loadOrder(id))!;
  const other = seller ? o.buyer_id : o.seller_id;
  const [{ data: person }, { data: dispute }] = await Promise.all([
    supabaseAdmin.from("users").select("display_name").eq("id", other).maybeSingle(),
    supabaseAdmin.from("disputes").select("details, status, resolution_note").eq("transaction_id", id).maybeSingle(),
  ]);
  const name = person?.display_name || "Membre FIGO";
  const paidTotal = Number(o.amount) + Number(o.shipping) + Number(o.platform_fee);
  const rows: [string, string][] = [
    [seller ? "Acheteur" : "Vendeur", name],
    ["Remise", o.parcel_g ? "Point relais Mondial Relay" : o.delivery === "post" ? "Colis" : o.delivery === "hand" ? "Main propre" : "Coup de main"],
    ["Prix", euros(o.amount)],
    ...(Number(o.shipping) ? [["Envoi", euros(o.shipping)] as [string, string]] : []),
    ...(seller ? [["Commission FIGO", `${Number(o.seller_fee) ? `${SELLER_PERCENT} %, ` : ""}${euros(o.seller_fee)}`], ["Tu reçois", euros(o.is_test ? 0 : o.seller_total)]] as [string, string][] : [["Protection acheteur", euros(o.platform_fee)], ["Total payé", euros(o.is_test ? 0 : Math.round(paidTotal * 100) / 100)]] as [string, string][]),
    ...(o.held_at ? [["Payé le", dateOf(o.held_at)] as [string, string]] : []),
    ...(o.tracking ? [["Suivi", o.tracking] as [string, string]] : []),
  ];
  const a = o.ship_address;

  return (
    <article className="space-y-6">
      <div>
        <p className="text-ink-soft"><Link href="/commandes" className="underline">Achats et ventes</Link></p>
        <h1 className="font-display mt-1 break-words text-3xl font-extrabold leading-tight">{o.title}</h1>
        <p className="mt-3 inline-block rounded-xl bg-sticker px-4 py-1.5 font-bold">{stateLabel(o)}</p>
        {o.is_test && <p className="card mt-4 font-semibold">Commande d&apos;essai : personne n&apos;a payé et personne ne sera payé. {o.parcel_g ? "Le bordereau est un faux : n'envoie rien." : "N'envoie rien et ne remets rien."}</p>}
        <p className="mt-4 text-lg">{nextStep(o, seller)}</p>
      </div>
      {seller && a && ["held", "disputed"].includes(o.status) && (
        <div className="card"><p className="font-semibold">Adresse d&apos;envoi</p><address className="mt-1 not-italic">{a.name}<br />{a.line1}<br />{a.line2 && <>{a.line2}<br /></>}{a.postal_code} {a.city}</address></div>
      )}
      {o.relay && ["held", "disputed"].includes(o.status) && (
        <div className="card"><p className="font-semibold">{seller ? "Destination" : "Ton point relais"}</p><address className="mt-1 not-italic">{o.relay.name}<br />{o.relay.address}<br />{o.relay.postal_code} {o.relay.city}</address>
          {parcel && <p className="mt-3"><b>{parcel.text}.</b>{parcel.url && <> <a href={parcel.url} target="_blank" rel="noopener noreferrer" className="underline">Suivre le colis</a></>}</p>}
        </div>
      )}
      {seller && o.parcel_g && o.status === "held" && !o.shipped_at && (o.label_id ? (
        <div className="card space-y-3">
          {label ? <><p>Imprime le bordereau, colle-le sur le colis fermé, puis dépose-le dans un point Mondial Relay.</p><a href={label} target="_blank" rel="noopener noreferrer" className="btn btn-main w-full">Ouvrir mon bordereau</a></>
            : <p>Ton bordereau se prépare. Recharge cette page dans une minute.</p>}
        </div>
      ) : o.label_at ? <p className="card">Ton bordereau est en cours de vérification. FIGO te prévient.</p> : <LabelForm id={o.id} />)}
      {["held", "disputed"].includes(o.status) && !(seller && o.parcel_g && !o.label_id && o.label_at) && <OrderActions id={o.id} delivery={o.delivery} parcel={!!o.parcel_g} ready={!!o.label_id} seller={seller} sent={!!o.shipped_at} disputed={o.status === "disputed"} />}
      {dispute && <div className="card"><p className="font-semibold">Problème signalé</p><p className="mt-1 whitespace-pre-line break-words">{dispute.details}</p>{dispute.resolution_note && <p className="mt-3"><b>Décision :</b> {dispute.resolution_note}</p>}</div>}
      <dl className="divide-y divide-line rounded-2xl bg-white px-4">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-6 py-3"><dt className="text-ink-soft">{k}</dt><dd className="break-words text-right font-semibold">{v}</dd></div>)}
      </dl>
      {o.held_at && <Link href={`/messages/${other}?${o.type === "gig" ? "gig" : "listing"}=${o.reference_id}`} className="btn btn-line w-full">Écrire à {name}</Link>}
      {["failed", "refunded"].includes(o.status) && !seller && <Link href={o.type === "gig" ? `/gigs/${o.reference_id}` : `/marketplace/${o.reference_id}`} className="btn btn-main w-full">Revoir l&apos;annonce</Link>}
    </article>
  );
}
