import { createPool } from './pool';
import { reservationFixtures } from '../fixtures';

// Efface les cabines choisies sur le plan : le billet garde son nombre et ses types de cabine.
//   npm run db:clear-cabins                     → tous les dossiers (les cabines prévues par la démo, ex. Julie, sont remises)
//   npm run db:clear-cabins -- DEMO-FAMILLE-001 → un seul dossier (plusieurs références possibles)
const refs = process.argv.slice(2).map(ref => ref.trim().toUpperCase()).filter(Boolean);
const pool = createPool();
const client = await pool.connect();
try {
  await client.query('BEGIN');
  const removed = refs.length
    ? await client.query('DELETE FROM reservation_cabins WHERE reservation_ref = ANY($1::text[])', [refs])
    : await client.query('DELETE FROM reservation_cabins');
  let restored = 0;
  if (!refs.length) for (const item of reservationFixtures) for (const cabinId of item.cabins ?? []) {
    restored += (await client.query('INSERT INTO reservation_cabins(reservation_ref, cabin_id, sailing_id, chosen_by_ref, chosen_at) VALUES($1,$2,$3,$1,$4) ON CONFLICT DO NOTHING',
      [item.ref, cabinId, item.sailingId, item.bookedAt])).rowCount ?? 0;
  }
  await client.query('COMMIT');
  console.log(refs.length
    ? `${removed.rowCount} cabine(s) effacée(s) pour ${refs.join(', ')}.`
    : `${removed.rowCount} cabine(s) effacée(s) ; ${restored} cabine(s) des dossiers de démonstration remises (Julie, remplissage).`);
} catch (error) { await client.query('ROLLBACK'); throw error; }
finally { client.release(); await pool.end(); }
