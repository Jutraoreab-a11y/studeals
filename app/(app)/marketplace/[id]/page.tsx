import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { priceLabel } from "@/components/ListingCard";
import { OfferBox } from "@/components/OfferBox";
import { PayButton } from "@/components/orders/PayButton";
import { ReportButton } from "@/components/ReportButton";
import { timeAgo } from "@/lib/format";
import { deliveryLabel, isId } from "@/lib/listings";
import { labelsOpen } from "@/lib/colis";
import { isAgreed, isPayTester } from "@/lib/offers";
import { MIN_PRICE, shippingOf } from "@/lib/pricing";
import { canTest } from "@/lib/essai";
import { canPay, paymentsOpen } from "@/lib/stripe";
import { createClient, requireProfile } from "@/lib/supabase/server";
import type { Listing, Offer } from "@/types/database";
import { OwnerActions } from "./OwnerActions";

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireProfile();
  if (!isId(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("listings").select("*").eq("id", id).maybeSingle();
  if (!data || data.status === "removed") notFound();
  const l = data as Listing;
  const { data: seller } = await supabase.from("public_profiles").select("display_name, avatar_url").eq("id", l.seller_id).maybeSingle();
  const isOwner = me.id === l.seller_id;
  const isRoom = l.category === "room_match";
  const payable = !isRoom && Number(l.price) >= MIN_PRICE;
  const { data: order } = isOwner && l.status !== "active"
    ? await supabase.from("transactions").select("id").eq("reference_id", l.id).eq("seller_id", me.id).in("status", ["held", "disputed", "released"]).order("created_at", { ascending: false }).limit(1).maybeSingle() : { data: null };
  const name = seller?.display_name || "Membre FIGO";
  const live = payable && l.status === "active";
  const open = live && !isOwner && canPay(me) && (paymentsOpen() || (await isPayTester(l.seller_id)));
  // La base ne montre que les discussions de prix de la personne connectée.
  const { data: talks } = live ? await supabase.from("offers").select("*").eq("listing_id", l.id).order("updated_at", { ascending: false }).limit(50) : { data: null };
  const offers = (talks ?? []) as Offer[];
  const mine = isOwner ? null : offers[0] ?? null;
  const price = isAgreed(mine) ? Number(mine!.amount) : Number(l.price);
  const asking = isOwner ? offers.filter((o) => o.status === "pending" || isAgreed(o)) : [];
  const { data: askers } = asking.length ? await supabase.from("public_profiles").select("id, display_name").in("id", asking.map((o) => o.member_id)) : { data: null };

  return (
    <article className="grid gap-8 md:grid-cols-[1.1fr_1fr] md:gap-12">
      <div className="-mx-4 flex snap-x snap-mandatory overflow-x-auto md:mx-0 md:self-start md:rounded-3xl" tabIndex={0} aria-label="Photos">
        {(l.images.length ? l.images : [null]).map((src, i) => (
          <div key={i} className="aspect-square w-full shrink-0 snap-center bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {src ? <img src={src} alt={`${l.title}, photo ${i + 1} sur ${l.images.length}`} className="h-full w-full object-contain" /> : <div className="grid h-full place-items-center text-ink-soft">Sans photo</div>}
          </div>
        ))}
      </div>

      <div className="space-y-6">
        <div>
          <p className="text-ink-soft">{l.subcategory}</p>
          <h1 className="font-display mt-1 break-words text-3xl font-extrabold leading-tight md:text-4xl">{l.title}</h1>
          <p className="mt-4 inline-block rounded-xl bg-sticker px-4 py-1.5 font-display text-3xl font-extrabold">{priceLabel(l)}</p>
        </div>

        <dl className="divide-y divide-line rounded-2xl bg-white px-4">
          {[["Ville", l.city], ...(isRoom ? [] : [["Remise", deliveryLabel(l.delivery)], ...(payable ? [["Paiement", "Sur FIGO, bloqué jusqu'à réception"]] : [])]),
            ["En ligne", timeAgo(l.created_at)], ...(l.status === "reserved" ? [["État", "Réservé"]] : l.status === "sold" ? [["État", "Vendu"]] : [])].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-6 py-3"><dt className="text-ink-soft">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
          ))}
        </dl>

        {l.description && <p className="whitespace-pre-line break-words">{l.description}</p>}

        {isOwner ? order ? <Link href={`/commandes/${order.id}`} className="btn btn-main w-full text-lg">Voir la commande</Link> : <>
          {asking.length > 0 && <section className="space-y-3"><h2 className="font-display text-2xl font-bold">Prix proposés</h2>
            {asking.map((o) => <OfferBox key={o.id + o.updated_at} me={me.id} offer={o} agreed={isAgreed(o)} max={Number(l.price)} paysMe={false} who={askers?.find((a) => a.id === o.member_id)?.display_name || "Membre FIGO"} />)}
          </section>}
          <OwnerActions id={l.id} status={l.status} />
        </> : (
          <>
            <div className="flex items-center gap-3"><Avatar name={name} url={seller?.avatar_url ?? null} size={48} /><p>Publié par <b>{name}</b></p></div>
            {live && (
              <PayButton target={{ listingId: l.id }} price={price} shipping={shippingOf(l)} parcel={!!l.parcel_g} relayTest={labelsOpen(true)} relayReal={labelsOpen(false)} modes={l.delivery === "both" ? ["hand", "post"] : [l.delivery]} open={open} testable={canTest(me)} />
            )}
            {live && <OfferBox key={mine?.updated_at ?? "0"} me={me.id} offer={mine} agreed={isAgreed(mine)} target={{ listingId: l.id }} max={Number(l.price)} paysMe who={name} />}
            <Link href={`/messages/${l.seller_id}?listing=${l.id}`} className={`btn w-full text-lg ${open ? "btn-line" : "btn-main"}`}>Écrire à {seller?.display_name || "cette personne"}</Link>
            <p className="rounded-2xl border-2 border-line p-4 text-sm">
              {isRoom
                ? "Ne verse jamais d'argent avant d'avoir visité le logement et signé avec le propriétaire."
                : payable ? "Paie toujours sur FIGO. Un virement, PayPal ou des espèces en dehors du site : tu n'es plus protégé."
                : "C'est un don : ne verse jamais d'argent, même pour des frais."}{" "}
              <Link href="/legal/achat-serein" className="underline">Nos conseils</Link>
            </p>
            <div className="flex gap-6">
              <ReportButton targetType="listing" targetId={l.id} label="Signaler l'annonce" />
              <ReportButton targetType="user" targetId={l.seller_id} label="Signaler la personne" />
            </div>
          </>
        )}
      </div>
    </article>
  );
}
