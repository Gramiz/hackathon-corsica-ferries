import { cabins } from './boat';
import { garageDecks } from './ship-garage';
import { shipDecks, type ShipDeckId } from './ship-layout';
import { shipPois } from './places';
import { deckLabel } from './navigation/index';
import { stairCages } from './ship-stairs';
import type { StairCage } from './ship-structure';
import { doorPoint, modelFromPlan, walkRoute, type ModelPoint, type WalkRoute } from './ship-walk';

// Repérage à bord : repères fixes (QR codes) aux paliers des vrais escaliers et ascenseurs,
// places de parking, trajets à pied (murs et cloisons respectés, voir ship-walk.ts) vers une
// cabine, un service ou un véhicule, découpés en étapes avec distance et temps.
// Numérotation des places et emplacement des QR codes : démonstration, à valider à bord.

/** Mètres par unité du plan 2D (x 0..1040, y 0..180) : 1 040 px ≈ 157 m de navire. */
export const metresPerPlanUnit = 0.151;
/** Repère du modèle 3D (unités, 1 m ≈ 0,2122) → plan 2D ; inverse de toX / toZ de la 3D. */
export const planFromModel = (x: number, z: number) => ({ x: (x + 16) / 32 * 1000, y: z / 5.8 * 180 + 90 });

export const levelOfDeck = (deck: ShipDeckId) => shipDecks.find(item => item.id === deck)!.level;

// ——— Places de parking ———

export interface ParkingSpot {
  /** « 3-B-12 » : garage, file, numéro (numérotation de démonstration, pas celle du navire). */
  id: string; deck: ShipDeckId; level: number; lane: string; number: number;
  /** Rectangle sur le plan 2D. */
  x: number; y: number; width: number; height: number;
}
/** Longueur d'une place : 6 m. */
const spotLength = 6 * 0.2122;
// Contour du plan 2D (voir DeckPlan2D) : pointe avant à partir de x = 850.
function insideHull(x: number, y: number) {
  if (x < 6 || x > 1036 || y < 3 || y > 177) return false;
  if (x <= 850) return true;
  const half = 88 * Math.sqrt(Math.max(0, 1 - ((x - 850) / 192) ** 2));
  return Math.abs(y - 90) <= half;
}
function buildSpots(): ParkingSpot[] {
  const spots: ParkingSpot[] = [];
  for (const garage of garageDecks) {
    const level = levelOfDeck(garage.deck);
    // Une file = une bande en travers (z0, z1) ; ses segments (coupés par les rampes) sont numérotés à la suite.
    const bands = [...new Map(garage.lanes.map(lane => [`${lane.z0.toFixed(2)}:${lane.z1.toFixed(2)}`, lane])).keys()]
      .map(key => key.split(':').map(Number) as [number, number]).sort((a, b) => a[0] - b[0]);
    let letter = 0;
    bands.forEach(([z0, z1]) => {
      // Lettre attribuée seulement aux files qui ont au moins une place dans la coque.
      const lane = String.fromCharCode(65 + letter);
      let number = 0;
      const segments = garage.lanes.filter(item => item.z0.toFixed(2) === z0.toFixed(2) && item.z1.toFixed(2) === z1.toFixed(2)).sort((a, b) => a.x0 - b.x0);
      for (const segment of segments) {
        for (let x = segment.x0; x + spotLength <= segment.x1 + 1e-6; x += spotLength) {
          const a = planFromModel(x, z0); const b = planFromModel(x + spotLength, z1);
          const rect = { x: a.x + 1, y: a.y + .8, width: b.x - a.x - 2, height: b.y - a.y - 1.6 };
          const corners = [[rect.x, rect.y], [rect.x + rect.width, rect.y], [rect.x, rect.y + rect.height], [rect.x + rect.width, rect.y + rect.height]];
          if (!corners.every(([cx, cy]) => insideHull(cx!, cy!))) continue;
          number++;
          spots.push({ id: `${garage.deck}-${lane}-${number}`, deck: garage.deck, level, lane, number, ...rect });
        }
      }
      if (number) letter++;
    });
  }
  return spots;
}
export const parkingSpots: ParkingSpot[] = buildSpots();
const spotIndex = new Map(parkingSpots.map(spot => [spot.id, spot]));
/** « 3 b 12 », « 3-B-12 », « 3c-a-4 » → place connue, sinon null. */
export function findParkingSpot(input: string): ParkingSpot | null {
  const match = /^\s*(2|3C|3)\s*[-\s.]?\s*([A-Z])\s*[-\s.]?\s*(\d{1,3})\s*$/i.exec(input);
  return match ? spotIndex.get(`${match[1]!.toUpperCase()}-${match[2]!.toUpperCase()}-${Number(match[3])}`) ?? null : null;
}

