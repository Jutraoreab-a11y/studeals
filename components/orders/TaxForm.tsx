"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/Toaster";
import { call } from "@/lib/auth-client";

const FIELDS = [
  ["first_name", "Prénom", { autoComplete: "given-name" }], ["last_name", "Nom", { autoComplete: "family-name" }],
  ["birth_date", "Date de naissance", { type: "date" }], ["address", "Adresse", { autoComplete: "street-address" }],
  ["postal_code", "Code postal", { inputMode: "numeric", autoComplete: "postal-code" }], ["city", "Ville", { autoComplete: "address-level2" }],
  ["tax_id", "Numéro fiscal (13 chiffres)", { inputMode: "numeric" }],
] as const;

/** Informations fiscales des vendeurs réguliers (directive DAC7). */
export function TaxForm({ saved, required }: { saved: boolean; required: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState<Record<string, string>>({});
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await call("/api/paiements/fiscal", "POST", Object.fromEntries(FIELDS.map(([k]) => [k, f[k] ?? ""])));
    setBusy(false);
    toast(error ?? "Informations enregistrées.");
    if (!error) { setOpen(false); setF({}); router.refresh(); }
  }
  return (
    <section className="card space-y-3">
      <h2 className="font-display text-2xl font-bold">Informations fiscales</h2>
      <p className="text-ink-soft">
        La loi oblige FIGO à déclarer aux impôts les personnes qui atteignent 30 ventes ou dépassent 2 000 € dans l&apos;année, et toutes celles payées pour un coup de main.
        Être déclaré ne veut pas dire payer un impôt. <a href="https://www.impots.gouv.fr" className="underline" rel="noopener noreferrer" target="_blank">impots.gouv.fr</a>
      </p>
      {saved ? <p className="font-semibold text-trust">C&apos;est enregistré.</p> : required && <p className="font-semibold text-signal">Tu as atteint le seuil : remplis ces informations pour continuer à publier.</p>}
      {!open ? <button onClick={() => setOpen(true)} className="btn btn-line w-full">{saved ? "Remplacer" : "Remplir"}</button> : (
        <form onSubmit={save} className="space-y-3">
          {FIELDS.map(([k, label, props]) => (
            <label key={k} className="block font-semibold">{label}<input required {...props} value={f[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="field mt-1.5" /></label>
          ))}
          <button disabled={busy} className="btn btn-main w-full">{busy ? "Enregistrement…" : "Enregistrer"}</button>
        </form>
      )}
    </section>
  );
}
