"use client";
import { useState } from "react";
import { useToast } from "@/components/Toaster";
import { call } from "@/lib/auth-client";
import { euros } from "@/lib/format";

/** Compte bancaire du vendeur, vérifié par Stripe. */
export function BankCard({ ready, started, waiting, open }: { ready: boolean; started: boolean; waiting: number; open: boolean }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    const { data, error } = await call<{ url: string }>("/api/paiements/compte", "POST");
    if (error || !data) { setBusy(false); return toast(error ?? "Service indisponible."); }
    window.location.assign(data.url);
  }
  return (
    <div className="card space-y-3">
      <h2 className="font-display text-2xl font-bold">{ready ? "Ton compte bancaire est prêt" : "Recevoir ton argent"}</h2>
      {waiting > 0 && <p className="font-semibold">{euros(waiting)} t&apos;attendent.</p>}
      <p className="text-ink-soft">
        {ready ? "Après chaque vente confirmée, l'argent part vers ton compte."
          : started ? "Tes informations sont en cours de vérification chez Stripe. S'il manque quelque chose, tu peux les compléter."
          : "Ajoute ton IBAN une seule fois. Stripe, notre prestataire de paiement, vérifie ton identité. FIGO ne voit ni ton IBAN ni ta pièce d'identité."}
      </p>
      <button onClick={go} disabled={busy || !open} className={`btn w-full ${ready ? "btn-line" : "btn-main"}`}>
        {busy ? "Un instant…" : !open ? "Bientôt ouvert" : ready ? "Modifier" : started ? "Compléter" : "Ajouter mon compte bancaire"}
      </button>
    </div>
  );
}
