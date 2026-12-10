import type { ShipDeckId } from './ship-layout';

export type PoiCategory = 'food' | 'lounge' | 'services' | 'access' | 'exit' | 'pets';
export interface ShipPoi {
  id: string; label: string; shortLabel: string; deck: ShipDeckId;
  category: PoiCategory; x: number; y: number; detail: string;
}
export const poiCategories: { id: PoiCategory; label: string; color: string }[] = [
  { id: 'food', label: 'Restaurants', color: '#A64C2F' },
  { id: 'lounge', label: 'Salons', color: '#476C86' },
  { id: 'services', label: 'Services', color: '#66578E' },
  { id: 'access', label: 'Accès', color: '#315F7A' },
  { id: 'pets', label: 'Avec mon chien', color: '#66578E' },
  { id: 'exit', label: 'Sorties', color: '#247354' },
];
// Names/decks read on the public Mega Regina plan dated 22/04/2022.
// Positions are normalized approximations, never an evacuation/routing survey.
export const shipPois: ShipPoi[] = [
  { id: 'dog-demo', label: 'Zone chien · démonstration', shortLabel: 'Zone chien', deck: '7', category: 'pets', x: 760, y: 145, detail: 'Emplacement fictif pour tester le parcours avec un chien. À remplacer par les données officielles.' },
  { id: 'gusto-aft', label: 'Gusto · espace arrière', shortLabel: 'Gusto', deck: '6', category: 'food', x: 405, y: 58, detail: 'Restauration indiquée sur le plan, dans la partie centrale arrière du pont 6.' },
  { id: 'gusto-forward', label: 'Gusto · espace avant', shortLabel: 'Gusto', deck: '6', category: 'food', x: 590, y: 58, detail: 'Deuxième espace de restauration indiqué au centre du pont 6.' },
  { id: 'reception', label: 'Réception', shortLabel: 'Réception', deck: '6', category: 'services', x: 610, y: 158, detail: 'Accueil des passagers, sur le côté du pont 6.' },
  { id: 'boutique', label: 'Boutique', shortLabel: 'Boutique', deck: '6', category: 'services', x: 480, y: 132, detail: 'Boutique indiquée dans la zone centrale du pont 6.' },
  { id: 'children', label: 'Espace enfants', shortLabel: 'Enfants', deck: '6', category: 'services', x: 690, y: 24, detail: 'Aire de jeux indiquée sur le plan du pont 6.' },
  { id: 'palace', label: 'Palace', shortLabel: 'Palace', deck: '7', category: 'food', x: 115, y: 98, detail: 'Restaurant indiqué à l’arrière du pont 7.' },
  { id: 'dolce-vita', label: 'Dolce Vita', shortLabel: 'Dolce Vita', deck: '7', category: 'food', x: 410, y: 43, detail: 'Restaurant indiqué dans la partie centrale du pont 7.' },
  { id: 'cafe', label: 'Café', shortLabel: 'Café', deck: '7', category: 'food', x: 375, y: 120, detail: 'Espace café indiqué sur le plan, à proximité de Dolce Vita.' },
  { id: 'riviera', label: 'Riviera Lounge', shortLabel: 'Riviera', deck: '7', category: 'lounge', x: 565, y: 123, detail: 'Salon situé au centre du pont 7.' },
  { id: 'yellow', label: 'Yellow’s', shortLabel: 'Yellow’s', deck: '7', category: 'food', x: 860, y: 85, detail: 'Espace de restauration indiqué à l’avant du pont 7.' },
  { id: 'bar-palace', label: 'Bar Palace', shortLabel: 'Bar Palace', deck: '8', category: 'food', x: 80, y: 90, detail: 'Bar à l’arrière du pont 8.' },
  { id: 'auditorium', label: 'Auditorium', shortLabel: 'Auditorium', deck: '8', category: 'lounge', x: 890, y: 95, detail: 'Auditorium indiqué à l’avant du pont 8.' },
  { id: 'conference', label: 'Salles de conférence', shortLabel: 'Conférences', deck: '8', category: 'services', x: 680, y: 48, detail: 'Salles de conférence indiquées au pont 8.' },
  { id: 'sundeck', label: 'Solarium', shortLabel: 'Solarium', deck: '10', category: 'lounge', x: 360, y: 90, detail: 'Pont soleil indiqué sur le plan public.' },
  ...(['4', '5', '6', '7', '8', '9', '10'] as ShipDeckId[]).flatMap(deck => [
    { id: `stairs-aft-${deck}`, label: 'Escaliers arrière', shortLabel: 'Escaliers', deck, category: 'access' as const, x: 300, y: 115, detail: 'Liaison verticale représentée schématiquement à partir du plan. Accessibilité à confirmer à bord.' },
    { id: `stairs-forward-${deck}`, label: 'Escaliers avant', shortLabel: 'Escaliers', deck, category: 'access' as const, x: 690, y: 115, detail: 'Liaison verticale représentée schématiquement à partir du plan.' },
    ...(['4', '5', '6', '7', '8'].includes(deck) ? [{ id: `lift-${deck}`, label: 'Ascenseurs', shortLabel: 'Ascenseurs', deck, category: 'access' as const, x: 320, y: 70, detail: 'Zone d’ascenseurs du plan public ; disponibilité et accès sans marche non vérifiés.' }] : []),
  ]),
  ...[
    { id: 'exit-3', deck: '3' as const, x: 35, y: 160 },
    { id: 'exit-5', deck: '5' as const, x: 977, y: 90 },
    { id: 'exit-7', deck: '7' as const, x: 950, y: 90 },
    { id: 'exit-8-port', deck: '8' as const, x: 350, y: 26 },
    { id: 'exit-8-starboard', deck: '8' as const, x: 350, y: 155 },
  ].map(poi => ({ ...poi, category: 'exit' as const, label: 'Sortie indiquée au plan', shortLabel: 'Sortie', detail: 'Repère du document de 2022. Pour sortir ou évacuer, suivre la signalétique à bord et les consignes de l’équipage.' })),
];
export const poiColor = (category: PoiCategory) => poiCategories.find(item => item.id === category)!.color;
