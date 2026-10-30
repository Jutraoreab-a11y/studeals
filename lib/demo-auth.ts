/**
 * MODE DÉMO (temporaire)
 * ----------------------------------------------------------------------------
 * Quand Supabase est absent, mal configuré ou renvoie une erreur, la connexion
 * et l'inscription basculent sur une session locale fictive (cookie) au lieu
 * de bloquer l'utilisateur.
 *
 * Cette session :
 *  - affiche l'app comme connectée (en-tête, profil, paramètres) ;
 *  - n'a AUCUN droit réel : pas d'admin, pas de paiement, pas d'écriture en base
 *    (les routes API sensibles la refusent explicitement).
 *
 * Pour désactiver : NEXT_PUBLIC_DEMO_AUTH=false dans les variables d'environnement.
 */
import type { UserProfile } from "@/types/database";

export const DEMO_COOKIE = "studeals_demo";
export const DEMO_USER_ID = "00000000-0000-4000-8000-00000000d3e0";
export const DEMO_MAX_AGE = 60 * 60 * 24 * 7; // 7 jours

export const demoAuthEnabled = () => process.env.NEXT_PUBLIC_DEMO_AUTH !== "false";

/** Clés absentes ou de démonstration : inutile d'appeler Supabase. */
export function supabaseConfigured() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  if (!url.startsWith("https://") || key.length < 30) return false;
  return !/example|xxxx|placeholder|your-project|dummy/i.test(url + key);
}

export type DemoIdentity = { name: string; email: string | null };

export function encodeDemo(id: DemoIdentity) {
  return Buffer.from(JSON.stringify(id), "utf8").toString("base64url");
}

export function decodeDemo(raw: string | undefined): DemoIdentity | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    const name = typeof v.name === "string" ? v.name.slice(0, 20) : "Invité";
    const email = typeof v.email === "string" ? v.email.slice(0, 120) : null;
    return { name: name || "Invité", email };
  } catch {
    return null;
  }
}

/** Nom affiché à partir de ce qui a été saisi (ou « Invité » si rien). */
export function demoNameFrom(input: { name?: string; email?: string; phone?: string }) {
  if (input.name?.trim()) return input.name.trim().slice(0, 20);
  const local = input.email?.split("@")[0]?.split(/[._+-]/)[0];
  if (local) return local.charAt(0).toUpperCase() + local.slice(1, 20);
  return "Invité";
}

export function demoProfile(id: DemoIdentity): UserProfile {
  return {
    id: DEMO_USER_ID,
    email: id.email,
    phone: null,
    display_name: id.name,
    password_set_at: null,
    deleted_at: null,
    city_id: null,
    birth_date: null,
    is_verified: true, // laisse parcourir tout le tunnel ; les actions réelles restent bloquées côté API
    avatar_url: null,
    is_premium: false,
    stripe_customer_id: null,
    stripe_account_id: null,
    payouts_enabled: false,
    is_admin: false,
    is_banned: false,
    notify_email: false,
    notify_push: false,
    legal_accepted_at: null,
    legal_version: null,
    created_at: new Date(0).toISOString(),
  };
}
