import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, member } from "@/lib/api";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { audit, removeFiles } from "@/lib/teach/serveur";

type Ctx = { params: Promise<{ id: string }> };
async function own(params: Ctx["params"], userId: string) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return null;
  return (await db.from("teach_attempts").select("id, status, file_paths").eq("id", id).eq("user_id", userId).maybeSingle()).data;
}

/** État d'une correction, pour l'écran d'attente. */
export async function GET(_: Request, { params }: Ctx) {
  const { me, stop } = await member();
  if (stop) return stop;
  const a = await own(params, me.id);
  return a ? NextResponse.json({ status: a.status }) : jsonError("Correction introuvable.", 404);
}

/** Efface la copie et son rapport. Le compteur du mois ne bouge pas. */
export async function DELETE(_: Request, { params }: Ctx) {
  const { me, stop } = await member();
  if (stop) return stop;
  const a = await own(params, me.id);
  if (!a) return jsonError("Correction introuvable.", 404);
  if (a.status === "running") return jsonError("La correction est en cours. Attends qu'elle se termine.", 409);
  await removeFiles(a.file_paths as string[]);
  await db.from("teach_attempts").delete().eq("id", a.id).eq("user_id", me.id);
  await audit("teach.copie.suppression", me.id, `${a.id}:supprimee`);
  return NextResponse.json({ ok: true });
}
