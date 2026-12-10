import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deckRooms, partitions } from '../../apps/mobile/src/features/reservation/boat/ship-rooms';
import { svgDecks } from '../../apps/mobile/src/features/reservation/boat/svg-decks.generated';
import { shipPois } from '../../apps/mobile/src/features/reservation/boat/ship-pois';
import { deckExits, stairCages } from '../../apps/mobile/src/features/reservation/boat/ship-stairs';

type Box = { x0: number; x1: number; z0: number; z1: number };
const eps = 1e-6;
const overlaps = (a: Box, b: Box) => a.x0 < b.x1 - eps && b.x0 < a.x1 - eps && a.z0 < b.z1 - eps && b.z0 < a.z1 - eps;
// Contour du pont : relevés SVG des ponts 7 et 8, contour du pont 11 pour les ponts 9 et 10.
const outlineOf = (deck: string) => svgDecks[deck === '7' || deck === '8' ? deck : '11']!.outline;
function inside(poly: [number, number][], x: number, z: number) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i]!; const [xj, zj] = poly[j]!;
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
}
// Cabines SVG : w et h sont nommés d'après le SVG (navire vertical), w = travers (z),
// h = longueur (x).
const cabinBoxes = (deck: string): (Box & { id: string })[] => (svgDecks[deck]?.cabins ?? []).map(c =>
  ({ id: c.id, x0: c.x - c.h / 2, x1: c.x + c.h / 2, z0: c.z - c.w / 2, z1: c.z + c.w / 2 }));
const segmentBox = (p: { x0: number; z0: number; x1: number; z1: number }): Box => ({ x0: Math.min(p.x0, p.x1), x1: Math.max(p.x0, p.x1), z0: Math.min(p.z0, p.z1), z1: Math.max(p.z0, p.z1) });
const segmentHits = (s: Box, b: Box) => s.x0 < b.x1 - eps && b.x0 < s.x1 - eps && s.z0 < b.z1 - eps && b.z0 < s.z1 - eps
  || (s.x0 === s.x1 && s.x0 > b.x0 + eps && s.x0 < b.x1 - eps && s.z0 < b.z1 - eps && b.z0 < s.z1 - eps)
  || (s.z0 === s.z1 && s.z0 > b.z0 + eps && s.z0 < b.z1 - eps && s.x0 < b.x1 - eps && b.x0 < s.x1 - eps);
const passenger = ['7', '8', '9', '10'];

test('identifiants uniques et en kebab-case', () => {
  const ids = [...deckRooms.map(room => room.id), ...partitions.map(p => p.id)];
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/, id);
});

test('locaux rectangulaires, sur les ponts 7 à 10, dans le contour du pont', () => {
  for (const room of deckRooms) {
    assert.ok(passenger.includes(room.deck), room.id);
    assert.ok(room.x0 < room.x1 && room.z0 < room.z1, room.id);
    assert.ok(Math.abs(room.z0) <= 3.05 && Math.abs(room.z1) <= 3.05, room.id);
    for (const [x, z] of [[room.x0, room.z0], [room.x0, room.z1], [room.x1, room.z0], [room.x1, room.z1]] as const) {
      assert.ok(inside(outlineOf(room.deck), x, z), `${room.id} sort du contour en (${x}, ${z})`);
    }
  }
});

test('cloisons isolées dans le contour du pont', () => {
  for (const p of partitions) {
    assert.ok(passenger.includes(p.deck), p.id);
    assert.ok(p.x0 === p.x1 || p.z0 === p.z1, `${p.id} doit être parallèle à un axe`);
    assert.ok(p.x0 !== p.x1 || p.z0 !== p.z1, `${p.id} est de longueur nulle`);
    for (const [x, z] of [[p.x0, p.z0], [p.x1, p.z1]] as const) assert.ok(inside(outlineOf(p.deck), x, z) && Math.abs(z) <= 3.05, p.id);
  }
});

test('aucun chevauchement entre locaux d’un même pont', () => {
  for (const [i, a] of deckRooms.entries()) for (const b of deckRooms.slice(i + 1)) {
    if (a.deck === b.deck) assert.ok(!overlaps(a, b), `${a.id} chevauche ${b.id}`);
  }
});

test('ni locaux ni cloisons sur les cabines SVG des ponts 7 et 8', () => {
  for (const deck of ['7', '8']) {
    const cabins = cabinBoxes(deck);
    assert.ok(cabins.length > 0);
    for (const room of deckRooms.filter(item => item.deck === deck)) for (const cabin of cabins) {
      assert.ok(!overlaps(room, cabin), `${room.id} chevauche la cabine ${cabin.id}`);
    }
    for (const p of partitions.filter(item => item.deck === deck)) for (const cabin of cabins) {
      assert.ok(!segmentHits(segmentBox(p), cabin), `${p.id} traverse la cabine ${cabin.id}`);
    }
  }
});

// Les cages sont posées dans les halls (« lobby ») ; tout autre local doit les laisser libres.
test('les cages d’escaliers et d’ascenseurs restent hors des locaux (sauf halls) et des cloisons', () => {
  for (const cage of stairCages.filter(item => passenger.includes(item.deck))) {
    for (const room of deckRooms.filter(item => item.deck === cage.deck && item.kind !== 'lobby')) {
      assert.ok(!overlaps(room, cage), `${room.id} chevauche ${cage.id}`);
    }
    for (const p of partitions.filter(item => item.deck === cage.deck)) assert.ok(!segmentHits(segmentBox(p), cage), `${p.id} traverse ${cage.id}`);
  }
});

test('les sorties restent dégagées (pont découvert ou hall)', () => {
  for (const exit of deckExits) for (const room of deckRooms.filter(item => item.deck === exit.deck && item.kind !== 'lobby' && item.kind !== 'open-deck')) {
    assert.ok(!(exit.x > room.x0 && exit.x < room.x1 && exit.z > room.z0 && exit.z < room.z1), `${exit.id} est dans ${room.id}`);
  }
});

test('les cloisons isolées ne traversent pas les locaux', () => {
  for (const p of partitions) for (const room of deckRooms.filter(item => item.deck === p.deck)) {
    assert.ok(!segmentHits(segmentBox(p), room), `${p.id} traverse ${room.id}`);
  }
});

test('les ouvertures sont sur leur cloison, dans l’emprise du local', () => {
  for (const room of deckRooms) for (const door of room.doors) {
    const [lo, hi] = door.side === 'port' || door.side === 'starboard' ? [room.x0, room.x1] : [room.z0, room.z1];
    assert.ok(door.width > 0, room.id);
    assert.ok(door.at - door.width / 2 >= lo - 1e-3 && door.at + door.width / 2 <= hi + 1e-3, `${room.id} : ouverture ${door.side} à ${door.at} hors de la cloison`);
  }
});

test('les points d’intérêt liés existent sur le même pont', () => {
  for (const room of deckRooms.filter(item => item.poi)) {
    const poi = shipPois.find(item => item.id === room.poi);
    assert.ok(poi, `${room.id} : point d’intérêt ${room.poi} inconnu`);
    assert.equal(poi.deck, room.deck, room.id);
  }
});
