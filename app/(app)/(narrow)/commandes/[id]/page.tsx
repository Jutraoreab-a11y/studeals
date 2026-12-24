import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderActions } from "@/components/orders/OrderActions";
import { euros } from "@/lib/format";
import { isId } from "@/lib/listings";
import { dateOf, nextStep, stateLabel } from "@/lib/order-text";
import { loadOrder, settle } from "@/lib/orders";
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
  const other = seller ? o.buyer_id : o.seller_id;
  const [{ data: person }, { data: dispute }] = await Promise.all([
    supabaseAdmin.from("users").select("display_name").eq("id", other).maybeSingle(),
    supabaseAdmin.from("disputes").select("details, status, resolution_note").eq("transaction_id", id).maybeSingle(),
  ]);
  const name = person?.display_name || "Membre FIGO";
  const gain = Number(o.amount) + Number(o.shipping);
  const rows: [string, string][] = [
    [seller ? "Acheteur" : "Vendeur", name],
    ["Remise", o.delivery === "post" ? "La Poste" : o.delivery === "hand" ? "Main propre" : "Coup de main"],
    ["Prix", euros(o.amount)],
    ...(Number(o.shipping) ? [["Envoi", euros(o.shipping)] as [string, string]] : []),
    ...(seller ? [["Tu reçois", euros(o.is_test ? 0 : gain)] as [string, string]] : [["Protection acheteur", euros(o.platform_fee)], ["Total payé", euros(o.is_test ? 0 : Math.round((gain + Number(o.platform_fee)) * 100) / 100)]] as [string, string][]),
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
        {o.is_test && <p className="card mt-4 font-semibold">Commande d&apos;essai : personne n&apos;a payé et personne ne sera payé. N&apos;envoie rien et ne remets rien.</p>}
        <p className="mt-4 text-lg">{nextStep(o, seller)}</p>
      </div>
      {seller && a && ["held", "disputed"].includes(o.status) && (
        <div className="card"><p className="font-semibold">Adresse d&apos;envoi</p><address className="mt-1 not-italic">{a.name}<br />{a.line1}<br />{a.line2 && <>{a.line2}<br /></>}{a.postal_code} {a.city}</address></div>
      )}
      {["held", "disputed"].includes(o.status) && <OrderActions id={o.id} delivery={o.delivery} seller={seller} sent={!!o.shipped_at} disputed={o.status === "disputed"} />}
      {dispute && <div className="card"><p className="font-semibold">Problème signalé</p><p className="mt-1 whitespace-pre-line break-words">{dispute.details}</p>{dispute.resolution_note && <p className="mt-3"><b>Décision :</b> {dispute.resolution_note}</p>}</div>}
      <dl className="divide-y divide-line rounded-2xl bg-white px-4">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-6 py-3"><dt className="text-ink-soft">{k}</dt><dd className="break-words text-right font-semibold">{v}</dd></div>)}
      </dl>
      {o.held_at && <Link href={`/messages/${other}?${o.type === "gig" ? "gig" : "listing"}=${o.reference_id}`} className="btn btn-line w-full">Écrire à {name}</Link>}
      {["failed", "refunded"].includes(o.status) && !seller && <Link href={o.type === "gig" ? `/gigs/${o.reference_id}` : `/marketplace/${o.reference_id}`} className="btn btn-main w-full">Revoir l&apos;annonce</Link>}
    </article>
  );
}
