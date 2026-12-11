import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cabins } from './boat';
import { shipDecks } from './ship-layout';
import { stairCages } from './ship-stairs';
import { modelFromPlan, walkable, warmWalkGraph } from './ship-walk';
import { anchorEndpoint, anchors, findAnchor, findParkingSpot, formatDuration, nextRouteQr, parkingSpots, parseScan, resolveTarget, routeQrCodes, routeTo, spotEndpoint, type GuideRoute } from './wayfinding';

const deckOfLevel = (level: number) => shipDecks.find(deck => deck.level === level)!.id;
/** Aucun point du tracé (échantillonné tous les 5 cm) dans un mur, une cabine ou une cage. */
function assertWalkable(route: GuideRoute, name: string) {
  for (const step of route.steps) {
    const deck = deckOfLevel(step.level);
    for (let i = 1; i < step.points.length; i++) {
      const a = modelFromPlan(step.points[i - 1]!.x, step.points[i - 1]!.y); const b = modelFromPlan(step.points[i]!.x, step.points[i]!.y);
      const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .05);
      for (let k = 0; k <= n; k++) {
        const p = { x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n };
        assert.ok(walkable(deck, p), `${name} : pont ${deck}, point (${p.x.toFixed(2)}, ${p.z.toFixed(2)}) dans un obstacle`);
      }
    }
  }
}

test('places de parking : identifiants uniques, files lettrées depuis A, dans les trois garages', () => {
  assert.equal(new Set(parkingSpots.map(spot => spot.id)).size, parkingSpots.length);
  for (const deck of ['2', '3', '3C'] as const) {
    const spots = parkingSpots.filter(spot => spot.deck === deck);
    assert.ok(spots.length > 10, `garage ${deck}`);
    assert.ok(spots.some(spot => spot.lane === 'A'));
  }
  assert.equal(findParkingSpot('3 b 12')?.id, '3-B-12');
  assert.equal(findParkingSpot('3c-a-1')?.id, '3C-A-1');
  assert.equal(findParkingSpot('3-Z-999'), null);
});

test('repères : jusqu’à trois par pont, devant la porte d’un vrai escalier ou ascenseur', () => {
  // Garage 3C : plateformes au milieu du navire, desservies seulement par le hall central.
  for (const deck of shipDecks) assert.ok(anchors.filter(anchor => anchor.deck === deck.id).length >= (deck.id === '3C' ? 1 : 3), deck.id);
  for (const anchor of anchors) assert.ok(stairCages.some(cage => cage.shaft === anchor.shaft && cage.deck === anchor.deck), anchor.id);
  assert.equal(findAnchor('r 3c es')?.id, 'R-3C-ES');
  assert.equal(findAnchor('R-11-AV'), null);
  assert.match(findAnchor('R-7-AV')!.label, /Pont 7 · palier de l’ascenseur avant/);
});

test('lecture d’un QR : URL de l’app, code imprimé ou contenu inconnu', () => {
  assert.equal(parseScan('https://exemple.fr/guidance?depart=r-5-av').kind, 'anchor');
  assert.equal(parseScan('http://192.168.1.20:8081/parking?place=3-B-12').kind, 'spot');
  assert.equal(parseScan('  R-6-AR ').kind, 'anchor');
  assert.equal(parseScan('corsicacabines://parking?place=3-B-12').kind, 'spot');
  assert.equal(parseScan('2-A-1').kind, 'spot');
  assert.equal(parseScan('https://www.corsica-ferries.fr').kind, 'unknown');
});

test('trajets : depuis chaque repère vers une cabine et la voiture, sans traverser les murs', () => {
  warmWalkGraph();
  for (const anchor of anchors) for (const stepFree of [false, true]) {
    const toCabin = routeTo(anchorEndpoint(anchor), { kind: 'cabin', id: '5212' }, { stepFree });
    assert.ok(toCabin, `${anchor.id} → 5212${stepFree ? ' sans escalier' : ''}`);
    assertWalkable(toCabin, `${anchor.id} → 5212`);
    if (anchor.id.endsWith('ES')) {
      const toCar = routeTo(anchorEndpoint(anchor), { kind: 'spot', id: '3-B-12' }, { stepFree });
      assert.ok(toCar, `${anchor.id} → 3-B-12`); assertWalkable(toCar, `${anchor.id} → 3-B-12`);
    }
  }
  const spot = findParkingSpot('2-A-3')!;
  for (const cabin of cabins.filter((_, i) => i % 50 === 0)) {
    const route = routeTo(spotEndpoint(spot), { kind: 'cabin', id: cabin.id }, { stepFree: true });
    assert.ok(route, `2-A-3 → ${cabin.id}`); assertWalkable(route, `2-A-3 → ${cabin.id}`);
  }
});

