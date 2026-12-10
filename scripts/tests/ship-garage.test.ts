import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ShipDeckId } from '@corsica/shared';
import { garageDecks, garageRamps } from '../../apps/mobile/src/features/reservation/boat/ship-garage';
import { svgHull } from '../../apps/mobile/src/features/reservation/boat/svg-decks.generated';

type Rect = { x0: number; x1: number; z0: number; z1: number };
const garageLevels: Partial<Record<ShipDeckId, number>> = { '2': 2, '3': 3, '3C': 3.5 };
const margin = .1;

// Bords bâbord (min z) et tribord (max z) du contour de coque à l'abscisse x.
function hullAt(x: number) {
  const crossings: number[] = [];
  for (let i = 0; i < svgHull.length; i++) {
    const [ax, az] = svgHull[i]!; const [bx, bz] = svgHull[(i + 1) % svgHull.length]!;
    if ((ax <= x && x <= bx) || (bx <= x && x <= ax)) crossings.push(ax === bx ? Math.min(az, bz) : az + (bz - az) * (x - ax) / (bx - ax));
    if (ax === bx && ax === x) crossings.push(Math.max(az, bz));
  }
  return { port: Math.min(...crossings), starboard: Math.max(...crossings) };
}
const hullX = { min: Math.min(...svgHull.map(([x]) => x)), max: Math.max(...svgHull.map(([x]) => x)) };
function insideHull(x: number, z: number) {
  if (x < -17 || x > hullX.max - margin) return false;
  const { port, starboard } = hullAt(x);
  return z >= port + margin && z <= starboard - margin;
}
function rectInsideHull(rect: Rect) {
  for (let k = 0; k <= 20; k++) {
    const x = rect.x0 + (rect.x1 - rect.x0) * k / 20;
    if (!insideHull(x, rect.z0) || !insideHull(x, rect.z1)) return false;
  }
  return true;
}
const wellFormed = (r: Rect) => [r.x0, r.x1, r.z0, r.z1].every(Number.isFinite) && r.x0 < r.x1 && r.z0 < r.z1;
const overlap = (a: Rect, b: Rect) => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;
const show = (r: Rect) => `[${r.x0}, ${r.x1}] x [${r.z0}, ${r.z1}]`;
const allRects = () => [
  ...garageDecks.flatMap(deck => [
    ...deck.lanes.map(rect => ({ what: `file du pont ${deck.deck}`, rect })),
    ...deck.casings.map(rect => ({ what: rect.id, rect })),
    ...deck.doors.map(rect => ({ what: rect.id, rect })),
  ]),
  ...garageRamps.map(rect => ({ what: rect.id, rect })),
];

test('les garages occupent uniquement les ponts garages, une fois chacun', () => {
  const decks = garageDecks.map(deck => deck.deck);
  assert.equal(new Set(decks).size, decks.length);
  for (const deck of garageDecks) {
    assert.ok(garageLevels[deck.deck] !== undefined, `pont ${deck.deck} hors garages`);
    assert.ok(deck.lanes.length > 0, `pont ${deck.deck} sans file`);
    assert.ok(['cars', 'trucks', 'mixed'].includes(deck.vehicles));
  }
});

test('rectangles bien formés', () => {
  for (const { what, rect } of allRects()) assert.ok(wellFormed(rect), `${what} mal formé : ${show(rect)}`);
});

test('tout reste dans la coque, avec une marge', () => {
  for (const { what, rect } of allRects()) assert.ok(rectInsideHull(rect), `${what} hors coque : ${show(rect)}`);
  for (const deck of garageDecks) for (const [x, z] of deck.pillars) {
    assert.ok(Number.isFinite(x) && Number.isFinite(z) && insideHull(x, z), `épontille hors coque au pont ${deck.deck} : ${x}, ${z}`);
  }
});

test('les files ne se chevauchent pas et évitent caissons, rampes et épontilles', () => {
  for (const deck of garageDecks) {
    const obstacles = [...deck.casings, ...garageRamps.filter(ramp => ramp.from === deck.deck)];
    deck.lanes.forEach((lane, i) => {
      deck.lanes.slice(i + 1).forEach(other => assert.ok(!overlap(lane, other), `pont ${deck.deck} : files ${show(lane)} et ${show(other)} superposées`));
      for (const obstacle of obstacles) assert.ok(!overlap(lane, obstacle), `pont ${deck.deck} : file ${show(lane)} sur ${obstacle.id}`);
      for (const [x, z] of deck.pillars) assert.ok(!(lane.x0 < x && x < lane.x1 && lane.z0 < z && z < lane.z1), `pont ${deck.deck} : épontille ${x}, ${z} dans une file`);
    });
  }
});

test('les rampes relient deux ponts garages, du plus bas au plus haut', () => {
  for (const ramp of garageRamps) {
    const from = garageLevels[ramp.from]; const to = garageLevels[ramp.to];
    assert.ok(from !== undefined && to !== undefined, `${ramp.id} : pont hors garages`);
    assert.ok(from < to, `${ramp.id} : doit monter de ${ramp.from} vers ${ramp.to}`);
    assert.ok(garageDecks.some(deck => deck.deck === ramp.from) && garageDecks.some(deck => deck.deck === ramp.to), `${ramp.id} : pont sans garage`);
    assert.ok(ramp.rise === 'fore' || ramp.rise === 'aft');
    for (const casing of garageDecks.find(deck => deck.deck === ramp.from)?.casings ?? []) assert.ok(!overlap(ramp, casing), `${ramp.id} sur ${casing.id}`);
  }
  garageRamps.forEach((ramp, i) => garageRamps.slice(i + 1).forEach(other => {
    if (ramp.from === other.from) assert.ok(!overlap(ramp, other), `${ramp.id} et ${other.id} superposées`);
  }));
});

test('identifiants uniques en kebab-case', () => {
  const ids = [...garageDecks.flatMap(deck => [...deck.casings, ...deck.doors].map(item => item.id)), ...garageRamps.map(ramp => ramp.id)];
  assert.equal(new Set(ids).size, ids.length, `doublons : ${ids.filter((id, i) => ids.indexOf(id) !== i).join(', ')}`);
  for (const id of ids) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test('plancher partiel : plateformes dans la coque, files et arrivées de rampes posées dessus', () => {
  for (const deck of garageDecks) {
    if (!deck.floor) continue;
    const within = (r: Rect) => deck.floor!.some(f => r.x0 >= f.x0 - 1e-6 && r.x1 <= f.x1 + 1e-6 && r.z0 >= f.z0 - 1e-6 && r.z1 <= f.z1 + 1e-6);
    for (const f of deck.floor) assert.ok(f.x0 < f.x1 && f.z0 < f.z1 && rectInsideHull(f), `${deck.deck} : plateforme hors coque`);
    for (const lane of deck.lanes) assert.ok(within(lane), `${deck.deck} : file hors des plateformes`);
    for (const ramp of garageRamps.filter(r => r.to === deck.deck)) {
      const top = ramp.rise === 'fore' ? ramp.x1 : ramp.x0;
      assert.ok(deck.floor.some(f => Math.abs((ramp.rise === 'fore' ? f.x0 : f.x1) - top) < .06 && ramp.z0 >= f.z0 - 1e-6 && ramp.z1 <= f.z1 + 1e-6), `${ramp.id} n'arrive pas sur une plateforme`);
    }
  }
});
