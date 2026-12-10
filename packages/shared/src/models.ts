export type Role = 'passenger' | 'crew';
export type Deck = 4 | 5 | 6;
export interface Cabin {
  id: string;
  deck: Deck;
  capacity: number;
  window: boolean;
  accessible: boolean;
  priceCents: number;
  x: number;
  y: number;
  width: number;
  height: number;
  doorNode: string;
}
export interface Booking {
  id: string;
  cabinIds: string[];
  groupId: string;
  totalCents: number;
  createdAt: string;
  sailingId?: string;
  journey?: import("./journey").JourneyDetails | null;
}
export interface OpeningRequest {
  sailingId?: string;
  id: string;
  cabinId: string;
  status: 'waiting' | 'on_the_way' | 'opened';
  createdAt: string;
}
export interface Incident {
  edgeId: string;
  label: string;
  active: boolean;
}
export interface BoatState {
  cabins: Cabin[];
  occupiedCabinIds: string[];
  bookings: Booking[];
  requests: OpeningRequest[];
  incidents: Incident[];
}
export interface DemoSession { token: string; role: Role; groupId: string; }
export interface ChangeEvent { type: 'state.changed'; reason: 'booking' | 'incident' | 'opening'; }
export interface RouteNode { id: string; deck: number; x: number; y: number; label: string; }
export interface RouteEdge { id: string; from: string; to: string; cost: number; stairs?: boolean; label?: string; }
export interface Route { nodeIds: string[]; edgeIds: string[]; cost: number; instructions: string[]; }
export const formatPrice = (cents: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(cents / 100);
