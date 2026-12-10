import type { Cabin, Deck, RouteEdge, RouteNode } from './models';
import { shipPois } from './places';
import { cabinLayout } from './ship-layout';

export const boat = {
  id: 'mega-serena', name: 'Mega Serena', voyage: 'Toulon → Bastia',
  date: 'Traversée de démonstration', viewBox: '0 0 1040 190',
  planSource: 'Plans Mega Serena (coque, ponts 7, 8, 11, cabines des ponts 7 et 8) · cabines des ponts 4 à 6 : relevé de démonstration issu du plan public Mega Regina (22 avril 2022)',
};
export const nodes: RouteNode[] = [];
export const edges: RouteEdge[] = [];
export const decks: Deck[] = [4, 5, 6];
/** Ponts qui portent des cabines réservables. */
export const cabinDecks: Deck[] = [4, 5, 6, 7, 8];
// Le plan de circulation reste une simulation, distincte du relevé des cabines.
for (const deck of decks) {
  [850, 650, 400, 290].forEach((x, row) => {
    nodes.push({ id: `${deck}-corridor-${row}`, deck, x, y: 96, label: row === 0 ? 'Ascenseur avant' : row === 3 ? 'Ascenseur arrière' : 'Couloir central' });
    if (row > 0) edges.push({ id: `${deck}-walk-${row}`, from: `${deck}-corridor-${row - 1}`, to: `${deck}-corridor-${row}`, cost: 8 });
  });
}
export const cabins: Cabin[] = cabinLayout.map((cabin, index) => {
  const nearest = [850, 650, 400, 290].reduce((best, x, i, xs) => Math.abs(x - cabin.x) < Math.abs(xs[best]! - cabin.x) ? i : best, 0);
  const doorNode = `door-${cabin.id}`;
  nodes.push({ id: doorNode, deck: cabin.deck, x: cabin.x + cabin.width / 2, y: cabin.y + cabin.height / 2, label: `Cabine ${cabin.id}` });
  edges.push({ id: `access-${cabin.id}`, from: `${cabin.deck}-corridor-${nearest}`, to: doorNode, cost: 4 });
  // Ces caractéristiques et tarifs sont fictifs, jamais déduits comme des faits du PDF.
  const window = cabin.y < 32 || cabin.y > 145;
  const accessible = ['5101', '5103', '6101', '6103', '4000', '4002'].includes(cabin.id);
  let priceCents = 5900 + (window ? 2400 : 0) + (index % 4) * 500;
  if (cabin.id === '6101') priceCents = 6900;
  if (cabin.id === '6103') priceCents = 8400;
  return { ...cabin, capacity: 4, window, accessible, priceCents, doorNode };
});
for (const [lower, upper] of [[4, 5], [5, 6]] as const) {
  const suffix = lower === 5 ? '' : '-4-5';
  edges.push(
    { id: `lift-forward${suffix}`, from: `${lower}-corridor-0`, to: `${upper}-corridor-0`, cost: 12, label: `Prenez l’ascenseur avant entre les ponts ${lower} et ${upper}.` },
    { id: `lift-aft${suffix}`, from: `${lower}-corridor-3`, to: `${upper}-corridor-3`, cost: 12, label: `Prenez l’ascenseur arrière entre les ponts ${lower} et ${upper}.` },
    { id: `stairs${suffix}`, from: `${lower}-corridor-1`, to: `${upper}-corridor-1`, cost: 5, stairs: true, label: `Prenez les escaliers entre les ponts ${lower} et ${upper}.` },
  );
}
export const originNode = '5-corridor-1';
export const demoIncidents = [
  { edgeId: 'lift-forward', label: 'Ascenseur avant · ponts 5–6', active: false },
  { edgeId: 'lift-aft', label: 'Ascenseur arrière · ponts 5–6', active: false },
  { edgeId: 'lift-forward-4-5', label: 'Ascenseur avant · ponts 4–5', active: false },
  { edgeId: 'lift-aft-4-5', label: 'Ascenseur arrière · ponts 4–5', active: false },
];

