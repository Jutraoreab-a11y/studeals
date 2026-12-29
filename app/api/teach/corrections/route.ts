import { after, NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, readBody, SLOW_DOWN, tooMany } from "@/lib/api";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { MAX_PAGES, TEACH_QUOTA, UeCode, years } from "@/lib/teach/commun";
import { teachMember } from "@/lib/teach/porte";
import { runTokens } from "@/lib/teach/serveur";

const Body = z.object({
  ue_code: UeCode, year: z.number().int(), paperId: z.string().uuid().nullable(), duration_minutes: z.number().int().min(1).max(600).nullable(),
  files: z.array(z.string().max(120)).min(1).max(MAX_PAGES),
}).strict();
const WHY: Record<string, string> = {
  quota: `Tu as utilisé tes ${TEACH_QUOTA} corrections du mois. Le compteur repart le 1er.`,
  annale: "Cette annale ne correspond plus à la matière et à l'année choisies.", pages: "Une page a expiré. Renvoie ta copie.",
};

/** Dépose une copie et lance la correction. */
export async function POST(req: Request) {
  const { me, stop } = await teachMember();
  if (stop) return stop;
  if (tooMany(`teach-copie:${me.id}`, 20, 3600)) return SLOW_DOWN();
  const b = await readBody(req, Body);
  if (!b || new Set(b.files).size !== b.files.length || b.files.some((f) => !f.startsWith(`${me.id}/`))) return jsonError("Copie incomplète.");
  if (!b.paperId && !years().includes(b.year)) return jsonError("Choisis une année parmi les cinq dernières.");
  const { data, error } = await db.rpc("teach_start", {
    p_user: me.id, p_paper: b.paperId, p_ue: b.ue_code, p_year: b.year, p_duration: b.duration_minutes, p_files: b.files, p_quota: TEACH_QUOTA,
  });
  if (error) {
    if (WHY[error.message]) return jsonError(WHY[error.message], 409);
    console.error("[teach dépôt]", error.message);
    return jsonError("Dépôt impossible pour le moment. Réessaie.", 500);
  }
  // La réponse part tout de suite. La correction continue derrière, la tâche planifiée reprend en cas de coupure.
  after(() => runTokens(data as string).catch((e) => console.error("[teach]", (e as Error).message)));
  return NextResponse.json({ id: data });
}
