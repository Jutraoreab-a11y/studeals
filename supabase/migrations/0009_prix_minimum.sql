-- Prix minimum de 5 € : en dessous, la commission ne couvre pas les frais de paiement. Donner (0 €) reste possible.
alter table public.listings drop constraint if exists listings_goods_price;
alter table public.listings add constraint listings_goods_price
  check (category = 'room_match' or price = 0 or price between 5 and 2000);
alter table public.gigs drop constraint if exists gigs_reward_range;
alter table public.gigs add constraint gigs_reward_range check (reward_amount between 5 and 2000);
