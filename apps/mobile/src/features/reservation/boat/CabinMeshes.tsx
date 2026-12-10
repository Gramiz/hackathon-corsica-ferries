import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from './fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Cabin } from '@corsica/shared';
import { createCabinLabelGeometry } from '../cabin-label-geometry';
import { toX, toZ } from './boat-view';
import { flatText } from './flat-text';

// Codes couleur communs à la 3D, au plan 2D et à la légende.
export const cabinColors = {
  free: '#FFFFFF', freeEdge: '#AEB4C4', selected: '#FFED00', navy: '#252B6A', pmr: '#0A74DA',
  taken: '#B9BFCC', takenMark: '#5B6275', group: '#7B4DD8', groupSoft: '#DCCFF7', filtered: '#E6E8EF',
} as const;
export type CabinState = 'selected' | 'group' | 'taken' | 'filtered' | 'pmr' | 'free';
export function cabinState(cabin: Cabin, sets: { selected: Set<string>; relatives: Map<string, string> | Record<string, string>; occupied: Set<string>; compatible: Set<string> }): CabinState {
  const relative = sets.relatives instanceof Map ? sets.relatives.has(cabin.id) : cabin.id in sets.relatives;
  if (sets.selected.has(cabin.id)) return 'selected';
  if (relative) return 'group';
  if (sets.occupied.has(cabin.id)) return 'taken';
  if (!sets.compatible.has(cabin.id)) return 'filtered';
  return cabin.accessible ? 'pmr' : 'free';
}
const fill: Record<CabinState, string> = { selected: cabinColors.selected, group: cabinColors.group, taken: cabinColors.taken, filtered: cabinColors.filtered, pmr: cabinColors.pmr, free: cabinColors.free };

