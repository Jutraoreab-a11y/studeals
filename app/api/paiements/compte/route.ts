import { NextResponse } from "next/server";
import { SLOW_DOWN, jsonError, member, tooMany } from "@/lib/api";
import { appUrl, paymentsOpen, stripe } from "@/lib/stripe";
import { supabaseAdmin as db } from "@/lib/supabase/admin";

/** Compte bancaire du vendeur : l'identité et l'IBAN sont saisis chez Stripe, FIGO ne les voit pas. */
export async function POST() {
  const { me, stop } = await member();
  if (stop) return stop;
  if (!paymentsOpen()) return jsonError("Les versements ouvrent bientôt.", 503);
  if (tooMany(`compte:${me.id}`, 10, 3600)) return SLOW_DOWN();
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
    const link = await stripe.accountLinks.create({
      account, type: "account_onboarding", refresh_url: `${appUrl()}/commandes?compte=reprendre`, return_url: `${appUrl()}/commandes?compte=retour`,
    });
    return NextResponse.json({ url: link.url });
  } catch (e) {
    console.error("[compte vendeur]", (e as Error).message);
    return jsonError("Service bancaire indisponible pour le moment. Réessaie plus tard.", 502);
  }
}
