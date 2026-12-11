import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Pool } from 'pg';
import { buildApp } from '../src/app';
import { databaseUrl } from '../src/db/pool';
import { migrate } from '../src/db/migrate';
import { seed } from '../src/db/seed';
import { loadWalletConfig } from '../src/wallet';

// Certificats jetables : jamais ceux d'Apple dans les tests.
const folder = mkdtempSync(join(tmpdir(), 'wallet-test-'));
const path = (name: string) => join(folder, name);
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-keyout', path('key.pem'), '-out', path('cert.pem'), '-days', '2', '-subj', '/CN=Test Wallet', '-passout', 'pass:secret-test'], { stdio: 'ignore' });
const env = {
  WALLET_PASS_TYPE_ID: 'pass.test.corsica', WALLET_TEAM_ID: 'TEAMTEST00', WALLET_SIGNER_CERT: path('cert.pem'),
  WALLET_SIGNER_KEY: path('key.pem'), WALLET_WWDR_CERT: path('cert.pem'), WALLET_KEY_PASSPHRASE: 'secret-test',
};

const schema = `test_${randomUUID().replaceAll('-', '')}`;
const admin = new Pool({ connectionString: databaseUrl });
const pool = new Pool({ connectionString: databaseUrl, options: `-c search_path=${schema}` });
before(async () => { await admin.query(`CREATE SCHEMA ${schema}`); await migrate(pool); await seed(pool); });
after(async () => {
  await pool.end(); await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`); await admin.end();
  rmSync(folder, { recursive: true, force: true });
});

async function open(options: Partial<Parameters<typeof buildApp>[1]> = {}) {
  const app = await buildApp(pool, { demoMode: true, ...options });
  const session = await app.inject({ method: 'POST', url: '/demo/sessions', payload: { role: 'passenger' } });
  const headers = { authorization: `Bearer ${session.json().token}` };
  return { app, headers, issue: (ref: string) => app.inject({ method: 'POST', url: `/reservations/${ref}/wallet`, headers }) };
}

test('configuration incomplète ou mot de passe faux : Wallet désactivé, sans afficher de secret', async () => {
  const warnings: string[] = [];
  assert.equal(loadWalletConfig({}, message => warnings.push(message)), undefined);
  assert.equal(warnings.length, 0);
  assert.equal(loadWalletConfig({ ...env, WALLET_KEY_PASSPHRASE: 'mauvais-mot' }, message => warnings.push(message)), undefined);
  assert.equal(loadWalletConfig({ ...env, WALLET_WWDR_CERT: '' }, message => warnings.push(message)), undefined);
  assert.equal(warnings.length, 2);
  assert.ok(!warnings.join(' ').includes('mauvais-mot'));
  const { app, headers, issue } = await open();
  assert.deepEqual((await app.inject({ url: '/wallet', headers })).json(), { available: false });
  assert.equal((await issue('DEMO-FAMILLE-001')).statusCode, 503);
  await app.close();
});

test('carte signée servie par un lien temporaire, sans session', async () => {
  const { app, headers, issue } = await open({ wallet: loadWalletConfig(env) });
  assert.deepEqual((await app.inject({ url: '/wallet', headers })).json(), { available: true });
  assert.equal((await app.inject({ method: 'POST', url: '/reservations/DEMO-FAMILLE-001/wallet' })).statusCode, 401);
  assert.equal((await issue('DEMO-INCONNU-001')).statusCode, 404);
  const link = (await issue('DEMO-FAMILLE-001')).json().path as string;
  assert.match(link, /^\/wallet\/passes\/[0-9a-f]{48}\.pkpass$/);
  const file = await app.inject({ url: link });
  assert.equal(file.statusCode, 200, file.body);
  assert.equal(file.headers['content-type'], 'application/vnd.apple.pkpass');
  assert.equal(file.rawPayload.subarray(0, 2).toString(), 'PK');
  for (const name of ['pass.json', 'manifest.json', 'signature', 'icon.png', 'logo@2x.png']) assert.ok(file.rawPayload.includes(name), name);
  assert.equal((await app.inject({ url: `/wallet/passes/${'0'.repeat(48)}.pkpass` })).statusCode, 404);
  await app.close();
});

test('lien expiré refusé', async () => {
  const { app, issue } = await open({ wallet: loadWalletConfig(env), walletLinkTtlMs: -1 });
  const link = (await issue('DEMO-FAMILLE-001')).json().path as string;
  assert.equal((await app.inject({ url: link })).statusCode, 404);
  await app.close();
});
