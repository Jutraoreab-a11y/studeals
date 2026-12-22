import Link from "next/link";

const LINKS = [
  ["/legal/cgu", "Conditions d'utilisation"], ["/legal/confidentialite", "Confidentialité"],
  ["/legal/achat-serein", "Acheter sans risque"], ["/legal/mentions", "Mentions légales"], ["/partenaires", "Bars partenaires"],
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-10 text-sm text-ink-soft md:flex-row md:items-center md:justify-between md:px-8">
        <p>© {new Date().getFullYear()} FIGO. Petites annonces entre étudiants.</p>
        <nav aria-label="Informations" className="flex flex-wrap gap-x-5 gap-y-3">
          {LINKS.map(([href, label]) => <Link key={href} href={href} className="underline-offset-4 hover:text-ink hover:underline">{label}</Link>)}
        </nav>
      </div>
    </footer>
  );
}
