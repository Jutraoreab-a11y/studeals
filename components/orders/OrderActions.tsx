"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/Toaster";
import { call } from "@/lib/auth-client";
import type { Order } from "@/types/database";

const REASONS: Record<Order["delivery"], [string, string][]> = {
  post: [["no_show", "Je n'ai rien reçu"], ["not_as_described", "Ce n'est pas ce qui était annoncé"], ["damaged", "C'est arrivé abîmé"], ["other", "Autre"]],
  hand: [["no_show", "La remise n'a pas eu lieu"], ["not_as_described", "Ce n'est pas ce qui était annoncé"], ["damaged", "C'est abîmé ou en panne"], ["other", "Autre"]],
  service: [["mission_not_done", "Le service n'a pas été rendu"], ["other", "Autre"]],
};

export function OrderActions({ id, delivery, parcel, ready, seller, sent, disputed }: { id: string; parcel: boolean; ready: boolean; delivery: Order["delivery"]; seller: boolean; sent: boolean; disputed: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState<"confirm" | "cancel" | "problem" | null>(null);
  const [tracking, setTracking] = useState("");
  const [reason, setReason] = useState(REASONS[delivery][0][0]);
  const [details, setDetails] = useState("");

  async function run(body: Record<string, unknown>, done: string) {
    setBusy(true);
    const { error } = await call(`/api/commandes/${id}`, "PATCH", body);
    setBusy(false);
    toast(error ?? done);
    if (!error) { setAsk(null); router.refresh(); }
  }

  if (seller) return (
    <div className="card space-y-3">
      {!sent && !disputed && (!parcel || ready) && <>
        {delivery === "post" && !parcel && (
          <label className="block font-semibold">Numéro de suivi
            <input value={tracking} onChange={(e) => setTracking(e.target.value)} maxLength={60} placeholder="Sur ta preuve de dépôt" className="field mt-1.5" />
          </label>
        )}
        <button disabled={busy || (delivery === "post" && !parcel && !tracking.trim())} className="btn btn-main w-full"
          onClick={() => run({ action: "sent", ...(delivery === "post" && !parcel ? { tracking: tracking.trim() } : {}) }, "C'est noté, l'acheteur est prévenu.")}>
          {delivery === "post" ? parcel ? "J'ai déposé le colis" : "J'ai envoyé le colis" : delivery === "hand" ? "J'ai remis l'objet" : "J'ai terminé"}
        </button>
      </>}
      <button disabled={busy} onClick={() => (ask === "cancel" ? run({ action: "cancel" }, "Vente annulée, l'acheteur est remboursé.") : setAsk("cancel"))} className="btn btn-line w-full text-signal">
        {ask === "cancel" ? "Oui, annuler et rembourser" : "Annuler et rembourser l'acheteur"}
      </button>
    </div>
  );

  return (
    <div className="card space-y-3">
      {ask === "confirm" && <p>La personne sera payée tout de suite. Tu ne pourras plus être remboursé par FIGO.</p>}
      <button disabled={busy} onClick={() => (ask === "confirm" ? run({ action: "confirm" }, "Merci, la personne est payée.") : setAsk("confirm"))} className="btn btn-main w-full">
        {ask === "confirm" ? "Oui, tout va bien" : delivery === "service" ? "Le service est rendu" : "J'ai reçu et tout va bien"}
      </button>
      {!disputed && ask !== "problem" && <button disabled={busy} onClick={() => setAsk("problem")} className="btn btn-line w-full">Signaler un problème</button>}
      {!disputed && ask === "problem" && (
        <div className="space-y-3 border-t border-line pt-4">
          <label className="block font-semibold">Que se passe-t-il ?
            <select value={reason} onChange={(e) => setReason(e.target.value)} className="field mt-1.5">{REASONS[delivery].map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          </label>
          <label className="block font-semibold">Explique en quelques mots
            <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={4} maxLength={2000} className="field mt-1.5" />
          </label>
          <button disabled={busy || details.trim().length < 10} onClick={() => run({ action: "problem", reason, details: details.trim() }, "C'est signalé. L'argent reste bloqué.")} className="btn bg-signal w-full">Envoyer</button>
          <button onClick={() => setAsk(null)} className="btn btn-line w-full">Fermer</button>
        </div>
      )}
    </div>
  );
}
