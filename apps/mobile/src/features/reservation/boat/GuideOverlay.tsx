import React, { useEffect, useMemo, useRef } from 'react';
import { Platform } from 'react-native';
import * as THREE from 'three';
import { useFrame, useThree, type ThreeEvent } from './fiber';
import { toX, toZ } from './boat-view';
import { flatText } from './flat-text';

// Calque de guidage posé sur le pont affiché : trajet, « Vous êtes ici » (avec le halo
// d'incertitude du suivi par capteurs), destination et places de parking des garages.
// Coordonnées reçues dans le repère du plan 2D (x 0..1040, y 0..180).
export type GuideSpotState = 'mine' | 'group' | 'free';
export interface GuideOverlayData {
  route: { x: number; y: number }[];
  here?: { x: number; y: number; radius: number } | null;
  target?: { x: number; y: number } | null;
  spots?: { id: string; x: number; y: number; width: number; height: number; state: GuideSpotState }[];
  /** Repères QR du trajet sur ce pont : déjà passés, le prochain à scanner (affiché en plus gros), plus loin. */
  qrs?: { id: string; x: number; y: number; state: GuideQrState }[];
  /** Clic sur le prochain QR : simule son scan (démonstration). */
  onScanQr?: (id: string) => void;
}
export type GuideQrState = 'passed' | 'next' | 'ahead';
const unitsPerMetre = 0.2122;
const noRaycast = () => null;
const planeGeometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const discGeometry = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const cylinderGeometry = new THREE.CylinderGeometry(1, 1, 1, 24);
/** Relief du ruban du trajet : socle blanc puis bande marine posée dessus. */
const ribbon = { edgeWidth: .24, edgeHeight: .06, edgeY: .21, width: .15, height: .05, y: .245 } as const;
const ribbonTop = ribbon.y + ribbon.height / 2;
// Chevron gris qui défile sur le ruban dans le sens de la marche (pointe vers +x).
const chevronGeometry = (() => {
  const shape = new THREE.Shape();
  shape.moveTo(-.05, .055); shape.lineTo(-.015, .055); shape.lineTo(.045, 0); shape.lineTo(-.015, -.055); shape.lineTo(-.05, -.055); shape.lineTo(.01, 0); shape.closePath();
  return new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
})();
const chevronSpacing = .34; const chevronSpeed = .45;
const colors = { route: '#252B6A', routeEdge: '#FFFFFF', flow: '#C3C8D4', here: '#0A74DA', target: '#FFED00', navy: '#252B6A', mine: '#FFED00', group: '#7B4DD8', free: '#E3E8F2' } as const;

