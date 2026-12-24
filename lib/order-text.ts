import { CHECK_DAYS, PARCEL_CHECK_DAYS, SHIP_DAYS } from "@/lib/pricing";
import type { Order } from "@/types/database";

const day = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });
export const dateOf = (iso: string, plus = 0) => day.format(new Date(Date.parse(iso) + plus * 86_400_000));

export function stateLabel(o: Order) {
  switch (o.status) {
    case "held": return !o.shipped_at ? (o.delivery === "post" ? "Payé, à envoyer" : o.delivery === "hand" ? "Payé, à remettre" : "Payé, à faire") : o.delivery === "post" ? "Envoyé" : o.delivery === "hand" ? "Remis, à confirmer" : "Terminé, à confirmer";
    case "disputed": return "Problème en cours d'examen";
    case "released": return "Terminé";
    case "refunded": return "Remboursé";
    case "pending": return "Paiement en cours";
    default: return "Paiement non abouti";
  }
}

/** Ce qui se passe maintenant, en une phrase, pour la personne qui regarde. */
export function nextStep(o: Order, seller: boolean) {
  if (o.status === "held" && !o.shipped_at) {
    const limit = dateOf(o.held_at!, SHIP_DAYS);
    if (seller) return o.parcel_g ? `Crée ton bordereau, colle-le sur le colis et dépose-le dans un point Mondial Relay avant le ${limit}. Après, l'acheteur est remboursé.`
      : o.delivery === "post" ? `Envoie le colis avec un suivi avant le ${limit}. Après, l'acheteur est remboursé.`
      : o.delivery === "hand" ? `Donnez-vous rendez-vous avant le ${limit}. Avant de laisser l'objet, demande à l'acheteur de confirmer ici : tu es payé aussitôt.`
      : `Rends le service avant le ${limit}, puis demande la confirmation.`;
    return o.delivery === "post" ? `Le vendeur a jusqu'au ${limit} pour envoyer. Sinon, tu es remboursé.`
      : o.delivery === "hand" ? "Vérifie l'objet au moment du rendez-vous, puis confirme ici." : "Confirme une fois le service rendu.";
  }
  if (o.status === "held" && o.parcel_g) {
    if (!o.delivered_at) return seller ? "Le colis est en route. Tu es payé après son retrait par l'acheteur." : "Ton colis est en route. Va le chercher au point relais, vérifie-le, puis confirme ici.";
    const limit = dateOf(o.delivered_at, PARCEL_CHECK_DAYS);
    return seller ? `Colis retiré. L'acheteur a jusqu'au ${limit} pour signaler un problème. Sans réponse, tu es payé.` : `Confirme, ou signale un problème avant le ${limit}. Après, la personne est payée.`;
  }
  if (o.status === "held") {
    const limit = dateOf(o.shipped_at!, CHECK_DAYS[o.delivery]);
    return seller ? `L'acheteur a jusqu'au ${limit} pour signaler un problème. Sans réponse, tu es payé.` : `Confirme, ou signale un problème avant le ${limit}. Après, la personne est payée.`;
  }
  if (o.status === "disputed") return seller ? "L'argent reste bloqué. Écris à l'acheteur pour trouver une solution, ou rembourse-le. Sinon FIGO tranche." : "L'argent reste bloqué. Écris au vendeur pour trouver une solution. Sinon FIGO tranche.";
  if (o.status === "refunded") return `${o.close_reason ?? ""} ${seller || o.is_test ? "" : "L'argent revient sur ta carte sous 5 à 10 jours."}`.trim();
  if (o.status === "released") return o.close_reason ?? "";
  if (o.status === "pending") return "Si tu viens de payer, recharge la page dans un instant.";
  return "Tu n'as pas été débité.";
}
