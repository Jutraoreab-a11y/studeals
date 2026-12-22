import { NextResponse } from "next/server";
import { jsonError, member, readBody, SLOW_DOWN, tooMany } from "@/lib/api";
import { ListingBody, toRow } from "@/lib/listings";
import { createClient } from "@/lib/supabase/server";
import { canonicalCity } from "@/lib/villes";

export async function POST(req: Request) {
  const { me, stop } = await member();
  if (stop) return stop;
  if (tooMany(`listing:${me.id}`, 20, 3600)) return SLOW_DOWN();
  const body = await readBody(req, ListingBody);
  if (!body) return jsonError("Vérifie le titre, le prix, la catégorie et la ville.");
  if (body.images.some((u) => !u.includes(`/listings/${me.id}/`))) return jsonError("Photo non reconnue. Ajoute-la de nouveau.");

  const supabase = await createClient(); // la base revérifie que l'annonce est bien à cette personne
  const { data, error } = await supabase
    .from("listings").insert({ ...toRow(body), city: canonicalCity(body.city), seller_id: me.id }).select("id").single();
  if (error?.message.includes("Limite de 20")) return jsonError("Tu as déjà 20 annonces en ligne. Retires-en une d'abord.", 409);
  if (error) return jsonError("Publication impossible pour le moment.", 500);
  if (!me.city) await supabase.from("users").update({ city: canonicalCity(body.city) }).eq("id", me.id);
  return NextResponse.json({ id: data.id });
}
