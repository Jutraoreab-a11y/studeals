"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/Toaster";
import { call } from "@/lib/auth-client";

const FIELDS = [
  ["first", "Prénom", "given-name"], ["last", "Nom", "family-name"], ["phone", "Portable", "tel"],
  ["line1", "Adresse", "address-line1"], ["postal_code", "Code postal", "postal-code"], ["city", "Ville", "address-level2"],
] as const;

/** Adresse d'expédition du vendeur, puis création du bordereau prépayé. */
export function LabelForm({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    const { error } = await call(`/api/commandes/${id}/bordereau`, "POST", body);
    setBusy(false);
    toast(error ?? "Ton bordereau est créé.");
    if (!error) router.refresh();
  }
  return (
    <form onSubmit={submit} className="card space-y-4">
      <div><h2 className="font-display text-xl font-bold">Créer mon bordereau</h2><p className="text-ink-soft">Il est déjà payé par l&apos;acheteur. Ton adresse sert au transporteur, en cas de retour.</p></div>
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map(([name, label, auto]) => (
          <label key={name} className="block font-semibold">{label}
            <input name={name} required autoComplete={auto} maxLength={80} inputMode={name === "phone" ? "tel" : name === "postal_code" ? "numeric" : undefined} className="field mt-1.5" />
          </label>
        ))}
      </div>
      <button disabled={busy} className="btn btn-main w-full">{busy ? "Création…" : "Créer le bordereau"}</button>
    </form>
  );
}
