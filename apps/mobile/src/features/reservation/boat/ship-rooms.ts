import type { ShipDeckId } from '@corsica/shared';
import type { DeckRoom, Opening, Partition, Side } from './ship-structure';

// Locaux et cloisons des ponts 7 à 10 du Mega Serena, relevés sur le plan général scanné
// (page 2 : ponts 10, 9, 8, 7 ; proue à droite, bâbord en haut). Même calage que
// ship-stairs.ts (image scannée 1656 x 2339) : le long du navire v = 1441,8 - 43,45·x pour
// tous les ponts (cloison arrière fermée des ponts 7/8 = x -16,53, façade avant = 16,31) ;
// en travers u = c + 43,45·z, c = axe de chaque pont sur la règle des couples.
// Ponts 7 et 8 : les cabines SVG font foi ; elles sont plus longues que sur le plan, les
// locaux voisins sont donc recadrés dans les vides qu'elles laissent (écarts jusqu'à ~1 unité).
// Les cages d'escaliers et d'ascenseurs (ship-stairs.ts) restent dans des « lobby » ; aucun
// autre local ne les recouvre. Les cabines passagers des ponts 7 et 8 viennent des SVG.
const o = (side: Side, at: number, width: number): Opening => ({ side, at, width });
const r = (n: number) => Math.round(n * 1000) / 1000;
// Pont découvert : pas de cloison, ouvertures sur toute la longueur des quatre côtés.
const open = (x0: number, x1: number, z0: number, z1: number): Opening[] => [
  o('aft', r((z0 + z1) / 2), r(z1 - z0)), o('fore', r((z0 + z1) / 2), r(z1 - z0)),
  o('port', r((x0 + x1) / 2), r(x1 - x0)), o('starboard', r((x0 + x1) / 2), r(x1 - x0)),
];
const openDeck = (id: string, deck: ShipDeckId, label: string, x0: number, x1: number, z0: number, z1: number): DeckRoom =>
  ({ id, deck, kind: 'open-deck', label, x0, x1, z0, z1, doors: open(x0, x1, z0, z1) });
// Rangée de cabines d'équipage de même largeur (numéros lus sur le plan, de l'arrière vers
// l'avant), porte côté coursive.
function cabinRow(deck: ShipDeckId, numbers: number[], x0: number, x1: number, z0: number, z1: number, door: 'port' | 'starboard', label: string): DeckRoom[] {
  const step = (x1 - x0) / numbers.length;
  return numbers.map((n, i) => {
    const a = r(x0 + i * step); const b = r(x0 + (i + 1) * step);
    return { id: `d${deck}-cabine-${n}`, deck, kind: 'crew', label: `${label} ${n}`, x0: a, x1: b, z0, z1, doors: [o(door, r((a + b) / 2), .2)] };
  });
}
const range = (from: number, to: number) => Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from + Math.sign(to - from) * i);

