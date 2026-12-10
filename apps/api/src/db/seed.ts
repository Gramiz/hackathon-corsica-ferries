import { cabins, demoIncidents } from '@corsica/shared';
import type { PoolClient } from 'pg';
import { createPool } from './pool';
import { reservationFixtures } from '../fixtures';

async function insertFixtures(client: PoolClient) {
  for (const cabin of cabins) await client.query('INSERT INTO cabins(id, price_cents, occupied) VALUES($1, $2, $3) ON CONFLICT(id) DO NOTHING', [cabin.id, cabin.priceCents, ['5109', '6107', '6113'].includes(cabin.id)]);
  for (const incident of demoIncidents) await client.query('INSERT INTO incidents(edge_id, label) VALUES($1, $2) ON CONFLICT DO NOTHING', [incident.edgeId, incident.label]);
  for (const item of reservationFixtures) {
    // Nombre et types des cabines du billet : remis à jour à chaque seed (numéros non touchés).
    await client.query(`INSERT INTO reservations(ref, sailing_id, holder_name, passengers, vehicle, cabin_count, accessible, booked_at, cabin_types) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)
      ON CONFLICT(ref) DO UPDATE SET cabin_count = EXCLUDED.cabin_count, accessible = EXCLUDED.accessible, cabin_types = EXCLUDED.cabin_types`,
      [item.ref, item.sailingId, item.holderName, JSON.stringify(item.passengers), item.vehicle ? JSON.stringify(item.vehicle) : null, item.cabinTypes.length,
        item.cabinTypes.some(type => type.accessible), item.bookedAt, JSON.stringify(item.cabinTypes)]);
    for (const cabinId of item.cabins ?? []) await client.query('INSERT INTO reservation_cabins(reservation_ref, cabin_id, sailing_id, chosen_by_ref, chosen_at) VALUES($1,$2,$3,$1,$4) ON CONFLICT DO NOTHING', [item.ref, cabinId, item.sailingId, item.bookedAt]);
  }
}
export async function seed(pool: ReturnType<typeof createPool>) {
  const client = await pool.connect();
  try { await client.query('BEGIN'); await insertFixtures(client); await client.query('COMMIT'); }
  catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
}
/** Remet les dossiers de démonstration dans leur état initial (groupes et choix effacés). */
export async function resetDemo(pool: ReturnType<typeof createPool>) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM travel_group_members'); await client.query('DELETE FROM travel_groups');
    await client.query('DELETE FROM vehicle_parking');
    await client.query('DELETE FROM reservation_cabins'); await client.query('DELETE FROM reservations');
    await insertFixtures(client);
    await client.query('COMMIT');
  } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
}
if (process.argv[1]?.endsWith('seed.ts')) {
  const pool = createPool();
  try { await seed(pool); console.log('Cabines, incidents et dossiers de démonstration prêts.'); } finally { await pool.end(); }
}
