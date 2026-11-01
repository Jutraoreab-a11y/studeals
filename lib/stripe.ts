import "server-only";
import Stripe from "stripe";
import { FEE_PERCENT as DEFAULT_FEE_PERCENT, MIN_FEE_CENTS as DEFAULT_MIN_FEE_CENTS, feeCents } from "@/lib/pricing";

// Clé absente (préproduction, mode démo) : le build passe et chaque appel Stripe échoue proprement
// au lieu de faire planter tout le déploiement.
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_cle_absente", {
  typescript: true,
  appInfo: { name: "Studeals" },
});

const FEE_PERCENT = Number(process.env.PLATFORM_FEE_PERCENT ?? DEFAULT_FEE_PERCENT);
const MIN_FEE = Number(process.env.PLATFORM_MIN_FEE_CENTS ?? DEFAULT_MIN_FEE_CENTS);

/** Montants en centimes (Stripe travaille en plus petite unité). */
export function toCents(euros: number) {
  return Math.round(euros * 100);
}

/** Commission Studeals : pourcentage, avec un plancher (voir lib/pricing.ts). */
export function platformFeeCents(amountCents: number) {
  return feeCents(amountCents, FEE_PERCENT, MIN_FEE);
}

/** Récupère ou crée le Customer Stripe lié au profil. */
export async function getOrCreateCustomer(userId: string, email: string | null, existing: string | null) {
  if (existing) return existing;
  // Un compte créé par SMS peut ne pas avoir d'email : Stripe l'accepte.
  const customer = await stripe.customers.create({ email: email ?? undefined, metadata: { user_id: userId } });
  return customer.id;
}
