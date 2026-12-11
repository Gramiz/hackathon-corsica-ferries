import { cabins } from './boat';
import { garageDecks, garageRamps, type Rect } from './ship-garage';
import { shipDecks, type ShipDeckId } from './ship-layout';
import { deckRooms, partitions } from './ship-rooms';
import { stairCages } from './ship-stairs';
import type { Opening, Side, StairCage } from './ship-structure';
import { svgDecks, svgHull } from './svg-decks.generated';
import { walkGraph } from './walk-graph.generated';

// Trajets à pied réalistes : chaque pont est découpé en une grille de cases de 6 cm du modèle
// (≈ 28 cm), où murs, cloisons, cabines, locaux, cages d'escaliers et d'ascenseurs, caissons
// et rampes des garages sont infranchissables. Le passager ne change de pont que par une cage
// réelle (ship-stairs.ts), en sortant par sa porte. Le trajet minimise le temps : marche, montée
// ou descente des escaliers, attente et trajet de l'ascenseur.
// Repère : x le long du navire (positif vers l'avant), z en travers ; 1 m ≈ 0,2122 unité.

export const unitsPerMetre = 0.2122;
/** Vitesse de marche à bord (couloirs, roulis) : 1,1 m/s. */
export const walkingSpeed = 1.1;
/** Escalier : secondes par pont franchi. Ascenseur : attente, puis secondes par pont. */
export const stairSecondsPerDeck = 14;
export const liftWaitSeconds = 30;
export const liftSecondsPerDeck = 5;

export interface ModelPoint { x: number; z: number }
export const modelFromPlan = (x: number, y: number): ModelPoint => ({ x: x / 1000 * 32 - 16, z: (y - 90) / 180 * 5.8 });
const toPlan = (p: ModelPoint) => ({ x: (p.x + 16) / 32 * 1000, y: p.z / 5.8 * 180 + 90 });

const cell = 0.06;
const originX = -17.4; const originZ = -3.45;
const nx = Math.ceil((21.6 - originX) / cell); const nz = Math.ceil((3.45 - originZ) / cell);
const index = (i: number, j: number) => j * nx + i;
const colOf = (x: number) => Math.floor((x - originX) / cell);
const rowOf = (z: number) => Math.floor((z - originZ) / cell);
const centreOf = (k: number): ModelPoint => ({ x: originX + (k % nx + .5) * cell, z: originZ + (Math.floor(k / nx) + .5) * cell });

const appDecks = shipDecks.map(deck => deck.id);
const levelOf = (deck: ShipDeckId) => shipDecks.find(item => item.id === deck)!.level;

// ---------------------------------------------------------------------------------------------
// Grille d'un pont
interface Grid {
  deck: ShipDeckId;
  free: Uint8Array;
  /** Surcoût près des obstacles (on marche au milieu du couloir). */
  penalty: Float32Array;
  /** Composante connexe de chaque case libre (0 = bloquée). */
  component: Int32Array;
  /** Composantes assez grandes pour y marcher (couloirs, salons, plateformes) ; pas les recoins. */
  areas: Set<number>;
}

