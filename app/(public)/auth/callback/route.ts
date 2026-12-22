import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/profile";

/** Retour de Google ou du lien reçu par email. Adresse relative : jamais de renvoi vers un autre site. */
const go = (path: string) => new Response(null, { status: 303, headers: { Location: path } });

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const code = q.get("code");
  if (code) {
    const { error } = await (await createClient()).auth.exchangeCodeForSession(code);
    if (!error) return go(safeNext(q.get("next")));
  }
  return go(`/auth/login?error=${q.get("via") === "google" ? "google" : "lien"}`);
}
