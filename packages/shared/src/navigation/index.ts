import { edges, nodes } from '../boat';
import type { Route, RouteEdge, RouteNode } from '../models';

export function findRoute(from: string, to: string, options: { stepFree?: boolean; blockedEdges?: string[] } = {}, graph: { nodes: RouteNode[]; edges: RouteEdge[] } = { nodes, edges }): Route | null {
  const known = new Set(graph.nodes.map(n => n.id));
  if (!known.has(from) || !known.has(to)) return null;
  const pending = new Set(known);
  const distances = new Map<string, number>([[from, 0]]);
  const previous = new Map<string, { node: string; edge: RouteEdge }>();
  const blocked = new Set(options.blockedEdges);
  while (pending.size) {
    let current: string | undefined;
    let best = Infinity;
    for (const id of pending) { const distance = distances.get(id) ?? Infinity; if (distance < best) { best = distance; current = id; } }
    if (!current) break;
    pending.delete(current);
    if (current === to) break;
    for (const edge of graph.edges) {
      if (blocked.has(edge.id) || (options.stepFree && edge.stairs)) continue;
      const next = edge.from === current ? edge.to : edge.to === current ? edge.from : undefined;
      if (!next || !pending.has(next)) continue;
      const distance = best + edge.cost;
      if (distance < (distances.get(next) ?? Infinity)) { distances.set(next, distance); previous.set(next, { node: current, edge }); }
    }
  }
  if (!distances.has(to)) return null;
  const nodeIds = [to];
  const routeEdges: RouteEdge[] = [];
  let cursor = to;
  while (cursor !== from) {
    const step = previous.get(cursor);
    if (!step) return null;
    nodeIds.unshift(step.node); routeEdges.unshift(step.edge); cursor = step.node;
  }
  const instructions = [`Départ : ${graph.nodes.find(n => n.id === from)?.label}, pont ${graph.nodes.find(n => n.id === from)?.deck}.`];
  for (const edge of routeEdges) if (edge.label) instructions.push(edge.label);
  instructions.push(`Suivez le couloir jusqu’à ${graph.nodes.find(n => n.id === to)?.label.toLowerCase()}.`);
  return { nodeIds, edgeIds: routeEdges.map(e => e.id), cost: distances.get(to)!, instructions };
}
