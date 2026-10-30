import { NextResponse } from "next/server";
import { getSessionUser, isDemoSession } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe";
import { jsonError, demoBlocked } from "@/lib/api";

/** Portail client Stripe : résiliation en ligne simple (obligation légale en France). */
export async function POST() {
  const session = await getSessionUser({ allowDemo: false });
  if (!session && (await isDemoSession())) return demoBlocked();
  if (!session?.profile.stripe_customer_id) return jsonError("Aucun abonnement.", 404);

  const portal = await stripe.billingPortal.sessions.create({
    customer: session.profile.stripe_customer_id,
    return_url: `${process.env.NEXT_PUBLIC_APP_URL}/account`,
  });
  return NextResponse.json({ url: portal.url });
}
