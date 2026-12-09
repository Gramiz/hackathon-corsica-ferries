import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { Pool } from 'pg';

const digest = (token: string) => createHash('sha256').update(token).digest('hex');
const derive = (password: string, salt: string) => new Promise<Buffer>((resolve, reject) => scrypt(password, salt, 64, (error, key) => error ? reject(error) : resolve(key)));
export function registerAccounts(app: FastifyInstance, pool: Pool, demoMode: boolean) {
  const attempts = new Map<string, { count: number; until: number }>();
  app.addHook('onClose', async () => { attempts.clear(); });
  const guard = async (request: { ip: string }, reply: { code: (code: number) => { send: (body: object) => unknown } }) => {
    if (!demoMode) return reply.code(404).send({ message: 'Comptes du prototype désactivés.' });
    const now = Date.now();
    for (const [key, value] of attempts) if (value.until < now) attempts.delete(key);
    const value = attempts.get(request.ip) ?? { count: 0, until: now + 60_000 };
    if (++value.count > 12) return reply.code(429).send({ message: 'Trop de tentatives. Réessayez dans une minute.' });
    attempts.set(request.ip, value);
  };
  async function session(account: { id: string; email: string; name: string; groupId: string }) {
    const token = randomBytes(32).toString('hex');
    await pool.query('INSERT INTO demo_account_sessions(token_hash, account_id) VALUES($1,$2)', [digest(token), account.id]);
    return { token, account };
  }
  app.post<{ Body: { name: string; email: string; password: string } }>('/account/register', {
    preHandler: guard,
    schema: { body: { type: 'object', additionalProperties: false, required: ['name','email','password'], properties: { name: { type: 'string', minLength: 1, maxLength: 80 }, email: { type: 'string', minLength: 3, maxLength: 200, pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$' }, password: { type: 'string', minLength: 8, maxLength: 128 } } } },
  }, async (request, reply) => {
    const { name, email, password } = request.body; const salt = randomBytes(16).toString('hex');
    if (!name.trim()) return reply.code(400).send({ message: 'Indiquez votre prénom.' });
    const hash = `${salt}:${(await derive(password, salt)).toString('hex')}`;
    const account = { id: randomUUID(), email: email.trim().toLowerCase(), name: name.trim(), groupId: randomBytes(5).toString('hex').toUpperCase() };
    const result = await pool.query('INSERT INTO demo_accounts(id,email,name,password_hash,group_id) VALUES($1,$2,$3,$4,$5) ON CONFLICT(email) DO NOTHING RETURNING id', [account.id, account.email, account.name, hash, account.groupId]);
    if (!result.rowCount) return reply.code(409).send({ message: 'Ce compte existe déjà. Vous pouvez vous connecter.' });
    return reply.code(201).send(await session(account));
  });
  app.post<{ Body: { email: string; password: string } }>('/account/login', {
    preHandler: guard,
    schema: { body: { type: 'object', additionalProperties: false, required: ['email','password'], properties: { email: { type: 'string', maxLength: 200 }, password: { type: 'string', maxLength: 128 } } } },
  }, async (request, reply) => {
    const { rows } = await pool.query<{ id: string; email: string; name: string; groupId: string; password_hash: string }>('SELECT id, email, name, group_id AS "groupId", password_hash FROM demo_accounts WHERE email = $1', [request.body.email.trim().toLowerCase()]);
    const account = rows[0]; const [salt, hash] = account?.password_hash.split(':') ?? ['00000000000000000000000000000000', '00'.repeat(64)];
    const candidate = await derive(request.body.password, salt!);
    if (!account || !timingSafeEqual(candidate, Buffer.from(hash!, 'hex'))) return reply.code(401).send({ message: 'E-mail ou mot de passe incorrect.' });
    return session({ id: account.id, email: account.email, name: account.name, groupId: account.groupId });
  });
  app.get('/account/me', async (request, reply) => {
    if (!demoMode) return reply.code(404).send({ message: 'Comptes du prototype désactivés.' });
    const token = request.headers.authorization?.replace(/^Bearer /, '');
    if (!token || token.length > 200) return reply.code(401).send({ message: 'Reconnectez-vous.' });
    const { rows } = await pool.query('SELECT a.id, a.email, a.name, a.group_id AS "groupId" FROM demo_account_sessions s JOIN demo_accounts a ON a.id = s.account_id WHERE s.token_hash = $1 AND s.created_at > now() - interval \'7 days\'', [digest(token)]);
    if (!rows[0]) return reply.code(401).send({ message: 'Session expirée. Reconnectez-vous.' });
    return rows[0];
  });
  app.post('/account/logout', async (request) => {
    const token = request.headers.authorization?.replace(/^Bearer /, '');
    if (token && token.length <= 200) await pool.query('DELETE FROM demo_account_sessions WHERE token_hash = $1', [digest(token)]);
    return { ok: true };
  });
}
