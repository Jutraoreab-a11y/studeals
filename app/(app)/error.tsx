"use client";
export default function AppError({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="card mx-auto max-w-md text-center">
      <h1 className="font-display text-2xl font-extrabold">Cette page n&apos;a pas pu s&apos;afficher</h1>
      <p className="mt-2 text-ink-soft">Rien n&apos;est perdu. Réessaie dans un instant.</p>
      <button onClick={reset} className="btn btn-main mt-5">Réessayer</button>
    </div>
  );
}
