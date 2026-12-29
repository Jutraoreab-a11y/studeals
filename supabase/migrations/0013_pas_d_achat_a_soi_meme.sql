-- Personne ne peut acheter sa propre annonce ni se payer un coup de main.
-- Le site le refuse déjà ; la base le refuse aussi, quel que soit le chemin.
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'transactions_pas_soi_meme') then
    alter table public.transactions add constraint transactions_pas_soi_meme check (seller_id is null or buyer_id <> seller_id);
  end if;
end $$;
