"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { LEGAL_VERSION } from "@/lib/legal";
import { EMAIL_RULE, PASSWORD_RULE } from "@/lib/profile";

type Step = "form" | "code";

export function LoginForm({ next, register }: { next: string; register: boolean }) {
  const [step, setStep] = useState<Step>("form");
  const [byCode, setByCode] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const mail = email.trim().toLowerCase();
  const callback = (extra = "") => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}${extra}`;
  // Chargement complet : le serveur relit la session et affiche directement l'espace.
  const enter = () => window.location.assign(next);

  /** Messages volontairement identiques, que l'adresse ait un compte ou non. */
  function explain(e: { status?: number; code?: string }, otherwise: string) {
    if (e.status === 429 || e.code?.startsWith("over_")) return "Trop de tentatives. Attends un peu avant de réessayer.";
    if (!e.status || e.status >= 500) return "La connexion est indisponible pour le moment. Réessaie dans un instant.";
    return otherwise;
  }

  async function sendCode() {
    const { error } = await createClient().auth.signInWithOtp({ email: mail, options: { shouldCreateUser: false, emailRedirectTo: callback() } });
    const text = error && explain(error, "");
    if (text) return setError(text);
    setStep("code"); setCode(""); setWait(60);
  }

  async function run() {
    const auth = createClient().auth;
    if (step === "code") {
      const { error } = await auth.verifyOtp({ email: mail, token: code, type: "email" });
      return error ? setError(explain(error, "Code incorrect ou expiré.")) : enter();
    }
    if (!EMAIL_RULE.test(mail)) return setError("Entre une adresse email valide.");
    if (register) {
      if (name.trim().length < 2) return setError("Entre ton prénom.");
      if (!PASSWORD_RULE.test(password)) return setError("Mot de passe : 8 caractères minimum, dont au moins un chiffre.");
      if (!accepted) return setError("Coche la case pour accepter les conditions.");
      const { data, error } = await auth.signUp({
        email: mail, password,
        options: { emailRedirectTo: callback(), data: { display_name: name.trim(), legal_version: LEGAL_VERSION } },
      });
      if (error && error.code !== "user_already_exists") return setError(explain(error, "Inscription impossible pour le moment."));
      if (data.session) return enter();
      setStep("code"); setCode(""); setWait(60);
      return;
    }
    if (byCode) return sendCode();
    if (!password) return setError("Entre ton mot de passe.");
    const { error } = await auth.signInWithPassword({ email: mail, password });
    if (!error) return enter();
    if (error.code === "email_not_confirmed") { setError(null); return sendCode(); }
    setError(explain(error, "Email ou mot de passe incorrect."));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try { await run(); } catch { setError("Pas de connexion internet. Réessaie."); } finally { setBusy(false); }
  }

  async function google() {
    setBusy(true);
    setError(null);
    const { error } = await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback("&via=google") } });
    if (error) { setBusy(false); setError("Connexion Google impossible pour le moment."); }
  }

  const alert = error && <p role="alert" className="text-signal">{error}</p>;

  if (step === "code") {
    return (
      <form onSubmit={submit} className="card mt-6 space-y-4" noValidate>
        <p>Regarde ta boîte mail : si <b>{mail}</b> peut recevoir un code, il vient de partir. Pense aux indésirables.</p>
        <label className="block font-semibold">
          Code à 6 chiffres
          <input autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="field font-display mt-1.5 text-center !text-3xl tracking-[0.35em]" />
        </label>
        {alert}
        <button disabled={busy || code.length < 6} className="btn btn-main w-full text-lg">{busy ? "Vérification…" : "Entrer dans mon espace"}</button>
        <div className="flex justify-between text-sm">
          <button type="button" onClick={() => { setStep("form"); setError(null); }} className="py-2 underline">Changer d&apos;adresse</button>
          <button type="button" disabled={wait > 0 || busy} onClick={async () => { setError(null); await sendCode(); }} className="py-2 underline disabled:no-underline disabled:opacity-60">
            {wait > 0 ? `Nouveau code dans ${wait} s` : "Renvoyer un code"}
          </button>
        </div>
        {register && <p className="text-sm text-ink-soft">Tu as déjà un compte ? <Link href="/auth/login" className="underline">Connecte-toi</Link>.</p>}
      </form>
    );
  }

  return (
    <div className="mt-6 space-y-5">
      <button type="button" onClick={google} disabled={busy} className="btn w-full bg-ink text-lg text-white">
        <svg aria-hidden viewBox="0 0 48 48" className="h-5 w-5">
          <path fill="#4285F4" d="M45 24.5c0-1.6-.1-2.8-.4-4H24v7.3h12c-.2 1.8-1.5 4.6-4.4 6.4l6.8 5.2c4-3.7 6.6-9.1 6.6-14.9z" />
          <path fill="#34A853" d="M24 46c5.9 0 10.9-1.9 14.5-5.3l-6.9-5.3c-1.8 1.3-4.3 2.2-7.6 2.2-5.8 0-10.7-3.9-12.5-9.1l-7 5.4C8.1 41 15.4 46 24 46z" />
          <path fill="#FBBC05" d="M11.5 28.5c-.5-1.4-.7-2.9-.7-4.5s.3-3.1.7-4.5l-7-5.5C2.9 17 2 20.4 2 24s.9 7 2.5 10z" />
          <path fill="#EA4335" d="M24 10.4c4.1 0 6.9 1.8 8.5 3.3l6.2-6C34.9 4.1 29.9 2 24 2 15.4 2 8.1 7 4.5 14l7 5.5c1.8-5.2 6.7-9.1 12.5-9.1z" />
        </svg>
        Continuer avec Google
      </button>

      <form onSubmit={submit} className="card space-y-4" noValidate>
        {register && (
          <label className="block font-semibold">Ton prénom
            <input autoComplete="given-name" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} className="field mt-1.5" />
          </label>
        )}
        <label className="block font-semibold">Ton email
          <input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field mt-1.5" />
        </label>
        {!(byCode && !register) && (
          <label className="block font-semibold">Mot de passe
            <input type="password" autoComplete={register ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} className="field mt-1.5" />
            {register && <span className="mt-1 block text-sm font-normal text-ink-soft">8 caractères minimum, dont un chiffre.</span>}
          </label>
        )}
        {register && (
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#ffe14d]" />
            <span>J&apos;ai 18 ans ou plus et j&apos;accepte les <Link href="/legal/cgu" className="underline">conditions</Link> et la <Link href="/legal/confidentialite" className="underline">politique de confidentialité</Link>.</span>
          </label>
        )}
        {alert}
        <button disabled={busy} className="btn btn-main w-full text-lg">
          {busy ? "Un instant…" : register ? "Créer mon compte" : byCode ? "Recevoir un code" : "Me connecter"}
        </button>
        {!register && (
          <button type="button" onClick={() => { setByCode(!byCode); setError(null); }} className="block w-full py-2 text-center text-sm underline">
            {byCode ? "Utiliser mon mot de passe" : "Mot de passe oublié ? Recevoir un code"}
          </button>
        )}
      </form>

      <p className="text-center">
        {register ? "Déjà un compte ? " : "Pas encore de compte ? "}
        <Link href={`/auth/login?${register ? "" : "mode=inscription&"}next=${encodeURIComponent(next)}`} className="font-semibold underline">
          {register ? "Me connecter" : "M'inscrire"}
        </Link>
      </p>
      <p className="text-center text-xs text-ink-soft">
        En continuant avec Google, tu confirmes avoir 18 ans ou plus et accepter les <Link href="/legal/cgu" className="underline">conditions</Link>.
      </p>
    </div>
  );
}
