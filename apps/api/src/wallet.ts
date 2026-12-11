import { createPrivateKey, randomBytes, X509Certificate } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { Pool } from 'pg';
import { PKPass } from 'passkit-generator';
import { reservationRefPattern, walletPassContent, type ReservationView } from '@corsica/shared';
import { reservationView } from './reservations';

// Carte d'embarquement Apple Wallet. Les certificats restent sur le serveur : l'app ne reçoit
// qu'un lien temporaire, que Safari peut ouvrir sans connaître la session.
export interface WalletConfig {
  passTypeIdentifier: string; teamIdentifier: string;
  signerCert: Buffer; signerKey: Buffer; wwdr: Buffer; signerKeyPassphrase: string;
}
type Authorize = (request: FastifyRequest, reply: FastifyReply) => Promise<{ role: string } | undefined>;

const images = Object.fromEntries(['icon.png', 'icon@2x.png', 'icon@3x.png', 'logo.png', 'logo@2x.png', 'logo@3x.png']
  .map(name => [name, readFileSync(new URL(`../assets/wallet/${name}`, import.meta.url))]));

/** Sans configuration complète et valide, Wallet est simplement indisponible : l'API démarre quand même. */
export function loadWalletConfig(env: NodeJS.ProcessEnv, warn: (message: string) => void = console.warn): WalletConfig | undefined {
  const names = ['WALLET_PASS_TYPE_ID', 'WALLET_TEAM_ID', 'WALLET_SIGNER_CERT', 'WALLET_SIGNER_KEY', 'WALLET_WWDR_CERT', 'WALLET_KEY_PASSPHRASE'] as const;
  const missing = names.filter(name => !env[name]);
  if (missing.length === names.length) return undefined;
  if (missing.length) { warn(`Wallet désactivé : variables manquantes (${missing.join(', ')}).`); return undefined; }
  try {
    const signerCert = readFileSync(env.WALLET_SIGNER_CERT!);
    const signerKey = readFileSync(env.WALLET_SIGNER_KEY!);
    const wwdr = readFileSync(env.WALLET_WWDR_CERT!);
    const certificate = new X509Certificate(signerCert);
    if (!certificate.checkPrivateKey(createPrivateKey({ key: signerKey, passphrase: env.WALLET_KEY_PASSPHRASE! }))) throw new Error('la clé ne correspond pas au certificat');
    if (new Date(certificate.validTo) < new Date()) throw new Error('certificat expiré');
    new X509Certificate(wwdr);
    return { passTypeIdentifier: env.WALLET_PASS_TYPE_ID!, teamIdentifier: env.WALLET_TEAM_ID!, signerCert, signerKey, wwdr, signerKeyPassphrase: env.WALLET_KEY_PASSPHRASE! };
  } catch (error) {
    warn(`Wallet désactivé : certificats illisibles ou mot de passe incorrect (${error instanceof Error ? error.message : 'erreur inconnue'}).`);
    return undefined;
  }
}

export function signWalletPass(config: WalletConfig, view: ReservationView) {
  const content = walletPassContent(view);
  const pass = new PKPass({ ...images }, { signerCert: config.signerCert, signerKey: config.signerKey, wwdr: config.wwdr, signerKeyPassphrase: config.signerKeyPassphrase }, {
    formatVersion: 1, passTypeIdentifier: config.passTypeIdentifier, teamIdentifier: config.teamIdentifier,
    organizationName: 'Corsica Ferries', serialNumber: content.serialNumber, description: content.description,
    backgroundColor: 'rgb(255, 255, 255)', foregroundColor: 'rgb(37, 43, 106)', labelColor: 'rgb(90, 96, 140)',
  });
  pass.type = 'boardingPass';
  pass.transitType = 'PKTransitTypeBoat';
  pass.headerFields.push(...content.headerFields);
  pass.primaryFields.push(...content.primaryFields);
  pass.auxiliaryFields.push(...content.auxiliaryFields);
  pass.secondaryFields.push(...content.secondaryFields);
  pass.backFields.push(...content.backFields);
  pass.setBarcodes({ format: 'PKBarcodeFormatQR', message: content.barcodeMessage, messageEncoding: 'iso-8859-1', altText: content.barcodeMessage });
  pass.setRelevantDate(new Date(content.relevantDate));
  return pass.getAsBuffer();
}

export function registerWallet(app: FastifyInstance, pool: Pool, demoMode: boolean, authorize: Authorize, config: WalletConfig | undefined, linkTtlMs = 5 * 60_000) {
  const links = new Map<string, { ref: string; expiresAt: number }>();
  const guard = async (request: FastifyRequest, reply: FastifyReply) => {
    if (!demoMode) { reply.code(404).send({ message: 'Dossiers simulés désactivés.' }); return false; }
    const session = await authorize(request, reply); if (!session) return false;
    if (session.role !== 'passenger') { reply.code(403).send({ message: 'Utilisez le parcours passager.' }); return false; }
    return true;
  };
  app.get('/wallet', async (request, reply) => {
    if (!await guard(request, reply)) return reply;
    return { available: !!config };
  });
  app.post<{ Params: { ref: string } }>('/reservations/:ref/wallet', { schema: { params: { type: 'object', properties: { ref: { type: 'string', pattern: reservationRefPattern.source } } } } }, async (request, reply) => {
    if (!await guard(request, reply)) return reply;
    if (!config) return reply.code(503).send({ message: 'L’ajout à Cartes n’est pas disponible sur ce serveur.' });
    const view = await reservationView(pool, request.params.ref);
    if (!view) return reply.code(404).send({ message: 'Billet inconnu.' });
    const now = Date.now();
    for (const [token, link] of links) if (link.expiresAt <= now) links.delete(token);
    const token = randomBytes(24).toString('hex');
    links.set(token, { ref: view.reservation.ref, expiresAt: now + linkTtlMs });
    reply.header('Cache-Control', 'no-store');
    return { path: `/wallet/passes/${token}.pkpass` };
  });
  // Sans session : le jeton aléatoire et éphémère vaut autorisation pour ce seul billet.
  app.get<{ Params: { token: string } }>('/wallet/passes/:token.pkpass', async (request, reply) => {
    const link = links.get(request.params.token);
    const view = config && link && link.expiresAt > Date.now() ? await reservationView(pool, link.ref) : undefined;
    if (!config || !view) return reply.code(404).type('text/plain; charset=utf-8').send('Ce lien a expiré. Revenez dans l’app et touchez de nouveau « Ajouter à Cartes Apple ».');
    return reply.header('Cache-Control', 'no-store')
      .header('Content-Disposition', 'inline; filename="embarquement.pkpass"')
      .type('application/vnd.apple.pkpass').send(signWalletPass(config, view));
  });
}
