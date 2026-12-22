"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/Toaster";
import { createClient } from "@/lib/supabase/client";

export function ApplyButton({ gigId, userId, applied }: { gigId: string; userId: string; applied: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(withdraw: boolean) {
    setBusy(true);
    const table = createClient().from("gig_applications");
    const { error } = withdraw
      ? await table.delete().eq("gig_id", gigId).eq("worker_id", userId)
      : await table.insert({ gig_id: gigId, worker_id: userId, note: note.trim() || null });
    setBusy(false);
    if (error) return toast("Impossible pour le moment. Réessaie.");
    toast(withdraw ? "Proposition retirée." : "Proposition envoyée.");
    router.refresh();
  }

  if (applied) {
    return (
      <div className="card">
        <p className="font-semibold">Tu t&apos;es proposé.</p>
        <p className="text-ink-soft">Tu seras prévenu dans ton espace si la personne te choisit.</p>
        <button onClick={() => run(true)} disabled={busy} className="mt-2 py-2 underline disabled:opacity-50">Retirer ma proposition</button>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={280} rows={2} placeholder="Un mot pour te présenter (facultatif)" aria-label="Un mot pour te présenter" className="field" />
      <button onClick={() => run(false)} disabled={busy} className="btn btn-main w-full text-lg">{busy ? "Envoi…" : "Je peux le faire"}</button>
    </div>
  );
}
