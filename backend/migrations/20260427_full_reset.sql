-- Full reset for the Digital Horses Supabase schema.
-- Run this only in a fresh/dev project where you are okay removing existing app data.

begin;

create extension if not exists pgcrypto;

drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();

drop table if exists public.donations cascade;
drop table if exists public.transactions cascade;
drop table if exists public.winners cascade;
drop table if exists public.draw_entries cascade;
drop table if exists public.draws cascade;
drop table if exists public.scores cascade;
drop table if exists public.subscriptions cascade;
drop table if exists public.charities cascade;
drop table if exists public.profiles cascade;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  role text not null default 'subscriber',
  charity_id uuid,
  charity_percentage numeric not null default 0.10 check (charity_percentage >= 0.10 and charity_percentage <= 1.00),
  created_at timestamptz not null default now()
);

create table public.charities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  image_url text,
  featured boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles
  add constraint profiles_charity_id_fkey
  foreign key (charity_id) references public.charities(id) on delete set null;

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null default 'stripe',
  provider_subscription_id text,
  plan text not null check (plan in ('monthly', 'yearly')),
  status text not null check (status in ('active', 'past_due', 'canceled', 'expired')),
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);

create table public.scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  score_date date not null,
  score_value int not null check (score_value >= 1 and score_value <= 45),
  created_at timestamptz not null default now(),
  unique (user_id, score_date)
);

create table public.draws (
  id uuid primary key default gen_random_uuid(),
  draw_date date not null unique,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.draw_entries (
  id uuid primary key default gen_random_uuid(),
  draw_id uuid not null references public.draws(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  numbers int[] not null,
  matched_count int not null default 0 check (matched_count between 0 and 5),
  created_at timestamptz not null default now(),
  check (cardinality(numbers) = 5)
);

create table public.winners (
  id uuid primary key default gen_random_uuid(),
  draw_id uuid not null references public.draws(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  match_type int not null check (match_type in (3, 4, 5)),
  amount numeric not null default 0,
  status text not null default 'pending' check (status in ('pending', 'paid')),
  proof_url text,
  created_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  type text not null check (type in ('subscription', 'payout', 'donation')),
  amount numeric not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.donations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  charity_id uuid not null references public.charities(id) on delete cascade,
  amount numeric not null,
  created_at timestamptz not null default now()
);

create index idx_scores_user_date on public.scores (user_id, score_date desc);
create index idx_draw_entries_draw on public.draw_entries (draw_id);
create index idx_winners_draw on public.winners (draw_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    full_name,
    charity_id,
    charity_percentage
  )
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'charity_id', '')::uuid,
    coalesce((new.raw_user_meta_data ->> 'charity_percentage')::numeric, 0.10)
  )
  on conflict (id) do update
  set
    full_name = coalesce(excluded.full_name, profiles.full_name),
    charity_id = coalesce(excluded.charity_id, profiles.charity_id),
    charity_percentage = coalesce(excluded.charity_percentage, profiles.charity_percentage);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.charities enable row level security;
alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.scores enable row level security;
alter table public.draws enable row level security;
alter table public.draw_entries enable row level security;
alter table public.winners enable row level security;
alter table public.transactions enable row level security;
alter table public.donations enable row level security;

create policy "Public can read charities"
on public.charities
for select
to anon, authenticated
using (true);

create policy "Authenticated users can read own profile"
on public.profiles
for select
to authenticated
using (auth.uid() = id);

create policy "Authenticated users can update own profile"
on public.profiles
for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "Authenticated users can insert own profile"
on public.profiles
for insert
to authenticated
with check (auth.uid() = id);

create policy "Authenticated users can read own subscriptions"
on public.subscriptions
for select
to authenticated
using (auth.uid() = user_id);

create policy "Authenticated users can read own scores"
on public.scores
for select
to authenticated
using (auth.uid() = user_id);

create policy "Authenticated users can insert own scores"
on public.scores
for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Authenticated users can update own scores"
on public.scores
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Authenticated users can delete own scores"
on public.scores
for delete
to authenticated
using (auth.uid() = user_id);

create policy "Authenticated users can read draws"
on public.draws
for select
to authenticated
using (true);

create policy "Authenticated users can read own draw entries"
on public.draw_entries
for select
to authenticated
using (auth.uid() = user_id);

create policy "Authenticated users can read own winnings"
on public.winners
for select
to authenticated
using (auth.uid() = user_id);

create policy "Authenticated users can read own transactions"
on public.transactions
for select
to authenticated
using (auth.uid() = user_id);

create policy "Authenticated users can read donations"
on public.donations
for select
to authenticated
using (auth.uid() = user_id);

commit;
