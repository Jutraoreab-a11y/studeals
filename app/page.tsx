import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Corrections } from "@/components/landing/Corrections";
import { Frais } from "@/components/landing/Frais";
import Promesse from "@/components/landing/Promesse";
import { Questions } from "@/components/landing/Questions";
import { PublicHeader } from "@/components/PublicHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { euros } from "@/lib/format";
import { totals } from "@/lib/pricing";
import { paymentsOpen } from "@/lib/stripe";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const SIGN_UP = "/auth/login?mode=inscription";
const STEPS = [
  { title: "Tu publies ou tu cherches", text: "Une photo, un prix, une catégorie et la ville de l'objet. Ou une recherche dans la ville que tu veux." },
  { title: "Vous vous mettez d'accord", text: "Vous vous écrivez, tu peux proposer un autre prix, et vous choisissez : main propre ou colis." },
  { title: "FIGO garde l'argent", text: "L'acheteur paie sur FIGO. Une fois l'objet reçu et vérifié, le vendeur touche son argent sur son compte bancaire." },
];
const T = totals(20);
const RECEIPT = [["Micro-ondes", euros(T.price)], ["Protection acheteur", euros(T.fee)], ["Remise en main propre", "0 €"]];

/** Accueil public. Une personne connectée n'arrive jamais ici : le proxy l'envoie dans son espace. */
export default async function Home() {
  await connection(); // l'ouverture des paiements se lit au moment de la visite
  const open = paymentsOpen();
  return (
    <>
      <PublicHeader login menu />
      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-10 md:px-8 md:pb-28 md:pt-20 lg:grid-cols-[1.35fr_1fr]">
          <div>
            <h1 className="font-display text-balance text-[2.6rem] font-extrabold leading-none tracking-tight sm:text-6xl lg:text-7xl">
              <span className="block">Achète entre étudiants.</span>{" "}
              <span className="block text-sticker">Le vendeur est payé quand tu as l&apos;objet.</span>
            </h1>
            <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-ink-soft md:text-xl">
              Livres, meubles, électroménager : trouve ce qu&apos;il te faut dans ta ville, ou vends ce qui ne te sert plus. FIGO garde l&apos;argent jusqu&apos;à la réception.
            </p>
            <div className="mt-9 flex flex-col items-start gap-x-6 gap-y-4 sm:flex-row sm:items-center">
              <Link href={SIGN_UP} className="btn btn-main w-full text-lg sm:w-auto sm:px-8 sm:py-4">Créer mon compte gratuit</Link>
              <a href="#etapes" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Voir comment ça marche</a>
            </div>
            {!open && <p className="mt-5 text-ink-soft">Tu peux déjà créer ton compte. Les paiements ouvrent bientôt.</p>}
          </div>

          <figure className="tag-drop mx-auto w-full max-w-sm">
            <div className="rotate-2 rounded-[2rem] bg-sticker p-7 shadow-[10px_12px_0_#30335c]">
              <span aria-hidden className="block h-4 w-4 rounded-full bg-paper" />
              <figcaption className="mt-8 font-semibold">Exemple d&apos;achat</figcaption>
              <p className="font-display mt-1 text-6xl font-extrabold leading-none tabular-nums">{euros(T.total)}</p>
              <dl className="mt-7 font-semibold tabular-nums">
                {RECEIPT.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-t-2 border-night/20 py-2.5"><dt>{k}</dt><dd className="whitespace-nowrap">{v}</dd></div>)}
              </dl>
              <p className="mt-3 rounded-2xl bg-night p-4 font-semibold text-ink">Argent bloqué jusqu&apos;à ce que tu confirmes.</p>
            </div>
          </figure>
        </section>

        <Promesse />

        <section id="etapes" aria-labelledby="etapes-titre" className="mx-auto max-w-6xl scroll-mt-6 px-4 py-16 md:px-8 md:py-24">
          <h2 id="etapes-titre" className="font-display text-balance text-3xl font-extrabold leading-tight md:text-5xl">Comment ça se passe</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="border-t-4 border-sticker pt-5">
                <h3 className="font-display text-2xl font-extrabold leading-tight">{i + 1}. {s.title}</h3>
                <p className="mt-3 leading-relaxed text-ink-soft">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <Corrections open={open} />
        <Frais />
        <Questions />

        <section className="mx-auto max-w-6xl px-4 pb-20 md:px-8 md:pb-28">
          <div className="rounded-[2rem] bg-sticker p-8 md:p-14">
            <h2 className="font-display max-w-[18ch] text-balance text-4xl font-extrabold leading-none md:text-6xl">Ce qui dort dans ta chambre sert à quelqu&apos;un</h2>
            <Link href={SIGN_UP} className="btn mt-8 bg-night text-lg text-ink sm:px-8 sm:py-4">Créer mon compte gratuit</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
