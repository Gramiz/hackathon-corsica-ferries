// Scène 3D du widget « Votre trajet » (web) : mer, côtes en relief, route de la traversée
// et le Mega Serena (modèle 3D du navire) placé à l'avancement demandé.
import React, { memo, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { createNightVesselModel } from '../reservation/boat/night-vessel-model';
import { flatText } from '../reservation/boat/flat-text';
import { onLiveryLoaded } from '../reservation/boat/livery-textures';
import { coasts, type LonLat } from './voyage-route';

export type CameraMode = 'overview' | 'follow';
type Props = {
  route: LonLat[]; from: { name: string; at: LonLat }; to: { name: string; at: LonLat };
  progress: MutableRefObject<number>; mode: CameraMode; reduceMotion: boolean;
  /** Rempli par la scène : à appeler quand l'avancement change, pour redessiner une image. */
  redraw: MutableRefObject<(() => void) | null>;
};

/** Rendu à la demande : la scène n'est redessinée que si quelque chose change (pas en continu). */
function RedrawBridge({ redraw, visible }: { redraw: MutableRefObject<(() => void) | null>; visible: boolean }) {
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => {
    redraw.current = () => invalidate();
    const off = onLiveryLoaded(() => invalidate());
    return () => { redraw.current = null; off(); };
  }, [invalidate, redraw]);
  useEffect(() => { if (visible) invalidate(); }, [visible, invalidate]);
  return null;
}

// Projection locale (équirectangulaire) : 1 degré de latitude = 10 unités ; nord vers -z.
const lon0 = 7.6, lat0 = 42.65, k = 10, cosLat = Math.cos(lat0 * Math.PI / 180);
const px = ([lon]: LonLat) => (lon - lon0) * cosLat * k;
const pz = ([, lat]: LonLat) => -(lat - lat0) * k;

const sea = '#2F6EA8', land = '#EDE6CF', landSide = '#C9BD98', navy = '#252B6A', yellow = '#FFED00';
const landTop = .22, routeY = .32;
const tubular = 480, radial = 6;

// Le modèle du navire est coûteux à construire : une seule instance, réutilisée.
// Vu de l'extérieur, les ponts garages (sous le pont 4, dans la coque jaune) ne se voient pas :
// ils ne sont pas dessinés. Le modèle ne bouge pas en lui-même : ses matrices sont figées.
let shipModel: THREE.Group | null = null;
function ship() {
  if (shipModel) return shipModel;
  const model = createNightVesselModel();
  for (const child of model.children) if (typeof child.userData.deckLevel === 'number' && child.userData.deckLevel < 4) child.visible = false;
  model.traverse(object => { object.updateMatrix(); object.matrixAutoUpdate = false; });
  return (shipModel = model);
}
// Longueur du modèle ≈ 37 unités ; ramené à ~3,6 unités (agrandi par rapport à la carte, comme une icône).
const shipScale = .13, waterline = 1.9;

function Coasts() {
  const meshes = useMemo(() => coasts.map(coast => {
    const shape = new THREE.Shape(coast.points.map(p => new THREE.Vector2(px(p), -pz(p))));
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: landTop, bevelEnabled: false });
    geometry.rotateX(-Math.PI / 2);
    return { name: coast.name, geometry, label: coast.label };
  }), []);
  const materials = useMemo(() => [new THREE.MeshStandardMaterial({ color: land, roughness: 1 }), new THREE.MeshStandardMaterial({ color: landSide, roughness: 1 })], []);
  useEffect(() => () => { meshes.forEach(mesh => mesh.geometry.dispose()); materials.forEach(material => material.dispose()); }, [meshes, materials]);
  return <>{meshes.map(mesh => <group key={mesh.name}>
    <mesh geometry={mesh.geometry} material={materials} />
    {mesh.label && <FlatLabel text={mesh.name} at={mesh.label} size={.75} color="#B4A77E" />}
  </group>)}</>;
}