function fillRing(free: Uint8Array, ring: [number, number][], margin: number) {
  for (let j = 0; j < nz; j++) {
    const z = originZ + (j + .5) * cell; const xs: number[] = [];
    for (let k = 0; k < ring.length; k++) {
      const [ax, az] = ring[k]!; const [bx, bz] = ring[(k + 1) % ring.length]!;
      if ((az <= z && bz > z) || (bz <= z && az > z)) xs.push(ax + (z - az) / (bz - az) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let i = Math.max(0, colOf(xs[k]! + margin)); i <= Math.min(nx - 1, colOf(xs[k + 1]! - margin)); i++) free[index(i, j)] = 1;
    }
  }
  // Marge transversale : on reste à distance du bordé.
  const copy = free.slice();
  const reach = Math.ceil(margin / cell);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (!copy[index(i, j)]) continue;
    for (let d = 1; d <= reach; d++) if (!copy[index(i, Math.max(0, j - d))] || !copy[index(i, Math.min(nz - 1, j + d))]) { free[index(i, j)] = 0; break; }
  }
}
function fillRect(free: Uint8Array, r: Rect, value = 0) {
  const i0 = Math.max(0, colOf(r.x0)); const i1 = Math.min(nx - 1, colOf(r.x1 - 1e-6));
  const j0 = Math.max(0, rowOf(r.z0)); const j1 = Math.min(nz - 1, rowOf(r.z1 - 1e-6));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) free[index(i, j)] = value;
}
function segment(free: Uint8Array, a: ModelPoint, b: ModelPoint) {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (cell / 3)) + 1;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps; const i = colOf(a.x + (b.x - a.x) * t); const j = rowOf(a.z + (b.z - a.z) * t);
    if (i >= 0 && i < nx && j >= 0 && j < nz) free[index(i, j)] = 0;
  }
}
/** Mur sur un côté d'un rectangle, percé de ses ouvertures. */
function sideWall(free: Uint8Array, r: Rect, side: Side, doors: Opening[]) {
  const along = side === 'port' || side === 'starboard';
  const at = side === 'port' ? r.z0 : side === 'starboard' ? r.z1 : side === 'aft' ? r.x0 : r.x1;
  const [from, to] = along ? [r.x0, r.x1] : [r.z0, r.z1];
  const cuts = doors.filter(door => door.side === side).map(door => [door.at - door.width / 2, door.at + door.width / 2] as const).sort((a, b) => a[0] - b[0]);
  let start = from;
  const draw = (a: number, b: number) => { if (b > a) segment(free, along ? { x: a, z: at } : { x: at, z: a }, along ? { x: b, z: at } : { x: at, z: b }); };
  for (const [a, b] of cuts) { draw(start, Math.min(a, to)); start = Math.max(start, b); }
  draw(start, to);
}
// Cabines des plans SVG (ponts 7 et 8) : même choix d'orientation que le modèle 3D.
function svgCabinRects(deck: ShipDeckId): Rect[] {
  const plan = svgDecks[deck]; if (!plan) return [];
  const at = (x: number, z: number, w: number, d: number): Rect => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
  const make = (swap: boolean) => plan.cabins.map(c => at(c.x, c.z, swap ? c.w : c.h, swap ? c.h : c.w));
  const overlaps = (a: Rect, b: Rect) => a.x0 < b.x1 - .03 && b.x0 < a.x1 - .03 && a.z0 < b.z1 - .03 && b.z0 < a.z1 - .03;
  const clashes = (rects: Rect[]) => rects.reduce((sum, a, i) => sum + rects.slice(i + 1).filter(b => overlaps(a, b)).length, 0);
  const plain = make(false); const swapped = make(true);
  return clashes(swapped) < clashes(plain) ? swapped : plain;
}
/** Cabines réservables des ponts 4 à 8 (plan 2D) dans le repère du modèle. */
function planCabinRects(level: number): Rect[] {
  return cabins.filter(cabin => cabin.deck === level).map(cabin => {
    const a = modelFromPlan(cabin.x, cabin.y); const b = modelFromPlan(cabin.x + cabin.width, cabin.y + cabin.height);
    return { x0: a.x, x1: b.x, z0: a.z, z1: b.z };
  });
}

/** Obstacles d'un pont (aussi dessinés sur le plan 2D du guidage). */
export interface DeckLayout {
  outline: [number, number][];
  cabins: Rect[];
  rooms: (Rect & { id: string; kind: string; label?: string; doors: Opening[] })[];
  cages: StairCage[];
  partitions: { x0: number; z0: number; x1: number; z1: number }[];
  blocks: Rect[];
  floor?: Rect[];
}
export function deckLayout(deck: ShipDeckId): DeckLayout {
  const level = levelOf(deck);
  const garage = garageDecks.find(item => item.deck === deck);
  const outline = level < 4 ? svgHull : (svgDecks[deck]?.outline ?? svgDecks['11']!.outline);
  const pillars = (garage?.pillars ?? []).map(([x, z]) => ({ x0: x - .05, x1: x + .05, z0: z - .05, z1: z + .05 }));
  return {
    outline,
    cabins: level >= 4 && level <= 8 ? planCabinRects(level) : svgCabinRects(deck),
    rooms: deckRooms.filter(room => room.deck === deck),
    cages: stairCages.filter(cage => cage.deck === deck),
    partitions: partitions.filter(item => item.deck === deck),
    blocks: [...(garage?.casings ?? []), ...pillars, ...garageRamps.filter(ramp => ramp.from === deck || ramp.to === deck)],
    floor: garage?.floor,
  };
}

