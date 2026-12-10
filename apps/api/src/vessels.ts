import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import type { Pool } from 'pg';
import { demoVesselPlan, findRoute } from '@corsica/shared';
export function registerVessels(app: FastifyInstance, pool: Pool, authorize: (request: FastifyRequest, reply: FastifyReply) => Promise<unknown>) {
  app.get<{ Params: { vesselId: string } }>('/vessels/:vesselId/plan', async (request, reply) => {
    if (!await authorize(request, reply)) return;
    if (request.params.vesselId !== demoVesselPlan.vesselId) return reply.code(404).send({ message: 'Plan du navire inconnu.' });
    return demoVesselPlan;
  });
  app.post<{ Params: { vesselId: string }; Body: { from: string; to: string; stepFree: boolean } }>('/vessels/:vesselId/routes', {
    schema: { body: { type: 'object', additionalProperties: false, required: ['from','to','stepFree'], properties: {
      from: { type: 'string', minLength: 1, maxLength: 100 }, to: { type: 'string', minLength: 1, maxLength: 100 }, stepFree: { type: 'boolean' },
    } } },
  }, async (request, reply) => {
    if (!await authorize(request, reply)) return;
    if (request.params.vesselId !== demoVesselPlan.vesselId) return reply.code(404).send({ message: 'Plan du navire inconnu.' });
    const { rows } = await pool.query<{ edge_id: string }>('SELECT edge_id FROM incidents WHERE active');
    const route = findRoute(request.body.from, request.body.to, { stepFree: request.body.stepFree, blockedEdges: rows.map(row => row.edge_id) });
    if (!route) return reply.code(422).send({ message: 'Aucun itinéraire compatible avec ces accès.' });
    return { vesselId: demoVesselPlan.vesselId, illustrative: true, route };
  });
}
