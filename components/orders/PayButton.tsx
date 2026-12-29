"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckoutForm } from "@/components/orders/CheckoutForm";
import { InfoTip } from "@/components/InfoTip";
import { useToast } from "@/components/Toaster";
import { call } from "@/lib/auth-client";
import { euros } from "@/lib/format";
import { FEE_TEXT, totals } from "@/lib/pricing";

type Mode = "hand" | "post";
type Relay = { code: string; name: string; address: string; postal_code: string; city: string };

/** Détail du prix et bouton qui ouvre le paiement sécurisé dans la page. */
export function PayButton({ target, price, shipping = 0, modes, open, testable = false, label = "Acheter", parcel = false, relayTest = false, relayReal = false }: {
  target: { listingId: string } | { gigId: string; workerId: string };
  price: number; shipping?: number; modes?: Mode[]; open: boolean; testable?: boolean; label?: string;
  parcel?: boolean; relayTest?: boolean; relayReal?: boolean;
}) {
  const toast = useToast();
  const [mode, setMode] = useState<Mode>(modes?.[0] ?? "hand");
  const [busy, setBusy] = useState(false);
  const [checkout, setCheckout] = useState<{ secret: string; order: string } | null>(null);
  const [code, setCode] = useState("");
  const coded = testable && code.trim() !== "";
  const byRelay = parcel && mode === "post";
  const relayOpen = coded ? relayTest : relayReal;
  const [cp, setCp] = useState("");
  const [found, setFound] = useState<{ cp: string; list: Relay[] } | null>(null);
  const [relay, setRelay] = useState("");
  const t = totals(price, mode === "post" ? shipping : 0);

  // Les points relais d'essai et les vrais sont différents : on repart de zéro quand le code change.
  useEffect(() => { setFound(null); setRelay(""); }, [coded]);
  async function search() {
    setBusy(true);
    const { data, error } = await call<{ relays: Relay[] }>(`/api/relais?cp=${cp}${coded ? "&essai=1" : ""}`, "GET");
    setBusy(false);
    if (error || !data) return toast(error ?? "Points relais indisponibles.");
    setRelay("");
    setFound({ cp, list: data.relays });
  }

  async function pay() {
    setBusy(true);
    const { data, error } = await call<{ secret: string; order: string }>("/api/paiements/commander", "POST", {
      ...target, ...("listingId" in target ? { delivery: mode, ...(byRelay && found ? { relay: { code: relay, cp: found.cp } } : {}) } : {}), ...(coded ? { code: code.trim() } : {}),
    });
    setBusy(false);
    if (error || !data) return toast(error ?? "Paiement indisponible.");
    setCheckout(data);
  }

  if (checkout) return <CheckoutForm secret={checkout.secret} next={`/commandes/${checkout.order}`} thanks="Paiement reçu, on prépare ta commande…" onClose={() => setCheckout(null)} />;

  return (
    <div className="card space-y-4">
      {modes && modes.length > 1 && (
        <fieldset>
          <legend className="font-semibold">Comment veux-tu le recevoir ?</legend>
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            {modes.map((m) => (
              <label key={m} className={`flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border-2 px-3 text-center font-semibold focus-within:outline-3 focus-within:outline-sticker ${mode === m ? "border-sticker bg-sticker" : "border-line"}`}>
                <input type="radio" name="remise" checked={mode === m} onChange={() => setMode(m)} className="sr-only" />{m === "hand" ? "Main propre" : parcel ? "Point relais" : "Colis"}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {byRelay && (relayOpen ? (
        <div className="space-y-3">
          <label className="block font-semibold">Ton code postal
            <span className="mt-1.5 flex gap-2.5">
              <input inputMode="numeric" value={cp} onChange={(e) => setCp(e.target.value.replace(/\D/g, "").slice(0, 5))} autoComplete="postal-code" placeholder="75011" className="field" />
              <button type="button" onClick={search} disabled={busy || cp.length !== 5} className="btn btn-line shrink-0">Chercher</button>
            </span>
          </label>
          {found && !found.list.length && <p className="text-ink-soft">Aucun point relais ici. Essaie un autre code postal.</p>}
          {!!found?.list.length && (
            <fieldset><legend className="font-semibold">Où retirer ton colis ?</legend>
              <div className="mt-2 max-h-72 space-y-2 overflow-auto">
                {found.list.map((r) => (
                  <label key={r.code} className={`block cursor-pointer rounded-2xl border-2 p-3 focus-within:outline-3 focus-within:outline-sticker ${relay === r.code ? "border-sticker" : "border-line"}`}>
                    <input type="radio" name="relais" checked={relay === r.code} onChange={() => setRelay(r.code)} className="sr-only" />
                    <b>{r.name}</b><span className="block text-sm text-ink-soft">{r.address}, {r.postal_code} {r.city}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </div>
      ) : <p className="text-ink-soft">La livraison en point relais n&apos;est pas encore disponible{coded ? " avec ce code" : ""}.</p>)}
      <dl className="space-y-1.5">
        {[["Prix", t.price], ...(mode === "post" ? [["Envoi", t.shipping]] : []), ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 text-ink-soft"><dt>{k}</dt><dd>{euros(v)}</dd></div>
        ))}
        <InfoTip label="À quoi sert la protection acheteur ?" title={<div className="flex flex-1 justify-between gap-4 text-ink-soft"><dt>Protection acheteur</dt><dd>{euros(t.fee)}</dd></div>}>
          Ce sont les frais de FIGO : {FEE_TEXT}. Ils paient le traitement du paiement, la garde de ton argent et ton remboursement en cas de problème. Il n&apos;y a pas d&apos;autres frais, à part la livraison si tu la choisis.
        </InfoTip>
        <div className="flex justify-between gap-4 border-t border-line pt-2 text-lg font-bold"><dt>Total</dt><dd>{euros(t.total)}</dd></div>
      </dl>
      {testable && (
        <label className="block"><span className="font-semibold">Code promo</span>
          <input className="field mt-1.5 uppercase" value={code} onChange={(e) => setCode(e.target.value)} maxLength={30} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
        </label>
      )}
      <button onClick={pay} disabled={busy || (!open && !coded) || (byRelay && !relay)} className="btn btn-main w-full text-lg">{busy ? "Ouverture du paiement…" : coded ? "Continuer avec ce code" : open ? `${label} et payer ${euros(t.total)}` : "Paiement bientôt ouvert"}</button>
      <p className="text-sm text-ink-soft">
        L&apos;argent reste bloqué jusqu&apos;à ce que tu confirmes que tout va bien. {" "}
        En payant, tu acceptes les <Link href="/legal/cgu#paiement" className="underline">conditions</Link>.
      </p>
    </div>
  );
}
