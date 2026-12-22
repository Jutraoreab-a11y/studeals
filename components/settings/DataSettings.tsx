"use client";
import { useState } from "react";
import { call, logout } from "@/lib/auth-client";
import { Row, Section, linkBtn } from "./Section";

export function DataSettings() {
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function deleteAccount() {
    if (typed.trim() !== "SUPPRIMER") return setError("Tape SUPPRIMER en majuscules.");
    setBusy(true);
    const { error } = await call("/api/account/delete", "POST", { confirm: "SUPPRIMER" });
    if (error) { setBusy(false); return setError(error); }
    await logout();
  }

  return (
    <Section title="Données et confidentialité">
      <Row
        label="Télécharger mes données"
        sub="Profil, annonces et messages, dans un fichier"
        action={<a href="/api/account/export" download className={linkBtn}>Télécharger</a>}
      />
      <Row label="Règles et confidentialité" sub={
        <span className="flex flex-wrap gap-x-5 text-ink">
          <a href="/legal/cgu" className={linkBtn}>Conditions</a>
          <a href="/legal/confidentialite" className={linkBtn}>Confidentialité</a>
          <a href="/legal/mentions" className={linkBtn}>Mentions légales</a>
        </span>
      } />
      <Row
        label="Supprimer mon compte"
        sub="Tes annonces sont retirées et tu es déconnecté partout"
        action={!confirming && <button onClick={() => setConfirming(true)} className={`${linkBtn} text-signal`}>Supprimer</button>}
      >
        {confirming && (
          <div className="space-y-2">
            <p className="text-sm text-ink-soft">Tes annonces, photos, alertes et ton profil sont effacés. C&apos;est définitif. Les messages déjà envoyés restent visibles chez leurs destinataires, sans ton nom.</p>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Tape SUPPRIMER" aria-label="Tape SUPPRIMER pour confirmer" autoComplete="off" className="field" />
            {error && <p role="alert" className="text-sm text-signal">{error}</p>}
            <div className="flex items-center gap-4">
              <button onClick={deleteAccount} disabled={busy} className="btn bg-signal">
                {busy ? "Suppression…" : "Supprimer définitivement"}
              </button>
              <button onClick={() => { setConfirming(false); setTyped(""); setError(null); }} className={linkBtn}>Annuler</button>
            </div>
          </div>
        )}
      </Row>
    </Section>
  );
}

export function LogoutButton() {
  const [busy, setBusy] = useState(false);
  return <button disabled={busy} onClick={() => { setBusy(true); logout(); }} className="btn btn-line mt-10 w-full">{busy ? "Déconnexion…" : "Se déconnecter"}</button>;
}
