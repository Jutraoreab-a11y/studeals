-- ---------- Commandes d'essai (code TEST100) : toute la chaîne, sans argent ----------
alter table public.transactions add column if not exists is_test boolean not null default false;
grant select (is_test) on public.transactions to authenticated;

-- Un essai terminé ne bloque pas une vraie vente.
drop index if exists public.transactions_one_paid;
create unique index transactions_one_paid on public.transactions (reference_id)
  where status in ('held', 'disputed') or (status = 'released' and not is_test);

create or replace function public.guard_paid_listing()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and exists (
    select 1 from transactions where reference_id = old.id
      and (status in ('held', 'disputed') or (status = 'released' and not is_test and tg_op = 'UPDATE'))) then
    raise exception 'Annonce déjà payée.';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

-- Les essais ne comptent pas dans la déclaration fiscale.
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
  where t.status = 'released' and not t.is_test and t.type in ('listing', 'gig')
    and extract(year from t.released_at at time zone 'Europe/Paris') = p_year
    and (p_seller is null or t.seller_id = p_seller)
  group by t.seller_id, u.email
$$;

-- ---------- Ce soir : présences anonymes sur la carte ----------
-- ici = « J'y suis », vais = « J'y vais », zone = position arrondie à environ 200 m.
-- Lue et écrite par le serveur seul : aucun membre ne peut savoir qui est où.
create table if not exists public.soir_presences (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid not null references public.users (id) on delete cascade,
  kind     text not null check (kind in ('ici', 'vais', 'zone')),
  place_id text check (place_id ~ '^[nwr][0-9]{1,15}$'),
  lng      numeric(6,3) check (lng between 2.2 and 2.5),
  lat      numeric(6,3) check (lat between 48.8 and 48.92),
  until    timestamptz not null,
  check ((kind = 'zone') = (place_id is null) and (kind = 'zone') = (lng is not null and lat is not null))
);
create unique index if not exists soir_un_seul_endroit on public.soir_presences (user_id) where kind in ('ici', 'zone');
create unique index if not exists soir_vais_unique on public.soir_presences (user_id, place_id) where kind = 'vais';
create index if not exists soir_until_idx on public.soir_presences (until);
alter table public.soir_presences enable row level security;
revoke all on public.soir_presences from public, anon, authenticated;
grant select, insert, update, delete on public.soir_presences to service_role;
