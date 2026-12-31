import Link from "next/link";

const MENU = [["#etapes", "Comment ça marche"], ["#corrections", "Corrections"], ["#tarifs", "Tarifs"], ["#questions", "Questions"]];

/** En-tête des pages publiques : aucun lien vers l'espace client. */
export function PublicHeader({ login = false, menu = false }: { login?: boolean; menu?: boolean }) {
  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 pb-3 pt-[calc(1rem+env(safe-area-inset-top))] md:px-8">
      <Link href="/" className="font-display text-3xl font-extrabold tracking-tight">figo</Link>
      {menu && (
        <nav aria-label="Sur cette page" className="ml-auto hidden gap-6 md:flex">
          {MENU.map(([href, label]) => <a key={href} href={href} className="inline-flex min-h-11 items-center text-ink-soft hover:text-ink">{label}</a>)}
        </nav>
      )}
      {login && <Link href="/auth/login" className="btn btn-line !min-h-11 !py-2 text-sm">Se connecter</Link>}
    </header>
  );
}
