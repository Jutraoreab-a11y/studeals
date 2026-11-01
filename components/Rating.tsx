/** Note moyenne d'un membre : « ★ 4,8 (12 avis) ». Rien si aucun avis. */
export function Rating({ average, count }: { average: number | null; count: number }) {
  if (!count || average === null) return null;
  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold text-ink" aria-label={`Note ${average} sur 5, ${count} avis`}>
      <span aria-hidden className="text-[#e0a800]">★</span>
      {String(average).replace(".", ",")}
      <span className="font-normal text-ink-soft">({count} avis)</span>
    </span>
  );
}
