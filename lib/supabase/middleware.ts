import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfigured } from "@/lib/demo-auth";

type CookieToSet = { name: string; value: string; options: CookieOptions };

/**
 * Rafraîchit la session Supabase à chaque requête.
 * Aucune redirection vers une page de connexion : les pages réservées affichent
 * une invitation, et la connexion s'ouvre par-dessus la page courante.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  // Clés absentes ou de démonstration : rien à rafraîchir, la page s'affiche (mode démo).
  if (!supabaseConfigured()) return response;

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet: CookieToSet[]) => {
          toSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  try {
    await supabase.auth.getUser();
  } catch (err) {
    console.error("[proxy] Supabase injoignable, on continue sans rafraîchir la session", err);
  }
  return response;
}
