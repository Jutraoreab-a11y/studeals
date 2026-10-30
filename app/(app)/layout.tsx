/**
 * Pages de l'app. Chaque section choisit sa largeur :
 *  - (narrow) : formulaires, compte, messages → colonne mobile centrée ;
 *  - listes (trouvailles, missions, soirées) → s'élargissent sur PC.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <div className="px-4 md:px-8 md:pb-16">{children}</div>;
}
