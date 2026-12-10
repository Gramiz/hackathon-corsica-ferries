import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { shipDecks, type ShipDeckId } from '@corsica/shared';
import { deckHeight, toX, toZ } from './boat-view';
import { svgDecks } from './svg-decks.generated';

// Plan issu des SVG fournis : contour du pont en coordonnées monde (longueur, largeur).
// La forme est posée à plat : y de la forme = -z du monde après la rotation de l'extrusion.
export function svgPlanShape(outline: [number, number][]) {
  const shape = new THREE.Shape();
  outline.forEach(([length, width], i) => (i === 0 ? shape.moveTo(length, -width) : shape.lineTo(length, -width)));
  shape.closePath();
  return shape;
}

// Decorative geometry is batched by material. Furniture and windows add detail
// without turning hundreds of pieces into hundreds of draw calls.
export class ModelBuilder {
  private batches = new Map<string, { color: string; opacity: number; pieces: THREE.BufferGeometry[] }>();
  add(geometry: THREE.BufferGeometry, color: string, position: [number, number, number], rotation = new THREE.Euler(), opacity = 1) {
    geometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...position), new THREE.Quaternion().setFromEuler(rotation), new THREE.Vector3(1, 1, 1)));
    const key = `${color}:${opacity}`;
    if (!this.batches.has(key)) this.batches.set(key, { color, opacity, pieces: [] });
    this.batches.get(key)!.pieces.push(geometry.index ? geometry.toNonIndexed() : geometry);
    if (geometry.index) geometry.dispose();
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, opacity = 1) {
    this.add(new THREE.BoxGeometry(w, h, d), color, [x, y + h / 2, z], undefined, opacity);
  }
  slab(shape: THREE.Shape, y: number, color: string, depth = 0.1, opacity = 1, bevel = 0) {
    this.add(new THREE.ExtrudeGeometry(shape, { depth, steps: 1, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 10 }), color, [0, y, 0], new THREE.Euler(-Math.PI / 2, 0, 0), opacity);
  }
  table(x: number, y: number, z: number) {
    this.add(new THREE.CylinderGeometry(.24, .24, .07, 10), '#F2E0C6', [x, y + .24, z]);
    this.box(x, y, z, .065, .24, .065, '#5F6568');
    for (const side of [-1, 1]) this.box(x, y, z + side * .36, .24, .16, .21, '#BF8266');
  }
  finish() {
    const group = new THREE.Group();
    for (const { color, opacity, pieces } of this.batches.values()) {
      const merged = mergeGeometries(pieces);
      pieces.forEach(piece => piece.dispose());
      if (merged) group.add(new THREE.Mesh(merged, new THREE.MeshLambertMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 })));
    }
    return group;
  }
}
export function outline(length: number, width: number, pointed = true) {
  const shape = new THREE.Shape(); const aft = -length / 2; const front = length / 2; const side = width / 2;
  shape.moveTo(aft + .7, -side); shape.lineTo(front - (pointed ? 5 : .6), -side);
  if (pointed) {
    shape.quadraticCurveTo(front - .8, -side, front + .7, 0);
    shape.quadraticCurveTo(front - .8, side, front - 5, side);
  } else {
    shape.quadraticCurveTo(front, -side, front, -side + .6);
    shape.lineTo(front, side - .6); shape.quadraticCurveTo(front, side, front - .6, side);
  }
  shape.lineTo(aft + .7, side); shape.quadraticCurveTo(aft, side, aft, side - .7);
  shape.lineTo(aft, -side + .7); shape.quadraticCurveTo(aft, -side, aft + .7, -side);
  return shape;
}
function dining(builder: ModelBuilder, x: number, y: number, z: number, width: number, depth: number) {
  builder.box(x, y, z, width, .025, depth, '#E7CDB8');
  for (let tx = x - width / 2 + .65; tx < x + width / 2 - .3; tx += 1.05) {
    for (let tz = z - depth / 2 + .6; tz < z + depth / 2 - .3; tz += 1.05) builder.table(tx, y + .03, tz);
  }
  builder.box(x, y + .03, z - depth / 2 + .12, width * .7, .35, .2, '#A26748');
}
function lounge(builder: ModelBuilder, x: number, y: number, z: number, width: number, depth: number) {
  builder.box(x, y, z, width, .025, depth, '#D7E4E8');
  for (let tx = x - width / 2 + .6; tx < x + width / 2 - .4; tx += 1.3) {
    for (const side of [-1, 1]) builder.box(tx, y + .03, z + side * depth * .3, .85, .23, .36, '#637F8E');
    builder.box(tx, y + .03, z, .38, .14, .3, '#E4D7C6');
  }
}
function commonSpaces(builder: ModelBuilder, level: number, y: number) {
  if (level === 6) {
    dining(builder, toX(410), y, toZ(58), 4.2, 2.2);
    dining(builder, toX(590), y, toZ(58), 4.2, 2.2);
    builder.box(toX(480), y, toZ(132), 3.2, .14, 1.5, '#D9D0E7');
    builder.box(toX(610), y, toZ(158), 2.2, .3, .45, '#A99CBD');
    builder.box(toX(690), y, toZ(24), 1.8, .03, .7, '#F1D58D');
  }
  if (level === 7) {
    lounge(builder, toX(125), y, 0, 5.2, 4.1);
    dining(builder, toX(420), y, toZ(40), 5, 2);
    dining(builder, toX(375), y, toZ(120), 2.8, 1.6);
    lounge(builder, toX(590), y, toZ(120), 5.8, 2.1);
    dining(builder, toX(850), y, 0, 5.6, 4.2);
    builder.box(toX(110), y, toZ(38), 1.6, .16, .75, '#3C536B');
  }
  if (level === 8) {
    lounge(builder, toX(90), y, 0, 2.6, 4.5);
    builder.box(toX(90), y, -1.7, 2.4, .35, .4, '#AD7955');
    builder.box(toX(680), y, toZ(40), 4.1, .06, 1.4, '#D9D0E7');
    builder.box(toX(890), y, 0, 4.6, .04, 4.4, '#D7E4E8');
    builder.box(toX(950), y, 0, .45, .2, 2.8, '#5A6D82');
    for (let x = toX(835); x < toX(930); x += .6) for (let z = -1.4; z <= 1.4; z += .5) builder.box(x, y + .04, z, .26, .18, .27, '#627B92');
  }
  if (level === 9 || level === 10) {
    builder.box(2.5, y, 0, 15, .02, level === 9 ? 4.2 : 3.4, '#DBCCB0');
    for (let x = -3; x <= 10; x += 1.2) for (const side of [-1, 1]) {
      builder.box(x, y + .02, side * (level === 9 ? 1.5 : 1.15), .42, .12, .8, '#F7F1DE');
      builder.box(x, y + .14, side * (level === 9 ? 1.5 : 1.15) - .3, .42, .15, .16, '#F7F1DE');
    }
  }
  if (level === 10) {
    builder.box(-8.2, y, 0, 3.3, 1.3, 1.5, '#F3CB34');
    builder.box(-8.2, y + 1.3, 0, 3.4, .16, 1.55, '#263553');
    for (const z of [-.4, 0, .4]) builder.box(-8.4, y + 1.46, z, 2.7, .18, .16, '#566371');
  }
}

