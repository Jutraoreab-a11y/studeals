import type { ReactNode } from "react";
import { EDITEUR } from "@/lib/editeur";

/*
 * Textes calés sur le fonctionnement réel de FIGO. Ils ne remplacent pas la relecture d'un avocat.
 * L'identité de l'éditeur se remplit dans lib/editeur.ts.
 */

const H = ({ id, children }: { id?: string; children: ReactNode }) => (
  <h2 id={id} className="font-display mt-9 scroll-mt-20 text-xl font-bold">{children}</h2>
);
const P = ({ children }: { children: ReactNode }) => <p className="mt-3">{children}</p>;
const E = ({ k }: { k: keyof typeof EDITEUR }) => <>{EDITEUR[k] ?? <mark className="rounded bg-sticker px-1">à compléter avant l&apos;ouverture</mark>}</>;
const UPDATED = "22 décembre 2026";

const DATA: [string, string, string, string][] = [
  ["Email, prénom, ville, photo de profil", "Compte et connexion", "Contrat", "Durée du compte"],
  ["Mot de passe", "Connexion ; seule une empreinte illisible est gardée", "Contrat", "Durée du compte"],
  ["Annonces, photos, demandes, alertes", "Fonctionnement du service", "Contrat", "Jusqu'à leur suppression ou celle du compte"],
  ["Messages", "Échanges entre membres, modération", "Contrat", "Conservés pour l'autre personne, sans ton nom après suppression du compte"],
  ["« J'y vais ce soir »", "Total affiché par bar, jamais ton nom", "Action volontaire", "Deux jours environ"],
  ["Signalements", "Modération", "Obligation légale", "Le temps du traitement et des recours"],
  ["Adresse IP", "Sécurité, limite du nombre de tentatives", "Intérêt légitime", "Quelques minutes à quelques jours"],
];