const deck10: DeckRoom[] = [
  // Ponts découverts : bout de terrasse arrière et coursives latérales (embarcations de sauvetage).
  openDeck('d10-pont-arriere', '10', 'Pont extérieur arrière', -16.55, -16.32, -3, 3),
  openDeck('d10-coursive-babord-a', '10', 'Coursive extérieure bâbord', -16.32, -7.82, -3, -2.36),
  openDeck('d10-coursive-babord-b', '10', 'Coursive extérieure bâbord', -7.82, -1.36, -3, -1.97),
  openDeck('d10-coursive-babord-c', '10', 'Coursive extérieure bâbord', -1.36, -.5, -3, -2.34),
  openDeck('d10-coursive-babord-d', '10', 'Coursive extérieure bâbord', -.5, 14.44, -3, -1.97),
  openDeck('d10-coursive-tribord-a', '10', 'Coursive extérieure tribord', -16.32, -7.82, 2.3, 3),
  openDeck('d10-coursive-tribord-b', '10', 'Coursive extérieure tribord', -7.82, 14.44, 1.98, 3),
  // Grand salon arrière avec bar en diagonale ; nom du bar illisible sur le scan.
  { id: 'd10-salon-arriere-a', deck: '10', kind: 'lounge', label: 'Salon-bar arrière', x0: -16.32, x1: -11.43, z0: -2.34, z1: 2.29, doors: [o('fore', .675, 3.2), o('port', -15.9, .4), o('starboard', -15.9, .4)], glazed: ['aft', 'port', 'starboard'] },
  { id: 'd10-salon-arriere-b', deck: '10', kind: 'bar', label: 'Salon-bar arrière', x0: -11.43, x1: -10.53, z0: -.94, z1: 2.29, doors: [o('aft', .675, 3.2), o('fore', -.5, .6)], glazed: ['starboard'] },
  { id: 'd10-reserve-bar', deck: '10', kind: 'service', label: 'Réserve du bar', x0: -11.43, x1: -10.53, z0: -2.28, z1: -.99, doors: [o('fore', -1.6, .3)] },
  { id: 'd10-hall-arriere', deck: '10', kind: 'lobby', label: 'Hall arrière', x0: -10.53, x1: -7.82, z0: -2.28, z1: -.02, doors: [o('aft', -.5, .6), o('aft', -1.6, .3), o('port', -8.3, .8), o('starboard', -9.5, 1.2), o('fore', -1, .8)] },
  { id: 'd10-office-bar', deck: '10', kind: 'service', label: 'Office et plonge du bar', x0: -10.53, x1: -8.4, z0: .38, z1: 2.29, doors: [o('port', -9.5, .3)] },
  // Zone équipage entre les halls arrière et central (libellés anglais du plan).
  { id: 'd10-reserve-equipage', deck: '10', kind: 'service', label: 'Réserve', x0: -7.82, x1: -7.05, z0: -1.92, z1: -.45, doors: [o('starboard', -7.4, .25)] }, // libellé illisible
  { id: 'd10-carre-maistrance', deck: '10', kind: 'crew', label: 'Carré et salon des maistrances', x0: -6.83, x1: -5.15, z0: -1.92, z1: -.45, doors: [o('starboard', -6, .3)] },
  { id: 'd10-loisirs-equipage', deck: '10', kind: 'crew', label: 'Salle de loisirs de l’équipage', x0: -5.15, x1: -4.23, z0: -1.92, z1: -.45, doors: [o('starboard', -4.7, .3)] },
  { id: 'd10-salle-sport', deck: '10', kind: 'crew', label: 'Salle de sport de l’équipage', x0: -4.15, x1: -2.1, z0: -1.92, z1: -.45, doors: [o('starboard', -3.1, .3)] },
  { id: 'd10-cheminee', deck: '10', kind: 'casing', label: 'Encaissement de cheminée', x0: -5.53, x1: -2.11, z0: -.31, z1: .4, doors: [] },
  { id: 'd10-refectoire', deck: '10', kind: 'crew', label: 'Réfectoire de l’équipage', x0: -7.82, x1: -5.45, z0: .45, z1: 1.92, doors: [o('port', -6.6, .3)] },
  { id: 'd10-cafeteria', deck: '10', kind: 'crew', label: 'Cafétéria de l’équipage', x0: -4.77, x1: -3.78, z0: .45, z1: 1.92, doors: [o('port', -4.3, .3)] },
  { id: 'd10-office', deck: '10', kind: 'service', label: 'Office', x0: -3.78, x1: -2.85, z0: .45, z1: 1.92, doors: [o('port', -3.3, .3)] },
  { id: 'd10-carre-officiers', deck: '10', kind: 'crew', label: 'Carré des officiers', x0: -2.78, x1: -1.64, z0: .45, z1: 1.92, doors: [o('port', -2.2, .3)] },
  // Rétréci côté tribord : escalier extérieur vers le pont 11 contre la façade (x -0,8).
  { id: 'd10-salon-officiers', deck: '10', kind: 'crew', label: 'Salon des officiers', x0: -1.57, x1: .34, z0: .45, z1: 1.8, doors: [o('port', -.6, .3)] },
  { id: 'd10-hall-central', deck: '10', kind: 'lobby', label: 'Hall central (équipage)', x0: -2.02, x1: .4, z0: -1.92, z1: .4, doors: [o('aft', .05, .6), o('fore', 0, .6), o('port', -.93, .6)] },
  // Cabines d'équipage (1070 à 1058 bâbord, 1052 à 1037 tribord) et d'officiers.
  ...cabinRow('10', range(1070, 1058), .42, 7, -1.92, -.34, 'starboard', 'Cabine équipage'),
  ...cabinRow('10', range(1052, 1037), .42, 8.33, .42, 1.92, 'port', 'Cabine équipage'),
  { id: 'd10-hall-avant', deck: '10', kind: 'lobby', label: 'Hall avant (équipage)', x0: 7.05, x1: 9.04, z0: -1.92, z1: .38, doors: [o('aft', .02, .6), o('fore', 0, .6), o('port', 7.25, .3)] },
  ...cabinRow('10', range(1035, 1029), 9.57, 13.53, -1.92, -.45, 'starboard', 'Cabine officier'),
  ...cabinRow('10', range(1022, 1017), 9.08, 12.54, .5, 1.92, 'port', 'Cabine officier'),
  { id: 'd10-bureau', deck: '10', kind: 'crew', label: 'Bureau', x0: 12.62, x1: 13.46, z0: .5, z1: 1.92, doors: [o('port', 13.04, .3)] },
  { id: 'd10-lingerie', deck: '10', kind: 'service', label: 'Lingerie, laverie et sauna de l’équipage', x0: 9.7, x1: 13.45, z0: -.4, z1: .3, doors: [o('port', 11.5, .3), o('starboard', 10.5, .3)] },
  // Appartements à l'avant : chef mécanicien et officiers à bâbord, commandant à tribord.
  { id: 'd10-appartements-babord', deck: '10', kind: 'crew', label: 'Appartements des officiers', x0: 14.46, x1: 15.95, z0: -3, z1: -.62, doors: [o('aft', -.8, .3)], glazed: ['port', 'fore'] },
  { id: 'd10-salle-reunion', deck: '10', kind: 'crew', label: 'Salle de réunion et vestibule', x0: 14.14, x1: 16, z0: -.62, z1: .46, doors: [o('aft', -.08, .6)], glazed: ['fore'] },
  { id: 'd10-appartements-tribord', deck: '10', kind: 'crew', label: 'Appartements du commandant', x0: 14.46, x1: 15.95, z0: .46, z1: 3, doors: [o('aft', .8, .3)], glazed: ['starboard', 'fore'] },
];

