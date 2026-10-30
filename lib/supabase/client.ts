"use client";
import { createBrowserClient } from "@supabase/ssr";
import { supabaseConfigured } from "@/lib/demo-auth";

/**
 * Client Supabase navigateur.
 * Avec des clés absentes ou de démonstration, on pointe vers une adresse inexistante :
 * chaque appel renvoie alors { error } (géré par les composants) au lieu de faire planter la page.
 */
export function createClient() {
  if (!supabaseConfigured()) {
    return createBrowserClient("https://supabase-non-configure.invalid", "cle-absente-mode-demo");
  }
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
