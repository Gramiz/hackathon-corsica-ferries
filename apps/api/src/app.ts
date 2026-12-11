import Fastify from 'fastify';
import websocket from '@fastify/websocket';
import cors from '@fastify/cors';
import { registerVessels } from './vessels';
import { registerReservations } from './reservations';
import { registerWallet, type WalletConfig } from './wallet';
import { resetDemo } from './db/seed';
import { createHash, randomBytes } from 'node:crypto';
import type { Pool } from 'pg';
import type { WebSocket } from 'ws';
import { cabins, type BoatState, type ChangeEvent, type DemoSession, type Role } from '@corsica/shared';

const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
type Session = { role: Role; group_id: string };
const sailingFor = (request: { headers: Record<string, unknown> }) => typeof request.headers['x-sailing-id'] === 'string' ? request.headers['x-sailing-id'] as string : 'legacy';
export async function buildApp(pool: Pool, options: { demoMode: boolean; logger?: boolean; wallet?: WalletConfig; walletLinkTtlMs?: number }) {
  const app = Fastify({ logger: options.logger ?? false, bodyLimit: 16_384 });
  const allowedOrigins=(process.env.CORS_ORIGINS ?? 'http://localhost:8081,http://127.0.0.1:8081').split(',').map(origin => origin.trim()).filter(Boolean);
  await app.register(cors,{ origin: allowedOrigins,methods: ['GET','POST','PUT','DELETE','OPTIONS'],allowedHeaders: ['Content-Type','Authorization','x-sailing-id'] });
  await app.register(websocket);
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
  async function authorize(request: { headers: { authorization?: string } }, reply: { code: (code: number) => { send: (body: object) => unknown } }) {
    const session = await sessionFor(request.headers.authorization?.replace(/^Bearer /, ''));
    if (!session) { reply.code(401).send({ message: 'Session expirée. Reconnectez-vous.' }); return undefined; }
    return session;
  }
  app.get('/health', async () => { await pool.query('SELECT 1'); return { status: 'ok', demoMode: options.demoMode }; });
  // Session passager fixe : le voyageur est réputé déjà connecté au site de réservation.
  app.post<{ Body: { role: 'passenger'; groupCode?: string } }>('/demo/sessions', {
    schema: { body: { type: 'object', additionalProperties: false, required: ['role'], properties: { role: { enum: ['passenger'] }, groupCode: { type: 'string', pattern: '^[A-Z0-9]{4,12}$' } } } },
  }, async (request, reply) => {
    if (!options.demoMode) return reply.code(404).send({ message: 'Comptes de démonstration désactivés.' });
    const token = randomBytes(32).toString('hex');
    const groupId = request.body.groupCode ?? 'CORSICA';
    await pool.query('INSERT INTO sessions(token_hash, role, group_id) VALUES($1,$2,$3)', [tokenHash(token), 'passenger', groupId]);
    return { token, role: 'passenger', groupId } satisfies DemoSession;
  });
  app.post('/demo/reset', async (request, reply) => {
    if (!options.demoMode) return reply.code(404).send({ message: 'Comptes de démonstration désactivés.' });
    if (!await authorize(request, reply)) return;
    await resetDemo(pool); publish('selection');
    return { ok: true };
  });
  app.get('/state', async (request, reply): Promise<BoatState | unknown> => {
    if (!await authorize(request, reply)) return;
    const sailingId = sailingFor(request);
    const [available, recorded, incidentRows] = await Promise.all([
      pool.query<{ id: string; price_cents: number; occupied: boolean }>('SELECT * FROM cabins ORDER BY id'),
      pool.query<{ cabin_id: string }>('SELECT cabin_id FROM reservation_cabins WHERE sailing_id = $1', [sailingId]),
      pool.query('SELECT edge_id AS "edgeId", label, active FROM incidents ORDER BY edge_id'),
    ]);
    const priceById = new Map(available.rows.map(c => [c.id, c.price_cents]));
    return {
      cabins: cabins.map(c => ({ ...c, priceCents: priceById.get(c.id) ?? c.priceCents })),
      occupiedCabinIds: [...new Set([...available.rows.filter(c => c.occupied).map(c => c.id), ...recorded.rows.map(c => c.cabin_id)])],
      incidents: incidentRows.rows,
    };
  });
  registerReservations(app, pool, options.demoMode, authorize, publish);
  registerVessels(app, pool, authorize);
  registerWallet(app, pool, options.demoMode, authorize, options.wallet, options.walletLinkTtlMs);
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
