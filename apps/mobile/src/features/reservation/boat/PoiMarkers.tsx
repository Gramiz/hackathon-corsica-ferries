import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber/native';
import * as THREE from 'three';
import type { RefObject } from 'react';
import { flatText } from './flat-text';
import { poiColor, type ShipPoi } from './ship-pois';
import { toX, toZ, type SceneMotion } from './boat-view';

function iconGeometry(poi: ShipPoi) {
  let paths: number[][];
  if (poi.category === 'food') paths = [[-4,-6,-4,6],[-7,6,-7,1,-1,1,-1,6],[-4,6,-4,1],[5,-6,5,6,2,2,5,2]];
  else if (poi.category === 'exit') paths = [[-1,-6,-6,-6,-6,6,-1,6],[0,0,8,0],[4,4,8,0,4,-4]];
  else if (poi.category === 'access' && poi.id.startsWith('lift')) paths = [[-6,-6,-6,6,6,6,6,-6,-6,-6],[-3,0,-1,3,1,0],[0,-1,2,-4,4,-1]];
  else if (poi.category === 'access') paths = [[-7,-5,-3,-5,-3,-1,1,-1,1,3,6,3],[2,6,6,6,6,2]];
  else if (poi.category === 'lounge') paths = [[-6,-4,-6,2,4,2,4,-4,-6,-4],[4,1,7,1,7,-2,4,-2],[-7,-6,6,-6]];
  else paths = [[0,-6,0,2],[-2,5,2,5]];
  const points: number[] = [];
  // Filled strokes keep a readable weight on native GL, whose line width is
  // often limited to one physical pixel on Retina screens.
  for (const path of paths) for (let i = 0; i < path.length - 2; i += 2) {
    const x = path[i]!; const y = path[i+1]!; const endX = path[i+2]!; const endY = path[i+3]!;
    const length = Math.hypot(endX-x,endY-y); if (!length) continue;
    const nx = -(endY-y) / length * .8; const ny = (endX-x) / length * .8;
    points.push(x+nx,y+ny,0,x-nx,y-ny,0,endX+nx,endY+ny,0,
      x-nx,y-ny,0,endX-nx,endY-ny,0,endX+nx,endY+ny,0);
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return geometry;
}
function PoiMarker({ poi, y, selected, motion, onSelect }: { poi: ShipPoi; y: number; selected: boolean; motion: RefObject<SceneMotion>; onSelect: (id: string) => void }) {
  const billboard = useRef<THREE.Group>(null); const label = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const text = useMemo(() => flatText(poi.shortLabel, 11), [poi.shortLabel]);
  const icon = useMemo(() => iconGeometry(poi), [poi]);
  const width = Math.max(30, (text.boundingBox?.max.x ?? 0) - (text.boundingBox?.min.x ?? 0) + 14);
  const color = poiColor(poi.category);
  useEffect(() => () => { text.dispose(); icon.dispose(); }, [text, icon]);
  useFrame(() => {
    if (!billboard.current) return;
    billboard.current.quaternion.copy(camera.quaternion);
    billboard.current.scale.setScalar(1 / (camera as THREE.OrthographicCamera).zoom);
    if (label.current) label.current.visible = selected || (!motion.current.moving && (poi.category !== 'access' || motion.current.display.zoom >= 2.2));
  });
  function pick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    if (!motion.current.moving && Date.now() >= motion.current.blockTapUntil) onSelect(poi.id);
  }
  return <group position={[toX(poi.x), y + .85, toZ(poi.y)]}>
    <group ref={billboard} onClick={pick}>
      <mesh position={[0,0,-.2]} renderOrder={20}><circleGeometry args={[selected ? 15 : 12,24]} /><meshBasicMaterial color={selected ? '#FFED00' : '#FFFFFF'} depthTest={false} depthWrite={false} /></mesh>
      <mesh renderOrder={21}><circleGeometry args={[10,24]} /><meshBasicMaterial color={color} depthTest={false} depthWrite={false} /></mesh>
      <mesh geometry={icon} position={[0,0,.1]} renderOrder={22}><meshBasicMaterial color="#FFFFFF" side={THREE.DoubleSide} depthTest={false} depthWrite={false} /></mesh>
      <mesh position={[0,0,.2]}><planeGeometry args={[44,44]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
      <group ref={label} position={[0,-24,0]}>
        <mesh position={[0,4,0]} renderOrder={23}><planeGeometry args={[width,20]} /><meshBasicMaterial color="#FFFFFF" depthTest={false} depthWrite={false} /></mesh>
        <mesh geometry={text} position={[0,0,.1]} renderOrder={24}><meshBasicMaterial color="#20264F" depthTest={false} depthWrite={false} /></mesh>
      </group>
    </group>
  </group>;
}
export function PoiMarkers({ pois, y, selected, motion, onSelect }: { pois: ShipPoi[]; y: number; selected: string | null; motion: RefObject<SceneMotion>; onSelect: (id: string) => void }) {
  return <>{pois.map(poi => <PoiMarker key={poi.id} poi={poi} y={y} selected={poi.id === selected} motion={motion} onSelect={onSelect} />)}</>;
}
