/** Protection acheteur : ajoutée au prix, payée par l'acheteur, gardée par FIGO. */
export const FEE_PERCENT = 5;
export const FEE_FIXED_CENTS = 70;
/** Commission vendeur : retirée du prix au moment du versement, gardée par FIGO. Jamais prise sur le port. */
export const SELLER_PERCENT = 10;
/** Prix minimum d'un objet ou d'un coup de main payé sur FIGO (aussi en base, migration 0009). */
export const MIN_PRICE = 5;
export const MAX_PRICE = 2000;
export const MAX_SHIPPING = 60;

/** Petits colis avec bordereau FIGO. Coût Boxtal relevé le 24 décembre 2026 (Mondial Relay, TTC) : 3,77 € et 4,21 €. */
export const PARCELS = [
  { g: 500, label: "Jusqu'à 500 g", price: 4.15, box: [25, 18, 8] },
  { g: 1000, label: "De 500 g à 1 kg", price: 4.5, box: [30, 22, 12] },
] as const;
export const parcelOf = (g: number | null | undefined) => PARCELS.find((p) => p.g === g) ?? null;
/** Port payé par l'acheteur : la grille FIGO si un bordereau est prévu, sinon le montant du vendeur. */
export const shippingOf = (l: { parcel_g: number | null; shipping_price: number | string }) => parcelOf(l.parcel_g)?.price ?? Number(l.shipping_price);

/** Délais, en jours. */
export const SHIP_DAYS = 7; // sans envoi ni remise : remboursement automatique
export const CHECK_DAYS = { hand: 2, service: 2, post: 10 } as const; // sans problème signalé : le vendeur est payé
export const PARCEL_CHECK_DAYS = 2; // colis avec bordereau : après le retrait au point relais
export const PARCEL_LOST_DAYS = 25; // jamais retiré ni livré : FIGO examine
export const OFFER_HOURS = 48; // durée d'un prix accepté

export const cents = (euros: number | string) => Math.round(Number(euros) * 100);
export const feeCents = (priceCents: number) => Math.round((priceCents * FEE_PERCENT) / 100) + FEE_FIXED_CENTS;
export const sellerFee = (price: number | string) => Math.round((cents(price) * SELLER_PERCENT) / 100) / 100;
export const sellerNet = (price: number | string) => (cents(price) - cents(sellerFee(price))) / 100;
/** Prix, port et protection, en euros. */
export function totals(price: number | string, shipping: number | string = 0) {
  const p = cents(price), s = cents(shipping), f = feeCents(p);
  return { price: p / 100, shipping: s / 100, fee: f / 100, total: (p + s + f) / 100 };
}
export const FEE_TEXT = `${FEE_PERCENT} % du prix + 0,70 €`;