const grids = new Map<ShipDeckId, Grid>();
function gridOf(deck: ShipDeckId): Grid {
  const cached = grids.get(deck); if (cached) return cached;
  const layout = deckLayout(deck);
  const free = new Uint8Array(nx * nz);
  fillRing(free, layout.outline, levelOf(deck) < 4 ? .3 : .1);
  if (layout.floor) {
    // Garage à plateformes : on ne marche que sur les plateformes.
    const keep = new Uint8Array(nx * nz); for (const r of layout.floor) fillRect(keep, r, 1);
    for (let k = 0; k < free.length; k++) free[k] = free[k]! & keep[k]!;
  }
  for (const r of layout.cabins) fillRect(free, { x0: r.x0 + .01, x1: r.x1 - .01, z0: r.z0 + .01, z1: r.z1 - .01 });
  for (const r of layout.blocks) fillRect(free, r);
  for (const room of layout.rooms) {
    if (room.kind === 'casing') { fillRect(free, room); continue; }
    if (room.kind === 'lobby' || room.kind === 'open-deck') continue;
    for (const side of ['port', 'starboard', 'aft', 'fore'] as Side[]) sideWall(free, room, side, room.doors);
  }
  for (const part of layout.partitions) segment(free, { x: part.x0, z: part.z0 }, { x: part.x1, z: part.z1 });
  for (const cage of layout.cages) fillRect(free, cage);
  // Distance aux obstacles (en cases) → surcoût de marche le long des murs.
  const distance = new Uint8Array(nx * nz).fill(255); const queue: number[] = [];
  for (let k = 0; k < free.length; k++) if (!free[k]) { distance[k] = 0; queue.push(k); }
  for (let head = 0; head < queue.length; head++) {
    const k = queue[head]!; const d = distance[k]!; if (d >= 3) continue;
    const i = k % nx; const j = (k - i) / nx;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const a = i + di; const b = j + dj; if (a < 0 || a >= nx || b < 0 || b >= nz) continue;
      const n = index(a, b); if (distance[n]! > d + 1) { distance[n] = d + 1; queue.push(n); }
    }
  }
  const penalty = new Float32Array(nx * nz);
  for (let k = 0; k < free.length; k++) penalty[k] = distance[k] === 1 ? .8 : distance[k] === 2 ? .3 : 0;
  // Composantes connexes : un point est toujours rattaché à la zone principale du pont.
  const component = new Int32Array(nx * nz); let count = 0; const areas = new Set<number>();
  for (let k = 0; k < free.length; k++) {
    if (!free[k] || component[k]) continue;
    count++; let size = 0; const stack = [k]; component[k] = count;
    while (stack.length) {
      const c = stack.pop()!; size++; const i = c % nx; const j = (c - i) / nx;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const a = i + di; const b = j + dj; if (a < 0 || a >= nx || b < 0 || b >= nz) continue;
        const n = index(a, b); if (free[n] && !component[n]) { component[n] = count; stack.push(n); }
      }
    }
    if (size >= 300) areas.add(count);
  }
  const grid = { deck, free, penalty, component, areas };
  grids.set(deck, grid);
  return grid;
}

/** Case libre d'une zone de circulation la plus proche d'un point (sortie d'une cabine, porte d'une cage…). */
function snap(grid: Grid, p: ModelPoint): number | null {
  const i0 = Math.min(nx - 1, Math.max(0, colOf(p.x))); const j0 = Math.min(nz - 1, Math.max(0, rowOf(p.z)));
  for (let r = 0; r < 40; r++) {
    let best = -1; let bestD = Infinity;
    for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) {
      if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) !== r || i < 0 || i >= nx || j < 0 || j >= nz) continue;
      const k = index(i, j); if (!grid.areas.has(grid.component[k]!)) continue;
      const c = centreOf(k); const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < bestD) { bestD = d; best = k; }
    }
    if (best >= 0) return best;
  }
  return null;
}

