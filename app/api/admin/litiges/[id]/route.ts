import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { jsonError, readBody } from "@/lib/api";
import { refund, release } from "@/lib/orders";
import { supabaseAdmin as db } from "@/lib/supabase/admin";

const Body = z.object({ action: z.enum(["refund", "release"]), decision: z.string().trim().min(10).max(1000) }).strict();

/** Décision de l'équipe sur un litige : rembourser l'acheteur ou payer le vendeur. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return jsonError("Accès refusé.", 403);
  const id = z.string().uuid().safeParse((await params).id);
  const body = await readBody(req, Body);
  if (!body || !id.success) return jsonError("Motif de décision requis (10 caractères min.).");
  const done = await (body.action === "refund" ? refund : release)(id.data, ["disputed"], `Décision de FIGO : ${body.decision}`);
  if (!done) return jsonError("Ce litige est déjà réglé.", 409);
  await db.from("disputes").update({
    status: body.action === "refund" ? "refunded" : "released", resolution_note: body.decision, resolved_by: admin.id, resolved_at: new Date().toISOString(),
  }).eq("transaction_id", id.data);
  return NextResponse.json({ ok: true });
}
