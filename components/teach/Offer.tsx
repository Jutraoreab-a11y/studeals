"use client";
import Link from "next/link";
import { useState } from "react";
import { CheckoutForm } from "@/components/orders/CheckoutForm";
import { useToast } from "@/components/Toaster";
import { call } from "@/lib/auth-client";
import { euros } from "@/lib/format";
import { TEACH_PRICE, TEACH_QUOTA } from "@/lib/teach/commun";

const GIVES = [
  ["Tes annales au même endroit", "Tu ajoutes tes sujets, leurs barèmes et leurs corrigés, rangés par matière et par session."],
  [`${TEACH_QUOTA} copies corrigées par mois`, "Tu photographies ta copie. Tu reçois une note estimée, un avis de jury et quoi travailler."],
  ["Ta courbe par matière", "Tu vois si tu te rapproches de 10, ou de 13."],
];

export function Offer({ open, testable }: { open: boolean; testable: boolean }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [secret, setSecret] = useState<string | null>(null);
  const coded = testable && code.trim() !== "";

  async function start() {
    setBusy(true);
    const { data, error } = await call<{ secret: string }>("/api/teach/abonnement", "POST", coded ? { code: code.trim() } : {});
    setBusy(false);
    if (error || !data) return toast(error ?? "Abonnement indisponible.");
    setSecret(data.secret);
  }

  return (
    <section className="grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-start">
      <div>
        <h1 className="font-display text-4xl font-extrabold md:text-6xl">Fais corriger tes annales</h1>
        <p className="mt-3 text-lg text-ink-soft">Pour préparer le DCG, le DSCG ou un autre examen écrit.</p>
        <dl className="mt-7 space-y-5">
          {GIVES.map(([t, d]) => <div key={t}><dt className="text-lg font-semibold">{t}</dt><dd className="text-ink-soft">{d}</dd></div>)}
        </dl>
      </div>
      {secret ? <CheckoutForm secret={secret} next="/teach" thanks="C'est bon, on ouvre Teach…" onClose={() => setSecret(null)} /> : (
        <div className="card space-y-4">
          <p><span className="font-display text-5xl font-extrabold">{euros(TEACH_PRICE)}</span> <span className="text-ink-soft">par mois</span></p>
          <p className="text-ink-soft">Sans engagement. Tu résilies dans tes paramètres, et tu gardes l&apos;accès jusqu&apos;à la fin du mois payé.</p>
          {testable && (
            <label className="block"><span className="font-semibold">Code promo</span>
              <input className="field mt-1.5 uppercase" value={code} onChange={(e) => setCode(e.target.value)} maxLength={30} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
            </label>
          )}
          <button onClick={start} disabled={busy || (!open && !coded)} className="btn btn-main w-full text-lg">{busy ? "Ouverture du paiement…" : coded ? "Continuer avec ce code" : open ? "S'abonner et payer" : "Abonnement bientôt ouvert"}</button>
          <p className="text-sm text-ink-soft">En t&apos;abonnant, tu demandes que l&apos;accès commence tout de suite et tu acceptes les <Link href="/legal/cgu#teach" className="underline">conditions</Link>. Les notes sont des estimations, pas des résultats officiels.</p>
        </div>
      )}
    </section>
  );
}
