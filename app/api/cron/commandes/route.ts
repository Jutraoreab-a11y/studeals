import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { runOrders } from "@/lib/orders";
import { runSubscriptions } from "@/lib/teach/abonnement";
import { runTeachQueue } from "@/lib/teach/serveur";

const h = (s: string) => createHash("sha256").update(s).digest();

/** Lancée toutes les 30 minutes par l'hébergeur (voir vercel.json). */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !timingSafeEqual(h(req.headers.get("authorization") ?? ""), h(`Bearer ${secret}`))) return new NextResponse("Refusé", { status: 401 });
  const orders = await runOrders();
  // Module à part : une panne de Teach ne doit jamais gêner les commandes.
  const calm = <T,>(p: Promise<T>) => p.catch((e) => { console.error("[teach]", (e as Error).message); return "erreur"; });
  return NextResponse.json({ ...orders, teach_abonnements: await calm(runSubscriptions()), teach_copies: await calm(runTeachQueue()) });
}
