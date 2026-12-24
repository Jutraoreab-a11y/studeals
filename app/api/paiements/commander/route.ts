import { NextResponse } from "next/server";
import { z } from "zod";
import { SLOW_DOWN, jsonError, member, readBody, tooMany } from "@/lib/api";
import { canTest, isTestCode } from "@/lib/essai";
import { startCheckout } from "@/lib/orders";
import { labelsOpen, relays, type Relay } from "@/lib/colis";
import { agreedOffer, isPayTester } from "@/lib/offers";
import { MIN_PRICE, shippingOf } from "@/lib/pricing";
import { canPay, paymentsOpen } from "@/lib/stripe";
import { supabaseAdmin as db } from "@/lib/supabase/admin";

const code = z.string().trim().max(30).optional();
const Body = z.union([
  z.object({ listingId: z.string().uuid(), delivery: z.enum(["hand", "post"]), code,
    relay: z.object({ code: z.string().min(1).max(20), cp: z.string().regex(/^\d{5}$/) }).strict().optional() }).strict(),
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
  const CLOSED = () => jsonError("Le paiement sur FIGO ouvre bientôt.", 503);
  if (!test && !canPay(me)) return CLOSED();
  const both = async (sellerId: string) => test || paymentsOpen() || isPayTester(sellerId);

  const active = async (id: string) => {
    const { data } = await db.from("users").select("is_banned, deleted_at").eq("id", id).maybeSingle();
    return !!data && !data.is_banned && !data.deleted_at;
  };
  try {
    if ("listingId" in body) {
      const { data: l } = await db.from("listings").select("id, seller_id, title, price, shipping_price, parcel_g, delivery, status, category").eq("id", body.listingId).maybeSingle();
      if (!l || l.status !== "active" || !(await active(l.seller_id))) return jsonError("Cette annonce n'est plus disponible.", 409);
      if (l.seller_id === me.id) return jsonError("C'est ta propre annonce.");
      if (l.category !== "goods" || Number(l.price) < MIN_PRICE) return jsonError("Cette annonce ne se paie pas sur FIGO.");
      if (l.delivery !== "both" && l.delivery !== body.delivery) return jsonError("Ce mode de remise n'est pas proposé.");
      if (!(await both(l.seller_id))) return CLOSED();
      const parcel = body.delivery === "post" ? (l.parcel_g as number | null) : null;
      let relay: Relay | null = null;
      if (parcel) {
        if (!labelsOpen(test)) return jsonError(test ? "L'essai du bordereau n'est pas encore branché. Essaie en main propre." : "La livraison en point relais est indisponible pour le moment.", 503);
        if (!body.relay) return jsonError("Choisis un point relais.");
        relay = (await relays(test, body.relay.cp)).find((r) => r.code === body.relay!.code) ?? null; // nom et adresse relus chez le transporteur
        if (!relay) return jsonError("Ce point relais n'est plus proposé. Choisis-en un autre.", 409);
      }
      const offer = await agreedOffer("listing_id", l.id, me.id);
      const url = await startCheckout({
        type: "listing", referenceId: l.id, buyerId: me.id, buyerEmail: me.email, sellerId: l.seller_id, title: l.title,
        price: Number(offer?.amount ?? l.price), shipping: body.delivery === "post" ? shippingOf(l) : 0, delivery: body.delivery, back: `/marketplace/${l.id}`, test,
        offerId: offer?.id, parcel, relay,
      });
      return NextResponse.json({ url });
    }
    const { data: g } = await db.from("gigs").select("id, requester_id, title, reward_amount, status").eq("id", body.gigId).eq("requester_id", me.id).maybeSingle();
    if (!g || g.status !== "open") return jsonError("Cette demande n'est plus ouverte.", 409);
    const { data: app } = await db.from("gig_applications").select("worker_id").eq("gig_id", g.id).eq("worker_id", body.workerId).maybeSingle();
    if (!app || body.workerId === me.id || !(await active(body.workerId))) return jsonError("Cette personne n'est plus volontaire.", 409);
    if (!(await both(body.workerId))) return CLOSED();
    const offer = await agreedOffer("gig_id", g.id, body.workerId);
    const url = await startCheckout({
      type: "gig", referenceId: g.id, buyerId: me.id, buyerEmail: me.email, sellerId: body.workerId, title: g.title,
      price: Number(offer?.amount ?? g.reward_amount), shipping: 0, delivery: "service", back: `/gigs/${g.id}`, test, offerId: offer?.id,
    });
    return NextResponse.json({ url });
  } catch (e) {
    console.error("[paiement]", (e as Error).message);
    return jsonError("Paiement indisponible pour le moment. Tu n'as pas été débité.", 502);
  }
}
