# FIGO

Petites annonces entre étudiants, éditées par Maison Entrepreneuriale. Next.js 16, Tailwind v4, base et comptes sur FAUCONDEV, paiements Stripe Connect.

## Lancer en local
`npm ci`, copier `.env.example` vers `.env.local`, puis `npm run dev`. Migrations : `supabase/migrations`, dans l'ordre.

## Mise en ligne
Un push sur `main` met le site en ligne. Appliquer les nouvelles migrations avant.

## Paiement
- L'acheteur paie le prix, l'envoi et la protection (5 % + 0,70 €, voir `lib/pricing.ts`). FIGO garde la protection et 10 % du prix, le vendeur reçoit le reste (`seller_total`).
- Avant l'ouverture au public, seuls les comptes `users.pay_test` paient pour de vrai, entre eux.
- Bordereaux Mondial Relay par Boxtal (`lib/colis.ts`) : `BOXTAL_KEY` et `BOXTAL_SECRET` pour les vraies commandes, `BOXTAL_TEST_KEY` et `BOXTAL_TEST_SECRET` pour TEST100. Sans clé, l'option est cachée.
- L'argent reste chez Stripe jusqu'à la confirmation de l'acheteur ou la fin du délai, puis part au vendeur (`lib/orders.ts`).
- États : `pending`, `held`, `released`, `refunded`, `disputed`, `failed`. La tâche `/api/cron/commandes` gère délais, rappels et reprises toutes les 30 minutes.

### Ouvrir les paiements
1. Compléter `lib/editeur.ts` : tant qu'il manque une information, les paiements restent fermés.
2. Activer le compte Stripe et Connect (comptes Express, France).
3. Créer le webhook `https://<domaine>/api/paiements/webhook` avec `checkout.session.completed`, `checkout.session.expired`, `charge.dispute.created`.
4. Variables : `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `CRON_SECRET`, `NEXT_PUBLIC_APP_URL`, puis `PAYMENTS_OPEN=1`.

## Obligations
Textes : `lib/legal-content.tsx`. Registre RGPD : `docs/registre-rgpd.md`. Déclaration DAC7 : export dans l'espace admin, onglet Commandes, à transmettre avant le 31 janvier.
