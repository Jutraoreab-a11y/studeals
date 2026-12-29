import Link from "next/link";
import { Offer } from "@/components/teach/Offer";
import { Progress, type Point } from "@/components/teach/Progress";
import { canPay } from "@/lib/stripe";
import { createClient, requireProfile } from "@/lib/supabase/server";
import { canTestTeach, settleSession } from "@/lib/teach/abonnement";
import { note, TEACH_QUOTA, ueLabel, type Attempt } from "@/lib/teach/commun";
import { subscription, teachAccess, used } from "@/lib/teach/serveur";

export const metadata = { title: "Teach | FIGO" };
const STATE = { queued: "En attente de correction", running: "Correction en cours", failed: "Correction impossible", done: "" };

export default async function TeachPage() {
  const me = await requireProfile();
  // Retour du formulaire d'abonnement : on demande à Stripe avant d'afficher quoi que ce soit.
  if ((await subscription(me.id))?.session_id) await settleSession(me.id).catch((e) => console.error("[teach abonnement]", (e as Error).message));
  const supabase = await createClient();
  const [{ on }, n, { data, error }] = await Promise.all([
    teachAccess(me), used(me.id),
    supabase.from("teach_attempts").select("id, ue_code, year, status, score_estimate, score_min, score_max, created_at").order("created_at", { ascending: false }).limit(300),
  ]);
  if (error) throw new Error("Corrections illisibles");
  const all = (data ?? []) as Pick<Attempt, "id" | "ue_code" | "year" | "status" | "score_estimate" | "score_min" | "score_max" | "created_at">[];
  const points: Point[] = all.filter((a) => a.status === "done").reverse()
    .map((a) => ({ id: a.id, ue: a.ue_code, year: a.year, at: a.created_at, score: Number(a.score_estimate), min: Number(a.score_min), max: Number(a.score_max) }));
  const left = Math.max(0, TEACH_QUOTA - n);

  return (
    <div className="space-y-10">
      {on ? (
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-extrabold md:text-5xl">Tes progrès</h1>
            <p className="mt-2 text-ink-soft">{left ? `Il te reste ${left} ${left > 1 ? "corrections" : "correction"} ce mois-ci.` : "Tu as utilisé toutes tes corrections du mois. Le compteur repart le 1er."}</p>
          </div>
          {left > 0 && <Link href="/teach/nouvelle" className="btn btn-main">Faire corriger une copie</Link>}
        </section>
      ) : <Offer open={canPay(me)} testable={canTestTeach(me)} />}

      {(on || points.length > 0) && <Progress points={points} />}

      {(on || all.length > 0) && (
        <section>
          <h2 className="font-display mb-3 text-2xl font-bold">Tes copies</h2>
          {all.length ? (
            <ul className="divide-y divide-line rounded-3xl bg-white">
              {all.map((a) => (
                <li key={a.id}>
                  <Link href={`/teach/corrections/${a.id}`} className="flex items-center justify-between gap-4 p-5">
                    <span className="min-w-0"><b className="block break-words">{ueLabel(a.ue_code)}</b>
                      <span className="text-sm text-ink-soft">Session {a.year}, envoyée le {new Date(a.created_at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}</span></span>
                    {a.status === "done"
                      ? <span className="shrink-0 text-right"><b className="font-display text-2xl">{note(a.score_estimate)}<span className="text-base text-ink-soft">/20</span></b><span className="block text-sm text-ink-soft">entre {note(a.score_min)} et {note(a.score_max)}</span></span>
                      : <span className={`shrink-0 text-right text-sm font-semibold ${a.status === "failed" ? "text-signal" : "text-ink-soft"}`}>{STATE[a.status]}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="card text-ink-soft">Aucune copie pour l&apos;instant. Ajoute d&apos;abord une annale avec son corrigé : la note sera plus fiable.</p>}
        </section>
      )}
    </div>
  );
}
