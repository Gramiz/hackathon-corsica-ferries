// Géographie du widget « Votre trajet » : ports, routes maritimes et côtes simplifiées
// (longitude, latitude), distance et avancement de la traversée.
import type { Sailing } from '@corsica/shared';
import { crossingWindow } from '../weather/marine-weather';

export type LonLat = [number, number];

export const ports: Record<string, LonLat> = {
  Toulon: [5.93, 43.1], Nice: [7.285, 43.695], Bastia: [9.452, 42.7], Ajaccio: [8.742, 41.918], 'L’Île-Rousse': [8.938, 42.638],
};

// Points de passage entre un port du continent et un port corse (sens continent → Corse).
// Vers Bastia, le navire contourne le cap Corse par le nord.
const lanes: Record<string, LonLat[]> = {
  'Toulon|Bastia': [[5.97, 43.04], [6.15, 42.93], [7.4, 43.04], [8.6, 43.12], [9.3, 43.1], [9.56, 42.96], [9.56, 42.8]],
  'Toulon|Ajaccio': [[5.97, 43.04], [6.15, 42.93], [7.0, 42.55], [8.15, 42.0], [8.45, 41.82], [8.66, 41.85]],
  'Toulon|L’Île-Rousse': [[5.97, 43.04], [6.15, 42.93], [7.6, 42.86], [8.8, 42.7]],
  'Nice|Bastia': [[7.45, 43.56], [8.6, 43.2], [9.3, 43.1], [9.56, 42.96], [9.56, 42.8]],
  'Nice|Ajaccio': [[7.4, 43.5], [8.05, 42.6], [8.35, 42.08], [8.45, 41.82], [8.66, 41.85]],
  'Nice|L’Île-Rousse': [[7.45, 43.5], [8.7, 42.75]],
};

// Côtes (tracé simplifié d'après la carte, ~2 km de précision) : continent de la Camargue
// à la Toscane, Corse (cap Corse, golfes de l'ouest, Bonifacio), nord de la Sardaigne, îles.
const outlines: { name: string; label?: LonLat; points: LonLat[] }[] = [
  { name: 'FRANCE', label: [6.35, 43.72], points: [
    [3.8, 43.45], [4.2, 43.46], [4.45, 43.44], [4.6, 43.36], [4.85, 43.36], [5.0, 43.39], [5.05, 43.33], [5.25, 43.33],
    [5.36, 43.3], [5.36, 43.22], [5.45, 43.21], [5.54, 43.21], [5.62, 43.17], [5.7, 43.15], [5.76, 43.12], [5.81, 43.07],
    [5.86, 43.04], [5.89, 43.09], [5.93, 43.115], [5.98, 43.1], [6.03, 43.1], [6.08, 43.06], [6.12, 43.03], [6.15, 43.06],
    [6.2, 43.11], [6.3, 43.12], [6.37, 43.14], [6.48, 43.15], [6.58, 43.17], [6.66, 43.2], [6.67, 43.26], [6.62, 43.27],
    [6.6, 43.31], [6.7, 43.34], [6.75, 43.41], [6.86, 43.42], [6.92, 43.47], [6.95, 43.53], [7.02, 43.55], [7.07, 43.57],
    [7.12, 43.55], [7.14, 43.59], [7.2, 43.65], [7.285, 43.695], [7.32, 43.7], [7.33, 43.67], [7.36, 43.72], [7.42, 43.73],
    [7.5, 43.78], [7.65, 43.78], [7.78, 43.82], [7.93, 43.85], [8.03, 43.88], [8.14, 43.95], [8.22, 44.03], [8.3, 44.13],
    [8.42, 44.26], [8.55, 44.34], [8.75, 44.42], [8.93, 44.41], [9.05, 44.38], [9.18, 44.33], [9.21, 44.3], [9.25, 44.33],
    [9.39, 44.27], [9.53, 44.2], [9.68, 44.12], [9.83, 44.07], [9.95, 44.05], [10.07, 43.98], [10.2, 43.92], [10.26, 43.82],
    [10.29, 43.67], [10.3, 43.55], [10.37, 43.45], [10.45, 43.32], [10.5, 43.18], [10.53, 43.05], [10.5, 42.95], [10.56, 42.93],
    [10.7, 42.94], [10.77, 42.9], [10.77, 42.82], [10.88, 42.75], [11.0, 42.68], [11.1, 42.57], [11.13, 42.44], [11.2, 42.4],
    [11.35, 42.4], [11.6, 42.3], [11.6, 45.2], [3.8, 45.2],
  ] },
  { name: 'CORSE', label: [9.05, 42.2], points: [
    [9.4, 43.01], [9.43, 43.0], [9.45, 42.97], [9.47, 42.92], [9.48, 42.84], [9.49, 42.78], [9.46, 42.73], [9.452, 42.7],
    [9.46, 42.66], [9.48, 42.6], [9.51, 42.5], [9.53, 42.4], [9.55, 42.3], [9.56, 42.2], [9.55, 42.1], [9.5, 42.02],
    [9.43, 41.93], [9.4, 41.85], [9.38, 41.76], [9.36, 41.7], [9.33, 41.65], [9.29, 41.6], [9.34, 41.58], [9.3, 41.52],
    [9.28, 41.46], [9.23, 41.38], [9.17, 41.39], [9.1, 41.4], [9.04, 41.46], [8.96, 41.48], [8.9, 41.52], [8.83, 41.55],
    [8.79, 41.63], [8.88, 41.66], [8.92, 41.68], [8.85, 41.71], [8.78, 41.71], [8.68, 41.73], [8.66, 41.76], [8.72, 41.84],
    [8.79, 41.88], [8.77, 41.92], [8.742, 41.918], [8.68, 41.9], [8.6, 41.88], [8.62, 41.95], [8.67, 42.0], [8.73, 42.06],
    [8.7, 42.11], [8.62, 42.12], [8.58, 42.15], [8.57, 42.23], [8.64, 42.25], [8.69, 42.27], [8.62, 42.33], [8.55, 42.38],
    [8.6, 42.42], [8.65, 42.46], [8.68, 42.52], [8.72, 42.58], [8.76, 42.57], [8.82, 42.6], [8.88, 42.62], [8.938, 42.638],
    [9.01, 42.66], [9.1, 42.71], [9.2, 42.73], [9.28, 42.68], [9.32, 42.72], [9.34, 42.8], [9.35, 42.88], [9.34, 42.96],
    [9.37, 43.0],
  ] },
  { name: 'SARDAIGNE', points: [
    [8.1, 40.0], [8.38, 40.35], [8.4, 40.5], [8.31, 40.58], [8.16, 40.57], [8.15, 40.7], [8.18, 40.8], [8.22, 40.9],
    [8.21, 41.06], [8.28, 41.08], [8.32, 40.97], [8.4, 40.84], [8.55, 40.83], [8.71, 40.92], [8.8, 40.94], [8.88, 41.02],
    [9.0, 41.1], [9.1, 41.15], [9.16, 41.24], [9.24, 41.25], [9.3, 41.2], [9.38, 41.19], [9.45, 41.17], [9.52, 41.13],
    [9.58, 41.02], [9.55, 40.92], [9.65, 40.87], [9.73, 40.83], [9.68, 40.72], [9.78, 40.57], [9.73, 40.35], [9.68, 40.0],
  ] },
  { name: 'LA MADDALENA', points: [[9.37, 41.22], [9.41, 41.25], [9.45, 41.23], [9.42, 41.2]] },
  { name: 'ELBE', points: [
    [10.1, 42.77], [10.17, 42.81], [10.27, 42.82], [10.33, 42.8], [10.42, 42.87], [10.44, 42.79], [10.42, 42.73],
    [10.33, 42.72], [10.24, 42.74], [10.14, 42.73],
  ] },
  { name: 'CAPRAIA', points: [[9.8, 43.02], [9.82, 43.06], [9.84, 43.05], [9.84, 43.01]] },
  { name: 'PORQUEROLLES', points: [[6.15, 43.0], [6.2, 43.01], [6.26, 43.0], [6.22, 42.985], [6.17, 42.985]] },
];

