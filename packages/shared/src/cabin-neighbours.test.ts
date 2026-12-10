import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cabins } from './boat';
import { cabinNeighbours, distributeCabins, neighbourRank, proposeNeighbourCabins } from './cabin-neighbours';
import { normalizeGroupCode } from './reservation';

const cabin = (id: string) => cabins.find(item => item.id === id)!;

test('côte à côte : même pont, même côté du couloir, numéro ±2 en priorité, puis en face', () => {
  assert.equal(neighbourRank(cabin('5214'), cabin('5216')), 0);
  assert.equal(neighbourRank(cabin('5214'), cabin('5212')), 0);
  assert.equal(neighbourRank(cabin('5214'), cabin('5213')), 2);
  assert.deepEqual(cabinNeighbours(cabin('5214'), cabins).map(item => item.cabin.id), ['5212', '5216', '5213']);
});
test('ni dos à dos, ni sur un autre pont, ni de l’autre côté d’une rangée', () => {
  // 5214 (rangée y 103) et 5115 (rangée y 125) partagent une cloison mais pas le couloir.
  assert.equal(neighbourRank(cabin('5214'), cabin('5115')), null);
  assert.equal(neighbourRank(cabin('5214'), cabin('6214')), null);
  assert.equal(neighbourRank(cabin('5214'), cabin('5116')), null);
  assert.equal(neighbourRank(cabin('5214'), cabin('5214')), null);
});
test('proposition voisine : prolonge la rangée du proche, puis passe en face', () => {
  const all = cabins.map(item => item.id);
  assert.deepEqual(proposeNeighbourCabins(['5214', '5216'], 2, all, cabins).proposal, ['5212', '5218']);
  const busy = all.filter(id => !['5212', '5218', '5210', '5220'].includes(id));
  const result = proposeNeighbourCabins(['5214', '5216'], 2, busy, cabins);
  assert.deepEqual(result.proposal.sort(), ['5213', '5215']);
  assert.ok(result.candidates.every(id => busy.includes(id)));
  assert.deepEqual(proposeNeighbourCabins([], 2, all, cabins).proposal, []);
});
test('répartition automatique : capitaine d’abord, invités par ordre d’arrivée, cabines regroupées', () => {
  const result = distributeCabins([
    { ref: 'CAPITAINE', quota: 2, accessible: false },
    { ref: 'INVITE', quota: 1, accessible: false },
  ], ['5222', '5212', '5214'], cabins);
  assert.ok(result.ok);
  assert.deepEqual(result.assignments, [{ ref: 'CAPITAINE', cabinIds: ['5212', '5214'] }, { ref: 'INVITE', cabinIds: ['5222'] }]);
});
test('répartition automatique : la cabine PMR revient obligatoirement au dossier PMR', () => {
  const result = distributeCabins([
    { ref: 'CAPITAINE', quota: 1, accessible: false },
    { ref: 'PMR', quota: 1, accessible: true },
  ], ['5101', '5105'], cabins);
  assert.ok(result.ok);
  assert.deepEqual(result.assignments.find(item => item.ref === 'PMR')!.cabinIds, ['5101']);
  assert.deepEqual(result.assignments.find(item => item.ref === 'CAPITAINE')!.cabinIds, ['5105']);
  const missing = distributeCabins([{ ref: 'PMR', quota: 1, accessible: true }], ['5105'], cabins);
  assert.equal(missing.ok, false);
  const counted = distributeCabins([{ ref: 'A', quota: 2, accessible: false }], ['5105'], cabins);
  assert.equal(counted.ok, false);
});

test('le code de groupe saisi à la main est normalisé', () => {
  for (const input of ['MER-3814', 'mer 3814', 'MER3814', ' 3814 ', 'mer–3814']) assert.equal(normalizeGroupCode(input), 'MER-3814');
  assert.equal(normalizeGroupCode('abc'), 'ABC');
  assert.equal(normalizeGroupCode('MER-381'), 'MER-381');
});