// ---------------------------------------------------------------------------------------------
// Recherche dans la grille (Dijkstra / A*, 8 directions sans couper les angles)
class Heap {
  keys: number[] = []; values: number[] = [];
  get size() { return this.keys.length; }
  push(value: number, key: number) {
    const keys = this.keys; const values = this.values; let i = keys.length; keys.push(key); values.push(value);
    while (i > 0) { const p = (i - 1) >> 1; if (keys[p]! <= key) break; keys[i] = keys[p]!; values[i] = values[p]!; i = p; }
    keys[i] = key; values[i] = value;
  }
  pop(): number {
    const keys = this.keys; const values = this.values; const top = values[0]!;
    const key = keys.pop()!; const value = values.pop()!;
    if (keys.length) {
      let i = 0; const n = keys.length;
      for (;;) { const l = 2 * i + 1; if (l >= n) break; const r = l + 1; const c = r < n && keys[r]! < keys[l]! ? r : l; if (keys[c]! >= key) break; keys[i] = keys[c]!; values[i] = values[c]!; i = c; }
      keys[i] = key; values[i] = value;
    }
    return top;
  }
}
// Les huit voisins : quatre droits puis quatre diagonales.
const stepI = [1, -1, 0, 0, 1, 1, -1, -1]; const stepJ = [0, 0, 1, -1, 1, -1, 1, -1];
const stepCost = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2];
/**
 * Distances (en cases, pondérées) depuis `source` ; s'arrête quand tous les `targets` sont atteints.
 * Boucle volontairement à plat : l'iPhone exécute ce code sans compilation à la volée.
 */
function search(grid: Grid, source: number, targets: number[], goal?: number) {
  const size = nx * nz; const free = grid.free; const penalty = grid.penalty;
  const dist = new Float64Array(size).fill(Infinity); const prev = new Int32Array(size).fill(-1);
  const wanted = new Uint8Array(size); let left = 0;
  for (const target of targets) if (!wanted[target]) { wanted[target] = 1; left++; }
  const heap = new Heap();
  const gi = goal !== undefined ? goal % nx : 0; const gj = goal !== undefined ? (goal - gi) / nx : 0;
  const diagonal = Math.SQRT2 - 1;
  dist[source] = 0; heap.push(source, 0);
  const done = new Uint8Array(size);
  while (heap.size && left) {
    const k = heap.pop(); if (done[k]) continue; done[k] = 1;
    if (wanted[k]) { wanted[k] = 0; left--; }
    const i = k % nx; const row = k - i; const base = dist[k]!;
    for (let m = 0; m < 8; m++) {
      const a = i + stepI[m]!; if (a < 0 || a >= nx) continue;
      const nextRow = row + stepJ[m]! * nx; if (nextRow < 0 || nextRow >= size) continue;
      const n = nextRow + a; if (!free[n] || done[n]) continue;
      // Pas de diagonale qui coupe un angle.
      if (m > 3 && (!free[row + a] || !free[nextRow + i])) continue;
      const cost = base + stepCost[m]! * (1 + penalty[n]!);
      if (cost >= dist[n]!) continue;
      dist[n] = cost; prev[n] = k;
      let estimate = 0;
      if (goal !== undefined) {
        const dx = a > gi ? a - gi : gi - a; const j = nextRow / nx; const dy = j > gj ? j - gj : gj - j;
        estimate = (dx > dy ? dx : dy) + diagonal * (dx > dy ? dy : dx);
      }
      heap.push(n, cost + estimate);
    }
  }
  return { dist, prev };
}
/** Ligne de vue entre deux cases (pour lisser le tracé en lignes droites). */
function visible(grid: Grid, a: number, b: number) {
  const p = centreOf(a); const q = centreOf(b);
  const steps = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / (cell / 4));
  for (let s = 1; s < steps; s++) {
    const t = s / steps; const i = colOf(p.x + (q.x - p.x) * t); const j = rowOf(p.z + (q.z - p.z) * t);
    const k = index(i, j); if (!grid.free[k] || grid.penalty[k]! > .5) return false;
  }
  return true;
}
function pathCells(grid: Grid, from: number, to: number): ModelPoint[] {
  if (from === to) return [centreOf(from)];
  const { prev } = search(grid, from, [to], to);
  const cells: number[] = []; for (let k = to; k !== -1; k = prev[k]!) { cells.push(k); if (k === from) break; }
  cells.reverse();
  if (cells[0] !== from) return [centreOf(from), centreOf(to)];
  // Lissage en déplacements absolus : uniquement des segments horizontaux ou verticaux (angles à 90°).
  // Depuis chaque angle, on va le plus loin possible par un segment droit ou un « L » dégagé.
  const col = (k: number) => k % nx; const row = (k: number) => (k - k % nx) / nx;
  /** Coin du « L » reliant a à b (ou b lui-même s'ils sont alignés) ; null si le passage est obstrué. */
  const elbow = (a: number, b: number, preferX: boolean): number | null => {
    if (col(a) === col(b) || row(a) === row(b)) return visible(grid, a, b) ? b : null;
    const corners = [index(col(b), row(a)), index(col(a), row(b))]; // d'abord en x, puis d'abord en z
    if (!preferX) corners.reverse();
    for (const c of corners) if (grid.free[c] && visible(grid, a, c) && visible(grid, c, b)) return c;
    return null;
  };
  const kept = [cells[0]!]; let anchor = 0; let alongX = true;
  while (anchor < cells.length - 1) {
    const a = cells[anchor]!;
    let reach = anchor + 1; let corner = elbow(a, cells[reach]!, alongX);
    if (corner === null) {
      // Pas en diagonale entre deux cases voisines : on passe par celle des deux cases d'angle qui est libre.
      const b = cells[reach]!; const c = index(col(b), row(a));
      corner = col(a) === col(b) || row(a) === row(b) ? b : grid.free[c] ? c : index(col(a), row(b));
    }
    for (let i = anchor + 2; i < cells.length; i++) {
      const c = elbow(a, cells[i]!, alongX); if (c === null) break;
      reach = i; corner = c;
    }
    const b = cells[reach]!;
    if (corner !== b) { kept.push(corner); alongX = row(corner) === row(b); } else alongX = row(a) === row(b);
    kept.push(b); anchor = reach;
  }
  // Points alignés consécutifs fusionnés.
  const merged = kept.filter((k, i) => {
    if (i === 0 || i === kept.length - 1) return true;
    const p = kept[i - 1]!; const n = kept[i + 1]!;
    return !((col(p) === col(k) && col(k) === col(n)) || (row(p) === row(k) && row(k) === row(n)));
  });
  return merged.map(centreOf);
}
const length = (points: ModelPoint[]) => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i]!.x, p.z - points[i]!.z), 0);

