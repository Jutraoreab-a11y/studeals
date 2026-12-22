/** Réglages communs aux clients (navigateur, serveur, proxy). Uniquement des valeurs publiques. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://non-configure.invalid";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "cle-absente";

/** Session : jeton d'une heure renouvelé, fin automatique après 30 jours sans visite. */
export const cookieOptions = {
  path: "/",
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 30,
};

/** Panne ou surcharge passagère du serveur de comptes : on ne déconnecte pas la personne pour ça. */
export const isOutage = (e: { status?: number; name?: string } | null | undefined) =>
  !!e && e.name !== "AuthSessionMissingError" && (!e.status || e.status === 429 || e.status >= 500);
