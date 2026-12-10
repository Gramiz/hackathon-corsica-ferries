import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree, type ThreeEvent } from './fiber';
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
// Bulle du nom : pilule arrondie avec une petite pointe vers l'icône (largeur w, hauteur h).
function bubble(w: number, h: number, grow = 0) {
  const W = w + grow * 2; const H = h + grow * 2; const r = H / 2; const tip = 5 + grow;
  const shape = new THREE.Shape();
  shape.moveTo(-W / 2 + r, -H / 2); shape.lineTo(W / 2 - r, -H / 2);
  shape.absarc(W / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(tip, H / 2); shape.lineTo(0, H / 2 + tip); shape.lineTo(-tip, H / 2);
  shape.lineTo(-W / 2 + r, H / 2);
  shape.absarc(-W / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  return new THREE.ShapeGeometry(shape, 12);
}
function PoiMarker({ poi, y, selected, motion, onSelect }: { poi: ShipPoi; y: number; selected: boolean; motion: RefObject<SceneMotion>; onSelect: (id: string) => void }) {
  const billboard = useRef<THREE.Group>(null); const label = useRef<THREE.Group>(null);
  const { camera } = useThree(); const invalidate = useThree(state => state.invalidate);
  // Nom du lieu affiché seulement au survol (ou une fois le lieu sélectionné, au toucher).
  const [hovered, setHovered] = useState(false);
  useEffect(() => { invalidate(); }, [hovered, invalidate]);
  useEffect(() => () => { if (hovered && typeof document !== 'undefined') document.body.style.cursor = ''; }, [hovered]);
  const text = useMemo(() => flatText(poi.shortLabel, 11), [poi.shortLabel]);
  const icon = useMemo(() => iconGeometry(poi), [poi]);
  const width = Math.max(34, (text.boundingBox?.max.x ?? 0) - (text.boundingBox?.min.x ?? 0) + 24);
  const color = poiColor(poi.category);
  const shapes = useMemo(() => ({ fill: bubble(width, 22), border: bubble(width, 22, 1.6), shadow: bubble(width, 22, 1) }), [width]);
  useEffect(() => () => { text.dispose(); icon.dispose(); Object.values(shapes).forEach(shape => shape.dispose()); }, [text, icon, shapes]);
  useFrame(() => {
    if (!billboard.current) return;
    billboard.current.quaternion.copy(camera.quaternion);
    billboard.current.scale.setScalar(1 / (camera as THREE.OrthographicCamera).zoom);
    if (label.current) label.current.visible = selected || (hovered && !motion.current.moving);
  });
  function pick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    if (!motion.current.moving && Date.now() >= motion.current.blockTapUntil) onSelect(poi.id);
  }
  return <group position={[toX(poi.x), y + .85, toZ(poi.y)]}>
    <group ref={billboard} onClick={pick}
      onPointerOver={event => { event.stopPropagation(); setHovered(true); if (typeof document !== 'undefined') document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHovered(false); if (typeof document !== 'undefined') document.body.style.cursor = ''; }}>
      <mesh position={[0,0,-.2]} renderOrder={20}><circleGeometry args={[selected ? 15 : 12,24]} /><meshBasicMaterial color={selected ? '#FFED00' : '#FFFFFF'} depthTest={false} depthWrite={false} /></mesh>
      <mesh renderOrder={21}><circleGeometry args={[10,24]} /><meshBasicMaterial color={color} depthTest={false} depthWrite={false} /></mesh>
      <mesh geometry={icon} position={[0,0,.1]} renderOrder={22}><meshBasicMaterial color="#FFFFFF" side={THREE.DoubleSide} depthTest={false} depthWrite={false} /></mesh>
      <mesh position={[0,0,.2]}><planeGeometry args={[44,44]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
      {/* Bulle du nom : ombre douce, liseré à la couleur du lieu, fond blanc arrondi. */}
      <group ref={label} position={[0,-32,0]}>
        <mesh geometry={shapes.shadow} position={[1.2,-2.4,0]} renderOrder={23}><meshBasicMaterial color="#20264F" transparent opacity={.16} depthTest={false} depthWrite={false} /></mesh>
        <mesh geometry={shapes.border} renderOrder={24}><meshBasicMaterial color={color} depthTest={false} depthWrite={false} /></mesh>
        <mesh geometry={shapes.fill} renderOrder={25}><meshBasicMaterial color="#FFFFFF" depthTest={false} depthWrite={false} /></mesh>
        <mesh geometry={text} position={[0,-4,.1]} renderOrder={26}><meshBasicMaterial color="#20264F" depthTest={false} depthWrite={false} /></mesh>
      </group>
    </group>
  </group>;
}
export function PoiMarkers({ pois, y, selected, motion, onSelect }: { pois: ShipPoi[]; y: number; selected: string | null; motion: RefObject<SceneMotion>; onSelect: (id: string) => void }) {
  return <>{pois.map(poi => <PoiMarker key={poi.id} poi={poi} y={y} selected={poi.id === selected} motion={motion} onSelect={onSelect} />)}</>;
}