export function GuideOverlay({ data, reduceMotion }: { data: GuideOverlayData; reduceMotion: boolean }) {
  const materials = useMemo(() => ({
    route: new THREE.MeshLambertMaterial({ color: colors.route }),
    edge: new THREE.MeshLambertMaterial({ color: colors.routeEdge }),
    shadow: new THREE.MeshBasicMaterial({ color: '#0B1030', transparent: true, opacity: .16, depthWrite: false }),
    flow: new THREE.MeshBasicMaterial({ color: colors.flow }),
    halo: new THREE.MeshBasicMaterial({ color: colors.here, transparent: true, opacity: .18, depthWrite: false }),
    here: new THREE.MeshBasicMaterial({ color: colors.here }),
    white: new THREE.MeshBasicMaterial({ color: '#FFFFFF' }),
    target: new THREE.MeshLambertMaterial({ color: colors.target, emissive: colors.target, emissiveIntensity: .25 }),
    navy: new THREE.MeshBasicMaterial({ color: colors.navy }),
    mine: new THREE.MeshBasicMaterial({ color: colors.mine }),
    group: new THREE.MeshBasicMaterial({ color: colors.group }),
    free: new THREE.MeshBasicMaterial({ color: colors.free, transparent: true, opacity: .85 }),
  }), []);
  // Chevrons et pulsations : 20 images/s suffisent sur téléphone. À 60, redessiner tout le navire
  // occupe le fil JavaScript en continu et fait réagir les boutons avec retard.
  const invalidate = useThree(state => state.invalidate);
  const animated = !reduceMotion && (data.route.length > 1 || !!data.here || !!data.target);
  useEffect(() => {
    if (!animated) return;
    const timer = setInterval(() => invalidate(), Platform.OS === 'web' ? 16 : 50);
    return () => clearInterval(timer);
  }, [animated, invalidate]);
  // Segments du trajet : un ruban marine en relief, bordé de blanc, avec son ombre portée sur le plancher.
  const segments = useMemo(() => data.route.slice(1).map((point, i) => {
    const a = data.route[i]!; const ax = toX(a.x); const az = toZ(a.y); const bx = toX(point.x); const bz = toZ(point.y);
    return { x: (ax + bx) / 2, z: (az + bz) / 2, length: Math.hypot(bx - ax, bz - az), angle: -Math.atan2(bz - az, bx - ax) };
  }).filter(segment => segment.length > 1e-4), [data.route]);
  return <group>
    {data.spots?.map(spot => <mesh key={spot.id} raycast={noRaycast} geometry={planeGeometry} material={materials[spot.state]}
      position={[toX(spot.x + spot.width / 2), .16, toZ(spot.y + spot.height / 2)]} scale={[spot.width * .032 * .92, 1, spot.height * .0322 * .86]} />)}
    {segments.map((segment, i) => <group key={i} position={[segment.x, 0, segment.z]} rotation={[0, segment.angle, 0]}>
      <mesh raycast={noRaycast} geometry={planeGeometry} material={materials.shadow} scale={[segment.length + .28, 1, .3]} position={[.03, .175, .04]} />
      <mesh raycast={noRaycast} geometry={boxGeometry} material={materials.edge} scale={[segment.length, ribbon.edgeHeight, ribbon.edgeWidth]} position={[0, ribbon.edgeY, 0]} />
      <mesh raycast={noRaycast} geometry={boxGeometry} material={materials.route} scale={[segment.length, ribbon.height, ribbon.width]} position={[0, ribbon.y, 0]} />
    </group>)}
    {/* Angles et extrémités arrondis (cylindres de même relief que le ruban). */}
    {data.route.length > 1 && data.route.map((point, i) => <group key={`joint-${i}`} position={[toX(point.x), 0, toZ(point.y)]}>
      <mesh raycast={noRaycast} geometry={cylinderGeometry} material={materials.edge} scale={[ribbon.edgeWidth / 2, ribbon.edgeHeight, ribbon.edgeWidth / 2]} position={[0, ribbon.edgeY, 0]} />
      <mesh raycast={noRaycast} geometry={cylinderGeometry} material={materials.route} scale={[ribbon.width / 2, ribbon.height, ribbon.width / 2]} position={[0, ribbon.y, 0]} />
    </group>)}
    {data.route.length > 1 && <RouteFlow route={data.route} material={materials.flow} reduceMotion={reduceMotion} />}
    {data.here && <HereMarker x={toX(data.here.x)} z={toZ(data.here.y)} radius={Math.max(.25, data.here.radius * unitsPerMetre)} materials={materials} reduceMotion={reduceMotion} />}
    {data.qrs?.map(qr => <QrMarker key={qr.id} x={toX(qr.x)} z={toZ(qr.y)} state={qr.state} reduceMotion={reduceMotion}
      onScan={qr.state === 'next' && data.onScanQr ? () => data.onScanQr!(qr.id) : undefined} />)}
    {data.target && <TargetPin x={toX(data.target.x)} z={toZ(data.target.y)} materials={materials} reduceMotion={reduceMotion} />}
  </group>;
}

/** Chevrons gris animés le long du trajet : ils avancent du départ vers la destination. */
function RouteFlow({ route, material, reduceMotion }: { route: { x: number; y: number }[]; material: THREE.Material; reduceMotion: boolean }) {
  const path = useMemo(() => {
    const points = route.map(point => ({ x: toX(point.x), z: toZ(point.y) }));
    const starts = [0]; for (let i = 1; i < points.length; i++) starts.push(starts[i - 1]! + Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.z - points[i - 1]!.z));
    return { points, starts, total: starts[starts.length - 1]! };
  }, [route]);
  const count = Math.max(1, Math.floor(path.total / chevronSpacing));
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const node = mesh.current; if (!node || path.total <= 0) return;
    const shift = reduceMotion ? chevronSpacing / 2 : (clock.elapsedTime * chevronSpeed) % chevronSpacing;
    let segment = 1;
    for (let n = 0; n < count; n++) {
      const d = shift + n * chevronSpacing;
      while (segment < path.points.length - 1 && path.starts[segment]! < d) segment++;
      const a = path.points[segment - 1]!; const b = path.points[segment]!;
      const span = path.starts[segment]! - path.starts[segment - 1]!; const t = span > 0 ? Math.min(1, (d - path.starts[segment - 1]!) / span) : 0;
      // Un chevron trop près d'un angle ou de la fin est rétréci pour ne pas déborder du ruban.
      const room = Math.min(d, path.total - d, path.starts[segment]! - d + .06, d - path.starts[segment - 1]! + .06);
      dummy.position.set(a.x + (b.x - a.x) * t, ribbonTop + .004, a.z + (b.z - a.z) * t);
      dummy.rotation.set(0, -Math.atan2(b.z - a.z, b.x - a.x), 0);
      dummy.scale.setScalar(Math.max(0, Math.min(1, room / .06)));
      dummy.updateMatrix(); node.setMatrixAt(n, dummy.matrix);
    }
    node.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh key={count} ref={mesh} raycast={noRaycast} args={[chevronGeometry, material, count]} frustumCulled={false} />;
}

