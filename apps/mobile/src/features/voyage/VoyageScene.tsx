// Scène 3D du widget « Votre trajet » (web) : mer, côtes en relief, route de la traversée
// et le Mega Serena (modèle 3D du navire) placé à l'avancement demandé.
import React, { memo, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { onLiveryLoaded } from '../reservation/boat/livery-textures';
import { registerIntroPreload } from '../intro/intro-state';
import { type LonLat } from './voyage-route';
import { px, pz, sea, ship, VoyageWorld } from './voyage-world';

// Navire 3D construit pendant l'écran « Démarrer » du site, avant que le visiteur lance l'animation.
registerIntroPreload(() => { ship(); });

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
      <fog attach="fog" args={[sea, 45, 95]} />
      <VoyageWorld route={route} from={from} to={to} progress={progress} reduceMotion={reduceMotion} anchor={anchor} />
      <CameraRig route={route} mode={mode} anchor={anchor} reduceMotion={reduceMotion} />
    </Canvas>}
  </div>;
});
