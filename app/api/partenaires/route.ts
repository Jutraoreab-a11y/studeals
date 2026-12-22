import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, jsonError, readBody, SLOW_DOWN, tooMany } from "@/lib/api";
import { CityName } from "@/lib/listings";
import { notifyAdmins } from "@/lib/notify";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { canonicalCity } from "@/lib/villes";

const t = (min: number, max: number) => z.string().trim().min(min).max(max);
const Body = z.object({
  city: CityName, venue_name: t(2, 100), venue_type: z.enum(["bar", "club", "rooftop", "restaurant", "other"]),
  address: t(3, 200), contact_name: t(2, 80), email: z.string().trim().email().max(200),
  phone: z.string().trim().max(30), siret: z.string().regex(/^(\d{14})?$/), offer: t(3, 500),
}).strict();

export async function POST(req: Request) {
  if (tooMany(`partenaire:${clientIp(req)}`, 5, 3600)) return SLOW_DOWN();
  const b = await readBody(req, Body);
  if (!b) return jsonError("Vérifie l'email, l'adresse et le SIRET (14 chiffres).");
  const { error } = await supabaseAdmin.from("venue_applications").insert({
    ...b, city: canonicalCity(b.city), phone: b.phone || null, siret: b.siret || null,
  });
  if (error) return jsonError("Envoi impossible pour le moment.", 500);
  await notifyAdmins({ kind: "admin_venue", title: `Nouveau bar candidat : ${b.venue_name}`, href: "/admin?tab=venues" });
  return NextResponse.json({ ok: true });
}
