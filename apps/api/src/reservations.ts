import { randomInt, randomUUID } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { Pool, PoolClient } from 'pg';
import {
  serviceSelectionIssue, cleanServiceQuantities, type ServiceQuantities, cabins, contextSelectionIssue, createSelectionResult, demoSailingById, distributeCabins, groupCodePattern, initialsOf, normalizeGroupCode, maxGroupMembers,
  neighbourRank, proposeTypedNeighbours, remainingCabinTypes, findParkingSpot, reservationRefPattern, searchOfReservation, crossingPrice,
  type CabinSelectionContext, type CabinType, type GroupMember, type NeighbourProposal, type Passenger, type Reservation, type ReservationVehicle,
  type ReservationView, type SelectionMember, type TravelGroupView,
} from '@corsica/shared';
import { reservationFixtures } from './fixtures';

// Adaptateur du moteur de réservation : ce mock connaît les dossiers et enregistre les
// cabines choisies. Aucun nombre, tarif ou contexte envoyé par le navigateur ne fait foi.
type Db = Pool | PoolClient;
type Authorize = (request: FastifyRequest, reply: FastifyReply) => Promise<{ role: string; group_id: string } | undefined>;
interface ReservationRow { onboard_services: ServiceQuantities | null; ref: string; sailing_id: string; holder_name: string; passengers: Passenger[]; vehicle: ReservationVehicle | null; cabin_count: number; cabin_types: CabinType[]; accessible: boolean; booked_at: Date; linked_ref: string | null; }
interface GroupRow { id: string; code: string; sailing_id: string; captain_ref: string; created_at: Date; }
interface ContextEntry { context: CabinSelectionContext; sessionGroup: string; ref: string; scope: string[]; fixed: string[]; members: SelectionMember[]; groupId: string | null; }

