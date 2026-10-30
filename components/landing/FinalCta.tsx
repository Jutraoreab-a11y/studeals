import Link from "next/link";

const FLOATING = [
  { p: "15 €", c: "bg-sticker", pos: "left-[4%] top-[14%] -rotate-6" },
  { p: "SOS 12 €", c: "bg-signal text-white", pos: "right-[6%] top-[10%] rotate-6" },
  { p: "4 €", c: "bg-white", pos: "left-[9%] bottom-[12%] rotate-3" },
  { p: "Libre", c: "bg-white", pos: "right-[10%] bottom-[16%] -rotate-3" },
];

/** Dernier appel avant le footer : une promesse concrète et les deux actions. */
export function FinalCta() {
  return (
    <section className="dot-grid relative overflow-hidden px-4 py-20 md:py-32">
      {FLOATING.map((f) => (
        <span
          key={f.p}
          aria-hidden
          className={`font-display absolute hidden rounded-2xl px-4 py-2 text-2xl font-extrabold text-[#1a1b4b] shadow-[3px_3px_0_#1a1b4b] lg:block ${f.c} ${f.pos}`}
        >
          {f.p}
        </span>
      ))}
      <div className="relative mx-auto max-w-3xl text-center">
        <h2 className="font-display text-4xl font-extrabold leading-[1.02] sm:text-5xl md:text-7xl">
          Ton prochain bureau est peut-être à 400 mètres.
        </h2>
        <p className="mx-auto mt-5 max-w-[42ch] text-lg text-ink-soft md:text-xl">
          Inscription en 30 secondes. Vérification d&apos;identité avant ta première vente ou ton premier achat.
        </p>
        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/marketplace"
            className="rounded-full bg-ink px-8 py-5 font-display text-xl font-extrabold text-white shadow-[4px_4px_0_#ffe14d] transition-transform hover:-translate-y-0.5"
          >
            Voir les trouvailles
          </Link>
          <Link
            href="/marketplace/new"
            className="rounded-full border-[3px] border-ink bg-white px-8 py-[1.1rem] font-display text-xl font-extrabold transition-transform hover:-translate-y-0.5"
          >
            Vendre en 30 s
          </Link>
        </div>
      </div>
    </section>
  );
}
