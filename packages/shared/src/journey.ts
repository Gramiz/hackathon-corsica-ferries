export type VehicleType = 'none' | 'car' | 'motorcycle' | 'van' | 'bicycle';
export interface JourneySearch {
  departure: string;
  arrival: string;
  date: string;
  adults: number;
  children: number;
  babies: number;
  pets: number;
  vehicle: VehicleType;
  vehicleLength: string;
  vehicleHeight: string;
  wantsCabin: boolean;
  accessible: boolean;
}
export interface Sailing {
  id: string;
  departure: string;
  arrival: string;
  date: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  vesselId: 'mega-serena';
  vesselName: 'Mega Serena';
  baseCents: number;
}
export interface JourneyDetails {
  sailing: Sailing;
  search: JourneySearch;
  crossingCents: number;
}
export const ports = ['Toulon', 'Nice', 'Bastia', 'Ajaccio', 'L’Île-Rousse'] as const;
export const vehicleLabels: Record<VehicleType, string> = { none: 'Sans véhicule', car: 'Voiture', motorcycle: 'Moto', van: 'Fourgon / camping-car', bicycle: 'Vélo' };
export const defaultSearch = (): JourneySearch => {
  const date = new Date(); date.setDate(date.getDate() + 3);
  return { departure: 'Toulon', arrival: 'Bastia', date: localDate(date), adults: 2, children: 0, babies: 0, pets: 0, vehicle: 'car', vehicleLength: '4,01 à 5 m', vehicleHeight: 'Moins de 1,90 m', wantsCabin: true, accessible: false };
};
export function localDate(date: Date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
export function formatDate(date: string, short = false) { return new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', { weekday: short ? undefined : 'long', day: 'numeric', month: short ? 'short' : 'long' }); }
export function passengerLabel(search: JourneySearch) {
  return [`${search.adults} adulte${search.adults > 1 ? 's' : ''}`, search.children ? `${search.children} enfant${search.children > 1 ? 's' : ''}` : '', search.babies ? `${search.babies} bébé${search.babies > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
}
export function demoSailings(search: JourneySearch): Sailing[] {
  if (search.departure === search.arrival) return [];
  // Catalogue fictif : chaque résultat utilise explicitement le modèle Mega Serena.
  return [0, 1, 2].map(index => ({
    id: `demo:${search.departure}:${search.arrival}:${search.date}:${index}`,
    departure: search.departure, arrival: search.arrival, date: search.date,
    departureTime: ['18:30', '20:00', '21:00'][index]!, arrivalTime: ['06:30', '07:00', '08:30'][index]!,
    duration: ['12 h', '11 h', '11 h 30'][index]!, vesselId: 'mega-serena', vesselName: 'Mega Serena', baseCents: [2400, 2900, 2100][index]!,
  }));
}
export function crossingPrice(sailing: Sailing, search: JourneySearch) {
  const vehicle: Record<VehicleType, number> = { none: 0, car: 5900, motorcycle: 2900, van: 8900, bicycle: 900 };
  const gabarit = ['car', 'van'].includes(search.vehicle) ? (search.vehicleLength === 'Plus de 5 m' ? 2500 : 0) + (search.vehicleHeight === 'Plus de 2,40 m' ? 3000 : search.vehicleHeight === '1,91 à 2,40 m' ? 1500 : 0) : 0;
  return gabarit + sailing.baseCents * search.adults + Math.round(sailing.baseCents / 2) * search.children + search.pets * 1700 + vehicle[search.vehicle] + 2400;
}
/** Retrouve une traversée du catalogue fictif à partir de son identifiant stable (demo:départ:arrivée:date:index). */
export function demoSailingById(id: string): Sailing | null {
  const [prefix, departure, arrival, date, index] = id.split(':');
  if (prefix !== 'demo' || !departure || !arrival || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^[0-2]$/.test(index ?? '')) return null;
  return demoSailings({ ...defaultSearch(), departure, arrival, date }).find(sailing => sailing.id === id) ?? null;
}
export function resolveJourney(search: JourneySearch, sailingId: string): JourneyDetails | null {
  const sailing = demoSailings(search).find(s => s.id === sailingId);
  return sailing ? { sailing, search, crossingCents: crossingPrice(sailing, search) } : null;
}