// ——— Repères fixes (QR codes) ———

/** QR code posé au palier d'un escalier ou d'un ascenseur, devant sa porte. */
export interface Anchor { id: string; deck: ShipDeckId; level: number; label: string; shaft: string; x: number; y: number; point: ModelPoint }
// Trois halls par pont (arrière, central, avant) ; dans chacun, le palier de l'ascenseur s'il
// existe, sinon celui de l'escalier qui dessert le plus de ponts.
const halls = [
  { code: 'AR', name: 'arrière', test: (x: number) => x < -4 },
  { code: 'ES', name: 'central', test: (x: number) => x >= -4 && x <= 5 },
  { code: 'AV', name: 'avant', test: (x: number) => x > 5 },
] as const;
const shaftSize = (shaft: string) => stairCages.filter(cage => cage.shaft === shaft).length;
export const anchors: Anchor[] = shipDecks.flatMap(deck => halls.flatMap(hall => {
  // Garage à plateformes : seulement les cages dont la porte donne sur une plateforme.
  const floor = garageDecks.find(item => item.deck === deck.id)?.floor;
  const onFloor = (cage: StairCage) => { const p = doorPoint(cage); return !floor || floor.some(r => p.x >= r.x0 - .1 && p.x <= r.x1 + .1); };
  const cage = stairCages.filter(item => item.deck === deck.id && hall.test((item.x0 + item.x1) / 2) && onFloor(item))
    .sort((a, b) => (a.kind === 'lift' ? 0 : 1) - (b.kind === 'lift' ? 0 : 1) || shaftSize(b.shaft) - shaftSize(a.shaft))[0];
  if (!cage) return [];
  // Plateformes : le repère est posé au bord de la plateforme, face à la cage.
  const door = doorPoint(cage);
  const platform = floor?.slice().sort((a, b) => Math.abs((a.z0 + a.z1) / 2 - door.z) - Math.abs((b.z0 + b.z1) / 2 - door.z))[0];
  const point = platform ? { x: Math.min(platform.x1 - .1, Math.max(platform.x0 + .1, door.x)), z: Math.min(platform.z1 - .1, Math.max(platform.z0 + .1, door.z)) } : door;
  const plan = planFromModel(point.x, point.z);
  const where = deck.level < 4 ? `Garage ${deck.id}` : `Pont ${deck.id}`;
  return [{ id: `R-${deck.id}-${hall.code}`, deck: deck.id, level: deck.level, shaft: cage.shaft, point, ...plan,
    label: `${where} · palier de ${cage.kind === 'lift' ? 'l’ascenseur' : 'l’escalier'} ${hall.name}` }];
}));
const anchorIndex = new Map(anchors.map(anchor => [anchor.id, anchor]));
export function findAnchor(input: string): Anchor | null {
  const match = /^\s*R\s*[-\s]?\s*(2|3C|3|4|5|6|7|8|9|10)\s*[-\s]?\s*(AV|ES|AR)\s*$/i.exec(input);
  return match ? anchorIndex.get(`R-${match[1]!.toUpperCase()}-${match[2]!.toUpperCase()}`) ?? null : null;
}

// ——— Lecture d'un QR code ———

export type ScanResult = { kind: 'anchor'; anchor: Anchor } | { kind: 'spot'; spot: ParkingSpot } | { kind: 'unknown'; text: string };
/**
 * Texte d'un QR (URL de l'app ou code imprimé) → repère ou place de parking.
 * URL : …/guidance?depart=R-5-AV, …/parking?place=3-B-12 ; codes nus « R-5-AV », « 3-B-12 ».
 */
