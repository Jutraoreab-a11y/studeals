import { NextResponse } from "next/server";
import { z } from "zod";
import { SLOW_DOWN, jsonError, member, readBody, tooMany } from "@/lib/api";
import { canTest, isTestCode } from "@/lib/essai";
import { startCheckout } from "@/lib/orders";
import { MIN_PRICE } from "@/lib/pricing";
import { paymentsOpen } from "@/lib/stripe";
import { supabaseAdmin as db } from "@/lib/supabase/admin";

const code = z.string().trim().max(30).optional();
const Body = z.union([
  z.object({ listingId: z.string().uuid(), delivery: z.enum(["hand", "post"]), code }).strict(),
  z.object({ gigId: z.string().uuid(), workerId: z.string().uuid(), code }).strict(),
]);

/** Ouvre la page de paiement d'un objet ou d'un coup de main. Le prix vient toujours de la base, jamais du navigateur. */
export async function POST(req: Request) {
  const { me, stop } = await member();
  if (stop) return stop;
  if (tooMany(`pay:${me.id}`, 15, 3600)) return SLOW_DOWN();
  const body = await readBody(req, Body);
  if (!body) return jsonError("Demande invalide.");
  const test = !!body.code && isTestCode(body.code) && canTest(me);
  if (body.code && !test) return jsonError("Ce code n'est pas valable.");
  if (!test && !paymentsOpen()) return jsonError("Le paiement sur FIGO ouvre bientôt.", 503);

  const active = async (id: string) => {
    const { data } = await db.from("users").select("is_banned, deleted_at").eq("id", id).maybeSingle();
    return !!data && !data.is_banned && !data.deleted_at;
  };
  try {
    if ("listingId" in body) {
      const { data: l } = await db.from("listings").select("id, seller_id, title, price, shipping_price, delivery, status, category").eq("id", body.listingId).maybeSingle();
      if (!l || l.status !== "active" || !(await active(l.seller_id))) return jsonError("Cette annonce n'est plus disponible.", 409);
      if (l.seller_id === me.id) return jsonError("C'est ta propre annonce.");
      if (l.category !== "goods" || Number(l.price) < MIN_PRICE) return jsonError("Cette annonce ne se paie pas sur FIGO.");
      if (l.delivery !== "both" && l.delivery !== body.delivery) return jsonError("Ce mode de remise n'est pas proposé.");
      const url = await startCheckout({
        type: "listing", referenceId: l.id, buyerId: me.id, buyerEmail: me.email, sellerId: l.seller_id, title: l.title,
        price: Number(l.price), shipping: body.delivery === "post" ? Number(l.shipping_price) : 0, delivery: body.delivery, back: `/marketplace/${l.id}`, test,
      });
      return NextResponse.json({ url });
    }
    const { data: g } = await db.from("gigs").select("id, requester_id, title, reward_amount, status").eq("id", body.gigId).eq("requester_id", me.id).maybeSingle();
    if (!g || g.status !== "open") return jsonError("Cette demande n'est plus ouverte.", 409);
    const { data: app } = await db.from("gig_applications").select("worker_id").eq("gig_id", g.id).eq("worker_id", body.workerId).maybeSingle();
    if (!app || body.workerId === me.id || !(await active(body.workerId))) return jsonError("Cette personne n'est plus volontaire.", 409);
    const url = await startCheckout({
      type: "gig", referenceId: g.id, buyerId: me.id, buyerEmail: me.email, sellerId: body.workerId, title: g.title,
      price: Number(g.reward_amount), shipping: 0, delivery: "service", back: `/gigs/${g.id}`, test,
    });
    return NextResponse.json({ url });
  } catch (e) {
    console.error("[paiement]", (e as Error).message);
    return jsonError("Paiement indisponible pour le moment. Tu n'as pas été débité.", 502);
  }
}
