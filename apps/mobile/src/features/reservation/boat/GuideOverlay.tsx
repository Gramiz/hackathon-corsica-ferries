import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from './fiber';
import { toX, toZ } from './boat-view';

// Calque de guidage posé sur le pont affiché : trajet, « Vous êtes ici » (avec le halo
// d'incertitude du suivi par capteurs), destination et places de parking des garages.
// Coordonnées reçues dans le repère du plan 2D (x 0..1040, y 0..180).
export type GuideSpotState = 'mine' | 'group' | 'free';
export interface GuideOverlayData {
  route: { x: number; y: number }[];
  here?: { x: number; y: number; radius: number } | null;
  target?: { x: number; y: number } | null;
  spots?: { id: string; x: number; y: number; width: number; height: number; state: GuideSpotState }[];
}
const unitsPerMetre = 0.2122;
const noRaycast = () => null;
const planeGeometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const discGeometry = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
const colors = { route: '#252B6A', routeEdge: '#FFFFFF', here: '#0A74DA', target: '#FFED00', navy: '#252B6A', mine: '#FFED00', group: '#7B4DD8', free: '#E3E8F2' } as const;

export function GuideOverlay({ data, reduceMotion }: { data: GuideOverlayData; reduceMotion: boolean }) {
  const materials = useMemo(() => ({
    route: new THREE.MeshBasicMaterial({ color: colors.route }),
    edge: new THREE.MeshBasicMaterial({ color: colors.routeEdge }),
    halo: new THREE.MeshBasicMaterial({ color: colors.here, transparent: true, opacity: .18, depthWrite: false }),
    here: new THREE.MeshBasicMaterial({ color: colors.here }),
    white: new THREE.MeshBasicMaterial({ color: '#FFFFFF' }),
    target: new THREE.MeshLambertMaterial({ color: colors.target, emissive: colors.target, emissiveIntensity: .25 }),
    navy: new THREE.MeshBasicMaterial({ color: colors.navy }),
    mine: new THREE.MeshBasicMaterial({ color: colors.mine }),
    group: new THREE.MeshBasicMaterial({ color: colors.group }),
    free: new THREE.MeshBasicMaterial({ color: colors.free, transparent: true, opacity: .85 }),
  }), []);
  // Segments du trajet : un ruban marine bordé de blanc, posé au-dessus du plancher.
  const segments = useMemo(() => data.route.slice(1).map((point, i) => {
    const a = data.route[i]!; const ax = toX(a.x); const az = toZ(a.y); const bx = toX(point.x); const bz = toZ(point.y);
    return { x: (ax + bx) / 2, z: (az + bz) / 2, length: Math.hypot(bx - ax, bz - az), angle: -Math.atan2(bz - az, bx - ax) };
  }), [data.route]);
  return <group>
    {data.spots?.map(spot => <mesh key={spot.id} raycast={noRaycast} geometry={planeGeometry} material={materials[spot.state]}
      position={[toX(spot.x + spot.width / 2), .16, toZ(spot.y + spot.height / 2)]} scale={[spot.width * .032 * .92, 1, spot.height * .0322 * .86]} />)}
    {segments.map((segment, i) => <group key={i} position={[segment.x, .2, segment.z]} rotation={[0, segment.angle, 0]}>
      <mesh raycast={noRaycast} geometry={planeGeometry} material={materials.edge} scale={[segment.length + .16, 1, .2]} />
      <mesh raycast={noRaycast} geometry={planeGeometry} material={materials.route} scale={[segment.length + .1, 1, .11]} position={[0, .01, 0]} />
    </group>)}
    {data.route.slice(1, -1).map((point, i) => <mesh key={`joint-${i}`} raycast={noRaycast} geometry={discGeometry} material={materials.route} position={[toX(point.x), .215, toZ(point.y)]} scale={.055} />)}
    {data.here && <HereMarker x={toX(data.here.x)} z={toZ(data.here.y)} radius={Math.max(.25, data.here.radius * unitsPerMetre)} materials={materials} reduceMotion={reduceMotion} />}
    {data.target && <TargetPin x={toX(data.target.x)} z={toZ(data.target.y)} materials={materials} reduceMotion={reduceMotion} />}
  </group>;
}

type Materials = Record<'halo' | 'here' | 'white' | 'target' | 'navy', THREE.Material>;
function HereMarker({ x, z, radius, materials, reduceMotion }: { x: number; z: number; radius: number; materials: Materials; reduceMotion: boolean }) {
  const halo = useRef<THREE.Mesh>(null); const invalidate = useThree(state => state.invalidate);
  useFrame(({ clock }) => {
    if (!halo.current) return;
    const pulse = reduceMotion ? 1 : 1 + Math.sin(clock.elapsedTime * 2.4) * .06;
    halo.current.scale.setScalar(radius * pulse);
    if (!reduceMotion) invalidate();
  });
  return <group position={[x, .23, z]}>
    <mesh ref={halo} raycast={noRaycast} geometry={discGeometry} material={materials.halo} scale={radius} />
    <mesh raycast={noRaycast} geometry={discGeometry} material={materials.white} scale={.2} position={[0, .01, 0]} />
    <mesh raycast={noRaycast} geometry={discGeometry} material={materials.here} scale={.14} position={[0, .02, 0]} />
  </group>;
}
const cone = new THREE.ConeGeometry(.16, .42, 20).rotateX(Math.PI);
const ball = new THREE.SphereGeometry(.2, 24, 16);
const ring = new THREE.TorusGeometry(.2, .035, 10, 32).rotateX(Math.PI / 2);
function TargetPin({ x, z, materials, reduceMotion }: { x: number; z: number; materials: Materials; reduceMotion: boolean }) {
  const pin = useRef<THREE.Group>(null); const invalidate = useThree(state => state.invalidate);
  useFrame(({ clock }) => {
    if (!pin.current) return;
    pin.current.position.y = .52 + (reduceMotion ? 0 : Math.sin(clock.elapsedTime * 2) * .05);
    if (!reduceMotion) invalidate();
  });
  return <group position={[x, 0, z]}>
    <mesh raycast={noRaycast} geometry={discGeometry} material={materials.navy} scale={.16} position={[0, .22, 0]} />
    <group ref={pin} position={[0, .52, 0]}>
      <mesh raycast={noRaycast} geometry={cone} material={materials.target} position={[0, -.12, 0]} />
      <mesh raycast={noRaycast} geometry={ball} material={materials.target} position={[0, .16, 0]} />
      <mesh raycast={noRaycast} geometry={ring} material={materials.navy} position={[0, .16, 0]} />
    </group>
  </group>;
}
