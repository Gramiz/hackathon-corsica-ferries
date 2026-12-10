import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import WebSocket from 'ws';
import { buildApp } from '../src/app';
import { databaseUrl } from '../src/db/pool';
import { migrate } from '../src/db/migrate';
import { seed } from '../src/db/seed';

const schema = `test_${randomUUID().replaceAll('-', '')}`;
const admin = new Pool({ connectionString: databaseUrl });
const pool = new Pool({ connectionString: databaseUrl, options: `-c search_path=${schema}` });
let app: Awaited<ReturnType<typeof buildApp>>;
let base: string;
let passenger: string;
async function token(groupCode = 'AAAA') {
  const response = await app.inject({ method: 'POST', url: '/demo/sessions', payload: { role: 'passenger', groupCode } });
  assert.equal(response.statusCode, 200);
  return response.json().token as string;
}
const auth = (value = passenger) => ({ authorization: `Bearer ${value}` });
const get = (url: string, value = passenger) => app.inject({ url, headers: auth(value) });
const post = (url: string, payload: object, value = passenger) => app.inject({ method: 'POST', url, headers: auth(value), payload });
async function context(ref: string) {
  const response = await get(`/selection/contexts/${ref}`);
  assert.equal(response.statusCode, 200, response.body);
  return response.json();
}
before(async () => {
  await admin.query(`CREATE SCHEMA ${schema}`);
  await migrate(pool);
  app = await buildApp(pool, { demoMode: true });
  base = await app.listen({ port: 0, host: '127.0.0.1' });
});
beforeEach(async () => {
  await pool.query('TRUNCATE travel_group_members, travel_groups, reservation_cabins, reservations, sessions, incidents, cabins CASCADE');
  await seed(pool);
  passenger = await token();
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
  const denied = await app.inject({ method: 'OPTIONS', url: '/selection/validate', headers: { ...headers, origin: 'https://other.example' } });
  assert.equal(denied.headers['access-control-allow-origin'], undefined);
});
test('ni vente directe, ni équipage, ni comptes à mot de passe', async () => {
  assert.equal((await app.inject('/state')).statusCode, 401);
  assert.equal((await post('/bookings', { cabinIds: ['6101'] })).statusCode, 404);
  assert.equal((await post('/cabins/6101/opening', {})).statusCode, 404);
  assert.equal((await app.inject({ method: 'POST', url: '/account/login', payload: { email: 'a@b.fr', password: 'x' } })).statusCode, 404);
  assert.equal((await app.inject({ method: 'POST', url: '/demo/sessions', payload: { role: 'crew' } })).statusCode, 400);
  const production = await buildApp(pool, { demoMode: false });
  try {
    assert.equal((await production.inject({ method: 'POST', url: '/demo/sessions', payload: { role: 'passenger' } })).statusCode, 404);
    assert.equal((await production.inject({ url: '/reservations/DEMO-FAMILLE-001', headers: auth() })).statusCode, 404);
  } finally { await production.close(); }
});
test('le billet expose la traversée, les voyageurs, le véhicule et les cabines enregistrées', async () => {
  const family = (await get('/reservations/DEMO-FAMILLE-001')).json();
  assert.equal(family.reservation.holderName, 'Mathieu Rossi');
  assert.equal(family.reservation.passengers.length, 6);
  assert.equal(family.reservation.cabinCount, 2);
  assert.deepEqual(family.reservation.cabinTypes, [{ window: true, accessible: false }, { window: false, accessible: false }]);
  assert.equal(family.sailing.departure, 'Toulon');
  assert.ok(family.reservation.vehicle);
  assert.deepEqual(family.cabins, []);
  const julie = (await get('/reservations/DEMO-JULIE-001')).json();
  assert.deepEqual(julie.cabins.map((cabin: { id: string }) => cabin.id), ['5214', '5216']);
  assert.equal((await get('/reservations/DEMO-PIETON-001')).json().reservation.cabinCount, 0);
  assert.equal((await get('/reservations/INCONNU-1')).statusCode, 404);
});
test('la validation enregistre en base, remplace l’ancien choix et persiste au rechargement', async () => {
  const first = await context('DEMO-FAMILLE-001');
  assert.equal(first.requiredCabinCount, 2);
  assert.equal(first.cabinTypes.length, 2, 'types du billet transmis au plan');
  const wrongType = await post('/selection/validate', { contextId: first.contextId, cabinIds: ['5212', '5218'] });
  assert.equal(wrongType.statusCode, 400);
  assert.match(wrongType.json().message, /Il manque 1 cabine avec hublot/);
  assert.ok(!first.availableCabinIds.includes('5214'), 'cabine de Julie indisponible');
  assert.ok(!first.availableCabinIds.includes('5109'));
  const recorded = await post('/selection/validate', { contextId: first.contextId, cabinIds: ['5212', '5920'] });
  assert.equal(recorded.statusCode, 200, recorded.body);
  assert.equal(recorded.json().status, 'recorded');
  const view = (await get('/reservations/DEMO-FAMILLE-001')).json();
  assert.deepEqual(view.cabins.map((cabin: { id: string }) => cabin.id), ['5212', '5920']);
  const state = (await app.inject({ url: '/state', headers: { ...auth(), 'x-sailing-id': first.journey.sailing.id } })).json();
  assert.ok(state.occupiedCabinIds.includes('5212'));
  const again = await context('DEMO-FAMILLE-001');
  assert.deepEqual(again.currentCabinIds.sort(), ['5212', '5920']);
  assert.ok(again.availableCabinIds.includes('5212'), 'ses propres cabines restent modifiables');
  assert.equal((await post('/selection/validate', { contextId: again.contextId, cabinIds: ['5212', '5918'] })).statusCode, 200);
  assert.deepEqual((await pool.query('SELECT cabin_id FROM reservation_cabins WHERE reservation_ref = $1 ORDER BY cabin_id', ['DEMO-FAMILLE-001'])).rows.map(row => row.cabin_id), ['5212', '5918']);
});
test('deux dossiers sur la même cabine : un seul enregistrement, l’autre reçoit 409', async () => {
  const [a, b] = await Promise.all([context('DEMO-DUO-001'), context('DEMO-AMIS-001')]);
  const responses = await Promise.all([a, b].map(item => post('/selection/validate', { contextId: item.contextId, cabinIds: ['6105'] })));
  assert.deepEqual(responses.map(response => response.statusCode).sort(), [200, 409]);
  assert.equal((await pool.query('SELECT * FROM reservation_cabins WHERE cabin_id = $1', ['6105'])).rowCount, 1);
});
test('le quota, la liste et le besoin PMR du dossier sont imposés par le serveur', async () => {
  const family = await context('DEMO-FAMILLE-001');
  for (const cabinIds of [['6105'], ['6105', '6109', '6111'], ['6105', '6105'], ['6105', '5214']]) {
    assert.equal((await post('/selection/validate', { contextId: family.contextId, cabinIds })).statusCode, 400, cabinIds.join());
  }
  const pmr = await context('DEMO-PMR-001');
  assert.equal((await post('/selection/validate', { contextId: pmr.contextId, cabinIds: ['6105'] })).statusCode, 400);
  assert.equal((await post('/selection/validate', { contextId: pmr.contextId, cabinIds: ['6101'] })).statusCode, 200);
  const none = await context('DEMO-PIETON-001');
  assert.equal(none.requiredCabinCount, 0);
  assert.equal((await post('/selection/validate', { contextId: none.contextId, cabinIds: ['6105'] })).statusCode, 400);
  assert.equal((await post('/selection/validate', { contextId: 'inconnu', cabinIds: [] })).statusCode, 410);
  const other = await token('BBBB');
  assert.equal((await post('/selection/validate', { contextId: family.contextId, cabinIds: ['6105', '6109'] }, other)).statusCode, 410);
});
test('cas Julie : propositions voisines, lien enregistré et « à côté de »', async () => {
  const proposal = await get('/selection/neighbours?ref=DEMO-FAMILLE-001&linked=demo-julie-001');
  assert.equal(proposal.statusCode, 200, proposal.body);
  assert.equal(proposal.json().linked.holderName, 'Julie M.');
  assert.deepEqual(proposal.json().linked.cabinIds, ['5214', '5216']);
  assert.deepEqual(proposal.json().proposal, ['5116', '5212'], 'une cabine à hublot et une intérieure, au plus près de Julie');
  assert.equal((await get('/selection/neighbours?ref=DEMO-FAMILLE-001&linked=DEMO-AUTRE-001')).statusCode, 422);
  assert.equal((await get('/selection/neighbours?ref=DEMO-FAMILLE-001&linked=DEMO-FAMILLE-001')).statusCode, 400);
  assert.equal((await get('/selection/neighbours?ref=DEMO-FAMILLE-001&linked=NOPE-1')).statusCode, 404);
  const family = await context('DEMO-FAMILLE-001');
  assert.equal((await post('/selection/validate', { contextId: family.contextId, cabinIds: ['5212', '5116'], linkedRef: 'DEMO-JULIE-001' })).statusCode, 200);
  const view = (await get('/reservations/DEMO-FAMILLE-001')).json();
  assert.equal(view.linked.ref, 'DEMO-JULIE-001');
  assert.ok(view.cabins.find((cabin: { id: string }) => cabin.id === '5212').besideNames.includes('Julie M.'));
});
test('groupe : code partagé, autre traversée refusée, quatre dossiers au maximum', async () => {
  const created = await post('/groups', { ref: 'DEMO-FAMILLE-001' });
  assert.equal(created.statusCode, 201, created.body);
  const group = created.json();
  assert.match(group.code, /^MER-\d{4}$/);
  assert.equal(group.captainRef, 'DEMO-FAMILLE-001');
  assert.equal((await post('/groups', { ref: 'DEMO-FAMILLE-001' })).statusCode, 409);
  assert.equal((await post('/groups/join', { code: group.code, ref: 'DEMO-AUTRE-001' })).statusCode, 422);
  assert.equal((await post('/groups/join', { code: 'MER-0000', ref: 'DEMO-DUO-001' })).statusCode, 404);
  for (const ref of ['DEMO-DUO-001', 'DEMO-AMIS-001', 'DEMO-AMIS-002']) assert.equal((await post('/groups/join', { code: group.code.toLowerCase(), ref })).statusCode, 200, ref);
  const full = await post('/groups/join', { code: group.code, ref: 'DEMO-PMR-001' });
  assert.equal(full.statusCode, 409);
  assert.match(full.json().message, /complet/);
  const view = (await get(`/groups/${group.id}`)).json();
  assert.deepEqual(view.members.map((member: { ref: string }) => member.ref), ['DEMO-FAMILLE-001', 'DEMO-DUO-001', 'DEMO-AMIS-001', 'DEMO-AMIS-002']);
  const captain = await context('DEMO-FAMILLE-001');
  assert.equal(captain.mode, 'group');
  assert.equal(captain.requiredCabinCount, 5);
  const guest = await context('DEMO-DUO-001');
  assert.equal(guest.readOnly, true);
  assert.equal((await post('/selection/validate', { contextId: guest.contextId, cabinIds: ['6105'] })).statusCode, 403);
});
test('groupe : répartition automatique, capitaine d’abord, cabine PMR au dossier PMR, cabines fixes d’un invité', async () => {
  const group = (await post('/groups', { ref: 'DEMO-FAMILLE-001' })).json();
  assert.equal((await post('/groups/join', { code: group.code, ref: 'DEMO-PMR-001' })).statusCode, 200);
  assert.equal((await post('/groups/join', { code: group.code, ref: 'DEMO-JULIE-001' })).statusCode, 200);
  const captain = await context('DEMO-FAMILLE-001');
  assert.equal(captain.requiredCabinCount, 3, '2 (famille) + 1 (PMR) ; les 2 cabines de Julie sont fixes');
  assert.deepEqual(captain.fixedCabinIds.sort(), ['5214', '5216']);
  assert.equal((await post('/selection/validate', { contextId: captain.contextId, cabinIds: ['5105', '5107', '5111'] })).statusCode, 400, 'PMR obligatoire');
  const recorded = await post('/selection/validate', { contextId: captain.contextId, cabinIds: ['5105', '5101', '5920'] });
  assert.equal(recorded.statusCode, 200, recorded.body);
  const byRef = Object.fromEntries(recorded.json().assignments.map((item: { ref: string; cabinIds: string[] }) => [item.ref, item.cabinIds]));
  assert.deepEqual(byRef['DEMO-PMR-001'], ['5101']);
  assert.deepEqual(byRef['DEMO-FAMILLE-001'].sort(), ['5105', '5920']);
  const pmr = (await get('/reservations/DEMO-PMR-001')).json();
  assert.equal(pmr.role, 'member');
  assert.deepEqual(pmr.cabins.map((cabin: { id: string; chosenByName: string }) => [cabin.id, cabin.chosenByName]), [['5101', 'Mathieu R.']]);
  const julie = (await get('/reservations/DEMO-JULIE-001')).json();
  assert.deepEqual(julie.cabins.map((cabin: { id: string }) => cabin.id), ['5214', '5216']);
});
test('événement transmis après l’enregistrement d’une sélection', async () => {
  const socket = new WebSocket(base.replace('http:', 'ws:') + '/events');
  await new Promise<void>((resolve, reject) => {
    socket.once('open', () => socket.send(JSON.stringify({ token: passenger })));
    socket.once('message', data => { assert.equal(JSON.parse(data.toString()).type, 'connected'); resolve(); });
    socket.once('error', reject);
  });
  const change = new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Événement absent')), 3000);
    socket.once('message', data => { clearTimeout(timer); resolve(JSON.parse(data.toString()).reason); });
  });
  try {
    const duo = await context('DEMO-DUO-001');
    assert.equal((await post('/selection/validate', { contextId: duo.contextId, cabinIds: ['6105'] })).statusCode, 200);
    assert.equal(await change, 'selection');
  } finally { socket.close(); }
});
test('les plans et les itinéraires vers les services sont exposés par API', async () => {
  const plan = await get('/vessels/mega-serena/plan');
  assert.equal(plan.statusCode, 200);
  assert.equal(plan.json().illustrative, true);
  const route = await post('/vessels/mega-serena/routes', { from: '5-corridor-1', to: 'poi-information', stepFree: true });
  assert.equal(route.statusCode, 200);
  assert.ok(route.json().route.nodeIds.includes('poi-information'));
});

