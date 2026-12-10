import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importVesselPlan, readCsv } from './plan-import';
const metadata = { vesselId: 'exemple', name: 'Navire exemple', source: 'Jeu synthétique', illustrative: true };
const files = {
  decks: 'id;label\n7;Pont sept',
  cabins: 'id;deck;x;y;width;height;doorNode;capacity;accessible;window;phoneKey\n0701;7;10;20;8;10;door;unknown;unknown;true;unknown',
  nodes: 'id;deck;x;y;label\ndoor;7;10;20;Cabine 0701\nhall;7;12;20;Accueil',
  edges: 'id;from;to;cost;stairs\nwalk;door;hall;2;false',
  places: 'id;deck;label;category;nodeId\naccueil;7;"Accueil; informations";services;hall',
};
test('CSV : BOM, point-virgule, guillemets, retours ligne et identifiants sont conservés', () => {
  assert.deepEqual(readCsv('\uFEFFid,label\r\n0701,"Cabine ""mer""\navant"'), [{ id: '0701', label: 'Cabine "mer"\navant' }]);
  const plan = importVesselPlan(metadata, files);
  assert.equal(plan.cabins[0]!.id, '0701');
  assert.equal(plan.cabins[0]!.capacity, null);
  assert.equal(plan.cabins[0]!.phoneKey, null);
  assert.equal(plan.places[0]!.label, 'Accueil; informations');
});
test('les erreurs de structure, géométrie et références ne produisent aucun plan', () => {
  assert.throws(() => readCsv('id,id\na,b'), /dupliqués/);
  assert.throws(() => readCsv('id,label\na,"test'), /non fermé/);
  assert.throws(() => readCsv('id,label\na,"test"xx'), /après/);
  assert.throws(() => readCsv('id,label\na'), /colonnes/);
  assert.throws(() => importVesselPlan(metadata, { ...files, nodes: files.nodes + '\ndoor;7;0;0;Autre' }), /dupliqué/);
  assert.throws(() => importVesselPlan(metadata, { ...files, edges: files.edges.replace('door;hall','door;missing') }), /Liaison/);
  assert.throws(() => importVesselPlan(metadata, { ...files, cabins: files.cabins.replace(';8;10;', ';-8;10;') }), /width/);
  assert.throws(() => importVesselPlan(metadata, { ...files, cabins: files.cabins.replace(';7;10;', ';6;10;') }), /Pont inconnu/);
  assert.throws(() => importVesselPlan(metadata, { ...files, edges: files.edges.replace(';false',';unknown') }), /stairs/);
});
