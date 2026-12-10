import * as THREE from 'three';

// Images de la livrée Corsica Ferries (fond jaune rendu transparent) : le logo complet peint sur
// la coque et la tête de Maure de la cheminée. Chargées une fois, partagées par tous les modèles ;
// la scène est redessinée à leur arrivée (rendu à la demande).
type Livery = { hull: THREE.Texture; moor: THREE.Texture };
let livery: Livery | null = null;
const listeners = new Set<() => void>();
function load(url: string) {
  const texture = new THREE.TextureLoader().load(url, () => listeners.forEach(listener => listener()));
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}
/** Textures de la livrée, ou null hors navigateur (pas d'images servies). */
export function liveryTextures(): Livery | null {
  if (typeof document === 'undefined') return null;
  return livery ??= { hull: load('/images/logo-coque.png'), moor: load('/images/tete-de-maure.png') };
}
export function onLiveryLoaded(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export function isLiveryReady() { return true; }
/** Plaque plane portant une image de la livrée, tournée vers l'extérieur du flanc. */
export function liveryDecal(texture: THREE.Texture, x: number, y: number, z: number, side: 1 | -1, width: number, height: number) {
  const material = new THREE.MeshBasicMaterial({ map: texture, alphaTest: .4, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.position.set(x, y, z); if (side === -1) mesh.rotation.y = Math.PI;
  mesh.raycast = () => undefined;
  return mesh;
}
