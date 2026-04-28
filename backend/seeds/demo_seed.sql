-- Demo seed data for Digital Horses.
-- Run after the full reset or repair migrations.
-- This script avoids writing into auth.users directly. Create app users via Supabase Auth signup first.

begin;

insert into public.charities (id, name, description, image_url, featured)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'Fairway Futures',
    'Supports junior golf programs and youth coaching access.',
    'https://images.unsplash.com/photo-1517466787929-bc90951d0974?auto=format&fit=crop&w=800&q=80',
    true
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'Green Hope Foundation',
    'Funds mental health and recovery programs through community sport.',
    'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=80',
    false
  ),
  (
    '33333333-3333-3333-3333-333333333333',
    'Open Hands Relief',
    'Provides emergency support and local volunteer initiatives.',
    'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=800&q=80',
    false
  )
on conflict (id) do update
set
  name = excluded.name,
  description = excluded.description,
  image_url = excluded.image_url,
  featured = excluded.featured;

insert into public.draws (id, draw_date, published)
values
  ('44444444-4444-4444-4444-444444444444', date '2026-04-30', true),
  ('55555555-5555-5555-5555-555555555555', date '2026-05-31', false)
on conflict (id) do update
set
  draw_date = excluded.draw_date,
  published = excluded.published;

commit;

-- Optional user-linked demo data
-- Replace the UUIDs below with real auth.users ids after creating test accounts.
--
-- insert into public.profiles (id, full_name, role, charity_id, charity_percentage)
-- values
--   ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Demo Subscriber', 'subscriber', '11111111-1111-1111-1111-111111111111', 0.10),
--   ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Admin User', 'admin', '22222222-2222-2222-2222-222222222222', 0.15)
-- on conflict (id) do update
-- set
--   full_name = excluded.full_name,
--   role = excluded.role,
--   charity_id = excluded.charity_id,
--   charity_percentage = excluded.charity_percentage;
--
-- insert into public.subscriptions (user_id, provider, provider_subscription_id, plan, status, current_period_end)
-- values
--   ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'stripe', 'sub_demo_monthly_001', 'monthly', 'active', now() + interval '30 days');
--
-- insert into public.scores (user_id, score_date, score_value)
-- values
--   ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', date '2026-04-01', 32),
--   ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', date '2026-04-06', 29),
--   ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', date '2026-04-12', 35),
--   ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', date '2026-04-18', 31),
--   ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', date '2026-04-24', 34)
-- on conflict (user_id, score_date) do update
-- set score_value = excluded.score_value;
--
-- insert into public.draw_entries (draw_id, user_id, numbers, matched_count)
-- values
--   ('44444444-4444-4444-4444-444444444444', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', array[4, 11, 18, 23, 41], 3);
--
-- insert into public.winners (draw_id, user_id, match_type, amount, status)
-- values
--   ('44444444-4444-4444-4444-444444444444', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 3, 120.00, 'pending');
--
-- insert into public.donations (user_id, charity_id, amount)
-- values
--   ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 9.99);
--
-- insert into public.transactions (user_id, type, amount, metadata)
-- values
--   (
--     'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
--     'subscription',
--     19.99,
--     '{"plan":"monthly","source":"demo-seed"}'::jsonb
--   );
