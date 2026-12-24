import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, member, readBody } from "@/lib/api";
import { loadOrder, markSent, openDispute, refund, release } from "@/lib/orders";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("sent"), tracking: z.string().trim().max(60).regex(/^[\w\s./:-]*$/).optional() }).strict(),
  z.object({ action: z.literal("cancel") }).strict(),
  z.object({ action: z.literal("confirm") }).strict(),
  z.object({ action: z.literal("problem"), reason: z.enum(["no_show", "not_as_described", "damaged", "mission_not_done", "other"]), details: z.string().trim().min(10).max(2000) }).strict(),
]);

/** Le vendeur envoie ou annule. L'acheteur confirme ou signale un problème. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { me, stop } = await member();
  if (stop) return stop;
  const id = z.string().uuid().safeParse((await params).id);
  const body = await readBody(req, Body);
  if (!id.success || !body) return jsonError(body ? "Demande invalide." : "Explique le problème en quelques mots (10 caractères minimum).");
  const o = await loadOrder(id.data);
  const isSeller = o?.seller_id === me.id;
  if (!o || (!isSeller && o.buyer_id !== me.id)) return jsonError("Commande introuvable.", 404);
  if (isSeller !== (body.action === "sent" || body.action === "cancel")) return jsonError("Action réservée à l'autre personne.", 403);

  let done = false;
  try {
    if (body.action === "sent") {
      if (o.parcel_g && !o.label_id) return jsonError("Crée d'abord ton bordereau.");
      if (o.delivery === "post" && !o.parcel_g && !body.tracking) return jsonError("Indique le numéro de suivi du colis.");
      done = await markSent(o.id, body.tracking || null);
    } else if (body.action === "cancel") done = await refund(o.id, ["held", "disputed"], "Le vendeur a annulé.");
    else if (body.action === "confirm") done = await release(o.id, ["held", "disputed"], "Confirmé par l'acheteur.");
    else done = await openDispute(o, me.id, body.reason, body.details);
  } catch (e) {
    console.error("[commande]", o.id, (e as Error).message);
    return jsonError("Action impossible pour le moment. Réessaie.", 500);
  }
  return done ? NextResponse.json({ ok: true }) : jsonError("Cette commande a déjà changé d'état. Recharge la page.", 409);
}
