import type { ServiceQuantities } from './onboard-services';
import type { Deck } from './models';
import type { JourneySearch, Sailing, VehicleType } from './journey';
import type { CabinType } from './cabin-types';

// Dossier tel que le moteur de réservation (simulé ici) le connaît. Le module de choix
// de cabines ne vend rien : il lit le dossier et enregistre les numéros choisis.
export type PassengerKind = 'adult' | 'child' | 'baby';
export interface Passenger { name: string; kind: PassengerKind; }
export interface ReservationVehicle { type: Exclude<VehicleType, 'none'>; label: string; plate?: string; }
export interface Reservation {
  ref: string;
  sailingId: string;
  holderName: string;
  passengers: Passenger[];
  vehicle: ReservationVehicle | null;
  /** Nombre de cabines prévues au billet : 0 (aucune) à 4. */
  cabinCount: number;
  /** Type de chaque cabine prévue (hublot, PMR) : le numéro est choisi ensuite sur le plan. */
  cabinTypes: CabinType[];
  accessible: boolean;
  bookedAt: string;
}
export interface RecordedCabin {
  id: string;
  deck: Deck;
  accessible: boolean;
  window: boolean;
  /** Dossier qui a choisi la cabine (le capitaine du groupe, ou le titulaire lui-même). */
  chosenByRef: string;
  chosenByName: string;
  /** Proches (groupe ou dossier lié) dont une cabine est juste à côté. */
  besideNames: string[];
}
export interface GroupMember {
  ref: string;
  holderName: string;
  initials: string;
  cabinCount: number;
  cabinTypes: CabinType[];
  passengerCount: number;
  accessible: boolean;
  joinedAt: string;
  captain: boolean;
  cabinIds: string[];
  /** Véhicule du billet (libellé) et place scannée, visibles des autres membres du groupe. */
  vehicleLabel: string | null;
  parkingSpotId: string | null;
}
/** Place de parking enregistrée par scan du QR code de la place. */
export interface VehicleParking { spotId: string; savedAt: string; }
export interface TravelGroupView {
  id: string;
  code: string;
  sailingId: string;
  captainRef: string;
  createdAt: string;
  members: GroupMember[];
}
export interface ReservationView {
  /** null/absent : anciens choix locaux pas encore synchronisés ; {} : aucun service. */
  services?: ServiceQuantities | null;
  reservation: Reservation;
  sailing: Sailing;
  cabins: RecordedCabin[];
  group: TravelGroupView | null;
  role: 'captain' | 'member' | null;
  linked: { ref: string; holderName: string; cabinIds: string[] } | null;
  /** Place de parking du véhicule du billet ; null si aucune place n'a été scannée (ou pas de véhicule). */
  parking: VehicleParking | null;
}
export interface NeighbourProposal {
  linked: { ref: string; holderName: string; cabinIds: string[] };
  /** Sélection proposée, modifiable par le voyageur. */
  proposal: string[];
  /** Toutes les cabines libres voisines des cabines liées (surbrillance). */
  candidates: string[];
}

export const maxCabinsPerReservation = 4;
export const maxGroupMembers = 4;
export const maxGroupCabins = maxCabinsPerReservation * maxGroupMembers;
export const groupCodePattern = /^MER-\d{4}$/;
/** Code saisi à la main (« mer 3814 », « MER3814 », « 3814 ») → « MER-3814 » ; sinon la saisie en majuscules. */
export function normalizeGroupCode(input: string): string {
  const compact = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const digits = /^(?:MER)?(\d{4})$/.exec(compact);
  return digits ? `MER-${digits[1]}` : input.trim().toUpperCase();
}
export const reservationRefPattern = /^[A-Z0-9-]{3,40}$/;

export function initialsOf(name: string) {
  const parts = name.replace(/\./g, ' ').split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? `${parts[0]![0]}${parts[1]![0]}` : (parts[0] ?? '?').slice(0, 2)).toUpperCase();
}
export function firstNameOf(name: string) { return name.split(/\s+/)[0] ?? name; }

/** Recherche équivalente du dossier, utilisée pour calculer la traversée et les contrôles existants. */
export function searchOfReservation(reservation: Reservation, sailing: Sailing): JourneySearch {
  const count = (kind: PassengerKind) => reservation.passengers.filter(passenger => passenger.kind === kind).length;
  return {
    departure: sailing.departure, arrival: sailing.arrival, date: sailing.date,
    adults: count('adult'), children: count('child'), babies: count('baby'), pets: 0,
    vehicle: reservation.vehicle?.type ?? 'none', vehicleLength: '4,01 à 5 m', vehicleHeight: 'Moins de 1,90 m',
    wantsCabin: reservation.cabinCount > 0, accessible: reservation.accessible,
  };
}