const byId = new Map(cabins.map(cabin => [cabin.id, cabin]));
/** Nom affiché aux autres voyageurs : prénom et initiale (« Julie M. »). */
export const publicName = (name: string) => { const parts = name.trim().split(/\s+/); return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1]![0]}.` : parts[0]!; };
const toReservation = (row: ReservationRow): Reservation => ({
  ref: row.ref, sailingId: row.sailing_id, holderName: row.holder_name, passengers: row.passengers, vehicle: row.vehicle,
  cabinCount: row.cabin_count, cabinTypes: row.cabin_types ?? [], accessible: row.accessible, bookedAt: new Date(row.booked_at).toISOString(),
});
const refParam = { type: 'string', pattern: reservationRefPattern.source } as const;
class HttpIssue extends Error { constructor(readonly status: number, message: string) { super(message); } }

async function reservation(db: Db, ref: string, lock = false) {
  const { rows } = await db.query<ReservationRow>(`SELECT * FROM reservations WHERE ref = $1${lock ? ' FOR UPDATE' : ''}`, [ref]);
  return rows[0];
}
async function groupOf(db: Db, ref: string) {
  const { rows } = await db.query<GroupRow>('SELECT g.* FROM travel_groups g JOIN travel_group_members m ON m.group_id = g.id WHERE m.reservation_ref = $1', [ref]);
  return rows[0];
}
async function cabinsOf(db: Db, refs: string[]) {
  const { rows } = await db.query<{ reservation_ref: string; cabin_id: string; chosen_by_ref: string }>('SELECT reservation_ref, cabin_id, chosen_by_ref FROM reservation_cabins WHERE reservation_ref = ANY($1::text[]) ORDER BY cabin_id', [refs]);
  return rows;
}
async function parkingOf(db: Db, refs: string[]) {
  const { rows } = await db.query<{ reservation_ref: string; spot_id: string; saved_at: Date }>('SELECT reservation_ref, spot_id, saved_at FROM vehicle_parking WHERE reservation_ref = ANY($1::text[])', [refs]);
  return new Map(rows.map(row => [row.reservation_ref, { spotId: row.spot_id, savedAt: new Date(row.saved_at).toISOString() }]));
}
async function groupView(db: Db, group: GroupRow): Promise<TravelGroupView> {
  const { rows } = await db.query<ReservationRow & { joined_at: Date }>('SELECT r.*, m.joined_at FROM travel_group_members m JOIN reservations r ON r.ref = m.reservation_ref WHERE m.group_id = $1 ORDER BY (r.ref = $2) DESC, m.joined_at, r.ref', [group.id, group.captain_ref]);
  const recorded = await cabinsOf(db, rows.map(row => row.ref));
  const parking = await parkingOf(db, rows.map(row => row.ref));
  const members: GroupMember[] = rows.map(row => ({
    ref: row.ref, holderName: publicName(row.holder_name), initials: initialsOf(row.holder_name), cabinCount: row.cabin_count, cabinTypes: row.cabin_types ?? [],
    passengerCount: row.passengers.length, accessible: row.accessible, joinedAt: new Date(row.joined_at).toISOString(),
    captain: row.ref === group.captain_ref, cabinIds: recorded.filter(item => item.reservation_ref === row.ref).map(item => item.cabin_id),
    vehicleLabel: row.vehicle?.label ?? null, parkingSpotId: parking.get(row.ref)?.spotId ?? null,
  }));
  return { id: group.id, code: group.code, sailingId: group.sailing_id, captainRef: group.captain_ref, createdAt: new Date(group.created_at).toISOString(), members };
}
export async function reservationView(db: Db, ref: string): Promise<ReservationView | undefined> {
  const row = await reservation(db, ref); if (!row) return undefined;
  const sailing = demoSailingById(row.sailing_id)!;
  const groupRow = await groupOf(db, ref);
  const group = groupRow ? await groupView(db, groupRow) : null;
  const linkedRow = row.linked_ref ? await reservation(db, row.linked_ref) : undefined;
  const related = [...(group?.members.filter(member => member.ref !== ref).map(member => ({ ref: member.ref, name: member.holderName })) ?? []),
    ...(linkedRow && !group?.members.some(member => member.ref === linkedRow.ref) ? [{ ref: linkedRow.ref, name: publicName(linkedRow.holder_name) }] : [])];
  const recorded = await cabinsOf(db, [ref, ...related.map(item => item.ref)]);
  const names = new Map<string, string>([[ref, row.holder_name], ...related.map(item => [item.ref, item.name] as [string, string])]);
  if (recorded.some(item => !names.has(item.chosen_by_ref))) {
    const { rows } = await db.query<{ ref: string; holder_name: string }>('SELECT ref, holder_name FROM reservations WHERE ref = ANY($1::text[])', [recorded.map(item => item.chosen_by_ref)]);
    for (const other of rows) if (!names.has(other.ref)) names.set(other.ref, publicName(other.holder_name));
  }
  const mine = recorded.filter(item => item.reservation_ref === ref);
  const theirs = recorded.filter(item => item.reservation_ref !== ref);
  return {
    reservation: toReservation(row), sailing, services: row.onboard_services ?? null,
    cabins: mine.map(item => {
      const cabin = byId.get(item.cabin_id)!;
      const beside = [...new Set(theirs.filter(other => neighbourRank(cabin, byId.get(other.cabin_id)!) !== null).map(other => names.get(other.reservation_ref)!))];
      return { id: cabin.id, deck: cabin.deck, accessible: cabin.accessible, window: cabin.window, chosenByRef: item.chosen_by_ref, chosenByName: item.chosen_by_ref === ref ? row.holder_name : names.get(item.chosen_by_ref) ?? 'le capitaine', besideNames: beside };
    }),
    group, role: group ? group.captainRef === ref ? 'captain' : 'member' : null,
    linked: linkedRow ? { ref: linkedRow.ref, holderName: publicName(linkedRow.holder_name), cabinIds: recorded.filter(item => item.reservation_ref === linkedRow.ref).map(item => item.cabin_id) } : null,
    parking: row.vehicle ? (await parkingOf(db, [ref])).get(ref) ?? null : null,
  };
}
/** Cabines libres sur la traversée, en ajoutant celles que le périmètre peut modifier. */
async function freeCabins(db: Db, sailingId: string, modifiable: string[]) {
  const { rows } = await db.query<{ id: string }>('SELECT c.id FROM cabins c WHERE NOT c.occupied AND (c.id = ANY($2::text[]) OR NOT EXISTS (SELECT 1 FROM reservation_cabins r WHERE r.cabin_id = c.id AND r.sailing_id = $1)) ORDER BY c.id', [sailingId, modifiable]);
  return rows.map(item => item.id);
}

export function registerReservations(app: FastifyInstance, pool: Pool, demoMode: boolean, authorize: Authorize, publish: (reason: 'selection' | 'group' | 'parking' | 'services') => void) {
  const contexts = new Map<string, ContextEntry>();
  const guard = async (request: FastifyRequest, reply: FastifyReply) => {
    if (!demoMode) { reply.code(404).send({ message: 'Dossiers simulés désactivés.' }); return undefined; }
    const session = await authorize(request, reply); if (!session) return undefined;
    if (session.role !== 'passenger') { reply.code(403).send({ message: 'Utilisez le parcours passager.' }); return undefined; }
    return session;
  };
  const fail = (reply: FastifyReply, error: unknown) => {
    if (error instanceof HttpIssue) return reply.code(error.status).send({ message: error.message });
    if (error && typeof error === 'object' && 'code' in error && error.code === '23505') return reply.code(409).send({ message: 'Une cabine vient d’être choisie par un autre voyageur. Actualisez le plan et choisissez une autre cabine.' });
    throw error;
  };
  async function transaction<T>(run: (client: PoolClient) => Promise<T>) {
    const client = await pool.connect();
    try { await client.query('BEGIN'); const result = await run(client); await client.query('COMMIT'); return result; }
    catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
  }

  app.get('/demo/reservations', async (request, reply) => {
    if (!await guard(request, reply)) return;
    return reservationFixtures.filter(item => item.demoLabel).map(item => ({ ref: item.ref, label: item.demoLabel }));
  });
  app.get<{ Params: { ref: string } }>('/reservations/:ref', { schema: { params: { type: 'object', properties: { ref: refParam } } } }, async (request, reply) => {
    if (!await guard(request, reply)) return;
    const view = await reservationView(pool, request.params.ref);
    if (!view) return reply.code(404).send({ message: 'Dossier de démonstration inconnu.' });
    reply.header('Cache-Control', 'no-store'); return view;
  });

  app.put<{ Params: { ref: string }; Body: { quantities: ServiceQuantities; importLocal?: boolean } }>('/reservations/:ref/services', {
    schema: { params: { type: 'object', properties: { ref: refParam } }, body: { type: 'object', additionalProperties: false, required: ['quantities'], properties: {
      quantities: { type: 'object', maxProperties: 6, additionalProperties: { type: 'integer', minimum: 0, maximum: 100 } }, importLocal: { type: 'boolean' },
    } } },
  }, async (request, reply) => {
    if (!await guard(request, reply)) return;
    try {
      const view = await transaction(async client => {
        const row = await reservation(client, request.params.ref, true);
        if (!row) throw new HttpIssue(404, 'Billet inconnu.');
        // A second browser must never overwrite a selection already migrated.
        if (request.body.importLocal && row.onboard_services !== null) return reservationView(client, row.ref);
        const issue = serviceSelectionIssue(request.body.quantities, toReservation(row));
        if (issue) throw new HttpIssue(400, issue);
        await client.query('UPDATE reservations SET onboard_services = $2::jsonb WHERE ref = $1', [row.ref, JSON.stringify(cleanServiceQuantities(request.body.quantities))]);
        return reservationView(client, row.ref);
      });
      publish('services'); return view;
    } catch (error) { return fail(reply, error); }
  });

  app.get<{ Params: { ref: string } }>('/selection/contexts/:ref', { schema: { params: { type: 'object', properties: { ref: refParam } } } }, async (request, reply) => {
    const session = await guard(request, reply); if (!session) return;
    const row = await reservation(pool, request.params.ref);
    if (!row) return reply.code(404).send({ message: 'Dossier de démonstration inconnu.' });
    const sailing = demoSailingById(row.sailing_id)!;
    const groupRow = await groupOf(pool, row.ref);
    const group = groupRow ? await groupView(pool, groupRow) : null;
    const memberRows = group ? (await pool.query<ReservationRow>('SELECT * FROM reservations WHERE ref = ANY($1::text[])', [group.members.map(member => member.ref)])).rows : [row];
    const ordered = group ? group.members.map(member => memberRows.find(item => item.ref === member.ref)!) : [row];
    const captain = group?.captainRef ?? row.ref;
    const recorded = await cabinsOf(pool, ordered.map(item => item.ref));
    // Cabines choisies par un invité lui-même avant de rejoindre le groupe : fixes.
    const fixedOf = (ref: string) => ref === captain ? [] : recorded.filter(item => item.reservation_ref === ref && item.chosen_by_ref === ref).map(item => item.cabin_id);
    const members: SelectionMember[] = ordered.map(item => ({
      ref: item.ref, holderName: item.ref === row.ref ? item.holder_name : publicName(item.holder_name), initials: initialsOf(item.holder_name),
      cabinCount: item.cabin_count, passengerCount: item.passengers.length, accessible: item.accessible, captain: item.ref === captain,
      fixedCabinIds: fixedOf(item.ref).slice(0, item.cabin_count),
      cabinTypes: remainingCabinTypes(item.cabin_types ?? [], fixedOf(item.ref).slice(0, item.cabin_count).map(id => byId.get(id)!)),
    }));
    const fixed = members.flatMap(member => member.fixedCabinIds);
    const current = recorded.filter(item => !fixed.includes(item.cabin_id)).map(item => item.cabin_id);
    const search = searchOfReservation(toReservation(row), sailing);
    const withCabins = members.filter(member => member.cabinCount > 0);
    for (const [id, entry] of contexts) if (Date.parse(entry.context.expiresAt) <= Date.now()) contexts.delete(id);
    const context: CabinSelectionContext = {
      version: 1, contextId: randomUUID(), reservationId: row.ref, journey: { sailing, search, crossingCents: crossingPrice(sailing, search) },
      requiredCabinCount: members.reduce((sum, member) => sum + member.cabinCount - member.fixedCabinIds.length, 0),
      cabinTypes: members.flatMap(member => member.cabinTypes ?? []),
      availableCabinIds: await freeCabins(pool, row.sailing_id, current), expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
      currentCabinIds: current, fixedCabinIds: fixed, mode: group ? 'group' : 'single', readOnly: !!group && captain !== row.ref,
      members, peopleCount: withCabins.reduce((sum, member) => sum + member.passengerCount, 0), accessibleRequired: withCabins.some(member => member.accessible),
    };
    contexts.set(context.contextId, { context, sessionGroup: session.group_id, ref: row.ref, scope: ordered.map(item => item.ref), fixed, members, groupId: group?.id ?? null });
    reply.header('Cache-Control', 'no-store');
    return context;
  });

  app.post<{ Body: { contextId: string; cabinIds: string[]; linkedRef?: string | null } }>('/selection/validate', {
    schema: { body: { type: 'object', additionalProperties: false, required: ['contextId', 'cabinIds'], properties: {
      contextId: { type: 'string', minLength: 1, maxLength: 80 },
      cabinIds: { type: 'array', minItems: 0, maxItems: 16, uniqueItems: true, items: { type: 'string', minLength: 1, maxLength: 80 } },
      linkedRef: { anyOf: [refParam, { type: 'null' }] },
    } } },
  }, async (request, reply) => {
    const session = await guard(request, reply); if (!session) return;
    const entry = contexts.get(request.body.contextId);
    if (!entry || entry.sessionGroup !== session.group_id || Date.parse(entry.context.expiresAt) <= Date.now())
      return reply.code(410).send({ message: 'Ce choix a expiré. Rouvrez le choix des cabines depuis votre billet.' });
    const { context } = entry;
    if (context.readOnly) return reply.code(403).send({ message: 'Seul le capitaine du groupe peut valider les cabines.' });
    const issue = contextSelectionIssue(context, request.body.cabinIds);
    if (issue) return reply.code(400).send({ message: issue });
    const ids = request.body.cabinIds;
    try {
      const assignments = await transaction(async client => {
        const locked = await client.query<{ ref: string }>('SELECT ref FROM reservations WHERE ref = ANY($1::text[]) ORDER BY ref FOR UPDATE', [entry.scope]);
        if (locked.rowCount !== entry.scope.length) throw new HttpIssue(409, 'Le dossier a changé. Rouvrez le choix des cabines.');
        const group = await groupOf(client, entry.ref);
        const members = group ? (await groupView(client, group)).members.map(member => member.ref) : [entry.ref];
        if (members.length !== entry.scope.length || members.some(ref => !entry.scope.includes(ref)) || (group?.id ?? null) !== entry.groupId)
          throw new HttpIssue(409, 'La composition du groupe a changé. Rouvrez le choix des cabines.');
        const taken = await client.query('SELECT id FROM cabins WHERE id = ANY($1::text[]) AND occupied', [ids]);
        if (taken.rowCount) throw new HttpIssue(409, 'Une cabine vient de devenir indisponible. Actualisez le plan et choisissez une autre cabine.');
        await client.query('DELETE FROM reservation_cabins WHERE reservation_ref = ANY($1::text[]) AND NOT (cabin_id = ANY($2::text[]))', [entry.scope, entry.fixed]);
        const distribution = context.mode === 'group'
          ? distributeCabins(entry.members.map(member => ({ ref: member.ref, quota: member.cabinCount - member.fixedCabinIds.length, accessible: member.accessible,
            hasAccessibleCabin: member.fixedCabinIds.some(id => byId.get(id)?.accessible), types: member.cabinTypes })), ids, cabins)
          : { ok: true as const, assignments: [{ ref: entry.ref, cabinIds: [...ids].sort() }] };
        if (!distribution.ok) throw new HttpIssue(400, distribution.issue);
        for (const assignment of distribution.assignments) for (const cabinId of assignment.cabinIds)
          await client.query('INSERT INTO reservation_cabins(reservation_ref, cabin_id, sailing_id, chosen_by_ref) VALUES($1,$2,$3,$4)', [assignment.ref, cabinId, context.journey.sailing.id, entry.ref]);
        if (request.body.linkedRef !== undefined) {
          const linked = request.body.linkedRef ? await reservation(client, request.body.linkedRef) : undefined;
          const valid = linked && linked.ref !== entry.ref && linked.sailing_id === context.journey.sailing.id;
          await client.query('UPDATE reservations SET linked_ref = $2 WHERE ref = $1', [entry.ref, valid ? linked.ref : null]);
        }
        return distribution.assignments;
      });
      contexts.delete(context.contextId);
      publish('selection');
      reply.header('Cache-Control', 'no-store');
      return createSelectionResult(context, ids.map(id => byId.get(id)!), 'recorded', assignments);
    } catch (error) { return fail(reply, error); }
  });

  app.get<{ Querystring: { ref: string; linked: string; count?: number } }>('/selection/neighbours', {
    schema: { querystring: { type: 'object', additionalProperties: false, required: ['ref', 'linked'], properties: { ref: refParam, linked: { type: 'string', minLength: 1, maxLength: 40 }, count: { type: 'integer', minimum: 1, maximum: 16 } } } },
  }, async (request, reply) => {
    if (!await guard(request, reply)) return;
    const own = await reservation(pool, request.query.ref);
    if (!own) return reply.code(404).send({ message: 'Dossier de démonstration inconnu.' });
    const linkedRef = request.query.linked.trim().toUpperCase();
    const linked = reservationRefPattern.test(linkedRef) ? await reservation(pool, linkedRef) : undefined;
    if (!linked) return reply.code(404).send({ message: 'Aucun dossier ne correspond à cette référence.' });
    if (linked.ref === own.ref) return reply.code(400).send({ message: 'Indiquez la référence d’un autre dossier que le vôtre.' });
    if (linked.sailing_id !== own.sailing_id) return reply.code(422).send({ message: 'Ce dossier voyage sur une autre traversée.' });
    const linkedCabins = (await cabinsOf(pool, [linked.ref])).map(item => item.cabin_id);
    const ownCabins = (await cabinsOf(pool, [own.ref])).map(item => item.cabin_id);
    const available = await freeCabins(pool, own.sailing_id, ownCabins);
    // Proposition limitée aux types de cabine prévus au billet (hublot, PMR).
    const types = own.cabin_types?.length ? own.cabin_types : Array.from({ length: request.query.count ?? 1 }, () => ({ window: false, accessible: own.accessible }));
    const result = proposeTypedNeighbours(linkedCabins, types, available, cabins);
    reply.header('Cache-Control', 'no-store');
    return { linked: { ref: linked.ref, holderName: publicName(linked.holder_name), cabinIds: linkedCabins }, ...result } satisfies NeighbourProposal;
  });

  // Place de parking : enregistrée par scan du QR code de la place (une place par billet avec véhicule).
  app.put<{ Params: { ref: string }; Body: { spotId: string } }>('/reservations/:ref/parking', {
    schema: { params: { type: 'object', properties: { ref: refParam } }, body: { type: 'object', additionalProperties: false, required: ['spotId'], properties: { spotId: { type: 'string', minLength: 3, maxLength: 20 } } } },
  }, async (request, reply) => {
    if (!await guard(request, reply)) return;
    try {
      const view = await transaction(async client => {
        const row = await reservation(client, request.params.ref.toUpperCase(), true);
        if (!row) throw new HttpIssue(404, 'Billet inconnu.');
        if (!row.vehicle) throw new HttpIssue(422, 'Ce billet ne comprend pas de véhicule.');
        const spot = findParkingSpot(request.body.spotId);
        if (!spot) throw new HttpIssue(400, 'Place inconnue. Le code ressemble à 3-B-12.');
        const { rows } = await client.query<{ reservation_ref: string }>('SELECT reservation_ref FROM vehicle_parking WHERE sailing_id = $1 AND spot_id = $2', [row.sailing_id, spot.id]);
        if (rows[0] && rows[0].reservation_ref !== row.ref) throw new HttpIssue(409, `La place ${spot.id} est déjà enregistrée pour un autre véhicule. Vérifiez le code de votre place.`);
        await client.query('INSERT INTO vehicle_parking(reservation_ref, sailing_id, spot_id, saved_at) VALUES($1,$2,$3,now()) ON CONFLICT (reservation_ref) DO UPDATE SET spot_id = EXCLUDED.spot_id, sailing_id = EXCLUDED.sailing_id, saved_at = now()', [row.ref, row.sailing_id, spot.id]);
        return reservationView(client, row.ref);
      });
      publish('parking');
      return view;
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === '23505') return reply.code(409).send({ message: 'Cette place vient d’être enregistrée pour un autre véhicule. Vérifiez le code de votre place.' });
      return fail(reply, error);
    }
  });
  app.delete<{ Params: { ref: string } }>('/reservations/:ref/parking', { schema: { params: { type: 'object', properties: { ref: refParam } } } }, async (request, reply) => {
    if (!await guard(request, reply)) return;
    const ref = request.params.ref.toUpperCase();
    if (!await reservation(pool, ref)) return reply.code(404).send({ message: 'Billet inconnu.' });
    await pool.query('DELETE FROM vehicle_parking WHERE reservation_ref = $1', [ref]);
    publish('parking');
    return reservationView(pool, ref);
  });

  app.post<{ Body: { ref: string } }>('/groups', {
    schema: { body: { type: 'object', additionalProperties: false, required: ['ref'], properties: { ref: refParam } } },
  }, async (request, reply) => {
    if (!await guard(request, reply)) return;
    try {
      const view = await transaction(async client => {
        const own = await reservation(client, request.body.ref, true);
        if (!own) throw new HttpIssue(404, 'Dossier de démonstration inconnu.');
        if (await groupOf(client, own.ref)) throw new HttpIssue(409, 'Ce dossier fait déjà partie d’un groupe.');
        const id = randomUUID();
        for (let attempt = 0; ; attempt++) {
          const code = `MER-${randomInt(1000, 10000)}`;
          const created = await client.query('INSERT INTO travel_groups(id, code, sailing_id, captain_ref) VALUES($1,$2,$3,$4) ON CONFLICT(code) DO NOTHING', [id, code, own.sailing_id, own.ref]);
          if (created.rowCount) break;
          if (attempt > 8) throw new HttpIssue(503, 'Impossible de créer un code de groupe. Réessayez.');
        }
        await client.query('INSERT INTO travel_group_members(group_id, reservation_ref) VALUES($1,$2)', [id, own.ref]);
        return groupView(client, (await client.query<GroupRow>('SELECT * FROM travel_groups WHERE id = $1', [id])).rows[0]!);
      });
      publish('group');
      return reply.code(201).send(view);
    } catch (error) { return fail(reply, error); }
  });

  app.post<{ Body: { code: string; ref: string } }>('/groups/join', {
    schema: { body: { type: 'object', additionalProperties: false, required: ['code', 'ref'], properties: { code: { type: 'string', minLength: 1, maxLength: 20 }, ref: refParam } } },
  }, async (request, reply) => {
    if (!await guard(request, reply)) return;
    const code = normalizeGroupCode(request.body.code);
    if (!groupCodePattern.test(code)) return reply.code(400).send({ message: 'Le code ressemble à MER-4821.' });
    try {
      const view = await transaction(async client => {
        const { rows } = await client.query<GroupRow>('SELECT * FROM travel_groups WHERE code = $1 FOR UPDATE', [code]);
        const group = rows[0];
        if (!group) throw new HttpIssue(404, 'Aucun groupe ne correspond à ce code.');
        const own = await reservation(client, request.body.ref, true);
        if (!own) throw new HttpIssue(404, 'Dossier de démonstration inconnu.');
        const current = await groupOf(client, own.ref);
        if (current?.id === group.id) return groupView(client, group);
        if (current) throw new HttpIssue(409, 'Ce dossier fait déjà partie d’un autre groupe.');
        if (own.sailing_id !== group.sailing_id) throw new HttpIssue(422, 'Ce groupe voyage sur une autre traversée que votre billet.');
        const count = await client.query('SELECT 1 FROM travel_group_members WHERE group_id = $1', [group.id]);
        if ((count.rowCount ?? 0) >= maxGroupMembers) throw new HttpIssue(409, `Ce groupe est complet : ${maxGroupMembers} dossiers au maximum.`);
        await client.query('INSERT INTO travel_group_members(group_id, reservation_ref) VALUES($1,$2)', [group.id, own.ref]);
        return groupView(client, group);
      });
      publish('group');
      return view;
    } catch (error) { return fail(reply, error); }
  });

  app.post<{ Params: { id: string }; Body: { ref: string } }>('/groups/:id/leave', {
    schema: { params: { type: 'object', properties: { id: { type: 'string', format: 'uuid' } } }, body: { type: 'object', additionalProperties: false, required: ['ref'], properties: { ref: refParam } } },
  }, async (request, reply) => {
    if (!await guard(request, reply)) return;
    const { rows } = await pool.query<GroupRow>('SELECT * FROM travel_groups WHERE id = $1', [request.params.id]);
    const group = rows[0];
    if (!group) return reply.code(404).send({ message: 'Groupe introuvable.' });
    // Le capitaine qui part dissout le groupe ; les cabines déjà enregistrées restent attribuées.
    if (group.captain_ref === request.body.ref) await pool.query('DELETE FROM travel_groups WHERE id = $1', [group.id]);
    else await pool.query('DELETE FROM travel_group_members WHERE group_id = $1 AND reservation_ref = $2', [group.id, request.body.ref]);
    publish('group');
    return { ok: true };
  });

  app.get<{ Params: { id: string } }>('/groups/:id', { schema: { params: { type: 'object', properties: { id: { type: 'string', format: 'uuid' } } } } }, async (request, reply) => {
    if (!await guard(request, reply)) return;
    const { rows } = await pool.query<GroupRow>('SELECT * FROM travel_groups WHERE id = $1', [request.params.id]);
    if (!rows[0]) return reply.code(404).send({ message: 'Groupe introuvable.' });
    reply.header('Cache-Control', 'no-store');
    return groupView(pool, rows[0]);
  });
}
