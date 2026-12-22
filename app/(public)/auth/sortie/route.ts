import { createClient, getProfile } from "@/lib/supabase/server";

/** Session valide mais compte supprimé : on ferme la session. Sans effet pour un compte normal. */
export async function GET() {
  const me = await getProfile();
  if (!me) await (await createClient()).auth.signOut({ scope: "local" });
  return new Response(null, { status: 303, headers: { Location: me ? "/espace" : "/auth/login" } });
}