test('changer de pont : uniquement par un escalier ou un ascenseur réel', () => {
  const route = routeTo(anchorEndpoint(findAnchor('R-9-ES')!), { kind: 'spot', id: '2-A-3' }, { stepFree: true })!;
  const transfers = route.steps.filter(step => step.transfer);
  assert.ok(transfers.length >= 1);
  for (const step of transfers) assert.equal(step.transfer!.kind, 'lift');
  // Chaque étape se déroule sur un seul pont ; la suivante commence au pont annoncé.
  route.steps.forEach((step, i) => { if (step.transfer) assert.equal(route.steps[i + 1]!.level, step.transfer.toLevel); });
  assert.equal(route.steps.at(-1)!.level, 2);
  // Avec escaliers : un trajet au moins aussi rapide.
  const stairs = routeTo(anchorEndpoint(findAnchor('R-9-ES')!), { kind: 'spot', id: '2-A-3' })!;
  assert.ok(stairs.seconds <= route.seconds);
});

test('ascenseurs en panne : contournés, ou pas de trajet sans escalier', () => {
  const from = anchorEndpoint(findAnchor('R-5-AR')!);
  const normal = routeTo(from, { kind: 'spot', id: '3-B-12' }, { stepFree: true })!;
  assert.ok(normal.steps.some(step => step.transfer?.label === 'Ascenseur arrière'));
  // Le seul ascenseur des ponts 4 et 5 est l'ascenseur arrière.
  assert.equal(routeTo(from, { kind: 'spot', id: '3-B-12' }, { stepFree: true, blockedEdges: ['lift-aft'] }), null);
  const withStairs = routeTo(from, { kind: 'spot', id: '3-B-12' }, { blockedEdges: ['lift-aft'] })!;
  assert.ok(withStairs.steps.every(step => step.transfer?.kind !== 'lift'));
});

test('distance et temps : cohérents avec la marche, les escaliers et l’attente de l’ascenseur', () => {
  const from = anchorEndpoint(findAnchor('R-3-ES')!);
  const route = routeTo(from, { kind: 'cabin', id: '5212' })!;
  assert.ok(route.metres > 10 && route.metres < 200, `${route.metres} m`);
  // Au moins le temps de marche à 1,1 m/s, plus le changement de pont.
  const transfer = route.steps.reduce((sum, step) => sum + (step.transfer?.seconds ?? 0), 0);
  assert.ok(transfer > 0);
  assert.ok(Math.abs(route.seconds - (route.metres / 1.1 + transfer)) < 3, `${route.seconds} s`);
  assert.equal(formatDuration(40), '40 s');
  assert.equal(formatDuration(130), '2 min');
});

test('QR codes du trajet : repères de palier dans l’ordre de la marche, le prochain avance avec le passager', () => {
  const route = routeTo(resolveTarget({ kind: 'cabin', id: '8249' })!, { kind: 'cabin', id: '5920' })!;
  const qrs = routeQrCodes(route.steps);
  assert.ok(qrs.length >= 2, 'au moins un QR par pont traversé');
  assert.deepEqual(qrs.map(qr => qr.anchor.level), [...qrs.map(qr => qr.anchor.level)].sort((a, b) => b - a), 'ordre de la marche');
  assert.equal(new Set(qrs.map(qr => qr.anchor.id)).size, qrs.length, 'chaque QR une seule fois');
  for (const qr of qrs) assert.equal(qr.anchor.level, route.steps[qr.step]!.level);
  // Devant le premier QR : c'est lui le prochain, puis le suivant une fois scanné.
  assert.equal(nextRouteQr(qrs, qrs[0]!.step, qrs[0]!.metres), qrs[0]);
  assert.equal(nextRouteQr(qrs, qrs[0]!.step, qrs[0]!.metres, new Set([qrs[0]!.anchor.id])), qrs[1]);
  // Arrivé sur le pont suivant (début d'étape) : le QR du palier reste à scanner.
  assert.equal(nextRouteQr(qrs, qrs[1]!.step, 0, new Set([qrs[0]!.anchor.id])), qrs[1]);
  assert.equal(nextRouteQr(qrs, route.steps.length - 1, route.steps.at(-1)!.metres), null);
});
