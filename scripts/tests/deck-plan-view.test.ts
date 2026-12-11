import { test } from 'node:test';
import assert from 'node:assert/strict';
import { centerPlanView, clampPlanView, movePlanView, planScaleRange, zoomPlanView } from '../../apps/mobile/src/features/guidance/deck-plan-view';

// Un pont est long et étroit, comme sur un téléphone tenu debout.
const bounds = { x0: 90, y0: 0, x1: 270, y1: 1000 };
const viewport = { width: 400, height: 800, top: 100, bottom: 100 };
const range = planScaleRange(bounds, viewport);
const screen = (view: { scale: number; x: number; y: number }, x: number, y: number) => ({ x: x * view.scale + view.x, y: y * view.scale + view.y });

test('au zoom minimal tout le pont tient entre les commandes, centré', () => {
  const view = clampPlanView({ scale: 0, x: 999, y: -999 }, bounds, viewport);
  assert.equal(view.scale, range.min);
  const first = screen(view, bounds.x0, bounds.y0); const last = screen(view, bounds.x1, bounds.y1);
  assert.ok(first.y >= viewport.top - 1e-6 && last.y <= viewport.height - viewport.bottom + 1e-6);
  assert.ok(Math.abs((first.x + last.x) / 2 - viewport.width / 2) < 1e-6);
});

test('un doigt déplace librement dans les deux sens, sans sortir du navire', () => {
  const start = centerPlanView({ x: 180, y: 500 }, range.fitWidth * 2, bounds, viewport);
  const moved = movePlanView(start, { x: 200, y: 400 }, { x: 240, y: 350 }, 1, bounds, viewport);
  assert.ok(Math.abs(moved.x - start.x - 40) < 1e-6 && Math.abs(moved.y - start.y + 50) < 1e-6);
  const far = movePlanView(start, { x: 0, y: 0 }, { x: 5000, y: 5000 }, 1, bounds, viewport);
  assert.ok(screen(far, bounds.x0, bounds.y0).x <= 16 + 1e-6);
  assert.ok(screen(far, bounds.x0, bounds.y0).y <= viewport.top + 1e-6);
});

test('le pincement zoome autour des doigts et reste borné', () => {
  const start = centerPlanView({ x: 180, y: 500 }, range.fitWidth * 1.5, bounds, viewport);
  const fingers = { x: 210, y: 380 };
  const anchor = { x: (fingers.x - start.x) / start.scale, y: (fingers.y - start.y) / start.scale };
  const zoomed = movePlanView(start, fingers, fingers, 1.6, bounds, viewport);
  const after = screen(zoomed, anchor.x, anchor.y);
  assert.ok(Math.abs(after.x - fingers.x) < 1e-6 && Math.abs(after.y - fingers.y) < 1e-6);
  assert.equal(zoomPlanView(start, 100, bounds, viewport).scale, range.max);
});
