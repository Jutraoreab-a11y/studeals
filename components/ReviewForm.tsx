"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const LABELS = ["", "Très décevant", "Décevant", "Correct", "Bien", "Parfait"];

/** Avis laissé après une transaction terminée. Un seul par personne et par transaction. */
export function ReviewForm({ transactionId, reviewerId, revieweeId, otherLabel }: {
  transactionId: string; reviewerId: string; revieweeId: string; otherLabel: string;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!rating) return setError("Choisis une note de 1 à 5.");
    setBusy(true);
    setError(null);
    const { error } = await createClient().from("reviews").insert({
      transaction_id: transactionId,
      reviewer_id: reviewerId,
      reviewee_id: revieweeId,
      rating,
      comment: comment.trim() || null,
    });
    setBusy(false);
    if (error) {
      return setError(error.code === "23505" ? "Tu as déjà laissé un avis pour cette transaction." : "Envoi impossible pour le moment.");
    }
    router.refresh();
  }

  const shown = hover || rating;
  return (
    <section className="rounded-3xl bg-white p-5">
      <h2 className="font-display text-xl font-bold">Comment ça s&apos;est passé avec {otherLabel} ?</h2>
      <div role="radiogroup" aria-label="Note sur 5" className="mt-3 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} sur 5, ${LABELS[n]}`}
            onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)}
            className={`text-4xl leading-none transition-transform hover:scale-110 ${n <= shown ? "text-[#e0a800]" : "text-ink/15"}`}
          >
            ★
          </button>
        ))}
        <span className="ml-2 text-sm font-semibold text-ink-soft">{LABELS[shown]}</span>
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={500}
        rows={3}
        placeholder="Un mot pour les autres étudiants (facultatif)"
        className="mt-3 w-full rounded-2xl border-2 border-transparent bg-paper px-4 py-3 focus:border-ink focus:outline-none"
      />
      {error && <p role="alert" className="mt-2 text-sm text-signal">{error}</p>}
      <button onClick={submit} disabled={busy} className="mt-3 w-full rounded-full bg-ink py-3.5 font-semibold text-white disabled:opacity-60">
        {busy ? "Envoi…" : "Publier mon avis"}
      </button>
      <p className="mt-2 text-xs text-ink-soft">Ton avis est public et ne peut plus être modifié ensuite.</p>
    </section>
  );
}
