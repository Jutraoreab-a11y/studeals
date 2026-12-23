import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, member, readBody } from "@/lib/api";
import { ListingBody, toRow } from "@/lib/listings";
import { deletePhotos } from "@/lib/photos";
import { createClient } from "@/lib/supabase/server";
import { canonicalCity } from "@/lib/villes";

type Ctx = { params: Promise<{ id: string }> };
const PAID = "Cette annonce est déjà payée. Passe par « Achats et ventes ».";
const Id = z.string().uuid();
const Patch = z.union([z.object({ status: z.enum(["active", "reserved", "sold"]) }).strict(), ListingBody]);

async function load(ctx: Ctx, userId: string) {
  const id = Id.safeParse((await ctx.params).id);
  if (!id.success) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("listings").select("id, images, status").eq("id", id.data).eq("seller_id", userId).maybeSingle();
  return data && data.status !== "removed" ? { supabase, listing: data as { id: string; images: string[]; status: string } } : null;
}

/** Change l'état (en ligne, réservée, vendue) ou le contenu de sa propre annonce. */
export async function PATCH(req: Request, ctx: Ctx) {
  const { me, stop } = await member();
  if (stop) return stop;
  const body = await readBody(req, Patch);
  if (!body) return jsonError("Vérifie le titre, le prix, la catégorie et la ville.");
  const found = await load(ctx, me.id);
  if (!found) return jsonError("Annonce introuvable.", 404);

  let row: Record<string, unknown>;
  if ("status" in body) row = { status: body.status };
  else {
    if (body.images.some((u) => !u.includes(`/listings/${me.id}/`))) return jsonError("Photo non reconnue. Ajoute-la de nouveau.");
    row = { ...toRow(body), city: canonicalCity(body.city) };
  }
  const { data, error } = await found.supabase.from("listings").update(row).eq("id", found.listing.id).select("id");
  if (error?.message.includes("déjà payée")) return jsonError(PAID, 409);
  if (error || !data?.length) return jsonError("Enregistrement impossible pour le moment.", 500);
  if ("images" in body) await deletePhotos("listings", me.id, found.listing.images.filter((u) => !body.images.includes(u)));
  return NextResponse.json({ id: found.listing.id });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { me, stop } = await member();
  if (stop) return stop;
  const found = await load(ctx, me.id);
  if (!found) return jsonError("Annonce introuvable.", 404);
  const { data, error } = await found.supabase.from("listings").delete().eq("id", found.listing.id).select("id");
  if (error?.message.includes("déjà payée")) return jsonError(PAID, 409);
  if (error || !data?.length) return jsonError("Suppression impossible pour le moment.", 500);
  await deletePhotos("listings", me.id, found.listing.images);
  return NextResponse.json({ ok: true });
}