function FlatLabel({ text, at, size, color, plate, offset = [0, 0] }: { text: string; at: LonLat; size: number; color: string; plate?: boolean; offset?: [number, number] }) {
  const geometry = useMemo(() => flatText(text, size), [text, size]);
  const width = (geometry.boundingBox?.max.x ?? 0) - (geometry.boundingBox?.min.x ?? 0);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <group position={[px(at) + offset[0], plate ? routeY + .12 : landTop + .02, pz(at) + offset[1]]} rotation={[-Math.PI / 2, 0, 0]}>
    {plate && <mesh position={[0, size * .35, -.01]}><planeGeometry args={[width + size * .9, size * 1.6]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={.94} /></mesh>}
    <mesh geometry={geometry}><meshBasicMaterial color={color} /></mesh>
  </group>;
}

function Port({ name, at, end }: { name: string; at: LonLat; end: boolean }) {
  return <group>
    <mesh position={[px(at), routeY, pz(at)]}><cylinderGeometry args={[.32, .32, .18, 24]} /><meshStandardMaterial color={end ? yellow : '#FFFFFF'} /></mesh>
    <mesh position={[px(at), routeY + .1, pz(at)]}><cylinderGeometry args={[.16, .16, .04, 24]} /><meshBasicMaterial color={navy} /></mesh>
    {/* Étiquette côté terre pour le continent, côté sud pour la Corse (le cap Corse reste visible). */}
    <FlatLabel text={name} at={at} size={.6} color={navy} plate offset={at[1] > 43 ? [0, -1.7] : [1.4, 1.5]} />
  </group>;
}

/** Route : tracé complet en pointillés, partie parcourue en jaune (plage de dessin du tube). */
function Route({ route, progress }: { route: LonLat[]; progress: MutableRefObject<number> }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(route.map(p => new THREE.Vector3(px(p), routeY, pz(p))), false, 'centripetal'), [route]);
  const tube = useMemo(() => new THREE.TubeGeometry(curve, tubular, .1, radial, false), [curve]);
  const dashed = useMemo(() => {
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(tubular)), new THREE.LineDashedMaterial({ color: '#FFFFFF', dashSize: .35, gapSize: .25, transparent: true, opacity: .85 }));
    line.computeLineDistances(); line.position.y = .02;
    return line;
  }, [curve]);
  useEffect(() => () => { tube.dispose(); dashed.geometry.dispose(); (dashed.material as THREE.Material).dispose(); }, [tube, dashed]);
  // Le tracé jaune s'arrête à la poupe du navire au lieu de traverser la coque.
  const sternGap = useMemo(() => 2.2 / curve.getLength(), [curve]);
  useFrame(() => {
    const p = THREE.MathUtils.clamp(progress.current, 0, 1);
    const end = p >= 1 ? 1 : Math.max(0, p - sternGap);
    tube.setDrawRange(0, Math.round(end * tubular) * radial * 6);
  });
  return <>
    <primitive object={dashed} />
    <mesh geometry={tube}><meshStandardMaterial color={yellow} emissive="#8A7F00" emissiveIntensity={.35} /></mesh>
  </>;
}

/** Le navire, posé sur la route, orienté selon le cap, avec un léger roulis. */
function Ship({ route, progress, reduceMotion, anchor }: { route: LonLat[]; progress: MutableRefObject<number>; reduceMotion: boolean; anchor: MutableRefObject<{ position: THREE.Vector3; heading: THREE.Vector3 }> }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(route.map(p => new THREE.Vector3(px(p), 0, pz(p))), false, 'centripetal'), [route]);
  const holder = useRef<THREE.Group>(null); const body = useRef<THREE.Group>(null);
  const model = useMemo(ship, []);
  useFrame(({ clock }) => {
    const t = THREE.MathUtils.clamp(progress.current, 0, 1);
    const position = curve.getPointAt(t); const tangent = curve.getTangentAt(Math.min(t, .999));
    anchor.current.position.copy(position); anchor.current.heading.copy(tangent);
    const g = holder.current; if (!g) return;
    g.position.set(position.x, 0, position.z);
    g.rotation.y = Math.atan2(-tangent.z, tangent.x);
    const time = clock.elapsedTime;
    if (body.current) {
      body.current.position.y = waterline * shipScale + (reduceMotion ? 0 : Math.sin(time * 1.6) * .025);
      body.current.rotation.x = reduceMotion ? 0 : Math.sin(time * 1.1) * .025;
      body.current.rotation.z = reduceMotion ? 0 : Math.sin(time * .8) * .012;
    }
  });
  return <group ref={holder}>
    <group ref={body} scale={shipScale}><primitive object={model} dispose={null} /></group>
  </group>;
}

