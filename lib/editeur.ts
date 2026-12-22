/**
 * Identité légale de l'éditeur, affichée dans les mentions légales, les conditions et la confidentialité.
 * À REMPLIR avant d'ouvrir FIGO au public (obligation légale) : remplacer chaque null par le texte exact.
 */
export const EDITEUR: Record<"nom" | "siren" | "adresse" | "directeur" | "email", string | null> = {
  nom: null, // raison sociale et forme : « Exemple SASU au capital de 100 € »
  siren: null, // « RCS Lille 123 456 789 »
  adresse: null,
  directeur: null, // directeur de la publication : prénom et nom
  email: null, // adresse de contact et d'assistance
};
