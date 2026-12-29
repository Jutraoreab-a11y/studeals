"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/Toaster";
import { call } from "@/lib/auth-client";
import type { ListingStatus } from "@/types/database";

export function OwnerActions({ id, status }: { id: string; status: ListingStatus }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);

  async function set(next: ListingStatus, done: string) {
    setBusy(true);
    const { error } = await call(`/api/listings/${id}`, "PATCH", { status: next });
    setBusy(false);
    toast(error ?? done);
    if (!error) router.refresh();
  }
  async function remove() {
    setBusy(true);
    const { error } = await call(`/api/listings/${id}`, "DELETE");
    if (error) { setBusy(false); return toast(error); }
    toast("Annonce supprimée.");
    router.replace("/account");
    router.refresh();
  }

  return (
    <div className="card space-y-3">
      <p className="font-semibold">C&apos;est ton annonce{status === "sold" ? " : elle est marquée vendue." : status === "reserved" ? " : elle est réservée." : "."} Tu ne peux pas l&apos;acheter toi-même.</p>
      <div className="grid grid-cols-2 gap-2.5">
        {status === "active" && <button disabled={busy} onClick={() => set("reserved", "Annonce réservée.")} className="btn btn-line">Réserver</button>}
        {status !== "active" && <button disabled={busy} onClick={() => set("active", "Annonce remise en ligne.")} className="btn btn-line">Remettre en ligne</button>}
        {status !== "sold" && <button disabled={busy} onClick={() => set("sold", "Bravo, c'est vendu.")} className="btn btn-main">Vendu</button>}
        <Link href={`/marketplace/${id}/modifier`} className="btn btn-line">Modifier</Link>
        <button disabled={busy} onClick={() => (sure ? remove() : setSure(true))} className="btn btn-line text-signal">{sure ? "Oui, supprimer" : "Supprimer"}</button>
      </div>
    </div>
  );
}
