-- Dossiers du moteur de réservation (simulé) et cabines enregistrées par le module.
DROP TABLE IF EXISTS opening_requests;
DROP TABLE IF EXISTS demo_account_sessions;
DROP TABLE IF EXISTS demo_accounts;
CREATE TABLE IF NOT EXISTS reservations (
  ref text PRIMARY KEY,
  sailing_id text NOT NULL,
  holder_name text NOT NULL,
  passengers jsonb NOT NULL,
  vehicle jsonb,
  cabin_count integer NOT NULL CHECK (cabin_count BETWEEN 0 AND 4),
  accessible boolean NOT NULL DEFAULT false,
  booked_at timestamptz NOT NULL DEFAULT now(),
  -- Dossier d'un proche lié pour dormir à côté (cas « Julie »).
  linked_ref text REFERENCES reservations(ref) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS reservation_cabins (
  reservation_ref text NOT NULL REFERENCES reservations(ref) ON DELETE CASCADE,
  cabin_id text NOT NULL REFERENCES cabins(id),
  sailing_id text NOT NULL,
  chosen_by_ref text NOT NULL REFERENCES reservations(ref) ON DELETE CASCADE,
  chosen_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (reservation_ref, cabin_id),
  UNIQUE (cabin_id, sailing_id)
);
CREATE INDEX IF NOT EXISTS reservation_cabins_sailing ON reservation_cabins(sailing_id);
CREATE TABLE IF NOT EXISTS travel_groups (
  id uuid PRIMARY KEY,
  code text UNIQUE NOT NULL,
  sailing_id text NOT NULL,
  captain_ref text NOT NULL REFERENCES reservations(ref) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS travel_group_members (
  group_id uuid NOT NULL REFERENCES travel_groups(id) ON DELETE CASCADE,
  reservation_ref text UNIQUE NOT NULL REFERENCES reservations(ref) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (group_id, reservation_ref)
);
