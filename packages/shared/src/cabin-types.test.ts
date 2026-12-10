import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cabins } from './boat';
import { distributeCabins } from './cabin-neighbours';
import { cabinTypeIssue, describeCabinTypes, proposeTypedNeighbours, remainingCabinTypes, typesOfCabins } from './cabin-types';
import { contextSelectionIssue } from './selection-contract';

const cabin = (id: string) => cabins.find(item => item.id === id)!;
const interior = { window: false, accessible: false };
const seaView = { window: true, accessible: false };
const pmr = { window: false, accessible: true };

test('les types du billet sont décrits en français', () => {
  assert.equal(describeCabinTypes([interior, seaView]), '1 cabine avec hublot et 1 cabine intérieure');
  assert.equal(describeCabinTypes([pmr, interior, interior]), '1 cabine adaptée PMR et 2 cabines intérieures');
});
test('les cabines choisies doivent reprendre exactement les types du billet', () => {
  assert.equal(cabinTypeIssue([seaView, interior], [cabin('5920'), cabin('5212')]), null);
  assert.match(cabinTypeIssue([seaView, interior], [cabin('5212'), cabin('5218')])!, /prévoit 1 cabine avec hublot et 1 cabine intérieure\. Il manque 1 cabine avec hublot\./);
  assert.match(cabinTypeIssue([pmr], [cabin('5105')])!, /adaptée PMR/);
});
test('les cabines fixes consomment le type correspondant', () => {
  assert.deepEqual(remainingCabinTypes([seaView, interior], [cabin('5214')]), [seaView]);
  assert.deepEqual(typesOfCabins([cabin('5101')]), [pmr]);
});
test('le contexte refuse une cabine d’un autre type', () => {
  const context = { version: 1 as const, contextId: 'c', reservationId: 'R', availableCabinIds: ['5212', '5218', '5920'], expiresAt: '2099-01-01', requiredCabinCount: 2,
    cabinTypes: [seaView, interior], mode: 'group' as const, peopleCount: 4, journey: {} as never };
  assert.match(contextSelectionIssue(context, ['5212', '5218'])!, /hublot/);
  assert.equal(contextSelectionIssue(context, ['5212', '5920']), null);
});
test('voisins proposés par type, répartition du groupe par type', () => {
  const result = proposeTypedNeighbours(['5214', '5216'], [seaView, interior], cabins.map(item => item.id).filter(id => !['5214', '5216'].includes(id)), cabins);
  assert.equal(result.proposal.length, 2);
  assert.equal(cabinTypeIssue([seaView, interior], result.proposal.map(cabin)), null);
  const split = distributeCabins([
    { ref: 'A', quota: 2, accessible: false, types: [seaView, interior] },
    { ref: 'B', quota: 1, accessible: true, types: [pmr] },
  ], ['5212', '5101', '5920'], cabins);
  assert.ok(split.ok);
  if (split.ok) assert.deepEqual(split.assignments, [{ ref: 'A', cabinIds: ['5920', '5212'] }, { ref: 'B', cabinIds: ['5101'] }]);
});
