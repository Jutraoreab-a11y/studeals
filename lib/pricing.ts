/**
 * Règles de prix et de commission, partagées entre le navigateur (aperçus) et le serveur (paiements).
 *
 * Pourquoi un plancher : Stripe prend ~1,5 % + 0,25 € par paiement. Sans minimum,
 * une vente à 4 € (commission 8 % = 0,32 €) ne couvre même pas les frais.
 */
export const FEE_PERCENT = 8;
/** Commission minimale par transaction, en centimes. */
export const MIN_FEE_CENTS = 50;
/** Prix minimum d'une vente ou d'une mission payée (0 € = don, sans paiement). */
export const MIN_PAID_PRICE = 2;

export function feeCents(amountCents: number, percent = FEE_PERCENT, minCents = MIN_FEE_CENTS) {
  const fee = Math.max(Math.round((amountCents * percent) / 100), minCents);
  return Math.min(fee, amountCents); // jamais plus que le montant
}

/** Ce que touche le vendeur, en euros, pour un prix donné. */
export function sellerNet(priceEuros: number) {
  const cents = Math.round(priceEuros * 100);
  return (cents - feeCents(cents)) / 100;
}

/** Message d'erreur si le prix est invalide, sinon null. */
export function priceError(price: number, { allowFree }: { allowFree: boolean }) {
  if (Number.isNaN(price) || price < 0) return "Indique un prix valide.";
  if (price === 0) return allowFree ? null : `Minimum ${MIN_PAID_PRICE} €.`;
  if (price < MIN_PAID_PRICE) return `Une vente payante commence à ${MIN_PAID_PRICE} €. Mets 0 pour donner.`;
  if (price > 10000) return "Prix trop élevé.";
  return null;
}
