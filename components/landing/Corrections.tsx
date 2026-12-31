import Link from "next/link";
import { euros } from "@/lib/format";
import { MAX_PAGES, TEACH_PRICE, TEACH_QUOTA } from "@/lib/teach/commun";

const GIVES = [
  ["Une note sur 20, avec sa marge", "Tu sais où tu en es avant le jour de l'examen."],
  ["Un avis, comme celui d'un jury", "Ce qui tient, ce qui manque, et les points perdus dossier par dossier."],
  ["Quoi travailler en premier", "Les corrections sont classées par nombre de points à gagner."],
];
const PARTS = [["Dossier 1, coûts", 5, 7], ["Dossier 2, projet", 2, 4], ["Dossier 3, masse salariale", 2.5, 5], ["Dossier 4, performance", 2.5, 4]] as const;
const fr = (n: number) => n.toLocaleString("fr-FR");

/** L'abonnement de correction de copies. */
export function Corrections({ open }: { open: boolean }) {
  const total = PARTS.reduce((s, [, got]) => s + got, 0);
  return (
    <section id="corrections" aria-labelledby="corrections-titre" className="scroll-mt-6 bg-night">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 md:px-8 md:py-24 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div>
          <h2 id="corrections-titre" className="font-display text-balance text-3xl font-extrabold leading-tight md:text-5xl">Fais corriger tes copies avant l&apos;examen</h2>
          <p className="mt-4 max-w-[52ch] text-lg text-ink-soft">Avec Teach, tu composes sur papier, tu envoies ta copie en photo ou en PDF, et tu reçois un rapport complet. Pour le DCG, le DSCG ou un autre examen écrit.</p>
          <dl className="mt-8 space-y-5">
            {GIVES.map(([t, d]) => <div key={t}><dt className="text-lg font-semibold">{t}</dt><dd className="text-ink-soft">{d}</dd></div>)}
          </dl>
          <div className="mt-10 rounded-3xl bg-white p-6">
            <p><span className="font-display text-5xl font-extrabold">{euros(TEACH_PRICE)}</span> <span className="text-ink-soft">par mois</span></p>
            <p className="mt-3 text-ink-soft">{TEACH_QUOTA} copies par mois, {MAX_PAGES} pages chacune. Sans engagement, tu résilies dans tes paramètres.</p>
            {open
              ? <Link href="/auth/login?mode=inscription&next=%2Fteach" className="btn btn-main mt-5 w-full text-lg sm:w-auto">M&apos;abonner aux corrections</Link>
              : <p className="mt-5 font-semibold text-sticker">L&apos;abonnement ouvre bientôt.</p>}
          </div>
        </div>

        <figure className="rounded-3xl bg-white p-6 md:p-8">
          <figcaption className="text-sm text-ink-soft">Exemple de rapport, contrôle de gestion</figcaption>
          <p className="font-display mt-3 text-7xl font-extrabold leading-none text-sticker">{fr(total)}<span className="text-3xl text-ink-soft">/20</span></p>
          <p className="mt-3">Entre <b>11</b> et <b>13</b> le jour de l&apos;examen.</p>
          <ul className="mt-6 space-y-4">
            {PARTS.map(([label, got, max]) => (
              <li key={label}>
                <div className="flex justify-between gap-4 tabular-nums"><span>{label}</span><span className="whitespace-nowrap font-semibold">{fr(got)} sur {max}</span></div>
                <div aria-hidden className="mt-2 h-2 rounded-full bg-paper"><div className="h-2 rounded-full bg-sticker" style={{ width: `${(got / max) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
          <div className="mt-6 border-t border-line pt-5">
            <p className="flex flex-wrap items-baseline justify-between gap-x-4"><b>Raisonner sur l&apos;année</b><span className="text-sm font-semibold text-trust">environ 1,5 point</span></p>
            <p className="mt-1 text-ink-soft">Tes montants sont restés au mois. Multiplie par 12 avant de comparer.</p>
          </div>
          <p className="mt-5 text-sm text-ink-soft">Notes estimées par une intelligence artificielle, qui peut se tromper. Ce ne sont pas des résultats officiels.</p>
        </figure>
      </div>
    </section>
  );
}
