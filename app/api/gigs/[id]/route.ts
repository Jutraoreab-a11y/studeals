import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, member, readBody } from "@/lib/api";
import { supabaseAdmin } from "@/lib/supabase/admin";

const Body = z.object({ action: z.literal("cancel") }).strict();

/** Annule une demande encore ouverte. Dès qu'un volontaire est choisi et payé, tout passe par la commande. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { me, stop } = await member();
  if (stop) return stop;
  const id = z.string().uuid().safeParse((await params).id);
  if (!(await readBody(req, Body)) || !id.success) return jsonError("Demande invalide.");
  const { data: gig } = await supabaseAdmin.from("gigs").select("id").eq("id", id.data).eq("requester_id", me.id).maybeSingle();
  if (!gig) return jsonError("Demande introuvable.", 404);
  const { data } = await supabaseAdmin.from("gigs").update({ status: "cancelled" }).eq("id", gig.id).eq("status", "open").select("id");
  return data?.length ? NextResponse.json({ ok: true }) : jsonError("Cette demande n'est plus ouverte.", 409);
}
