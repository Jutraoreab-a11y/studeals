import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, member, readBody } from "@/lib/api";
import { supabaseAdmin as db } from "@/lib/supabase/admin";

const text = (max: number) => z.string().trim().min(1).max(max);
const Body = z.object({
  first_name: text(80), last_name: text(80), address: text(200), city: text(80),
  birth_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => { const t = Date.parse(d); return t > Date.parse("1900-01-01") && t < Date.now() - 18 * 365.25 * 86_400_000; }),
  postal_code: z.string().trim().regex(/^\d{5}$/),
  tax_id: z.string().transform((s) => s.replace(/\s/g, "")).pipe(z.string().regex(/^\d{13}$/)),
}).strict();

/** Informations demandées par la directive DAC7 aux vendeurs réguliers. */
export async function POST(req: Request) {
  const { me, stop } = await member();
  if (stop) return stop;
  const body = await readBody(req, Body);
  if (!body) return jsonError("Vérifie les champs : code postal à 5 chiffres, numéro fiscal à 13 chiffres.");
  const { error } = await db.from("seller_tax_info").upsert({ user_id: me.id, ...body, updated_at: new Date().toISOString() });
  return error ? jsonError("Enregistrement impossible pour le moment.", 500) : NextResponse.json({ ok: true });
}
