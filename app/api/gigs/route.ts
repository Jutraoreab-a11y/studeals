import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, member, readBody } from "@/lib/api";
import { GIG_CATEGORIES } from "@/lib/format";
import { CityName } from "@/lib/listings";
import { MAX_PRICE, MIN_PRICE } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import { canonicalCity } from "@/lib/villes";

const Body = z.object({
  title: z.string().trim().min(3).max(80),
  description: z.string().trim().max(3000),
  category: z.enum(GIG_CATEGORIES.map((c) => c.key) as [string, ...string[]]),
  city: CityName,
  reward: z.number().min(MIN_PRICE).max(MAX_PRICE),
  is_sos: z.boolean(),
}).strict();

export async function POST(req: Request) {
  const { me, stop } = await member();
  if (stop) return stop;
  const body = await readBody(req, Body);
  if (!body) return jsonError("Vérifie le titre, la ville et le montant.");
  const { reward, description, city, ...rest } = body;
  const supabase = await createClient();
  const { data, error } = await supabase.from("gigs").insert({
    ...rest, requester_id: me.id, city: canonicalCity(city), description: description || null, reward_amount: Math.round(reward * 100) / 100,
  }).select("id").single();
  if (error) return jsonError(error.message.startsWith("Limite de") ? error.message : "Publication impossible pour le moment.", 409);
  return NextResponse.json({ id: data.id });
}
