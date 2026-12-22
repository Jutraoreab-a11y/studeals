/** Affiché dès le clic, pendant que la page suivante se prépare. */
export default function Loading() {
  return (
    <div role="status" aria-label="Chargement" className="space-y-5">
      <div className="skeleton h-11 w-3/5" />
      <div className="skeleton h-14 w-full" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton aspect-square" />)}
      </div>
    </div>
  );
}
