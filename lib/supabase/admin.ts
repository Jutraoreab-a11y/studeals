import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Client service role : contourne la RLS.
 * À n'utiliser QUE dans les routes API serveur (webhooks, séquestre).
 */
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://supabase-non-configure.invalid",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "cle-absente",
  { auth: { persistSession: false, autoRefreshToken: false } },
);
