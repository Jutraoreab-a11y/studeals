import type { ReactNode } from "react";
import { EDITEUR, TVA_MENTION } from "@/lib/editeur";
import { CHECK_DAYS, FEE_TEXT, MAX_PRICE, MIN_PRICE, OFFER_HOURS, PARCEL_CHECK_DAYS, PARCEL_LOST_DAYS, PARCELS, SELLER_PERCENT, SHIP_DAYS, sellerNet, totals } from "@/lib/pricing";
import { euros } from "@/lib/format";
import { NOTICE, TEACH_PRICE, TEACH_QUOTA } from "@/lib/teach/commun";

/*
 * Textes calés sur le fonctionnement réel de FIGO. Ils ne remplacent pas la relecture d'un avocat.
 * L'identité de l'éditeur se remplit dans lib/editeur.ts.
 */

const H = ({ id, children }: { id?: string; children: ReactNode }) => (
  <h2 id={id} className="font-display mt-9 scroll-mt-20 text-xl font-bold">{children}</h2>
);
const P = ({ children }: { children: ReactNode }) => <p className="mt-3">{children}</p>;
const E = ({ k }: { k: keyof typeof EDITEUR }) => <>{EDITEUR[k] ?? <mark className="rounded bg-sticker px-1">à compléter avant l&apos;ouverture</mark>}</>;
const UPDATED = "31 décembre 2026";
const EX = totals(20);

