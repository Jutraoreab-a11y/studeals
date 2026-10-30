import Link from "next/link";
import { CityLinks } from "@/components/landing/CityLinks";

const PAYMENT_MARKS = ["Stripe", "CB", "Visa", "Mastercard", "Apple Pay", "Google Pay"];

const LEGAL = [
  { href: "/legal/cgu", label: "Conditions générales d'utilisation" },
  { href: "/legal/confidentialite", label: "Politique de confidentialité" },
  { href: "/legal/litiges", label: "Remboursements et litiges" },
  { href: "/legal/cgv", label: "CGV Studeals+" },
  { href: "/legal/mentions", label: "Mentions légales" },
];

export function SiteFooter() {
  const h = "mb-4 text-sm font-semibold text-white/55";
  return (
    <footer className="bg-[#1a1b4b] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-2 md:px-8 lg:grid-cols-[1.4fr_1fr_1fr_0.8fr]">
        <div>
          <p className="font-display text-5xl font-extrabold tracking-tight">studeals</p>
          <p className="mt-4 max-w-[34ch] text-white/75">
            La marketplace entre étudiants de 18 à 25 ans : seconde main, coloc et coups de main près de chez toi,
            avec un paiement bloqué jusqu&apos;à la remise en main propre.
          </p>
          <Link href="/partenaires" className="mt-6 inline-block rounded-full bg-sticker px-5 py-2.5 text-sm font-semibold text-[#1a1b4b]">
            Tu tiens un bar ? Deviens partenaire
          </Link>
        </div>

        <nav aria-label="Légal et politiques">
          <p className={h}>Légal et politiques</p>
          <ul className="space-y-2">
            {LEGAL.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-white/80 underline-offset-4 hover:text-white hover:underline">{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className={h}>Paiement sécurisé</p>
          <ul className="flex flex-wrap gap-2" aria-label="Moyens de paiement acceptés">
            {PAYMENT_MARKS.map((m) => (
              <li key={m} className="rounded-lg border border-white/25 bg-white/5 px-2.5 py-1 text-sm font-semibold">{m}</li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-white/60">
            Paiements traités par Stripe. Studeals ne voit ni ne stocke jamais tes données de carte.
          </p>
        </div>

        <div>
          <p className={h}>Villes</p>
          <CityLinks />
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-sm text-white/50 md:flex-row md:justify-between md:px-8">
          <p>© {new Date().getFullYear()} Studeals. Entre particuliers, zéro pro.</p>
          <p>Fait pour les 18-25 ans, à Lille, Reims et Paris.</p>
        </div>
      </div>
    </footer>
  );
}
