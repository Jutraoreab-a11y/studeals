"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/Toaster";
import { call } from "@/lib/auth-client";
import { euros } from "@/lib/format";
import { MAX_PRICE, MIN_PRICE, OFFER_HOURS, sellerNet } from "@/lib/pricing";
import type { Offer } from "@/types/database";

/**
 * Discussion de prix entre deux personnes. « offer » est la discussion en cours, ou null pour la première proposition.
 * paysMe : c'est moi qui paierai (acheteur d'un objet, ou auteur d'un coup de main).
 */
export function OfferBox({ me, offer, agreed, target, max, paysMe, who }: {
  me: string; offer: Offer | null; agreed: boolean; target?: { listingId: string } | { gigId: string }; max?: number; paysMe: boolean; who?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const amount = Number(text.replace(",", "."));
  const pending = offer?.status === "pending";
  const myTurn = pending && offer.last_by !== me;

  async function send(path: string, method: "POST" | "PATCH", body: Record<string, unknown>, done: string) {
    setBusy(true);
    const { error } = await call(path, method, body);
    setBusy(false);
    toast(error ?? done);
    if (!error) { setOpen(false); setText(""); }
    router.refresh();
  }
  const answer = (action: string, done: string, more = {}) => send(`/api/offres/${offer!.id}`, "PATCH", { action, seen: Number(offer!.amount), ...more }, done);
  function propose(e: React.FormEvent) {
    e.preventDefault();
    if (!(amount >= MIN_PRICE && amount <= (max ?? MAX_PRICE))) return toast(`Propose entre ${MIN_PRICE} et ${max ?? MAX_PRICE} €.`);
    if (myTurn) answer("counter", "Contre-proposition envoyée.", { amount });
    else send("/api/offres", "POST", { ...target, amount }, "Proposition envoyée.");
  }

  if (offer && agreed) return (
    <p className="rounded-2xl border-2 border-trust p-4 font-semibold">
      {who ? `${who} : prix` : "Prix"} accepté, {euros(offer.amount)}. {paysMe ? `Tu as ${OFFER_HOURS} h pour payer.` : `Paiement attendu sous ${OFFER_HOURS} h.`}
    </p>
  );
  const form = (
    <form onSubmit={propose} className="flex gap-2.5">
      <input inputMode="decimal" autoFocus value={text} onChange={(e) => setText(e.target.value.replace(/[^\d.,]/g, ""))} maxLength={7} placeholder="Ton prix en €" aria-label="Ton prix en euros" className="field" />
      <button disabled={busy || !text} className="btn btn-main shrink-0">Envoyer</button>
    </form>
  );
  if (myTurn) return (
    <div className="card space-y-3">
      <p><b>{who ?? "On"}</b> te propose <b>{euros(offer.amount)}</b>.{!paysMe && <span className="text-ink-soft"> Tu recevrais {euros(sellerNet(offer.amount))}.</span>}</p>
      <div className="grid grid-cols-2 gap-2.5">
        <button disabled={busy} onClick={() => answer("accept", "Prix accepté.")} className="btn btn-main">Accepter</button>
        <button disabled={busy} onClick={() => answer("decline", "Proposition refusée.")} className="btn btn-line">Refuser</button>
      </div>
      {open ? form : <button onClick={() => setOpen(true)} className="btn btn-line w-full">Proposer un autre prix</button>}
    </div>
  );
  if (pending) return (
    <div className="card space-y-3">
      <p>{who && <b>{who} : </b>}Tu as proposé <b>{euros(offer.amount)}</b>. En attente de réponse.</p>
      {target && (open ? form : <button onClick={() => setOpen(true)} className="btn btn-line w-full">Changer mon prix</button>)}
    </div>
  );
  if (!target) return null;
  return (
    <div className="space-y-2.5">
      {offer?.status === "declined" && <p className="text-sm text-ink-soft">Le prix de {euros(offer.amount)} a été refusé. Tu peux en proposer un autre.</p>}
      {open ? form : <button onClick={() => setOpen(true)} className="btn btn-line w-full">Proposer un autre prix</button>}
    </div>
  );
}
