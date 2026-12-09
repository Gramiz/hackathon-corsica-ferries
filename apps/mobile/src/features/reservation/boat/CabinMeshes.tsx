import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from './fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Cabin } from '@corsica/shared';
import { createCabinLabelGeometry } from '../cabin-label-geometry';
import { toX, toZ } from './boat-view';

export function DeckCabins({ cabins, y, occupied, selected, compatible, onSelect, ghost = false,night=false }: { cabins: Cabin[]; y: number; occupied: Set<string>; selected: Set<string>; compatible: Set<string>; onSelect: (id: string) => void; ghost?: boolean;night?: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const color = useMemo(() => new THREE.Color(), []);
  const invalidate = useThree(s => s.invalidate);
  const geometry=useMemo(()=>{
    if(!night) return new THREE.BoxGeometry(1,1,1);
    const pieces=[new THREE.BoxGeometry(1,.12,1).translate(0,-.44,0),new THREE.BoxGeometry(1,1,.065).translate(0,0,-.467),new THREE.BoxGeometry(1,1,.065).translate(0,0,.467),new THREE.BoxGeometry(.065,1,.87).translate(-.467,0,0),new THREE.BoxGeometry(.065,1,.87).translate(.467,0,0)];
    const result=mergeGeometries(pieces); pieces.forEach(piece=>piece.dispose()); return result;
  },[night]);
  useEffect(()=>()=>{geometry.dispose();},[geometry]);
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
  useLayoutEffect(() => {
    if (!mesh.current) return;
    cabins.forEach((cabin, i) => {
      color.set(night ? occupied.has(cabin.id) ? '#667992' : selected.has(cabin.id) ? '#FFED00' : !compatible.has(cabin.id) ? '#8A96AA' : cabin.window ? '#D8E4EE' : '#F6ECD9' : occupied.has(cabin.id) ? '#8397A5' : selected.has(cabin.id) ? '#FFED00' : !compatible.has(cabin.id) ? '#BCC5CC' : cabin.window ? '#CBE2E8' : '#F6F4EA');
      mesh.current!.setColorAt(i, color);
    });
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    invalidate(3);
  }, [cabins, selected, occupied, compatible, color, invalidate,night]);
  function pick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    const cabin = event.instanceId === undefined ? undefined : cabins[event.instanceId];
    if (cabin && !ghost) onSelect(cabin.id);
  }
  if (!cabins.length) return null;
  return <><instancedMesh ref={mesh} args={[geometry, undefined, cabins.length]} onClick={ghost ? undefined : pick}>
    <meshLambertMaterial transparent={ghost} opacity={ghost ? 0.13 : 1} depthWrite={!ghost} emissive={night ? '#F7C67A' : '#000000'} emissiveIntensity={night ? .07 : 0} />
  </instancedMesh>{!ghost && <CabinStatusMarks cabins={cabins} y={y+.43} selected={selected} occupied={occupied} compatible={compatible} />}</>;
}
function CabinStatusMarks({ cabins,y,selected,occupied,compatible }: { cabins: Cabin[]; y: number; selected: Set<string>; occupied: Set<string>; compatible: Set<string> }) {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => { if (mesh.current) mesh.current.visible=(camera as THREE.OrthographicCamera).zoom<70; });
  const geometry = useMemo(() => {
    const positions: number[] = [];
    for (const cabin of cabins) {
      const taken = occupied.has(cabin.id); const checked = selected.has(cabin.id);
      if (!taken && !checked && compatible.has(cabin.id)) continue;
      const x=toX(cabin.x+cabin.width/2); const z=toZ(cabin.y+cabin.height/2);
      const paths = taken ? [[-.07,-.07,.07,.07],[-.07,.07,.07,-.07]] : checked ? [[-.08,0,-.02,.06],[-.02,.06,.09,-.07]] : [[-.07,0,.07,0]];
      for (const [ax,az,bx,bz] of paths) {
        const dx=bx!-ax!; const dz=bz!-az!; const length=Math.hypot(dx,dz);
        const nx=-dz/length*.013; const nz=dx/length*.013;
        positions.push(x+ax!+nx,y,z+az!+nz,x+ax!-nx,y,z+az!-nz,x+bx!+nx,y,z+bz!+nz,
          x+ax!-nx,y,z+az!-nz,x+bx!-nx,y,z+bz!-nz,x+bx!+nx,y,z+bz!+nz);
      }
    }
    const result = new THREE.BufferGeometry(); result.setAttribute('position',new THREE.Float32BufferAttribute(positions,3)); return result;
  },[cabins,y,selected,occupied,compatible]);
  useEffect(() => () => geometry.dispose(),[geometry]);
  return <mesh ref={mesh} geometry={geometry}><meshBasicMaterial color="#314958" side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-1} /></mesh>;
}
export function CabinLabels({ cabins, y }: { cabins: Cabin[]; y: number }) {
  const geometry = useMemo(() => createCabinLabelGeometry(cabins, y), [cabins, y]);
  useEffect(() => () => { geometry.dispose(); }, [geometry]);
  return <mesh geometry={geometry}><meshBasicMaterial color="#20264F" /></mesh>;
}
