const TAGS = [
  { p: "15 €", t: "Bureau IKEA", c: "bg-sticker text-[#1a1b4b]" },
  { p: "390 €/mois", t: "Chambre à Fives", c: "bg-white text-[#1a1b4b]" },
  { p: "SOS 12 €", t: "Frigo au 4e", c: "bg-signal text-white" },
  { p: "4 €", t: "Lampe de chevet", c: "bg-white text-[#1a1b4b]" },
  { p: "60 €", t: "Vélo de ville", c: "bg-sticker text-[#1a1b4b]" },
  { p: "5 €", t: "Machine à la laverie", c: "bg-white text-[#1a1b4b]" },
  { p: "0 €", t: "Canapé à donner", c: "bg-trust text-[#1a1b4b]" },
  { p: "20 €", t: "Micro-ondes", c: "bg-white text-[#1a1b4b]" },
  { p: "12 €", t: "CV mis en page", c: "bg-sticker text-[#1a1b4b]" },
  { p: "35 €", t: "Chaise de bureau", c: "bg-white text-[#1a1b4b]" },
];
const TILTS = ["-rotate-2", "rotate-1", "-rotate-1", "rotate-2"];

/** Bande d'étiquettes qui défile : le volume de l'app en un coup d'œil. Se met en pause au survol. */
export function Marquee() {
  const row = [...TAGS, ...TAGS]; // dupliquée pour une boucle sans couture
  return (
    <section aria-label="Exemples d'annonces" className="marquee overflow-hidden bg-[#1a1b4b] py-6 md:py-8">
      <ul className="marquee-track flex w-max gap-4 px-2">
        {row.map((t, i) => (
          <li
            key={i}
            aria-hidden={i >= TAGS.length}
            className={`flex shrink-0 items-baseline gap-2.5 rounded-2xl px-4 py-2.5 shadow-[3px_3px_0_#ffe14d] ${t.c} ${TILTS[i % TILTS.length]}`}
          >
            <span className="font-display whitespace-nowrap text-xl font-extrabold md:text-2xl">{t.p}</span>
            <span className="whitespace-nowrap text-sm font-medium">{t.t}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