// Extensions de circulation fictives pour démontrer les trajets vers les services.
// Aucun de ces liens ne constitue un relevé d'accessibilité du navire réel.
for (const deck of [7, 8, 9, 10]) {
  [850, 650, 400, 290].forEach((x, row) => {
    nodes.push({ id: `${deck}-corridor-${row}`, deck, x, y: 96, label: row === 0 ? 'Repère avant' : row === 3 ? 'Repère arrière' : 'Couloir central' });
    if (row > 0) edges.push({ id: `${deck}-walk-${row}`, from: `${deck}-corridor-${row - 1}`, to: `${deck}-corridor-${row}`, cost: 8 });
  });
  edges.push({ id: `stairs-${deck-1}-${deck}`, from: `${deck-1}-corridor-1`, to: `${deck}-corridor-1`, cost: 5, stairs: true, label: `Prenez les escaliers entre les ponts ${deck-1} et ${deck}.` });
  if (deck <= 8) for (const [side, row] of [['forward', 0], ['aft', 3]] as const) {
    edges.push({ id: `lift-${side}-${deck-1}-${deck}`, from: `${deck-1}-corridor-${row}`, to: `${deck}-corridor-${row}`, cost: 12, label: `Prenez l’ascenseur ${side === 'forward' ? 'avant' : 'arrière'} entre les ponts ${deck-1} et ${deck}.` });
  }
}
for (const poi of shipPois.filter(poi => !['access', 'exit'].includes(poi.category))) {
  const nearest = [850, 650, 400, 290].reduce((best, x, i, xs) => Math.abs(x-poi.x) < Math.abs(xs[best]!-poi.x) ? i : best, 0);
  nodes.push({ id: `poi-${poi.id}`, deck: Number(poi.deck), x: poi.x, y: poi.y, label: poi.label });
  edges.push({ id: `access-poi-${poi.id}`, from: `${poi.deck}-corridor-${nearest}`, to: `poi-${poi.id}`, cost: 4 });
}

// Garages (ponts 2, 3 et 3C de l'app) : circulation piétonne simulée le long du caisson central,
// qui porte les escaliers et ascenseurs des garages (voir ship-stairs). Les repères x sont ceux
// des ponts passagers : ascenseur avant, escalier central, ascenseur arrière.
export const garageDeckLevels = [{ id: '2', level: 2 }, { id: '3', level: 3 }, { id: '3C', level: 3.5 }] as const;
const corridorX = [850, 650, 400, 290];
for (const { id, level } of garageDeckLevels) {
  corridorX.forEach((x, row) => {
    nodes.push({ id: `${id}-corridor-${row}`, deck: level, x, y: 96, label: row === 0 ? 'Ascenseur avant' : row === 1 ? 'Escalier central' : row === 3 ? 'Ascenseur arrière' : 'Caisson central' });
    if (row > 0) edges.push({ id: `${id}-walk-${row}`, from: `${id}-corridor-${row - 1}`, to: `${id}-corridor-${row}`, cost: 8 });
  });
}
const garageChain = ['2', '3', '3C', '4'] as const;
const garageName = (id: string) => id === '4' ? 'le pont 4' : `le garage ${id}`;
for (let index = 1; index < garageChain.length; index++) {
  const lower = garageChain[index - 1]!; const upper = garageChain[index]!;
  const between = `entre ${garageName(lower)} et ${garageName(upper)}`;
  edges.push(
    { id: `lift-forward-${lower}-${upper}`, from: `${lower}-corridor-0`, to: `${upper}-corridor-0`, cost: 12, label: `Prenez l’ascenseur avant ${between}.` },
    { id: `lift-aft-${lower}-${upper}`, from: `${lower}-corridor-3`, to: `${upper}-corridor-3`, cost: 12, label: `Prenez l’ascenseur arrière ${between}.` },
    { id: `stairs-${lower}-${upper}`, from: `${lower}-corridor-1`, to: `${upper}-corridor-1`, cost: 5, stairs: true, label: `Prenez l’escalier central ${between}.` },
  );
}
