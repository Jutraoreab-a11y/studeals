"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { call } from "@/lib/auth-client";
import { MAX_PAGES } from "@/lib/teach/commun";
import { toPages } from "@/lib/teach/pages";
import { UeField } from "./UeField";

type Page = { key: string; blob: Blob; url: string; path?: string };
type Choice = { id: string; ue_code: string; year: number; title: string };

/** Dépôt d'une copie papier : matière, session, pages, puis correction. */
export function CopyForm({ papers, years, start }: { papers: Choice[]; years: number[]; start?: string }) {
  const router = useRouter();
  const first = papers.find((p) => p.id === start);
  const [ue, setUe] = useState(first?.ue_code ?? ""), [year, setYear] = useState(first?.year ?? years[0]), [paper, setPaper] = useState(first?.id ?? "");
  const [minutes, setMinutes] = useState(""), [pages, setPages] = useState<Page[]>([]);
  const [step, setStep] = useState<string | null>(null), [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const live = useRef<Page[]>([]);
  live.current = pages;
  useEffect(() => () => live.current.forEach((p) => URL.revokeObjectURL(p.url)), []);
  const list = papers.filter((p) => p.ue_code === ue.trim() && p.year === year);
  const chosen = list.find((p) => p.id === paper) ?? list[0];
  const allYears = [...new Set([...years, ...papers.map((p) => p.year)])].sort((a, b) => b - a);

  async function add(files: File[]) {
    setError(null);
    let all = [...pages];
    for (const f of files) {
      if (all.length >= MAX_PAGES) { setError(`${MAX_PAGES} pages au maximum.`); break; }
      setStep(`Préparation de « ${f.name} »…`);
      try {
        const { pages: made, cut } = await toPages(f, MAX_PAGES - all.length);
        all = [...all, ...made.map((blob) => ({ key: crypto.randomUUID(), blob, url: URL.createObjectURL(blob) }))];
        if (cut) setError(`Ce fichier est trop long : seules les ${MAX_PAGES} premières pages de ta copie sont gardées, la fin ne sera pas corrigée.`);
      } catch { setError(`« ${f.name} » n'est pas lisible. Envoie une photo JPG ou PNG, ou un PDF sans mot de passe.`); }
      setPages(all);
    }
    setStep(null);
  }
  const move = (i: number, by: number) => { const l = [...pages]; [l[i], l[i + by]] = [l[i + by], l[i]]; setPages(l); };
  const drop = (p: Page) => { URL.revokeObjectURL(p.url); setPages(pages.filter((x) => x !== p)); };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!pages.length) return setError("Ajoute au moins une page.");
    setError(null);
    const sent = [...pages];
    try {
      // Trois pages à la fois : une copie de 20 pages part trois fois plus vite. Une page déjà envoyée ne repart pas.
      const todo = sent.flatMap((p, i) => (p.path ? [] : [i]));
      const count = () => setStep(`Envoi des pages : ${sent.filter((p) => p.path).length} sur ${sent.length}…`);
      const worker = async () => {
        for (let i = todo.shift(); i !== undefined; i = todo.shift()) {
          const res = await fetch("/api/teach/copies", { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: sent[i].blob });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error ?? "Envoi impossible. Réessaie.");
          sent[i] = { ...sent[i], path: data.path };
          setPages([...sent]); count();
        }
      };
      count();
      const ends = await Promise.allSettled([worker(), worker(), worker()]);
      const bad = ends.find((r) => r.status === "rejected");
      if (bad) throw bad.reason;
    } catch (err) { setStep(null); return setError(err instanceof TypeError ? "Pas de connexion internet. Réessaie." : (err as Error).message); }
    setStep("Dépôt de la copie…");
    const { data, error } = await call("/api/teach/corrections", "POST", { ue_code: ue.trim(), year, paperId: chosen?.id ?? null, duration_minutes: minutes ? Number(minutes) : null, files: sent.map((p) => p.path) });
    if (error || !data) { setStep(null); if (error?.startsWith("Une page")) setPages(sent.map(({ path: _, ...p }) => p)); return setError(error ?? "Dépôt impossible."); }
    router.push(`/teach/corrections/${data.id}`);
  }

  return (
    <form onSubmit={submit} className="space-y-7">
      <div className="grid gap-5 md:grid-cols-[2fr_1fr]"><UeField value={ue} onChange={setUe} />
        <label className="font-semibold">Session<select className="field mt-1.5 font-normal" value={year} onChange={(e) => setYear(Number(e.target.value))}>{allYears.map((y) => <option key={y}>{y}</option>)}</select></label></div>
      {ue.trim() && (list.length ? (
        <label className="block font-semibold">Annale de référence<select className="field mt-1.5 font-normal" value={chosen?.id} onChange={(e) => setPaper(e.target.value)}>{list.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
      ) : <p className="rounded-2xl border-2 border-line p-4 text-ink-soft">Tu n&apos;as pas de corrigé pour cette session. La note sera moins précise. <Link href="/teach/annales/new" className="text-ink underline">Ajouter une annale</Link></p>)}
      <label className="block font-semibold">Temps passé, en minutes<span className="block text-sm font-normal text-ink-soft">Facultatif</span>
        <input className="field mt-1.5 max-w-40 font-normal" inputMode="numeric" maxLength={3} placeholder="180" value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/\D/g, "").slice(0, 3))} /></label>

      <fieldset><legend className="font-semibold">Ta copie</legend>
        <p className="text-sm text-ink-soft">Photos ou PDF, {MAX_PAGES} pages au maximum. Une page par photo, bien à plat et bien éclairée. Cache ton nom si tu préfères.</p>
        {pages.length > 0 && (
          <ol className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {pages.map((p, i) => (
              <li key={p.key} className="overflow-hidden rounded-2xl bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={`Page ${i + 1}`} className="aspect-[3/4] w-full object-cover" />
                <div className="flex items-center justify-between px-1">
                  <button type="button" disabled={!i || !!step} onClick={() => move(i, -1)} aria-label={`Avancer la page ${i + 1}`} className="grid h-11 w-9 place-items-center disabled:opacity-30">←</button>
                  <span className="text-sm font-semibold">{i + 1}</span>
                  <button type="button" disabled={i === pages.length - 1 || !!step} onClick={() => move(i, 1)} aria-label={`Reculer la page ${i + 1}`} className="grid h-11 w-9 place-items-center disabled:opacity-30">→</button>
                  <button type="button" disabled={!!step} onClick={() => drop(p)} aria-label={`Retirer la page ${i + 1}`} className="grid h-11 w-9 place-items-center text-xl text-signal disabled:opacity-30">×</button>
                </div>
              </li>
            ))}
          </ol>
        )}
        <input ref={input} type="file" accept="image/*,application/pdf" multiple hidden onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; add(f); }} />
        {pages.length < MAX_PAGES && <button type="button" disabled={!!step} onClick={() => input.current?.click()} className="btn btn-line mt-3 w-full">{pages.length ? "Ajouter des pages" : "Choisir les photos ou le PDF"}</button>}
      </fieldset>

      {error && <p role="alert" className="text-signal">{error}</p>}
      <button disabled={!!step || !pages.length || !ue.trim()} className="btn btn-main w-full text-lg">{step ?? "Faire corriger ma copie"}</button>
      <p className="text-sm text-ink-soft">Ta copie est lue par Claude, une intelligence artificielle d&apos;Anthropic. Personne d&apos;autre sur FIGO ne peut la voir.</p>
    </form>
  );
}