const deck9: DeckRoom[] = [
  openDeck('d9-pont-arriere', '9', 'Pont extérieur arrière', -16.55, -15.99, -3, 3),
  { id: 'd9-yellows', deck: '9', kind: 'self-service', label: 'Yellow’s', x0: -15.99, x1: -10.69, z0: -3, z1: 3, doors: [o('aft', 0, 1.6), o('fore', -2, .8), o('fore', 0, .6)], glazed: ['aft', 'port', 'starboard'], poi: 'yellows' },
  { id: 'd9-hall-arriere', deck: '9', kind: 'lobby', label: 'Hall arrière', x0: -10.69, x1: -7.84, z0: -3, z1: -.95, doors: [o('aft', -2, .8), o('starboard', -9.3, 1.6), o('fore', -2.4, .8)] },
  { id: 'd9-reserves-arriere', deck: '9', kind: 'service', label: 'Réserves (épicerie, boissons) et plonge', x0: -10.69, x1: -7.84, z0: 1.2, z1: 3, doors: [o('port', -9.3, .3)] },
  { id: 'd9-riviera-a', deck: '9', kind: 'bar', label: 'Riviera Lounge Bar', x0: -7.84, x1: -2.35, z0: -3, z1: -1.78, doors: [o('aft', -2.4, .8), o('fore', -2.4, .6), o('starboard', -4.4, 1.6)], glazed: ['port'], poi: 'riviera-lounge-bar' },
  // Partie du bar avancée vers le centre (banquettes en arc de cercle).
  { id: 'd9-riviera-b', deck: '9', kind: 'bar', label: 'Riviera Lounge Bar', x0: -5.24, x1: -3.56, z0: -1.78, z1: -1.15, doors: [o('port', -4.4, 1.6)] },
  // Cuisine centrale et ses annexes, entre le Riviera et les restaurants.
  { id: 'd9-chambres-froides', deck: '9', kind: 'service', label: 'Chambres froides (viande, légumes, poisson)', x0: -7.84, x1: -5.51, z0: -1.78, z1: -.44, doors: [o('starboard', -6.7, .3)] },
  { id: 'd9-reserve-cuisine', deck: '9', kind: 'service', label: 'Réserve de la cuisine', x0: -5.24, x1: -3.56, z0: -1.1, z1: -.5, doors: [o('starboard', -4.4, .3)] },
  { id: 'd9-cheminee', deck: '9', kind: 'casing', label: 'Encaissement de cheminée', x0: -4.51, x1: -2.28, z0: -.44, z1: .45, doors: [] },
  { id: 'd9-patisserie', deck: '9', kind: 'service', label: 'Pâtisserie et bureau F&B', x0: -7.84, x1: -5.31, z0: 1.1, z1: 3, doors: [o('port', -6.6, .3)] },
  // Cuisine principale, découpée autour du petit escalier tribord (ship-stairs.ts).
  { id: 'd9-cuisine-a', deck: '9', kind: 'service', label: 'Cuisine principale', x0: -5.31, x1: -1.34, z0: .66, z1: 3, doors: [o('port', -3.3, .4), o('fore', 1.55, .5)] },
  { id: 'd9-cuisine-b', deck: '9', kind: 'service', label: 'Cuisine principale', x0: -1.34, x1: -.56, z0: .66, z1: 2.43, doors: [o('aft', 1.55, .5), o('fore', 1.55, .5)] },
  { id: 'd9-cuisine-c', deck: '9', kind: 'service', label: 'Cuisine principale', x0: -.56, x1: 1.4, z0: .66, z1: 3, doors: [o('aft', 1.55, .5), o('port', 1, .4)] },
  { id: 'd9-hall-central', deck: '9', kind: 'lobby', label: 'Hall central', x0: -2.26, x1: .45, z0: -3, z1: 0, doors: [o('aft', -2.4, .8), o('fore', -1.5, 1.2), o('starboard', -.9, 1)] },
  // Gusto (bâbord) et Dolce Vita (tribord) forment une salle ouverte, séparée par
  // l'hémicycle du Dolce Vita.
  { id: 'd9-gusto', deck: '9', kind: 'restaurant', label: 'Gusto · Main Street', x0: .51, x1: 6.79, z0: -3, z1: -.34, doors: [o('aft', -1.5, 1.2), o('starboard', .95, .6), o('starboard', 4, 2), o('fore', -2.4, .6), o('fore', -1, .8)], glazed: ['port'], poi: 'gusto' },
  { id: 'd9-dolce-vita', deck: '9', kind: 'restaurant', label: 'Dolce Vita · à la carte', x0: 1.4, x1: 6.66, z0: -.34, z1: 3, doors: [o('port', 4, 2), o('fore', 2.2, 1.2)], glazed: ['starboard'], poi: 'dolce-vita' },
  { id: 'd9-jeux-video', deck: '9', kind: 'lounge', label: 'Salle de jeux vidéo', x0: 6.85, x1: 9.51, z0: -3, z1: -1.8, doors: [o('aft', -2.4, .6), o('fore', -2.4, .4)], glazed: ['port'] }, // libellé rose peu lisible : « VIDEO GAMES » probable
  { id: 'd9-hall-avant', deck: '9', kind: 'lobby', label: 'Hall avant', x0: 6.85, x1: 9.56, z0: -1.8, z1: .64, doors: [o('aft', -1, .8), o('fore', -.5, 1.2)] },
  { id: 'd9-office-dolce-vita', deck: '9', kind: 'service', label: 'Office et réserve du Dolce Vita', x0: 6.79, x1: 8.12, z0: .66, z1: 1.4, doors: [o('starboard', 7.45, .3)] },
  { id: 'd9-dolce-vita-lounge', deck: '9', kind: 'lounge', label: 'Dolce Vita Lounge', x0: 6.66, x1: 11.33, z0: 1.43, z1: 3, doors: [o('aft', 2.2, 1.2), o('port', 9.5, .8)], glazed: ['starboard'], poi: 'dolce-vita-lounge' },
  { id: 'd9-kids-room', deck: '9', kind: 'kids', label: 'Kids Room', x0: 9.57, x1: 11.38, z0: -3, z1: -1.58, doors: [o('aft', -2.4, .4), o('starboard', 10.5, .4)], glazed: ['port'], poi: 'kids-room' },
  { id: 'd9-family-room', deck: '9', kind: 'lounge', label: 'Family Room', x0: 11.38, x1: 13.28, z0: -3, z1: -1.37, doors: [o('starboard', 12.3, .5)], glazed: ['port'], poi: 'family-room' },
  { id: 'd9-conference', deck: '9', kind: 'conference', label: 'Salle de conférence', x0: 13.28, x1: 14.91, z0: -3, z1: -1.87, doors: [o('starboard', 13.6, .3)], glazed: ['port'], poi: 'conference' },
  { id: 'd9-toilettes', deck: '9', kind: 'toilets', label: 'Toilettes', x0: 14.46, x1: 14.91, z0: -1.85, z1: -.96, doors: [o('starboard', 14.68, .25)] },
  { id: 'd9-pullman', deck: '9', kind: 'seats', label: 'Fauteuils Pullman', x0: 15.04, x1: 15.95, z0: -3, z1: -.29, doors: [o('aft', -.6, .4), o('starboard', 15.5, .4)], glazed: ['port', 'fore'], poi: 'pullman-seats' },
  { id: 'd9-sweet-cafe', deck: '9', kind: 'bar', label: 'Sweet Café & Lounge', x0: 10.25, x1: 13.84, z0: -1.31, z1: .78, doors: [o('aft', -.3, 1), o('fore', .2, .6)], poi: 'sweet-cafe' },
  { id: 'd9-reserves-avant', deck: '9', kind: 'service', label: 'Réserves', x0: 11.38, x1: 12.52, z0: .84, z1: 3, doors: [o('port', 11.9, .3)] },
  // Avant tribord : locaux d'équipage (salon, sanitaires), libellés à peine lisibles.
  { id: 'd9-equipage-a', deck: '9', kind: 'crew', label: 'Locaux de l’équipage', x0: 12.52, x1: 13.45, z0: 1.1, z1: 3, doors: [o('port', 12.98, .3)] },
  { id: 'd9-equipage-b', deck: '9', kind: 'crew', label: 'Locaux de l’équipage', x0: 14.46, x1: 15.95, z0: .84, z1: 3, doors: [o('port', 15, .3)] },
];

