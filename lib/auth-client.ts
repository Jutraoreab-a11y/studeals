"use client";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { demoAuthEnabled, supabaseConfigured } from "@/lib/demo-auth";

/** Client Supabase, ou null si les clés manquent ou si sa création échoue. Ne lève jamais. */
export function safeSupabase(): SupabaseClient | null {
  if (!supabaseConfigured()) return null;
  try {
    return createClient();
  } catch {
    return null;
  }
}

/** Ouvre une session de démo locale. Renvoie false si le mode démo est désactivé. */
export async function demoSignIn(input: { name?: string; email?: string; phone?: string } = {}) {
  if (!demoAuthEnabled()) return false;
  try {
    const res = await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Ferme la session réelle ET la session de démo, sans jamais échouer. */
export async function signOutEverywhere() {
  const supabase = safeSupabase();
  await Promise.allSettled([
    supabase ? supabase.auth.signOut() : Promise.resolve(),
    fetch("/api/auth/demo", { method: "DELETE" }),
  ]);
}
