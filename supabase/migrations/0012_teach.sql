-- =====================================================================
-- FIGO — module Teach : annales, correction de copies, suivi des notes,
-- abonnement mensuel. Module isolé : aucune table des annonces n'est modifiée.
-- =====================================================================

-- ---------- Bibliothèque d'annales ----------
create table if not exists public.teach_past_papers (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.users (id) on delete cascade,
  ue_code         text not null check (char_length(ue_code) between 2 and 40),
  year            int  not null check (year between 2000 and 2100),
  title           text not null check (char_length(title) between 2 and 120),
  subject_text    text not null default '' check (char_length(subject_text) <= 40000),
  rubric_json     jsonb not null default '[]'::jsonb check (jsonb_typeof(rubric_json) = 'array'),
  answer_key_text text not null default '' check (char_length(answer_key_text) <= 60000),
  pitfalls_text   text not null default '' check (char_length(pitfalls_text) <= 10000),
  version         int not null default 1,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists teach_papers_idx on public.teach_past_papers (user_id, ue_code, year desc);

-- ---------- Copies corrigées ----------
create table if not exists public.teach_attempts (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.users (id) on delete cascade,
  past_paper_id     uuid references public.teach_past_papers (id) on delete set null,
  paper_snapshot    jsonb,               -- annale telle qu'elle était le jour de la correction
  ue_code           text not null check (char_length(ue_code) between 2 and 40),
  year              int not null check (year between 2000 and 2100),
  duration_minutes  int check (duration_minutes between 1 and 600),
  file_paths        text[] not null check (cardinality(file_paths) between 1 and 12),
  status            text not null default 'queued' check (status in ('queued', 'running', 'done', 'failed')),
  engine            text check (engine in ('claude', 'tokens')), -- qui a corrigé
  score_estimate    numeric(4,2) check (score_estimate between 0 and 20),
  score_min         numeric(4,2) check (score_min between 0 and 20),
  score_max         numeric(4,2) check (score_max between 0 and 20),
  jury_feedback     text,
  improvements_json jsonb not null default '[]'::jsonb,
  criteria_json     jsonb not null default '[]'::jsonb,
  error             text,
  tries             int not null default 0,
  claimed_at        timestamptz,
  created_at        timestamptz not null default now(),
  graded_at         timestamptz,
  check (status <> 'done' or (score_estimate is not null and score_min <= score_estimate and score_estimate <= score_max))
);
create index if not exists teach_attempts_idx on public.teach_attempts (user_id, created_at desc);
create index if not exists teach_queue_idx on public.teach_attempts (created_at) where status in ('queued', 'running');

-- Pages envoyées. Une page sans copie au bout d'un jour est effacée par la tâche planifiée.
create table if not exists public.teach_files (
  path       text primary key,
  user_id    uuid not null references public.users (id) on delete cascade,
  attempt_id uuid references public.teach_attempts (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Abonnement : une ligne par personne. Pas de lien vers users : la ligne doit survivre
-- à la suppression du compte jusqu'à ce que Stripe soit prévenu et le prélèvement arrêté.
create table if not exists public.internal_teach_subscriptions (
  user_id                uuid primary key,
  stripe_customer_id     text,
  stripe_subscription_id text unique,
  session_id             text,
  status                 text not null default 'none',
  current_period_end     timestamptz,
  cancel_at_period_end   boolean not null default false,
  is_test                boolean not null default false,
  updated_at             timestamptz not null default now()
);

-- Journal d'audit interne : déjà présent en production (FADMIN), créé ici pour une base neuve.
do $$ begin
  if to_regclass('public.internal_audit_logs') is null then
    create table public.internal_audit_logs (
      id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
      actor text not null, request_id text not null, idempotency_key text not null unique,
      action text not null, user_id uuid not null, reason text, response jsonb
    );
    alter table public.internal_audit_logs enable row level security;
    revoke all on public.internal_audit_logs from anon, authenticated;
    grant select, insert on public.internal_audit_logs to service_role;
  end if;
end $$;
create index if not exists internal_audit_user_idx on public.internal_audit_logs (user_id, action, created_at);

-- ---------- Droits : chacun lit ses lignes, seul le serveur écrit ----------
alter table public.teach_past_papers enable row level security;
alter table public.teach_attempts enable row level security;
alter table public.teach_files enable row level security;
alter table public.internal_teach_subscriptions enable row level security;
revoke all on public.teach_past_papers, public.teach_attempts, public.teach_files, public.internal_teach_subscriptions from public, anon, authenticated;
grant select on public.teach_past_papers, public.teach_attempts to authenticated;
grant select, insert, update, delete on public.teach_past_papers, public.teach_attempts, public.teach_files, public.internal_teach_subscriptions to service_role;
drop policy if exists "teach papers own" on public.teach_past_papers;
create policy "teach papers own" on public.teach_past_papers for select using (auth.uid() = user_id);
drop policy if exists "teach attempts own" on public.teach_attempts;
create policy "teach attempts own" on public.teach_attempts for select using (auth.uid() = user_id);

-- ---------- Corrections utilisées ce mois-ci (une correction en échec est rendue) ----------
create or replace function public.teach_used(p_user uuid)
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from internal_audit_logs a
  where a.user_id = p_user and a.action = 'teach.correction'
    and a.created_at >= date_trunc('month', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris'
    and not exists (select 1 from internal_audit_logs e where e.idempotency_key = a.request_id || ':echec')
$$;

-- ---------- Dépôt d'une copie : limite du mois, pages et photo de l'annale en une seule opération ----------
create or replace function public.teach_start(p_user uuid, p_paper uuid, p_ue text, p_year int, p_duration int, p_files text[], p_quota int)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid := gen_random_uuid(); v_paper teach_past_papers; n int;
begin
  perform pg_advisory_xact_lock(hashtext('teach'), hashtext(p_user::text));
  if teach_used(p_user) >= p_quota then raise exception 'quota'; end if;
  if p_paper is not null then
    select * into v_paper from teach_past_papers where id = p_paper and user_id = p_user and ue_code = p_ue and year = p_year;
    if not found then raise exception 'annale'; end if;
  end if;
  insert into teach_attempts (id, user_id, past_paper_id, paper_snapshot, ue_code, year, duration_minutes, file_paths)
  values (v_id, p_user, p_paper,
    case when p_paper is not null then jsonb_build_object('title', v_paper.title, 'version', v_paper.version, 'subject', v_paper.subject_text,
      'rubric', v_paper.rubric_json, 'answer_key', v_paper.answer_key_text, 'pitfalls', v_paper.pitfalls_text) end,
    p_ue, p_year, p_duration, p_files);
  update teach_files set attempt_id = v_id where path = any (p_files) and user_id = p_user and attempt_id is null;
  get diagnostics n = row_count;
  if n <> cardinality(p_files) then raise exception 'pages'; end if;
  insert into internal_audit_logs (actor, request_id, idempotency_key, action, user_id)
  values ('membre', v_id::text, v_id::text, 'teach.correction', p_user);
  return v_id;
end $$;

-- ---------- Prise d'une copie par un correcteur : jamais deux fois en même temps ----------
create or replace function public.teach_claim(p_engine text, p_id uuid default null)
returns setof public.teach_attempts language sql security definer set search_path = public as $$
  update teach_attempts set status = 'running', engine = p_engine, claimed_at = now(), tries = tries + 1
  where id = (
    select id from teach_attempts
    where (p_id is null or id = p_id)
      and (status = 'queued' or (status = 'running' and claimed_at < now() - interval '20 minutes'))
    order by created_at limit 1 for update skip locked)
  returning *
$$;

revoke all on function public.teach_used(uuid) from public, anon, authenticated;
revoke all on function public.teach_start(uuid, uuid, text, int, int, text[], int) from public, anon, authenticated;
revoke all on function public.teach_claim(text, uuid) from public, anon, authenticated;
grant execute on function public.teach_used(uuid) to service_role;
grant execute on function public.teach_start(uuid, uuid, text, int, int, text[], int) to service_role;
grant execute on function public.teach_claim(text, uuid) to service_role;

-- ---------- Copies : espace privé, jamais d'adresse publique ----------
insert into storage.buckets (id, name, public) values ('copies', 'copies', false) on conflict (id) do nothing;
update storage.buckets set public = false, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg'] where id = 'copies';
