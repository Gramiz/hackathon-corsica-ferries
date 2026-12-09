import { cabins, demoIncidents } from '@corsica/shared';
import { createPool } from './pool';
export async function seed(pool: ReturnType<typeof createPool>) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const cabin of cabins) await client.query('INSERT INTO cabins(id, price_cents, occupied) VALUES($1, $2, $3) ON CONFLICT(id) DO NOTHING', [cabin.id, cabin.priceCents, ['5109', '6107', '6113'].includes(cabin.id)]);
    for (const incident of demoIncidents) await client.query('INSERT INTO incidents(edge_id, label) VALUES($1, $2) ON CONFLICT DO NOTHING', [incident.edgeId, incident.label]);
    await client.query('COMMIT');
  } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
}
if (process.argv[1]?.endsWith('seed.ts')) {
  const pool = createPool();
  try { await seed(pool); console.log('Cabines et incidents de démonstration prêts.'); } finally { await pool.end(); }
}
