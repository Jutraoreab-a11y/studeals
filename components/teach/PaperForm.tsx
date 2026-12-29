"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/Toaster";
import { call } from "@/lib/auth-client";
import type { Paper } from "@/lib/teach/commun";
import { UeField } from "./UeField";

type Line = { label: string; points: string };
const num = (s: string) => Number(s.replace(",", "."));

/** Ajout ou modification d'une annale. */
export function PaperForm({ paper, years }: { paper?: Paper; years: number[] }) {
  const router = useRouter(), toast = useToast();
  const [ue, setUe] = useState(paper?.ue_code ?? "");
  const [year, setYear] = useState(paper?.year ?? years[0]);
  const [title, setTitle] = useState(paper?.title ?? "");
  const [subject, setSubject] = useState(paper?.subject_text ?? "");
  const [answer, setAnswer] = useState(paper?.answer_key_text ?? "");
  const [pitfalls, setPitfalls] = useState(paper?.pitfalls_text ?? "");
  const [rubric, setRubric] = useState<Line[]>(paper?.rubric_json.length ? paper.rubric_json.map((r) => ({ label: r.label, points: String(r.points).replace(".", ",") })) : [{ label: "", points: "" }]);
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), [asking, setAsking] = useState(false);
  const list = years.includes(year) ? years : [year, ...years];
  const lines = rubric.filter((r) => r.label.trim() || r.points.trim());
  const total = lines.reduce((t, r) => t + (num(r.points) || 0), 0);
  const edit = (i: number, v: Partial<Line>) => setRubric(rubric.map((r, j) => (j === i ? { ...r, ...v } : r)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (lines.some((r) => !r.label.trim() || !r.points.trim() || !(num(r.points) >= 0 && num(r.points) <= 100))) return setError("Chaque ligne du barème a besoin d'un nom et d'un nombre de points.");
    setBusy(true); setError(null);
    const { data, error } = await call(paper ? `/api/teach/annales/${paper.id}` : "/api/teach/annales", paper ? "PATCH" : "POST", {
      ue_code: ue.trim(), year, title, subject_text: subject, answer_key_text: answer, pitfalls_text: pitfalls, rubric_json: lines.map((r) => ({ label: r.label.trim(), points: num(r.points) })),
    });
    setBusy(false);
    if (error || !data) return setError(error ?? "Enregistrement impossible.");
    toast("Annale enregistrée.");
    router.push("/teach/annales"); router.refresh();
  }
  async function remove() {
    setBusy(true);
    const { error } = await call(`/api/teach/annales/${paper!.id}`, "DELETE");
    if (error) { setBusy(false); return setError(error); }
    toast("Annale supprimée.");
    router.push("/teach/annales"); router.refresh();
  }
  const area = (label: string, hint: string, value: string, set: (v: string) => void, max: number, rows: number) => (
    <label className="block font-semibold">{label}<span className="block text-sm font-normal text-ink-soft">{hint}</span>
      <textarea className="field mt-1.5 font-normal" rows={rows} maxLength={max} value={value} onChange={(e) => set(e.target.value)} /></label>
  );
  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="grid gap-5 md:grid-cols-[2fr_1fr]"><UeField value={ue} onChange={setUe} />
        <label className="font-semibold">Session<select className="field mt-1.5 font-normal" value={year} onChange={(e) => setYear(Number(e.target.value))}>{list.map((y) => <option key={y}>{y}</option>)}</select></label></div>
      <label className="block font-semibold">Titre<input required minLength={2} maxLength={120} className="field mt-1.5 font-normal" placeholder="Dossier 1, société Alpha" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      {area("Énoncé", "Colle le texte du sujet.", subject, setSubject, 40_000, 6)}
      <fieldset><legend className="font-semibold">Barème</legend>
        <div className="mt-1.5 space-y-2.5">
          {rubric.map((r, i) => (
            <div key={i} className="flex gap-2">
              <input className="field min-w-0 flex-1" placeholder="Question ou critère" aria-label={`Critère ${i + 1}`} maxLength={200} value={r.label} onChange={(e) => edit(i, { label: e.target.value })} />
              <input className="field w-20 shrink-0" inputMode="decimal" placeholder="Points" aria-label={`Points du critère ${i + 1}`} maxLength={5} value={r.points} onChange={(e) => edit(i, { points: e.target.value })} />
              {rubric.length > 1 && <button type="button" onClick={() => setRubric(rubric.filter((_, j) => j !== i))} aria-label={`Retirer le critère ${i + 1}`} className="grid h-12 w-11 shrink-0 place-items-center text-xl text-ink-soft">×</button>}
            </div>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          {rubric.length < 40 && <button type="button" onClick={() => setRubric([...rubric, { label: "", points: "" }])} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Ajouter une ligne</button>}
          <p className="text-sm text-ink-soft">Total : {total.toLocaleString("fr-FR")} points</p>
        </div>
      </fieldset>
      {area("Corrigé de référence", "Plus il est complet, plus la note est fiable.", answer, setAnswer, 60_000, 8)}
      {area("Pièges connus", "Les erreurs classiques sur ce sujet.", pitfalls, setPitfalls, 10_000, 3)}
      {error && <p role="alert" className="text-signal">{error}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={busy} className="btn btn-main">{busy ? "Un instant…" : "Enregistrer l'annale"}</button>
        {paper && (asking
          ? <><button type="button" disabled={busy} onClick={remove} className="btn bg-signal">Supprimer définitivement</button><button type="button" onClick={() => setAsking(false)} className="min-h-11 font-semibold underline underline-offset-4">Annuler</button></>
          : <button type="button" onClick={() => setAsking(true)} className="min-h-11 font-semibold text-signal underline underline-offset-4">Supprimer</button>)}
      </div>
      {paper && <p className="text-sm text-ink-soft">Tes corrections déjà faites gardent l&apos;annale telle qu&apos;elle était ce jour-là.</p>}
    </form>
  );
}
