CREATE TABLE IF NOT EXISTS demo_accounts (
  id uuid PRIMARY KEY,
  email text UNIQUE NOT NULL,
  name text NOT NULL,
  password_hash text NOT NULL,
  group_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS demo_account_sessions (
  token_hash text PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES demo_accounts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
