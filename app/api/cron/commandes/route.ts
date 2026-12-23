import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { runOrders } from "@/lib/orders";

const h = (s: string) => createHash("sha256").update(s).digest();

/** Lancée toutes les 30 minutes par l'hébergeur (voir vercel.json). */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !timingSafeEqual(h(req.headers.get("authorization") ?? ""), h(`Bearer ${secret}`))) return new NextResponse("Refusé", { status: 401 });
  return NextResponse.json(await runOrders());
}
