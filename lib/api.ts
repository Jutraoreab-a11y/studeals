import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { getProfile } from "@/lib/supabase/server";
import type { UserProfile } from "@/types/database";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Lit et valide le corps JSON. Renvoie null si quoi que ce soit ne correspond pas au schéma. */
export async function readBody<T extends z.ZodTypeAny>(req: Request, schema: T): Promise<z.infer<T> | null> {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  return parsed.success ? parsed.data : null;
}

/** Membre connecté et non suspendu, ou la réponse d'erreur à renvoyer. */
export async function member(): Promise<{ me: UserProfile; stop?: never } | { me?: never; stop: NextResponse }> {
  const me = await getProfile();
  if (!me) return { stop: jsonError("Connecte-toi pour continuer.", 401) };
  if (me.is_banned) return { stop: jsonError("Ton compte est suspendu.", 403) };
  return { me };
}

const hits = new Map<string, { n: number; until: number }>();
/** Limite simple par personne ou par adresse : true si la limite est dépassée. */
export function tooMany(key: string, max: number, seconds: number) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.until <= now) {
    if (hits.size > 20_000) for (const [k, v] of hits) if (v.until <= now) hits.delete(k);
    hits.set(key, { n: 1, until: now + seconds * 1000 });
    return false;
  }
  return ++h.n > max;
}
export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "?";
export const SLOW_DOWN = () => jsonError("Trop de demandes d'un coup. Réessaie dans quelques minutes.", 429);
