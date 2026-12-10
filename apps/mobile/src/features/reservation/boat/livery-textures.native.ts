import * as THREE from 'three';

type Livery = { hull: THREE.Texture; moor: THREE.Texture };
let livery: Livery | null = null;
let pending = 0;
const listeners = new Set<() => void>();
const finish = () => { pending--; listeners.forEach(listener => listener()); };
function load(source: number) {
  pending++;
  // Fiber/native patches TextureLoader to resolve bundled Expo assets on iOS/Android.
  const texture = new THREE.TextureLoader().load(source as unknown as string, finish, undefined, finish);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
export function liveryTextures(): Livery {
  return livery ??= {
    hull: load(require('../../../../public/images/logo-coque.png')),
    moor: load(require('../../../../public/images/tete-de-maure.png')),
  };
}
export function isLiveryReady() { return livery !== null && pending === 0; }
export function onLiveryLoaded(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export function liveryDecal(texture: THREE.Texture, x: number, y: number, z: number, side: 1 | -1, width: number, height: number) {
  const material = new THREE.MeshBasicMaterial({ map: texture, alphaTest: .4, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.position.set(x, y, z); if (side === -1) mesh.rotation.y = Math.PI;
  mesh.raycast = () => undefined;
  return mesh;
}