// ---------------------------------------------------------------------------------------------
// Paliers : sortie de chaque cage, sur chaque pont qu'elle dessert
export interface Landing { id: string; shaft: string; deck: ShipDeckId; kind: 'stairs' | 'lift'; label: string; cell: number; point: ModelPoint }
export const doorPoint = (cage: StairCage): ModelPoint => {
  const door = cage.doors[0] ?? { side: 'aft' as Side, at: cage.kind === 'lift' ? (cage.z0 + cage.z1) / 2 : (cage.z0 + cage.z1) / 2, width: .3 };
  const out = .1;
  if (door.side === 'port') return { x: door.at, z: cage.z0 - out };
  if (door.side === 'starboard') return { x: door.at, z: cage.z1 + out };
  if (door.side === 'aft') return { x: cage.x0 - out, z: door.at };
  return { x: cage.x1 + out, z: door.at };
};
const landingOf = (cage: StairCage, cell: number): Landing => ({ id: cage.id, shaft: cage.shaft, deck: cage.deck, kind: cage.kind, label: cage.label ?? (cage.kind === 'lift' ? 'Ascenseur' : 'Escalier'), cell, point: centreOf(cell) });
let landingCache: Landing[] | null = null;
export function landings(): Landing[] {
  if (landingCache) return landingCache;
  const cages = new Map(stairCages.map(cage => [cage.id, cage]));
  landingCache = walkGraph.landings.map(([id, cell]) => landingOf(cages.get(id)!, cell));
  return landingCache;
}

