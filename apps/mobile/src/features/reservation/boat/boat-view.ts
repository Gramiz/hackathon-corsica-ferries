export interface BoatView { yaw: number; tilt: number; zoom: number; panX: number; panZ: number; }
export interface MapViewport { width: number; height: number; top: number; bottom: number; left?: number; right?: number; spanX?: number; spanY?: number; fitBottom?: number; displayCenterY?: number; }
export interface SceneMotion {
  view: BoatView; display: BoatView; moving: boolean; blockTapUntil: number;
  requestFrame?: () => void;
}

export const initialBoatView: BoatView = { yaw: -Math.PI / 2 + 0.12, tilt: 0.94, zoom: 1, panX: 0, panZ: 0 };
export const minZoom = 0.75;
export const maxZoom = 7;
export const planTilt = 1.565;
export const toX = (value: number) => value / 1000 * 32 - 16;
export const toZ = (value: number) => (value - 90) / 180 * 5.8;
export const deckHeight = (level: number, activeLevel: number, exploded: boolean) =>
  (level - 2) * 0.68 + (exploded ? (level - activeLevel) * 1.1 : 0);
export const nightDeckHeight = (level: number,activeLevel: number,exploded: boolean) => deckHeight(level,activeLevel,exploded)+(level===activeLevel ? .65 : 0);
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const angleDelta = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
export const mapScale = (viewport: MapViewport) => Math.max(1, Math.min(
  (viewport.width - (viewport.left ?? 0) - (viewport.right ?? 0) - 64) / (viewport.spanX ?? (viewport.width>1000 ? viewport.left ? 32 : 36 : 12)),
  Math.max(140, viewport.height - viewport.top - (viewport.fitBottom ?? viewport.bottom)) / (viewport.spanY ?? (viewport.width>1000 ? 19 : 34)),
));
export const mapCenterX = (viewport: MapViewport) => ((viewport.left ?? 0)+viewport.width-(viewport.right ?? 0))/2;
export const mapTargetCenterY = (viewport: MapViewport) => (viewport.top + viewport.height - viewport.bottom) / 2;
export const mapCenterY = (viewport: MapViewport) => viewport.displayCenterY ?? mapTargetCenterY(viewport);
export function normalizeBoatView(view: BoatView): BoatView {
  const finite = (value: number,fallback: number) => Number.isFinite(value) ? value : fallback;
  return { yaw: finite(view.yaw,initialBoatView.yaw),tilt: clamp(finite(view.tilt,initialBoatView.tilt),.7,planTilt),zoom: clamp(finite(view.zoom,1),minZoom,maxZoom),panX: clamp(finite(view.panX,0),-15.8,15.8),panZ: clamp(finite(view.panZ,0),-3.3,3.3) };
}

// Ground point under a screen point. The basis follows the camera, so panning
// keeps its direction after rotation and zoom stays under the pinch midpoint.
export function pointOnDeck(view: BoatView, x: number, y: number, viewport: MapViewport) {
  const scale = mapScale(viewport) * view.zoom;
  const right = (x - mapCenterX(viewport)) / scale;
  const up = -(y - mapCenterY(viewport)) / scale / Math.max(.35, Math.sin(view.tilt));
  return {
    x: view.panX + Math.cos(view.yaw) * right - Math.sin(view.yaw) * up,
    z: view.panZ - Math.sin(view.yaw) * right - Math.cos(view.yaw) * up,
  };
}

export function anchorView(view: BoatView, anchor: { x: number; z: number }, x: number, y: number, viewport: MapViewport) {
  const next = pointOnDeck(view, x, y, viewport);
  view.panX = clamp(view.panX + anchor.x - next.x, -15.8, 15.8);
  view.panZ = clamp(view.panZ + anchor.z - next.z, -3.3, 3.3);
}

/**
 * Does the map take this move away from its tap targets? Two fingers: always.
 * One finger: after a small slop, unless it started on the left back-swipe edge.
 * The start is moveX - dx: PanResponder leaves x0 at 0 until the gesture is granted.
 */
export function claimsMapGesture(g: { numberActiveTouches: number; moveX: number; dx: number; dy: number }) {
  return g.numberActiveTouches > 1 || (g.moveX - g.dx > 24 && Math.hypot(g.dx, g.dy) > 6);
}

// Torsion minimale avant de tourner : un simple pincement ne doit pas faire pivoter le navire.
const twistSlop = .09;
/**
 * One touch pans. Two touches also zoom with their spread and turn the ship with their twist
 * (screen angle, clockwise), always around the point under the fingers.
 */
export function applyBoatGesture(start: BoatView, anchor: { x: number; z: number }, startDistance: number, point: { x: number; y: number; distance: number; angle?: number }, viewport: MapViewport, startAngle = 0): BoatView {
  const next = { ...start };
  if (point.distance > 0 && startDistance > 10) {
    next.zoom = clamp(start.zoom * point.distance / startDistance, minZoom, maxZoom);
    const twist = angleDelta((point.angle ?? startAngle) - startAngle);
    next.yaw = start.yaw + Math.sign(twist) * Math.max(0, Math.abs(twist) - twistSlop);
  }
  anchorView(next, anchor, point.x, point.y, viewport);
  return next;
}
