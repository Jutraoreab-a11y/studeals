export const LEGAL_VERSION = "2026-12-24";

export const REPORT_REASONS = [
  { key: "scam", label: "Arnaque ou fraude" },
  { key: "professional", label: "Vendeur professionnel ou revendeur" },
  { key: "sublet", label: "Sous-location ou reprise de bail payante" },
  { key: "illegal", label: "Objet ou service illégal" },
  { key: "harassment", label: "Harcèlement ou propos haineux" },
  { key: "inappropriate", label: "Contenu inapproprié" },
  { key: "other", label: "Autre" },
] as const;
