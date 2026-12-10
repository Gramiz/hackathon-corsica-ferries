import { randomUUID } from 'node:crypto';
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import type { Pool } from 'pg';
import { cabins, defaultSearch, demoSailings, resolveJourney, contextSelectionIssue, createSelectionResult, type CabinSelectionContext } from '@corsica/shared';

// Adapter du moteur de réservation : seul ce mock connaît les dossiers de démo.
// Aucun nombre, tarif ou contexte de voyage envoyé par le navigateur ne fait foi.
export function registerSelection(app: FastifyInstance, pool: Pool, demoMode: boolean,
  authorize: (request: FastifyRequest, reply: FastifyReply) => Promise<{ role: string; group_id: string } | undefined>) {
  const contexts = new Map<string, { groupId: string; context: CabinSelectionContext }>();
  const fixtures = {
    'DEMO-FAMILLE-001': { adults: 4, children: 2, accessible: false, count: 2 },
    'DEMO-DUO-001': { adults: 2, children: 0, accessible: false, count: 1 },
    'DEMO-PMR-001': { adults: 2, children: 0, accessible: true, count: 1 },
  };
  app.get<{ Params: { reservationId: string } }>('/selection/contexts/:reservationId', async (request, reply) => {
    if (!demoMode) return reply.code(404).send({ message: 'Dossiers simulés désactivés.' });
    const session = await authorize(request, reply); if (!session) return;
    if (session.role !== 'passenger') return reply.code(403).send({ message: 'Utilisez le parcours passager.' });
    const fixture = Object.hasOwn(fixtures, request.params.reservationId) ? fixtures[request.params.reservationId as keyof typeof fixtures] : undefined;
    if (!fixture) return reply.code(404).send({ message: 'Dossier de démonstration inconnu.' });
    const search = { ...defaultSearch(), adults: fixture.adults, children: fixture.children, babies: 0, accessible: fixture.accessible, wantsCabin: true };
    const journey = resolveJourney(search, demoSailings(search)[0]!.id)!;
    const { rows } = await pool.query<{ id: string }>(
      'SELECT c.id FROM cabins c WHERE NOT c.occupied AND NOT EXISTS (SELECT 1 FROM booking_cabins b WHERE b.cabin_id=c.id AND b.sailing_id=$1) ORDER BY c.id', [journey.sailing.id]);
    for (const [id, entry] of contexts) if (Date.parse(entry.context.expiresAt) <= Date.now()) contexts.delete(id);
    const context: CabinSelectionContext = { version: 1, contextId: randomUUID(), reservationId: request.params.reservationId, journey,
      requiredCabinCount: fixture.count, availableCabinIds: rows.map(row => row.id), expiresAt: new Date(Date.now() + 30 * 60_000).toISOString() };
    contexts.set(context.contextId, { groupId: session.group_id, context });
    reply.header('Cache-Control', 'no-store');
    return context;
  });
  app.post<{ Body: { contextId: string; cabinIds: string[] } }>('/selection/validate', {
    schema: { body: { type: 'object', additionalProperties: false, required: ['contextId', 'cabinIds'], properties: {
      contextId: { type: 'string', minLength: 1, maxLength: 80 },
      cabinIds: { type: 'array', minItems: 1, maxItems: 4, uniqueItems: true, items: { type: 'string', minLength: 1, maxLength: 80 } },
    } } },
  }, async (request, reply) => {
    if (!demoMode) return reply.code(404).send({ message: 'Dossiers simulés désactivés.' });
    const session = await authorize(request, reply); if (!session) return;
    if (session.role !== 'passenger') return reply.code(403).send({ message: 'Utilisez le parcours passager.' });
    const entry = contexts.get(request.body.contextId);
    if (!entry || entry.groupId !== session.group_id || Date.parse(entry.context.expiresAt) <= Date.now())
      return reply.code(410).send({ message: 'Ce dossier a expiré. Rouvrez le choix des cabines depuis votre réservation.' });
    const { context } = entry;
    const issue = contextSelectionIssue(context, request.body.cabinIds);
    if (issue) return reply.code(400).send({ message: issue });
    const { rows } = await pool.query<{ id: string; price_cents: number }>(
      'SELECT c.id,c.price_cents FROM cabins c WHERE c.id=ANY($1::text[]) AND NOT c.occupied AND NOT EXISTS (SELECT 1 FROM booking_cabins b WHERE b.cabin_id=c.id AND b.sailing_id=$2) ORDER BY c.id',
      [request.body.cabinIds, context.journey.sailing.id]);
    if (rows.length !== request.body.cabinIds.length) return reply.code(409).send({ message: 'Une cabine vient de devenir indisponible. Actualisez le plan et choisissez une autre cabine.' });
    const chosen = rows.map(row => ({ ...cabins.find(cabin => cabin.id === row.id)!, priceCents: row.price_cents }));
    reply.header('Cache-Control', 'no-store');
    // La sélection ne crée ni réservation ni blocage : le moteur hôte reste responsable.
    return createSelectionResult(context, chosen);
  });
}