export function DeckCabins({ cabins, y, occupied, selected, compatible, relatives, highlight, onSelect, ghost = false, reduceMotion = false }: {
  cabins: Cabin[]; y: number; occupied: Set<string>; selected: Set<string>; compatible: Set<string>; relatives: Map<string, string>; highlight: Set<string>;
  onSelect: (id: string) => void; ghost?: boolean; reduceMotion?: boolean;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const color = useMemo(() => new THREE.Color(), []);
  const invalidate = useThree(s => s.invalidate);
  // Cabine ouverte (plancher et cloisons) : les cloisons dessinent la bordure grise.
  const geometry = useMemo(() => {
    const pieces = [new THREE.BoxGeometry(1, .12, 1).translate(0, -.44, 0), new THREE.BoxGeometry(1, 1, .065).translate(0, 0, -.467), new THREE.BoxGeometry(1, 1, .065).translate(0, 0, .467), new THREE.BoxGeometry(.065, 1, .87).translate(-.467, 0, 0), new THREE.BoxGeometry(.065, 1, .87).translate(.467, 0, 0)];
    const result = mergeGeometries(pieces); pieces.forEach(piece => piece.dispose()); return result;
  }, []);
  useEffect(() => () => { geometry.dispose(); }, [geometry]);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const position = new THREE.Vector3(); const scale = new THREE.Vector3(); const rotation = new THREE.Quaternion();
    cabins.forEach((cabin, i) => {
      position.set(toX(cabin.x + cabin.width / 2), y + 0.21, toZ(cabin.y + cabin.height / 2));
      scale.set(cabin.width / 1000 * 32, 0.4, cabin.height / 180 * 5.8);
      matrix.compose(position, rotation, scale);
      mesh.current!.setMatrixAt(i, matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere(); invalidate(3);
  }, [cabins, y, matrix, invalidate]);
  const paint = (pulse: number) => {
    if (!mesh.current) return;
    cabins.forEach((cabin, i) => {
      const state = cabinState(cabin, { selected, relatives, occupied, compatible });
      if (highlight.has(cabin.id) && (state === 'free' || state === 'pmr')) color.set(cabinColors.free).lerp(new THREE.Color(cabinColors.groupSoft), reduceMotion ? 1 : .35 + .65 * pulse);
      else color.set(fill[state]);
      mesh.current!.setColorAt(i, color);
    });
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  };
  useLayoutEffect(() => { paint(1); invalidate(3); }, [cabins, selected, occupied, compatible, relatives, highlight, color, invalidate, reduceMotion]);
  // Voisines libres proposées : pulsation douce (désactivée si l'utilisateur limite les animations).
  useFrame(({ clock }) => {
    if (ghost || reduceMotion || !highlight.size) return;
    paint((Math.sin(clock.elapsedTime * 3.2) + 1) / 2); invalidate();
  });
  function pick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    const cabin = event.instanceId === undefined ? undefined : cabins[event.instanceId];
    if (cabin && !ghost) onSelect(cabin.id);
  }
  if (!cabins.length) return null;
  return <><instancedMesh ref={mesh} args={[geometry, undefined, cabins.length]} onClick={ghost ? undefined : pick}>
    <meshLambertMaterial transparent={ghost} opacity={ghost ? 0.13 : 1} depthWrite={!ghost} />
  </instancedMesh>{!ghost && <CabinStatusMarks cabins={cabins} y={y + .43} selected={selected} occupied={occupied} compatible={compatible} relatives={relatives} />}
  {!ghost && <RelativeInitials cabins={cabins} y={y + .45} relatives={relatives} />}</>;
}

/** Coche (sélection), croix (réservée), anneau (PMR), tiret (hors filtres) visibles en vue d'ensemble. */
function CabinStatusMarks({ cabins, y, selected, occupied, compatible, relatives }: { cabins: Cabin[]; y: number; selected: Set<string>; occupied: Set<string>; compatible: Set<string>; relatives: Map<string, string> }) {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => { if (mesh.current) mesh.current.visible = (camera as THREE.OrthographicCamera).zoom < 70; });
  const geometry = useMemo(() => {
    const positions: number[] = []; const colors: number[] = []; const tint = new THREE.Color();
    for (const cabin of cabins) {
      const state = cabinState(cabin, { selected, relatives, occupied, compatible });
      if (state === 'free' || state === 'group') continue;
      const x = toX(cabin.x + cabin.width / 2); const z = toZ(cabin.y + cabin.height / 2);
      const ring = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; const b = (i + 1) / 10 * Math.PI * 2; return [Math.cos(a) * .075, Math.sin(a) * .075, Math.cos(b) * .075, Math.sin(b) * .075]; });
      const paths = state === 'taken' ? [[-.07, -.07, .07, .07], [-.07, .07, .07, -.07]] : state === 'selected' ? [[-.08, 0, -.02, .06], [-.02, .06, .09, -.07]] : state === 'pmr' ? ring : [[-.07, 0, .07, 0]];
      tint.set(state === 'taken' ? cabinColors.takenMark : state === 'pmr' ? '#FFFFFF' : cabinColors.navy);
      for (const [ax, az, bx, bz] of paths) {
        const dx = bx! - ax!; const dz = bz! - az!; const length = Math.hypot(dx, dz);
        const width = state === 'pmr' ? .011 : .014;
        const nx = -dz / length * width; const nz = dx / length * width;
        positions.push(x + ax! + nx, y, z + az! + nz, x + ax! - nx, y, z + az! - nz, x + bx! + nx, y, z + bz! + nz,
          x + ax! - nx, y, z + az! - nz, x + bx! - nx, y, z + bz! - nz, x + bx! + nx, y, z + bz! + nz);
        for (let k = 0; k < 6; k++) colors.push(tint.r, tint.g, tint.b);
      }
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    result.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return result;
  }, [cabins, y, selected, occupied, compatible, relatives]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh ref={mesh} geometry={geometry}><meshBasicMaterial vertexColors side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-1} /></mesh>;
}

/** Initiales des proches posées à plat sur leurs cabines (violet). */
function RelativeInitials({ cabins, y, relatives }: { cabins: Cabin[]; y: number; relatives: Map<string, string> }) {
  const geometry = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (const cabin of cabins) {
      const initials = relatives.get(cabin.id); if (!initials) continue;
      const text = flatText(initials, .16);
      text.computeBoundingBox(); const box = text.boundingBox!;
      // flatText dessine dans le plan XY : on le couche sur le pont, lisible depuis le bord bâbord.
      text.translate(-(box.max.x + box.min.x) / 2, -(box.max.y + box.min.y) / 2, 0).rotateX(-Math.PI / 2).translate(toX(cabin.x + cabin.width / 2), y, toZ(cabin.y + cabin.height / 2));
      parts.push(text);
    }
    if (!parts.length) return null;
    const merged = mergeGeometries(parts); parts.forEach(part => part.dispose()); return merged;
  }, [cabins, y, relatives]);
  useEffect(() => () => { geometry?.dispose(); }, [geometry]);
  if (!geometry) return null;
  return <mesh geometry={geometry}><meshBasicMaterial color="#FFFFFF" side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-2} /></mesh>;
}
export function CabinLabels({ cabins, y }: { cabins: Cabin[]; y: number }) {
  const geometry = useMemo(() => createCabinLabelGeometry(cabins, y), [cabins, y]);
  useEffect(() => () => { geometry.dispose(); }, [geometry]);
  return <mesh geometry={geometry}><meshBasicMaterial color="#20264F" /></mesh>;
}
