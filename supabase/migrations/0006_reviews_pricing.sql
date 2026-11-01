-- =====================================================================
-- Studeals — avis après transaction + règles de prix.
-- =====================================================================

-- ---------- Règles de prix (voir lib/pricing.ts) ----------
-- Vente : 0 € (don, sans paiement) ou au moins 2 €. Coloc : loyer indicatif, libre.
alter table public.listings
  add constraint listings_min_price
  check (category = 'room_match' or price = 0 or price >= 2) not valid;
-- Mission : au moins 2 € (Stripe refuse les paiements sous 0,50 €, et la commission plancher est de 0,50 €).
alter table public.gigs
  add constraint gigs_min_reward check (reward_amount >= 2) not valid;

-- ---------- Avis ----------
create table public.reviews (
  id             uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  reviewer_id    uuid not null references public.users (id) on delete cascade,
  reviewee_id    uuid not null references public.users (id) on delete cascade,
  rating         smallint not null check (rating between 1 and 5),
  comment        text check (char_length(comment) <= 500),
  created_at     timestamptz not null default now(),
  unique (transaction_id, reviewer_id),
  check (reviewer_id <> reviewee_id)
);
create index reviews_reviewee_idx on public.reviews (reviewee_id, created_at desc);

alter table public.reviews enable row level security;

-- Les avis sont publics (c'est leur rôle).
create policy "reviews public read" on public.reviews for select using (true);

-- On ne note que l'autre partie d'une transaction TERMINÉE (argent libéré), une seule fois.
create policy "reviews insert after release" on public.reviews for insert
  with check (
    reviewer_id = auth.uid()
    and public.is_verified_user()
    and exists (
      select 1 from public.transactions t
      where t.id = transaction_id
        and t.status = 'released'
        and ((t.buyer_id = auth.uid() and t.seller_id = reviewee_id)
          or (t.seller_id = auth.uid() and t.buyer_id = reviewee_id))
    )
  );
-- Pas de modification ni de suppression par les membres : un avis ne se réécrit pas après coup.

-- Note moyenne par membre (lecture publique).
create view public.user_ratings with (security_invoker = true) as
  select reviewee_id as user_id,
         round(avg(rating)::numeric, 1) as average,
         count(*)::int as count
  from public.reviews
  group by reviewee_id;
grant select on public.user_ratings to anon, authenticated;

-- Prévenir la personne notée.
create or replace function public.notify_new_review()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (user_id, kind, title, href)
  values (new.reviewee_id, 'review',
          'Tu as reçu un avis : ' || new.rating || '/5', '/purchases/' || new.transaction_id);
  return new;
end $$;
create trigger reviews_notify after insert on public.reviews
  for each row execute function public.notify_new_review();
