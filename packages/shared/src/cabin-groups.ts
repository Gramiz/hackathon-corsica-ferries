import { edges, nodes, originNode } from './boat';
import { formatPrice, type Cabin, type Deck, type RouteEdge, type RouteNode } from './models';

export interface CabinGroupOptions {
  people: number; count: number; occupied: readonly string[];
  budgetCents?: number; accessibleRequired?: boolean; deck?: Deck;
  blockedEdges?: readonly string[]; origin?: string;
}
export interface CabinGroupProposal {
  id: string; title: string; cabinIds: string[]; deck: Deck;
  priceCents: number; capacity: number; reasons: string[];
}
type Graph = { nodes: readonly RouteNode[]; edges: readonly RouteEdge[] };

// Reuse shortest paths between corridor nodes. Leaf cabin doors share those
// searches, so hundreds of cabins do not require hundreds of full traversals.
function walkingDistances(graph: Graph, doorIds: Set<string>, options: CabinGroupOptions) {
  const known = new Set(graph.nodes.map(node => node.id));
  const blocked = new Set(options.blockedEdges);
  const adjacency = new Map<string, { to: string; cost: number }[]>();
  for (const edge of graph.edges) {
    if (blocked.has(edge.id) || (options.accessibleRequired && edge.stairs) || !known.has(edge.from) || !known.has(edge.to) || !Number.isFinite(edge.cost) || edge.cost < 0) continue;
    for (const [from,to] of [[edge.from,edge.to],[edge.to,edge.from]] as const) {
      if (!adjacency.has(from)) adjacency.set(from,[]);
      adjacency.get(from)!.push({ to,cost: edge.cost });
    }
  }
  const cache = new Map<string, Map<string,number>>();
  function from(source: string) {
    if (cache.has(source)) return cache.get(source)!;
    const distances = new Map<string,number>();
    if (known.has(source)) distances.set(source,0);
    const queue: { id: string; cost: number }[] = known.has(source) ? [{ id: source,cost: 0 }] : [];
    while (queue.length) {
      // The corridor graph is small; keep a sorted queue rather than introducing
      // a dependency. Each cabin leaf is reached at most once per source.
      queue.sort((a,b) => b.cost-a.cost);
      const current = queue.pop()!;
      if (current.cost !== distances.get(current.id)) continue;
      for (const edge of adjacency.get(current.id) ?? []) {
        if (doorIds.has(edge.to) && adjacency.get(edge.to)?.length === 1) continue;
        const cost = current.cost + edge.cost;
        if (cost < (distances.get(edge.to) ?? Infinity)) {
          distances.set(edge.to,cost); queue.push({ id: edge.to,cost });
        }
      }
    }
    cache.set(source,distances); return distances;
  }
  const attachments = new Map<string,{ node: string; cost: number }>();
  function attachment(id: string) {
    if (attachments.has(id)) return attachments.get(id)!;
    const links = adjacency.get(id);
    const result = doorIds.has(id) && links?.length === 1 ? { node: links[0]!.to,cost: links[0]!.cost } : { node: id,cost: 0 };
    attachments.set(id,result); return result;
  }
  return (a: string,b: string) => {
    if (a === b) return known.has(a) ? 0 : Infinity;
    const start = attachment(a); const end = attachment(b);
    return start.cost + (from(start.node).get(end.node) ?? Infinity) + end.cost;
  };
}

