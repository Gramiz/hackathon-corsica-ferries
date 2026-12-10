import type { Cabin } from './models';

// Voisinage « côte à côte » sur le relevé de démonstration :
//  rang 0 : même pont, même côté du couloir, cabine contiguë et numéro ±2 ;
//  rang 1 : même pont, même côté du couloir, cabine contiguë (numérotation non consécutive) ;
//  rang 2 : cabine en face, de l'autre côté du couloir.
// Les cabines dos à dos (cloison commune mais couloirs différents) ne sont pas voisines.
export type NeighbourRank = 0 | 1 | 2;
const touching = 1.6;
const tall = (cabin: Cabin) => cabin.height > cabin.width;
const overlap = (a0: number, a1: number, b0: number, b1: number) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));

export function neighbourRank(a: Cabin, b: Cabin): NeighbourRank | null {
  if (a.id === b.id || a.deck !== b.deck) return null;
  const numeric = Math.abs(Number(a.id) - Number(b.id)) === 2;
  const xGap = Math.max(a.x, b.x) - Math.min(a.x + a.width, b.x + b.width);
  const yGap = Math.max(a.y, b.y) - Math.min(a.y + a.height, b.y + b.height);
  const xShared = overlap(a.x, a.x + a.width, b.x, b.x + b.width) / Math.min(a.width, b.width);
  const yShared = overlap(a.y, a.y + a.height, b.y, b.y + b.height) / Math.min(a.height, b.height);
  if (tall(a) && tall(b)) {
    // Rangées de cabines le long d'un couloir.
    if (Math.abs(a.y - b.y) < 1 && xGap <= touching) return numeric ? 0 : 1;
    if (xShared >= .5 && yGap > touching && yGap <= 15) return 2;
    return null;
  }
  if (!tall(a) && !tall(b)) {
    // Blocs de cabines : colonnes desservies par un couloir transversal.
    if (Math.abs(a.x - b.x) < 1 && yGap <= touching) return numeric ? 0 : 1;
    if (yShared >= .5 && xGap > touching && xGap <= 15) return 2;
  }
  return null;
}

/** Cabines voisines d'une cabine, de la plus proche (rang 0) à la cabine en face. */
export function cabinNeighbours(cabin: Cabin, catalog: readonly Cabin[]) {
  return catalog.map(other => ({ cabin: other, rank: neighbourRank(cabin, other) }))
    .filter((item): item is { cabin: Cabin; rank: NeighbourRank } => item.rank !== null)
    .sort((a, b) => a.rank - b.rank || Math.abs(Number(a.cabin.id) - Number(cabin.id)) - Math.abs(Number(b.cabin.id) - Number(cabin.id)));
}

const centre = (cabin: Cabin) => ({ x: cabin.x + cabin.width / 2, y: cabin.y + cabin.height / 2 });
const distance = (a: Cabin, b: Cabin) => Math.hypot(centre(a).x - centre(b).x, centre(a).y - centre(b).y);

/**
 * Propose `count` cabines libres au plus près des cabines d'un proche : on étend la
 * rangée côte à côte en priorité, puis on passe en face, enfin au plus proche sur le pont.
 */
export function proposeNeighbourCabins(anchorIds: readonly string[], count: number, available: Iterable<string>, catalog: readonly Cabin[]) {
  const byId = new Map(catalog.map(cabin => [cabin.id, cabin]));
  const anchors = anchorIds.map(id => byId.get(id)).filter((cabin): cabin is Cabin => !!cabin);
  const free = [...new Set(available)].map(id => byId.get(id)).filter((cabin): cabin is Cabin => !!cabin && !anchorIds.includes(cabin.id));
  const candidates = free.filter(cabin => anchors.some(anchor => neighbourRank(anchor, cabin) !== null))
    .sort((a, b) => Math.min(...anchors.map(anchor => neighbourRank(anchor, a) ?? 9)) - Math.min(...anchors.map(anchor => neighbourRank(anchor, b) ?? 9)) || a.id.localeCompare(b.id))
    .map(cabin => cabin.id);
  const picked: Cabin[] = [];
  if (!anchors.length || count < 1) return { proposal: [], candidates };
  while (picked.length < count) {
    const around = [...anchors, ...picked];
    let best: { cabin: Cabin; score: number; far: number } | null = null;
    for (const cabin of free) {
      if (picked.includes(cabin)) continue;
      const ranks = around.map(other => neighbourRank(other, cabin)).filter((rank): rank is NeighbourRank => rank !== null);
      // Hors voisinage direct : la cabine libre la plus proche sur le même pont.
      const sameDeck = cabin.deck === anchors[0]!.deck;
      const score = ranks.length ? Math.min(...ranks) : sameDeck ? 3 : 4;
      const far = Math.min(...anchors.map(anchor => distance(anchor, cabin)));
      if (!best || score < best.score || (score === best.score && (far < best.far - .01 || (Math.abs(far - best.far) <= .01 && cabin.id < best.cabin.id)))) best = { cabin, score, far };
    }
    if (!best) break;
    picked.push(best.cabin);
  }
  return { proposal: picked.map(cabin => cabin.id), candidates };
}

