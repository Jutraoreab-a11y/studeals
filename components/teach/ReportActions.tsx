"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useToast } from "@/components/Toaster";
import { call } from "@/lib/auth-client";

/** Attend la correction et affiche le rapport dès qu'il est prêt. */
export function Waiting({ id, running }: { id: string; running: boolean }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(async () => {
      if (document.hidden) return;
      const { data } = await call<{ status: string }>(`/api/teach/corrections/${id}`, "GET");
      if (data && data.status !== (running ? "running" : "queued")) router.refresh();
    }, 6000);
    return () => clearInterval(t);
  }, [id, running, router]);
  return (
    <section className="card" role="status">
      <h2 className="font-display text-2xl font-bold">{running ? "Ta copie est en cours de correction" : "Ta copie est bien arrivée"}</h2>
      <p className="mt-2 text-ink-soft">{running ? "Compte quelques minutes. Le rapport s'affiche ici tout seul." : "Elle attend son tour. Tu peux fermer cette page : tu auras une notification dans ton espace quand elle sera corrigée."}</p>
    </section>
  );
}

export function DeleteCopy({ id }: { id: string }) {
  const router = useRouter(), toast = useToast();
  const [asking, setAsking] = useState(false), [busy, setBusy] = useState(false);
  const link = "inline-flex min-h-11 items-center font-semibold underline underline-offset-4";
  async function go() {
    setBusy(true);
    const { error } = await call(`/api/teach/corrections/${id}`, "DELETE");
    if (error) { setBusy(false); return toast(error); }
    toast("Copie supprimée.");
    router.push("/teach"); router.refresh();
  }
  return asking ? (
    <div className="mt-4"><p className="text-ink-soft">Les pages et le rapport sont effacés pour toujours. La correction reste comptée dans ton mois.</p>
      <div className="mt-2 flex flex-wrap items-center gap-4"><button onClick={go} disabled={busy} className="btn bg-signal">{busy ? "Suppression…" : "Supprimer définitivement"}</button><button onClick={() => setAsking(false)} className={link}>Annuler</button></div></div>
  ) : <button onClick={() => setAsking(true)} className={`${link} mt-3 text-signal`}>Supprimer cette copie</button>;
}
