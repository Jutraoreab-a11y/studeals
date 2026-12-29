import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, member, readBody, SLOW_DOWN, tooMany } from "@/lib/api";
import { setCancel, SubError, subscribe } from "@/lib/teach/abonnement";

const oops = (e: unknown) => {
  if (e instanceof SubError) return jsonError(e.message, 409);
  console.error("[teach abonnement]", (e as Error).message);
  return jsonError("Abonnement indisponible pour le moment. Tu n'as pas été débité.", 502);
};

/** Ouvre le formulaire d'abonnement. */
export async function POST(req: Request) {
  const { me, stop } = await member();
  if (stop) return stop;
  if (tooMany(`teach-abo:${me.id}`, 10, 3600)) return SLOW_DOWN();
  const b = await readBody(req, z.object({ code: z.string().trim().min(1).max(30).optional() }).strict());
  if (!b) return jsonError("Demande invalide.");
  try { return NextResponse.json(await subscribe(me, b.code)); } catch (e) { return oops(e); }
}

/** Résilie ou reprend l'abonnement. */
export async function PATCH(req: Request) {
  const { me, stop } = await member();
  if (stop) return stop;
  if (tooMany(`teach-abo:${me.id}`, 10, 3600)) return SLOW_DOWN();
  const b = await readBody(req, z.object({ cancel: z.boolean() }).strict());
  if (!b) return jsonError("Demande invalide.");
  try { await setCancel(me.id, b.cancel); return NextResponse.json({ ok: true }); }
  catch (e) { return e instanceof SubError ? oops(e) : jsonError("Changement impossible pour le moment. Réessaie.", 502); }
}
