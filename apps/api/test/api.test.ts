import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import WebSocket from 'ws';
import { buildApp } from '../src/app';
import { databaseUrl } from '../src/db/pool';
import { migrate } from '../src/db/migrate';
import { seed } from '../src/db/seed';
import { defaultSearch,demoSailings } from '@corsica/shared';

const schema = `test_${randomUUID().replaceAll('-', '')}`;
const admin = new Pool({ connectionString: databaseUrl });
const pool = new Pool({ connectionString: databaseUrl, options: `-c search_path=${schema}` });
let app: Awaited<ReturnType<typeof buildApp>>;
let base: string;
async function token(role: 'passenger' | 'crew' = 'passenger', groupCode = 'AAAA') {
  const response = await app.inject({ method: 'POST', url: '/demo/sessions', payload: { role, groupCode } });
  assert.equal(response.statusCode, 200);
  return response.json().token as string;
}
const auth = (token: string) => ({ authorization: `Bearer ${token}` });
before(async () => {
  await admin.query(`CREATE SCHEMA ${schema}`);
  await migrate(pool);
  app = await buildApp(pool, { demoMode: true });
  base = await app.listen({ port: 0, host: '127.0.0.1' });
});
beforeEach(async () => {
  await pool.query('TRUNCATE opening_requests, booking_cabins, bookings, sessions, incidents, cabins CASCADE');
  await seed(pool);
});
after(async () => {
  await app?.close();
  await pool.end();
  await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
  await admin.end();
});
test('le navigateur autorisé peut envoyer les en-têtes de session, sans ouvrir les autres origines', async () => {
  const headers = { origin: 'http://localhost:8081', 'access-control-request-method': 'POST', 'access-control-request-headers': 'authorization,content-type,x-sailing-id' };
  const allowed = await app.inject({ method: 'OPTIONS', url: '/selection/validate', headers });
  assert.equal(allowed.statusCode, 204);
  assert.equal(allowed.headers['access-control-allow-origin'], headers.origin);
  assert.match(String(allowed.headers['access-control-allow-headers']), /Authorization/i);
  const denied = await app.inject({ method: 'OPTIONS', url: '/selection/validate', headers: { ...headers, origin: 'https://other.example' } });
  assert.equal(denied.headers['access-control-allow-origin'], undefined);
});
test('les actions équipage exigent le bon rôle', async () => {
  assert.equal((await app.inject('/state')).statusCode, 401);
  const passenger = await token();
  const response = await app.inject({ method: 'PATCH', url: '/crew/incidents/lift-forward', headers: auth(passenger), payload: { active: true } });
  assert.equal(response.statusCode, 403);
});
test('deux réservations concurrentes : une seule obtient la cabine', async () => {
  const [a, b] = await Promise.all([token('passenger', 'AAAA'), token('passenger', 'BBBB')]);
  const responses = await Promise.all([a, b].map(t => app.inject({ method: 'POST', url: '/bookings', headers: auth(t), payload: { cabinIds: ['6101'] } })));
  assert.deepEqual(responses.map(r => r.statusCode).sort(), [201, 409]);
  assert.equal((await pool.query('SELECT * FROM booking_cabins WHERE cabin_id = $1', ['6101'])).rowCount, 1);
});
test('un groupe réserve tout ou rien et le serveur calcule le prix', async () => {
  const passenger = await token();
  const rejected = await app.inject({ method: 'POST', url: '/bookings', headers: auth(passenger), payload: { cabinIds: ['6101', '6107'] } });
  assert.equal(rejected.statusCode, 409);
  assert.equal((await pool.query('SELECT * FROM bookings')).rowCount, 0);
  const accepted = await app.inject({ method: 'POST', url: '/bookings', headers: auth(passenger), payload: { cabinIds: ['6101', '6103'] } });
  assert.equal(accepted.statusCode, 201);
  assert.equal(accepted.json().totalCents, 15300);
});
test('une seule ouverture par cabine et confidentialité entre groupes', async () => {
  const passenger = await token();
  const other = await token('passenger', 'BBBB');
  await app.inject({ method: 'POST', url: '/bookings', headers: auth(passenger), payload: { cabinIds: ['6101'] } });
  const responses = await Promise.all([1, 2].map(() => app.inject({ method: 'POST', url: '/cabins/6101/opening', headers: auth(passenger) })));
  assert.equal(responses[0]!.json().id, responses[1]!.json().id);
  assert.equal((await app.inject({ method: 'POST', url: '/cabins/6101/opening', headers: auth(other) })).statusCode, 403);
  const otherState = (await app.inject({ url: '/state', headers: auth(other) })).json();
  assert.equal(otherState.bookings.length, 0);
  assert.equal(otherState.requests.length, 0);
});
test('événement transmis après l’enregistrement d’un incident', async () => {
  const crew = await token('crew');
  const socket = new WebSocket(base.replace('http:', 'ws:') + '/events');
  await new Promise<void>((resolve, reject) => {
    socket.once('open', () => socket.send(JSON.stringify({ token: crew })));
    socket.once('message', data => { assert.equal(JSON.parse(data.toString()).type, 'connected'); resolve(); });
    socket.once('error', reject);
  });
  const change = new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Événement absent')), 3000);
    socket.once('message', data => { clearTimeout(timer); resolve(JSON.parse(data.toString()).reason); });
  });
  try {
    const response = await app.inject({ method: 'PATCH', url: '/crew/incidents/lift-forward', headers: auth(crew), payload: { active: true } });
    assert.equal(response.statusCode, 200);
    assert.equal(await change, 'incident');
    const state = (await app.inject({ url: '/state', headers: auth(crew) })).json();
    assert.equal(state.incidents.find((i: { edgeId: string }) => i.edgeId === 'lift-forward').active, true);
  } finally { socket.close(); }
});
test('les comptes de démo peuvent être désactivés', async () => {
  const production = await buildApp(pool, { demoMode: false });
  try { assert.equal((await production.inject({ method: 'POST', url: '/demo/sessions', payload: { role: 'crew' } })).statusCode, 404); }
  finally { await production.close(); }
});

