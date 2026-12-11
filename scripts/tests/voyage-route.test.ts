import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crossingTimes, routeLength, routeOf } from '../../apps/mobile/src/features/voyage/voyage-route';

const night = { date: '2026-12-19', departureTime: '20:00', arrivalTime: '07:00' };
const at = (value: string) => new Date(value).getTime();

test('traversée de nuit : à quai, en mer puis arrivée', () => {
  assert.deepEqual([crossingTimes(night, at('2026-12-11T10:00')).phase, crossingTimes(night, at('2026-12-11T10:00')).progress], ['before', 0]);
  const middle = crossingTimes(night, at('2026-12-20T01:30'));
  assert.equal(middle.phase, 'sea'); assert.equal(middle.progress, .5);
  assert.deepEqual([crossingTimes(night, at('2026-12-20T07:00')).phase, crossingTimes(night, at('2026-12-20T07:00')).progress], ['arrived', 1]);
});
test('route : du port de départ au port d’arrivée, même longueur au retour', () => {
  const out = routeOf({ departure: 'Toulon', arrival: 'Bastia' }), back = routeOf({ departure: 'Bastia', arrival: 'Toulon' });
  assert.deepEqual(out.points[0], out.from); assert.deepEqual(out.points.at(-1), out.to);
  assert.deepEqual(back.points[0], out.to);
  assert.ok(routeLength(out.points) > 150 && routeLength(out.points) < 220);
  assert.ok(Math.abs(routeLength(out.points) - routeLength(back.points)) < 2);
});
