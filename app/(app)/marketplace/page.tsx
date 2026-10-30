import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentCity } from "@/lib/city-server";
import { LISTING_FILTERS } from "@/lib/format";
import { Chips } from "@/components/Chips";
import { ListingCard } from "@/components/ListingCard";
import type { Listing } from "@/types/database";

type Filter = (typeof LISTING_FILTERS)[number]["key"];

export default async function MarketplacePage({ searchParams }: { searchParams: Promise<{ f?: string; q?: string }> }) {
  const { f = "all", q } = await searchParams;
  const filter = (LISTING_FILTERS.some((x) => x.key === f) ? f : "all") as Filter;
  const city = await getCurrentCity();
  const supabase = await createClient();

  let query = supabase
    .from("listings")
    .select("*")
    .eq("city_id", city.id)
    .eq("status", "active")
    .order("is_urgent", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(60);

  if (filter === "room") query = query.eq("category", "room_match");
  if (filter === "furniture") query = query.eq("category", "goods").eq("subcategory", "furniture_office");
  if (filter === "items") query = query.eq("category", "goods").eq("subcategory", "items");
  if (q) query = query.ilike("title", `%${q}%`);

  const { data } = await query;
  const listings = (data ?? []) as Listing[];

  return (
    <div className="mx-auto max-w-6xl pt-4 md:pt-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold md:text-5xl">Trouvailles à {city.name}</h1>
          <p className="mt-1 hidden text-ink-soft md:block">Meubles, objets et chambres en coloc, entre étudiants vérifiés.</p>
        </div>
        <Link
          href="/marketplace/new"
          className="hidden shrink-0 rounded-full bg-sticker px-6 py-3.5 font-display text-lg font-extrabold shadow-[3px_3px_0_#1a1b4b] transition-transform hover:-translate-y-0.5 md:block"
        >
          + Vendre en 30 s
        </Link>
      </div>

      <div className="md:mt-6 md:flex md:items-center md:gap-4">
      <form className="mt-4 md:mt-0 md:w-96 md:shrink-0" role="search">
        <input
          name="q"
          defaultValue={q}
          placeholder="Bureau, micro-ondes, chambre…"
          aria-label="Rechercher"
          className="w-full rounded-full bg-white px-5 py-3.5 focus:outline-2 focus:outline-ink"
        />
        {filter !== "all" && <input type="hidden" name="f" value={filter} />}
      </form>

      <div className="mt-4 min-w-0 md:mt-0">
        <Chips
          items={LISTING_FILTERS}
          active={filter}
          hrefFor={(k) => `/marketplace?f=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
        />
      </div>
      </div>

      {filter === "room" && (
        <p className="mt-4 rounded-2xl bg-white p-4 text-sm">
          Mise en relation uniquement. Le bail se signe directement avec le propriétaire : aucune sous-location
          ni reprise de bail payante sur Studeals.
        </p>
      )}

      {listings.length === 0 ? (
        <div className="mx-auto mt-10 max-w-md rounded-3xl bg-white px-6 py-10 text-center md:mt-16">
          <div aria-hidden className="relative mx-auto h-20 w-44">
            <span className="absolute left-0 top-3 -rotate-6 rounded-xl bg-sticker px-3 py-1.5 font-display text-xl font-extrabold shadow-[3px_3px_0_#1a1b4b]">15 €</span>
            <span className="absolute right-0 top-0 rotate-6 rounded-xl bg-paper px-3 py-1.5 font-display text-xl font-extrabold shadow-[3px_3px_0_#1a1b4b]">4 €</span>
          </div>
          <p className="font-display text-2xl font-extrabold">Rien ici pour l&apos;instant.</p>
          <p className="mt-1 text-ink-soft">Sois la première annonce de ta ville dans cette catégorie.</p>
          <Link href="/marketplace/new" className="mt-6 inline-block rounded-full bg-ink px-6 py-3.5 font-semibold text-white">
            Publier une annonce
          </Link>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 md:mt-8 md:gap-x-5 md:gap-y-8 lg:grid-cols-4">
          {listings.map((l) => <ListingCard key={l.id} listing={l} />)}
        </div>
      )}

      <p className="mt-8 text-xs text-ink-soft">
        Classement : annonces « À liquider » d&apos;abord, puis les plus récentes. Aucune mise en avant payante.
        Toutes les annonces sont publiées par des particuliers vérifiés.{" "}
        <Link href="/legal/cgu#classement" className="underline">En savoir plus</Link>
      </p>

      <Link
        href="/marketplace/new"
        className="fixed bottom-20 right-4 z-20 rounded-full bg-sticker px-6 py-4 font-display text-lg font-extrabold shadow-[3px_3px_0_#1a1b4b] md:hidden"
      >
        + Vendre
      </Link>
    </div>
  );
}
