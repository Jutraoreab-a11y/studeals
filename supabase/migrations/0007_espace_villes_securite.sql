-- =====================================================================
-- FIGO — ville libre, catégories libres, livraison au choix,
-- paiement hors du site, et droits d'accès resserrés.
-- =====================================================================

-- ---------- Recherche sans accents ni majuscules ----------
create or replace function public.norm(t text)
returns text language sql immutable as $$
  select lower(translate(coalesce(t, ''),
    'ÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÑÒÓÔÕÖÙÚÛÜÝàáâãäåçèéêëìíîïñòóôõöùúûüýÿ',
    'AAAAAACEEEEIIIINOOOOOUUUUYaaaaaaceeeeiiiinooooouuuuyy'))
$$;

-- ---------- Villes : texte libre, choisi dans la liste des communes ----------
alter table public.users add column if not exists city text;
alter table public.listings
  add column if not exists city text,
  add column if not exists delivery text not null default 'hand',
  alter column city_id drop not null;
alter table public.gigs   add column if not exists city text, alter column city_id drop not null;
alter table public.alerts add column if not exists city text, alter column city_id drop not null;
alter table public.venues add column if not exists city text, alter column city_id drop not null;
alter table public.venue_applications add column if not exists city text, alter column city_id drop not null;

alter table public.listings drop constraint if exists listings_min_price;
alter table public.gigs     drop constraint if exists gigs_min_reward;
alter table public.users    drop constraint if exists age_18_25;

alter table public.users    add constraint users_city_len check (city is null or char_length(city) between 2 and 80);
alter table public.listings
  add constraint listings_city_len check (city is not null and char_length(city) between 2 and 80),
  add constraint listings_delivery check (delivery in ('hand', 'post', 'both')),
  add constraint listings_subcategory_len check (subcategory is not null and char_length(subcategory) between 2 and 40),
  add constraint listings_description_len check (description is null or char_length(description) <= 3000),
  add constraint listings_images_max check (cardinality(images) <= 5),
  add constraint listings_price_max check (price <= 100000);
alter table public.gigs
  add constraint gigs_city_len check (city is not null and char_length(city) between 2 and 80),
  add constraint gigs_description_len check (description is null or char_length(description) <= 3000),
  add constraint gigs_reward_max check (reward_amount <= 5000);
alter table public.alerts
  add constraint alerts_city_len check (city is null or char_length(city) between 2 and 80),
  add constraint alerts_keyword_len check (char_length(keyword) between 2 and 40);

alter table public.listings
  add column if not exists search_text text generated always as
    (public.norm(title || ' ' || coalesce(description, '') || ' ' || coalesce(subcategory, ''))) stored,
  add column if not exists city_key text generated always as (public.norm(city)) stored,
  add column if not exists category_key text generated always as (public.norm(subcategory)) stored;
alter table public.gigs add column if not exists city_key text generated always as (public.norm(city)) stored;
create index if not exists listings_recent_idx on public.listings (status, created_at desc);
create index if not exists listings_city_idx on public.listings (city_key, status, created_at desc);
create index if not exists listings_seller_idx on public.listings (seller_id);
create index if not exists gigs_city_idx on public.gigs (city_key, status, created_at desc);
create index if not exists messages_unread_idx on public.messages (recipient_id) where read_at is null;
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

-- ---------- Membre actif = connecté, ni banni, ni supprimé ----------
create or replace function public.is_active_member()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select not is_banned and deleted_at is null from public.users where id = auth.uid()), false)
$$;

-- ---------- Inscription : prénom repris du formulaire ou de Google ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  dn text := left(trim(coalesce(nullif(trim(m->>'display_name'), ''), nullif(trim(m->>'given_name'), ''),
                                split_part(coalesce(m->>'full_name', m->>'name', ''), ' ', 1))), 20);
begin
  insert into public.users (id, email, phone, display_name, legal_accepted_at, legal_version, password_set_at)
  values (new.id, new.email, new.phone,
          case when char_length(dn) >= 2 then dn end, now(), left(m->>'legal_version', 20),
          case when new.encrypted_password is not null then now() end);
  return new;
end $$;

-- ---------- Alertes et SOS : par nom de ville ----------
create or replace function public.match_alerts()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (user_id, kind, title, href)
  select distinct on (a.user_id) a.user_id, 'alert_match',
         'Nouvelle annonce : ' || new.title || ' (' || new.price || ' €)', '/marketplace/' || new.id
  from alerts a
  where a.user_id <> new.seller_id
    and (a.city is null or norm(new.city) = norm(a.city) or starts_with(norm(new.city), norm(a.city) || ' ('))
    and position(norm(a.keyword) in norm(new.title || ' ' || coalesce(new.description, '') || ' ' || coalesce(new.subcategory, ''))) > 0
    and (a.max_price is null or new.price <= a.max_price);
  return new;
end $$;

create or replace function public.broadcast_sos()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_sos then
    insert into notifications (user_id, kind, title, href)
    select u.id, 'sos', 'SOS près de toi : ' || new.title || ' (' || new.reward_amount || ' €)', '/gigs/' || new.id
    from users u
    where norm(u.city) = norm(new.city) and u.id <> new.requester_id and not u.is_banned and u.deleted_at is null
    limit 500;
  end if;
  return new;
end $$;

-- ---------- Anti-spam ----------
create or replace function public.limit_messages()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from messages where sender_id = new.sender_id and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Trop de messages en une minute.';
  end if;
  return new;
end $$;
drop trigger if exists messages_limit on public.messages;
create trigger messages_limit before insert on public.messages for each row execute function public.limit_messages();

