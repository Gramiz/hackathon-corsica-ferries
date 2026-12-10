import type { ShipDeckId } from '@corsica/shared';
import type { DeckExit, Opening, Side, StairCage } from './ship-structure';

// Cages d'escaliers, ascenseurs et sorties relevés sur le plan général scanné du Mega Serena
// (Tekno Consulting, 26-000-001, page 2 : ponts 10, 9, 8, 7 et 6 ; proue à droite, bâbord en haut).
// Calage plan -> modèle (pixels de l'image scannée 1656 x 2339, page tournée) :
//  - le long du navire, même échelle pour tous les ponts de la page 2 : cloison arrière fermée
//    des ponts 7/8 = x -16,53 et façade avant = x 16,31 (contours SVG), soit 43,45 px par unité ;
//  - en travers, même échelle, axe de chaque pont pris sur la règle des couples du plan.
// Les cabines SVG des ponts 7 et 8 sont plus longues que sur le plan (≈ 0,60 contre 0,50 unité) :
// une cage qui les chevauchait a été décalée au plus près, de façon identique sur tous ses ponts.
// Ponts de l'appli 4 à 6 = cabines de démonstration (Mega Regina) : une gaine qui les chevauche y
// est interrompue (identifiant `-garage` pour la partie basse) ; ponts 2, 3 et 3C = garages,
// desservis par le caisson central (descente sous le pont 6 supposée, non dessinée au plan).

const appDecks: ShipDeckId[] = ['2', '3', '3C', '4', '5', '6', '7', '8', '9', '10'];
const span = (from: ShipDeckId, to: ShipDeckId) => appDecks.slice(appDecks.indexOf(from), appDecks.indexOf(to) + 1);

