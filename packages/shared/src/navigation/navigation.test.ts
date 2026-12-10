import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findRoute } from './index';

test('sans escalier : le trajet utilise l’ascenseur avant', () => {
  const route = findRoute('5-corridor-1', 'door-6101', { stepFree: true });
  assert.ok(route);
  assert.ok(route.edgeIds.includes('lift-forward'));
  assert.ok(!route.edgeIds.includes('stairs'));
});
test('une panne recalcule le trajet via l’ascenseur arrière', () => {
  const route = findRoute('5-corridor-1', 'door-6101', { stepFree: true, blockedEdges: ['lift-forward'] });
  assert.ok(route);
  assert.ok(route.edgeIds.includes('lift-aft'));
  assert.ok(!route.edgeIds.includes('lift-forward'));
});
test('aucun trajet accessible : pas de repli par les escaliers', () => {
  assert.equal(findRoute('5-corridor-1', 'door-6101', { stepFree: true, blockedEdges: ['lift-forward', 'lift-aft'] }), null);
  assert.ok(findRoute('5-corridor-1', 'door-6101', { blockedEdges: ['lift-forward', 'lift-aft'] })?.edgeIds.includes('stairs'));
});
test('les points inconnus sont refusés et une arrivée au départ est valide', () => {
  assert.equal(findRoute('unknown', 'door-6101'), null);
  assert.equal(findRoute('door-6101', 'door-6101')?.cost, 0);
});

test('les services sont reliés aux ponts, avec un trajet sans escalier', () => {
  const route = findRoute('5-corridor-1','poi-information',{ stepFree: true });
  assert.ok(route);
  assert.ok(route.edgeIds.some(id => /^lift-(forward|aft)-6-7$/.test(id)));
  assert.ok(!route.edgeIds.some(id => id.startsWith('stairs')));
  assert.ok(route.nodeIds.includes('poi-information'));
  assert.equal(findRoute('5-corridor-1','poi-chiosco-bar',{ stepFree: true }), null);
  assert.ok(findRoute('5-corridor-1','poi-dog-demo'));
});
