import type { ShipDeckId } from './ship-layout';

// Repère du modèle 3D : x le long du navire (positif vers l'avant), z en travers (positif vers
// tribord) ; 1 m ≈ 0,2122 unité. Partagé avec l'API pour valider les places de parking.
export interface Rect { x0: number; x1: number; z0: number; z1: number }
export interface GarageRamp extends Rect {
  id: string; from: ShipDeckId; to: ShipDeckId; // monte du plancher `from` au plancher `to`
  rise: 'fore' | 'aft';                          // sens de la montée
  fixed: boolean;                                // rampe fixe ou mobile (relevable)
}
export interface GarageDeck {
  deck: ShipDeckId;
  vehicles: 'cars' | 'trucks' | 'mixed';
  lanes: Rect[];                                  // files de véhicules (marquage au sol)
  casings: (Rect & { id: string; label?: string })[]; // caissons centraux (cheminées, gaines, cages)
  pillars: [number, number][];                    // épontilles (x, z)
  doors: (Rect & { id: string; kind: 'stern' | 'bow' | 'side' })[];  // portes de garage
  floor?: Rect[];                                 // plancher partiel (plateformes) ; absent = toute la coque
}

// Garages du Mega Serena relevés sur le plan général (PDF scanné, 2 pages) : profil longitudinal
// et tableau des capacités (page 1), plan du pont 6 (page 2). Les ponts 3, 4 et 5 n'ont pas de
// plan : leurs files sont déduites de la largeur du pont 6 et des capacités.
// Ponts réels → ponts de l'app :
//  - pont 3 (pont de franc-bord, ≈ 9 m au-dessus de la quille ; rampes arrière, porte avant) → '2' ;
//  - pont 5 (garage supérieur, ≈ 14,3 m ; porte latérale avec rampe à l'arrière) → '3' ;
//  - pont 6 (16,5 m ; plateformes voitures relevables de part et d'autre du caisson central) → '3C'.
//  Le pont 4 réel (pont voitures relevable au-dessus du pont 3, 420 m) n'a ni niveau dans l'app ni
//  plan : non représenté. Le pont 2 réel est un pont de cabines (54 cabines passagers).
// Capacités lues (mètres de files) : pont 3 1 080 remorques ou 1 375 voitures ; pont 4 420 voitures ;
//  pont 5 1 124 remorques (dont 325 de marchandises dangereuses) ou 1 400 voitures ; pont 6 305
//  voitures ; total 2 204 remorques ou 3 500 voitures.
// Aucune rampe intérieure entre les ponts 3 et 5 n'apparaît sur le plan : le pont 5 est desservi
// depuis le quai par sa porte latérale arrière. Les seules rampes dessinées sont celles des
// plateformes du pont 6.
// Repère : x = frame(n° de couple) ; z = 39,13 × (fy - 0,856) sur le plan du pont 6 (page 2).

// Couple → x du modèle. Couples de 600 mm jusqu'au 20, de 700 mm jusqu'au 207, de 600 mm au-delà ;
// relevé sur l'échelle des couples du pont 6, converti avec le repère des plans de la page 2
// (x = -16,5 + 52,64 × (fx - 0,061)), comme les ponts 7 à 10.
const frame = (n: number) => {
  const metres = n <= 20 ? .6 * n : n <= 207 ? 12 + .7 * (n - 20) : 142.9 + .6 * (n - 207);
  return Math.round((-14.334 + .2122 * metres) * 100) / 100;
};
// Files symétriques : une bande bâbord (z < 0) et une bande tribord (z > 0) pour chaque [z0, z1].
const pair = (x0: number, x1: number, bands: [number, number][]): Rect[] =>
  bands.flatMap(([z0, z1]) => [{ x0, x1, z0: -z1, z1: -z0 }, { x0, x1, z0, z1 }]);

// Caisson central du pont 6, couples 27 à 180 : local de saisissage, escaliers, ascenseurs
// passagers et de service, gaines de cheminée.
const casing = { x0: frame(26.8), x1: frame(180.2), z0: -.36, z1: .35 };
// Plateformes du pont 6 entre le caisson et z = ±1,51 : rampe (couples 62 à 88), plateforme
// « 2 LANES CAR PLATFORM » (88 à 143), rampe (143 à 169). Rampes et plateformes font ≈ 300 m de
// files, cohérent avec les 305 m du tableau. Un panneau sans légende (couples 35 à 62, à l'arrière
// des rampes) n'est pas compté au tableau : non représenté.
const aftRamp = { x0: frame(62.3), x1: frame(87.9) };
const fwdRamp = { x0: frame(143.4), x1: frame(169.1) };
const platformBands: [number, number][] = [[.4, .93], [.96, 1.49]];