test('place de parking : enregistrée par scan, remplacée, unique par traversée, visible du groupe', async () => {
  const put = (ref: string, spotId: string) => app.inject({ method: 'PUT', url: `/reservations/${ref}/parking`, headers: auth(), payload: { spotId } });
  assert.equal((await get('/reservations/DEMO-FAMILLE-001')).json().parking, null);
  // Saisie souple du code imprimé, normalisée par le serveur.
  const saved = await put('DEMO-FAMILLE-001', '3 b 12');
  assert.equal(saved.statusCode, 200, saved.body);
  assert.equal(saved.json().parking.spotId, '3-B-12');
  assert.equal((await put('DEMO-FAMILLE-001', '3-B-13')).json().parking.spotId, '3-B-13');
  assert.equal((await get('/reservations/DEMO-FAMILLE-001')).json().parking.spotId, '3-B-13');
  // Place prise par un autre véhicule, billet sans véhicule, place inconnue.
  assert.equal((await put('DEMO-VOITURE-001', '3-B-13')).statusCode, 409);
  assert.equal((await put('DEMO-VOITURE-001', '3-B-12')).statusCode, 200);
  assert.equal((await put('DEMO-PIETON-001', '3-B-14')).statusCode, 422);
  assert.equal((await put('DEMO-FAMILLE-001', '9-Z-1')).statusCode, 400);
  // Le groupe voit le véhicule et la place de ses membres.
  const group = (await post('/groups', { ref: 'DEMO-AMIS-001' })).json();
  assert.equal((await post('/groups/join', { code: group.code, ref: 'DEMO-FAMILLE-001' })).statusCode, 200);
  const member = (await get('/reservations/DEMO-AMIS-001')).json().group.members.find((item: { ref: string }) => item.ref === 'DEMO-FAMILLE-001');
  assert.equal(member.parkingSpotId, '3-B-13');
  assert.equal(member.vehicleLabel, 'Voiture · Peugeot 5008');
  // Effacer libère la place.
  const cleared = await app.inject({ method: 'DELETE', url: '/reservations/DEMO-FAMILLE-001/parking', headers: auth() });
  assert.equal(cleared.json().parking, null);
  assert.equal((await put('DEMO-AMIS-002', '3-B-13')).statusCode, 200);
});

