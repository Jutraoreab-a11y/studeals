import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, requireProfile } from "@/lib/supabase/server";
import { ueLabel, type Paper } from "@/lib/teach/commun";
import { teachAccess } from "@/lib/teach/serveur";

export const metadata = { title: "Annales et corrigés | FIGO Teach" };

export default async function PapersPage({ searchParams }: { searchParams: Promise<{ ue?: string }> }) {
  const me = await requireProfile();
  if (!(await teachAccess(me)).on) redirect("/teach");
  const { ue } = await searchParams;
  const { data, error } = await (await createClient()).from("teach_past_papers").select("id, ue_code, year, title, answer_key_text, rubric_json").order("ue_code").order("year", { ascending: false });
  if (error) throw new Error("Annales illisibles");
  const all = (data ?? []) as Pick<Paper, "id" | "ue_code" | "year" | "title" | "answer_key_text" | "rubric_json">[];
  const codes = [...new Set(all.map((p) => p.ue_code))].sort((a, b) => a.localeCompare(b, "fr", { numeric: true }));
  const shown = typeof ue === "string" && codes.includes(ue) ? [ue] : codes;
  const chip = (on: boolean) => `inline-flex min-h-11 items-center rounded-full border-2 px-4 text-sm font-semibold ${on ? "border-sticker" : "border-line"}`;
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-display text-4xl font-extrabold">Annales et corrigés</h1><p className="mt-2 text-ink-soft">Tes sujets des sept dernières sessions. Toi seul les vois.</p></div>
        <Link href="/teach/annales/new" className="btn btn-main">Ajouter une annale</Link>
      </div>
      {codes.length > 1 && <nav aria-label="Filtrer par matière" className="flex flex-wrap gap-2"><Link href="/teach/annales" className={chip(shown.length > 1)}>Toutes</Link>{codes.map((c) => <Link key={c} href={`/teach/annales?ue=${encodeURIComponent(c)}`} className={chip(shown.length === 1 && shown[0] === c)}>{c}</Link>)}</nav>}
      {!all.length && <p className="card text-ink-soft">Aucune annale. Commence par la dernière session de ta matière la plus difficile.</p>}
      {shown.map((c) => (
        <section key={c}>
          <h2 className="font-display mb-3 text-2xl font-bold">{ueLabel(c)}</h2>
          <ul className="divide-y divide-line rounded-3xl bg-white">
            {all.filter((p) => p.ue_code === c).map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-4">
                <div className="min-w-0"><p className="break-words font-semibold">{p.year}, {p.title}</p>
                  <p className="text-sm text-ink-soft">{p.answer_key_text ? "Corrigé ajouté" : "Sans corrigé"}{p.rubric_json.length ? ", barème ajouté" : ", sans barème"}</p></div>
                <div className="flex gap-5"><Link href={`/teach/annales/${p.id}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Modifier</Link>
                  <Link href={`/teach/nouvelle?annale=${p.id}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Corriger une copie</Link></div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
