import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL, cookieOptions, isOutage } from "./config";

type CookieToSet = { name: string; value: string; options: CookieOptions };

/** Pages réservées à l'espace client. Tout le reste (accueil, connexion, textes légaux) est public. */
const PRIVATE = ["/espace", "/marketplace", "/gigs", "/nightlife", "/teach", "/messages", "/account", "/commandes", "/settings", "/admin"];
const isPrivate = (p: string) => PRIVATE.some((r) => p === r || p.startsWith(`${r}/`));

/**
 * Une seule règle : connecté → l'espace, déconnecté → l'accueil public. Jamais les deux.
 * Rafraîchit aussi la session quand le jeton d'une heure arrive à sa fin.
 */
export async function updateSession(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const go = (path: string) => NextResponse.redirect(new URL(path, request.url));
  const login = () => go(`/auth/login?next=${encodeURIComponent(pathname + search)}`);

  // Sans cookie de session, inutile d'interroger le serveur d'authentification.
  if (!request.cookies.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"))) {
    return isPrivate(pathname) ? login() : NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
  const fresh: CookieToSet[] = [];
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet: CookieToSet[]) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        fresh.push(...toSet);
        response = NextResponse.next({ request });
      },
    },
  });

  const { user, outage } = await supabase.auth.getUser().then(
    (r) => ({ user: r.data.user, outage: isOutage(r.error) }),
    () => ({ user: null, outage: true }),
  );
  if (!user && !outage && isPrivate(pathname)) response = login();
  if (user && (pathname === "/" || pathname === "/auth/login")) response = go("/espace");
  fresh.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
  return response;
}