const deck8: DeckRoom[] = [
  // Hall arrière : bande des escaliers (entre les cabines SVG 8447 et 8436) et partie bâbord.
  { id: 'd8-hall-arriere-a', deck: '8', kind: 'lobby', label: 'Hall arrière', x0: -10.32, x1: -7.86, z0: -1.76, z1: -.94, doors: [o('port', -8.75, 1.5), o('aft', -1.35, .6)] },
  { id: 'd8-hall-arriere-b', deck: '8', kind: 'lobby', label: 'Hall arrière', x0: -9.64, x1: -7.86, z0: -3, z1: -1.76, doors: [o('starboard', -8.75, 1.5), o('fore', -2.6, .6)] },
  { id: 'd8-lingerie', deck: '8', kind: 'service', label: 'Lingerie', x0: -7.86, x1: -6.93, z0: -.95, z1: -.44, doors: [o('starboard', -7.4, .3)] },
  { id: 'd8-boutique', deck: '8', kind: 'shop', label: 'Boutique', x0: -7.84, x1: -2.35, z0: -2.22, z1: -.97, doors: [o('starboard', -5, 1.2), o('fore', -1.6, .5)], glazed: ['starboard'], poi: 'shop' },
  { id: 'd8-cheminee', deck: '8', kind: 'casing', label: 'Encaissement de cheminée', x0: -5.14, x1: -2.35, z0: -.31, z1: .45, doors: [] },
  // Grand espace tribord sans légende (arcs en tirets et épontilles sur le plan).
  { id: 'd8-espace-tribord', deck: '8', kind: 'lobby', label: 'Espace tribord', x0: -6.75, x1: -2.32, z0: .57, z1: 3, doors: [o('port', -4.6, 1.6), o('fore', 1, .8)], glazed: ['starboard'] },
  { id: 'd8-hall-central-a', deck: '8', kind: 'lobby', label: 'Hall central', x0: -2.32, x1: -.69, z0: -3, z1: 1.43, doors: [o('aft', -2.6, .6), o('aft', -.64, .5), o('aft', 1, .8), o('fore', .245, 2), o('fore', -2.38, 1)] },
  // Le hall central contourne la cabine SVG 8244.
  { id: 'd8-hall-central-b', deck: '8', kind: 'lobby', label: 'Hall central', x0: -.69, x1: .4, z0: -.94, z1: 1.43, doors: [o('aft', .245, 2), o('fore', .6, .6)] },
  { id: 'd8-hall-central-c', deck: '8', kind: 'lobby', label: 'Hall central', x0: -.69, x1: .4, z0: -3, z1: -1.76, doors: [o('aft', -2.38, 1)] },
  { id: 'd8-hall-avant-a', deck: '8', kind: 'lobby', label: 'Hall avant', x0: 8.4, x1: 9.6, z0: -3, z1: -.9, doors: [o('starboard', 9, 1)] },
  { id: 'd8-hall-avant-b', deck: '8', kind: 'lobby', label: 'Hall avant', x0: 8.05, x1: 10.2, z0: -.9, z1: 1.08, doors: [o('port', 9, 1), o('starboard', 8.225, .3), o('aft', -.5, .5), o('fore', .1, .3)] },
  { id: 'd8-hall-avant-c', deck: '8', kind: 'lobby', label: 'Hall avant', x0: 8.05, x1: 8.4, z0: 1.08, z1: 3, doors: [o('port', 8.225, .3)] },
];

