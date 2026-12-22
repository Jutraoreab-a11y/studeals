import Link from "next/link";
import { priceLabel } from "@/components/ListingCard";
import { euros } from "@/lib/format";
import { createClient, requireProfile } from "@/lib/supabase/server";
import type { Gig, Listing } from "@/types/database";
import { AlertForm } from "./AlertForm";

export const metadata = { title: "Mes annonces et alertes | FIGO" };
const STATE = { active: "En ligne", reserved: "Réservée", sold: "Vendue", removed: "Retirée par la modération" } as const;
const GIG_STATE = { open: "En ligne", in_progress: "En cours", completed: "Terminée", cancelled: "Annulée" } as const;

export default async function AccountPage() {
  const me = await requireProfile();
  const supabase = await createClient();
  const [{ data: listings }, { data: gigs }, { data: alerts }] = await Promise.all([
    supabase.from("listings").select("*").eq("seller_id", me.id).order("created_at", { ascending: false }).limit(100),
    supabase.from("gigs").select("*").eq("requester_id", me.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("alerts").select("id, keyword, max_price, city").order("keyword"),
  ]);
  const row = "flex min-h-14 items-center justify-between gap-4 p-4";

  return (
    <div className="space-y-12">
      <section>
        <h1 className="font-display text-4xl font-extrabold">Mes annonces</h1>
        {listings?.length ? (
          <ul className="mt-5 divide-y divide-line rounded-3xl bg-white">
            {(listings as Listing[]).map((l) => {
              const body = <><span className="min-w-0"><b className="block truncate">{l.title}</b><span className="text-sm text-ink-soft">{STATE[l.status]}</span></span><span className="font-display shrink-0 text-xl font-bold">{priceLabel(l)}</span></>;
              return <li key={l.id}>{l.status === "removed" ? <div className={row}>{body}</div> : <Link href={`/marketplace/${l.id}`} className={row}>{body}</Link>}</li>;
            })}
          </ul>
        ) : <p className="mt-3 text-ink-soft">Tu n&apos;as encore rien publié.</p>}
        <Link href="/marketplace/new" className="btn btn-main mt-5">Publier une annonce</Link>
      </section>

      {!!gigs?.length && (
        <section>
          <h2 className="font-display text-2xl font-bold">Mes demandes de coup de main</h2>
          <ul className="mt-4 divide-y divide-line rounded-3xl bg-white">
            {(gigs as Gig[]).map((g) => (
              <li key={g.id}><Link href={`/gigs/${g.id}`} className={row}><span className="min-w-0"><b className="block truncate">{g.title}</b><span className="text-sm text-ink-soft">{GIG_STATE[g.status]}</span></span><span className="font-display shrink-0 text-xl font-bold">{euros(g.reward_amount)}</span></Link></li>
            ))}
          </ul>
        </section>
      )}

      <section id="alertes" className="scroll-mt-24">
        <h2 className="font-display text-2xl font-bold">Mes alertes</h2>
        <p className="mt-1 text-ink-soft">Dès qu&apos;une annonce correspond, tu la retrouves dans ton espace.</p>
        <AlertForm userId={me.id} city={me.city ?? ""} alerts={alerts ?? []} />
      </section>
    </div>
  );
}
