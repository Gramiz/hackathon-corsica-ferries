-- Le billet enregistre le type de chaque cabine (hublot, PMR) ; le numéro est choisi ensuite sur le plan.
ALTER TABLE reservations ADD COLUMN IF NOT EXISTS cabin_types jsonb NOT NULL DEFAULT '[]'::jsonb;
UPDATE reservations r SET cabin_types = (
  SELECT jsonb_agg(jsonb_build_object('window', false, 'accessible', r.accessible AND n = 1))
  FROM generate_series(1, r.cabin_count) n
) WHERE r.cabin_count > 0 AND r.cabin_types = '[]'::jsonb;
