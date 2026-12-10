import type { Deck } from './models';
import { svgDecks } from './svg-decks.generated';

// Relevé manuel des numéros du plan public Mega Regina (22/04/2022) : relevé de
// démonstration issu de ce plan, affiché sur le Mega Serena (ponts 4 à 6 non relevés
// sur les plans Mega Serena).
// Coordonnées normalisées et volumes schématiques ; équipements/prix de démo.
export interface PlanCabin { id: string; deck: Deck; x: number; y: number; width: number; height: number; }
const layout: PlanCabin[] = [];
const range = (from: number, to: number, step = 2) => Array.from({ length: Math.floor(Math.abs(to - from) / step) + 1 }, (_, i) => from + Math.sign(to - from) * i * step);
function row(deck: Deck, x: number, y: number, width: number, height: number, ids: number[]) {
  ids.forEach((id, i) => layout.push({ id: String(id), deck, x: x + i * width, y, width: width - 0.9, height }));
}
function block(deck: Deck, x: number, y: number, cells: (number | null)[][]) {
  cells.forEach((ids, r) => ids.forEach((id, col) => {
    if (id) layout.push({ id: String(id), deck, x: x + col * 23, y: y + r * 12, width: 21.8, height: 11 });
  }));
}
// Pont 4 : cabines arrière, centrales et avant.
row(4, 70, 8, 15, 23, [...range(4928, 4900), ...range(4740, 4700)]);
row(4, 650, 8, 15, 23, [...range(4400, 4408), ...range(4300, 4328)]);
row(4, 115, 148, 15, 23, [...range(4822, 4800), ...range(4536, 4500)]);
row(4, 650, 148, 15, 23, [...range(4000, 4008), ...range(4100, 4130)]);
block(4, 76, 43, [[4935,4930],[4936,4932],[4937,4933],[4938,4934],[4840,4836],[4839,4834]]);
block(4, 130, 43, [[4927,4923],[4929,4925],[4931,null],[null,null],[4835,null],[4833,null]]);
block(4, 185, 43, [[4919,4913],[4921,4915],[null,4917]]);
block(4, 238, 43, [[4907,4901],[4909,4903],[4911,4905]]);
block(4, 185, 104, [[4823,4817],[4821,4815],[4819,4813]]);
block(4, 238, 104, [[4811,4805],[4809,4803],[4807,4801]]);
row(4, 335, 43, 15, 23, range(4739,4701));
row(4, 380, 67, 15, 23, range(4623,4601));
row(4, 380, 103, 15, 22, range(4622,4602));
row(4, 350, 125, 15, 21, range(4535,4501));
row(4, 650, 43, 15, 23, [4440,4403,4405,4407]);
row(4, 740, 43, 15, 23, [4330,...range(4303,4325)]);
row(4, 755, 67, 15, 23, range(4201,4221));
row(4, 740, 103, 15, 22, range(4200,4224));
row(4, 740, 125, 15, 21, range(4101,4125));
block(4, 942, 43, [[4327],[4329],[4331],[4131],[4129],[4127]]);
// Pont 5.
row(5, 70, 8, 15, 23, [...range(5928,5900),5742,5741,...range(5740,5700)]);
row(5, 650, 8, 15, 23, [...range(5400,5408),...range(5300,5328)]);
row(5, 115, 148, 15, 23, [...range(5822,5800),5542,5541,...range(5540,5500)]);
row(5, 650, 148, 15, 23, [...range(5000,5008),...range(5100,5128)]);
block(5, 24, 43, [[5945,5938],[5946,5940],[5947,5942],[5948,5944],[5850,5846],[5849,5844],[5848,5842],[5847,5840]]);
block(5, 76, 43, [[5937,5930],[5939,5932],[5941,5934],[5943,5936],[5845,5838],[5843,5836],[5841,5834],[5839,5832]]);
block(5, 130, 43, [[5931,5923],[5933,5925],[5935,5927],[null,5929],[5837,5830],[5835,5829],[5833,5827],[5831,5825]]);
block(5, 185, 43, [[5919,5913],[5921,5915],[null,5917]]);
block(5, 238, 43, [[5907,5901],[5909,5903],[5911,5905]]);
block(5, 185, 104, [[5823,5817],[5821,5815],[5819,5813]]);
block(5, 238, 104, [[5811,5805],[5809,5803],[5807,5801]]);
row(5, 335, 43, 15, 23, range(5739,5701));
row(5, 365, 67, 15, 23, range(5631,5601));
row(5, 335, 103, 15, 22, [5635,5634,5633,...range(5632,5600)]);
row(5, 335, 125, 15, 21, range(5539,5501));
row(5, 650, 43, 15, 23, [5401,5403,5405,5407]);
row(5, 740, 43, 15, 23, range(5301,5325));
row(5, 755, 67, 15, 23, range(5201,5219));
row(5, 740, 103, 15, 22, range(5200,5222));
row(5, 740, 125, 15, 21, range(5101,5125));
block(5, 942, 43, [[5327],[5329],[5130],[5129],[5127]]);
// Pont 6 : les espaces de restauration occupent la partie centrale.
row(6, 70, 8, 15, 23, range(6928,6900));
row(6, 740, 8, 20, 23, range(6300,6312));
row(6, 880, 8, 60, 23, [6314]);
row(6, 70, 148, 15, 23, range(6828,6800));
row(6, 740, 148, 20, 23, range(6100,6112));
row(6, 880, 148, 60, 23, [6114]);
block(6, 24, 43, [[6934,6930],[6935,6931],[6936,6932],[6937,6933],[6850,6846],[6849,6844],[6848,6842],[6847,6840]]);
block(6, 76, 43, [[6923,6915],[6925,6917],[6927,6919],[6929,6921],[6845,6838],[6843,6836],[6841,6834],[6839,6832]]);
block(6, 130, 43, [[6909,6901],[6911,6903],[6913,6905],[null,6907],[6837,6830],[6835,6829],[6833,6827],[6831,6825]]);
block(6, 185, 104, [[6823,6817],[6821,6815],[6819,6813]]);
block(6, 238, 104, [[6811,6805],[6809,6803],[6807,6801]]);
row(6, 740, 43, 17, 23, [...range(6301,6319),6320]);
row(6, 757, 67, 17, 23, range(6201,6217));
row(6, 740, 103, 17, 22, range(6200,6220));
row(6, 740, 125, 17, 21, range(6101,6121));
block(6, 942, 43, [[6316],[6318],[6118],[6116]]);