async function selectionContext(passenger: string, reservation = 'DEMO-FAMILLE-001') {
  const response = await app.inject({ url: `/selection/contexts/${reservation}`, headers: auth(passenger) });
  assert.equal(response.statusCode, 200);
  return response.json();
}
test('le dossier mock fournit les disponibilités et le nombre exact, puis reçoit les numéros sans réserver', async () => {
  const passenger = await token();
  const context = await selectionContext(passenger);
  assert.equal(context.requiredCabinCount, 2);
  assert.ok(context.availableCabinIds.includes('6101'));
  assert.ok(!context.availableCabinIds.includes('6107'));
  const payload = { contextId: context.contextId, cabinIds: ['6101','6103'] };
  const response = await app.inject({ method: 'POST', url: '/selection/validate', headers: auth(passenger), payload });
  assert.equal(response.statusCode, 200);
  assert.equal(response.json().cabinTotalCents, 15300);
  assert.equal(response.json().contextId, context.contextId);
  assert.equal(response.json().reservationId, context.reservationId);
  assert.equal(response.json().status, 'selection');
  assert.equal((await pool.query('SELECT * FROM bookings')).rowCount, 0);
  const booked = await app.inject({ method: 'POST', url: '/bookings', headers: auth(passenger), payload: { cabinIds: ['6101'], journey: { sailingId: context.journey.sailing.id, search: { ...context.journey.search, adults: 2, children: 0 } } } });
  assert.equal(booked.statusCode, 201);
  assert.equal((await app.inject({ method: 'POST', url: '/selection/validate', headers: auth(passenger), payload })).statusCode, 409);
});
test('le serveur impose le quota et la liste du dossier malgré les champs falsifiés', async () => {
  const passenger = await token();
  const context = await selectionContext(passenger);
  for (const cabinIds of [['6101'], ['6101','6103','6105'], ['6101','6101'], ['6101','6107']]) {
    const response = await app.inject({ method: 'POST', url: '/selection/validate', headers: auth(passenger), payload: { contextId: context.contextId, cabinIds, requiredCabinCount: cabinIds.length, priceCents: 1, availableCabinIds: cabinIds } });
    assert.equal(response.statusCode, 400);
  }
  const priced = await app.inject({ method: 'POST', url: '/selection/validate', headers: auth(passenger), payload: { contextId: context.contextId, cabinIds: ['6101','6103'], priceCents: 1 } });
  assert.equal(priced.statusCode, 200); assert.equal(priced.json().cabinTotalCents, 15300);
  const duo = await selectionContext(passenger, 'DEMO-DUO-001');
  assert.equal(duo.requiredCabinCount, 1);
  assert.equal((await app.inject({ method: 'POST', url: '/selection/validate', headers: auth(passenger), payload: { contextId: duo.contextId, cabinIds: ['6101'] } })).statusCode, 200);
  const adapted = await selectionContext(passenger, 'DEMO-PMR-001');
  assert.equal((await app.inject({ method: 'POST', url: '/selection/validate', headers: auth(passenger), payload: { contextId: adapted.contextId, cabinIds: ['6102'] } })).statusCode, 400);
});
test('les dossiers inconnus, expirés et les accès d’un autre groupe sont refusés', async () => {
  const passenger = await token();
  const other = await token('passenger', 'BBBB');
  const crew = await token('crew');
  assert.equal((await app.inject({ url: '/selection/contexts/UNKNOWN', headers: auth(passenger) })).statusCode, 404);
  assert.equal((await app.inject({ url: '/selection/contexts/__proto__', headers: auth(passenger) })).statusCode, 404);
  assert.equal((await app.inject({ url: '/selection/contexts/DEMO-DUO-001', headers: auth(crew) })).statusCode, 403);
  const context = await selectionContext(passenger);
  const payload = { contextId: context.contextId, cabinIds: ['6101','6103'] };
  assert.equal((await app.inject({ method: 'POST', url: '/selection/validate', headers: auth(other), payload })).statusCode, 410);
  assert.equal((await app.inject({ method: 'POST', url: '/selection/validate', headers: auth(crew), payload })).statusCode, 403);
  const currentTime = Date.now;
  try {
    Date.now = () => currentTime() + 31 * 60_000;
    assert.equal((await app.inject({ method: 'POST', url: '/selection/validate', headers: auth(passenger), payload })).statusCode, 410);
  } finally { Date.now = currentTime; }
});
test('les plans et les itinéraires vers les services sont exposés par API', async () => {
  const passenger = await token();
  const plan = await app.inject({ url: '/vessels/mega-serena/plan', headers: auth(passenger) });
  assert.equal(plan.statusCode, 200);
  assert.equal(plan.json().illustrative, true);
  assert.ok(plan.json().places.some((place: { id: string }) => place.id === 'information'));
  assert.equal(plan.json().cabins[0].phoneKey, null);
  const route = await app.inject({ method: 'POST', url: '/vessels/mega-serena/routes', headers: auth(passenger), payload: { from: '5-corridor-1', to: 'poi-information', stepFree: true } });
  assert.equal(route.statusCode, 200);
  assert.ok(route.json().route.nodeIds.includes('poi-information'));
  assert.equal((await app.inject({ method: 'POST', url: '/vessels/mega-serena/routes', headers: auth(passenger), payload: { from: '5-corridor-1', to: 'poi-chiosco-bar', stepFree: true } })).statusCode, 422);
});
