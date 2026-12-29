import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { DeleteCopy, Waiting } from "@/components/teach/ReportActions";
import { createClient, requireProfile } from "@/lib/supabase/server";
import { note, NOTICE, ueLabel, type Attempt } from "@/lib/teach/commun";

export const metadata = { title: "Rapport de correction | FIGO Teach" };
const pct = (n: number) => `${Math.min(100, Math.max(0, n * 5))}%`;

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  await requireProfile();
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const { data } = await (await createClient()).from("teach_attempts").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const a = data as Attempt;
  const [est, min, max] = [Number(a.score_estimate), Number(a.score_min), Number(a.score_max)];
  return (
    <article className="max-w-4xl space-y-10">
      <header>
        <h1 className="font-display text-3xl font-extrabold md:text-4xl">{ueLabel(a.ue_code)}</h1>
        <p className="mt-2 text-ink-soft">Session {a.year}{a.paper_snapshot ? `, ${a.paper_snapshot.title}` : ", sans corrigé de référence"}{a.duration_minutes ? `, faite en ${a.duration_minutes} minutes` : ""}</p>
      </header>

      {(a.status === "queued" || a.status === "running") && <Waiting id={a.id} running={a.status === "running"} />}
      {a.status === "failed" && <section className="card"><h2 className="font-display text-2xl font-bold text-signal">Correction impossible</h2><p className="mt-2">{a.error}</p><Link href="/teach/nouvelle" className="btn btn-main mt-4">Renvoyer une copie</Link></section>}

      {a.status === "done" && <>
        <section className="card md:p-8" aria-label="Note estimée">
          <p className="font-display text-7xl font-extrabold leading-none text-sticker">{note(est)}<span className="text-3xl text-ink-soft">/20</span></p>
          <p className="mt-3 text-lg">Entre <b>{note(min)}</b> et <b>{note(max)}</b> le jour de l&apos;examen.</p>
          <div aria-hidden className="relative mt-5 h-3 rounded-full bg-paper">
            <div className="absolute inset-y-0 rounded-full bg-sticker/40" style={{ left: pct(min), width: pct(max - min) }} />
            <div className="absolute -inset-y-1 w-1.5 -translate-x-1/2 rounded-full bg-sticker" style={{ left: pct(est) }} />
          </div>
          <div aria-hidden className="mt-1.5 flex justify-between text-sm text-ink-soft"><span>0</span><span>10</span><span>20</span></div>
          <p className="mt-5 border-t border-line pt-4 text-sm text-ink-soft">{NOTICE}. Note donnée par une intelligence artificielle, qui peut se tromper.</p>
        </section>

        <section><h2 className="font-display mb-3 text-2xl font-bold">L&apos;avis du jury</h2><p className="max-w-[65ch] whitespace-pre-line text-lg leading-relaxed">{a.jury_feedback}</p></section>

        <section><h2 className="font-display mb-3 text-2xl font-bold">Ce qui te fera gagner des points</h2>
          <ol className="space-y-3">{a.improvements_json.map((i, n) => (
            <li key={n} className="card"><div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><h3 className="text-lg font-semibold">{i.title}</h3><p className="text-sm font-semibold text-trust">{i.impact}</p></div><p className="mt-2 text-ink-soft">{i.action}</p></li>
          ))}</ol></section>

        <section><h2 className="font-display mb-3 text-2xl font-bold">Détail des points</h2>
          <ul className="divide-y divide-line rounded-3xl bg-white px-5">{a.criteria_json.map((c, n) => (
            <li key={n} className="py-4"><div className="flex items-baseline justify-between gap-4"><h3 className="font-semibold">{c.label}</h3><p className="shrink-0 font-semibold">{note(c.score)} sur {note(c.max)}</p></div>
              <div aria-hidden className="mt-2 h-2 rounded-full bg-paper"><div className="h-2 rounded-full bg-sticker" style={{ width: `${(c.score / c.max) * 100}%` }} /></div>
              {c.comment && <p className="mt-2 text-ink-soft">{c.comment}</p>}</li>
          ))}</ul></section>
      </>}

      <section><h2 className="font-display mb-3 text-2xl font-bold">Ta copie</h2>
        <ol className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">{a.file_paths.map((_, i) => (
          <li key={i}><a href={`/api/teach/corrections/${a.id}/page?n=${i + 1}`} target="_blank" className="block overflow-hidden rounded-2xl bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/teach/corrections/${a.id}/page?n=${i + 1}`} alt={`Page ${i + 1} de ta copie`} className="aspect-[3/4] w-full object-cover" /></a></li>
        ))}</ol>
        {a.status !== "running" && <DeleteCopy id={a.id} />}
      </section>
    </article>
  );
}
