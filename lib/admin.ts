import "server-only";
import { getProfile } from "@/lib/supabase/server";

/** Profil admin, ou null (contrôlé dans chaque route /api/admin/*). */
export async function requireAdmin() {
  const me = await getProfile();
  return me?.is_admin && !me.is_banned ? me : null;
}