/** Lissage de Chaikin (contour fermé) : coupe chaque angle, pour des côtes arrondies. */
function rounded(points: LonLat[], passes = 3): LonLat[] {
  let ring = points;
  for (let pass = 0; pass < passes; pass++) {
    const next: LonLat[] = [];
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length]!;
      next.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]);
    });
    ring = next;
  }
  return ring;
}
export const coasts = outlines.map(coast => ({ ...coast, points: rounded(coast.points) }));

function catmullRom(points: LonLat[], perSegment = 24): LonLat[] {
  if (points.length < 3) return points;
  const out: LonLat[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]!, p1 = points[i]!, p2 = points[i + 1]!, p3 = points[Math.min(points.length - 1, i + 2)]!;
    for (let s = 0; s < perSegment; s++) {
      const t = s / perSegment, t2 = t * t, t3 = t2 * t;
      const at = (k: 0 | 1) => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3);
      out.push([at(0), at(1)]);
    }
  }
  out.push(points[points.length - 1]!);
  return out;
}

/** Route lissée de la traversée, du port de départ au port d'arrivée. */
export function routeOf(sailing: Pick<Sailing, 'departure' | 'arrival'>) {
  const from = ports[sailing.departure] ?? ports.Toulon!;
  const to = ports[sailing.arrival] ?? ports.Bastia!;
  const direct = lanes[`${sailing.departure}|${sailing.arrival}`];
  const reverse = lanes[`${sailing.arrival}|${sailing.departure}`];
  const middle = direct ?? (reverse ? [...reverse].reverse() : []);
  return { from, to, points: catmullRom([from, ...middle, to]) };
}

const toRad = (deg: number) => deg * Math.PI / 180;
/** Distance orthodromique en milles nautiques. */
export function nauticalMiles(a: LonLat, b: LonLat) {
  const dLat = toRad(b[1] - a[1]), dLon = toRad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * 3440.065 * Math.asin(Math.sqrt(h));
}
export function routeLength(points: LonLat[]) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += nauticalMiles(points[i - 1]!, points[i]!);
  return total;
}

export type CrossingPhase = 'before' | 'sea' | 'arrived';
/** Début et fin de la traversée (heure locale du navigateur) et avancement à l'instant `now`. */
export function crossingTimes(sailing: Pick<Sailing, 'date' | 'departureTime' | 'arrivalTime'>, now = Date.now()) {
  const window = crossingWindow(sailing);
  const start = new Date(`${window.start}:00`).getTime();
  const end = new Date(`${window.end}:00`).getTime();
  const phase: CrossingPhase = now < start ? 'before' : now >= end ? 'arrived' : 'sea';
  const progress = phase === 'before' ? 0 : phase === 'arrived' ? 1 : (now - start) / (end - start);
  return { start, end, phase, progress };
}

/** « dans 8 jours », « dans 5 h », « dans 20 min ». */
export function untilLabel(ms: number) {
  const minutes = Math.max(1, Math.round(ms / 60000));
  if (minutes < 60) return `dans ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `dans ${hours} h`;
  const days = Math.round(hours / 24);
  return `dans ${days} jour${days > 1 ? 's' : ''}`;
}
