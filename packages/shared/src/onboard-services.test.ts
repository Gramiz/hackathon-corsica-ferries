import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onboardServices } from './onboard-services';
import { shipPois } from './places';
import { resolveTarget } from './wayfinding';

test('chaque service à bord mène à un lieu réel du plan', () => {
  for (const service of onboardServices) {
    assert.ok(shipPois.some(poi => poi.id === service.placeId), service.id);
    assert.ok(resolveTarget({ kind: 'poi', id: service.placeId }), service.id);
  }
});
