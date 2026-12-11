import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeWalkGraph } from './ship-walk';
import { walkGraph } from './walk-graph.generated';

test('les distances précalculées entre paliers correspondent au navire (sinon : npm run build:walk-graph)', () => {
  assert.deepEqual(walkGraph, JSON.parse(JSON.stringify(computeWalkGraph())));
});
