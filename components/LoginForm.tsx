"use client";
import { useEffect, useRef, useState } from "react";
import { normalizePhone } from "@/lib/profile";
import { demoSignIn, safeSupabase } from "@/lib/auth-client";
import { demoAuthEnabled } from "@/lib/demo-auth";

type Mode = "login" | "register";
type Channel = "email" | "phone";
export type AuthResult = { demo: boolean; name?: string };

/**
 * Connexion / inscription.
 *
 * MODE DÉMO (temporaire, voir lib/demo-auth.ts) : les boutons « Se connecter »
 * et « S'inscrire » ne bloquent jamais. Champs vides, clés Supabase absentes ou
 * erreur Supabase : on ouvre une session locale fictive et on continue le tunnel.
 * Avec NEXT_PUBLIC_DEMO_AUTH=false, le comportement strict revient (erreurs affichées).
 */
export function LoginForm({ onSuccess }: { onSuccess: (r: AuthResult) => void }) {
  const [mode, setMode] = useState<Mode>("login");
  const [channel, setChannel] = useState<Channel>("email");
  const [useCode, setUseCode] = useState(false);
  const [name, setName] = useState("");
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"ask" | "code">("ask");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const firstInput = useRef<HTMLInputElement>(null);
  const demo = demoAuthEnabled();

  useEffect(() => { firstInput.current?.focus(); }, [step, channel, mode]);
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const isEmail = channel === "email";
  const register = mode === "register";
  const emailValue = id.trim().toLowerCase();
  const target = isEmail ? { email: emailValue } : { phone: normalizePhone(id) };
  const hasId = isEmail ? /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(id.trim()) : id.replace(/\D/g, "").length >= 9;

  /** Bascule vers la session locale. En mode strict, affiche l'erreur à la place. */
  async function fallback(strictMessage: string) {
    if (demo && (await demoSignIn({ name, email: isEmail ? emailValue : undefined }))) {
      onSuccess({ demo: true });
      return;
    }
    setError(strictMessage);
  }

  async function submitPassword() {
    const supabase = safeSupabase();
    if (!supabase || !hasId || !password) return fallback("Remplis tous les champs.");
    try {
      if (register) {
        const { data, error } = await supabase.auth.signUp({
          ...target,
          password,
          options: { data: { display_name: name.trim() || undefined } },
        } as Parameters<typeof supabase.auth.signUp>[0]);
        if (error) return fallback("Inscription impossible pour le moment.");
        // Confirmation d'email activée dans Supabase : le compte existe, il reste à cliquer le lien.
        if (!data.session) {
          setNotice(`Compte créé ! Clique sur le lien envoyé à ${emailValue || "ton adresse"} pour l'activer, puis reviens te connecter.`);
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ ...target, password } as Parameters<typeof supabase.auth.signInWithPassword>[0]);
        if (error) return fallback("Identifiants incorrects.");
      }
      onSuccess({ demo: false });
    } catch {
      await fallback("Service de connexion indisponible.");
    }
  }

  async function sendCode() {
    const supabase = safeSupabase();
    if (!supabase || !hasId) return fallback("Entre une adresse ou un numéro valide.");
    try {
      const { error } = await supabase.auth.signInWithOtp({ ...target, options: { shouldCreateUser: true } } as Parameters<typeof supabase.auth.signInWithOtp>[0]);
      if (error) return fallback("Envoi du code impossible.");
      setStep("code");
      setCode("");
      setCooldown(30);
    } catch {
      await fallback("Service de connexion indisponible.");
    }
  }

  async function verifyCode() {
    const supabase = safeSupabase();
    if (!supabase || code.length < 6) return fallback("Code incorrect.");
    try {
      const { error } = isEmail
        ? await supabase.auth.verifyOtp({ email: emailValue, token: code, type: "email" })
        : await supabase.auth.verifyOtp({ phone: normalizePhone(id), token: code, type: "sms" });
      if (error) return fallback("Code incorrect ou expiré.");
      onSuccess({ demo: false });
    } catch {
      await fallback("Service de connexion indisponible.");
    }
  }

  async function google() {
    const supabase = safeSupabase();
    if (!supabase) return setError("Service de connexion indisponible.");
    setBusy(true);
    setError(null);
    // Après Google, on revient sur la page en cours (ou sur la destination prévue depuis /auth/login).
    const here = window.location;
    const next = here.pathname.startsWith("/auth/") ? new URLSearchParams(here.search).get("next") : here.pathname + here.search;
    const redirectTo = `${here.origin}/auth/callback${next ? `?next=${encodeURIComponent(next)}` : ""}`;
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
    if (error) { setBusy(false); setError("Connexion Google impossible pour le moment."); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (step === "code") await verifyCode();
      else if (useCode && !register) await sendCode();
      else await submitPassword();
    } finally {
      setBusy(false);
    }
  }

  const input = "mt-1 w-full rounded-2xl border-2 border-transparent bg-paper px-4 py-3.5 text-lg focus:border-ink focus:outline-none";
  const cta = "w-full rounded-full bg-ink py-4 text-lg font-semibold text-white disabled:opacity-60";

  if (step === "code") {
    return (
      <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
        <p className="text-ink-soft">Code envoyé à <b className="text-ink">{id.trim()}</b>.</p>
        <input
          ref={firstInput}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          aria-label="Code à 6 chiffres"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          className="font-display w-full rounded-2xl border-2 border-ink bg-white py-4 text-center text-3xl tracking-[0.35em]"
        />
        {error && <p role="alert" className="text-sm text-signal">{error}</p>}
        <button disabled={busy} className={cta}>{busy ? "Un instant…" : "Se connecter"}</button>
        <div className="flex justify-between text-sm">
          <button type="button" onClick={() => { setStep("ask"); setError(null); }} className="underline">
            Modifier {isEmail ? "l'email" : "le numéro"}
          </button>
          <button type="button" onClick={sendCode} disabled={cooldown > 0 || busy} className="underline disabled:no-underline disabled:opacity-50">
            {cooldown > 0 ? `Renvoyer (${cooldown} s)` : "Renvoyer le code"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
      <div role="tablist" aria-label="Connexion ou inscription" className="grid grid-cols-2 rounded-full bg-paper p-1">
        {([["login", "Se connecter"], ["register", "S'inscrire"]] as const).map(([m, label]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => { setMode(m); setError(null); setUseCode(false); }}
            className={`rounded-full py-2.5 text-sm font-semibold ${mode === m ? "bg-ink text-white" : ""}`}
          >
            {label}
          </button>
        ))}
      </div>

      {register && (
        <label className="block">
          <span className="font-semibold">Ton prénom</span>
          <input ref={firstInput} autoComplete="given-name" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} placeholder="Camille" className={input} />
        </label>
      )}

      <div>
        <div className="flex items-baseline justify-between">
          <span className="font-semibold">{isEmail ? "Ton email" : "Ton numéro"}</span>
          <button type="button" onClick={() => { setChannel(isEmail ? "phone" : "email"); setId(""); setError(null); }} className="text-sm underline">
            {isEmail ? "Plutôt par téléphone" : "Plutôt par email"}
          </button>
        </div>
        <input
          ref={register ? undefined : firstInput}
          type={isEmail ? "email" : "tel"}
          inputMode={isEmail ? "email" : "tel"}
          autoComplete={isEmail ? "email" : "tel"}
          aria-label={isEmail ? "Ton email" : "Ton numéro"}
          placeholder={isEmail ? "prenom@mail.fr" : "06 12 34 56 78"}
          value={id}
          onChange={(e) => setId(e.target.value)}
          className={input}
        />
      </div>

      {!(useCode && !register) && (
        <label className="block">
          <span className="font-semibold">Mot de passe</span>
          <input
            type="password"
            autoComplete={register ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={input}
          />
        </label>
      )}

      {error && <p role="alert" className="text-sm text-signal">{error}</p>}
      {notice && <p role="status" className="rounded-2xl bg-trust/15 p-3 text-sm font-semibold">{notice}</p>}

      <button disabled={busy} className={cta}>
        {busy ? "Un instant…" : register ? "S'inscrire" : useCode ? (isEmail ? "Recevoir un code par email" : "Recevoir un code par SMS") : "Se connecter"}
      </button>

      <button type="button" onClick={google} disabled={busy} className="w-full rounded-full border-2 border-ink py-3.5 text-lg font-semibold disabled:opacity-60">
        Continuer avec Google
      </button>

      {!register && (
        <button type="button" onClick={() => { setUseCode(!useCode); setError(null); }} className="mx-auto block text-sm underline">
          {useCode ? "Utiliser mon mot de passe" : "Recevoir un code à la place"}
        </button>
      )}

      <p className="text-xs text-ink-soft">
        FIGO est réservé aux 18-25 ans : ton âge est vérifié avec ta pièce d&apos;identité avant toute vente ou achat.
      </p>
    </form>
  );
}