const DATA: [string, string, string, string][] = [
  ["Email, prénom, ville, photo de profil", "Compte et connexion", "Contrat", "Durée du compte"],
  ["Mot de passe", "Connexion ; seule une empreinte illisible est gardée", "Contrat", "Durée du compte"],
  ["Annonces, photos, demandes, alertes", "Fonctionnement du service", "Contrat", "Jusqu'à leur suppression ou celle du compte"],
  ["Messages", "Échanges entre membres, modération", "Contrat", "Conservés pour l'autre personne, sans ton nom après suppression du compte"],
  ["« J'y vais » et « J'y suis »", "Total affiché par endroit et point jaune sur la carte, jamais ton nom", "Consentement", "Jusqu'à 6 h du matin pour « J'y vais », trois heures pour « J'y suis »"],
  ["Position, si tu l'actives", "Point jaune sans nom sur la carte ; arrondie à environ 200 m sur ton appareil avant l'envoi", "Consentement", "Une heure, ou dès que tu retires ton point"],
  ["Commandes : objet, prix, dates, numéro de suivi", "Paiement, versement, remboursement et litiges", "Contrat", "Dix ans, durée légale des pièces comptables"],
  ["Nom et adresse de livraison, téléphone pour un point relais", "Envoi du colis ; visibles par le vendeur s'il expédie lui-même, sinon transmis au transporteur seulement", "Contrat", "Six mois après la fin de la commande"],
  ["Adresse et téléphone du vendeur, pour un bordereau", "Transmis au transporteur ; FIGO ne les garde pas", "Contrat", "Selon le transporteur"],
  ["Teach : annales, pages de copie, notes et rapports", "Correction des copies et suivi des progrès", "Contrat", "Jusqu'à leur suppression ou celle du compte"],
  ["Teach : état de l'abonnement", "Accès au module et facturation ; la carte est gardée par Stripe", "Contrat, obligation comptable", "Durée du compte ; dix ans pour les pièces comptables"],
  ["Prix proposés", "Discussion du prix entre deux membres", "Contrat", "Jusqu'à la suppression de l'annonce ou du compte"],
  ["Identité et compte bancaire du vendeur", "Versement ; saisis et gardés par Stripe, FIGO n'y a pas accès", "Obligation légale", "Selon la politique de Stripe"],
  ["Informations fiscales des vendeurs réguliers", "Déclaration aux impôts (directive DAC7)", "Obligation légale", "Dix ans"],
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
        <P>FIGO est un service de <E k="marque" />, entreprise individuelle.</P>
        <P>Responsable : <E k="nom" />.</P>
        <P>SIREN : <E k="siren" />. SIRET du siège : <E k="siret" />.</P>
        <P>Code APE : <E k="activite" />.</P>
        <P>Siège : <E k="adresse" />.</P>
        <P>Numéro de TVA intracommunautaire : <E k="tva" />. {TVA_MENTION}.</P>
        <P>Directeur de la publication : <E k="directeur" />.</P>
        <P>Email : <E k="email" />. Téléphone : <E k="telephone" />. L&apos;email sert aussi de point de contact pour les autorités et les utilisateurs au titre du règlement européen sur les services numériques.</P>
        <H>Hébergement</H>
        <P>Site et base de données : Hetzner Online GmbH, Industriestraße 25, 91710 Gunzenhausen, Allemagne. Serveurs situés dans l&apos;Union européenne.</P>
        <H>Paiements</H>
        <P>Les paiements, la garde de l&apos;argent et les versements sont assurés par Stripe Payments Europe, Limited (Irlande) et les sociétés agréées de son groupe. FIGO ne voit jamais les numéros de carte.</P>
        <H>Médiation de la consommation</H>
        <P>Si une réclamation sur le service de FIGO n&apos;est pas réglée par email, tu peux saisir gratuitement le médiateur : <E k="mediateur" />.</P>
        <H>Propriété</H>
        <P>Le nom, le logo, les textes et le code de FIGO ne peuvent pas être repris sans accord. Chaque membre reste propriétaire de ses photos et de ses textes, et autorise FIGO à les afficher tant que l&apos;annonce est en ligne.</P>
      </>
    ),
  },

  cgu: {
    title: "Conditions d'utilisation et de vente",
    updated: UPDATED,
    body: (
      <>
        <H>1. Ce qu&apos;est FIGO</H>
        <P>FIGO publie des petites annonces entre particuliers : objets, colocations, petits services et sorties. FIGO n&apos;est ni vendeur, ni acheteur, ni bailleur, ni transporteur. La vente se conclut entre l&apos;acheteur et le vendeur. FIGO fournit la mise en relation, le paiement sécurisé et la protection acheteur.</P>
        <H>2. Qui peut s&apos;inscrire</H>
        <P>Il faut avoir 18 ans ou plus, une adresse email valide, agir à titre personnel et n&apos;avoir qu&apos;un seul compte. Les comptes professionnels ne sont pas acceptés. Chaque membre peut avoir 20 annonces en ligne.</P>
        <P>FIGO vérifie l&apos;adresse email. L&apos;identité des vendeurs est contrôlée par Stripe avant leur premier versement.</P>
        <H id="particuliers">3. Ventes entre particuliers</H>
        <P>Le droit de rétractation et la garantie légale de conformité ne s&apos;appliquent pas entre particuliers. La garantie des vices cachés du Code civil reste applicable.</P>
        <H id="paiement">4. Prix, paiement et protection acheteur</H>
        <P>Le vendeur fixe son prix, de {euros(MIN_PRICE)} à {euros(MAX_PRICE)}, et ses frais d&apos;envoi quand il expédie lui-même. L&apos;acheteur paie en plus la protection acheteur, qui rémunère FIGO : {FEE_TEXT}. Exemple : pour un objet à 20 €, la protection coûte {euros(EX.fee)} et le total est de {euros(EX.total)}, hors envoi. Le total est toujours affiché avant de payer. {TVA_MENTION}.</P>
        <P>Le vendeur paie à FIGO une commission de {SELLER_PERCENT} % du prix, retirée au moment du versement. Pour un objet à 20 €, il reçoit {euros(sellerNet(20))}. La même commission s&apos;applique aux coups de main. Elle n&apos;est pas prise sur les frais d&apos;envoi, et rien n&apos;est dû si la vente est annulée ou remboursée.</P>
        <P>Un acheteur ou un volontaire peut proposer un autre prix, et l&apos;autre personne peut accepter, refuser ou répondre par un autre montant. Un prix accepté vaut pour cette personne pendant {OFFER_HOURS} heures. L&apos;annonce reste ouverte aux autres jusqu&apos;au paiement.</P>
        <P>Le paiement se fait par carte dans le formulaire sécurisé de Stripe, affiché dans FIGO. Le vendeur donne mandat à FIGO d&apos;encaisser le prix pour son compte. L&apos;argent est bloqué jusqu&apos;à la fin de la commande. Payer ou demander à payer un objet en vente hors de FIGO est interdit et fait perdre toute protection.</P>
        <H id="livraison">5. Remise, vérification et versement</H>
        <P>Le vendeur a {SHIP_DAYS} jours pour envoyer ou remettre l&apos;objet, ou pour rendre le service. Passé ce délai, l&apos;acheteur est remboursé en totalité et l&apos;annonce revient en ligne.</P>
        <P>Bordereau FIGO, pour les colis jusqu&apos;à 1 kg : l&apos;acheteur choisit un point Mondial Relay et paie {PARCELS.map((p) => euros(p.price)).join(" ou ")} selon le poids. FIGO fournit au vendeur un bordereau déjà payé, commandé chez Boxtal. Le vendeur déclare le bon poids et respecte la taille indiquée. Un supplément dû à une fausse déclaration peut lui être demandé.</P>
        <P>Quand le vendeur expédie lui-même, il choisit un envoi avec suivi et indique le numéro. Il répond de l&apos;objet jusqu&apos;à sa réception. En main propre, l&apos;acheteur vérifie l&apos;objet sur place et confirme avant de repartir.</P>
        <P>L&apos;acheteur confirme que tout va bien, ou signale un problème. Sans réponse, la commande se termine et le vendeur est payé : {CHECK_DAYS.hand} jours après la remise déclarée ou la fin du service, {CHECK_DAYS.post} jours après l&apos;envoi, ou {PARCEL_CHECK_DAYS} jours après le retrait en point relais. Un colis avec bordereau FIGO qui n&apos;est pas retiré {PARCEL_LOST_DAYS} jours après son dépôt est examiné par FIGO.</P>
        <P>Pour être payé, le vendeur ouvre un compte chez Stripe et accepte son <a href="https://stripe.com/fr/legal/connect-account" className="underline" target="_blank" rel="noopener noreferrer">contrat de compte connecté</a>. Tant que ce n&apos;est pas fait, son argent l&apos;attend et FIGO le lui rappelle.</P>
        <H id="litige">6. Problème, annulation et remboursement</H>
        <P>L&apos;acheteur peut signaler un objet non reçu, abîmé ou différent de l&apos;annonce, ou un service non rendu, tant que la commande n&apos;est pas terminée. L&apos;argent reste alors bloqué. Acheteur et vendeur cherchent d&apos;abord une solution par message. À défaut, FIGO examine les échanges, les photos et le suivi, puis décide de rembourser l&apos;acheteur ou de payer le vendeur, avec un motif écrit. Un retour de l&apos;objet peut être demandé avant le remboursement.</P>
        <P>Le vendeur peut annuler et rembourser à tout moment avant la fin de la commande. Tout remboursement comprend le prix, l&apos;envoi et la protection. Il revient sur la carte utilisée, en général sous 5 à 10 jours.</P>
        <P>La décision de FIGO n&apos;empêche personne de saisir un juge ou de contester un paiement auprès de sa banque.</P>
        <H id="retractation">7. Droit de rétractation sur le service de FIGO</H>
        <P>L&apos;achat à un particulier n&apos;ouvre pas de droit de rétractation. Le service de protection, lui, est vendu par FIGO : tu peux y renoncer pendant 14 jours, par email à <E k="email" />. En payant, tu demandes qu&apos;il commence tout de suite, et ce droit prend fin quand la commande est terminée, car le service est alors entièrement rendu.</P>
        <H id="impots">8. Impôts des vendeurs</H>
        <P>Revendre ses affaires d&apos;occasion n&apos;est en général pas imposable. Les sommes reçues pour un coup de main sont des revenus à déclarer. Chaque année, FIGO transmet à l&apos;administration fiscale les ventes des membres qui atteignent 30 ventes ou dépassent 2 000 € dans l&apos;année, et les coups de main payés dès le premier euro, et leur en remet le récapitulatif. Au-delà de ces seuils, le membre doit fournir ses informations fiscales pour continuer à publier. Détails : <a href="https://www.impots.gouv.fr" className="underline" target="_blank" rel="noopener noreferrer">impots.gouv.fr</a> et <a href="https://www.urssaf.fr" className="underline" target="_blank" rel="noopener noreferrer">urssaf.fr</a>.</P>
        <H id="classement">9. Classement des annonces</H>
        <P>Les annonces sont affichées de la plus récente à la plus ancienne. Les demandes de coup de main urgentes apparaissent en premier. Personne ne peut payer pour être mieux placé.</P>
        <H>10. Colocation</H>
        <P>FIGO met seulement en relation. Le bail et les loyers se règlent avec le propriétaire, jamais sur FIGO. Sont interdits : la sous-location sans accord écrit du bailleur, les frais de reprise et toute demande d&apos;argent avant la visite.</P>
        <H>11. Coups de main</H>
        <P>Ce sont des services ponctuels entre particuliers, sans lien de subordination. Chacun déclare ses revenus et respecte ses obligations. Les activités réglementées (transport de personnes, garde d&apos;enfants, soins) sont interdites.</P>
        <H>12. Ce qui est interdit</H>
        <P>Objets illégaux, volés, contrefaits ou dangereux, armes, médicaments, alcool, tabac, vente d&apos;animaux, contenus haineux, sexuels ou trompeurs, harcèlement, arnaques et collecte des données d&apos;autres membres.</P>
        <H id="moderation">13. Signalement et modération</H>
        <P>Le bouton « Signaler » est présent sur chaque annonce, demande et profil. Une annonce ou une demande signalée par trois membres est masquée en attendant son examen. Quand un contenu est retiré ou un compte suspendu, la personne reçoit le motif dans son espace et peut le contester en écrivant à : <E k="email" />.</P>
        <H>14. Sorties</H>
        <P>La carte montre des points jaunes et des totaux, jamais de nom. Les lieux viennent d&apos;OpenStreetMap et y figurent à titre d&apos;information : sauf mention contraire, ils ne sont pas partenaires de FIGO. Leurs horaires et leur ouverture ne sont pas garantis. Les réductions sont accordées par les bars, sous leur responsabilité. L&apos;abus d&apos;alcool est dangereux pour la santé.</P>
        <H id="teach">15. Teach, correction d&apos;annales</H>
        <P>Teach est un abonnement facultatif vendu par FIGO : {euros(TEACH_PRICE)} par mois, prélevés chaque mois par Stripe jusqu&apos;à la résiliation. {TVA_MENTION}. Il comprend une bibliothèque d&apos;annales, {TEACH_QUOTA} corrections par mois civil et le suivi des notes. Une correction non utilisée n&apos;est pas reportée. Une correction qui échoue n&apos;est pas comptée.</P>
        <P>Tu résilies à tout moment dans tes paramètres, sans frais. L&apos;accès continue jusqu&apos;à la fin du mois payé, puis plus rien n&apos;est prélevé. Supprimer ton compte arrête aussi l&apos;abonnement. Tu peux te rétracter pendant 14 jours après l&apos;abonnement, par email à <E k="email" />. Comme tu as demandé un accès immédiat, seule la part déjà utilisée du mois reste due.</P>
        <P>Les copies sont lues et notées par une intelligence artificielle, Claude, de la société Anthropic. Chaque note est une <b>{NOTICE.charAt(0).toLowerCase() + NOTICE.slice(1)}</b>. Elle peut être fausse, n&apos;engage aucun jury et ne garantit aucun résultat. Le délai dépend du nombre de copies en attente.</P>
        <P>N&apos;ajoute que des sujets et des corrigés que tu as le droit d&apos;utiliser pour ton travail personnel. Personne d&apos;autre ne les voit sur FIGO.</P>
        <H>16. Responsabilité</H>
        <P>FIGO répond de son propre service : l&apos;affichage des annonces, le paiement et la protection décrits ici. Il ne répond pas de l&apos;état des objets ni du comportement des membres, au-delà du remboursement prévu par la protection. Rencontrez-vous dans un lieu public.</P>
        <H>17. Réclamation et médiation</H>
        <P>Écris d&apos;abord à <E k="email" />. Sans solution sous un mois, tu peux saisir gratuitement le médiateur de la consommation : <E k="mediateur" />.</P>
        <H>18. Changement des conditions</H>
        <P>Un changement important est annoncé dans ton espace au moins 15 jours avant. Les commandes déjà payées gardent les conditions du jour de l&apos;achat.</P>
        <H>19. Fin du compte et droit applicable</H>
        <P>Tu peux supprimer ton compte à tout moment dans tes paramètres, une fois tes commandes terminées et ton argent versé. Ces conditions suivent le droit français. Un consommateur peut saisir le tribunal de son domicile.</P>
      </>
    ),
  },

  "achat-serein": {
    title: "Acheter sans risque",
    updated: UPDATED,
    body: (
      <>
        <H>La règle d&apos;or</H>
        <P>Paie toujours sur FIGO. L&apos;argent reste bloqué jusqu&apos;à ce que tu confirmes. Hors du site, personne ne peut te rembourser.</P>
        <H>En main propre</H>
        <P>Donnez-vous rendez-vous dans un lieu public, en journée. Teste l&apos;objet, puis confirme dans « Achats et ventes » avant de repartir : le vendeur est payé aussitôt.</P>
        <H>Par colis</H>
        <P>Tu reçois le numéro de suivi dès l&apos;envoi. À la réception, ouvre le colis et compare avec l&apos;annonce. Tout va bien : confirme. Sinon, signale le problème dans les {CHECK_DAYS.post} jours qui suivent l&apos;envoi, même si le colis n&apos;est pas arrivé. En point relais, tu as {PARCEL_CHECK_DAYS} jours après le retrait.</P>
        <H>Si tu vends</H>
        <P>Ne remets jamais l&apos;objet avant de voir la commande payée dans « Achats et ventes ». En main propre, attends que l&apos;acheteur confirme devant toi. Pour un colis, photographie l&apos;objet et l&apos;emballage, et garde la preuve de dépôt.</P>
        <H>Les signes d&apos;une arnaque</H>
        <P>On te demande de payer par virement ou hors du site, de cliquer sur un lien pour « recevoir ton argent », de donner un code reçu par SMS ou une photo de ta carte. Arrête tout et signale la personne.</P>
        <H>En cas de problème</H>
        <P>Ouvre la commande et choisis « Signaler un problème ». L&apos;argent reste bloqué le temps de l&apos;examen. Si tu as payé hors de FIGO, contacte ta banque sans attendre et dépose plainte (service en ligne THESEE).</P>
      </>
    ),
  },

  confidentialite: {
    title: "Politique de confidentialité",
    updated: UPDATED,
    body: (
      <>
        <H>Responsable</H>
        <P><E k="marque" />, SIREN <E k="siren" />, <E k="adresse" />. Contact : <E k="email" />.</P>
        <H>Ce qui est collecté et pourquoi</H>
        <ul className="mt-3 divide-y divide-line rounded-2xl bg-white px-4">
          {DATA.map(([what, why, basis, time]) => (
            <li key={what} className="py-3"><b>{what}</b><span className="block text-ink-soft">{why}. Base : {basis.toLowerCase()}. Durée : {time.charAt(0).toLowerCase() + time.slice(1)}.</span></li>
          ))}
        </ul>
        <P>Des copies de sauvegarde peuvent garder ces données un peu plus longtemps, avant d&apos;être remplacées.</P>
        <P>Les photos sont réduites sur ton téléphone avant l&apos;envoi, ce qui retire la position GPS qu&apos;elles peuvent contenir.</P>
        <H>Qui les reçoit</H>
        <P>L&apos;hébergeur Hetzner (Union européenne), Google pour l&apos;envoi des emails et si tu te connectes avec ton compte Google, Stripe pour les paiements, Boxtal et Mondial Relay pour les colis avec bordereau, Anthropic pour corriger les copies de Teach, et l&apos;administration fiscale quand la loi l&apos;exige. Quand tu ouvres « Ce soir », le fond de carte est chargé depuis OpenFreeMap, qui reçoit ton adresse IP et la zone affichée, mais ni ton nom ni ta position. Rien n&apos;est vendu, et il n&apos;y a aucune publicité.</P>
        <P>Avec Teach, les pages de ta copie, l&apos;énoncé et le corrigé sont envoyés à Claude, sans ton nom ni ton email. Ce que tu écris sur la copie est lu : cache ton nom si tu préfères. FIGO n&apos;utilise pas tes copies pour autre chose.</P>
        <P>Stripe, Google et Anthropic peuvent traiter des données hors de l&apos;Union européenne, notamment aux États-Unis, dans le cadre prévu par le RGPD (décision d&apos;adéquation ou clauses types). Stripe décide lui-même de certains traitements, comme la lutte contre la fraude : <a href="https://stripe.com/fr/privacy" className="underline" target="_blank" rel="noopener noreferrer">sa politique</a>.</P>
        <H>Ce que voient les autres membres</H>
        <P>Ton prénom, ta photo, tes annonces et tes demandes. Jamais ton email. Si ton vendeur expédie lui-même, il voit ton nom et ton adresse. En point relais, il voit seulement le point choisi.</P>
        <H>Tes droits</H>
        <P>Accès, rectification, effacement, limitation, opposition, portabilité, et directives sur tes données après ton décès. Réponse sous un mois. Dans tes paramètres, tu peux télécharger tes données et supprimer ton compte. Pour le reste, écris à : <E k="email" />. Tu peux aussi saisir la CNIL (cnil.fr).</P>
        <H>Cookies</H>
        <P>Un seul usage : garder ta session ouverte, 30 jours au plus sans visite. Quand tu paies ou ajoutes ton compte bancaire, Stripe utilise ses propres cookies pour la sécurité et la lutte contre la fraude. Aucun cookie publicitaire ni de mesure d&apos;audience, donc aucun bandeau.</P>
      </>
    ),
  },
};