const landingWalkCache = new Map<string, Map<string, number>>();
/** Temps de marche (s) d'un palier vers les autres paliers du même pont. */
function landingWalks(landing: Landing) {
  let result = landingWalkCache.get(landing.id);
  if (!result) { result = new Map(walkGraph.walks[landing.id]); landingWalkCache.set(landing.id, result); }
  return result;
}
/** Recalcule la table depuis la géométrie (script de génération et test seulement : lent sur téléphone). */
export function computeWalkGraph() {
  const found = stairCages.flatMap(cage => {
    const k = snap(gridOf(cage.deck), doorPoint(cage));
    return k === null ? [] : [landingOf(cage, k)];
  });
  const walks: Record<string, [string, number][]> = {};
  for (const landing of found) {
    const others = found.filter(other => other.deck === landing.deck && other.id !== landing.id);
    const { dist } = search(gridOf(landing.deck), landing.cell, others.map(other => other.cell));
    walks[landing.id] = others.filter(other => Number.isFinite(dist[other.cell]!)).map(other => [other.id, dist[other.cell]! * (cell / unitsPerMetre) / walkingSpeed]);
  }
  return { landings: found.map(landing => [landing.id, landing.cell] as [string, number]), walks };
}
/** Prépare les grilles des ponts à paliers (à lancer quand l'appareil est libre). */
export function warmWalkGraph() { for (const landing of landings()) gridOf(landing.deck); }

// ---------------------------------------------------------------------------------------------
// Trajet complet
export interface WalkEnd { deck: ShipDeckId; point: ModelPoint }
export interface WalkLeg {
  deck: ShipDeckId;
  /** Tracé sur ce pont, en coordonnées du plan 2D. */
  points: { x: number; y: number }[];
  metres: number;
  seconds: number;
  /** Changement de pont qui termine le tronçon. */
  transfer: { kind: 'stairs' | 'lift'; shaft: string; label: string; to: ShipDeckId; decks: number; seconds: number } | null;
}
export interface WalkRoute { legs: WalkLeg[]; metres: number; seconds: number }

/** Bases des liaisons d'incidents (ex. « lift-forward-4-5 ») → cages concernées. */
const blockedShafts = (blocked: string[]) => {
  const bases = blocked.map(id => id.replace(/-\d+(C)?-\d+(C)?$/, ''));
  return (shaft: string) => bases.some(base => shaft === base || shaft.startsWith(`${base}-`));
};