type Materials = Record<'halo' | 'here' | 'white' | 'target' | 'navy', THREE.Material>;
function HereMarker({ x, z, radius, materials, reduceMotion }: { x: number; z: number; radius: number; materials: Materials; reduceMotion: boolean }) {
  const halo = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!halo.current) return;
    const pulse = reduceMotion ? 1 : 1 + Math.sin(clock.elapsedTime * 2.4) * .06;
    halo.current.scale.setScalar(radius * pulse);
  });
  return <group position={[x, ribbonTop + .015, z]}>
    <mesh ref={halo} raycast={noRaycast} geometry={discGeometry} material={materials.halo} scale={radius} />
    <mesh raycast={noRaycast} geometry={discGeometry} material={materials.white} scale={.2} position={[0, .01, 0]} />
    <mesh raycast={noRaycast} geometry={discGeometry} material={materials.here} scale={.14} position={[0, .02, 0]} />
  </group>;
}
const cone = new THREE.ConeGeometry(.16, .42, 20).rotateX(Math.PI);
const ball = new THREE.SphereGeometry(.2, 24, 16);
const ring = new THREE.TorusGeometry(.2, .035, 10, 32).rotateX(Math.PI / 2);
function TargetPin({ x, z, materials, reduceMotion }: { x: number; z: number; materials: Materials; reduceMotion: boolean }) {
  const pin = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!pin.current) return;
    pin.current.position.y = .52 + (reduceMotion ? 0 : Math.sin(clock.elapsedTime * 2) * .05);
  });
  return <group position={[x, 0, z]}>
    <mesh raycast={noRaycast} geometry={discGeometry} material={materials.navy} scale={.16} position={[0, ribbonTop + .01, 0]} />
    <group ref={pin} position={[0, .52, 0]}>
      <mesh raycast={noRaycast} geometry={cone} material={materials.target} position={[0, -.12, 0]} />
      <mesh raycast={noRaycast} geometry={ball} material={materials.target} position={[0, .16, 0]} />
      <mesh raycast={noRaycast} geometry={ring} material={materials.navy} position={[0, .16, 0]} />
    </group>
  </group>;
}

