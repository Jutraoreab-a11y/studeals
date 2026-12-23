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
  nom: null, // entreprise individuelle : « Prénom NOM, entrepreneur individuel (EI) »
  adresse: null, // siège déclaré, ou adresse de domiciliation
  directeur: null, // directeur de la publication : prénom et nom
  email: null, // adresse de contact et d'assistance
  telephone: null,
  tva: null, // « TVA non applicable, article 293 B du CGI » ou numéro de TVA
  mediateur: null, // médiateur de la consommation : nom, adresse et site
};
export const editeurComplet = Object.values(EDITEUR).every(Boolean);