/** Caméra : vue d'ensemble cadrée sur la route, ou poursuite derrière le navire. */
function CameraRig({ route, mode, anchor, reduceMotion }: { route: LonLat[]; mode: CameraMode; anchor: MutableRefObject<{ position: THREE.Vector3; heading: THREE.Vector3 }>; reduceMotion: boolean }) {
  const { camera, size } = useThree();
  const target = useRef(new THREE.Vector3()); const look = useRef(new THREE.Vector3()); const first = useRef(true);
  const overview = useMemo(() => {
    const xs = route.map(px), zs = route.map(pz);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
    return { cx: (minX + maxX) / 2, cz: (minZ + maxZ) / 2, w: maxX - minX + 4.5, d: maxZ - minZ + 4.5 };
  }, [route]);
  useFrame((state, frameDelta) => {
    // En rendu à la demande, l'écart depuis l'image précédente peut être long : on le borne.
    const delta = Math.min(frameDelta, 1 / 30);
    const cam = camera as THREE.PerspectiveCamera; const aspect = size.width / Math.max(1, size.height);
    const desired = new THREE.Vector3(); const focus = new THREE.Vector3();
    if (mode === 'overview') {
      const fov = THREE.MathUtils.degToRad(cam.fov); const tilt = THREE.MathUtils.degToRad(58);
      // Cadre étroit (téléphone) : plus de marge latérale pour garder les étiquettes des ports.
      const span = Math.max((overview.w + (aspect < 1.3 ? 3.5 : 0)) / aspect, overview.d * 1.15);
      const distance = span / (2 * Math.tan(fov / 2)) * 1.05;
      focus.set(overview.cx, 0, overview.cz + overview.d * .04);
      desired.set(focus.x, Math.sin(tilt) * distance, focus.z + Math.cos(tilt) * distance);
    } else {
      const { position, heading } = anchor.current; const back = heading.clone().setY(0).normalize();
      focus.copy(position).addScaledVector(back, 1.2);
      desired.copy(position).addScaledVector(back, -7).add(new THREE.Vector3(0, 4.2, 0)).add(new THREE.Vector3(-back.z, 0, back.x).multiplyScalar(2.2));
    }
    const ease = first.current || reduceMotion ? 1 : 1 - Math.exp(-delta * 3);
    first.current = false;
    target.current.lerp(desired, ease); look.current.lerp(focus, ease);
    if (ease === 1 || (target.current.distanceTo(desired) < .005 && look.current.distanceTo(focus) < .005)) { target.current.copy(desired); look.current.copy(focus); }
    else state.invalidate(); // la caméra glisse encore : une image de plus
    cam.position.copy(target.current); cam.lookAt(look.current);
  });
  return null;
}

/** Aucun rendu quand la carte est hors de l'écran. */
function useOnScreen(node: MutableRefObject<HTMLDivElement | null>) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (!node.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setVisible(!!entry?.isIntersecting), { rootMargin: '80px' });
    observer.observe(node.current); return () => observer.disconnect();
  }, [node]);
  return visible;
}

export const VoyageScene = memo(function VoyageScene({ route, from, to, progress, mode, reduceMotion, redraw }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(root);
  const anchor = useRef({ position: new THREE.Vector3(), heading: new THREE.Vector3(1, 0, 0) });
  // Construire le navire 3D bloque le fil principal : on attend la fin de l'apparition des cartes.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number }).requestIdleCallback;
    const timer = setTimeout(() => { if (idle) idle(() => setReady(true), { timeout: 1000 }); else setReady(true); }, 600);
    return () => clearTimeout(timer);
  }, []);
  return <div ref={root} className="voyage-scene" role="img" aria-label={`Carte 3D du trajet ${from.name} → ${to.name} avec le navire à sa position`}>
    {!ready ? <div className="voyage-loading cf-loading-box" role="status"><span className="cf-loading cf-loading--light">Chargement de la carte…</span></div> : <Canvas frameloop={visible ? 'demand' : 'never'} dpr={[1, 1.5]} camera={{ fov: 38, near: .1, far: 400, position: [0, 40, 30] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      fallback={<p className="voyage-fallback">La vue 3D n’est pas disponible sur cet appareil.</p>}>
      <RedrawBridge redraw={redraw} visible={visible} />
      <color attach="background" args={[sea]} />
      <fog attach="fog" args={[sea, 45, 95]} />
      <hemisphereLight args={['#FFFFFF', '#5C86B0', 2.1]} />
      <directionalLight position={[-12, 24, 14]} color="#FFF6E6" intensity={2} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.02, 0]}><planeGeometry args={[400, 400]} /><meshStandardMaterial color={sea} roughness={.55} metalness={.1} /></mesh>
      <Coasts />
      <Route route={route} progress={progress} />
      <Port name={from.name} at={from.at} end={false} />
      <Port name={to.name} at={to.at} end />
      <Ship route={route} progress={progress} reduceMotion={reduceMotion} anchor={anchor} />
      <CameraRig route={route} mode={mode} anchor={anchor} reduceMotion={reduceMotion} />
    </Canvas>}
  </div>;
});
