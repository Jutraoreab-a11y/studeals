"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { note, ueLabel } from "@/lib/teach/commun";

export type Point = { id: string; ue: string; year: number; at: string; score: number; min: number; max: number };
/** Couleurs contrôlées sur le fond des cartes, daltonisme compris. L'ordre est fixe : une matière garde la sienne. */
const COLORS = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"];
const H = 300, TOP = 16, BOTTOM = 34, LEFT = 34, RIGHT = 16;
const day = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" });

/** Évolution des notes : une courbe par matière, la moyenne visée et un tableau équivalent. */
export function Progress({ points }: { points: Point[] }) {
  const ues = useMemo(() => [...new Set(points.map((p) => p.ue))], [points]);
  const color = (ue: string) => COLORS[ues.indexOf(ue) % COLORS.length];
  const [shown, setShown] = useState<string[]>(() => ues.slice(0, COLORS.length));
  const [goal, setGoal] = useState(10);
  const [by, setBy] = useState<"date" | "year">("date");
  const [hover, setHover] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640), [ready, setReady] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    const o = new ResizeObserver(([e]) => { setW(Math.max(260, e.contentRect.width)); setReady(true); });
    o.observe(box.current);
    return () => o.disconnect();
  }, []);

  // Par date : une place par copie. Par session : la moyenne des copies d'une même année d'annale.
  const seen = points.filter((p) => shown.includes(p.ue));
  const slots = by === "date" ? seen.map((p) => p.id) : [...new Set(seen.map((p) => p.year))].sort((a, b) => a - b).map(String);
  const dots = by === "date" ? seen.map((p) => ({ ...p, slot: p.id, n: 1 })) : slots.flatMap((s) => shown.flatMap((ue) => {
    const l = seen.filter((p) => p.ue === ue && String(p.year) === s);
    const avg = (k: "score" | "min" | "max") => l.reduce((t, p) => t + p[k], 0) / l.length;
    return l.length ? [{ ...l[0], id: ue + s, slot: s, n: l.length, score: avg("score"), min: avg("min"), max: avg("max") }] : [];
  }));
  const x = (s: string) => { const i = slots.indexOf(s), span = w - LEFT - RIGHT; return slots.length < 2 ? LEFT + span / 2 : LEFT + 12 + (i * (span - 24)) / (slots.length - 1); };
  const y = (v: number) => TOP + (1 - v / 20) * (H - TOP - BOTTOM);
  const label = (s: string) => (by === "year" ? s : day(points.find((p) => p.id === s)!.at));
  const every = Math.max(1, Math.ceil(slots.length / Math.max(2, Math.floor(w / 72))));
  const at = hover !== null && slots[hover] ? dots.filter((d) => d.slot === slots[hover]) : [];
  const pick = (clientX: number) => {
    const px = clientX - box.current!.getBoundingClientRect().left;
    setHover(slots.reduce((best, s, i) => (Math.abs(x(s) - px) < Math.abs(x(slots[best]) - px) ? i : best), 0));
  };
  const toggle = (ue: string) => { setHover(null); setShown((l) => (l.includes(ue) ? (l.length > 1 ? l.filter((u) => u !== ue) : l) : l.length < COLORS.length ? [...l, ue] : l)); };
  const chip = (on: boolean) => `inline-flex min-h-11 items-center gap-2 rounded-full border-2 px-4 text-sm font-semibold ${on ? "border-ink-soft" : "border-line text-ink-soft"}`;

  if (!points.length) return (
    <section className="card">
      <h2 className="font-display text-2xl font-bold">Ta courbe</h2>
      <p className="mt-2 text-ink-soft">Elle apparaît dès ta première copie corrigée, avec une couleur par matière.</p>
    </section>
  );
  return (
    <section className="card space-y-5" aria-labelledby="courbe">
      <h2 id="courbe" className="font-display text-2xl font-bold">Évolution des notes</h2>
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <fieldset className="flex flex-wrap items-center gap-2"><legend className="sr-only">Matières affichées</legend>
          {ues.map((ue) => (
            <button key={ue} type="button" aria-pressed={shown.includes(ue)} title={ueLabel(ue)} onClick={() => toggle(ue)} className={chip(shown.includes(ue))}>
              <span aria-hidden className="h-3 w-3 rounded-full" style={{ background: shown.includes(ue) ? color(ue) : "var(--color-line)" }} />{ue}
            </button>
          ))}
        </fieldset>
        <div className="flex flex-wrap gap-2">
          <label className="flex items-center gap-2 text-sm font-semibold">Afficher
            <select value={by} onChange={(e) => { setHover(null); setBy(e.target.value as "date" | "year"); }} className="field min-h-11 w-auto py-1"><option value="date">par copie</option><option value="year">par session</option></select></label>
          <label className="flex items-center gap-2 text-sm font-semibold">Objectif
            <select value={goal} onChange={(e) => setGoal(Number(e.target.value))} className="field min-h-11 w-auto py-1">{[10, 12, 13, 14, 16].map((g) => <option key={g} value={g}>{g}/20</option>)}</select></label>
        </div>
      </div>

      <div ref={box} className="relative" onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setHover(null)}>
        <svg className={ready ? "" : "invisible"} width="100%" height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label="Notes sur 20, une courbe par matière. Les valeurs sont dans le tableau en dessous.">
          {[0, 5, 10, 15, 20].map((v) => <g key={v}><line x1={LEFT} x2={w - RIGHT} y1={y(v)} y2={y(v)} stroke="var(--color-line)" /><text x={LEFT - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="var(--color-ink-soft)">{v}</text></g>)}
          {slots.map((s, i) => i % every === 0 && <text key={s} x={x(s)} y={H - 10} textAnchor="middle" fontSize="12" fill="var(--color-ink-soft)">{label(s)}</text>)}
          <line x1={LEFT} x2={w - RIGHT} y1={y(goal)} y2={y(goal)} stroke="var(--color-ink)" strokeWidth="1.5" strokeDasharray="5 5" />
          <text x={w - RIGHT} y={y(goal) - 7} textAnchor="end" fontSize="12" fontWeight="600" fill="var(--color-ink)">Objectif {goal}</text>
          {hover !== null && slots[hover] && <line x1={x(slots[hover])} x2={x(slots[hover])} y1={TOP} y2={H - BOTTOM} stroke="var(--color-ink-soft)" />}
          {shown.map((ue) => {
            const l = dots.filter((d) => d.ue === ue);
            return <g key={ue}>
              <polyline points={l.map((d) => `${x(d.slot)},${y(d.score)}`).join(" ")} fill="none" stroke={color(ue)} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              {l.map((d) => <circle key={d.id} cx={x(d.slot)} cy={y(d.score)} r="5" fill={color(ue)} stroke="var(--color-white)" strokeWidth="2" />)}
            </g>;
          })}
        </svg>
        {at.length > 0 && (
          <div className="pointer-events-none absolute top-2 z-10 w-max max-w-[220px] rounded-2xl border-2 border-line bg-paper p-3 text-sm shadow-xl"
            style={x(at[0].slot) > w / 2 ? { right: w - x(at[0].slot) + 12 } : { left: x(at[0].slot) + 12 }}>
            <p className="text-ink-soft">{by === "year" ? `Session ${at[0].slot}` : `${day(at[0].at)}, session ${at[0].year}`}</p>
            {at.map((d) => <p key={d.id} className="mt-1"><span aria-hidden className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: color(d.ue) }} /><b>{note(d.score)}/20</b> {d.ue}<span className="block text-ink-soft">entre {note(d.min)} et {note(d.max)}{d.n > 1 ? `, moyenne de ${d.n} copies` : ""}</span></p>)}
          </div>
        )}
      </div>

      <details><summary className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Voir les notes en tableau</summary>
        <div className="overflow-x-auto"><table className="w-full min-w-[420px] text-left text-sm">
          <thead className="text-ink-soft"><tr>{["Date", "Matière", "Session", "Note", "Fourchette"].map((h) => <th key={h} className="py-2 pr-4 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">{[...seen].reverse().map((p) => <tr key={p.id}><td className="py-2 pr-4">{day(p.at)}</td><td className="pr-4">{p.ue}</td><td className="pr-4">{p.year}</td><td className="pr-4 font-semibold">{note(p.score)}</td><td>{note(p.min)} à {note(p.max)}</td></tr>)}</tbody>
        </table></div>
      </details>
      <p className="text-sm text-ink-soft">Notes estimées, hors barème officiel.</p>
    </section>
  );
}