export function walkRoute(start: WalkEnd, end: WalkEnd, options: { stepFree?: boolean; blockedEdges?: string[] } = {}): WalkRoute | null {
  const startGrid = gridOf(start.deck); const endGrid = gridOf(end.deck);
  const s = snap(startGrid, start.point); const g = snap(endGrid, end.point);
  if (s === null || g === null) return null;
  const isBlocked = blockedShafts(options.blockedEdges ?? []);
  const usable = landings().filter(landing => !isBlocked(landing.shaft) && !(options.stepFree && landing.kind === 'stairs'));
  // Nœuds abstraits : départ, arrivée et paliers. Marche : distances calculées dans la grille.
  type Node = { key: string; deck: ShipDeckId; cell: number; landing?: Landing };
  const nodes: Node[] = [{ key: 'S', deck: start.deck, cell: s }, { key: 'G', deck: end.deck, cell: g }, ...usable.map(landing => ({ key: landing.id, deck: landing.deck, cell: landing.cell, landing }))];
  const byKey = new Map(nodes.map(node => [node.key, node]));
  const cellsToMetres = cell / unitsPerMetre;
  // Marche depuis le départ ou entre paliers (gardée en cache : les paliers ne bougent pas).
  const fromStart = (() => {
    const targets = nodes.filter(other => other.deck === start.deck && other.key !== 'S');
    const { dist } = search(startGrid, s, targets.map(other => other.cell));
    return new Map(targets.filter(other => Number.isFinite(dist[other.cell]!)).map(other => [other.key, dist[other.cell]! * cellsToMetres / walkingSpeed]));
  })();
  const toGoal = (() => {
    const sources = nodes.filter(other => other.deck === end.deck && other.key !== 'G' && other.key !== 'S');
    const { dist } = search(endGrid, g, sources.map(other => other.cell));
    return new Map(sources.filter(other => Number.isFinite(dist[other.cell]!)).map(other => [other.key, dist[other.cell]! * cellsToMetres / walkingSpeed]));
  })();
  const walks = (node: Node) => {
    if (node.key === 'S') return fromStart;
    const result = new Map<string, number>();
    for (const [key, cost] of landingWalks(node.landing!)) if (byKey.has(key)) result.set(key, cost);
    const goal = toGoal.get(node.key); if (goal !== undefined) result.set('G', goal);
    return result;
  };
  const shaftDecks = new Map<string, ShipDeckId[]>();
  for (const landing of usable) shaftDecks.set(landing.shaft, [...(shaftDecks.get(landing.shaft) ?? []), landing.deck]);
  const ride = (landing: Landing, to: ShipDeckId) => {
    const decks = Math.abs(appDecks.indexOf(to) - appDecks.indexOf(landing.deck));
    return landing.kind === 'lift' ? liftWaitSeconds + liftSecondsPerDeck * decks : stairSecondsPerDeck * decks;
  };
  // Dijkstra sur les nœuds abstraits (temps en secondes).
  const time = new Map<string, number>([['S', 0]]); const back = new Map<string, { from: string; ride: boolean }>(); const settled = new Set<string>();
  for (;;) {
    let current: string | null = null; let best = Infinity;
    for (const [key, value] of time) if (!settled.has(key) && value < best) { best = value; current = key; }
    if (!current || current === 'G') break;
    settled.add(current); const node = byKey.get(current)!;
    const relax = (key: string, cost: number, viaRide: boolean) => {
      const value = best + cost; if (value < (time.get(key) ?? Infinity)) { time.set(key, value); back.set(key, { from: current!, ride: viaRide }); }
    };
    for (const [key, cost] of walks(node)) relax(key, cost, false);
    // Arrivé par une cage, on ne reprend pas la même tout de suite (pas d'aller-retour).
    if (node.landing && !back.get(current)?.ride) {
      const landing = node.landing;
      for (const deck of shaftDecks.get(landing.shaft) ?? []) {
        if (deck === landing.deck) continue;
        // Petite pénalité par changement de pont : on préfère un seul escalier à deux enchaînés.
        relax(`${landing.shaft}-${deck}`, ride(landing, deck) + 20, true);
      }
    }
  }
  if (!Number.isFinite(time.get('G') ?? Infinity)) return null;
  // Reconstitution : tronçons à pied par pont, séparés par les escaliers ou ascenseurs.
  const chain: string[] = []; for (let key: string | undefined = 'G'; key; key = back.get(key)?.from) chain.unshift(key);
  const legs: WalkLeg[] = []; let walk: ModelPoint[] = []; let deck = start.deck; let walkSeconds = 0;
  for (let i = 1; i < chain.length; i++) {
    const a = byKey.get(chain[i - 1]!)!; const b = byKey.get(chain[i]!)!;
    if (back.get(b.key)!.ride) {
      const landing = a.landing!; const decks = Math.abs(appDecks.indexOf(b.deck) - appDecks.indexOf(a.deck));
      const points = walk.length ? walk : [centreOf(a.cell)];
      const metres = length(points) / unitsPerMetre;
      legs.push({ deck, points: points.map(toPlan), metres, seconds: metres / walkingSpeed, transfer: { kind: landing.kind, shaft: landing.shaft, label: landing.label, to: b.deck, decks, seconds: ride(landing, b.deck) } });
      walk = []; deck = b.deck; walkSeconds = 0;
    } else {
      const piece = pathCells(gridOf(a.deck), a.cell, b.cell);
      walk = walk.length ? [...walk, ...piece.slice(1)] : piece;
      walkSeconds += 0;
    }
  }
  const finalPoints = walk.length ? walk : [centreOf(g)];
  const finalMetres = length(finalPoints) / unitsPerMetre;
  legs.push({ deck, points: finalPoints.map(toPlan), metres: finalMetres, seconds: finalMetres / walkingSpeed, transfer: null });
  const metres = legs.reduce((sum, leg) => sum + leg.metres, 0);
  const seconds = legs.reduce((sum, leg) => sum + leg.seconds + (leg.transfer?.seconds ?? 0), 0);
  return { legs, metres, seconds };
}

/** Vrai si le point (repère du modèle) est une case où l'on peut marcher sur ce pont. */
export function walkable(deck: ShipDeckId, p: ModelPoint) {
  const i = colOf(p.x); const j = rowOf(p.z);
  return i >= 0 && i < nx && j >= 0 && j < nz && gridOf(deck).free[index(i, j)] === 1;
}
