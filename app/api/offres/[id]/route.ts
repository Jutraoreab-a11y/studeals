import { NextResponse } from "next/server";
import { z } from "zod";
import { SLOW_DOWN, jsonError, member, readBody, tooMany } from "@/lib/api";
import { euros } from "@/lib/format";
import { notify } from "@/lib/notify";
import { MAX_PRICE, MIN_PRICE, OFFER_HOURS } from "@/lib/pricing";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import type { Offer } from "@/types/database";

const price = z.number().min(MIN_PRICE).max(MAX_PRICE).transform((n) => Math.round(n * 100) / 100);
// « seen » : le montant affiché à l'écran. S'il a changé entre-temps, rien n'est accepté.
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("accept"), seen: z.number() }).strict(),
  z.object({ action: z.literal("decline"), seen: z.number() }).strict(),
  z.object({ action: z.literal("counter"), seen: z.number(), amount: price }).strict(),
]);

/** Répondre au dernier montant : accepter, refuser ou proposer autre chose. Seulement quand c'est son tour. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { me, stop } = await member();
  if (stop) return stop;
  if (tooMany(`offre:${me.id}`, 30, 3600)) return SLOW_DOWN();
  const id = z.string().uuid().safeParse((await params).id);
  const body = await readBody(req, Body);
  if (!id.success || !body) return jsonError(`Propose un montant entre ${MIN_PRICE} et ${MAX_PRICE} €.`);
  const { data } = await db.from("offers").select("*").eq("id", id.data).maybeSingle();
  const o = data as Offer | null;
  if (!o || (o.member_id !== me.id && o.owner_id !== me.id)) return jsonError("Proposition introuvable.", 404);
  if (o.last_by === me.id) return jsonError("C'est à l'autre personne de répondre.", 409);

  const listing = !!o.listing_id;
  const { data: raw } = listing
    ? await db.from("listings").select("title, price, status").eq("id", o.listing_id).maybeSingle()
    : await db.from("gigs").select("title, price:reward_amount, status").eq("id", o.gig_id).maybeSingle();
  const item = raw as { title: string; price: number; status: string } | null;
  if (!item || item.status !== (listing ? "active" : "open")) return jsonError("Cette annonce n'est plus disponible.", 409);
  if (body.action === "counter" && listing && body.amount > Number(item.price)) return jsonError("Reste au prix affiché ou en dessous.");

  const values = body.action === "counter" ? { amount: body.amount, last_by: me.id } : { status: body.action === "accept" ? "accepted" : "declined" };
  const { data: done } = await db.from("offers").update({ ...values, updated_at: new Date().toISOString() })
    .eq("id", o.id).eq("status", "pending").eq("last_by", o.last_by).eq("amount", body.seen).select("id").maybeSingle();
  if (!done) return jsonError("La proposition vient de changer. Recharge la page.", 409);

  const payer = listing ? o.member_id : o.owner_id, to = o.last_by, name = me.display_name || "L'autre personne";
  await notify(to, {
    kind: "offer", href: listing ? `/marketplace/${o.listing_id}` : `/gigs/${o.gig_id}`,
    title: body.action === "accept" ? `${name} accepte ${euros(o.amount)} pour « ${item.title} ».${to === payer ? ` Tu as ${OFFER_HOURS} h pour payer.` : ""}`
      : body.action === "decline" ? `${name} refuse ${euros(o.amount)} pour « ${item.title} ».`
      : `${name} te propose plutôt ${euros(body.amount)} pour « ${item.title} ».`,
  });
  return NextResponse.json({ ok: true });
}