export function parseScan(raw: string): ScanResult {
  const text = raw.trim();
  let candidate = text;
  try {
    const url = new URL(text, 'https://navire.local');
    const value = url.searchParams.get('depart') ?? url.searchParams.get('place') ?? url.searchParams.get('code');
    if (value) candidate = value;
  } catch { /* code nu */ }
  const anchor = findAnchor(candidate);
  if (anchor) return { kind: 'anchor', anchor };
  const spot = findParkingSpot(candidate);
  if (spot) return { kind: 'spot', spot };
  return { kind: 'unknown', text };
}
/** Contenu à encoder dans un QR : une URL de l'app, lisible aussi par l'appareil photo du téléphone. */
export const anchorUrl = (origin: string, anchor: Anchor) => `${origin}/guidance?depart=${anchor.id}`;
export const spotUrl = (origin: string, spot: ParkingSpot) => `${origin}/parking?place=${spot.id}`;

// ——— Destinations et trajets ———

export type GuideTarget = { kind: 'cabin'; id: string } | { kind: 'poi'; id: string } | { kind: 'spot'; id: string };
/** Point de départ ou d'arrivée : pont, position sur le plan 2D et dans le modèle. */
export interface GuideEndpoint { label: string; deck: ShipDeckId; level: number; x: number; y: number; point: ModelPoint }
const deckOf = (level: number) => shipDecks.find(item => item.level === level)!.id;
const endpoint = (label: string, deck: ShipDeckId, x: number, y: number): GuideEndpoint => ({ label, deck, level: levelOfDeck(deck), x, y, point: modelFromPlan(x, y) });

export function resolveTarget(target: GuideTarget): GuideEndpoint | null {
  if (target.kind === 'cabin') {
    const cabin = cabins.find(item => item.id === target.id); if (!cabin) return null;
    return endpoint(`Cabine ${cabin.id}`, deckOf(cabin.deck), cabin.x + cabin.width / 2, cabin.y + cabin.height / 2);
  }
  if (target.kind === 'poi') {
    const poi = shipPois.find(item => item.id === target.id);
    return poi ? endpoint(poi.label, poi.deck, poi.x, poi.y) : null;
  }
  const spot = spotIndex.get(target.id); if (!spot) return null;
  return endpoint(`Votre véhicule · place ${spot.id}`, spot.deck, spot.x + spot.width / 2, spot.y + spot.height / 2);
}
export const anchorEndpoint = (anchor: Anchor): GuideEndpoint => ({ label: anchor.label, deck: anchor.deck, level: anchor.level, x: anchor.x, y: anchor.y, point: anchor.point });
export const spotEndpoint = (spot: ParkingSpot): GuideEndpoint => endpoint(`Garage ${spot.deck} · place ${spot.id}`, spot.deck, spot.x + spot.width / 2, spot.y + spot.height / 2);

export interface RouteStep {
  level: number; title: string; detail: string;
  /** Tracé sur ce pont (plan 2D), le long des couloirs. */
  points: { x: number; y: number }[];
  /** Distance à pied sur ce pont (m) et temps de l'étape (s), changement de pont compris. */
  metres: number; seconds: number;
  /** Escalier ou ascenseur qui termine l'étape, sinon null. */
  transfer: { kind: 'stairs' | 'lift'; toLevel: number; label: string; decks: number; seconds: number } | null;
}
export interface GuideRoute { steps: RouteStep[]; metres: number; seconds: number }

const shortLabel = (label: string) => label.replace(/\s*\(.*\)\s*$/, '');
const lower = (text: string) => text[0]!.toLocaleLowerCase('fr') + text.slice(1);
/** « 40 s », « 2 min », « 1 h 05 » */
export function formatDuration(seconds: number) {
  if (seconds < 50) return `${Math.max(5, Math.round(seconds / 5) * 5)} s`;
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
}