export const LEGAL_DOCS: Record<string, { title: string; updated: string; body: ReactNode }> = {
  mentions: {
    title: "Mentions légales",
    updated: UPDATED,
    body: (
      <>
        <H>Éditeur</H>
        <P>FIGO est édité par : <E k="nom" />.</P>
        <P>Immatriculation : <E k="siren" />.</P>
        <P>Siège : <E k="adresse" />.</P>
        <P>Directeur de la publication : <E k="directeur" />.</P>
        <P>Contact, y compris pour les autorités et les utilisateurs au titre du règlement européen sur les services numériques : <E k="email" />.</P>
        <H>Hébergement</H>
        <P>Site et base de données : Hetzner Online GmbH, Industriestraße 25, 91710 Gunzenhausen, Allemagne. Serveurs situés dans l&apos;Union européenne.</P>
        <H>Paiements</H>
        <P>FIGO n&apos;encaisse aucun paiement et ne prend aucune commission. Les membres se règlent entre eux.</P>
      </>
    ),
  },

  cgu: {
    title: "Conditions d'utilisation",
    updated: UPDATED,
    body: (
      <>
        <H>1. Ce qu&apos;est FIGO</H>
        <P>FIGO publie des petites annonces entre particuliers : objets, colocations, petits services et sorties. FIGO n&apos;est ni vendeur, ni acheteur, ni bailleur, ni transporteur. Les accords se font directement entre membres.</P>
        <H>2. Qui peut s&apos;inscrire</H>
        <P>Il faut avoir 18 ans ou plus, une adresse email valide, agir à titre personnel et n&apos;avoir qu&apos;un seul compte. Les comptes professionnels ne sont pas acceptés. Chaque membre peut avoir 20 annonces en ligne.</P>
        <P>FIGO vérifie l&apos;adresse email, mais pas l&apos;identité ni l&apos;âge des membres.</P>
        <H id="particuliers">3. Ventes entre particuliers</H>
        <P>Le droit de rétractation et la garantie légale de conformité ne s&apos;appliquent pas entre particuliers. La garantie des vices cachés du Code civil reste applicable.</P>
        <H id="paiement">4. Paiement et remise</H>
        <P>Aucun paiement ne passe par FIGO. La remise se fait en main propre ou par La Poste, au choix des membres. La règle entre membres est que l&apos;acheteur paie après avoir reçu et vérifié l&apos;objet. Il est interdit d&apos;exiger un paiement d&apos;avance.</P>
        <P>FIGO ne garde pas l&apos;argent et ne peut donc pas rembourser. Convenez des frais d&apos;envoi avant l&apos;expédition et gardez la preuve de dépôt.</P>
        <H id="classement">5. Classement des annonces</H>
        <P>Les annonces sont affichées de la plus récente à la plus ancienne. Les demandes de coup de main urgentes apparaissent en premier. Personne ne peut payer pour être mieux placé.</P>
        <H>6. Colocation</H>
        <P>FIGO met seulement en relation. Le bail et les loyers se règlent avec le propriétaire. Sont interdits : la sous-location sans accord écrit du bailleur, les frais de reprise et toute demande d&apos;argent avant la visite.</P>
        <H>7. Coups de main</H>
        <P>Ce sont des services ponctuels entre particuliers, sans lien de subordination. Chacun déclare ses revenus et respecte ses obligations. Les activités réglementées (transport de personnes, garde d&apos;enfants, soins) sont interdites.</P>
        <H>8. Ce qui est interdit</H>
        <P>Objets illégaux, volés, contrefaits ou dangereux, armes, médicaments, alcool, tabac, vente d&apos;animaux, contenus haineux, sexuels ou trompeurs, harcèlement, arnaques et collecte des données d&apos;autres membres.</P>
        <H id="moderation">9. Signalement et modération</H>
        <P>Le bouton « Signaler » est présent sur chaque annonce, demande et profil. Une annonce ou une demande signalée par trois membres est masquée en attendant son examen. Quand un contenu est retiré ou un compte suspendu, la personne reçoit le motif dans son espace et peut le contester en écrivant à : <E k="email" />.</P>
        <H>10. Sorties</H>
        <P>Seul le nombre de personnes annoncées est affiché. Les réductions sont accordées par les bars, sous leur responsabilité. L&apos;abus d&apos;alcool est dangereux pour la santé.</P>
        <H>11. Responsabilité</H>
        <P>FIGO agit pour la sécurité du service mais ne garantit ni les objets, ni les annonces, ni le comportement des membres. Rencontrez-vous dans un lieu public.</P>
        <H>12. Fin du compte et droit applicable</H>
        <P>Tu peux supprimer ton compte à tout moment dans tes paramètres. Ces conditions suivent le droit français.</P>
      </>
    ),
  },

  "achat-serein": {
    title: "Acheter sans risque",
    updated: UPDATED,
    body: (
      <>
        <H>La règle d&apos;or</H>
        <P>Tu reçois, tu vérifies, puis tu fais le virement. Jamais l&apos;inverse.</P>
        <H>En main propre</H>
        <P>Donnez-vous rendez-vous dans un lieu public, en journée. Teste l&apos;objet avant de payer.</P>
        <H>Par La Poste</H>
        <P>Mettez-vous d&apos;accord sur les frais d&apos;envoi avant. Demande un envoi suivi et le numéro de suivi. À la réception, ouvre le colis, compare avec l&apos;annonce, puis règle le vendeur.</P>
        <H>Si tu vends</H>
        <P>Pour un objet de valeur, choisis la main propre : tu es payé au moment de la remise. Par La Poste, tu acceptes d&apos;envoyer avant d&apos;être payé. Garde des photos de l&apos;objet et la preuve de dépôt.</P>
        <H>Les signes d&apos;une arnaque</H>
        <P>On te demande de payer d&apos;avance, de cliquer sur un lien pour « recevoir ton argent », de donner un code reçu par SMS ou une photo de ta carte. Arrête tout et signale la personne.</P>
        <H>En cas de problème</H>
        <P>FIGO ne détient pas l&apos;argent et ne peut pas rembourser. Signale le membre, contacte ta banque sans attendre et dépose plainte si besoin (service en ligne THESEE pour les escroqueries sur internet).</P>
      </>
    ),
  },

  confidentialite: {
    title: "Politique de confidentialité",
    updated: UPDATED,
    body: (
      <>
        <H>Responsable</H>
        <P><E k="nom" />, <E k="adresse" />. Contact : <E k="email" />.</P>
        <H>Ce qui est collecté et pourquoi</H>
        <ul className="mt-3 divide-y divide-line rounded-2xl bg-white px-4">
          {DATA.map(([what, why, basis, time]) => (
            <li key={what} className="py-3"><b>{what}</b><span className="block text-ink-soft">{why}. Base : {basis.toLowerCase()}. Durée : {time.charAt(0).toLowerCase() + time.slice(1)}.</span></li>
          ))}
        </ul>
        <P>Des copies de sauvegarde peuvent garder ces données un peu plus longtemps, avant d&apos;être remplacées.</P>
        <P>Les photos sont réduites sur ton téléphone avant l&apos;envoi, ce qui retire la position GPS qu&apos;elles peuvent contenir.</P>
        <H>Qui les reçoit</H>
        <P>L&apos;hébergeur Hetzner (Union européenne), le service qui envoie les emails de connexion, et Google si tu choisis de te connecter avec ton compte Google. Rien n&apos;est vendu, et il n&apos;y a aucune publicité.</P>
        <H>Ce que voient les autres membres</H>
        <P>Ton prénom, ta photo, tes annonces et tes demandes. Jamais ton email.</P>
        <H>Tes droits</H>
        <P>Accès, rectification, effacement, limitation, opposition et portabilité. Dans tes paramètres, tu peux télécharger tes données et supprimer ton compte. Pour le reste, écris à : <E k="email" />. Tu peux aussi saisir la CNIL (cnil.fr).</P>
        <H>Cookies</H>
        <P>Un seul usage : garder ta session ouverte, 30 jours au plus sans visite. Aucun cookie publicitaire ni de mesure d&apos;audience, donc aucun bandeau.</P>
      </>
    ),
  },
};