create or replace function public.limit_gigs()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from gigs where requester_id = new.requester_id and status = 'open') >= 10 then
    raise exception 'Limite de 10 demandes ouvertes atteinte.';
  end if;
  if new.is_sos and (select count(*) from gigs where requester_id = new.requester_id and is_sos and created_at > now() - interval '1 day') >= 3 then
    raise exception 'Limite de 3 alertes SOS par jour atteinte.';
  end if;
  return new;
end $$;
drop trigger if exists gigs_limit on public.gigs;
create trigger gigs_limit before insert on public.gigs for each row execute function public.limit_gigs();

-- ---------- Ce soir : par nom de ville, ouvert à tous les membres ----------
create or replace function public.venue_tonight(p_city text)
returns table (venue_id uuid, going int) language sql stable security definer set search_path = public as $$
  select v.id, count(c.user_id)::int
  from venues v left join nightlife_checkins c on c.venue_id = v.id and c.date = current_date
  where v.is_active and norm(v.city) = norm(p_city)
  group by v.id
$$;

-- Les sorties de plus de deux jours sont effacées au fil de l'eau.
create or replace function public.purge_checkins()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from nightlife_checkins where date < current_date - 2;
  return null;
end $$;
drop trigger if exists checkins_purge on public.nightlife_checkins;
create trigger checkins_purge after insert on public.nightlife_checkins for each statement execute function public.purge_checkins();

-- ---------- Politiques ----------
drop policy if exists "listings read" on public.listings;
create policy "listings read" on public.listings for select
  using (status in ('active', 'reserved') or seller_id = auth.uid() or public.is_admin());
drop policy if exists "listings insert verified" on public.listings;
create policy "listings insert member" on public.listings for insert
  with check (seller_id = auth.uid() and status = 'active' and public.is_active_member());
-- Une annonce retirée par la modération ne peut être ni modifiée ni remise en ligne.
drop policy if exists "listings owner update" on public.listings;
create policy "listings owner update" on public.listings for update
  using (seller_id = auth.uid() and status <> 'removed' and public.is_active_member())
  with check (seller_id = auth.uid() and status <> 'removed');
drop policy if exists "listings owner delete" on public.listings;
create policy "listings owner delete" on public.listings for delete
  using (seller_id = auth.uid() and status <> 'removed');

drop policy if exists "gigs insert verified" on public.gigs;
create policy "gigs insert member" on public.gigs for insert
  with check (requester_id = auth.uid() and status = 'open' and worker_id is null and public.is_active_member());
drop policy if exists "gigs requester update" on public.gigs; -- passe par /api/gigs/[id]
drop policy if exists "applications insert" on public.gig_applications;
create policy "applications insert" on public.gig_applications for insert
  with check (worker_id = auth.uid() and public.is_active_member() and exists (
    select 1 from public.gigs g where g.id = gig_id and g.status = 'open' and g.requester_id <> auth.uid()));
drop policy if exists "messages send verified" on public.messages;
create policy "messages send member" on public.messages for insert
  with check (sender_id = auth.uid() and public.is_active_member());
drop policy if exists "deals premium only" on public.venue_deals;
create policy "deals members" on public.venue_deals for select using (public.is_active_member());
drop policy if exists "venue apply public" on public.venue_applications; -- passe par /api/partenaires
drop policy if exists "reports insert" on public.reports;
create policy "reports insert" on public.reports for insert
  with check (reporter_id = auth.uid() and public.is_active_member());

-- ---------- Droits : tout fermer, puis ouvrir le strict nécessaire ----------
-- public_profiles était modifiable par n'importe qui (vue exécutée avec les droits du propriétaire).
revoke all on all tables in schema public from anon, authenticated;

grant select on public.users, public.public_profiles, public.listings, public.gigs, public.gig_applications,
  public.messages, public.alerts, public.notifications, public.reports, public.nightlife_checkins, public.venue_deals
  to authenticated;
grant select (id, name, type, address, city, is_active) on public.venues to authenticated;
grant update (display_name, avatar_url, city) on public.users to authenticated;
grant insert (seller_id, city, title, description, price, category, subcategory, is_urgent, images, delivery) on public.listings to authenticated;
grant update (city, title, description, price, category, subcategory, is_urgent, images, delivery, status) on public.listings to authenticated;
grant delete on public.listings to authenticated;
grant insert (requester_id, city, title, description, reward_amount, category, is_sos) on public.gigs to authenticated;
grant insert (gig_id, worker_id, note), delete on public.gig_applications to authenticated;
grant insert (sender_id, recipient_id, listing_id, gig_id, body), update (read_at) on public.messages to authenticated;
grant insert (user_id, keyword, max_price, city), delete on public.alerts to authenticated;
grant update (read_at), delete on public.notifications to authenticated;
grant insert (reporter_id, target_type, target_id, reason, details) on public.reports to authenticated;
grant insert (venue_id, user_id, date), delete on public.nightlife_checkins to authenticated;

-- ---------- Fonctions : rien pour les visiteurs, rien d'inutile pour les membres ----------
drop trigger if exists notifications_deliver on public.notifications;
drop function if exists public.deliver_notification();
drop function if exists public.nightlife_weather(uuid);
drop function if exists public.nightlife_city_total(uuid);
drop function if exists public.venue_deal_counts(uuid);
drop function if exists public.dac7_report(int);
drop function if exists public.my_sales_year();
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.norm(text), public.is_admin(), public.is_verified_user(), public.is_active_member(),
  public.my_conversations(), public.venue_tonight(text), public.limit_active_listings() to authenticated;

-- ---------- Fichiers : 5 Mo, images seulement, envoi uniquement par le serveur (/api/upload) ----------
update storage.buckets set file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
  where id in ('listings', 'avatars');
drop policy if exists "avatar upload own folder" on storage.objects;
drop policy if exists "listing images upload own folder" on storage.objects;
