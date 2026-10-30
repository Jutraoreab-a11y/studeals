import Link from "next/link";

/** Les quatre univers de l'app, en grille de tailles différentes (la hiérarchie dit ce qui compte). */
export function Universes() {
  const card = "group relative overflow-hidden rounded-[2rem] p-6 transition-transform duration-300 hover:-translate-y-1 md:p-8";
  return (
    <section aria-labelledby="universes" className="mx-auto max-w-7xl px-4 pb-16 md:px-8 md:pb-28">
      <h2 id="universes" className="font-display max-w-[18ch] text-4xl font-extrabold leading-[1.02] md:text-6xl">
        Une app, quatre façons de s&apos;entraider.
      </h2>

      <div className="mt-10 grid gap-4 md:mt-14 md:grid-cols-6 md:gap-5">
        {/* Trouvailles : le cœur, la plus grande carte */}
        <Link href="/marketplace" className={`${card} bg-sticker text-[#1a1b4b] md:col-span-4 md:row-span-2`}>
          <p className="font-display text-3xl font-extrabold md:text-5xl">Trouvailles</p>
          <p className="mt-2 max-w-[34ch] text-lg">
            Meubles de bureau, électroménager, déco : ce que les autres liquident avant de déménager.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-3 md:mt-12 md:gap-4" aria-hidden>
            {[
              ["15 €", "Bureau", "bg-white"],
              ["35 €", "Chaise", "bg-white"],
              ["0 €", "Canapé", "bg-trust"],
              ["20 €", "Micro-ondes", "bg-white"],
              ["4 €", "Lampe", "bg-white"],
              ["60 €", "Vélo", "bg-white"],
            ].map(([p, t, bg], i) => (
              <div
                key={t}
                className={`flex aspect-[5/3] flex-col justify-between rounded-2xl p-3 shadow-[3px_3px_0_#1a1b4b] transition-transform duration-300 ${bg} ${i % 2 ? "group-hover:rotate-2" : "group-hover:-rotate-2"}`}
              >
                <span className="text-xs font-semibold text-ink-soft md:text-sm">{t}</span>
                <span className="font-display text-xl font-extrabold md:text-3xl">{p}</span>
              </div>
            ))}
          </div>
          <span className="mt-8 inline-block rounded-full bg-[#1a1b4b] px-5 py-3 font-semibold text-white">Voir les trouvailles</span>
        </Link>

        {/* Coloc */}
        <Link href="/marketplace?f=room" className={`${card} flex flex-col bg-white md:col-span-2`}>
          <p className="font-display text-2xl font-extrabold md:text-3xl">Coloc</p>
          <p className="mt-2 text-ink-soft">Chambres libres et colocs qui cherchent un binôme. Bail direct avec le propriétaire, toujours.</p>
          <div className="mt-6 flex flex-col items-start gap-3 md:mt-auto md:pt-6" aria-hidden>
            <div className="inline-flex -rotate-2 items-baseline gap-2 rounded-2xl bg-paper px-4 py-2.5 shadow-[3px_3px_0_#1a1b4b] transition-transform group-hover:rotate-0">
              <span className="font-display text-2xl font-extrabold">Libre</span>
              <span className="text-sm font-medium">11 m², Fives</span>
            </div>
            <div className="ml-auto inline-flex rotate-2 items-baseline gap-2 rounded-2xl bg-sticker px-4 py-2.5 text-[#1a1b4b] shadow-[3px_3px_0_#1a1b4b] transition-transform group-hover:rotate-0">
              <span className="font-display text-2xl font-extrabold">450 €</span>
              <span className="text-sm font-medium">T3 Vieux-Lille</span>
            </div>
          </div>
        </Link>

        {/* Coups de main / SOS */}
        <Link href="/gigs" className={`${card} flex flex-col bg-signal text-white md:col-span-2`}>
          <p className="font-display text-2xl font-extrabold md:text-3xl">Coups de main</p>
          <p className="mt-2 text-white/90">Courses, laverie, déménagement, petits jobs. Et le Mode SOS quand c&apos;est urgent.</p>
          <div className="mt-6 flex flex-col items-start gap-3 md:mt-auto md:pt-6" aria-hidden>
            <div className="inline-flex items-center gap-2.5 rounded-2xl bg-white px-4 py-2.5 text-[#1a1b4b] shadow-[3px_3px_0_#1a1b4b]">
              <span className="pulse-dot h-2.5 w-2.5 rounded-full bg-signal" />
              <span className="font-display text-xl font-extrabold">SOS 12 €</span>
              <span className="text-sm font-medium">frigo au 4e</span>
            </div>
            <div className="ml-auto inline-flex -rotate-2 items-baseline gap-2 rounded-2xl bg-[#1a1b4b] px-4 py-2.5 shadow-[3px_3px_0_#ffe14d]">
              <span className="font-display text-xl font-extrabold">5 €</span>
              <span className="text-sm font-medium">machine à la laverie</span>
            </div>
          </div>
        </Link>

        {/* Ce soir */}
        <Link href="/nightlife" className={`${card} bg-[#1a1b4b] text-white md:col-span-6 md:flex md:items-center md:gap-12`}>
          <div className="md:flex-1">
            <p className="font-display text-2xl font-extrabold md:text-4xl">Ce soir</p>
            <p className="mt-2 max-w-[44ch] text-white/75 md:text-lg">
              La météo des soirées de ta ville, anonyme. Annonce où tu sors, vois où ça bouge, et profite des réductions
              des bars partenaires avec Studeals+.
            </p>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 md:mt-0 md:w-[440px]" aria-hidden>
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-sm text-white/60">Ce soir à Lille</p>
              <p className="font-display text-3xl font-extrabold">Ça bouge</p>
              <div className="mt-3 flex gap-1.5">
                <span className="h-2 flex-1 rounded-full bg-sticker" />
                <span className="h-2 flex-1 rounded-full bg-sticker" />
                <span className="h-2 flex-1 rounded-full bg-white/15" />
              </div>
            </div>
            <div className="rounded-2xl bg-white p-4 text-[#1a1b4b]">
              <p className="text-sm text-ink-soft">Bar partenaire</p>
              <p className="font-display select-none text-3xl font-extrabold blur-[5px]">27 y vont</p>
              <p className="mt-1 text-sm font-semibold">2 réductions cachées</p>
            </div>
          </div>
        </Link>
      </div>
    </section>
  );
}
