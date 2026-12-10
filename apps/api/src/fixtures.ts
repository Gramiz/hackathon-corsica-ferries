import { cabins as catalog, typesOfCabins, type CabinType, type Passenger, type ReservationVehicle } from '@corsica/shared';

// Dossiers fictifs du moteur de réservation simulé. Aucune donnée réelle.
export const demoSailingId = 'demo:Toulon:Bastia:2026-12-19:1';
export const otherSailingId = 'demo:Nice:Ajaccio:2026-12-20:0';

export interface ReservationFixture {
  ref: string; sailingId: string; holderName: string; passengers: Passenger[];
  vehicle: ReservationVehicle | null; bookedAt: string;
  /** Cabines prévues au billet : leur nombre et le type de chacune, pas leur numéro. */
  cabinTypes: CabinType[];
  /** Numéros déjà choisis sur le plan (dossiers déjà passés par le choix des cabines). */
  cabins?: string[];
  /** Libellé du sélecteur de démonstration (absent : dossier de remplissage). */
  demoLabel?: string;
}
const adult = (name: string): Passenger => ({ name, kind: 'adult' });
const child = (name: string): Passenger => ({ name, kind: 'child' });
const interior: CabinType = { window: false, accessible: false };
const seaView: CabinType = { window: true, accessible: false };
const adapted: CabinType = { window: false, accessible: true };
const car = (label: string, plate: string): ReservationVehicle => ({ type: 'car', label, plate });

export const reservationFixtures: ReservationFixture[] = [
  { ref: 'DEMO-FAMILLE-001', demoLabel: 'Famille · 6 voyageurs · voiture · 2 cabines (hublot + intérieure)', sailingId: demoSailingId, holderName: 'Mathieu Rossi',
    passengers: [adult('Mathieu Rossi'), adult('Claire Rossi'), adult('Jeanne Rossi'), adult('Pierre Rossi'), child('Léa Rossi'), child('Hugo Rossi')],
    vehicle: car('Voiture · Peugeot 5008', 'GA-482-TC'), cabinTypes: [seaView, interior], bookedAt: '2026-11-04T09:12:00Z' },
  { ref: 'DEMO-DUO-001', demoLabel: 'Duo · 2 voyageurs · 1 cabine intérieure', sailingId: demoSailingId, holderName: 'Sofia Benali',
    passengers: [adult('Sofia Benali'), adult('Karim Benali')], vehicle: null, cabinTypes: [interior], bookedAt: '2026-11-12T18:40:00Z' },
  { ref: 'DEMO-PMR-001', demoLabel: 'Accès PMR · 2 voyageurs · 1 cabine PMR', sailingId: demoSailingId, holderName: 'Antoine Ferri',
    passengers: [adult('Antoine Ferri'), adult('Marie Ferri')], vehicle: car('Véhicule aménagé · Renault Kangoo', 'FK-219-PL'), cabinTypes: [adapted], bookedAt: '2026-11-20T08:05:00Z' },
  { ref: 'DEMO-PIETON-001', demoLabel: 'Sans cabine · à pied', sailingId: demoSailingId, holderName: 'Lucas Moreau',
    passengers: [adult('Lucas Moreau')], vehicle: null, cabinTypes: [], bookedAt: '2026-12-01T12:30:00Z' },
  { ref: 'DEMO-VOITURE-001', demoLabel: 'Sans cabine · avec voiture', sailingId: demoSailingId, holderName: 'Nadia Haddad',
    passengers: [adult('Nadia Haddad'), adult('Yanis Haddad')], vehicle: car('Voiture · Renault Clio', 'EZ-731-RB'), cabinTypes: [], bookedAt: '2026-12-02T16:20:00Z' },
  { ref: 'DEMO-JULIE-001', demoLabel: 'Julie M. · cabines 5214 et 5216 déjà choisies', sailingId: demoSailingId, holderName: 'Julie Mercier',
    passengers: [adult('Julie Mercier'), adult('Marc Mercier'), child('Inès Mercier'), child('Noé Mercier')], vehicle: null, cabinTypes: [interior, interior],
    bookedAt: '2026-10-02T10:00:00Z', cabins: ['5214', '5216'] },
  { ref: 'DEMO-AMIS-001', demoLabel: 'Invitable · Thomas G. · 1 cabine intérieure', sailingId: demoSailingId, holderName: 'Thomas Giudicelli',
    passengers: [adult('Thomas Giudicelli'), adult('Emma Giudicelli')], vehicle: null, cabinTypes: [interior], bookedAt: '2026-11-15T07:45:00Z' },
  { ref: 'DEMO-AMIS-002', demoLabel: 'Invitable · Inès D. · 1 cabine avec hublot', sailingId: demoSailingId, holderName: 'Inès Durand',
    passengers: [adult('Inès Durand'), adult('Sami Durand')], vehicle: car('Voiture · Citroën C3', 'HB-104-KD'), cabinTypes: [seaView], bookedAt: '2026-11-18T21:10:00Z' },
  { ref: 'DEMO-AUTRE-001', demoLabel: 'Autre traversée · Nice → Ajaccio', sailingId: otherSailingId, holderName: 'Paul Lefèvre',
    passengers: [adult('Paul Lefèvre'), adult('Anne Lefèvre')], vehicle: null, cabinTypes: [seaView], bookedAt: '2026-11-25T11:00:00Z' },
];

// Une vingtaine de dossiers fictifs occupent déjà des cabines sur les ponts 4, 5 et 6.
const fillCabins = [['4302', '4304'], ['4306'], ['4201', '4203'], ['4110'], ['4112'], ['4705', '4707'], ['4911'], ['5302', '5304'], ['5306'], ['5201', '5203'],
  ['5205'], ['5120', '5122'], ['5604', '5606'], ['5701'], ['6302', '6304'], ['6201'], ['6203', '6205'], ['6110', '6112'], ['6306', '6308'], ['6802']];
const fillNames = ['Camille Vincenti', 'Louis Bernard', 'Chiara Santoni', 'Hélène Petit', 'Marco Albertini', 'Sarah Lopez', 'Jules Fabre', 'Anna Costa', 'Rémi Garnier', 'Lina Mattei',
  'Olivier Roux', 'Manon Leca', 'Victor Simon', 'Zoé Paoli', 'Hugo Blanc', 'Clara Ricci', 'Nathan Faure', 'Eva Colonna', 'Adam Girard', 'Lou Orsini'];
fillCabins.forEach((cabins, index) => reservationFixtures.push({
  ref: `DEMO-REMPLI-${String(index + 1).padStart(2, '0')}`, sailingId: demoSailingId, holderName: fillNames[index]!,
  passengers: Array.from({ length: cabins.length * 2 }, (_, n) => adult(n ? `Voyageur ${n + 1}` : fillNames[index]!)),
  vehicle: null, cabinTypes: typesOfCabins(catalog.filter(cabin => cabins.includes(cabin.id))), bookedAt: '2026-10-15T09:00:00Z', cabins,
}));
