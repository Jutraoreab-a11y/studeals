import { NextResponse } from "next/server";
import { SLOW_DOWN, jsonError, member, tooMany } from "@/lib/api";
import { appUrl, canPay, stripe } from "@/lib/stripe";
import { supabaseAdmin as db } from "@/lib/supabase/admin";

/** Compte bancaire du vendeur : ouvre le formulaire de Stripe intégré à FIGO, qui ne voit ni l'identité ni l'IBAN. */
export async function POST() {
  const { me, stop } = await member();
  if (stop) return stop;
  if (!canPay(me)) return jsonError("Les versements ouvrent bientôt.", 503);
  if (tooMany(`compte:${me.id}`, 30, 3600)) return SLOW_DOWN();
  try {
    let account = me.stripe_account_id;
    if (!account) {
      const a = await stripe.accounts.create({
        type: "express", country: "FR", business_type: "individual", email: me.email ?? undefined,
        capabilities: { transfers: { requested: true } },
        business_profile: { product_description: "Vente d'objets d'occasion et coups de main entre particuliers sur FIGO" },
        metadata: { user_id: me.id },
      }, { idempotencyKey: `compte-${me.id}` });
      account = a.id;
      const { error } = await db.from("users").update({ stripe_account_id: account }).eq("id", me.id);
      if (error) throw new Error(error.message);
    }
    const session = await stripe.accountSessions.create({
      account, components: { account_onboarding: { enabled: true }, account_management: { enabled: true } },
    }).catch((e) => { if (e?.type === "StripePermissionError") return null; throw e; });
    if (session) return NextResponse.json({ secret: session.client_secret });
    // Provisoire : tant que la clé Stripe n'a pas le droit « Account Sessions », on garde la page de Stripe.
    const back = `${appUrl()}/commandes`;
    const link = await stripe.accountLinks.create({ account, type: "account_onboarding", refresh_url: back, return_url: back });
    return NextResponse.json({ url: link.url });
  } catch (e) {
    console.error("[compte vendeur]", (e as Error).message);
    return jsonError("Service bancaire indisponible pour le moment. Réessaie plus tard.", 502);
  }
}
