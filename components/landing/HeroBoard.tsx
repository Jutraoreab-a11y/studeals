"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Item = { price: string; what: string; meta: string; href: string; tone: string; tilt: string };

const TABS: { key: string; label: string; items: Item[] }[] = [
  {
    key: "deals",
    label: "Trouvailles",
    items: [
      { price: "15 €", what: "Bureau IKEA, un pied qui grince", meta: "Wazemmes, à liquider", href: "/marketplace?f=furniture", tone: "bg-sticker text-[#1a1b4b]", tilt: "-rotate-2" },
      { price: "4 €", what: "Lampe de chevet, jamais servi", meta: "Vieux-Lille", href: "/marketplace?f=items", tone: "bg-white", tilt: "rotate-1" },
      { price: "20 €", what: "Micro-ondes, nickel", meta: "Fives", href: "/marketplace?f=items", tone: "bg-white", tilt: "-rotate-1" },
    ],
  },
  {
    key: "coloc",
    label: "Coloc",
    items: [
      { price: "Libre", what: "Chambre 11 m², coloc à 3, Fives", meta: "Dispo au 1er du mois", href: "/marketplace?f=room", tone: "bg-white", tilt: "rotate-1" },
      { price: "450 €", what: "Cherche 3e coloc, T3 Vieux-Lille", meta: "Bail direct avec le propriétaire", href: "/marketplace?f=room", tone: "bg-sticker text-[#1a1b4b]", tilt: "-rotate-2" },
    ],
  },
  {
    key: "sos",
    label: "Coups de main",
    items: [
      { price: "SOS 12 €", what: "Porter un frigo au 4e sans ascenseur", meta: "Dans l'heure", href: "/gigs", tone: "bg-signal text-white", tilt: "-rotate-1" },
      { price: "6 €", what: "Récupérer un colis avant 19 h", meta: "Gambetta", href: "/gigs", tone: "bg-white", tilt: "rotate-2" },
    ],
  },
];

/**
 * Aperçu de l'app (colonne droite du hero).
 * Séquence d'entrée : étiquettes → notification de paiement → alerte SOS → tampon du code.
 * Sur PC, la carte s'incline légèrement vers la souris.
 */
export function HeroBoard() {
  const [tab, setTab] = useState(0);
  const current = TABS[tab];
  const wrap = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const el = wrap.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce), (hover: none)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
        const y = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
        setTilt({ x: Math.max(-1, Math.min(1, x)) * 7, y: Math.max(-1, Math.min(1, y)) * -6 });
      });
    };
    window.addEventListener("pointermove", onMove);
    return () => { window.removeEventListener("pointermove", onMove); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div ref={wrap} className="relative mx-auto w-full max-w-[400px] [perspective:1200px] lg:max-w-[440px]">
      <div
        className="relative transition-transform duration-300 ease-out [transform-style:preserve-3d]"
        style={{ transform: `rotateY(${tilt.x}deg) rotateX(${tilt.y}deg)` }}
      >
        <div className="relative rounded-[2.4rem] bg-[#1a1b4b] p-3 shadow-[10px_12px_0_#ffe14d]">
          <div className="rounded-[1.9rem] bg-paper px-4 pb-6 pt-5">
            <div className="flex items-center justify-between">
              <span className="font-display text-lg font-extrabold">Près de toi, ce soir</span>
              <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold">Lille</span>
            </div>

            <div role="tablist" aria-label="Aperçu de l'app" className="mt-4 grid grid-cols-3 gap-1 rounded-full bg-white p-1">
              {TABS.map((t, i) => (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={i === tab}
                  onClick={() => setTab(i)}
                  className={`rounded-full py-2 text-xs font-semibold transition-colors sm:text-sm ${i === tab ? "bg-ink text-white" : "text-ink-soft hover:text-ink"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <ul key={current.key} className="mt-5 flex min-h-[236px] flex-col gap-3" role="tabpanel">
              {current.items.map((it, i) => (
                <li key={it.what} className={`tag-drop ${i % 2 ? "self-end" : "self-start"}`} style={{ animationDelay: `${i * 90}ms` }}>
                  <Link
                    href={it.href}
                    className={`block max-w-[300px] rounded-2xl px-4 py-3 shadow-[3px_3px_0_#1a1b4b] transition-transform duration-200 hover:-translate-y-1 hover:rotate-0 ${it.tone} ${it.tilt}`}
                  >
                    <span className="flex items-baseline gap-3">
                      <span className="font-display whitespace-nowrap text-2xl font-extrabold">{it.price}</span>
                      <span className="text-sm font-medium leading-snug">{it.what}</span>
                    </span>
                    <span className="mt-1 block text-xs opacity-75">{it.meta}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 pl-28 text-right text-xs text-ink-soft sm:pl-24">Exemples d&apos;annonces. Clique pour voir les vraies.</p>
          </div>
        </div>

        {/* Notifications qui « arrivent » : on montre l'app vivre au lieu de la décrire */}
        <div
          aria-hidden
          className="pop-in absolute -right-2 -top-7 hidden w-60 rounded-2xl bg-white p-3 shadow-[4px_4px_0_#1a1b4b] sm:block lg:-right-12"
          style={{ animationDelay: "900ms", transform: "translateZ(40px)" }}
        >
          <p className="flex items-center gap-2 text-xs font-semibold text-ink-soft">
            <span className="h-2 w-2 rounded-full bg-trust" /> Paiement reçu, maintenant
          </p>
          <p className="mt-1 text-sm font-semibold">Inès a payé 15 €. L&apos;argent est bloqué jusqu&apos;à la remise.</p>
        </div>

        <div
          aria-hidden
          className="pop-in absolute -right-3 top-[64%] hidden w-52 rounded-2xl bg-signal p-3 text-white shadow-[4px_4px_0_#1a1b4b] md:block lg:-right-16"
          style={{ animationDelay: "1400ms", transform: "translateZ(60px)" }}
        >
          <p className="flex items-center gap-2 text-xs font-bold">
            <span className="pulse-dot h-2 w-2 rounded-full bg-white" /> SOS près de toi
          </p>
          <p className="mt-1 text-sm font-semibold">Porter un frigo au 4e, 12 €</p>
        </div>

        {/* Le séquestre, montré plutôt qu'expliqué */}
        <div
          className="stamp absolute -bottom-9 -left-3 rotate-[-6deg] rounded-2xl bg-white px-4 py-3 shadow-[4px_4px_0_#1a1b4b] sm:-left-10"
          style={{ animationDelay: "1900ms" }}
        >
          <p className="text-xs font-semibold text-ink-soft">Code de remise</p>
          <p className="font-display text-3xl font-extrabold tracking-[0.18em]">4831</p>
          <p className="text-xs text-ink-soft">l&apos;argent part à la remise</p>
        </div>
      </div>
    </div>
  );
}
