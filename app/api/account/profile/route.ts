import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, member, readBody } from "@/lib/api";
import { CityName } from "@/lib/listings";
import { deletePhotos } from "@/lib/photos";
import { createClient } from "@/lib/supabase/server";
import { canonicalCity } from "@/lib/villes";

const Body = z.object({
  display_name: z.string().trim().min(2).max(20).optional(),
  city: CityName.optional(),
  avatar_url: z.string().url().max(500).nullable().optional(),
}).strict();

export async function PATCH(req: Request) {
  const { me, stop } = await member();
  if (stop) return stop;
  const body = await readBody(req, Body);
  if (!body || !Object.keys(body).length) return jsonError("Prénom : 2 à 20 caractères.");
  if (body.avatar_url && !body.avatar_url.includes(`/storage/v1/object/public/avatars/${me.id}/`)) return jsonError("Photo non reconnue.");
  if (body.city) body.city = canonicalCity(body.city);
  const { error } = await (await createClient()).from("users").update(body).eq("id", me.id);
  if (error) return jsonError("Enregistrement impossible.", 500);
  if (body.avatar_url !== undefined && me.avatar_url) await deletePhotos("avatars", me.id, [me.avatar_url]);
  return NextResponse.json({ ok: true });
}