interface Shaft {
  shaft: string; kind: StairCage['kind']; decks: ShipDeckId[];
  x0: number; x1: number; z0: number; z1: number; climb: Side; doors: Opening[]; label: string;
}
const shafts: Shaft[] = [
  // Hall arrière (couples ≈ 30–50).
  // Escalier bâbord, ponts 7 à 10 ; plan x -10,45..-9,63, rogné à l'arrière (cabine SVG 7447).
  { shaft: 'stairs-aft', kind: 'stairs', decks: span('7', '10'), x0: -10.32, x1: -9.6, z0: -1.76, z1: -.98, climb: 'aft',
    doors: [{ side: 'fore', at: -1.37, width: .62 }], label: 'Escalier arrière' },
  // Seconde cage du hall, ponts 8 à 10 seulement (cabines et locaux au même endroit au pont 7).
  { shaft: 'stairs-aft-2', kind: 'stairs', decks: span('8', '10'), x0: -8.66, x1: -7.88, z0: -1.76, z1: -.98, climb: 'fore',
    doors: [{ side: 'aft', at: -1.37, width: .62 }], label: 'Escalier arrière (seconde cage)' },
  // « PAX LIFT » dessiné du pont 6 (caisson) au pont 10.
  { shaft: 'lift-aft', kind: 'lift', decks: span('2', '10'), x0: -8.99, x1: -8.42, z0: -.33, z1: .36, climb: 'fore',
    doors: [{ side: 'port', at: -8.7, width: .3 }], label: 'Ascenseur arrière' },
  // Escalier du caisson arrière : « DN » au pont 7, « UP »/« DN » au pont 6.
  { shaft: 'stairs-aft-casing', kind: 'stairs', decks: span('2', '7'), x0: -8.38, x1: -7.8, z0: -.28, z1: .3, climb: 'fore',
    doors: [{ side: 'port', at: -8.09, width: .4 }], label: 'Escalier du caisson arrière (garages)' },

  // Hall central (« STAIRHALL », couples ≈ 95–112).
  // Escalier bâbord, ponts 7 à 10 : plan z -1,72..-0,70 ; décalé vers bâbord car les cabines SVG
  // 7327-7328 (pont 7) et 8244 (pont 8) occupent sa place. Au pont 10 il déborde sur le pont découvert.
  { shaft: 'stairs-mid', kind: 'stairs', decks: span('7', '10'), x0: -1.34, x1: -.52, z0: -2.32, z1: -1.76, climb: 'aft',
    doors: [{ side: 'starboard', at: -.93, width: .6 }], label: 'Escalier central' },
  // Petit escalier tribord du hall (avec poste incendie), ponts 7 à 9 ; usage (secours ?) à confirmer.
  { shaft: 'stairs-mid-starboard', kind: 'stairs', decks: span('7', '9'), x0: -1.32, x1: -.56, z0: 2.45, z1: 3.05, climb: 'aft',
    doors: [{ side: 'port', at: -.94, width: .5 }], label: 'Escalier central tribord' },
  // « PAX LIFT » du hall central, ponts 6 à 10 ; interrompu sur les ponts de démo 4-5.
  { shaft: 'lift-mid', kind: 'lift', decks: span('6', '10'), x0: .42, x1: .97, z0: -.32, z1: .36, climb: 'fore',
    doors: [{ side: 'aft', at: .02, width: .3 }], label: 'Ascenseur central' },
  { shaft: 'lift-mid-garage', kind: 'lift', decks: span('2', '3C'), x0: .42, x1: .97, z0: -.32, z1: .36, climb: 'fore',
    doors: [{ side: 'aft', at: .02, width: .3 }], label: 'Ascenseur central (garages)' },
  // Volée « DN » du pont 7 vers le caisson du pont 6.
  { shaft: 'stairs-mid-casing', kind: 'stairs', decks: span('6', '7'), x0: 1.31, x1: 2.2, z0: -.29, z1: .29, climb: 'aft',
    doors: [{ side: 'aft', at: 0, width: .5 }], label: 'Escalier du caisson central' },
  // Volées droites « DN » du caisson du pont 6 vers les garages (z resserré entre cabines de démo).
  { shaft: 'stairs-mid-garage', kind: 'stairs', decks: span('2', '6'), x0: 2.5, x1: 4.1, z0: .02, z1: .38, climb: 'fore',
    doors: [{ side: 'aft', at: .2, width: .34 }], label: 'Escalier du caisson central (garages)' },

  // Hall avant (couples ≈ 150–165).
  // Cage arrière du hall, ponts 9 et 10 seulement (cabines aux ponts 7-8).
  { shaft: 'stairs-forward-2', kind: 'stairs', decks: span('9', '10'), x0: 7.05, x1: 7.6, z0: -1.72, z1: -.7, climb: 'aft',
    doors: [{ side: 'fore', at: -1.21, width: .6 }], label: 'Escalier avant (seconde cage)' },
  // Escalier bâbord principal, ponts 7 à 10 : plan x 8,87..9,45, reculé de 0,47 (cabines SVG 7145 / 8145).
  { shaft: 'stairs-forward', kind: 'stairs', decks: span('7', '10'), x0: 8.4, x1: 9.02, z0: -1.73, z1: -.65, climb: 'fore',
    doors: [{ side: 'aft', at: -1.19, width: .62 }], label: 'Escalier avant' },
  // Escalier axial « DN »/« UP » : plan x 7,75..8,52, avancé de 0,3 (cabines SVG 8240-8241).
  { shaft: 'stairs-forward-center', kind: 'stairs', decks: span('7', '10'), x0: 8.05, x1: 8.8, z0: -.3, z1: .4, climb: 'fore',
    doors: [{ side: 'port', at: 8.42, width: .5 }], label: 'Escalier avant axial' },
  // Le même escalier dans le caisson du pont 6 et vers les garages (place libre entre cabines de démo).
  { shaft: 'stairs-forward-casing', kind: 'stairs', decks: span('2', '6'), x0: 6.85, x1: 8.14, z0: -.3, z1: .3, climb: 'fore',
    doors: [{ side: 'port', at: 7.5, width: .5 }], label: 'Escalier du caisson avant (garages)' },
  // « PAX LIFT » avant (le monte-charge « LINEN LIFT » voisin n'est pas repris), ponts 6 à 10 au plan ;
  // interrompu sur les ponts de démo 4 à 6 (cabines 62xx, 52xx, 42xx).
  { shaft: 'lift-forward', kind: 'lift', decks: span('7', '10'), x0: 9.03, x1: 9.52, z0: -.31, z1: .31, climb: 'fore',
    doors: [{ side: 'aft', at: 0, width: .3 }], label: 'Ascenseur avant' },
  { shaft: 'lift-forward-garage', kind: 'lift', decks: span('2', '3C'), x0: 9.03, x1: 9.52, z0: -.31, z1: .31, climb: 'fore',
    doors: [{ side: 'aft', at: 0, width: .3 }], label: 'Ascenseur avant (garages)' },

  // Petits escaliers de proue (secours/équipage, à confirmer), ponts 7 à 10 : plan x 13,6..14,1,
  // avancés à 13,86 (cabines SVG 8151, 7123/8123).
  { shaft: 'stairs-bow-port', kind: 'stairs', decks: span('7', '10'), x0: 13.86, x1: 14.44, z0: -1.85, z1: -1, climb: 'fore',
    doors: [{ side: 'aft', at: -1.42, width: .45 }], label: 'Escalier de proue bâbord' },
  { shaft: 'stairs-bow-starboard', kind: 'stairs', decks: span('7', '10'), x0: 13.86, x1: 14.44, z0: 1.09, z1: 1.85, climb: 'fore',
    doors: [{ side: 'aft', at: 1.47, width: .45 }], label: 'Escalier de proue tribord' },
];

