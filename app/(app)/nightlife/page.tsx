import { CityFilter } from "@/components/CityFilter";
import { createClient, requireProfile } from "@/lib/supabase/server";
import { canonicalCity } from "@/lib/villes";
import { CheckinButton } from "./CheckinButton";

export const metadata = { title: "Ce soir | FIGO" };

export default async function NightlifePage({ searchParams }: { searchParams: Promise<{ ville?: string }> }) {
  const { ville } = await searchParams;
  const me = await requireProfile();
  const typed = typeof ville === "string" ? ville.trim().slice(0, 80) : me.city ?? "";
  const city = typed ? canonicalCity(typed) : "";
  const today = new Date().toISOString().slice(0, 10);

  const supabase = await createClient();
  const { data } = city ? await supabase.rpc("venue_tonight", { p_city: city }) : { data: [] };
  const going = new Map(((data ?? []) as { venue_id: string; going: number }[]).map((v) => [v.venue_id, Number(v.going)]));
  const ids = [...going.keys()];
  const [{ data: venues }, { data: deals }, { data: mine }] = ids.length
    ? await Promise.all([
        supabase.from("venues").select("id, name, address").in("id", ids).order("name"),
        supabase.from("venue_deals").select("id, venue_id, label, valid_on").in("venue_id", ids),
        supabase.from("nightlife_checkins").select("venue_id").eq("user_id", me.id).eq("date", today),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];

  return (
    <div>
      <h1 className="font-display text-4xl font-extrabold md:text-5xl">Ce soir{city && ` à ${city}`}</h1>
      <p className="mb-6 mt-2 text-lg text-ink-soft">Les bars partenaires, leurs réductions et combien de membres y vont.</p>
      <CityFilter key={city} city={city} />
      {venues?.length ? (
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {venues.map((v) => {
            const n = going.get(v.id) ?? 0;
            return (
              <li key={v.id} className="card flex flex-col gap-4">
                <div><h2 className="font-display text-2xl font-bold">{v.name}</h2><p className="text-ink-soft">{v.address}</p></div>
                {deals?.filter((d) => d.venue_id === v.id).map((d) => <p key={d.id} className="font-semibold text-sticker">{d.label}{d.valid_on ? `, ${d.valid_on}` : ""}</p>)}
                <p>{n === 0 ? "Personne ne s'est encore annoncé." : n === 1 ? "1 membre y va." : `${n} membres y vont.`}</p>
                <div className="mt-auto"><CheckinButton venueId={v.id} userId={me.id} today={today} going={!!mine?.some((m) => m.venue_id === v.id)} /></div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="card mt-8 py-12 text-center">
          <p className="font-display text-2xl font-extrabold">{city ? "Pas encore de bar partenaire ici." : "Choisis ta ville pour voir les bars."}</p>
          <p className="mt-2 text-ink-soft">Tu connais un bar qui devrait y être ? Envoie-lui l&apos;adresse {`${(process.env.NEXT_PUBLIC_APP_URL ?? "").replace("https://", "")}/partenaires`}</p>
        </div>
      )}
    </div>
  );
}
