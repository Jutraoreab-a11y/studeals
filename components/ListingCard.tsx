import Link from "next/link";
import { euros } from "@/lib/format";
import { deliveryLabel } from "@/lib/listings";
import type { Listing } from "@/types/database";

export const priceLabel = (l: Pick<Listing, "price" | "category">) =>
  l.category === "room_match" ? `${euros(l.price)}/mois` : Number(l.price) === 0 ? "À donner" : euros(l.price);

export function ListingCard({ listing: l }: { listing: Listing }) {
  return (
    <Link href={`/marketplace/${l.id}`} className="group block">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-white">
        {l.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={l.images[0]} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
        ) : (
          <div className="grid h-full place-items-center p-4 text-center text-sm text-ink-soft">{l.subcategory}</div>
        )}
        {l.is_urgent && <span className="absolute left-2 top-2 rounded-lg bg-signal px-2 py-1 text-xs font-bold">À liquider</span>}
        {l.status === "reserved" && <span className="absolute right-2 top-2 rounded-lg bg-paper px-2 py-1 text-xs font-bold">Réservé</span>}
        <span className="absolute bottom-2 left-2 rounded-lg bg-sticker px-2.5 py-1 font-display text-lg font-extrabold leading-tight">{priceLabel(l)}</span>
      </div>
      <p className="mt-2 truncate font-semibold">{l.title}</p>
      <p className="truncate text-sm text-ink-soft">{l.city}</p>
      {l.category !== "room_match" && <p className="truncate text-sm text-ink-soft">{deliveryLabel(l.delivery)}</p>}
    </Link>
  );
}

export function ListingGrid({ listings }: { listings: Listing[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 lg:grid-cols-4">
      {listings.map((l) => <li key={l.id} className="min-w-0"><ListingCard listing={l} /></li>)}
    </ul>
  );
}
