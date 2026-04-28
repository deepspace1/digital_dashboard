-- Repairs partially applied Digital Horses schemas.
-- Safe to run on Supabase projects where some public tables already exist.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  role text default 'subscriber',
  charity_id uuid,
  charity_percentage numeric default 0.10,
  created_at timestamptz default now()
);

alter table if exists public.profiles
  add column if not exists full_name text,
  add column if not exists role text default 'subscriber',
  add column if not exists charity_id uuid,
  add column if not exists charity_percentage numeric default 0.10,
  add column if not exists created_at timestamptz default now();

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  provider text,
  provider_subscription_id text,
  plan text,
  status text,
  current_period_end timestamptz,
  created_at timestamptz default now()
);

alter table if exists public.subscriptions
  add column if not exists user_id uuid,
  add column if not exists provider text,
  add column if not exists provider_subscription_id text,
  add column if not exists plan text,
  add column if not exists status text,
  add column if not exists current_period_end timestamptz,
  add column if not exists created_at timestamptz default now();

create table if not exists public.draw_entries (
  id uuid primary key default gen_random_uuid(),
  draw_id uuid references public.draws(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  numbers int[] not null,
  matched_count int default 0,
  created_at timestamptz default now()
);

alter table if exists public.draw_entries
  add column if not exists draw_id uuid,
  add column if not exists user_id uuid,
  add column if not exists numbers int[],
  add column if not exists matched_count int default 0,
  add column if not exists created_at timestamptz default now();

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id),
  type text,
  amount numeric,
  metadata jsonb,
  created_at timestamptz default now()
);

alter table if exists public.transactions
  add column if not exists user_id uuid,
  add column if not exists type text,
  add column if not exists amount numeric,
  add column if not exists metadata jsonb,
  add column if not exists created_at timestamptz default now();

create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id),
  charity_id uuid references public.charities(id),
  amount numeric,
  created_at timestamptz default now()
);

alter table if exists public.donations
  add column if not exists user_id uuid,
  add column if not exists charity_id uuid,
  add column if not exists amount numeric,
  add column if not exists created_at timestamptz default now();

alter table if exists public.charities
  add column if not exists description text,
  add column if not exists image_url text,
  add column if not exists featured boolean default false,
  add column if not exists created_at timestamptz default now();

alter table if exists public.scores
  add column if not exists created_at timestamptz default now();

alter table if exists public.draws
  add column if not exists published boolean default false,
  add column if not exists created_at timestamptz default now();

alter table if exists public.winners
  add column if not exists status text default 'pending',
  add column if not exists proof_url text,
  add column if not exists created_at timestamptz default now();

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'scores_user_id_score_date_key'
  ) then
    alter table public.scores
      add constraint scores_user_id_score_date_key unique (user_id, score_date);
  end if;
end
$$;

create index if not exists idx_scores_user_date on public.scores (user_id, score_date desc);
create index if not exists idx_draw_entries_draw on public.draw_entries (draw_id);
create index if not exists idx_winners_draw on public.winners (draw_id);
