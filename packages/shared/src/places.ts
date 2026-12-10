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
// Names/decks read on the Corsica Ferries Mega Serena general-arrangement plan
// (ponts 6 à 12, plan scanné). Real deck N is shown on app deck N; the open-deck
// kiosk bar of real deck 11 is shown on app deck 10. Positions are linear
// conversions of the plan (stern = x 0, front of superstructure = x 1000, port =
// small y), placed inside the matching room or stair/lift cage of the 3D model
// (apps/mobile/src/features/reservation/boat/ship-rooms.ts, ship-stairs.ts); never an
// evacuation/routing survey.
export const shipPois: ShipPoi[] = [
  { id: 'dog-demo', label: 'Zone chien · démonstration', shortLabel: 'Zone chien', deck: '7', category: 'pets', x: 760, y: 145, detail: 'Emplacement fictif pour tester le parcours avec un chien. À remplacer par les données officielles.' },
  { id: 'chiosco-bar', label: 'Chiosco Bar', shortLabel: 'Chiosco', deck: '10', category: 'food', x: 111, y: 88, detail: 'Bar kiosque du pont extérieur arrière (pont 11 du plan).' },
  { id: 'yellows', label: 'Yellow’s', shortLabel: 'Yellow’s', deck: '9', category: 'food', x: 83, y: 90, detail: 'Restauration indiquée à l’arrière du pont 9.' },
  { id: 'riviera-lounge-bar', label: 'Riviera Lounge Bar', shortLabel: 'Riviera', deck: '9', category: 'lounge', x: 341, y: 16, detail: 'Bar-salon côté bâbord du pont 9.' },
  { id: 'gusto', label: 'Gusto · Main Street', shortLabel: 'Gusto', deck: '9', category: 'food', x: 614, y: 38, detail: 'Espace de restauration au centre du pont 9, côté bâbord.' },
  { id: 'dolce-vita', label: 'Dolce Vita · restaurant à la carte', shortLabel: 'Dolce Vita', deck: '9', category: 'food', x: 626, y: 131, detail: 'Restaurant à la carte au centre du pont 9, côté tribord.' },
  { id: 'dolce-vita-lounge', label: 'Dolce Vita Lounge', shortLabel: 'DV Lounge', deck: '9', category: 'lounge', x: 781, y: 159, detail: 'Salon indiqué côté tribord, vers l’avant du pont 9.' },
  { id: 'sweet-cafe', label: 'Sweet Café & Lounge', shortLabel: 'Sweet Café', deck: '9', category: 'food', x: 876, y: 82, detail: 'Café-salon à l’avant du pont 9.' },
  { id: 'kids-room', label: 'Kids Room', shortLabel: 'Enfants', deck: '9', category: 'services', x: 827, y: 19, detail: 'Espace enfants indiqué à l’avant du pont 9, côté bâbord.' },
  { id: 'family-room', label: 'Family Room', shortLabel: 'Family', deck: '9', category: 'lounge', x: 885, y: 22, detail: 'Salon familles indiqué à l’avant du pont 9.' },
  { id: 'conference', label: 'Salle de conférence', shortLabel: 'Conférence', deck: '9', category: 'services', x: 941, y: 14, detail: 'Salle de conférence indiquée à l’avant du pont 9.' },
  { id: 'pullman-seats', label: 'Fauteuils Pullman', shortLabel: 'Fauteuils', deck: '9', category: 'lounge', x: 984, y: 39, detail: 'Salle de fauteuils à l’extrême avant du pont 9.' },
  { id: 'shop', label: 'Boutique', shortLabel: 'Boutique', deck: '8', category: 'services', x: 341, y: 41, detail: 'Boutique (« Shop ») côté bâbord du pont 8.' },
  { id: 'information', label: 'Bureau d’information', shortLabel: 'Information', deck: '7', category: 'services', x: 480, y: 119, detail: 'Comptoir d’information dans le hall central du pont 7.' },
  // Accès : un repère par hall d'escalier et par ascenseur, au centre des cages de ship-stairs.ts
  // (escalier bâbord de chaque hall des ponts 7 à 10, escaliers du caisson central au pont 6).
  ...(['6', '7', '8', '9', '10'] as ShipDeckId[]).flatMap((deck): ShipPoi[] => [
    ...(deck === '6' ? [
      { id: 'stairs-aft-6', label: 'Escaliers arrière', shortLabel: 'Escaliers', deck, category: 'access' as const, x: 247, y: 90, detail: 'Escalier du caisson central arrière, entre le garage et le pont 7, représenté à partir du plan.' },
      { id: 'stairs-mid-6', label: 'Escaliers centraux', shortLabel: 'Escaliers', deck, category: 'access' as const, x: 555, y: 90, detail: 'Escalier du caisson central, entre le garage et le pont 7, représenté à partir du plan.' },
      { id: 'stairs-forward-6', label: 'Escaliers avant', shortLabel: 'Escaliers', deck, category: 'access' as const, x: 734, y: 90, detail: 'Escalier du caisson central avant, représenté à partir du plan.' },
    ] : [
      { id: `stairs-aft-${deck}`, label: 'Escaliers arrière', shortLabel: 'Escaliers', deck, category: 'access' as const, x: 189, y: 47, detail: 'Hall d’escalier arrière représenté à partir du plan. Accessibilité à confirmer à bord.' },
      { id: `stairs-mid-${deck}`, label: 'Escaliers centraux', shortLabel: 'Escaliers', deck, category: 'access' as const, x: 471, y: 27, detail: 'Hall d’escalier central représenté à partir du plan.' },
      { id: `stairs-forward-${deck}`, label: 'Escaliers avant', shortLabel: 'Escaliers', deck, category: 'access' as const, x: 772, y: 53, detail: 'Hall d’escalier avant représenté à partir du plan.' },
    ]),
    { id: `lift-aft-${deck}`, label: 'Ascenseur arrière', shortLabel: 'Ascenseur', deck, category: 'access' as const, x: 228, y: 90, detail: 'Ascenseur passagers du hall arrière indiqué au plan ; disponibilité et accès sans marche non vérifiés.' },
    { id: `lift-mid-${deck}`, label: 'Ascenseur central', shortLabel: 'Ascenseur', deck, category: 'access' as const, x: 522, y: 90, detail: 'Ascenseur du hall central ; disponibilité et accès sans marche non vérifiés.' },
    // L'ascenseur avant n'est pas représenté au pont 6 (cabines de démonstration à sa place).
    ...(deck !== '6' ? [{ id: `lift-forward-${deck}`, label: 'Ascenseur avant', shortLabel: 'Ascenseur', deck, category: 'access' as const, x: 790, y: 90, detail: 'Ascenseur passagers du hall avant ; disponibilité et accès sans marche non vérifiés.' }] : []),
  ]),
  // Sorties : escaliers extérieurs de ship-stairs.ts (deckExits) ; ceux de la poupe sont ramenés
  // au bord arrière du plan (x 2).
  ...[
    { id: 'exit-7-port', deck: '7' as const, x: 2, y: 40 },
    { id: 'exit-7-starboard', deck: '7' as const, x: 2, y: 139 },
    { id: 'exit-8-port', deck: '8' as const, x: 2, y: 47 },
    { id: 'exit-8-starboard', deck: '8' as const, x: 2, y: 135 },
    { id: 'exit-9-port', deck: '9' as const, x: 2, y: 24 },
    { id: 'exit-9-starboard', deck: '9' as const, x: 2, y: 156 },
    { id: 'exit-10-port', deck: '10' as const, x: 2, y: 23 },
    { id: 'exit-10-starboard', deck: '10' as const, x: 2, y: 153 },
  ].map(poi => ({ ...poi, category: 'exit' as const, label: 'Escalier extérieur arrière', shortLabel: 'Sortie', detail: 'Escalier extérieur dessiné à la poupe sur le plan. Pour sortir ou évacuer, suivre la signalétique à bord et les consignes de l’équipage.' })),
  ...[
    { id: 'exit-10-aft-port', deck: '10' as const, x: 242, y: 30 },
    { id: 'exit-10-mid-starboard', deck: '10' as const, x: 475, y: 150 },
    { id: 'exit-10-forward-port', deck: '10' as const, x: 724, y: 28 },
  ].map(poi => ({ ...poi, category: 'exit' as const, label: 'Escalier extérieur vers le pont 11', shortLabel: 'Sortie', detail: 'Escalier extérieur dessiné contre la façade sur le plan. Pour sortir ou évacuer, suivre la signalétique à bord et les consignes de l’équipage.' })),
];
export const poiColor = (category: PoiCategory) => poiCategories.find(item => item.id === category)!.color;