// Ponts 7 et 8 : cabines numérotées relevées sur les plans SVG du Mega Serena (repère du modèle 3D),
// converties dans le repère du plan 2D. Le générateur range l'emprise transversale dans w ou h :
// on garde l'orientation qui ne fait pas se chevaucher les cabines.
for (const deck of [7, 8] as const) {
  const plan = svgDecks[String(deck)]; if (!plan) continue;
  type Box = { x0: number; x1: number; z0: number; z1: number };
  const make = (swap: boolean): Box[] => plan.cabins.map(c => { const w = swap ? c.w : c.h; const d = swap ? c.h : c.w; return { x0: c.x - w / 2, x1: c.x + w / 2, z0: c.z - d / 2, z1: c.z + d / 2 }; });
  const overlaps = (a: Box, b: Box) => a.x0 < b.x1 - .03 && b.x0 < a.x1 - .03 && a.z0 < b.z1 - .03 && b.z0 < a.z1 - .03;
  const clashes = (boxes: Box[]) => boxes.reduce((sum, a, i) => sum + boxes.slice(i + 1).filter(b => overlaps(a, b)).length, 0);
  const plain = make(false); const swapped = make(true); const boxes = clashes(swapped) < clashes(plain) ? swapped : plain;
  const planX = (x: number) => (x + 16) / 32 * 1000; const planY = (z: number) => z / 5.8 * 180 + 90;
  plan.cabins.forEach((cabin, i) => {
    const box = boxes[i]!;
    const x = planX(box.x0); const y = planY(box.z0);
    layout.push({ id: cabin.id, deck, x: x + .3, y: y + .3, width: planX(box.x1) - x - .6, height: planY(box.z1) - y - .6 });
  });
}

if (new Set(layout.map(c => c.id)).size !== layout.length) throw new Error('Numéro de cabine dupliqué dans le relevé.');
export const cabinLayout = layout;
export const shipDecks = [
  { id: '2', level: 2, label: 'Garage inférieur', cabins: false },
  { id: '3', level: 3, label: 'Garage', cabins: false },
  { id: '3C', level: 3.5, label: 'Garage supérieur', cabins: false },
  { id: '4', level: 4, label: 'Cabines', cabins: true },
  { id: '5', level: 5, label: 'Cabines', cabins: true },
  { id: '6', level: 6, label: 'Cabines & réception', cabins: true },
  { id: '7', level: 7, label: 'Cabines & information', cabins: true },
  { id: '8', level: 8, label: 'Cabines & boutique', cabins: true },
  { id: '9', level: 9, label: 'Restaurants & salons', cabins: false },
  { id: '10', level: 10, label: 'Pont supérieur', cabins: false },
] as const;
export type ShipDeckId = typeof shipDecks[number]['id'];
