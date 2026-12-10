import type { Cabin } from './models';
import { proposeNeighbourCabins } from './cabin-neighbours';

// Le billet enregistre le nombre de cabines et le type de chacune (hublot, PMR) ;
// le numéro précis est choisi ensuite sur le plan, parmi les cabines de ce type.
export interface CabinType { window: boolean; accessible: boolean; }
export type CabinTypeKey = 'pmr-hublot' | 'pmr' | 'hublot' | 'interieure';
export const cabinTypeKeys: CabinTypeKey[] = ['pmr-hublot', 'pmr', 'hublot', 'interieure'];
export const cabinTypeKey = (type: CabinType): CabinTypeKey => type.accessible ? (type.window ? 'pmr-hublot' : 'pmr') : (type.window ? 'hublot' : 'interieure');
export const cabinTypeOf = (key: CabinTypeKey): CabinType => ({ window: key === 'hublot' || key === 'pmr-hublot', accessible: key === 'pmr' || key === 'pmr-hublot' });
const labels: Record<CabinTypeKey, string> = { 'pmr-hublot': 'adaptée PMR avec hublot', pmr: 'adaptée PMR', hublot: 'avec hublot', interieure: 'intérieure' };
const pluralLabels: Record<CabinTypeKey, string> = { 'pmr-hublot': 'adaptées PMR avec hublot', pmr: 'adaptées PMR', hublot: 'avec hublot', interieure: 'intérieures' };
/** « avec hublot », « intérieure », « adaptée PMR »… */
export const cabinTypeLabel = (type: CabinType | CabinTypeKey, count = 1) => (count > 1 ? pluralLabels : labels)[typeof type === 'string' ? type : cabinTypeKey(type)];
export const isCabinType = (value: unknown): value is CabinType =>
  !!value && typeof value === 'object' && typeof (value as CabinType).window === 'boolean' && typeof (value as CabinType).accessible === 'boolean';

/** Nombre de cabines par type, dans l'ordre PMR, hublot, intérieure. */
export function countCabinTypes(types: readonly CabinType[]) {
  const counts = new Map<CabinTypeKey, number>();
  for (const key of cabinTypeKeys) { const count = types.filter(type => cabinTypeKey(type) === key).length; if (count) counts.set(key, count); }
  return counts;
}
/** « 1 cabine avec hublot et 1 cabine intérieure » */
export function describeCabinTypes(types: readonly CabinType[]) {
  const parts = [...countCabinTypes(types)].map(([key, count]) => `${count} cabine${count > 1 ? 's' : ''} ${cabinTypeLabel(key, count)}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} et ${parts[parts.length - 1]}` : parts[0] ?? 'aucune cabine';
}
export const typesOfCabins = (cabins: readonly Cabin[]): CabinType[] => cabins.map(cabin => ({ window: cabin.window, accessible: cabin.accessible }));

/** Les cabines choisies doivent reprendre exactement les types du billet. */
export function cabinTypeIssue(types: readonly CabinType[], chosen: readonly Cabin[]): string | null {
  const wanted = countCabinTypes(types); const got = countCabinTypes(typesOfCabins(chosen));
  const missing: CabinType[] = [];
  for (const [key, count] of wanted) for (let index = got.get(key) ?? 0; index < count; index++) missing.push(cabinTypeOf(key));
  const extra = chosen.find(cabin => (got.get(cabinTypeKey(cabin)) ?? 0) > (wanted.get(cabinTypeKey(cabin)) ?? 0));
  if (!missing.length && !extra) return null;
  return `Votre billet prévoit ${describeCabinTypes(types)}.${missing.length ? ` Il manque ${describeCabinTypes(missing)}.` : ''}`;
}
/** Types encore à pourvoir une fois retirées les cabines déjà attribuées (cabines fixes). */
export function remainingCabinTypes(types: readonly CabinType[], taken: readonly Cabin[]): CabinType[] {
  const left = [...types];
  for (const cabin of taken) {
    const index = left.findIndex(type => cabinTypeKey(type) === cabinTypeKey(cabin));
    left.splice(index >= 0 ? index : left.length - 1, left.length ? 1 : 0);
  }
  return left;
}
/** Cabines voisines d'un proche, en respectant le type de chaque cabine du billet. */
export function proposeTypedNeighbours(anchorIds: readonly string[], types: readonly CabinType[], available: Iterable<string>, catalog: readonly Cabin[]) {
  const byId = new Map(catalog.map(cabin => [cabin.id, cabin]));
  const free = [...new Set(available)].filter(id => byId.has(id));
  const proposal: string[] = []; const candidates = new Set<string>();
  for (const [key, count] of countCabinTypes(types)) {
    const ofType = free.filter(id => cabinTypeKey(byId.get(id)!) === key && !proposal.includes(id));
    const result = proposeNeighbourCabins([...anchorIds, ...proposal], count, ofType, catalog);
    proposal.push(...result.proposal); result.candidates.forEach(id => candidates.add(id));
  }
  return { proposal, candidates: [...candidates] };
}
