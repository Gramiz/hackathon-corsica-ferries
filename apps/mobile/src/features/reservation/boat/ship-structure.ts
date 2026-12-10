import type { ShipDeckId } from '@corsica/shared';

// Types communs des aménagements du Mega Serena relevés sur le plan général (PDF).
// Toutes les coordonnées sont en unités du modèle 3D, dans le repère local d'un pont :
//  - x le long du navire, positif vers l'avant (superstructure de -16,5 à la poupe à 16,3,
//    coque de -17,2 à 21,4) ; 1 m ≈ 0,22 unité ;
//  - z en travers, positif vers tribord, négatif vers bâbord (demi-largeur du pont ≈ 3,1) ;
//  - le dessus du plancher est à y = 0,12 ; les cloisons montent jusqu'à y = 0,52.
export interface Rect { x0: number; x1: number; z0: number; z1: number }
export type Side = 'fore' | 'aft' | 'port' | 'starboard';
// Ouverture dans une cloison : `at` est le centre de l'ouverture le long de la cloison
// (x pour les cloisons bâbord/tribord, z pour les cloisons avant/arrière).
export interface Opening { side: Side; at: number; width: number }

// Une cage par pont desservi ; `shaft` relie les cages superposées d'un même escalier ou
// ascenseur, ce qui permet de percer les planchers et de prolonger les volées.
export interface StairCage extends Rect {
  id: string; shaft: string; deck: ShipDeckId; kind: 'stairs' | 'lift';
  climb: Side;            // sens de montée de la première volée (escaliers)
  doors: Opening[];       // portes/ouvertures vers le pont
  label?: string;
}
export interface DeckExit {
  id: string; deck: ShipDeckId; x: number; z: number;
  kind: 'outside-stairs' | 'exit-door' | 'muster-station' | 'lifeboat-embarkation';
  facing: Side; label: string;
}

export type RoomKind = 'restaurant' | 'self-service' | 'bar' | 'lounge' | 'seats' | 'shop' | 'reception'
  | 'kids' | 'conference' | 'toilets' | 'service' | 'crew' | 'lobby' | 'open-deck' | 'casing';
export interface DeckRoom extends Rect {
  id: string; deck: ShipDeckId; kind: RoomKind; label?: string;
  doors: Opening[];       // ouvertures dans les cloisons du local
  glazed?: Side[];        // cloisons vitrées (vers l'extérieur ou un hall)
  poi?: string;           // identifiant du point d'intérêt correspondant (ship-pois.ts)
}
// Cloison isolée (couloir, séparation) : segment de (x0, z0) à (x1, z1).
export interface Partition { id: string; deck: ShipDeckId; x0: number; z0: number; x1: number; z1: number }

export interface GarageRamp extends Rect {
  id: string; from: ShipDeckId; to: ShipDeckId; // monte du plancher `from` au plancher `to`
  rise: 'fore' | 'aft';                          // sens de la montée
  fixed: boolean;                                // rampe fixe ou mobile (relevable)
}
export interface GarageDeck {
  deck: ShipDeckId;
  lanes: Rect[];                                  // files de véhicules (marquage au sol)
  casings: (Rect & { id: string; label?: string })[]; // caissons centraux (cheminées, gaines, cages)
  pillars: [number, number][];                    // épontilles (x, z)
  doors: (Rect & { id: string; kind: 'stern' | 'bow' | 'side' })[];  // portes de garage
  floor?: Rect[];                                 // plancher partiel (plateformes) ; absent = toute la coque
  vehicles: 'cars' | 'trucks' | 'mixed';
}
