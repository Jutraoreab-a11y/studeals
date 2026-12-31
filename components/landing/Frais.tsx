import { euros } from "@/lib/format";
import { FEE_PERCENT, SELLER_PERCENT, sellerFee, sellerNet, totals } from "@/lib/pricing";

const PRICE = 20;

/** Les frais, calculés avec les vraies règles de paiement. */
export function Frais() {
  const t = totals(PRICE);
  const sides = [
    { title: "Tu achètes", rows: [["Prix de l'objet", euros(t.price)], [`Protection (${FEE_PERCENT} % + 0,70 €)`, euros(t.fee)]], total: ["Tu paies", euros(t.total)], after: "Plus l'envoi, si tu choisis un colis. Le total s'affiche avant de payer." },
    { title: "Tu vends", rows: [["Prix de l'objet", euros(t.price)], [`Commission (${SELLER_PERCENT} %)`, `- ${euros(sellerFee(PRICE))}`]], total: ["Tu reçois", euros(sellerNet(PRICE))], after: "Publier est gratuit. Aucune commission si la vente est annulée ou remboursée." },
  ];
  return (
    <section id="tarifs" aria-labelledby="tarifs-titre" className="mx-auto max-w-6xl scroll-mt-6 px-4 py-16 md:px-8 md:py-24">
      <h2 id="tarifs-titre" className="font-display max-w-[20ch] text-balance text-3xl font-extrabold leading-tight md:text-5xl">Des frais seulement quand ça se vend</h2>
      <p className="mt-4 text-lg text-ink-soft">Exemple avec un objet à {euros(PRICE)}, remis en main propre.</p>
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {sides.map((s) => (
          <div key={s.title} className="rounded-3xl bg-white p-6 md:p-8">
            <h3 className="font-display text-2xl font-extrabold">{s.title}</h3>
            <dl className="mt-6 tabular-nums">
              {s.rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2 text-ink-soft"><dt>{k}</dt><dd className="whitespace-nowrap">{v}</dd></div>)}
              <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-line pt-4"><dt className="font-semibold">{s.total[0]}</dt><dd className="font-display whitespace-nowrap text-4xl font-extrabold">{s.total[1]}</dd></div>
            </dl>
            <p className="mt-6 text-sm text-ink-soft">{s.after}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
