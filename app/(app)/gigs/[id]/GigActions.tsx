"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/Toaster";
import { call } from "@/lib/auth-client";

/** Un bouton d'action sur sa propre demande : choisir, terminer ou annuler. */
export function GigAction({ gigId, body, label, done, main, confirm }: {
  gigId: string; body: { action: "choose"; workerId: string } | { action: "complete" | "cancel" };
  label: string; done: string; main?: boolean; confirm?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(!confirm);
  return (
    <button disabled={busy} className={`btn w-full ${main ? "btn-main" : "btn-line"}`} onClick={async () => {
      if (!sure) return setSure(true);
      setBusy(true);
      const { error } = await call(`/api/gigs/${gigId}`, "PATCH", body);
      setBusy(false);
      toast(error ?? done);
      if (!error) router.refresh();
    }}>{busy ? "Un instant…" : confirm && sure ? confirm : label}</button>
  );
}