const deck7: DeckRoom[] = [
  // Hall arrière en trois parties autour des cabines SVG 7435 et 7340.
  { id: 'd7-hall-arriere-a', deck: '7', kind: 'lobby', label: 'Hall arrière', x0: -10.32, x1: -9.13, z0: -2.01, z1: -.94, doors: [o('fore', -1.475, 1)] },
  { id: 'd7-hall-arriere-b', deck: '7', kind: 'lobby', label: 'Hall arrière', x0: -9.13, x1: -8.52, z0: -2.01, z1: .4, doors: [o('aft', -1.475, 1), o('fore', -.23, 1.2)] },
  { id: 'd7-hall-arriere-c', deck: '7', kind: 'lobby', label: 'Hall arrière', x0: -8.52, x1: -6.9, z0: -.86, z1: .4, doors: [o('aft', -.23, 1.2), o('fore', -.23, .6)] },
  { id: 'd7-reserves', deck: '7', kind: 'service', label: 'Réserves (plomberie, lingerie)', x0: -7.28, x1: -5, z0: .42, z1: 1.05, doors: [o('port', -6.2, .3)] },
  { id: 'd7-cheminee', deck: '7', kind: 'casing', label: 'Encaissement de cheminée', x0: -5.14, x1: -1.54, z0: -.44, z1: .25, doors: [] },
  { id: 'd7-bureaux-babord', deck: '7', kind: 'service', label: 'Réserve et bureaux', x0: -4.51, x1: -2.99, z0: -3, z1: -2.09, doors: [o('starboard', -3.75, .3)] },
  { id: 'd7-reserves-tribord', deck: '7', kind: 'service', label: 'Réserves et bureau', x0: -4.52, x1: -2.34, z0: 2.15, z1: 3, doors: [o('port', -3.4, .3)] },
  // Bureaux du commissariat (informatique, hôtel) derrière le comptoir d'information.
  { id: 'd7-bureaux', deck: '7', kind: 'service', label: 'Bureaux du commissariat', x0: -1.72, x1: -1, z0: .4, z1: 1.85, doors: [o('port', -1.36, .3)] },
  { id: 'd7-information', deck: '7', kind: 'reception', label: 'Bureau d’information', x0: -1, x1: -.3, z0: .4, z1: 1.45, doors: [o('fore', .9, .8), o('port', -.65, .5)], glazed: ['fore', 'port'], poi: 'information' },
  // Hall central sur toute la largeur, découpé autour des cabines SVG 7327 et 7233.
  { id: 'd7-hall-central-a', deck: '7', kind: 'lobby', label: 'Hall central', x0: -1.72, x1: 1.15, z0: -3, z1: -1.68, doors: [o('starboard', .55, 1)] },
  { id: 'd7-hall-central-b', deck: '7', kind: 'lobby', label: 'Hall central', x0: -.05, x1: 1.15, z0: -1.68, z1: -.86, doors: [o('port', .55, 1), o('starboard', .55, 1)] },
  { id: 'd7-hall-central-c', deck: '7', kind: 'lobby', label: 'Hall central', x0: -.3, x1: 2.74, z0: -.86, z1: 2.1, doors: [o('port', .55, 1), o('aft', .9, .8), o('aft', -.24, 1.2), o('starboard', .425, 1.4), o('fore', -.5, .5)] },
  { id: 'd7-hall-central-d', deck: '7', kind: 'lobby', label: 'Hall central', x0: -1.52, x1: -.3, z0: -.86, z1: .38, doors: [o('fore', -.24, 1.2)] },
  { id: 'd7-hall-central-e', deck: '7', kind: 'lobby', label: 'Hall central', x0: -1.34, x1: 1.15, z0: 2.1, z1: 3, doors: [o('port', .425, 1.4)] },
  { id: 'd7-hall-avant-a', deck: '7', kind: 'lobby', label: 'Hall avant', x0: 7.81, x1: 9.01, z0: -3, z1: 1.08, doors: [o('starboard', 8.105, .5), o('fore', .09, 1.9)] },
  { id: 'd7-hall-avant-b', deck: '7', kind: 'lobby', label: 'Hall avant', x0: 7.81, x1: 8.4, z0: 1.08, z1: 3, doors: [o('port', 8.105, .5)] },
  { id: 'd7-hall-avant-c', deck: '7', kind: 'lobby', label: 'Hall avant', x0: 9.01, x1: 10.21, z0: -.9, z1: 1.08, doors: [o('aft', .09, 1.9), o('fore', .1, .3)] },
];

