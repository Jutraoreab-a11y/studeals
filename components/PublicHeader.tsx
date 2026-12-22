import Link from "next/link";

/** En-tête des pages publiques : aucun lien vers l'espace client. */
export function PublicHeader({ login = false }: { login?: boolean }) {
  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between px-4 pb-3 pt-[calc(1rem+env(safe-area-inset-top))] md:px-8">
      <Link href="/" className="font-display text-3xl font-extrabold tracking-tight">figo</Link>
      {login && <Link href="/auth/login" className="btn btn-line !min-h-11 !py-2 text-sm">Se connecter</Link>}
    </header>
  );
}
