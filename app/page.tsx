import Link from "next/link";
import { HeroBoard } from "@/components/landing/HeroBoard";
import { SiteFooter } from "@/components/SiteFooter";
import { InstallVisual } from "@/components/landing/InstallVisual";
import { Marquee } from "@/components/landing/Marquee";
import { EscrowStory } from "@/components/landing/EscrowStory";
import { Universes } from "@/components/landing/Universes";
import { FinalCta } from "@/components/landing/FinalCta";
import Promesse from "@/components/landing/Promesse";

const QUICK_TRUST = [
  "Paiement sécurisé par Stripe",
  "Étudiants vérifiés",
  "0 € de frais pour l'acheteur",
];

const PILLARS = [
  {
    icon: "🔒",
    title: "Paiement bloqué (séquestre)",
    text: "Tu paies dans l'app, l'argent reste de côté. Le vendeur ne le reçoit qu'avec le code à 4 chiffres que tu lui donnes à la remise en main propre.",
  },
  {
    icon: "🪪",
    title: "Communauté étudiante vérifiée",
    text: "Chaque membre passe une vérification pièce d'identité et selfie. Uniquement des 18-25 ans, aucun professionnel ni revendeur.",
  },
  {
    icon: "⚡",
    title: "Anti-arnaque par design",
    text: "Pas d'expédition, pas de faux transporteur ni de lien de paiement douteux : tout se fait en local, en direct, et un litige se signale en un clic.",
  },
];

/**
 * Chiffres affichés dans la bande de preuves.
 * Uniquement des faits vérifiables aujourd'hui. Quand tu auras de vraies données
 * (nombre de deals conclus, note moyenne d'un vrai système d'avis), remplace-les ici :
 * des chiffres inventés sur un site public sont une pratique commerciale trompeuse.
 */
const STATS = [
  { value: "18-25 ans", label: "communauté réservée" },
  { value: "0 €", label: "de frais pour l'acheteur" },
  { value: "4 chiffres", label: "pour libérer le paiement" },
  { value: "Stripe", label: "traite tous les paiements" },
];

const INSTALL_STEPS = [
  { title: "Ouvre FIGO dans ton navigateur", text: "Safari sur iPhone, Chrome sur Android." },
  { title: "Touche « Partager » puis « Sur l'écran d'accueil »", text: "Sur Android : menu (les trois points) puis « Installer l'application »." },
  { title: "Lance FIGO depuis l'icône", text: "Plein écran, notifications SOS, comme une vraie app." },
];

export default function Home() {
  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="dot-grid">
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 md:px-8 md:pb-28 md:pt-16">
        <div className="grid items-center gap-14 md:grid-cols-[1.1fr_1fr] lg:gap-20">
          <div>
            <h1 className="font-display text-[2.7rem] font-extrabold leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
              Ce que tu lâches, quelqu&apos;un de ton quartier le cherche.
            </h1>
            <p className="mt-6 max-w-[38ch] text-lg text-ink-soft md:text-xl">
              Seconde main, coloc et petits services entre 18-25 ans. Pas de pros, pas d&apos;agences, et ton argent
              reste bloqué jusqu&apos;à la remise en main propre.
            </p>

            <ul className="mt-7 flex flex-wrap gap-2" aria-label="Nos garanties">
              {QUICK_TRUST.map((t) => (
                <li key={t} className="flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-sm font-semibold">
                  <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 text-trust">
                    <circle cx="8" cy="8" r="8" fill="currentColor" />
                    <path d="M4.5 8.2l2.2 2.2 4.8-4.8" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" />
                  </svg>
                  {t}
                </li>
              ))}
            </ul>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/marketplace"
                className="rounded-full bg-ink px-8 py-5 text-center font-display text-xl font-extrabold text-white shadow-[4px_4px_0_#ffe14d] transition-transform hover:-translate-y-0.5"
              >
                Voir les trouvailles
              </Link>
              <Link
                href="/marketplace/new"
                className="rounded-full border-[3px] border-ink bg-white px-8 py-[1.1rem] text-center font-display text-xl font-extrabold transition-transform hover:-translate-y-0.5"
              >
                Vendre en 30 s
              </Link>
            </div>
          </div>

          <div className="pb-6 pt-6 md:pb-0 md:pt-0">
            <HeroBoard />
          </div>
        </div>
      </div>
      </section>

      <Promesse />

      <Marquee />

      {/* ---------- Comment ça marche / réassurance ---------- */}
      <section aria-labelledby="how" className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-24">
          <h2 id="how" className="font-display max-w-[20ch] text-3xl font-extrabold leading-tight md:text-5xl">
            Trois règles qui changent tout.
          </h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3 md:gap-6">
            {PILLARS.map((p) => (
              <article key={p.title} className="rounded-3xl bg-paper p-7">
                <span aria-hidden className="grid h-14 w-14 place-items-center rounded-2xl bg-sticker text-3xl shadow-[3px_3px_0_#1a1b4b]">
                  {p.icon}
                </span>
                <h3 className="font-display mt-6 text-2xl font-extrabold">{p.title}</h3>
                <p className="mt-3 text-ink-soft">{p.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Bande de preuves ---------- */}
      <section aria-label="FIGO en chiffres" className="bg-sticker">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-y-8 px-4 py-10 md:grid-cols-4 md:px-8">
          {STATS.map((s) => (
            <div key={s.label} className="text-[#1a1b4b]">
              <dt className="sr-only">{s.label}</dt>
              <dd>
                <span className="font-display block text-3xl font-extrabold md:text-4xl">{s.value}</span>
                <span className="mt-1 block font-medium">{s.label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <EscrowStory />

      <Universes />

      {/* ---------- Installer l'app (PWA) ---------- */}
      <section aria-labelledby="install" className="mx-auto max-w-7xl px-4 pb-4 md:px-8">
        <div className="grid items-center gap-10 overflow-hidden rounded-[2rem] bg-[#1a1b4b] p-7 text-white md:grid-cols-[1.3fr_1fr] md:p-12">
          <div>
            <h2 id="install" className="font-display text-3xl font-extrabold leading-tight md:text-5xl">
              Ajoute FIGO à ton écran d&apos;accueil.
            </h2>
            <p className="mt-3 text-lg text-white/75">Pas besoin de store, 20 secondes chrono.</p>
            <ol className="mt-8 space-y-5">
              {INSTALL_STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span className="font-display grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sticker text-lg font-extrabold text-[#1a1b4b]">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block font-semibold">{s.title}</span>
                    <span className="block text-white/65">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <InstallVisual />
        </div>
      </section>

      <FinalCta />

      <SiteFooter />
    </>
  );
}
