import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, member, readBody } from "@/lib/api";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { PaperBody, years } from "@/lib/teach/commun";
import { teachMember } from "@/lib/teach/porte";
import { audit } from "@/lib/teach/serveur";

type Ctx = { params: Promise<{ id: string }> };
const uuid = z.string().uuid();

/** Modifier une annale crée une nouvelle version. Les corrections déjà faites gardent la leur. */
export async function PATCH(req: Request, { params }: Ctx) {
  const { me, stop } = await teachMember();
  if (stop) return stop;
  const { id } = await params;
  const body = await readBody(req, PaperBody);
  if (!body || !uuid.safeParse(id).success) return jsonError("Vérifie la matière, l'année et le titre.");
  const { data: old } = await db.from("teach_past_papers").select("version, year").eq("id", id).eq("user_id", me.id).maybeSingle();
  if (!old) return jsonError("Annale introuvable.", 404);
  if (body.year !== old.year && !years().includes(body.year)) return jsonError("Choisis une année parmi les cinq dernières.");
  const { data } = await db.from("teach_past_papers").update({ ...body, version: old.version + 1, updated_at: new Date().toISOString() })
    .eq("id", id).eq("user_id", me.id).eq("version", old.version).select("id").maybeSingle();
  if (!data) return jsonError("Cette annale vient d'être modifiée ailleurs. Recharge la page.", 409);
  await audit("teach.annale.modif", me.id, `${id}:${old.version + 1}`);
  return NextResponse.json({ id });
}

/** Reste possible sans abonnement : chacun peut effacer ses données. */
export async function DELETE(_: Request, { params }: Ctx) {
  const { me, stop } = await member();
  if (stop) return stop;
  const { id } = await params;
  if (!uuid.safeParse(id).success) return jsonError("Annale introuvable.", 404);
  const { data } = await db.from("teach_past_papers").delete().eq("id", id).eq("user_id", me.id).select("id").maybeSingle();
  if (!data) return jsonError("Annale introuvable.", 404);
  await audit("teach.annale.suppression", me.id, `${id}:supprimee`);
  return NextResponse.json({ ok: true });
}