export const garageDecks: GarageDeck[] = [
  {
    // Pont 3 réel. 8 files de ≈ 3 m (1 080 m de remorques sur ≈ 145 m de long) ; les files
    // extérieures s'arrêtent plus tôt à cause de l'affinement de la coque à l'avant.
    deck: '2', vehicles: 'mixed',
    lanes: [
      ...pair(-16.7, frame(205), [[.4, 1.06], [1.09, 1.75]]),
      ...pair(-16.7, frame(195), [[1.78, 2.44], [2.47, 3.1]]),
      // File axiale entre le caisson et la porte avant.
      { x0: 12.09, x1: 17.26, z0: -.33, z1: .33 },
    ],
    // Supposé identique au caisson du pont 6 (escaliers, ascenseurs et gaines traversent les
    // garages) : le pont 3 n'est pas dessiné.
    casings: [{ id: 'casing-2', label: 'Caisson central', ...casing }],
    pillars: [], // non lisibles (pas de plan du pont 3)
    doors: [
      // Deux rampes arrière côte à côte (plan du pont 6 : ouvertures z = ±0,26 à ±2,44 de part et
      // d'autre d'un montant central ; profil : charnière au niveau du pont 3). Sur le navire le
      // tableau est au couple -10 au niveau du pont 3 (x ≈ -15,6) : portes placées sur le tableau
      // de la coque du modèle.
      { id: 'stern-door-2-port', kind: 'stern', x0: -16.98, x1: -16.8, z0: -2.44, z1: -.26 },
      { id: 'stern-door-2-starboard', kind: 'stern', x0: -16.98, x1: -16.8, z0: .26, z1: 2.44 },
      // Porte intérieure et rampe avant dans l'axe, sous la visière (profil : charnière au couple
      // 218 au niveau du pont 3). Largeur incertaine, reprise du rectangle axial du pont 6.
      { id: 'bow-door-2', kind: 'bow', x0: 17.31, x1: 17.46, z0: -.52, z1: .52 }, // frame(218) = 17,39
    ],
  },
  {
    // Pont 5 réel, ouvert du couple 0 (cloison transversale, locaux des ventilateurs en arrière) au
    // couple 196 (locaux avant). 8 files ≈ 1 124 m de remorques ; « DANGEROUS CARGO » marqué à
    // l'arrière (couples 0 à 30). Sous les plateformes du pont 6, les 2 files intérieures de
    // chaque bord sont interrompues par les rampes.
    deck: '3', vehicles: 'mixed',
    lanes: [
      ...pair(frame(0) + .08, aftRamp.x0 - .05, platformBands),
      ...pair(aftRamp.x1 + .05, fwdRamp.x0 - .05, platformBands),
      ...pair(fwdRamp.x1 + .05, frame(196), platformBands),
      ...pair(frame(0) + .08, frame(196), [[1.86, 2.46], [2.5, 3.1]]),
    ],
    casings: [{ id: 'casing-3', label: 'Caisson central', ...casing }],
    // Épontilles des plateformes : deux rangées à z = ±1,77, tous les 18 couples (12,6 m).
    pillars: [63, 81, 99, 117, 135, 153].flatMap((n): [number, number][] => [[frame(n), -1.77], [frame(n), 1.77]]),
    doors: [
      // « SIDE DOOR & RAMP » du profil, couples 0 à 14, entre les ponts 5 et 7. Profil vu de
      // tribord (étrave à droite) : côté tribord supposé, une porte symétrique n'est pas exclue.
      { id: 'side-door-3-starboard', kind: 'side', x0: frame(.3), x1: frame(13.7), z0: 3.11, z1: 3.17 },
    ],
  },
  {
    // Pont 6 réel : 2 plateformes de 2 files de voitures (305 m avec les rampes).
    deck: '3C', vehicles: 'cars',
    lanes: pair(aftRamp.x1 + .05, fwdRamp.x0 - .05, platformBands),
    casings: [{ id: 'casing-3c', label: 'Caisson central', ...casing }],
    pillars: [], // les épontilles des plateformes sont portées par le pont '3'
    doors: [],
    // Ce n'est pas un pont continu : seules les deux plateformes, entre le haut des rampes, ont
    // un plancher ; ailleurs le garage '3' (pont 5, remorques sur les files extérieures) est à ciel ouvert.
    floor: pair(aftRamp.x1, fwdRamp.x0, [[.36, 1.55]]),
  },
];

// Rampes des plateformes relevables du pont 6, posées sur le pont '3' (pont 5 réel) : la rampe
// arrière monte vers l'avant, la rampe avant vers l'arrière (passage continu sur la plateforme).
const rampSides = [['port', -1.51, -.38], ['starboard', .37, 1.51]] as const;
export const garageRamps: GarageRamp[] = rampSides.flatMap(([side, z0, z1]): GarageRamp[] => [
  { id: `ramp-3-3c-${side}-aft`, from: '3', to: '3C', ...aftRamp, z0, z1, rise: 'fore', fixed: false },
  { id: `ramp-3-3c-${side}-fore`, from: '3', to: '3C', ...fwdRamp, z0, z1, rise: 'aft', fixed: false },
]);
