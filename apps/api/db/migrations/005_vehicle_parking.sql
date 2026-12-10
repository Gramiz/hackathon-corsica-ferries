-- Place de parking scannée par le passager (QR code sur la place), une par billet avec véhicule.
-- Une place n'accueille qu'un véhicule par traversée ; rescanner une autre place remplace la précédente.
CREATE TABLE IF NOT EXISTS vehicle_parking (
  reservation_ref text PRIMARY KEY REFERENCES reservations(ref) ON DELETE CASCADE,
  sailing_id text NOT NULL,
  spot_id text NOT NULL,
  saved_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (sailing_id, spot_id)
);
