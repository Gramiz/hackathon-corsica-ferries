-- NULL distinguishes legacy browser-only choices from an explicitly empty selection.
ALTER TABLE reservations ADD COLUMN onboard_services jsonb DEFAULT NULL
  CHECK (onboard_services IS NULL OR jsonb_typeof(onboard_services) = 'object');
