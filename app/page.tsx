import Link from "next/link";
import Promesse from "@/components/landing/Promesse";
import { PublicHeader } from "@/components/PublicHeader";
import { SiteFooter } from "@/components/SiteFooter";

const STEPS = [
  { title: "Tu publies", text: "Une photo, un prix, une catégorie et la ville où se trouve l'objet." },
  { title: "Vous vous écrivez", text: "La personne intéressée t'envoie un message. Vous choisissez : main propre ou La Poste." },
  { title: "Le paiement est protégé", text: "L'acheteur paie sur FIGO et l'argent reste bloqué. Quand il a reçu et vérifié l'objet, le vendeur est payé, sans rien perdre sur son prix." },
];

/** Accueil public. Une personne connectée n'arrive jamais ici : le proxy l'envoie dans son espace. */
export default function Home() {
  return (
    <>
      <PublicHeader login />
      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-10 md:grid-cols-[1.25fr_1fr] md:px-8 md:pb-28 md:pt-20">
          <div>
            <h1 className="font-display text-[2.7rem] font-extrabold leading-[0.98] tracking-tight sm:text-6xl lg:text-7xl">
              Tout ce qu&apos;il te faut pour ta vie étudiante, dans ta ville.
            </h1>
            <p className="mt-6 max-w-[42ch] text-lg text-ink-soft md:text-xl">
              Livres, meubles, électroménager, colocation. Publie ton annonce en une minute, ou trouve celle qu&apos;il te faut.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/auth/login?mode=inscription" className="btn btn-main text-lg sm:px-8 sm:py-4">Créer mon compte gratuit</Link>
              <Link href="/auth/login" className="btn btn-line text-lg sm:px-8 sm:py-4">J&apos;ai déjà un compte</Link>
            </div>
          </div>

          <div aria-hidden className="tag-drop mx-auto w-full max-w-sm">
            <div className="rotate-2 rounded-[2rem] bg-sticker p-7 shadow-[10px_12px_0_#30335c]">
              <span className="block h-4 w-4 rounded-full bg-paper" />
              <p className="font-display mt-10 text-4xl font-extrabold leading-none">Exemple d&apos;annonce</p>
              <dl className="mt-6 space-y-2.5 font-semibold">
                {[["Quoi", "Micro-ondes"], ["Où", "Ta ville"], ["Remise", "Main propre ou La Poste"], ["Paiement", "Bloqué jusqu'à réception"]].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-t-2 border-night/15 pt-2.5"><dt className="opacity-70">{k}</dt><dd className="text-right">{v}</dd></div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <Promesse />

        <section aria-labelledby="etapes" className="mx-auto max-w-6xl px-4 py-20 md:px-8 md:py-28">
          <h2 id="etapes" className="font-display max-w-[18ch] text-3xl font-extrabold leading-tight md:text-5xl">Comment ça se passe</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="border-t-4 border-sticker pt-5">
                <h3 className="font-display text-2xl font-extrabold">{i + 1}. {s.title}</h3>
                <p className="mt-2 text-ink-soft">{s.text}</p>
              </li>
            ))}
          </ol>
          <Link href="/auth/login?mode=inscription" className="btn btn-main mt-12 text-lg">Créer mon compte gratuit</Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
