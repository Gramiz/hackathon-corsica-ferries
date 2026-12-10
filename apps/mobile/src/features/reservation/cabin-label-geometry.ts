import { BufferGeometry, Float32BufferAttribute, ShapeGeometry } from 'three';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import type { Cabin } from '@corsica/shared';
import typeface from '../../assets/helvetiker_regular.typeface.json';

// Ten flat glyphs are triangulated once, rather than extruding hundreds of labels
// whenever a deck appears. The cached arrays are CPU data, not GPU resources.
const font = new FontLoader().parse(typeface);
const digits = new Map<string, { positions: Float32Array; advance: number }>();
for (const digit of '0123456789') {
  const indexed = new ShapeGeometry(font.generateShapes(digit, 1), 1);
  const flat = indexed.toNonIndexed();
  digits.set(digit, {
    positions: new Float32Array(flat.getAttribute('position').array),
    advance: font.data.glyphs[digit]!.ha / font.data.resolution,
  });
  flat.dispose(); indexed.dispose();
}

export function createCabinLabelGeometry(cabins: Cabin[], y: number) {
  const positions: number[] = [];
  for (const cabin of cabins) {
    const x = (cabin.x + cabin.width / 2) / 1000 * 32 - 16;
    const z = (cabin.y + cabin.height / 2 - 90) / 180 * 5.8;
    // Numéro seul : les cabines sont comprises dans le billet, aucun prix n'est affiché.
    for (const [label, size, offset] of [[cabin.id, 0.15, 0.06]] as const) {
      const glyphs = [...label].map(digit => digits.get(digit)).filter(glyph => glyph !== undefined);
      let cursor = -glyphs.reduce((sum, glyph) => sum + glyph.advance, 0) / 2;
      for (const glyph of glyphs) {
        for (let i = 0; i < glyph.positions.length; i += 3) {
          positions.push(x + (cursor + glyph.positions[i]!) * size, y, z + offset - glyph.positions[i + 1]! * size);
        }
        cursor += glyph.advance;
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.computeBoundingSphere();
  return geometry;
}