export function createVesselModel(deckId: ShipDeckId, exploded: boolean, dark: boolean) {
  const active = shipDecks.find(deck => deck.id === deckId)!;
  const builder = new ModelBuilder();
  builder.slab(outline(32.8, 5.85), -1.65, '#263553', .55, 1, .18);
  builder.slab(outline(34, 6.5), -1.03, '#F1CB35', .82, 1, .13);
  builder.slab(outline(34.15, 6.52), -.19, '#FFEA73', .10);
  for (let x = -14; x < 11; x += 1.4) for (const side of [-1, 1]) {
    builder.box(x, -.62, side * 3.29, .46, .14, .025, '#263553');
  }
  for (const deck of shipDecks) {
    if (deck.level > active.level && !exploded) continue;
    const ghost = deck.level > active.level;
    const y = deckHeight(deck.level, active.level, exploded);
    const upper = deck.level >= 7;
    const length = deck.level >= 9 ? 28 : upper ? 31.7 : 33.6;
    const width = deck.level === 10 ? 4.1 : deck.level === 9 ? 5 : 6.35;
    const plan = svgDecks[deck.id];
    const shape = plan ? svgPlanShape(plan.outline) : outline(length, width, !upper);
    builder.slab(shape, y, ghost ? '#B7C7D0' : deck.id === deckId ? '#FAF8EF' : dark ? '#9CAEB9' : '#DCE3E3', .10, ghost ? .12 : 1);
    if (ghost) continue;
    if (plan && !deck.cabins && deck.id === deckId) {
      for (const cabin of plan.cabins) builder.box(cabin.x, y + .11, cabin.z, cabin.h * .9, .03, cabin.w * .9, '#D6E4E8');
    }
    // Thin blue edges and a ribbon of windows distinguish the ship's storeys.
    for (const side of [-1, 1]) {
      builder.box(-1.3, y - .12, side * width / 2, length - 5, .1, .035, '#344E68');
      if (deck.level >= 4 && deck.level <= 8) {
        for (let x = -14; x < 11.5; x += .72) builder.box(x, y - .41, side * width / 2, .43, .2, .025, '#506B81');
      }
      if (deck.level >= 7) {
        builder.box(-.5, y + .35, side * width / 2, length - 2, .045, .045, '#C1C9C8');
        for (let x = -length / 2 + .8; x < length / 2 - .5; x += 1.5) builder.box(x, y + .1, side * width / 2, .035, .28, .035, '#C1C9C8');
      }
    }
    if (deck.level >= 4 && deck.level <= 8 && (deck.id === deckId || exploded)) {
      for (const x of [300, 690]) {
        builder.box(toX(x), y + .1, toZ(115), .65, .25, .6, '#8199A7');
        for (let step = 0; step < 5; step++) builder.box(toX(x) - .27 + step * .11, y + .11, toZ(115), .025, .27, .47, '#DCE4E7');
      }
      builder.box(toX(320), y + .1, toZ(70), .55, .4, .5, '#7C91AB');
    }
    if (deck.id === deckId) {
      if (deck.cabins && !plan) builder.box(-.7, y + .10, toZ(96), 28, .012, .22, '#D6E4E8');
      commonSpaces(builder, deck.level, y + .11);
      // Quiet garage markings and a few parked cars are context, not cabin data.
      if (deck.level <= 3.5) for (let x = -12; x < 12; x += 2.7) for (const side of [-1, 1]) {
        builder.box(x, y + .11, side * 1.6, 1.1, .18, .5, '#9AABB3');
        builder.box(x, y + .29, side * 1.6, .55, .16, .44, '#405A73');
      }
    }
    if (deck.level === 9) for (const side of [-1, 1]) for (const x of [-9, -6.2, -3.4]) {
      builder.add(new THREE.CapsuleGeometry(.24, 1.1, 3, 8), '#E6B942', [x, y + .12, side * 2.85], new THREE.Euler(0, 0, Math.PI / 2));
    }
  }
  return builder.finish();
}

export function disposeVesselModel(model: THREE.Group) {
  model.traverse(object => {
    if (object instanceof THREE.Mesh) {
      object.geometry.dispose();
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.dispose();
    }
  });
}