/** Trajet à pied du départ à la destination, avec ou sans escalier, en évitant les ascenseurs en panne. */
export function routeTo(from: GuideEndpoint, target: GuideTarget, options: { stepFree?: boolean; blockedEdges?: string[] } = {}): GuideRoute | null {
  const end = resolveTarget(target); if (!end) return null;
  const walk = walkRoute({ deck: from.deck, point: from.point }, { deck: end.deck, point: end.point }, options);
  return walk ? guideSteps(walk, end) : null;
}
function guideSteps(walk: WalkRoute, end: GuideEndpoint): GuideRoute {
  const destination = lower(end.label);
  const steps = walk.legs.map((leg): RouteStep => {
    const level = levelOfDeck(leg.deck); const metres = Math.round(leg.metres);
    const transfer = leg.transfer ? { kind: leg.transfer.kind, toLevel: levelOfDeck(leg.transfer.to), label: shortLabel(leg.transfer.label), decks: leg.transfer.decks, seconds: leg.transfer.seconds } : null;
    let title = end.label; let detail = metres > 2 ? `Marchez environ ${metres} m jusqu’à ${destination}.` : `Vous êtes arrivé : ${destination}.`;
    if (transfer) {
      const up = transfer.toLevel > level; const where = deckLabel(transfer.toLevel);
      const way = lower(transfer.label);
      title = `${up ? 'Montez' : 'Descendez'} au ${where}`;
      const reach = metres > 2 ? `Marchez environ ${metres} m jusqu’à l’${way.replace(/^l’|^le |^la /, '')}` : `Prenez l’${way.replace(/^l’|^le |^la /, '')}`;
      detail = transfer.kind === 'lift'
        ? `${reach}${metres > 2 ? ', puis prenez-le' : ''} jusqu’au ${where}.`
        : `${reach}${metres > 2 ? ', puis' : ' :'} ${up ? 'montez' : 'descendez'} ${transfer.decks > 1 ? `${transfer.decks} étages` : 'un étage'} jusqu’au ${where}.`;
    }
    return { level, title, detail, points: leg.points, metres, seconds: Math.round(leg.seconds + (transfer?.seconds ?? 0)), transfer };
  });
  return { steps, metres: Math.round(walk.metres), seconds: Math.round(walk.seconds) };
}
/** Longueur totale à pied (m). */
export const routeMetres = (steps: RouteStep[]) => steps.reduce((sum, step) => sum + step.metres, 0);

// ——— QR codes le long d'un trajet ———

/** Repère QR rencontré sur le trajet : étape où il se trouve et distance depuis le début de l'étape (m). */
export interface RouteQr { anchor: Anchor; step: number; metres: number }
/**
 * Repères QR (paliers d'escalier et d'ascenseur) devant lesquels passe le trajet, dans l'ordre de
 * la marche. Un repère est retenu s'il est à moins de `maxMetres` du tracé ; chacun n'apparaît qu'une fois.
 */
export function routeQrCodes(steps: RouteStep[], maxMetres = 4): RouteQr[] {
  const found: RouteQr[] = []; const seen = new Set<string>();
  steps.forEach((step, index) => {
    const nearby = anchors.filter(anchor => anchor.level === step.level && !seen.has(anchor.id)).flatMap(anchor => {
      let best = { distance: Infinity, along: 0 }; let along = 0;
      for (let i = 1; i < step.points.length; i++) {
        const a = step.points[i - 1]!; const b = step.points[i]!; const dx = b.x - a.x; const dy = b.y - a.y; const length = Math.hypot(dx, dy);
        const t = length ? Math.max(0, Math.min(1, ((anchor.x - a.x) * dx + (anchor.y - a.y) * dy) / (length * length))) : 0;
        const distance = Math.hypot(a.x + dx * t - anchor.x, a.y + dy * t - anchor.y);
        if (distance < best.distance) best = { distance, along: along + length * t };
        along += length;
      }
      return best.distance * metresPerPlanUnit <= maxMetres ? [{ anchor, step: index, metres: Math.min(step.metres, best.along * metresPerPlanUnit) }] : [];
    }).sort((a, b) => a.metres - b.metres);
    for (const qr of nearby) { seen.add(qr.anchor.id); found.push(qr); }
  });
  return found;
}
/** QR laissé derrière le passager (étape en cours, `metres` parcourus) : il ne compte plus. */
export const qrBehind = (qr: RouteQr, step: number, metres: number) => qr.step < step || (qr.step === step && qr.metres < metres - 0.5);
/**
 * Prochain QR à scanner : le premier ni scanné ni laissé derrière. Le QR sur lequel se trouve le
 * passager (palier d'arrivée, pied de l'escalier) reste à scanner tant qu'il ne l'a pas été.
 */
export function nextRouteQr(qrs: RouteQr[], step: number, metres: number, scanned: ReadonlySet<string> = new Set()): RouteQr | null {
  return qrs.find(qr => !scanned.has(qr.anchor.id) && !qrBehind(qr, step, metres)) ?? null;
}
