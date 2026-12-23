-- =====================================================================
-- FIGO — paiement sur le site : l'argent est retenu jusqu'à la réception,
-- la protection acheteur (commission FIGO) est payée par l'acheteur.
-- =====================================================================

alter table public.listings add column if not exists shipping_price numeric(6,2) not null default 0;
alter table public.listings
  add constraint listings_shipping_price check (shipping_price between 0 and 60),
  add constraint listings_goods_price check (category = 'room_match' or price = 0 or price between 1 and 2000);
alter table public.gigs add constraint gigs_reward_range check (reward_amount between 2 and 2000);
grant insert (shipping_price), update (shipping_price) on public.listings to authenticated;

-- amount = prix de l'objet ou du service ; platform_fee = protection acheteur, en plus du prix.
alter table public.transactions
  add column if not exists title text,
  add column if not exists shipping numeric(10,2) not null default 0,
  add column if not exists delivery text not null default 'hand',
  add column if not exists ship_address jsonb,
  add column if not exists tracking text,
  add column if not exists shipped_at timestamptz,
  add column if not exists closed_at timestamptz,
  add column if not exists close_reason text,
  add column if not exists stripe_session_id text,
  add column if not exists stripe_charge_id text,
  add column if not exists stripe_refund_id text;
alter table public.transactions
  add constraint transactions_delivery check (delivery in ('hand', 'post', 'service')),
  add constraint transactions_tracking_len check (char_length(tracking) <= 60);
-- Un objet ou un service ne peut avoir qu'une seule commande payée.
create unique index if not exists transactions_one_paid on public.transactions (reference_id)
  where status in ('held', 'disputed', 'released');
create index if not exists transactions_buyer_idx on public.transactions (buyer_id, created_at desc);
create index if not exists transactions_seller_idx on public.transactions (seller_id, created_at desc);
create index if not exists transactions_status_idx on public.transactions (status, created_at);

-- Lecture par l'acheteur et le vendeur (politique existante), sans les identifiants bancaires. Écriture : serveur seul.
grant select (id, reference_id, type, buyer_id, seller_id, amount, platform_fee, shipping, delivery, title, status,
  ship_address, tracking, created_at, held_at, shipped_at, released_at, closed_at, close_reason) on public.transactions to authenticated;
grant select on public.disputes to authenticated;

-- Paiement reçu : réserve l'annonce et bloque l'argent dans la même opération.
create or replace function public.order_paid(p_tx uuid, p_pi text, p_charge text, p_address jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare t transactions; n int;
begin
  select * into t from transactions where id = p_tx for update;
  if not found then return 'unknown'; end if;
  if t.status not in ('pending', 'failed') then return 'already'; end if;
  update transactions set stripe_payment_intent_id = p_pi, stripe_charge_id = p_charge where id = t.id;
  if t.type = 'listing' then
    update listings l set status = 'reserved'
      where l.id = t.reference_id and l.status = 'active' and l.price = t.amount
        and exists (select 1 from users u where u.id = l.seller_id and not u.is_banned and u.deleted_at is null);
  else
    update gigs g set status = 'in_progress', worker_id = t.seller_id
      where g.id = t.reference_id and g.status = 'open' and g.reward_amount = t.amount
        and exists (select 1 from users u where u.id = t.seller_id and not u.is_banned and u.deleted_at is null);
  end if;
  get diagnostics n = row_count;
  if n = 0 then return 'conflict'; end if;
  update transactions set status = 'held', held_at = now(), ship_address = p_address where id = t.id;
  return 'held';
end $$;

-- Une annonce payée ne peut plus être modifiée, remise en ligne ou supprimée par le vendeur.
create or replace function public.guard_paid_listing()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and exists (
    select 1 from transactions where reference_id = old.id
      and (status in ('held', 'disputed') or (status = 'released' and tg_op = 'UPDATE'))) then
    raise exception 'Annonce déjà payée.';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists listings_guard_paid on public.listings;
create trigger listings_guard_paid before update or delete on public.listings
  for each row execute function public.guard_paid_listing();

-- ---------- DAC7 : récapitulatif annuel par vendeur (serveur seul) ----------
create or replace function public.sales_year(p_year int, p_seller uuid default null)
returns table (seller_id uuid, email text, goods_count bigint, goods_amount numeric, services_count bigint, services_amount numeric,
  fees numeric, q1 numeric, q2 numeric, q3 numeric, q4 numeric, reportable boolean, has_tax_info boolean)
language sql stable security definer set search_path = public as $$
  select t.seller_id, u.email,
    count(*) filter (where t.type = 'listing'), coalesce(sum(t.amount + t.shipping) filter (where t.type = 'listing'), 0),
    count(*) filter (where t.type = 'gig'), coalesce(sum(t.amount) filter (where t.type = 'gig'), 0),
    sum(t.platform_fee),
    coalesce(sum(t.amount + t.shipping) filter (where extract(quarter from t.released_at at time zone 'Europe/Paris') = 1), 0),
    coalesce(sum(t.amount + t.shipping) filter (where extract(quarter from t.released_at at time zone 'Europe/Paris') = 2), 0),
    coalesce(sum(t.amount + t.shipping) filter (where extract(quarter from t.released_at at time zone 'Europe/Paris') = 3), 0),
    coalesce(sum(t.amount + t.shipping) filter (where extract(quarter from t.released_at at time zone 'Europe/Paris') = 4), 0),
    count(*) filter (where t.type = 'gig') > 0 or count(*) filter (where t.type = 'listing') >= 30
      or coalesce(sum(t.amount + t.shipping) filter (where t.type = 'listing'), 0) > 2000,
    exists (select 1 from seller_tax_info s where s.user_id = t.seller_id)
  from transactions t join users u on u.id = t.seller_id
  where t.status = 'released' and t.type in ('listing', 'gig')
    and extract(year from t.released_at at time zone 'Europe/Paris') = p_year
    and (p_seller is null or t.seller_id = p_seller)
  group by t.seller_id, u.email
$$;
drop policy if exists "tax own" on public.seller_tax_info;

revoke execute on function public.order_paid(uuid, text, text, jsonb), public.guard_paid_listing(), public.sales_year(int, uuid)
  from public, anon, authenticated;
grant execute on function public.order_paid(uuid, text, text, jsonb), public.sales_year(int, uuid) to service_role;