export const deckRooms: DeckRoom[] = [...deck7, ...deck8, ...deck9, ...deck10];

// Cloisons de coursive des ponts 7 et 8 : façade des rangées de cabines extérieures
// (absentes des plans SVG) et, au pont 8, coursive tribord du bloc arrière.
export const partitions: Partition[] = [
  { id: 'd7-coursive-babord-arriere', deck: '7', x0: -16.36, z0: -2.08, x1: -9.13, z1: -2.08 },
  { id: 'd7-coursive-tribord-arriere', deck: '7', x0: -16.36, z0: 2.14, x1: -9.13, z1: 2.14 },
  { id: 'd7-coursive-babord-milieu-a', deck: '7', x0: -8.5, z0: -2.08, x1: -4.53, z1: -2.08 },
  { id: 'd7-coursive-babord-milieu-b', deck: '7', x0: -2.97, z0: -2.08, x1: -1.74, z1: -2.08 },
  { id: 'd7-coursive-babord-milieu-c', deck: '7', x0: 1.17, z0: -2.08, x1: 7.79, z1: -2.08 },
  { id: 'd7-coursive-tribord-milieu-a', deck: '7', x0: -8.5, z0: 2.14, x1: -4.54, z1: 2.14 },
  { id: 'd7-coursive-tribord-milieu-b', deck: '7', x0: 1.17, z0: 2.14, x1: 7.79, z1: 2.14 },
  { id: 'd7-coursive-babord-avant', deck: '7', x0: 9.03, z0: -2.08, x1: 15.05, z1: -2.08 },
  { id: 'd7-coursive-tribord-avant', deck: '7', x0: 8.42, z0: 2.14, x1: 15.05, z1: 2.14 },
  { id: 'd8-coursive-babord-arriere', deck: '8', x0: -16.52, z0: -2.08, x1: -9.66, z1: -2.08 },
  { id: 'd8-coursive-tribord-arriere-a', deck: '8', x0: -16.52, z0: 1.88, x1: -9.29, z1: 1.88 },
  { id: 'd8-coursive-tribord-arriere-b', deck: '8', x0: -16.52, z0: 2.14, x1: -9.29, z1: 2.14 },
  { id: 'd8-coursive-babord-milieu', deck: '8', x0: .42, z0: -2.08, x1: 8.38, z1: -2.08 },
  { id: 'd8-coursive-tribord-milieu', deck: '8', x0: .42, z0: 2.14, x1: 8.03, z1: 2.14 },
  { id: 'd8-coursive-babord-avant', deck: '8', x0: 9.63, z0: -2.08, x1: 15.05, z1: -2.08 },
  { id: 'd8-coursive-tribord-avant', deck: '8', x0: 8.42, z0: 2.14, x1: 15.05, z1: 2.14 },
];
