import { NextResponse } from "next/server";
import { SLOW_DOWN, jsonError, member, tooMany } from "@/lib/api";
import { labelsOpen, relays } from "@/lib/colis";

/** Points relais proches d'un code postal. */
export async function GET(req: Request) {
  const { me, stop } = await member();
  if (stop) return stop;
  if (tooMany(`relais:${me.id}`, 40, 3600)) return SLOW_DOWN();
  const q = new URL(req.url).searchParams;
  const cp = q.get("cp") ?? "", test = q.get("essai") === "1";
  if (!/^\d{5}$/.test(cp)) return jsonError("Écris un code postal à 5 chiffres.");
  if (!labelsOpen(test)) return jsonError("La livraison en point relais n'est pas disponible pour cette commande.", 503);
  try {
    return NextResponse.json({ relays: await relays(test, cp) });
  } catch (e) {
    console.error("[relais]", (e as Error).message);
    return jsonError("Points relais indisponibles pour le moment.", 502);
  }
}
