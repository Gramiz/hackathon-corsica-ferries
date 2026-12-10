import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StepDetector, TurnDetector, advance, confirmTransfer, initialTracker, pointAlong, turn } from './pedestrian-tracker';
import { anchorEndpoint, findAnchor, routeTo, type RouteStep } from './wayfinding';

// Enregistrements simulés à 50 Hz : norme de l'accélération (m/s²) et rotation verticale (°/s).
const samples = (seconds: number, value: (t: number) => number, from = 0) => Array.from({ length: Math.round(seconds * 50) }, (_, i) => ({ t: from * 1000 + i * 20, v: value(i / 50) }));
const noise = (t: number) => Math.sin(t * 97.3) * 0.15 + Math.sin(t * 41.1) * 0.1;
const count = (data: { t: number; v: number }[]) => { const detector = new StepDetector(); return data.filter(item => detector.push(item.v, item.t)).length; };

test('pas : 10 s de marche à 1,8 pas/s ≈ 18 pas, même avec la houle', () => {
  const walk = count(samples(10, t => 9.81 + 2.4 * Math.sin(2 * Math.PI * 1.8 * t) + noise(t)));
  assert.ok(walk >= 16 && walk <= 19, `${walk} pas`);
  const withSwell = count(samples(10, t => 9.81 + 2.4 * Math.sin(2 * Math.PI * 1.8 * t) + 1.5 * Math.sin(2 * Math.PI * t / 8) + noise(t)));
  assert.ok(withSwell >= 15 && withSwell <= 19, `${withSwell} pas avec houle`);
});
test('houle seule (passager immobile) : aucun pas compté', () => {
  assert.equal(count(samples(30, t => 9.81 + 1.5 * Math.sin(2 * Math.PI * t / 8) + 0.8 * Math.sin(2 * Math.PI * t / 5.5) + noise(t))), 0);
});
test('virage : 90° détecté, les petits mouvements de la main ignorés', () => {
  const detector = new TurnDetector();
  const turns = [...samples(1, () => 0), ...samples(1, () => 90, 1), ...samples(1.5, () => 0, 2)].map(item => detector.push(item.v, item.t)).filter(value => value !== null);
  assert.equal(turns.length, 1); assert.ok(Math.abs(turns[0]! - 90) < 5);
  const wobble = new TurnDetector();
  assert.equal(samples(10, t => 12 * Math.sin(t * 3)).map(item => wobble.push(item.v, item.t)).filter(value => value !== null).length, 0);
});

// Trajet réel (garage 3 → cabine 5212 : escaliers puis couloirs) et couloir droit de 60 m.
const steps = routeTo(anchorEndpoint(findAnchor('R-3-ES')!), { kind: 'cabin', id: '5212' })!.steps;
const corridor: RouteStep[] = [{ level: 5, title: 'Cabine', detail: '', points: [{ x: 100, y: 96 }, { x: 100 + 60 / 0.151, y: 96 }], metres: 60, seconds: 55, transfer: null }];
test('suivi : la position avance sur le trajet, s’arrête à chaque escalier et attend la confirmation', () => {
  let state = initialTracker();
  for (let step = 0; step < steps.length; step++) {
    for (let i = 0; i < 400; i++) state = advance(state, steps, 0.7);
    assert.ok(state.metres >= steps[step]!.metres - 1.5);
    if (steps[step]!.transfer) { assert.equal(state.awaitingTransfer, true); state = confirmTransfer(state, steps); assert.equal(state.step, step + 1); assert.equal(state.metres, 0); }
  }
  assert.equal(state.status, 'arrived');
});
test('incertitude : grandit en marchant, position approximative au-delà de 30 m', () => {
  let state = initialTracker();
  for (let i = 0; i < 20; i++) state = advance(state, corridor, 0.7);
  assert.equal(state.status, 'ok');
  for (let i = 0; i < 30; i++) state = advance(state, corridor, 0.7);
  assert.equal(state.status, 'approximate');
  assert.ok(state.uncertainty > 4);
});
test('virages hors trajet et demi-tour : on propose de rescanner', () => {
  let state = initialTracker();
  for (let i = 0; i < 20; i++) state = advance(state, corridor, 0.7);
  state = turn(turn(state, corridor, 90), corridor, -90);
  assert.equal(state.status, 'off-route');
  assert.equal(turn(initialTracker(), corridor, 180).status, 'off-route');
});
test('point estimé : sur la ligne du trajet', () => {
  const start = pointAlong(steps[0]!, 0); const end = pointAlong(steps[0]!, 10_000);
  assert.deepEqual(start, steps[0]!.points[0]);
  assert.deepEqual(end, steps[0]!.points.at(-1));
});
