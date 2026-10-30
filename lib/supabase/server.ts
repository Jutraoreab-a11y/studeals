import "server-only";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { UserProfile } from "@/types/database";
import { DEMO_COOKIE, decodeDemo, demoAuthEnabled, demoProfile, supabaseConfigured } from "@/lib/demo-auth";

type CookieToSet = { name: string; value: string; options: CookieOptions };

/** Client lié à la session de l'utilisateur (RLS appliquée). */
export async function createClient() {
  const cookieStore = await cookies();
  // Clés absentes : adresse inexistante, les requêtes renvoient { error } au lieu de planter la page.
  const configured = supabaseConfigured();
  return createServerClient(
    configured ? process.env.NEXT_PUBLIC_SUPABASE_URL! : "https://supabase-non-configure.invalid",
    configured ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! : "cle-absente-mode-demo",
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet: CookieToSet[]) => {
          try {
            toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Appelé depuis un Server Component : le middleware rafraîchit la session.
          }
        },
      },
    },
  );
}

type SessionUser = { user: { id: string; email?: string | null }; profile: UserProfile; demo: boolean };

/**
 * Retourne l'utilisateur connecté + son profil, ou null.
 *  - Session Supabase réelle en priorité.
 *  - Sinon, si le mode démo est actif, la session locale fictive (cookie).
 * Passe { allowDemo: false } dans les routes API qui déclenchent une action réelle
 * (paiement, Stripe, admin, écriture sensible).
 */
export async function getSessionUser(opts: { allowDemo?: boolean } = {}): Promise<SessionUser | null> {
  const allowDemo = opts.allowDemo ?? true;

  if (supabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.from("users").select("*").eq("id", user.id).single();
        const profile = data as UserProfile | null;
        if (profile && !profile.deleted_at) return { user, profile, demo: false };
      }
    } catch (err) {
      console.error("[auth] Supabase indisponible, bascule éventuelle en mode démo", err);
    }
  }

  if (!allowDemo || !demoAuthEnabled()) return null;
  const identity = decodeDemo((await cookies()).get(DEMO_COOKIE)?.value);
  if (!identity) return null;
  const profile = demoProfile(identity);
  return { user: { id: profile.id, email: profile.email }, profile, demo: true };
}

/** Vrai si le visiteur n'a qu'une session de démo (utile pour les messages d'erreur des API). */
export async function isDemoSession() {
  if (!demoAuthEnabled()) return false;
  return !!decodeDemo((await cookies()).get(DEMO_COOKIE)?.value);
}
