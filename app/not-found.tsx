import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <h1 className="font-display text-4xl font-extrabold">Page introuvable</h1>
        <p className="mt-3 text-ink-soft">L&apos;annonce a peut-être été retirée ou vendue.</p>
        <Link href="/" className="btn btn-main mt-7">Revenir à FIGO</Link>
      </div>
    </main>
  );
}
