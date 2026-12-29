import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { bankDispute, settle } from "@/lib/orders";
import { stripe } from "@/lib/stripe";
import { settleSession, syncSubscription } from "@/lib/teach/abonnement";

/** Messages de Stripe. La signature est vérifiée, puis l'état réel est relu chez Stripe. */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) return new NextResponse("Signature absente", { status: 400 });
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), signature, secret);
  } catch {
    return new NextResponse("Signature invalide", { status: 400 });
  }
  try {
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.expired") {
      const id = event.data.object.metadata?.transaction_id;
      const teach = event.data.object.metadata?.teach_user;
      if (id) await settle(id);
      else if (teach) await settleSession(teach);
    } else if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      if (event.data.object.metadata.teach_user) await syncSubscription(event.data.object.id);
    } else if (event.type === "charge.dispute.created") {
      const pi = event.data.object.payment_intent;
      if (pi) await bankDispute(typeof pi === "string" ? pi : pi.id);
    }
  } catch (e) {
    console.error("[webhook]", event.type, (e as Error).message);
    return new NextResponse("Erreur", { status: 500 }); // Stripe renverra le message
  }
  return NextResponse.json({ ok: true });
}
