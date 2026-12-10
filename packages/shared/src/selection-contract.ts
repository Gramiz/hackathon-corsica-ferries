import { cabins } from './boat';
import type { Cabin } from './models';
import type { JourneyDetails } from './journey';
import { maxGroupCabins } from './reservation';
import { cabinTypeIssue, type CabinType } from './cabin-types';

export interface SelectionMember {
  ref: string; holderName: string; initials: string;
  cabinCount: number; passengerCount: number; accessible: boolean; captain: boolean;
  /** Cabines déjà choisies par ce membre lui-même : fixes, hors quota du capitaine. */
  fixedCabinIds: string[];
  /** Types de cabine encore à choisir pour ce dossier (hors cabines fixes). */
  cabinTypes?: CabinType[];
}
export interface CabinSelectionContext {
  version: 1; reservationId: string; journey: JourneyDetails;
  contextId: string;
  /** Cabines à choisir maintenant : 0 (pas de choix) à 4 pour un dossier, quota cumulé pour un groupe. */
  requiredCabinCount: number;
  /** Type de chaque cabine à choisir, enregistré au billet : le plan ne propose que ces types. */
  cabinTypes?: CabinType[];
  availableCabinIds: string[];
  expiresAt: string;
  /** Cabines déjà enregistrées et modifiables : présélectionnées à l'ouverture. */
  currentCabinIds?: string[];
  /** Cabines enregistrées par un membre du groupe : affichées, non modifiables. */
  fixedCabinIds?: string[];
  mode?: 'single' | 'group';
  /** Invité d'un groupe : consultation seulement, le capitaine choisit. */
  readOnly?: boolean;
  members?: SelectionMember[];
  /** Voyageurs à loger (membres du groupe ayant des cabines). */
  peopleCount?: number;
  accessibleRequired?: boolean;
}
export interface CabinSelectionResult {
  version: 1; contextId: string; reservationId: string; vesselId: string; sailingId: string;
  cabinIds: string[]; cabinTotalCents: number; currency: 'EUR'; status: 'selection' | 'recorded';
  /** Répartition enregistrée « dossier → cabines » (un seul dossier hors groupe). */
  assignments?: { ref: string; cabinIds: string[] }[];
}
export function contextSelectionIssue(context: CabinSelectionContext, ids: readonly string[], catalog: readonly Cabin[] = cabins): string | null {
  const required = context.requiredCabinCount;
  if (!Number.isInteger(required) || required < 0 || required > maxGroupCabins) return 'Le nombre de cabines du dossier est invalide.';
  if (context.readOnly) return 'Le capitaine du groupe choisit les cabines pour tout le groupe.';
  if (new Set(ids).size !== ids.length || ids.some(id => !catalog.some(cabin => cabin.id === id))) return 'Choisissez des cabines connues, sans doublon.';
  if (ids.length !== required) return required === 0 ? 'Ce billet ne comprend pas de cabine à choisir.' : `Choisissez exactement ${required} cabine${required > 1 ? 's' : ''}, comme prévu dans votre réservation.`;
  if (ids.some(id => !context.availableCabinIds.includes(id))) return 'Une cabine ne fait pas partie des disponibilités de votre réservation.';
  if (!required) return null;
  if (context.cabinTypes) {
    const typeIssue = cabinTypeIssue(context.cabinTypes, catalog.filter(cabin => ids.includes(cabin.id)));
    if (typeIssue) return typeIssue;
  }
  if (context.mode !== 'group' && required <= 4) return selectionIssue(context.journey, ids, catalog);
  const all = [...ids, ...(context.fixedCabinIds ?? [])];
  const chosen = cabins.filter(cabin => all.includes(cabin.id));
  if (chosen.reduce((sum, cabin) => sum + cabin.capacity, 0) < (context.peopleCount ?? 1)) return 'Les cabines choisies ne peuvent pas accueillir tous les voyageurs.';
  if (context.accessibleRequired && !chosen.some(cabin => cabin.accessible)) return 'Ajoutez au moins une cabine adaptée (PMR) pour le groupe.';
  return null;
}
export function selectionIssue(journey: JourneyDetails,ids: readonly string[],catalog: readonly Cabin[] = cabins): string | null {
  const people = journey.search.adults+journey.search.children+journey.search.babies;
  if (new Set(ids).size!==ids.length || ids.length>4 || ids.some(id => !catalog.some(cabin => cabin.id===id))) return 'Choisissez jusqu’à quatre cabines connues, sans doublon.';
  if (people<1 || people>9) return 'La réservation de démonstration accepte de un à neuf voyageurs.';
  const chosen = catalog.filter(cabin => ids.includes(cabin.id));
  if (!journey.search.wantsCabin) return ids.length ? 'Cette réservation est prévue sans cabine.' : null;
  if (chosen.reduce((sum,cabin) => sum+cabin.capacity,0)<people) return 'Les cabines choisies ne peuvent pas accueillir tous les voyageurs.';
  if (journey.search.accessible && !chosen.some(cabin => cabin.accessible)) return 'Ajoutez au moins une cabine adaptée à votre réservation.';
  return null;
}
export function createSelectionResult(context: CabinSelectionContext,chosen: readonly Cabin[],status: CabinSelectionResult['status'] = 'selection',assignments?: CabinSelectionResult['assignments']): CabinSelectionResult {
  const ids = chosen.map(cabin => cabin.id);
  const issue = contextSelectionIssue(context,ids,chosen.length ? chosen : cabins);
  if (issue) throw new Error(issue);
  return { version: 1,contextId: context.contextId,reservationId: context.reservationId,vesselId: context.journey.sailing.vesselId,sailingId: context.journey.sailing.id,
    cabinIds: ids,cabinTotalCents: chosen.reduce((sum,cabin) => sum+cabin.priceCents,0),currency: 'EUR',status,...(assignments ? { assignments } : {}) };
}
