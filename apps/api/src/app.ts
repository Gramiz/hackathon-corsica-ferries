import Fastify from 'fastify';
import websocket from '@fastify/websocket';
import cors from '@fastify/cors';
import { registerAccounts } from './accounts';
import { bookingBodySchema, selectionBodySchema } from './reservation-schema';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import type { WebSocket } from 'ws';
import { cabins, resolveJourney, createSelectionResult, selectionIssue, type JourneySearch, type BoatState, type ChangeEvent, type DemoSession, type Role } from '@corsica/shared';

const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
type Session = { role: Role; group_id: string };
const sailingFor = (request: { headers: Record<string, unknown> }) => typeof request.headers['x-sailing-id'] === 'string' ? request.headers['x-sailing-id'] as string : 'legacy';
export async function buildApp(pool: Pool, options: { demoMode: boolean; logger?: boolean }) {
  const app = Fastify({ logger: options.logger ?? false, bodyLimit: 16_384 });
  const allowedOrigins=(process.env.CORS_ORIGINS ?? 'http://localhost:8081,http://127.0.0.1:8081').split(',').map(origin => origin.trim()).filter(Boolean);
  await app.register(cors,{ origin: allowedOrigins,methods: ['GET','POST','PATCH','OPTIONS'],allowedHeaders: ['Content-Type','Authorization','x-sailing-id'] });
  await app.register(websocket);
  registerAccounts(app, pool, options.demoMode);
  const clients = new Set<WebSocket>();
  const publish = (reason: ChangeEvent['reason']) => {
    const message = JSON.stringify({ type: 'state.changed', reason } satisfies ChangeEvent);
    for (const socket of clients) if (socket.readyState === 1) socket.send(message);
  };
  async function sessionFor(token: string | undefined): Promise<Session | undefined> {
    if (!token || token.length > 200) return undefined;
    const { rows } = await pool.query<Session>('SELECT role, group_id FROM sessions WHERE token_hash = $1 AND created_at > now() - interval \'7 days\'', [tokenHash(token)]);
    return rows[0];
  }
  async function authorize(request: { headers: { authorization?: string } }, reply: { code: (code: number) => { send: (body: object) => unknown } }, role?: Role) {
    const session = await sessionFor(request.headers.authorization?.replace(/^Bearer /, ''));
    if (!session) { reply.code(401).send({ message: 'Session expirée. Reconnectez-vous.' }); return undefined; }
    if (role && session.role !== role) { reply.code(403).send({ message: 'Cette action est réservée à l’équipage.' }); return undefined; }
    return session;
  }
  app.get('/health', async () => { await pool.query('SELECT 1'); return { status: 'ok', demoMode: options.demoMode }; });
  app.post<{ Body: { role: Role; groupCode?: string } }>('/demo/sessions', {
    schema: { body: { type: 'object', additionalProperties: false, required: ['role'], properties: { role: { enum: ['passenger', 'crew'] }, groupCode: { type: 'string', pattern: '^[A-Z0-9]{4,12}$' } } } },
  }, async (request, reply) => {
    if (!options.demoMode) return reply.code(404).send({ message: 'Comptes de démonstration désactivés.' });
    const token = randomBytes(32).toString('hex');
    const groupId = request.body.groupCode ?? 'CORSICA';
    await pool.query('INSERT INTO sessions(token_hash, role, group_id) VALUES($1,$2,$3)', [tokenHash(token), request.body.role, groupId]);
    return { token, role: request.body.role, groupId } satisfies DemoSession;
  });
  app.get('/state', async (request, reply): Promise<BoatState | unknown> => {
    const session = await authorize(request, reply); if (!session) return;
    const sailingId = sailingFor(request);
    const [available, bookingRows, requestRows, incidentRows] = await Promise.all([
      pool.query<{ id: string; price_cents: number; occupied: boolean }>('SELECT * FROM cabins ORDER BY id'),
      pool.query('SELECT b.id, b.group_id AS "groupId", b.total_cents AS "totalCents", b.created_at AS "createdAt", b.sailing_id AS "sailingId", b.journey, COALESCE(array_agg(bc.cabin_id ORDER BY bc.cabin_id) FILTER (WHERE bc.cabin_id IS NOT NULL), ARRAY[]::text[]) AS "cabinIds" FROM bookings b LEFT JOIN booking_cabins bc ON b.id = bc.booking_id WHERE b.group_id = $1 GROUP BY b.id ORDER BY b.created_at DESC', [session.group_id]),
      session.role === 'crew'
        ? pool.query('SELECT id, cabin_id AS "cabinId", sailing_id AS "sailingId", status, created_at AS "createdAt" FROM opening_requests WHERE sailing_id = $1 ORDER BY cabin_id', [sailingId])
        : pool.query('SELECT r.id, r.cabin_id AS "cabinId", r.status, r.created_at AS "createdAt" FROM opening_requests r JOIN booking_cabins bc ON bc.cabin_id = r.cabin_id AND bc.sailing_id = r.sailing_id JOIN bookings b ON b.id = bc.booking_id WHERE b.group_id = $1 AND r.sailing_id = $2 ORDER BY r.created_at', [session.group_id, sailingId]),
      pool.query('SELECT edge_id AS "edgeId", label, active FROM incidents ORDER BY edge_id'),
    ]);
    const priceById = new Map(available.rows.map(c => [c.id, c.price_cents]));
    const booked = await pool.query<{ cabin_id: string }>('SELECT cabin_id FROM booking_cabins WHERE sailing_id = $1', [sailingId]);
    return {
      cabins: cabins.map(c => ({ ...c, priceCents: priceById.get(c.id) ?? c.priceCents })),
      occupiedCabinIds: [...available.rows.filter(c => c.occupied).map(c => c.id), ...booked.rows.map(c => c.cabin_id)],
      bookings: bookingRows.rows, requests: requestRows.rows, incidents: incidentRows.rows,
    };
  });
  app.post<{ Body: { reservationId: string; cabinIds: string[]; journey: { sailingId: string; search: JourneySearch } } }>('/selection/validate', {
    schema: { body: selectionBodySchema },
  }, async (request,reply) => {
    if (!options.demoMode) return reply.code(404).send({ message: 'Parcours d’intégration de démonstration désactivé.' });
    const session = await authorize(request,reply); if (!session) return;
    if (session.role!=='passenger') return reply.code(403).send({ message: 'Utilisez le parcours passager pour choisir des cabines.' });
    const journey = resolveJourney(request.body.journey.search,request.body.journey.sailingId);
    if (!journey) return reply.code(400).send({ message: 'Cette traversée de démonstration est inconnue.' });
    const issue = selectionIssue(journey,request.body.cabinIds);
    if (issue) return reply.code(400).send({ message: issue });
    const { rows } = await pool.query<{ id: string; price_cents: number }>(
      'SELECT c.id,c.price_cents FROM cabins c WHERE c.id = ANY($1::text[]) AND NOT c.occupied AND NOT EXISTS (SELECT 1 FROM booking_cabins b WHERE b.cabin_id = c.id AND b.sailing_id = $2) ORDER BY c.id',
      [request.body.cabinIds,journey.sailing.id]);
    if (rows.length!==request.body.cabinIds.length) return reply.code(409).send({ message: 'Une cabine vient d’être réservée. Actualisez votre sélection.' });
    const chosen = rows.map(row => ({ ...cabins.find(cabin => cabin.id===row.id)!,priceCents: row.price_cents }));
    return createSelectionResult({ version: 1,reservationId: request.body.reservationId,journey },chosen);
  });
  app.post<{ Body: { cabinIds: string[]; journey?: { sailingId: string; search: JourneySearch } } }>('/bookings', {
    schema: { body: bookingBodySchema },
  }, async (request, reply) => {
    const session = await authorize(request, reply); if (!session) return;
    if (session.role !== 'passenger') return reply.code(403).send({ message: 'Utilisez le parcours passager pour réserver.' });
    const ids = [...request.body.cabinIds].sort();
    const journey = request.body.journey ? resolveJourney(request.body.journey.search, request.body.journey.sailingId) : null;
    if (request.body.journey && !journey) return reply.code(400).send({ message: 'Cette traversée de démonstration est inconnue.' });
    if (!journey && !ids.length) return reply.code(400).send({ message: 'Choisissez au moins une cabine.' });
    const sailingId = journey?.sailing.id ?? sailingFor(request);
    if (journey) {
      const issue = selectionIssue(journey,ids);
      if (issue) return reply.code(400).send({ message: issue });
    }

    const client = await pool.connect();
    let result;
    try {
      await client.query('BEGIN');
      const { rows } = await client.query<{ id: string; occupied: boolean; price_cents: number }>('SELECT * FROM cabins WHERE id = ANY($1::text[]) ORDER BY id FOR UPDATE', [ids]);
      const existing = await client.query('SELECT cabin_id FROM booking_cabins WHERE cabin_id = ANY($1::text[]) AND sailing_id = $2', [ids, sailingId]);
      if (rows.length !== ids.length || rows.some(c => c.occupied) || existing.rowCount) {
        await client.query('ROLLBACK');
        return reply.code(409).send({ message: 'Une cabine vient d’être réservée. Choisissez une autre combinaison.' });
      }
      const totalCents = rows.reduce((total, c) => total + c.price_cents, journey?.crossingCents ?? 0);
      const id = randomUUID();
      await client.query('INSERT INTO bookings(id, group_id, total_cents, sailing_id, journey) VALUES($1,$2,$3,$4,$5)', [id, session.group_id, totalCents, sailingId, journey ? JSON.stringify(journey) : null]);
      for (const cabinId of ids) await client.query('INSERT INTO booking_cabins(cabin_id, booking_id, sailing_id) VALUES($1,$2,$3)', [cabinId, id, sailingId]);
      await client.query('COMMIT');
      result = { id, cabinIds: ids, groupId: session.group_id, totalCents, sailingId, journey };
    } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
    publish('booking');
    return reply.code(201).send(result);
  });
  app.post<{ Params: { cabinId: string } }>('/cabins/:cabinId/opening', async (request, reply) => {
    const session = await authorize(request, reply); if (!session) return;
    const sailingId = sailingFor(request);
    const owns = await pool.query('SELECT 1 FROM booking_cabins bc JOIN bookings b ON b.id = bc.booking_id WHERE bc.cabin_id = $1 AND b.group_id = $2 AND bc.sailing_id = $3', [request.params.cabinId, session.group_id, sailingId]);
    if (!owns.rowCount) return reply.code(403).send({ message: 'Cette cabine n’appartient pas à votre groupe.' });
    const { rows } = await pool.query('INSERT INTO opening_requests(id, cabin_id, sailing_id) VALUES($1,$2,$3) ON CONFLICT(cabin_id, sailing_id) DO UPDATE SET cabin_id = EXCLUDED.cabin_id RETURNING id, cabin_id AS "cabinId", status', [randomUUID(), request.params.cabinId, sailingId]);
    publish('opening'); return rows[0];
  });
  app.patch<{ Params: { id: string }; Body: { status: 'on_the_way' | 'opened' } }>('/crew/requests/:id', {
    schema: { body: { type: 'object', additionalProperties: false, required: ['status'], properties: { status: { enum: ['on_the_way', 'opened'] } } } },
  }, async (request, reply) => {
    if (!await authorize(request, reply, 'crew')) return;
    const { rows } = await pool.query('UPDATE opening_requests SET status = $1 WHERE id = $2 AND (status = $1 OR (status = \'waiting\' AND $1 = \'on_the_way\') OR (status = \'on_the_way\' AND $1 = \'opened\')) RETURNING id, status', [request.body.status, request.params.id]);
    if (!rows.length) return reply.code(409).send({ message: 'Cette demande a changé. Actualisez la liste.' });
    publish('opening'); return rows[0];
  });
  app.patch<{ Params: { edgeId: string }; Body: { active: boolean } }>('/crew/incidents/:edgeId', {
    schema: { body: { type: 'object', additionalProperties: false, required: ['active'], properties: { active: { type: 'boolean' } } } },
  }, async (request, reply) => {
    if (!await authorize(request, reply, 'crew')) return;
    const { rows } = await pool.query('UPDATE incidents SET active = $1 WHERE edge_id = $2 RETURNING edge_id', [request.body.active, request.params.edgeId]);
    if (!rows.length) return reply.code(404).send({ message: 'Équipement inconnu.' });
    publish('incident'); return { ok: true };
  });
  // Session envoyée dans le premier message, jamais dans l’URL ni les logs d’accès.
  app.get('/events', { websocket: true }, (socket) => {
    let authenticated = false;
    const timeout = setTimeout(() => socket.close(1008, 'Authentication required'), 5000);
    socket.on('message', async (raw) => {
      if (authenticated) return;
      try {
        const message = JSON.parse(raw.toString());
        const session = await sessionFor(typeof message.token === 'string' ? message.token : undefined);
        if (!session) { socket.close(1008, 'Unauthorized'); return; }
        authenticated = true; clearTimeout(timeout); clients.add(socket);
        socket.send(JSON.stringify({ type: 'connected' }));
      } catch { socket.close(1008, 'Invalid authentication'); }
    });
    socket.on('close', () => { clearTimeout(timeout); clients.delete(socket); });
    socket.on('error', () => { clearTimeout(timeout); clients.delete(socket); });
  });
  app.setErrorHandler((error, request, reply) => {
    request.log.error(error);
    const candidate = error && typeof error === 'object' && 'statusCode' in error ? error.statusCode : undefined;
    const status = typeof candidate === 'number' && candidate >= 400 && candidate < 500 ? candidate : 500;
    reply.code(status).send({ message: status === 400 ? 'Vérifiez les informations saisies.' : status < 500 ? 'Action impossible.' : 'Le service est momentanément indisponible.' });
  });
  return app;
}
