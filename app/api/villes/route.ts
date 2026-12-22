import { NextResponse } from "next/server";
import { clientIp, SLOW_DOWN, tooMany } from "@/lib/api";
import { searchCities } from "@/lib/villes";

export async function GET(req: Request) {
  if (tooMany(`villes:${clientIp(req)}`, 120, 60)) return SLOW_DOWN();
  const q = new URL(req.url).searchParams.get("q") ?? "";
  return NextResponse.json(searchCities(q), { headers: { "Cache-Control": "public, max-age=86400" } });
}
