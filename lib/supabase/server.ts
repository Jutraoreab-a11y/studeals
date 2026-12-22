import "server-only";
import { cache } from "react";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { UserProfile } from "@/types/database";
import { SUPABASE_ANON_KEY, SUPABASE_URL, cookieOptions, isOutage } from "./config";

type CookieToSet = { name: string; value: string; options: CookieOptions };

/** Client lié à la session de la personne (RLS appliquée). */
export async function createClient() {
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookieOptions,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (toSet: CookieToSet[]) => {
        try {
          toSet.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Appelé depuis un composant serveur : le proxy s'occupe de rafraîchir la session.
        }
      },
    },
  });
}

/** Profil de la personne connectée, ou null. Une seule lecture par affichage, même si plusieurs blocs l'appellent. */
export const getProfile = cache(async (): Promise<UserProfile | null> => {
  const supabase = await createClient();
  const { data: { user }, error: outage } = await supabase.auth.getUser();
  if (isOutage(outage)) throw new Error("Serveur de comptes indisponible");
  if (!user) return null;
  const { data, error } = await supabase.from("users").select("*").eq("id", user.id).maybeSingle();
  if (error) throw new Error("Profil illisible"); // panne passagère : page d'erreur, pas de déconnexion
  const profile = data as UserProfile | null;
  return profile && !profile.deleted_at ? profile : null;
});

/** Pages de l'espace client : sans compte valide, la session est fermée puis retour à la connexion. */
export async function requireProfile(): Promise<UserProfile> {
  return (await getProfile()) ?? redirect("/auth/sortie");
}
