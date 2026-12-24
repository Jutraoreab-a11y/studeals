import "server-only";
import { paymentsOpen, stripe } from "@/lib/stripe";

/** Code d'essai : la commande passe par la vraie page Stripe à 0 €, et aucun versement n'est possible. */
const CODE = "TEST100";
const COUPON = "FIGO_TEST100";

/** Ouvert à tous tant que les paiements sont fermés, puis réservé à l'administrateur. */
export const canTest = (me: { is_admin: boolean }) => !paymentsOpen() || me.is_admin;
export const isTestCode = (code: string) => code.trim().toUpperCase() === CODE;

export async function testCoupon() {
  try {
    const c = await stripe.coupons.retrieve(COUPON);
    if (c.valid && c.percent_off === 100) return COUPON;
  } catch (e) {
    if ((e as { code?: string }).code !== "resource_missing") throw e;
    await stripe.coupons.create({ id: COUPON, percent_off: 100, duration: "once", name: CODE });
    return COUPON;
  }
  throw new Error("réduction d'essai inutilisable");
}
