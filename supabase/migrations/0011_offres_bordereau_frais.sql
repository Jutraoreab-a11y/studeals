-- =====================================================================
-- FIGO — commission vendeur (10 %), contre-propositions de prix,
-- bordereau prépayé pour les petits colis, comptes d'essai du vrai paiement.
-- =====================================================================

-- Comptes autorisés à payer pour de vrai avant l'ouverture au public. Réglé à la main, jamais par le membre.
alter table public.users add column if not exists pay_test boolean not null default false;

-- Poids choisi pour un envoi avec bordereau FIGO ; null = le vendeur s'occupe de l'envoi.
alter table public.listings add column if not exists parcel_g int;
alter table public.listings drop constraint if exists listings_parcel;
alter table public.listings add constraint listings_parcel check (parcel_g is null or (parcel_g in (500, 1000) and delivery <> 'hand'));
grant insert (parcel_g), update (parcel_g) on public.listings to authenticated;

-- ---------- Contre-propositions : une discussion de prix par annonce et par personne ----------
create table if not exists public.offers (
  id         uuid primary key default gen_random_uuid(),
  listing_id uuid references public.listings (id) on delete cascade,
  gig_id     uuid references public.gigs (id) on delete cascade,
  member_id  uuid not null references public.users (id) on delete cascade, -- acheteur, ou volontaire
  owner_id   uuid not null references public.users (id) on delete cascade, -- auteur de l'annonce
  amount     numeric(10,2) not null check (amount between 5 and 2000),
  last_by    uuid not null,                                                -- auteur du dernier montant
  status     text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  updated_at timestamptz not null default now(),
  check ((listing_id is null) <> (gig_id is null)),
  check (member_id <> owner_id and last_by in (member_id, owner_id)),
  unique (listing_id, member_id),
  unique (gig_id, member_id)
);
alter table public.offers enable row level security;
revoke all on public.offers from public, anon, authenticated;
grant select on public.offers to authenticated;
grant select, insert, update, delete on public.offers to service_role;
drop policy if exists "offers own" on public.offers;
create policy "offers own" on public.offers for select using (auth.uid() in (member_id, owner_id));

-- ---------- Commandes ----------
alter table public.transactions
  add column if not exists seller_fee numeric(10,2) not null default 0,
  add column if not exists offer_id uuid references public.offers (id) on delete set null,
  add column if not exists parcel_g int,
  add column if not exists relay jsonb,
  add column if not exists recipient jsonb,      -- acheteur, pour le transporteur : serveur seul
  add column if not exists label_id text,
  add column if not exists label_at timestamptz,
  add column if not exists label_cost numeric(10,2),
  add column if not exists delivered_at timestamptz;
-- Ce que le vendeur reçoit. Avec un bordereau FIGO, le port paie le transporteur.
alter table public.transactions add column if not exists seller_total numeric(10,2)
  generated always as (amount - seller_fee + case when parcel_g is null then shipping else 0 end) stored;
grant select (seller_fee, parcel_g, relay, delivered_at, seller_total) on public.transactions to authenticated;

create or replace function public.order_paid(p_tx uuid, p_pi text, p_charge text, p_address jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare t transactions; n int; agreed boolean;
begin
  select * into t from transactions where id = p_tx for update;
  if not found then return 'unknown'; end if;
  if t.status not in ('pending', 'failed') then return 'already'; end if;
  update transactions set stripe_payment_intent_id = p_pi, stripe_charge_id = p_charge where id = t.id;
  agreed := exists (select 1 from offers o where o.id = t.offer_id and o.status = 'accepted' and o.amount = t.amount);
  if t.type = 'listing' then
    update listings l set status = 'reserved'
      where l.id = t.reference_id and l.status = 'active' and (agreed or l.price = t.amount)
        and exists (select 1 from users u where u.id = l.seller_id and not u.is_banned and u.deleted_at is null);
  else
    update gigs g set status = 'in_progress', worker_id = t.seller_id
      where g.id = t.reference_id and g.status = 'open' and (agreed or g.reward_amount = t.amount)
        and exists (select 1 from users u where u.id = t.seller_id and not u.is_banned and u.deleted_at is null);
  end if;
  get diagnostics n = row_count;
  if n = 0 then return 'conflict'; end if;
  update transactions set status = 'held', held_at = now(),
    ship_address = case when t.parcel_g is null then p_address end,
    recipient = case when t.parcel_g is not null then p_address end
    where id = t.id;
  return 'held';
end $$;

-- DAC7 : sommes versées au vendeur, commission déduite, et commission à part.
create or replace function public.sales_year(p_year int, p_seller uuid default null)
returns table (seller_id uuid, email text, goods_count bigint, goods_amount numeric, services_count bigint, services_amount numeric,
  fees numeric, q1 numeric, q2 numeric, q3 numeric, q4 numeric, reportable boolean, has_tax_info boolean)
language sql stable security definer set search_path = public as $$
  select t.seller_id, u.email,
    count(*) filter (where t.type = 'listing'), coalesce(sum(t.seller_total) filter (where t.type = 'listing'), 0),
    count(*) filter (where t.type = 'gig'), coalesce(sum(t.seller_total) filter (where t.type = 'gig'), 0),
    sum(t.platform_fee + t.seller_fee),
    coalesce(sum(t.seller_total) filter (where extract(quarter from t.released_at at time zone 'Europe/Paris') = 1), 0),
    coalesce(sum(t.seller_total) filter (where extract(quarter from t.released_at at time zone 'Europe/Paris') = 2), 0),
    coalesce(sum(t.seller_total) filter (where extract(quarter from t.released_at at time zone 'Europe/Paris') = 3), 0),
    coalesce(sum(t.seller_total) filter (where extract(quarter from t.released_at at time zone 'Europe/Paris') = 4), 0),
    count(*) filter (where t.type = 'gig') > 0 or count(*) filter (where t.type = 'listing') >= 30
      or coalesce(sum(t.seller_total) filter (where t.type = 'listing'), 0) > 2000,
    exists (select 1 from seller_tax_info s where s.user_id = t.seller_id)
  from transactions t join users u on u.id = t.seller_id
  where t.status = 'released' and not t.is_test and t.type in ('listing', 'gig')
    and extract(year from t.released_at at time zone 'Europe/Paris') = p_year
    and (p_seller is null or t.seller_id = p_seller)
  group by t.seller_id, u.email
$$;