export const stairCages: StairCage[] = shafts.flatMap(({ decks, ...s }) => decks.map(deck => ({
  id: `${s.shaft}-${deck}`, shaft: s.shaft, deck, kind: s.kind,
  x0: s.x0, x1: s.x1, z0: s.z0, z1: s.z1, climb: s.climb, doors: s.doors, label: s.label,
})));

// Sorties : escaliers extérieurs dessinés sur les ponts découverts de poupe (ils relient les ponts
// entre eux, « DOWN » vers le pont inférieur) et, au pont 10, vers le pont 11. Aucune station de
// rassemblement ni zone d'embarquement n'est lisible sur le scan : non reprises.
export const deckExits: DeckExit[] = [
  { id: 'exit-7-port', deck: '7', x: -16.56, z: -1.61, kind: 'outside-stairs', facing: 'aft', label: 'Escalier extérieur arrière bâbord' },
  { id: 'exit-7-starboard', deck: '7', x: -16.56, z: 1.59, kind: 'outside-stairs', facing: 'aft', label: 'Escalier extérieur arrière tribord' },
  { id: 'exit-8-port', deck: '8', x: -16.59, z: -1.4, kind: 'outside-stairs', facing: 'aft', label: 'Escalier extérieur arrière bâbord' },
  { id: 'exit-8-starboard', deck: '8', x: -16.59, z: 1.46, kind: 'outside-stairs', facing: 'aft', label: 'Escalier extérieur arrière tribord' },
  { id: 'exit-9-port', deck: '9', x: -16.62, z: -2.12, kind: 'outside-stairs', facing: 'aft', label: 'Escalier extérieur arrière bâbord' },
  { id: 'exit-9-starboard', deck: '9', x: -16.62, z: 2.12, kind: 'outside-stairs', facing: 'aft', label: 'Escalier extérieur arrière tribord' },
  { id: 'exit-10-port', deck: '10', x: -16.58, z: -2.15, kind: 'outside-stairs', facing: 'aft', label: 'Escalier extérieur arrière bâbord' },
  { id: 'exit-10-starboard', deck: '10', x: -16.58, z: 2.03, kind: 'outside-stairs', facing: 'aft', label: 'Escalier extérieur arrière tribord' },
  // Escaliers extérieurs « UP » du pont 10 vers le pont 11, contre la façade. Celui du hall central
  // bâbord (x -0,9 ; z -1,9) n'est pas repris : la cage décalée de l'escalier central l'occupe.
  { id: 'exit-10-aft-port', deck: '10', x: -8.27, z: -1.94, kind: 'outside-stairs', facing: 'port', label: 'Escalier extérieur vers le pont 11, hall arrière' },
  { id: 'exit-10-mid-starboard', deck: '10', x: -.8, z: 1.92, kind: 'outside-stairs', facing: 'starboard', label: 'Escalier extérieur vers le pont 11, hall central' },
  { id: 'exit-10-forward-port', deck: '10', x: 7.17, z: -2, kind: 'outside-stairs', facing: 'port', label: 'Escalier extérieur vers le pont 11, hall avant' },
];
