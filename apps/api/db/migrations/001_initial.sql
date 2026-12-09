CREATE TABLE IF NOT EXISTS cabins (
  id text PRIMARY KEY,
  price_cents integer NOT NULL CHECK (price_cents >= 0),
  occupied boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  role text NOT NULL CHECK (role IN ('passenger', 'crew')),
  group_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY,
  group_id text NOT NULL,
  total_cents integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS booking_cabins (
  cabin_id text PRIMARY KEY REFERENCES cabins(id),
  booking_id uuid NOT NULL REFERENCES bookings(id)
);
CREATE TABLE IF NOT EXISTS incidents (
  edge_id text PRIMARY KEY,
  label text NOT NULL,
  active boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS opening_requests (
  id uuid PRIMARY KEY,
  cabin_id text UNIQUE NOT NULL REFERENCES booking_cabins(cabin_id),
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'on_the_way', 'opened')),
  created_at timestamptz NOT NULL DEFAULT now()
);
