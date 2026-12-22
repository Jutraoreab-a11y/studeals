import type { UserProfile } from "@/types/database";

/** Prénom à afficher : celui choisi, sinon le début de l'email. */
export function displayName(p: Pick<UserProfile, "display_name" | "email">) {
  if (p.display_name) return p.display_name;
  const local = p.email?.split("@")[0]?.split(/[._+\d-]/)[0];
  return local ? local.charAt(0).toUpperCase() + local.slice(1) : "toi";
}

export type HeaderUser = { name: string; email: string | null; avatarUrl: string | null; isAdmin: boolean; unread: number };

export const PASSWORD_RULE = /^(?=.*\d).{8,72}$/;
export const EMAIL_RULE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Destination après connexion : uniquement une page interne de FIGO. */
export function safeNext(v: string | null | undefined, fallback = "/espace") {
  return v && /^\/(?![/\\])[^\s\\]*$/.test(v) && v !== "/" && !v.startsWith("/auth") ? v : fallback;
}
