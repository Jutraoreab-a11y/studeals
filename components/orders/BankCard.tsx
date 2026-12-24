"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BankForm } from "@/components/orders/BankForm";
import { euros } from "@/lib/format";

/** Compte bancaire du vendeur, vérifié par Stripe sans quitter FIGO. */
export function BankCard({ ready, started, waiting, open }: { ready: boolean; started: boolean; waiting: number; open: boolean }) {
  const router = useRouter();
  const [form, setForm] = useState<"setup" | "manage" | null>(null);
  const close = () => { setForm(null); router.refresh(); };
  return (
    <div className="card space-y-3">
      <h2 className="font-display text-2xl font-bold">{ready ? "Ton compte bancaire est prêt" : "Recevoir ton argent"}</h2>
      {waiting > 0 && <p className="font-semibold">{euros(waiting)} t&apos;attendent.</p>}
      <p className="text-ink-soft">
        {ready ? "Après chaque vente confirmée, l'argent part vers ton compte."
          : started ? "Il manque des informations, ou Stripe les vérifie encore. Tu peux les compléter ici."
          : "Ajoute ton IBAN une seule fois, ici même. Stripe, notre prestataire de paiement, vérifie ton identité. FIGO ne voit ni ton IBAN ni ta pièce d'identité."}
      </p>
      {form && <BankForm manage={form === "manage"} onDone={close} />}
      <button onClick={() => (form ? close() : setForm(ready ? "manage" : "setup"))} disabled={!open} className={`btn w-full ${ready || form ? "btn-line" : "btn-main"}`}>
        {form ? "Fermer" : !open ? "Bientôt ouvert" : ready ? "Modifier" : started ? "Compléter" : "Ajouter mon compte bancaire"}
      </button>
    </div>
  );
}
