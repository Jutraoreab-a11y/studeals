-- Le prénom saisi à l'inscription (onglet « S'inscrire ») devient le prénom affiché.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare dn text := nullif(trim(new.raw_user_meta_data->>'display_name'), '');
begin
  insert into public.users (id, email, phone, display_name)
  values (new.id, new.email, new.phone,
          case when char_length(dn) between 2 and 20 then dn else null end);
  return new;
end $$;
