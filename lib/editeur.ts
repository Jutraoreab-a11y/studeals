/**
 * Identité légale de l'éditeur, affichée dans les mentions légales, les conditions et la confidentialité.
 * Tant qu'une ligne obligatoire vaut null, les paiements restent fermés (voir lib/stripe.ts).
 */
type Cle = "nom" | "marque" | "siren" | "siret" | "activite" | "adresse" | "directeur" | "email" | "telephone" | "tva" | "mediateur";
export const EDITEUR: Record<Cle, string | null> = {
  marque: "Maison Entrepreneuriale",
  siren: "106 031 305",
  siret: "106 031 305 00019",
  activite: "7022Z (NAF 2025 : 70.20Y), conseil pour les affaires et autre conseil de gestion",
  nom: "Abdoulaye Traoré EI",
  adresse: "11 rue Diderot, 92310 Sèvres",
  directeur: "Abdoulaye Traoré", // directeur de la publication : toujours une personne, prénom et nom
  email: "contact@maisonentrepreneuriale.fr", // adresse de contact et d'assistance
  telephone: "06 52 72 04 35",
  tva: "FR81106031305",
  // Franchise en base de TVA (choix du propriétaire, 24/12/2026) : voir TVA_MENTION
  // À remplir seulement après l'inscription : afficher un médiateur sans contrat avec lui serait faux.
  // CM2C choisi : "CM2C, 49 rue de Ponthieu, 75008 Paris, www.cm2c.net"
  mediateur: null,
};
export const TVA_MENTION = "TVA non applicable, article 293 B du CGI";
export const editeurComplet = Object.values(EDITEUR).every(Boolean);
