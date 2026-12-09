import { BufferGeometry, Float32BufferAttribute, ShapeGeometry } from 'three';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import typeface from '../../../assets/helvetiker_regular.typeface.json';

const font = new FontLoader().parse(typeface);
const glyphs = new Map<string, { positions: Float32Array; advance: number }>();
function glyph(character: string) {
  if (!glyphs.has(character)) {
    const shape = new ShapeGeometry(font.generateShapes(character, 1), 1);
    const flat = shape.index ? shape.toNonIndexed() : shape;
    glyphs.set(character, { positions: new Float32Array(flat.getAttribute('position').array), advance: (font.data.glyphs[character] ?? font.data.glyphs['?'])!.ha / font.data.resolution });
    if (flat !== shape) flat.dispose();
    shape.dispose();
  }
  return glyphs.get(character)!;
}
export function flatText(text: string, size: number) {
  const letters = [...text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'")].map(glyph);
  const positions: number[] = [];
  let cursor = -letters.reduce((sum, item) => sum + item.advance, 0) * size / 2;
  for (const letter of letters) {
    for (let i = 0; i < letter.positions.length; i += 3) positions.push(cursor + letter.positions[i]! * size, letter.positions[i + 1]! * size, 0);
    cursor += letter.advance * size;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  return geometry;
}
