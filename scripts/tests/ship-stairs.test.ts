import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deckExits, stairCages } from '../../apps/mobile/src/features/reservation/boat/ship-stairs';
import { shipPois } from '../../apps/mobile/src/features/reservation/boat/ship-pois';
import { svgDecks, svgHull } from '../../apps/mobile/src/features/reservation/boat/svg-decks.generated';
import { toX, toZ } from '../../apps/mobile/src/features/reservation/boat/boat-view';
import { cabinLayout } from '../../packages/shared/src/ship-layout';

type Rect = { x0: number; x1: number; z0: number; z1: number };
const order = ['2', '3', '3C', '4', '5', '6', '7', '8', '9', '10'];
const overlaps = (a: Rect, b: Rect) => a.x0 < b.x1 - 1e-6 && b.x0 < a.x1 - 1e-6 && a.z0 < b.z1 - 1e-6 && b.z0 < a.z1 - 1e-6;
const inside = (poly: [number, number][], x: number, z: number) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
};
// Contour du pont : relevé SVG pour 7 et 8, pont 11 (le plus étroit) pour les autres ponts à
// passagers, coque pour les garages.
const outline = (deck: string) => deck === '7' || deck === '8' ? svgDecks[deck].outline : ['2', '3', '3C'].includes(deck) ? svgHull : svgDecks['11'].outline;
// Cabines SVG : w est la largeur en travers (z), h la longueur (x).
const svgCabins = (deck: string): Rect[] => (svgDecks[deck]?.cabins ?? []).map(c => ({ x0: c.x - c.h / 2, x1: c.x + c.h / 2, z0: c.z - c.w / 2, z1: c.z + c.w / 2 }));
const demoCabins = (deck: string): Rect[] => cabinLayout.filter(c => String(c.deck) === deck)
  .map(c => ({ x0: toX(c.x), x1: toX(c.x + c.width), z0: toZ(c.y), z1: toZ(c.y + c.height) }));

test('identifiants uniques et ponts connus', () => {
  assert.equal(new Set(stairCages.map(c => c.id)).size, stairCages.length);
  assert.equal(new Set(deckExits.map(e => e.id)).size, deckExits.length);
  for (const item of [...stairCages, ...deckExits]) assert.ok(order.includes(item.deck), item.id);
  for (const c of stairCages) assert.ok(c.x0 < c.x1 && c.z0 < c.z1, c.id);
});

test('une gaine garde la même emprise et dessert des ponts contigus', () => {
  const byShaft = new Map<string, typeof stairCages>();
  for (const c of stairCages) byShaft.set(c.shaft, [...(byShaft.get(c.shaft) ?? []), c]);
  for (const [shaft, cages] of byShaft) {
    const [first] = cages;
    for (const c of cages) {
      assert.deepEqual([c.x0, c.x1, c.z0, c.z1, c.kind], [first.x0, first.x1, first.z0, first.z1, first.kind], `${c.id} ≠ ${first.id}`);
    }
    const levels = cages.map(c => order.indexOf(c.deck)).sort((a, b) => a - b);
    assert.equal(new Set(levels).size, levels.length, `${shaft} : pont en double`);
    assert.equal(levels.at(-1)! - levels[0], levels.length - 1, `${shaft} : ponts non contigus`);
  }
});

test('les cages restent sur leur pont', () => {
  for (const c of stairCages) {
    assert.ok(Math.abs(c.z0) <= 3.05 && Math.abs(c.z1) <= 3.05, c.id);
    for (const [x, z] of [[c.x0, c.z0], [c.x1, c.z0], [c.x0, c.z1], [c.x1, c.z1]]) assert.ok(inside(outline(c.deck), x, z), `${c.id} hors du pont`);
    for (const door of c.doors) {
      const [a, b] = door.side === 'port' || door.side === 'starboard' ? [c.x0, c.x1] : [c.z0, c.z1];
      assert.ok(door.at - door.width / 2 >= a - 1e-6 && door.at + door.width / 2 <= b + 1e-6, `${c.id} : porte hors de la cloison`);
    }
  }
  for (const e of deckExits) assert.ok(inside(svgHull, e.x, e.z) && Math.abs(e.z) <= 3.05, e.id);
});

test('aucune cage ne chevauche une cabine (SVG aux ponts 7-8, démonstration aux ponts 4-6) ni une autre cage', () => {
  for (const c of stairCages) {
    const cabins = c.deck === '7' || c.deck === '8' ? svgCabins(c.deck) : ['4', '5', '6'].includes(c.deck) ? demoCabins(c.deck) : [];
    assert.ok(cabins.length > 0 || !['4', '5', '6', '7', '8'].includes(c.deck), `${c.deck} : cabines introuvables`);
    for (const cabin of cabins) assert.ok(!overlaps(c, cabin), `${c.id} chevauche une cabine (${JSON.stringify(cabin)})`);
    for (const other of stairCages) if (other !== c && other.deck === c.deck) assert.ok(!overlaps(c, other), `${c.id} / ${other.id}`);
  }
});

test('les repères Accès et Sorties correspondent aux cages et sorties de leur pont', () => {
  const pois = shipPois.filter(p => p.category === 'access' || p.category === 'exit');
  assert.ok(pois.length > 0);
  for (const poi of pois) {
    const x = toX(poi.x), z = toZ(poi.y);
    assert.ok(inside(outline(poi.deck), x, z), `${poi.id} hors du pont ${poi.deck}`);
    const distance = (r: Rect) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));
    if (poi.category === 'access') {
      const kind = poi.id.startsWith('lift') ? 'lift' : 'stairs';
      const near = stairCages.filter(c => c.deck === poi.deck && c.kind === kind).map(distance);
      assert.ok(near.length && Math.min(...near) <= .5, `${poi.id} loin de toute cage (${kind})`);
    } else {
      const near = deckExits.filter(e => e.deck === poi.deck).map(e => Math.hypot(e.x - x, e.z - z));
      assert.ok(near.length && Math.min(...near) <= .75, `${poi.id} loin de toute sortie`);
    }
  }
});
