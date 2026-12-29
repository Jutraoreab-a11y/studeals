import { ouvrirSession, versPage } from "@/lib/fadmin";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

async function client() {
  const c = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { cookies: { getAll: () => c.getAll(), setAll: (l) => l.forEach(({ name, value, options }) => c.set(name, value, options)) } });
}

export const dynamic = "force-dynamic";
// Accès de 15 minutes ouvert depuis FADMIN : la session est posée dans les cookies, comme après une connexion normale.
export async function GET(req: Request) {
  const s = await ouvrirSession(req);
  if (!s) return versPage(req, "/");
  const { error } = await (await client()).auth.setSession({ access_token: String(s.access_token), refresh_token: String(s.refresh_token) });
  return versPage(req, error ? "/" : "/");
}