test('les services du web sont enregistrés au billet et relus par un autre client', async () => {
  const ref = 'DEMO-FAMILLE-001';
  assert.equal((await get(`/reservations/${ref}`)).json().services, null);
  const saved = await app.inject({ method: 'PUT', url: `/reservations/${ref}/services`, headers: auth(), payload: { quantities: { breakfast: 3, 'wifi-digital-plus': 1 } } });
  assert.equal(saved.statusCode, 200, saved.body);
  const mobile = await token('BBBB');
  assert.deepEqual((await get(`/reservations/${ref}`, mobile)).json().services, { breakfast: 3, 'wifi-digital-plus': 1 });
  assert.equal((await get('/reservations/DEMO-DUO-001', mobile)).json().services, null);
  const legacy = await app.inject({ method: 'PUT', url: `/reservations/${ref}/services`, headers: auth(mobile), payload: { quantities: { breakfast: 1 }, importLocal: true } });
  assert.deepEqual(legacy.json().services, { breakfast: 3, 'wifi-digital-plus': 1 }, 'un ancien navigateur ne remplace pas les services déjà synchronisés');
  const removed = await app.inject({ method: 'PUT', url: `/reservations/${ref}/services`, headers: auth(), payload: { quantities: {} } });
  assert.equal(removed.statusCode, 200);
  const stale = await app.inject({ method: 'PUT', url: `/reservations/${ref}/services`, headers: auth(), payload: { quantities: { breakfast: 1 }, importLocal: true } });
  assert.deepEqual(stale.json().services, {}, 'retirer les services ne permet pas de réimporter les anciens choix');
});

test('la reprise des services locaux conserve les quantités et refuse les choix invalides', async () => {
  const url = '/reservations/DEMO-FAMILLE-001/services';
  assert.equal((await app.inject({ method: 'PUT', url, payload: { quantities: { breakfast: 1 } } })).statusCode, 401);
  for (const quantities of [{ breakfast: -1 }, { breakfast: 1.5 }, { breakfast: 7 }, { unknown: 1 }, { 'navy-bag': 1 }]) {
    const result = await app.inject({ method: 'PUT', url, headers: auth(), payload: { quantities } });
    assert.equal(result.statusCode, 400, JSON.stringify(quantities));
  }
  const imported = await app.inject({ method: 'PUT', url, headers: auth(), payload: { quantities: { breakfast: 2, 'food-pass': 0 }, importLocal: true } });
  assert.equal(imported.statusCode, 200, imported.body);
  assert.deepEqual(imported.json().services, { breakfast: 2 });
  const incompatible = await app.inject({ method: 'PUT', url: '/reservations/DEMO-PIETON-001/services', headers: auth(), payload: { quantities: { 'navy-bag': 1 } } });
  assert.equal(incompatible.statusCode, 200, incompatible.body);
});
