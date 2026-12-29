import { z } from "zod";
import { jsonError, member } from "@/lib/api";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { pageBytes } from "@/lib/teach/serveur";

/** Affiche une page de copie à son auteur, et à personne d'autre. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { me, stop } = await member();
  if (stop) return stop;
  const { id } = await params;
  const n = Number(new URL(req.url).searchParams.get("n"));
  if (!z.string().uuid().safeParse(id).success) return jsonError("Page introuvable.", 404);
  const { data } = await db.from("teach_attempts").select("file_paths").eq("id", id).eq("user_id", me.id).maybeSingle();
  const path = (data?.file_paths as string[] | undefined)?.[n - 1];
  if (!path) return jsonError("Page introuvable.", 404);
  return new Response(new Uint8Array(await pageBytes(path)), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600" } });
}
