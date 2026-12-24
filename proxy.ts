import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  // HTTPS obligatoire pour les visiteurs. Les contrôles internes de l'hébergeur (http://conteneur:3000) passent.
  const host = request.headers.get("host") ?? "";
  if (request.headers.get("x-forwarded-proto") === "http" && host.includes(".") && !/^[\d.:]+$/.test(host)) {
    return NextResponse.redirect(`https://${host}${request.nextUrl.pathname}${request.nextUrl.search}`, 308);
  }
  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|manifest.webmanifest|sw.js|lieux-paris.json|offline.html|.*\\.(?:png|jpg|svg|webp|ico)$).*)"],
};
