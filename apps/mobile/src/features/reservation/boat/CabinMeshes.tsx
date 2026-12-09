import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useThree, type ThreeEvent } from '@react-three/fiber/native';
import * as THREE from 'three';
import type { Cabin } from '@corsica/shared';
import { createCabinLabelGeometry } from '../cabin-label-geometry';
import { toX, toZ } from './boat-view';

export function DeckCabins({ cabins, y, occupied, selected, compatible, onSelect, ghost = false }: { cabins: Cabin[]; y: number; occupied: Set<string>; selected: Set<string>; compatible: Set<string>; onSelect: (id: string) => void; ghost?: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const color = useMemo(() => new THREE.Color(), []);
  const invalidate = useThree(s => s.invalidate);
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
    mesh.current.computeBoundingSphere(); invalidate();
  }, [cabins, y, matrix, invalidate]);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    cabins.forEach((cabin, i) => {
      color.set(selected.has(cabin.id) ? '#FFED00' : occupied.has(cabin.id) ? '#9EAFBB' : !compatible.has(cabin.id) ? '#BBC2CC' : cabin.window ? '#CEE0E5' : '#F6F4EA');
      mesh.current!.setColorAt(i, color);
    });
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    invalidate();
  }, [cabins, selected, occupied, compatible, color, invalidate]);
  function pick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    const cabin = event.instanceId === undefined ? undefined : cabins[event.instanceId];
    if (cabin && !ghost) onSelect(cabin.id);
  }
  if (!cabins.length) return null;
  return <instancedMesh ref={mesh} args={[undefined, undefined, cabins.length]} onClick={ghost ? undefined : pick}>
    <boxGeometry args={[1, 1, 1]} /><meshLambertMaterial transparent={ghost} opacity={ghost ? 0.13 : 1} depthWrite={!ghost} />
  </instancedMesh>;
}
export function CabinLabels({ cabins, y }: { cabins: Cabin[]; y: number }) {
  const geometry = useMemo(() => createCabinLabelGeometry(cabins, y), [cabins, y]);
  useEffect(() => () => { geometry.dispose(); }, [geometry]);
  return <mesh geometry={geometry}><meshBasicMaterial color="#20264F" /></mesh>;
}
