import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyBoatGesture,anchorView,claimsMapGesture,initialBoatView,mapScale,normalizeBoatView,pointOnDeck,planTilt } from '../../apps/mobile/src/features/reservation/boat/boat-view';

const viewport={ width: 390,height: 844,top: 220,bottom: 160,fitBottom: 160 };
test('le point sous le pincement reste ancré après zoom et rotation', () => {
  const start={ ...initialBoatView,zoom: 2 };
  const anchor=pointOnDeck(start,230,390,viewport);
  const next={ ...start,zoom: 3.5,yaw: start.yaw+.55 };
  anchorView(next,anchor,245,420,viewport);
  const after=pointOnDeck(next,245,420,viewport);
  assert.ok(Math.abs(after.x-anchor.x)<1e-8);
  assert.ok(Math.abs(after.z-anchor.z)<1e-8);
});
test('ouvrir la fiche modifie le cadrage sans changer l’échelle de zoom', () => {
  assert.equal(mapScale(viewport),mapScale({ ...viewport,bottom: 360 }));
});
test('rotation et vue Plan : les déplacements suivent le doigt', () => {
  for (const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]) for (const tilt of [initialBoatView.tilt,planTilt]) {
    const view={ ...initialBoatView,yaw,tilt,zoom: 3 };
    const anchor=pointOnDeck(view,195,420,viewport);
    anchorView(view,anchor,225,440,viewport);
    const after=pointOnDeck(view,225,440,viewport);
    assert.ok(Math.abs(after.x-anchor.x)<1e-8 && Math.abs(after.z-anchor.z)<1e-8);
  }
});
test('une vue ancienne ou invalide reste finie et bornée', () => {
  const view=normalizeBoatView({ yaw: NaN,tilt: 0,zoom: Infinity,panX: 10000,panZ: -10000 });
  assert.ok(Object.values(view).every(Number.isFinite)); assert.ok(view.panX<16 && view.panZ>=-3.3 && view.tilt>=.7);
});
test('le panneau bureau réserve sa largeur et le zoom reste ancré dans la carte restante', () => {
  const desktop = { width: 1440,height: 1000,top: 200,bottom: 40,right: 425 };
  assert.ok(mapScale(desktop) * 32 < desktop.width - desktop.right);
  const view = { ...initialBoatView,yaw: -.45,zoom: 1.2 };
  const anchor = pointOnDeck(view,500,500,desktop);
  view.zoom = 2;
  anchorView(view,anchor,500,500,desktop);
  const after = pointOnDeck(view,500,500,desktop);
  assert.ok(Math.abs(after.x-anchor.x)<1e-8 && Math.abs(after.z-anchor.z)<1e-8);
});
test('les deux colonnes du design nocturne laissent le zoom ancré dans la scène', () => {
  const viewport={width:1488,height:1058,top:100,bottom:120,fitBottom:120,left:350,right:205};
  const view={...initialBoatView,yaw:.52,tilt:.88,zoom:1.08};
  const anchor=pointOnDeck(view,816,470,viewport);
  view.zoom=2; view.yaw+=.3;
  anchorView(view,anchor,816,470,viewport);
  const after=pointOnDeck(view,816,470,viewport);
  assert.ok(Math.abs(after.x-anchor.x)<1e-8 && Math.abs(after.z-anchor.z)<1e-8);
});

test('un doigt déplace sans zoomer ; deux doigts pincent sans tourner sans torsion', () => {
  const start = { ...initialBoatView, zoom: 2 };
  const anchor = pointOnDeck(start, 195, 420, viewport);
  const pan = applyBoatGesture(start, anchor, 0, { x: 225, y: 430, distance: 0 }, viewport);
  assert.equal(pan.zoom, start.zoom); assert.equal(pan.yaw, start.yaw); assert.equal(pan.tilt, start.tilt);
  const after = pointOnDeck(pan, 225, 430, viewport);
  assert.ok(Math.abs(after.x - anchor.x) < 1e-8 && Math.abs(after.z - anchor.z) < 1e-8);
  const outward = applyBoatGesture(start, anchor, 100, { x: 195, y: 420, distance: 160 }, viewport);
  const inward = applyBoatGesture(start, anchor, 100, { x: 195, y: 420, distance: 60 }, viewport);
  assert.ok(outward.zoom > start.zoom); assert.ok(inward.zoom < start.zoom);
  assert.equal(outward.yaw, start.yaw); assert.equal(inward.tilt, start.tilt);
});

test('un seul doigt prend la carte dès qu’il glisse (x0 vaut 0 avant la prise du geste)', () => {
  const finger = { numberActiveTouches: 1, moveX: 210, dx: 10, dy: 0 };
  assert.ok(claimsMapGesture(finger));
  assert.ok(!claimsMapGesture({ ...finger, moveX: 203, dx: 3 }), 'un simple appui reste un appui');
  assert.ok(!claimsMapGesture({ ...finger, moveX: 22, dx: 12 }), 'le bord gauche reste au retour iOS');
  assert.ok(claimsMapGesture({ ...finger, numberActiveTouches: 2, dx: 0 }));
});

test('deux doigts qui tournent font pivoter le navire autour d’eux, dans le même sens', () => {
  const start = { ...initialBoatView, tilt: planTilt, zoom: 2 };
  const middle = { x: 195, y: 420 };
  const anchor = pointOnDeck(start, middle.x, middle.y, viewport);
  const marked = pointOnDeck(start, middle.x + 60, middle.y, viewport);
  const turn = .6;
  const next = applyBoatGesture(start, anchor, 100, { ...middle, distance: 100, angle: turn + .09 }, viewport, 0);
  // Le point qui était à droite des doigts a tourné de `turn` dans le sens horaire à l’écran.
  const seen = pointOnDeck(next, middle.x + 60 * Math.cos(turn), middle.y + 60 * Math.sin(turn), viewport);
  assert.ok(Math.abs(seen.x - marked.x) < .02 && Math.abs(seen.z - marked.z) < .02);
  assert.equal(next.zoom, start.zoom);
  const wobble = applyBoatGesture(start, anchor, 100, { ...middle, distance: 140, angle: .05 }, viewport, 0);
  assert.equal(wobble.yaw, start.yaw);
  const across = applyBoatGesture(start, anchor, 100, { ...middle, distance: 100, angle: -Math.PI + .1 }, viewport, Math.PI - .1);
  assert.ok(Math.abs(across.yaw - start.yaw - .11) < 1e-8, 'le passage par ±180° ne fait pas un tour complet');
});