export function proposeCabinGroups(cabins: readonly Cabin[], options: CabinGroupOptions, graph: Graph = { nodes,edges }): CabinGroupProposal[] {
  if (!Number.isInteger(options.count) || options.count < 1 || options.count > 4 || !Number.isInteger(options.people) || options.people < 1 || options.people > 9 || (options.budgetCents !== undefined && (!Number.isSafeInteger(options.budgetCents) || options.budgetCents < 0))) return [];
  const occupied = new Set(options.occupied);
  const distance = walkingDistances(graph,new Set(cabins.map(cabin => cabin.doorNode)),options);
  const origin = options.origin ?? originNode;
  const available = cabins.filter(cabin => !occupied.has(cabin.id) && (!options.deck || cabin.deck === options.deck) && Number.isFinite(distance(origin,cabin.doorNode)));
  type Candidate = { cabins: Cabin[]; price: number; capacity: number; diameter: number; spread: number; windows: number };
  const candidates = new Map<string,Candidate>();
  const planar = (a: Cabin,b: Cabin) => Math.hypot(a.x-b.x,a.y-b.y);
  for (const anchor of available) {
    const neighbours = available.filter(cabin => cabin.deck === anchor.deck && cabin.id !== anchor.id)
      .map(cabin => ({ cabin,walk: distance(anchor.doorNode,cabin.doorNode),planar: planar(anchor,cabin) })).filter(item => Number.isFinite(item.walk));
    type Neighbour = typeof neighbours[number];
    const compact = (a: Neighbour,b: Neighbour) => a.walk-b.walk || a.planar-b.planar || a.cabin.priceCents-b.cabin.priceCents || a.cabin.id.localeCompare(b.cabin.id);
    const strategies = [compact,
      (a: Neighbour,b: Neighbour) => a.cabin.priceCents-b.cabin.priceCents || compact(a,b),
      (a: Neighbour,b: Neighbour) => Number(b.cabin.window)-Number(a.cabin.window) || compact(a,b),
      (a: Neighbour,b: Neighbour) => b.cabin.capacity-a.cabin.capacity || compact(a,b)];
    for (const compare of strategies) {
      const chosen = [anchor,...[...neighbours].sort(compare).slice(0,options.count-1).map(item => item.cabin)];
      if (chosen.length !== options.count) continue;
      if (options.accessibleRequired && !chosen.some(cabin => cabin.accessible)) continue;
      const price = chosen.reduce((sum,cabin) => sum+cabin.priceCents,0);
      const capacity = chosen.reduce((sum,cabin) => sum+cabin.capacity,0);
      if (capacity < options.people || (options.budgetCents !== undefined && price > options.budgetCents)) continue;
      const id = chosen.map(cabin => cabin.id).sort().join(':');
      if (candidates.has(id)) continue;
      let diameter = 0; let spread = 0;
      for (let i=0;i<chosen.length;i++) for (let j=i+1;j<chosen.length;j++) {
        diameter = Math.max(diameter,distance(chosen[i]!.doorNode,chosen[j]!.doorNode));
        spread = Math.max(spread,planar(chosen[i]!,chosen[j]!));
      }
      candidates.set(id,{ cabins: chosen,price,capacity,diameter,spread,windows: chosen.filter(cabin => cabin.window).length });
    }
  }
  const pool = [...candidates.values()];
  const compact = (a: Candidate,b: Candidate) => a.diameter-b.diameter || a.spread-b.spread || a.price-b.price || a.cabins[0]!.id.localeCompare(b.cabins[0]!.id);
  const profiles = [
    { title: 'Priorité à la proximité',compare: compact },
    { title: 'Priorité au budget',compare: (a: Candidate,b: Candidate) => a.price-b.price || compact(a,b) },
    { title: 'Autre combinaison',compare: (a: Candidate,b: Candidate) => b.windows-a.windows || compact(a,b) },
  ];
  const used = new Set<string>(); const result: CabinGroupProposal[] = [];
  for (const profile of profiles) {
    const next = [...pool].sort(profile.compare).find(item => !used.has(item.cabins.map(cabin => cabin.id).sort().join(':')));
    if (!next) continue;
    const id = next.cabins.map(cabin => cabin.id).sort().join(':'); used.add(id);
    result.push({ id,title: profile.title,cabinIds: next.cabins.map(cabin => cabin.id),deck: next.cabins[0]!.deck,priceCents: next.price,capacity: next.capacity,
      reasons: [`${options.count} cabine${options.count>1?'s':''} sur le pont ${next.cabins[0]!.deck}`,`${next.capacity} couchages pour ${options.people} voyageurs`,
        ...(options.budgetCents !== undefined ? [`Budget cabines respecté : ${formatPrice(next.price)}`] : []),
        ...(next.windows ? [`${next.windows} cabine${next.windows>1?'s':''} avec hublot`] : []),
        ...(options.accessibleRequired ? ['Au moins une cabine adaptée et trajet sans escalier dans le plan de démo'] : [])] });
  }
  return result;
}
