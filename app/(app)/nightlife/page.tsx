import { createClient, requireProfile } from "@/lib/supabase/server";
import { CarteSoir } from "./CarteSoir";

export const metadata = { title: "Ce soir | FIGO" };
type Deal = { id: string; label: string; valid_on: string | null; venues: { name: string; address: string | null; city: string | null; is_active: boolean } | null };

export default async function NightlifePage() {
  await requireProfile();
  const { data } = await (await createClient()).from("venue_deals").select("id, label, valid_on, venues(name, address, city, is_active)").limit(50);
  const deals = ((data ?? []) as unknown as Deal[]).filter((d) => d.venues?.is_active);
  return (
    <div>
      <h1 className="font-display text-4xl font-extrabold md:text-5xl">Ce soir à Paris</h1>
      <p className="mb-6 mt-2 text-lg text-ink-soft">Un point jaune, c&apos;est quelqu&apos;un de FIGO. Jamais de nom.</p>
      <CarteSoir />
      {deals.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl font-bold">Réductions partenaires</h2>
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {deals.map((d) => (
              <li key={d.id} className="card">
                <p className="font-semibold text-sticker">{d.label}{d.valid_on ? `, ${d.valid_on}` : ""}</p>
                <p className="mt-1">{d.venues!.name}</p>
                <p className="text-ink-soft">{[d.venues!.address, d.venues!.city].filter(Boolean).join(", ")}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
