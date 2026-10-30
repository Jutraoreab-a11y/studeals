import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/** Next 16 : « proxy » remplace l'ancien « middleware ». Rafraîchit la session Supabase. */
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|api/webhooks|.*\\.(?:png|jpg|svg|webp|mp4)$).*)"],
};
