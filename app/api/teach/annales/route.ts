import { NextResponse } from "next/server";
import { jsonError, readBody, SLOW_DOWN, tooMany } from "@/lib/api";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { MAX_PAPERS, PaperBody, years } from "@/lib/teach/commun";
import { teachMember } from "@/lib/teach/porte";
import { audit } from "@/lib/teach/serveur";

export async function POST(req: Request) {
  const { me, stop } = await teachMember();
  if (stop) return stop;
  if (tooMany(`teach-annale:${me.id}`, 60, 3600)) return SLOW_DOWN();
  const body = await readBody(req, PaperBody);
  if (!body) return jsonError("Vérifie la matière, l'année et le titre.");
  if (!years().includes(body.year)) return jsonError("Choisis une année parmi les cinq dernières.");
  const { count } = await db.from("teach_past_papers").select("id", { count: "exact", head: true }).eq("user_id", me.id);
  if ((count ?? 0) >= MAX_PAPERS) return jsonError(`Tu as déjà ${MAX_PAPERS} annales. Supprimes-en une d'abord.`, 409);
  const { data, error } = await db.from("teach_past_papers").insert({ ...body, user_id: me.id }).select("id").single();
  if (error) return jsonError("Enregistrement impossible. Réessaie.", 500);
  await audit("teach.annale.ajout", me.id, `${data.id}:1`);
  return NextResponse.json({ id: data.id });
}
