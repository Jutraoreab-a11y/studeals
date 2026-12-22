import Link from "next/link";
import { ListingGrid } from "@/components/ListingCard";
import { SearchBar } from "@/components/SearchBar";
import { likeText, norm } from "@/lib/listings";
import { createClient } from "@/lib/supabase/server";
import { canonicalCity } from "@/lib/villes";
import type { Listing } from "@/types/database";

export const metadata = { title: "Trouvailles | FIGO" };
const SIZE = 24;
type Params = { q?: string; ville?: string; cat?: string; page?: string };
const one = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export default async function MarketplacePage({ searchParams }: { searchParams: Promise<Params> }) {
  const raw = await searchParams;
  const q = one(raw.q, 60), cat = one(raw.cat, 40), typedCity = one(raw.ville, 80);
  const page = Math.min(Math.max(Number.parseInt(one(raw.page, 4), 10) || 1, 1), 200);
  const city = typedCity ? canonicalCity(typedCity) : "";

  const supabase = await createClient();
  let query = supabase.from("listings").select("*").in("status", ["active", "reserved"]);
  if (city) query = query.eq("city_key", norm(city));
  if (cat) query = query.eq("category_key", norm(cat));
  for (const word of likeText(q).split(" ").filter(Boolean).slice(0, 6)) query = query.like("search_text", `%${word}%`);
  const { data, error } = await query
    .order("created_at", { ascending: false }).order("id").range((page - 1) * SIZE, page * SIZE);
  if (error) throw new Error("Recherche impossible");
  const found = (data ?? []) as Listing[];
  const more = found.length > SIZE;

  const link = (p: number) => {
    const s = new URLSearchParams();
    if (q) s.set("q", q);
    if (city) s.set("ville", city);
    if (cat) s.set("cat", cat);
    if (p > 1) s.set("page", String(p));
    return `/marketplace${s.size ? `?${s}` : ""}`;
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl font-extrabold md:text-5xl">{cat || "Trouvailles"}{city && ` à ${city}`}</h1>
        <Link href="/marketplace/new" className="btn btn-line">Publier une annonce</Link>
      </div>
      <SearchBar key={`${q}|${city}|${cat}`} q={q} city={city} cat={cat} />

      <div className="mt-9">
        {found.length ? <ListingGrid listings={found.slice(0, SIZE)} /> : (
          <div className="card py-12 text-center">
            <p className="font-display text-2xl font-extrabold">Rien ne correspond pour l&apos;instant.</p>
            <p className="mt-2 text-ink-soft">Essaie un mot plus court ou une autre ville. Tu peux aussi créer une alerte.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {(q || city || cat) && <Link href="/marketplace" className="btn btn-line">Voir toutes les annonces</Link>}
              <Link href="/account#alertes" className="btn btn-main">Créer une alerte</Link>
            </div>
          </div>
        )}
      </div>

      {(page > 1 || more) && (
        <nav aria-label="Pages" className="mt-10 flex items-center justify-center gap-4">
          {page > 1 && <Link href={link(page - 1)} className="btn btn-line">Précédent</Link>}
          <span className="text-ink-soft">Page {page}</span>
          {more && <Link href={link(page + 1)} className="btn btn-line">Suivant</Link>}
        </nav>
      )}
    </div>
  );
}