export interface DistributionMember {
  ref: string;
  /** Cabines à attribuer à ce dossier lors de cette validation. */
  quota: number;
  accessible: boolean;
  /** Le dossier a déjà une cabine adaptée (choisie par lui-même, fixe). */
  hasAccessibleCabin?: boolean;
  /** Types prévus au billet (hublot, PMR) : chaque cabine attribuée en reprend un. */
  types?: readonly { window: boolean; accessible: boolean }[];
}
export type Distribution = { ok: true; assignments: { ref: string; cabinIds: string[] }[] } | { ok: false; issue: string };

/**
 * Répartition automatique des cabines choisies par le capitaine : un dossier PMR reçoit
 * obligatoirement une cabine adaptée ; ensuite le capitaine puis les invités, par ordre
 * d'arrivée, reçoivent des cabines regroupées (au plus près de leur première cabine).
 */
export function distributeCabins(members: readonly DistributionMember[], chosenIds: readonly string[], catalog: readonly Cabin[]): Distribution {
  const byId = new Map(catalog.map(cabin => [cabin.id, cabin]));
  const pool = chosenIds.map(id => byId.get(id)).filter((cabin): cabin is Cabin => !!cabin)
    .sort((a, b) => a.deck - b.deck || a.y - b.y || a.x - b.x);
  if (pool.length !== chosenIds.length || new Set(chosenIds).size !== chosenIds.length) return { ok: false, issue: 'Choisissez des cabines connues, sans doublon.' };
  const total = members.reduce((sum, member) => sum + member.quota, 0);
  if (total !== pool.length) return { ok: false, issue: `Choisissez exactement ${total} cabine${total > 1 ? 's' : ''} pour le groupe.` };
  const assigned = new Map(members.map(member => [member.ref, [] as Cabin[]]));
  const take = (cabin: Cabin, ref: string) => { pool.splice(pool.indexOf(cabin), 1); assigned.get(ref)!.push(cabin); };
  const kind = (type: { window: boolean; accessible: boolean }) => `${type.accessible}:${type.window}`;
  const nearest = (mine: Cabin[], options: Cabin[]) => mine.length
    ? [...options].sort((a, b) => Math.min(...mine.map(cabin => (cabin.deck === a.deck ? 0 : 1e4) + distance(cabin, a))) - Math.min(...mine.map(cabin => (cabin.deck === b.deck ? 0 : 1e4) + distance(cabin, b))) || a.id.localeCompare(b.id))[0]
    : options[0];
  for (const member of members) {
    if (!member.types) continue;
    // Types du billet : les cabines PMR d'abord, puis au plus près des cabines déjà attribuées.
    for (const type of [...member.types].sort((a, b) => Number(b.accessible) - Number(a.accessible))) {
      const next = nearest(assigned.get(member.ref)!, pool.filter(cabin => kind(cabin) === kind(type)));
      if (!next) return { ok: false, issue: 'Les cabines choisies ne correspondent pas aux types prévus aux billets du groupe.' };
      take(next, member.ref);
    }
  }
  for (const member of members) {
    if (member.types || !member.accessible || member.hasAccessibleCabin || member.quota < 1) continue;
    const adapted = pool.find(cabin => cabin.accessible);
    if (!adapted) return { ok: false, issue: 'Une cabine adaptée (PMR) doit être choisie pour le dossier qui en a besoin.' };
    take(adapted, member.ref);
  }
  for (const member of members) {
    const mine = assigned.get(member.ref)!;
    while (mine.length < member.quota) {
      const next = nearest(mine, pool);
      if (!next) return { ok: false, issue: 'Répartition impossible : il manque des cabines.' };
      take(next, member.ref);
    }
  }
  return { ok: true, assignments: members.map(member => ({ ref: member.ref, cabinIds: assigned.get(member.ref)!.map(cabin => cabin.id) })) };
}
