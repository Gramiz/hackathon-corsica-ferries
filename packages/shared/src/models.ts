export type Role = 'passenger' | 'crew';
export type Deck = 4 | 5 | 6 | 7 | 8;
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
export interface Incident {
  edgeId: string;
  label: string;
  active: boolean;
}
export interface BoatState {
  cabins: Cabin[];
  occupiedCabinIds: string[];
  incidents: Incident[];
}
export interface DemoSession { token: string; role: Role; groupId: string; }
export interface ChangeEvent { type: 'state.changed'; reason: 'selection' | 'group' | 'incident' | 'parking' | 'services'; }
export interface RouteNode { id: string; deck: number; x: number; y: number; label: string; }
export interface RouteEdge { id: string; from: string; to: string; cost: number; stairs?: boolean; label?: string; }
export interface Route { nodeIds: string[]; edgeIds: string[]; cost: number; instructions: string[]; }
export const formatPrice = (cents: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(cents / 100);
