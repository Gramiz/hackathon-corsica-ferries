import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cabins } from './boat';
import { defaultSearch,demoSailings,resolveJourney } from './journey';
import { createSelectionResult,selectionIssue,contextSelectionIssue } from './selection-contract';

const search={ ...defaultSearch(),adults: 4,children: 2,babies: 0 };
const journey=resolveJourney(search,demoSailings(search)[0]!.id)!;
test('la sélection renvoie la réservation, la traversée et le total des cabines uniquement', () => {
  const chosen=cabins.filter(cabin => ['6101','6103'].includes(cabin.id));
  const result=createSelectionResult({ version: 1,contextId: 'context',reservationId: 'DEMO-001',journey,requiredCabinCount: 2,availableCabinIds: ['6101','6103'],expiresAt: new Date(Date.now()+60_000).toISOString() },chosen);
  assert.equal(result.reservationId,'DEMO-001'); assert.equal(result.sailingId,journey.sailing.id);
  assert.equal(result.cabinTotalCents,15300); assert.equal(result.status,'selection');
  assert.equal('bookingId' in result,false);
});
test('capacité, besoin adapté, doublons et cabines inconnues sont refusés', () => {
  assert.ok(selectionIssue(journey,['6101']));
  assert.ok(selectionIssue(journey,['6101','6101']));
  assert.ok(selectionIssue(journey,['6999','6103']));
  const adapted={ ...journey,search: { ...search,accessible: true } };
  assert.ok(selectionIssue(adapted,['6102','6104']));
  assert.equal(selectionIssue(adapted,['6101','6104']),null);
});

test('le dossier impose le nombre exact et sa propre liste de cabines autorisées', () => {
  const context = { version: 1 as const, contextId: 'context', reservationId: 'R', journey, requiredCabinCount: 2, availableCabinIds: ['6101','6103'], expiresAt: '2099-01-01' };
  assert.match(contextSelectionIssue(context,['6101'])!, /exactement 2/);
  assert.match(contextSelectionIssue(context,['6101','6103','6105'])!, /exactement 2/);
  assert.match(contextSelectionIssue(context,['6101','6105'])!, /disponibilités/);
  assert.equal(contextSelectionIssue(context,['6101','6103']), null);
});
