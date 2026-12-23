import Link from "next/link";
import { ListingGrid } from "@/components/ListingCard";
import { SearchBar } from "@/components/SearchBar";
import { timeAgo } from "@/lib/format";
import { norm } from "@/lib/listings";
import { displayName } from "@/lib/profile";
import { createClient, requireProfile } from "@/lib/supabase/server";
import type { Listing } from "@/types/database";
import { ClearNotifs } from "./ClearNotifs";

export const metadata = { title: "Mon espace | FIGO" };

export default async function SpacePage() {
  const me = await requireProfile();
  const supabase = await createClient();
  let recent = supabase.from("listings").select("*").in("status", ["active", "reserved"]).neq("seller_id", me.id)
    .order("created_at", { ascending: false }).limit(8);
  if (me.city) recent = recent.eq("city_key", norm(me.city));
  const [{ data: listings }, { data: notifs }, { count: mine }, { count: orders }] = await Promise.all([
    recent,
    supabase.from("notifications").select("id, title, href, created_at").order("created_at", { ascending: false }).limit(5),
    supabase.from("listings").select("id", { count: "exact", head: true }).eq("seller_id", me.id).in("status", ["active", "reserved"]),
    supabase.from("transactions").select("id", { count: "exact", head: true }).in("status", ["held", "disputed"]),
  ]);

  return (
    <div className="space-y-12">
      <section>
        <h1 className="font-display text-4xl font-extrabold md:text-6xl">Salut {displayName(me)}</h1>
        <p className="mb-6 mt-2 text-lg text-ink-soft">Qu&apos;est-ce qu&apos;il te faut aujourd&apos;hui ?</p>
        <SearchBar city={me.city ?? ""} />
      </section>

      <section aria-label="Publier" className="grid gap-4 md:grid-cols-[1.4fr_1fr_1fr]">
        <Link href="/marketplace/new" className="rounded-3xl bg-sticker p-6 transition-transform hover:-translate-y-0.5 md:p-8">
          <span className="font-display block text-3xl font-extrabold">Publier une annonce</span>
          <span className="mt-1 block">Une photo, un prix, ta ville. C&apos;est en ligne tout de suite.</span>
        </Link>
        <Link href="/account" className="rounded-3xl bg-white p-6 transition-transform hover:-translate-y-0.5 md:p-8">
          <span className="font-display block text-3xl font-extrabold">Mes annonces</span>
          <span className="mt-1 block text-ink-soft">{mine ? `${mine} en ligne en ce moment` : "Aucune en ligne pour l'instant"}</span>
        </Link>
        <Link href="/commandes" className="rounded-3xl bg-white p-6 transition-transform hover:-translate-y-0.5 md:p-8">
          <span className="font-display block text-3xl font-extrabold">Achats et ventes</span>
          <span className="mt-1 block text-ink-soft">{orders ? `${orders} en cours` : "Suis tes commandes et ton argent"}</span>
        </Link>
      </section>

      {!!notifs?.length && (
        <section>
          <div className="flex items-center justify-between"><h2 className="font-display text-2xl font-bold">Du nouveau pour toi</h2><ClearNotifs userId={me.id} /></div>
          <ul className="mt-3 divide-y divide-line rounded-2xl bg-white">
            {notifs.map((n) => {
              const body = <><span className="font-semibold">{n.title}</span><span className="block text-sm text-ink-soft">{timeAgo(n.created_at)}</span></>;
              return <li key={n.id}>{n.href ? <Link href={n.href} className="block p-4">{body}</Link> : <div className="p-4">{body}</div>}</li>;
            })}
          </ul>
        </section>
      )}

      <section>
        <h2 className="font-display mb-4 text-2xl font-bold">{me.city ? `Dernières annonces à ${me.city}` : "Dernières annonces"}</h2>
        {listings?.length ? <ListingGrid listings={listings as Listing[]} /> : (
          <div className="card">
            <p className="font-semibold">{me.city ? "Rien dans ta ville pour l'instant." : "Aucune annonce pour l'instant."}</p>
            <p className="mt-1 text-ink-soft">
              {me.city ? <>Regarde <Link href="/marketplace" className="underline">dans toutes les villes</Link>, ou crée une <Link href="/account#alertes" className="underline">alerte</Link> pour être prévenu.</> : "Sois la première personne à publier."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
