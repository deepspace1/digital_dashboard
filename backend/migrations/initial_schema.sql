-- Initial schema for Digital Horses (Supabase/Postgres)

-- users table will be managed by Supabase auth; store extended profile data here
CREATE TABLE profiles (
  id uuid REFERENCES auth.users ON DELETE CASCADE,
  full_name text,
  role text DEFAULT 'subscriber', -- 'subscriber', 'admin'
  charity_id uuid,
  charity_percentage numeric DEFAULT 0.10,
  created_at timestamptz DEFAULT now(),
  PRIMARY KEY (id)
);

CREATE TABLE charities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  image_url text,
  featured boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  provider text, -- e.g., 'stripe'
  provider_subscription_id text,
  plan text, -- 'monthly' | 'yearly'
  status text, -- 'active' | 'past_due' | 'canceled' | 'expired'
  current_period_end timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  score_date date NOT NULL,
  score_value int NOT NULL CHECK (score_value >= 1 AND score_value <= 45),
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, score_date)
);

-- Draws table represents a single monthly draw
CREATE TABLE draws (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  draw_date date NOT NULL,
  published boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE draw_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  draw_id uuid REFERENCES draws(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  numbers int[] NOT NULL,
  matched_count int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE winners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  draw_id uuid REFERENCES draws(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  match_type int, -- 5 | 4 | 3
  amount numeric,
  status text DEFAULT 'pending', -- 'pending' | 'paid'
  proof_url text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id),
  type text, -- 'subscription', 'payout', 'donation'
  amount numeric,
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id),
  charity_id uuid REFERENCES charities(id),
  amount numeric,
  created_at timestamptz DEFAULT now()
);

-- Indexes to help queries
CREATE INDEX idx_scores_user_date ON scores (user_id, score_date DESC);
CREATE INDEX idx_draw_entries_draw ON draw_entries (draw_id);
CREATE INDEX idx_winners_draw ON winners (draw_id);
