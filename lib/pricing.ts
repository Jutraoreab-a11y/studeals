/** Protection acheteur : la commission de FIGO, ajoutée au prix et payée par l'acheteur. Le vendeur reçoit tout son prix. */
export const FEE_PERCENT = 5;
export const FEE_FIXED_CENTS = 70;
/** Prix minimum d'un objet ou d'un coup de main payé sur FIGO (aussi en base, migration 0009). */
export const MIN_PRICE = 5;
export const MAX_PRICE = 2000;
export const MAX_SHIPPING = 60;

/** Délais, en jours. */
export const SHIP_DAYS = 7; // sans envoi ni remise : remboursement automatique
export const CHECK_DAYS = { hand: 2, service: 2, post: 10 } as const; // sans problème signalé : le vendeur est payé

export const cents = (euros: number | string) => Math.round(Number(euros) * 100);
export const feeCents = (priceCents: number) => Math.round((priceCents * FEE_PERCENT) / 100) + FEE_FIXED_CENTS;
/** Prix, port et protection, en euros. */
export function totals(price: number | string, shipping: number | string = 0) {
  const p = cents(price), s = cents(shipping), f = feeCents(p);
  return { price: p / 100, shipping: s / 100, fee: f / 100, total: (p + s + f) / 100 };
}
export const FEE_TEXT = `${FEE_PERCENT} % du prix + 0,70 €`;
