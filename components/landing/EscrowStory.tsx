"use client";
import { useEffect, useRef, useState } from "react";

const STEPS = [
  { title: "Tu paies dans l'app", text: "Apple Pay, Google Pay ou carte, en un geste. Pas de virement à un inconnu, pas de lien de paiement douteux." },
  { title: "L'argent est bloqué", text: "Stripe garde les 15 € de côté. Le vendeur sait que tu as payé, mais il ne touche rien. Toi, tu reçois un code à 4 chiffres." },
  { title: "Vous vous retrouvez", text: "Lieu public, heure fixée dans la messagerie. Tu vérifies l'objet sur place, tranquillement." },
  { title: "Tu donnes le code, c'est réglé", text: "Le vendeur tape ton code et reçoit l'argent. Un problème ? Tu ne donnes pas le code et tu signales : on tranche." },
];

/** Écran de téléphone qui illustre chaque étape. */
function Screen({ step }: { step: number }) {
  const card = "rounded-2xl bg-white p-4 shadow-[3px_3px_0_#1a1b4b]";
  return (
    <div className="flex h-full flex-col justify-center gap-4 p-5">
      {step === 0 && (
        <>
          <div className={card}>
            <p className="text-xs font-semibold text-ink-soft">Bureau IKEA, un pied qui grince</p>
            <p className="font-display mt-1 text-4xl font-extrabold">15 €</p>
          </div>
          <div className="rounded-xl bg-black py-3.5 text-center font-semibold text-white">Payer avec Apple Pay</div>
          <div className="rounded-xl border-2 border-black/15 bg-white py-3 text-center font-semibold">Payer avec Google Pay</div>
          <p className="text-center text-xs text-ink-soft">ou par carte</p>
        </>
      )}
      {step === 1 && (
        <>
          <div className="rounded-2xl bg-[#1a1b4b] p-5 text-white">
            <p className="flex items-center gap-2 text-sm font-semibold text-sticker">
              <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2.4"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
              Argent bloqué
            </p>
            <p className="font-display mt-2 text-4xl font-extrabold">15,00 €</p>
            <p className="mt-1 text-sm text-white/70">chez Stripe, jusqu&apos;à la remise</p>
          </div>
          <div className="rotate-[-3deg] rounded-2xl bg-sticker p-4 text-center text-[#1a1b4b] shadow-[3px_3px_0_#1a1b4b]">
            <p className="text-xs font-semibold">Ton code de remise</p>
            <p className="font-display text-4xl font-extrabold tracking-[0.2em]">4831</p>
          </div>
        </>
      )}
      {step === 2 && (
        <div className="flex flex-col gap-2.5">
          <p className="max-w-[80%] rounded-2xl bg-white px-4 py-2.5 text-sm shadow-sm">Salut ! Je peux passer ce soir ?</p>
          <p className="ml-auto max-w-[80%] rounded-2xl bg-ink px-4 py-2.5 text-sm text-white">Devant la fac de droit, 18 h ?</p>
          <p className="max-w-[80%] rounded-2xl bg-white px-4 py-2.5 text-sm shadow-sm">Parfait, à tout à l&apos;heure 👋</p>
          <p className="mt-2 text-center text-xs font-semibold text-ink-soft">Rendez-vous en lieu public</p>
        </div>
      )}
      {step === 3 && (
        <>
          <div className={card}>
            <p className="text-xs font-semibold text-ink-soft">Code donné par l&apos;acheteuse</p>
            <p className="font-display mt-2 rounded-xl border-2 border-ink py-2 text-center text-3xl font-extrabold tracking-[0.4em]">4831</p>
          </div>
          <div className="rounded-2xl bg-trust/20 p-4">
            <p className="font-semibold">Paiement libéré</p>
            <p className="font-display text-3xl font-extrabold">13,80 €</p>
            <p className="text-xs text-ink-soft">versés au vendeur, commission de 8 % déduite</p>
          </div>
        </>
      )}
    </div>
  );
}

function Phone({ step, className = "" }: { step: number; className?: string }) {
  return (
    <div className={`rounded-[2.4rem] bg-[#1a1b4b] p-3 shadow-[10px_12px_0_#ffe14d] ${className}`}>
      <div className="dot-grid aspect-[9/15] overflow-hidden rounded-[1.9rem] bg-paper">
        <div key={step} className="pop-in h-full">
          <Screen step={step} />
        </div>
      </div>
    </div>
  );
}

/**
 * Le séquestre raconté en 4 étapes.
 * PC : les étapes défilent à gauche, le téléphone reste fixe à droite et change d'écran.
 * Mobile : chaque étape porte son propre écran.
 */
export function EscrowStory() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => { if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step)); });
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section aria-labelledby="escrow" className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-28">
      <h2 id="escrow" className="font-display max-w-[16ch] text-4xl font-extrabold leading-[1.02] md:text-6xl">
        Ton argent ne bouge pas tant que tu n&apos;as pas l&apos;objet en main.
      </h2>

      <div className="mt-12 md:mt-16 md:grid md:grid-cols-[1fr_320px] md:gap-16 lg:grid-cols-[1fr_350px]">
        <ol>
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              ref={(el) => { refs.current[i] = el; }}
              data-step={i}
              className="mb-14 md:mb-0 md:flex md:min-h-[52vh] md:items-center"
            >
              <div className={`transition-opacity duration-300 md:max-w-md ${active === i ? "md:opacity-100" : "md:opacity-35"}`}>
                <span className="font-display grid h-12 w-12 place-items-center rounded-full bg-sticker text-xl font-extrabold text-[#1a1b4b] shadow-[3px_3px_0_#1a1b4b]">
                  {i + 1}
                </span>
                <h3 className="font-display mt-5 text-3xl font-extrabold md:text-4xl">{s.title}</h3>
                <p className="mt-3 text-lg text-ink-soft">{s.text}</p>
              </div>
              <Phone step={i} className="mx-auto mt-8 w-full max-w-[300px] md:hidden" />
            </li>
          ))}
        </ol>

        <div className="hidden md:block">
          <div className="sticky top-[calc(50vh-280px)]">
            <Phone step={active} />
            <div className="mt-8 flex justify-center gap-2" aria-hidden>
              {STEPS.map((_, i) => (
                <span key={i} className={`h-2 rounded-full transition-all duration-300 ${i === active ? "w-8 bg-ink" : "w-2 bg-ink/20"}`} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
