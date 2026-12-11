// Cadrage du plan 2D : point écran = point du plan × scale + (x, y).
export interface PlanView { scale: number; x: number; y: number }
export interface PlanBounds { x0: number; y0: number; x1: number; y1: number }
/** Zone d'écran, `top` et `bottom` étant occupés par les commandes flottantes. */
export interface PlanViewport { width: number; height: number; top: number; bottom: number }

const SIDE = 16;
const usableHeight = (viewport: PlanViewport) => Math.max(120, viewport.height - viewport.top - viewport.bottom);

/** Du pont entier visible jusqu'à la lecture des numéros de cabine. */
export function planScaleRange(bounds: PlanBounds, viewport: PlanViewport) {
  const width = (viewport.width - SIDE * 2) / (bounds.x1 - bounds.x0);
  const min = Math.min(width, usableHeight(viewport) / (bounds.y1 - bounds.y0));
  return { min, fitWidth: width, max: width * 4 };
}

/** Borne le zoom et garde le navire à l'écran : centré s'il tient, sinon sans bord vide. */
export function clampPlanView(view: PlanView, bounds: PlanBounds, viewport: PlanViewport): PlanView {
  const { min, max } = planScaleRange(bounds, viewport);
  const scale = Math.min(max, Math.max(min, view.scale));
  const axis = (offset: number, from: number, to: number, start: number, length: number) => {
    const size = (to - from) * scale;
    if (size <= length) return start + (length - size) / 2 - from * scale;
    return Math.min(start - from * scale, Math.max(start + length - to * scale, offset));
  };
  return {
    scale,
    x: axis(view.x, bounds.x0, bounds.x1, SIDE, viewport.width - SIDE * 2),
    y: axis(view.y, bounds.y0, bounds.y1, viewport.top, usableHeight(viewport)),
  };
}

/** Place un point du plan au centre de la zone utile. */
export function centerPlanView(point: { x: number; y: number }, scale: number, bounds: PlanBounds, viewport: PlanViewport): PlanView {
  return clampPlanView({ scale, x: viewport.width / 2 - point.x * scale, y: viewport.top + usableHeight(viewport) / 2 - point.y * scale }, bounds, viewport);
}

/** Zoome en gardant sous `to` le point du plan qui était sous `from` (doigt, ou milieu du pincement). */
export function movePlanView(start: PlanView, from: { x: number; y: number }, to: { x: number; y: number }, factor: number, bounds: PlanBounds, viewport: PlanViewport): PlanView {
  const { min, max } = planScaleRange(bounds, viewport);
  const scale = Math.min(max, Math.max(min, start.scale * factor));
  const anchor = { x: (from.x - start.x) / start.scale, y: (from.y - start.y) / start.scale };
  return clampPlanView({ scale, x: to.x - anchor.x * scale, y: to.y - anchor.y * scale }, bounds, viewport);
}

export function zoomPlanView(view: PlanView, factor: number, bounds: PlanBounds, viewport: PlanViewport): PlanView {
  const center = { x: viewport.width / 2, y: viewport.top + usableHeight(viewport) / 2 };
  return movePlanView(view, center, center, factor, bounds, viewport);
}
