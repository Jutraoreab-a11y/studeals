import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, member, readBody } from "@/lib/api";
import { mobile } from "@/lib/colis";
import { createLabel, loadOrder } from "@/lib/orders";

const t = (max: number) => z.string().trim().min(1).max(max);
const Body = z.object({ first: t(40), last: t(40), phone: t(20), line1: z.string().trim().min(4).max(80), postal_code: z.string().regex(/^\d{5}$/), city: t(60) }).strict();

/** Le vendeur crée le bordereau prépayé de sa vente. Son adresse part chez le transporteur et n'est pas gardée ici. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { me, stop } = await member();
  if (stop) return stop;
  const id = z.string().uuid().safeParse((await params).id);
  const body = await readBody(req, Body);
  if (!id.success || !body) return jsonError("Remplis tous les champs. Le code postal a 5 chiffres.");
  const phone = mobile(body.phone);
  if (!phone) return jsonError("Indique un numéro de portable français (06 ou 07).");
  const o = await loadOrder(id.data);
  if (!o || o.seller_id !== me.id || !o.held_at) return jsonError("Commande introuvable.", 404);
  if (!o.parcel_g) return jsonError("Cette commande n'a pas de bordereau FIGO.");
  if (!me.email) return jsonError("Ajoute une adresse e-mail à ton compte.");
  const r = await createLabel(o, { ...body, phone, email: me.email });
  if (r === "ok") return NextResponse.json({ ok: true });
  if (r === "busy") return jsonError("Le bordereau existe déjà ou la commande a changé. Recharge la page.", 409);
  return jsonError(r === "refused" ? "Le transporteur refuse ces informations. Vérifie ton adresse et réessaie." : "Le transporteur ne répond pas. FIGO vérifie et te prévient.", 502);
}
