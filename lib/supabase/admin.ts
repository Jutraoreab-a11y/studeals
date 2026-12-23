import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./config";

/** Client service role : contourne la RLS. Uniquement dans les routes API, après contrôle des droits. */
export const supabaseAdmin = createClient(SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || "cle-absente", {
  auth: { persistSession: false, autoRefreshToken: false },
  // Next.js réutilise une lecture identique pendant l'affichage d'une page. Un signal l'en empêche :
  // après un paiement, la commande doit être relue pour de vrai.
  global: { fetch: (url, init) => fetch(url, { ...init, cache: "no-store", signal: init?.signal ?? new AbortController().signal }) },
});
