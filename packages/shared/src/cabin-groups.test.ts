import { test } from 'node:test';
import assert from 'node:assert/strict';
import { proposeCabinGroups } from './cabin-groups';
import { cabins,edges,nodes } from './boat';
import type { Cabin } from './models';

test('propositions distinctes : disponibilité, budget, capacité et même pont', () => {
  const occupied=['6101','5101'];
  const proposals=proposeCabinGroups(cabins,{ people: 6,count: 2,occupied,budgetCents: 16000 });
  assert.ok(proposals.length>0 && proposals.length<=3);
  assert.equal(new Set(proposals.map(proposal => proposal.id)).size,proposals.length);
  for (const proposal of proposals) {
    assert.equal(proposal.cabinIds.length,2);
    assert.ok(proposal.priceCents<=16000);
    assert.ok(proposal.capacity>=6);
    for (const id of proposal.cabinIds) { assert.ok(!occupied.includes(id)); assert.equal(cabins.find(cabin => cabin.id===id)!.deck,proposal.deck); }
  }
});
test('un besoin adapté exige une cabine adaptée, pas toutes, et respecte les ascenseurs bloqués', () => {
  const blocked=edges.filter(edge => edge.id.startsWith('lift')).map(edge => edge.id);
  const result=proposeCabinGroups(cabins,{ people: 6,count: 2,occupied: [],accessibleRequired: true,blockedEdges: blocked });
  assert.ok(result.length);
  for (const proposal of result) { assert.equal(proposal.deck,5); assert.ok(proposal.cabinIds.some(id => cabins.find(cabin => cabin.id===id)!.accessible)); }
});
test('la priorité à la proximité utilise les couloirs, même si deux cabines paraissent voisines', () => {
  const sample=(id: string,x: number): Cabin => ({ id,deck: 5,x,y: 0,width: 1,height: 1,capacity: 4,window: false,accessible: false,priceCents: 6000,doorNode: `door-${id}` });
  const catalog=[sample('5100',0),sample('5102',1),sample('5104',100)];
  const graph={ nodes: ['a','b',...catalog.map(cabin => cabin.doorNode)].map(id => ({ id,deck: 5 as const,x: 0,y: 0,label: id })),edges: [
    { id: 'walk',from: 'a',to: 'b',cost: 100 },
    ...catalog.map((cabin,i) => ({ id: cabin.id,from: i===1 ? 'b' : 'a',to: cabin.doorNode,cost: 1 })),
  ] };
  const result=proposeCabinGroups(catalog,{ people: 6,count: 2,occupied: [],origin: 'a' },graph);
  assert.deepEqual([...result[0]!.cabinIds].sort(),['5100','5104']);
});
test('aucune proposition si le budget, la capacité ou le départ ne conviennent', () => {
  assert.deepEqual(proposeCabinGroups(cabins,{ people: 6,count: 2,occupied: [],budgetCents: 100 }),[]);
  assert.deepEqual(proposeCabinGroups(cabins,{ people: 6,count: 1,occupied: [] }),[]);
  assert.deepEqual(proposeCabinGroups(cabins,{ people: 6,count: 2,occupied: [],origin: 'unknown' }),[]);
  assert.deepEqual(proposeCabinGroups(cabins,{ people: 6,count: 2,occupied: [],budgetCents: NaN }),[]);
});
test('les cabines coupées du réseau ne sont jamais proposées', () => {
  const graph={ nodes,edges: edges.filter(edge => edge.to!=='door-5101' && edge.from!=='door-5101') };
  assert.ok(proposeCabinGroups(cabins,{ people: 2,count: 1,occupied: [],accessibleRequired: true },graph).every(proposal => !proposal.cabinIds.includes('5101')));
});
