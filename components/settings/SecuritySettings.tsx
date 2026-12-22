"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/Toaster";
import { call } from "@/lib/auth-client";
import { EMAIL_RULE, PASSWORD_RULE } from "@/lib/profile";
import { Row, Section, linkBtn, primary } from "./Section";

const field = "field";

type Edit = null | "email" | "password";

export function SecuritySettings({ email, passwordSetAt }: { email: string | null; passwordSetAt: string | null }) {
  const router = useRouter();
  const toast = useToast();
  const [edit, setEdit] = useState<Edit>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newEmail, setNewEmail] = useState("");
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });

  const hasPassword = !!passwordSetAt;

  function open(e: Edit) {
    setEdit(e); setError(null); setNewEmail("");
    setPw({ current: "", next: "", confirm: "" });
  }

  async function changeEmail() {
    const v = newEmail.trim().toLowerCase();
    if (!EMAIL_RULE.test(v)) return setError("Entre une adresse email valide.");
    setBusy(true);
    const { error } = await createClient().auth.updateUser(
      { email: v },
      { emailRedirectTo: `${location.origin}/auth/callback?next=/settings` },
    );
    setBusy(false);
    // Même réponse si l'adresse appartient déjà à un compte : on ne révèle pas qui est inscrit.
    if (error && !/already|registered/i.test(error.message)) return setError("Changement impossible pour le moment.");
    setEdit(null);
    toast(`Si ${v} est disponible, un lien de confirmation vient d'y être envoyé.`);
  }

  async function savePassword() {
    if (!PASSWORD_RULE.test(pw.next)) return setError("8 caractères minimum, dont au moins un chiffre.");
    if (pw.next !== pw.confirm) return setError("Les deux mots de passe ne correspondent pas.");
    setBusy(true);
    const { error } = await call("/api/account/password", "POST", { current: pw.current || undefined, next: pw.next });
    setBusy(false);
    if (error) return setError(error);
    setEdit(null);
    router.refresh();
    toast(hasPassword ? "Mot de passe modifié." : "Mot de passe créé.");
  }

  async function signOutOthers() {
    setBusy(true);
    const { error } = await createClient().auth.signOut({ scope: "others" });
    setBusy(false);
    toast(error ? "Action impossible. Réessaie." : "Seul cet appareil reste connecté.");
  }

  const actions = (onSave: () => void, label = "Enregistrer") => (
    <div className="flex items-center gap-4">
      <button onClick={onSave} disabled={busy} className={primary}>{busy ? "Un instant…" : label}</button>
      <button onClick={() => open(null)} className={linkBtn}>Annuler</button>
    </div>
  );
  const err = error && <p role="alert" className="text-sm text-signal">{error}</p>;

  return (
    <Section title="Connexion et sécurité">
      <Row
        label="Email"
        sub={email ?? "Aucun"}
        action={edit !== "email" && <button onClick={() => open("email")} className={linkBtn}>{email ? "Modifier" : "Ajouter"}</button>}
      >
        {edit === "email" && (
          <div className="space-y-2">
            <input type="email" autoComplete="email" placeholder="nouvelle@adresse.fr" aria-label="Nouvel email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className={field} autoFocus />
            <p className="text-sm text-ink-soft">On envoie un lien de confirmation à la nouvelle adresse.</p>
            {err}
            {actions(changeEmail, "Envoyer le lien")}
          </div>
        )}
      </Row>

      <Row
        label="Mot de passe"
        sub={hasPassword
          ? `Défini le ${new Date(passwordSetAt!).toLocaleDateString("fr-FR")}. Tu peux aussi te connecter par code.`
          : "Aucun : tu te connectes avec un code ou avec Google"}
        action={edit !== "password" && <button onClick={() => open("password")} className={linkBtn}>{hasPassword ? "Modifier" : "Créer"}</button>}
      >
        {edit === "password" && (
          <div className="space-y-2">
            {hasPassword && (
              <input type="password" autoComplete="current-password" placeholder="Mot de passe actuel" aria-label="Mot de passe actuel" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} className={field} autoFocus />
            )}
            <input type="password" autoComplete="new-password" placeholder="Nouveau mot de passe" aria-label="Nouveau mot de passe" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} className={field} autoFocus={!hasPassword} />
            <input type="password" autoComplete="new-password" placeholder="Confirmer" aria-label="Confirmer le mot de passe" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} className={field} />
            <p className="text-sm text-ink-soft">8 caractères minimum, dont au moins un chiffre.{hasPassword && " Mot de passe oublié ? Déconnecte-toi, reviens avec un code par email, puis laisse le premier champ vide."}</p>
            {err}
            {actions(savePassword)}
          </div>
        )}
      </Row>

      <Row
        label="Autres appareils"
        sub="Déconnecte FIGO partout sauf ici"
        action={<button onClick={signOutOthers} disabled={busy} className={linkBtn}>Déconnecter</button>}
      />
    </Section>
  );
}
