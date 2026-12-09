import { cabins } from './boat';
import type { Cabin } from './models';
import type { JourneyDetails } from './journey';

export interface CabinSelectionContext {
  version: 1; reservationId: string; journey: JourneyDetails;
}
export interface CabinSelectionResult {
  version: 1; reservationId: string; vesselId: string; sailingId: string;
  cabinIds: string[]; cabinTotalCents: number; currency: 'EUR'; status: 'selection';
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
export function createSelectionResult(context: CabinSelectionContext,chosen: readonly Cabin[]): CabinSelectionResult {
  const ids = chosen.map(cabin => cabin.id);
  const issue = selectionIssue(context.journey,ids,chosen);
  if (issue) throw new Error(issue);
  return { version: 1,reservationId: context.reservationId,vesselId: context.journey.sailing.vesselId,sailingId: context.journey.sailing.id,
    cabinIds: ids,cabinTotalCents: chosen.reduce((sum,cabin) => sum+cabin.priceCents,0),currency: 'EUR',status: 'selection' };
}
