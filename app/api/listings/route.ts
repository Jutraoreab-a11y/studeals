import { NextResponse } from "next/server";
import { jsonError, member, readBody, SLOW_DOWN, tooMany } from "@/lib/api";
import { ListingBody, toRow } from "@/lib/listings";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { canonicalCity } from "@/lib/villes";

export async function POST(req: Request) {
  const { me, stop } = await member();
  if (stop) return stop;
  if (tooMany(`listing:${me.id}`, 20, 3600)) return SLOW_DOWN();
  const body = await readBody(req, ListingBody);
  if (!body) return jsonError("Vérifie le titre, le prix, la catégorie et la ville.");
  if (body.images.some((u) => !u.includes(`/listings/${me.id}/`))) return jsonError("Photo non reconnue. Ajoute-la de nouveau.");

  const { data: year } = await supabaseAdmin.rpc("sales_year", { p_year: new Date().getFullYear(), p_seller: me.id });
  if (year?.[0]?.reportable && !year[0].has_tax_info) return jsonError("Tu as beaucoup vendu cette année : remplis d'abord tes informations fiscales dans « Achats et ventes ».", 409);

  const supabase = await createClient(); // la base revérifie que l'annonce est bien à cette personne
  const { data, error } = await supabase
    .from("listings").insert({ ...toRow(body), city: canonicalCity(body.city), seller_id: me.id }).select("id").single();
  if (error?.message.includes("Limite de 20")) return jsonError("Tu as déjà 20 annonces en ligne. Retires-en une d'abord.", 409);
  if (error) return jsonError("Publication impossible pour le moment.", 500);
  if (!me.city) await supabase.from("users").update({ city: canonicalCity(body.city) }).eq("id", me.id);
  return NextResponse.json({ id: data.id });
}
