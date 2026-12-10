import { metresPerPlanUnit, type RouteStep } from './wayfinding';

// Suivi à pied entre deux scans de QR code (« pedestrian dead reckoning ») : on compte les pas avec
// l'accéléromètre, on repère les virages avec le gyroscope, et la position avance uniquement le
// long du trajet prévu. Le QR code reste la référence : chaque scan remet l'estimation à zéro.
// Le bateau bouge (roulis, tangage) : les mouvements lents de la houle sont filtrés ; la boussole
// n'est pas utilisée (la coque en acier fausse le magnétomètre).

/** Détecteur de pas sur la norme de l'accélération (m/s², gravité comprise). */
export class StepDetector {
  private gravity = 9.81;
  private smooth = 0;
  private lastStep = -Infinity;
  private rising = false;
  private peak = 0;
  constructor(private readonly options = { threshold: 1.1, minInterval: 280, maxInterval: 2000 }) {}
  /** Ajoute un échantillon ; renvoie vrai si un pas vient d'être compté. */
  push(magnitude: number, at: number): boolean {
    // Gravité + houle (périodes de plusieurs secondes) : moyenne glissante lente, retirée du signal.
    this.gravity += (magnitude - this.gravity) * 0.04;
    // Bruit de la main : lissage rapide.
    this.smooth += ((magnitude - this.gravity) - this.smooth) * 0.35;
    const value = this.smooth;
    if (value > this.peak) this.peak = value;
    if (value > this.options.threshold) this.rising = true;
    // Un pas = un pic au-dessus du seuil, puis retour sous zéro, avec un rythme de marche plausible.
    if (this.rising && value < 0) {
      this.rising = false; const strong = this.peak > this.options.threshold; this.peak = 0;
      if (strong && at - this.lastStep >= this.options.minInterval) { this.lastStep = at; return true; }
    }
    return false;
  }
}

/** Détecteur de virages : intègre la vitesse de rotation autour de l'axe vertical (°/s). */
export class TurnDetector {
  private heading = 0;
  private anchor = 0;
  private lastAt: number | null = null;
  private settledSince: number | null = null;
  /** Renvoie l'angle du virage terminé (°, positif à gauche), sinon null. */
  push(rate: number, at: number): number | null {
    if (this.lastAt !== null) this.heading += rate * Math.min(0.2, (at - this.lastAt) / 1000);
    this.lastAt = at;
    const turned = this.heading - this.anchor;
    // Un virage est « terminé » quand la rotation s'arrête pendant 0,6 s après au moins 55°.
    if (Math.abs(rate) < 15) {
      this.settledSince ??= at;
      if (at - this.settledSince > 600) {
        if (Math.abs(turned) >= 55) { this.anchor = this.heading; return turned; }
        this.anchor = this.heading; // petits écarts (houle, main) : oubliés
      }
    } else this.settledSince = null;
    return null;
  }
}

export interface TrackerState {
  /** Étape en cours (index dans les étapes du trajet). */
  step: number;
  /** Mètres parcourus depuis le début de l'étape. */
  metres: number;
  /** Mètres marchés depuis le dernier scan ou recalage. */
  sinceFix: number;
  /** Incertitude (m) : rayon du halo autour de « Vous êtes ici ». */
  uncertainty: number;
  /** Virages qui ne correspondent à aucun angle du trajet. */
  strayTurns: number;
  /** En attente de confirmation du changement de pont (escalier, ascenseur). */
  awaitingTransfer: boolean;
  status: 'ok' | 'approximate' | 'off-route' | 'arrived';
}
export const initialTracker = (step = 0): TrackerState => ({ step, metres: 0, sinceFix: 0, uncertainty: 2, strayTurns: 0, awaitingTransfer: false, status: 'ok' });

const corners = (points: { x: number; y: number }[]) => {
  const out: number[] = []; let along = 0;
  for (let i = 1; i < points.length - 1; i++) {
    along += Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y) * metresPerPlanUnit;
    const a = Math.atan2(points[i]!.y - points[i - 1]!.y, points[i]!.x - points[i - 1]!.x);
    const b = Math.atan2(points[i + 1]!.y - points[i]!.y, points[i + 1]!.x - points[i]!.x);
    const turn = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) * 180 / Math.PI;
    if (turn > 35) out.push(along);
  }
  return out;
};
const statusOf = (state: TrackerState, steps: RouteStep[]): TrackerState['status'] => {
  if (state.step === steps.length - 1 && state.metres >= steps[state.step]!.metres - 1.5) return 'arrived';
  if (state.strayTurns >= 2) return 'off-route';
  return state.sinceFix > 30 || state.uncertainty > 8 ? 'approximate' : 'ok';
};

/** Un pas de longueur `stride` (m) : la position avance sur l'étape, sans la dépasser. */
export function advance(state: TrackerState, steps: RouteStep[], stride: number): TrackerState {
  const current = steps[state.step]; if (!current || state.awaitingTransfer || state.status === 'arrived') return state;
  const metres = Math.min(current.metres, state.metres + stride);
  const next = { ...state, metres, sinceFix: state.sinceFix + stride, uncertainty: Math.min(25, state.uncertainty + stride * 0.1) };
  // Fin d'une étape avec escalier / ascenseur : on attend la confirmation du changement de pont.
  if (current.transfer && metres >= current.metres - 0.5) { next.awaitingTransfer = true; next.metres = current.metres; }
  next.status = statusOf(next, steps);
  return next;
}
/** Virage détecté : recale sur l'angle du trajet le plus proche, ou compte un virage hors trajet. */
export function turn(state: TrackerState, steps: RouteStep[], degrees: number): TrackerState {
  const current = steps[state.step]; if (!current || state.status === 'arrived') return state;
  // Demi-tour franc : la personne repart dans l'autre sens.
  if (Math.abs(degrees) > 150) return { ...state, strayTurns: state.strayTurns + 2, status: 'off-route' };
  const tolerance = Math.max(6, state.uncertainty * 1.5);
  const corner = corners(current.points).find(at => Math.abs(at - state.metres) <= tolerance);
  const next = corner !== undefined
    // Angle du couloir reconnu : la position est recalée sur cet angle, l'incertitude diminue.
    ? { ...state, metres: corner, uncertainty: Math.max(2, state.uncertainty * 0.5), strayTurns: 0 }
    : { ...state, strayTurns: state.strayTurns + 1, uncertainty: state.uncertainty + 5 };
  next.status = statusOf(next, steps);
  return next;
}
/** La personne confirme être arrivée sur le pont suivant (ou a scanné le palier). */
export function confirmTransfer(state: TrackerState, steps: RouteStep[]): TrackerState {
  if (state.step >= steps.length - 1) return state;
  const next = { ...state, step: state.step + 1, metres: 0, awaitingTransfer: false, uncertainty: Math.max(2, state.uncertainty * 0.6) };
  next.status = statusOf(next, steps);
  return next;
}
/** Point estimé sur le plan (étape en cours) à `metres` du début de l'étape. */
export function pointAlong(step: RouteStep, metres: number): { x: number; y: number } {
  const points = step.points; let left = metres / metresPerPlanUnit;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!; const b = points[i]!; const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= length) { const t = length ? left / length : 0; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }
    left -= length;
  }
  return points[points.length - 1] ?? { x: 0, y: 0 };
}
