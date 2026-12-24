"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useToast } from "@/components/Toaster";
import { call } from "@/lib/auth-client";
import { euros } from "@/lib/format";
import { FEE_TEXT, totals } from "@/lib/pricing";

type Mode = "hand" | "post";

/** Détail du prix et bouton qui ouvre la page de paiement sécurisée. */
export function PayButton({ target, price, shipping = 0, modes, open, testable = false, label = "Acheter" }: {
  target: { listingId: string } | { gigId: string; workerId: string };
  price: number; shipping?: number; modes?: Mode[]; open: boolean; testable?: boolean; label?: string;
}) {
  const toast = useToast();
  const [mode, setMode] = useState<Mode>(modes?.[0] ?? "hand");
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const coded = testable && code.trim() !== "";
  const t = totals(price, mode === "post" ? shipping : 0);

  // Retour arrière depuis la page de paiement : le bouton redevient utilisable.
  useEffect(() => {
    const reset = () => setBusy(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  async function pay() {
    setBusy(true);
    const { data, error } = await call<{ url: string }>("/api/paiements/commander", "POST", {
      ...target, ...("listingId" in target ? { delivery: mode } : {}), ...(coded ? { code: code.trim() } : {}),
    });
    if (error || !data) { setBusy(false); return toast(error ?? "Paiement indisponible."); }
    window.location.assign(data.url);
  }

  return (
    <div className="card space-y-4">
      {modes && modes.length > 1 && (
        <fieldset>
          <legend className="font-semibold">Comment veux-tu le recevoir ?</legend>
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            {modes.map((m) => (
              <label key={m} className={`flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border-2 px-3 text-center font-semibold focus-within:outline-3 focus-within:outline-sticker ${mode === m ? "border-sticker bg-sticker" : "border-line"}`}>
                <input type="radio" name="remise" checked={mode === m} onChange={() => setMode(m)} className="sr-only" />{m === "hand" ? "Main propre" : "La Poste"}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <dl className="space-y-1.5">
        {[["Prix", t.price], ...(mode === "post" ? [["Envoi", t.shipping]] : []), ["Protection acheteur", t.fee]].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 text-ink-soft"><dt>{k}</dt><dd>{euros(v)}</dd></div>
        ))}
        <div className="flex justify-between gap-4 border-t border-line pt-2 text-lg font-bold"><dt>Total</dt><dd>{euros(t.total)}</dd></div>
      </dl>
      {testable && (
        <label className="block"><span className="font-semibold">Code promo</span>
          <input className="field mt-1.5 uppercase" value={code} onChange={(e) => setCode(e.target.value)} maxLength={30} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
        </label>
      )}
      <button onClick={pay} disabled={busy || (!open && !coded)} className="btn btn-main w-full text-lg">{busy ? "Ouverture du paiement…" : coded ? "Continuer avec ce code" : open ? `${label} et payer ${euros(t.total)}` : "Paiement bientôt ouvert"}</button>
      <p className="text-sm text-ink-soft">
        L&apos;argent reste bloqué jusqu&apos;à ce que tu confirmes que tout va bien. La protection ({FEE_TEXT}) te rembourse en cas de problème.{" "}
        En payant, tu acceptes les <Link href="/legal/cgu#paiement" className="underline">conditions</Link>.
      </p>
    </div>
  );
}
