import Link from "next/link";
import { CityFilter } from "@/components/CityFilter";
import { euros, gigCategoryLabel, timeAgo } from "@/lib/format";
import { norm } from "@/lib/listings";
import { createClient, requireProfile } from "@/lib/supabase/server";
import { canonicalCity } from "@/lib/villes";
import type { Gig } from "@/types/database";

export const metadata = { title: "Coups de main | FIGO" };

export default async function GigsPage({ searchParams }: { searchParams: Promise<{ ville?: string }> }) {
  const { ville } = await searchParams;
  const me = await requireProfile();
  const typed = typeof ville === "string" ? ville.trim().slice(0, 80) : me.city ?? "";
  const city = typed ? canonicalCity(typed) : "";
  let query = (await createClient()).from("gigs").select("*").eq("status", "open");
  if (city) query = query.eq("city_key", norm(city));
  const { data } = await query.order("is_sos", { ascending: false }).order("created_at", { ascending: false }).limit(60);
  const gigs = (data ?? []) as Gig[];

  return (
    <div>
      <h1 className="font-display text-4xl font-extrabold md:text-5xl">Coups de main{city && ` à ${city}`}</h1>
      <p className="mb-6 mt-2 text-lg text-ink-soft">Courses, laverie, déménagement. Vous vous réglez entre vous, une fois le service rendu.</p>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <CityFilter key={city} city={city} />
        <Link href="/gigs/new" className="btn btn-line">Demander un coup de main</Link>
      </div>

      {gigs.length ? (
        <ul className="mt-8 divide-y divide-line rounded-3xl bg-white px-5">
          {gigs.map((g) => (
            <li key={g.id}>
              <Link href={`/gigs/${g.id}`} className="flex items-center gap-4 py-4">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-lg font-semibold">{g.title}</span>
                  <span className="block text-sm text-ink-soft">{g.is_sos && <b className="text-signal">Urgent, </b>}{gigCategoryLabel(g.category)}, {g.city}, {timeAgo(g.created_at)}</span>
                </span>
                <span className="font-display shrink-0 text-2xl font-extrabold">{euros(g.reward_amount)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="card mt-8 py-12 text-center">
          <p className="font-display text-2xl font-extrabold">Personne n&apos;a besoin d&apos;aide pour l&apos;instant.</p>
          <p className="mt-2 text-ink-soft">Tu cherches quelqu&apos;un ? Publie ta demande.</p>
        </div>
      )}
    </div>
  );
}