// ——— Repères QR ———
// Motif de QR code stylisé (21 × 21 modules) : trois carrés de repérage et des modules fixes.
const qrModules = 21;
const qrPattern = (() => {
  const on: [number, number][] = [];
  const finder = (i: number, j: number) => [[0, 0], [qrModules - 7, 0], [0, qrModules - 7]].some(([x, y]) => {
    const u = i - x!; const v = j - y!; if (u < 0 || v < 0 || u > 6 || v > 6) return null;
    return u === 0 || v === 0 || u === 6 || v === 6 || (u >= 2 && u <= 4 && v >= 2 && v <= 4);
  });
  const inFinder = (i: number, j: number) => [[0, 0], [qrModules - 7, 0], [0, qrModules - 7]].some(([x, y]) => i >= x! - 1 && i <= x! + 7 && j >= y! - 1 && j <= y! + 7);
  let seed = 7;
  for (let j = 0; j < qrModules; j++) for (let i = 0; i < qrModules; i++) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    if (inFinder(i, j) ? finder(i, j) : (i === 6 || j === 6) ? (i + j) % 2 === 0 : seed % 100 < 47) on.push([i, j]);
  }
  const positions: number[] = []; const size = 1 / qrModules;
  for (const [i, j] of on) {
    const x0 = -.5 + i * size; const y0 = .5 - (j + 1) * size; const x1 = x0 + size; const y1 = y0 + size;
    positions.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y0, 0, x1, y1, 0, x0, y1, 0);
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
})();
function roundedSquare(size: number, radius: number) {
  const h = size / 2; const shape = new THREE.Shape();
  shape.moveTo(-h + radius, -h); shape.lineTo(h - radius, -h); shape.quadraticCurveTo(h, -h, h, -h + radius);
  shape.lineTo(h, h - radius); shape.quadraticCurveTo(h, h, h - radius, h); shape.lineTo(-h + radius, h);
  shape.quadraticCurveTo(-h, h, -h, h - radius); shape.lineTo(-h, -h + radius); shape.quadraticCurveTo(-h, -h, -h + radius, -h);
  return new THREE.ShapeGeometry(shape, 6);
}
const qrCard = roundedSquare(1, .16); const qrGlow = new THREE.CircleGeometry(1, 40);
// Étiquette « Scanner ici » sous le prochain QR.
const qrTag = (() => { const g = roundedSquare(1, .5); return g; })();
const qrMaterials = {
  card: new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, depthTest: false, depthWrite: false }),
  border: new THREE.MeshBasicMaterial({ color: '#252B6A', transparent: true, depthTest: false, depthWrite: false }),
  nextBorder: new THREE.MeshBasicMaterial({ color: '#FFED00', transparent: true, depthTest: false, depthWrite: false }),
  ink: new THREE.MeshBasicMaterial({ color: '#252B6A', transparent: true, depthTest: false, depthWrite: false }),
  passedInk: new THREE.MeshBasicMaterial({ color: '#9AA0BD', transparent: true, depthTest: false, depthWrite: false }),
  glow: new THREE.MeshBasicMaterial({ color: '#FFED00', transparent: true, opacity: .35, depthTest: false, depthWrite: false }),
  shadow: new THREE.MeshBasicMaterial({ color: '#0B1030', transparent: true, opacity: .2, depthTest: false, depthWrite: false }),
  hit: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
};
function QrMarker({ x, z, state, reduceMotion, onScan }: { x: number; z: number; state: GuideQrState; reduceMotion: boolean; onScan?: () => void }) {
  const billboard = useRef<THREE.Group>(null); const glow = useRef<THREE.Mesh>(null);
  const { camera } = useThree(); const invalidate = useThree(state => state.invalidate);
  const next = state === 'next';
  // Taille à l'écran (pixels) : le prochain QR est nettement plus gros.
  const size = next ? 34 : 17;
  const label = useMemo(() => next ? flatText('Prochain QR', 10) : null, [next]);
  const labelWidth = label ? (label.boundingBox?.max.x ?? 0) - (label.boundingBox?.min.x ?? 0) + 16 : 0;
  useEffect(() => () => label?.dispose(), [label]);
  useFrame(({ clock }) => {
    if (!billboard.current) return;
    billboard.current.quaternion.copy(camera.quaternion);
    billboard.current.scale.setScalar(1 / (camera as THREE.OrthographicCamera).zoom);
    if (glow.current) { glow.current.scale.setScalar(size * (reduceMotion ? .95 : .9 + Math.sin(clock.elapsedTime * 3) * .12)); if (!reduceMotion) invalidate(); }
  });
  function scan(event: ThreeEvent<MouseEvent>) {
    if (!onScan) return; event.stopPropagation();
    if (event.delta > 6) return;
    onScan();
  }
  return <group position={[x, ribbonTop + (next ? .9 : .55), z]}>
    {/* Pied du panneau, posé sur le pont. */}
    <mesh raycast={noRaycast} geometry={cylinderGeometry} material={next ? qrMaterials.nextBorder : qrMaterials.border} scale={[.018, next ? .9 : .55, .018]} position={[0, -(next ? .45 : .275), 0]} />
    <group ref={billboard} onClick={scan}
      onPointerOver={() => { if (onScan && typeof document !== 'undefined') document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { if (typeof document !== 'undefined') document.body.style.cursor = ''; }}>
      {next && <mesh ref={glow} raycast={noRaycast} geometry={qrGlow} material={qrMaterials.glow} scale={size * .9} renderOrder={30} />}
      <mesh raycast={noRaycast} geometry={qrCard} material={qrMaterials.shadow} scale={size + 3} position={[1.2, -2, 0]} renderOrder={31} />
      <mesh raycast={noRaycast} geometry={qrCard} material={next ? qrMaterials.nextBorder : qrMaterials.border} scale={size + 3} renderOrder={32} />
      <mesh raycast={noRaycast} geometry={qrCard} material={qrMaterials.card} scale={size} position={[0, 0, .05]} renderOrder={33} />
      <mesh raycast={noRaycast} geometry={qrPattern} material={state === 'passed' ? qrMaterials.passedInk : qrMaterials.ink} scale={size * .78} position={[0, 0, .1]} renderOrder={34} />
      {label && <group position={[0, -size / 2 - 15, 0]}>
        <mesh raycast={noRaycast} geometry={qrTag} material={qrMaterials.border} scale={[labelWidth, 18, 1]} renderOrder={35} />
        <mesh raycast={noRaycast} geometry={label} material={qrMaterials.nextBorder} position={[0, -3.6, .1]} renderOrder={36} />
      </group>}
      {onScan && <mesh geometry={planeGeometryUpright} material={qrMaterials.hit} scale={size + 14} position={[0, 0, .2]} />}
    </group>
  </group>;
}
const planeGeometryUpright = new THREE.PlaneGeometry(1, 1);
