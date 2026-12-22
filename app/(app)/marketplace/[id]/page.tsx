import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { priceLabel } from "@/components/ListingCard";
import { ReportButton } from "@/components/ReportButton";
import { timeAgo } from "@/lib/format";
import { deliveryLabel, isId } from "@/lib/listings";
import { createClient, requireProfile } from "@/lib/supabase/server";
import type { Listing } from "@/types/database";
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
  const name = seller?.display_name || "Membre FIGO";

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
          {[["Ville", l.city], ...(isRoom ? [] : [["Remise", deliveryLabel(l.delivery)], ["Paiement", "Entre vous, après réception"]]),
            ["En ligne", timeAgo(l.created_at)], ...(l.status === "reserved" ? [["État", "Réservé"]] : l.status === "sold" ? [["État", "Vendu"]] : [])].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-6 py-3"><dt className="text-ink-soft">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
          ))}
        </dl>

        {l.description && <p className="whitespace-pre-line break-words">{l.description}</p>}

        {isOwner ? <OwnerActions id={l.id} status={l.status} /> : (
          <>
            <div className="flex items-center gap-3"><Avatar name={name} url={seller?.avatar_url ?? null} size={48} /><p>Publié par <b>{name}</b></p></div>
            <Link href={`/messages/${l.seller_id}?listing=${l.id}`} className="btn btn-main w-full text-lg">Écrire à {seller?.display_name || "cette personne"}</Link>
            <p className="rounded-2xl border-2 border-line p-4 text-sm">
              {isRoom
                ? "Ne verse jamais d'argent avant d'avoir visité le logement et signé avec le propriétaire."
                : "Ne paie jamais d'avance. Vérifie l'objet, puis fais le virement une fois que tu l'as entre les mains."}{" "}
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
