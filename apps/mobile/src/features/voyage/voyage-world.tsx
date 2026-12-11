// Décor 3D de la traversée, partagé par le widget web et la carte iPhone : mer, côtes, ports,
// route et Mega Serena placé à l'avancement demandé.
import React, { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { useFrame } from '../reservation/boat/fiber';
import { createNightVesselModel } from '../reservation/boat/night-vessel-model';
import { flatText } from '../reservation/boat/flat-text';
import { coasts, type LonLat } from './voyage-route';

export type ShipAnchor = MutableRefObject<{ position: THREE.Vector3; heading: THREE.Vector3 }>;

// Projection locale (équirectangulaire) : 1 degré de latitude = 10 unités ; nord vers -z.
const lon0 = 7.6, lat0 = 42.65, k = 10, cosLat = Math.cos(lat0 * Math.PI / 180);
export const px = ([lon]: LonLat) => (lon - lon0) * cosLat * k;
export const pz = ([, lat]: LonLat) => -(lat - lat0) * k;

export const sea = '#2F6EA8';
const land = '#EDE6CF', landSide = '#C9BD98', navy = '#252B6A', yellow = '#FFED00';
const landTop = .22, routeY = .32;
const tubular = 480, radial = 6;

// Le modèle du navire est coûteux à construire : une seule instance, réutilisée.
// Vu de l'extérieur, les ponts garages (sous le pont 4, dans la coque jaune) ne se voient pas :
// ils ne sont pas dessinés. Le modèle ne bouge pas en lui-même : ses matrices sont figées.
let shipModel: THREE.Group | null = null;
export function ship() {
  if (shipModel) return shipModel;
  const model = createNightVesselModel();
  for (const child of model.children) if (typeof child.userData.deckLevel === 'number' && child.userData.deckLevel < 4) child.visible = false;
  model.traverse(object => { object.updateMatrix(); object.matrixAutoUpdate = false; });
  return (shipModel = model);
}
// Longueur du modèle ≈ 37 unités ; ramené à ~3,6 unités (agrandi par rapport à la carte, comme une icône).
export const shipScale = .13;
const waterline = 1.9;

function Coasts({ labelScale = 1 }: { labelScale?: number }) {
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
    {mesh.label && <FlatLabel text={mesh.name} at={mesh.label} size={.75 * labelScale} color="#B4A77E" />}
  </group>)}</>;
}

function FlatLabel({ text, at, size, color, plate, offset = [0, 0] }: { text: string; at: LonLat; size: number; color: string; plate?: boolean; offset?: [number, number] }) {
  const geometry = useMemo(() => flatText(text, size), [text, size]);
  const width = (geometry.boundingBox?.max.x ?? 0) - (geometry.boundingBox?.min.x ?? 0);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <group position={[px(at) + offset[0], plate ? routeY + .12 : landTop + .08, pz(at) + offset[1]]} rotation={[-Math.PI / 2, 0, 0]}>
    {plate && <mesh position={[0, size * .35, -.12]}><planeGeometry args={[width + size * .9, size * 1.6]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={.94} /></mesh>}
    <mesh geometry={geometry}><meshBasicMaterial color={color} /></mesh>
  </group>;
}

function Port({ name, at, end, labelScale = 1 }: { name: string; at: LonLat; end: boolean; labelScale?: number }) {
  return <group>
    <mesh position={[px(at), routeY, pz(at)]}><cylinderGeometry args={[.32, .32, .18, 24]} /><meshStandardMaterial color={end ? yellow : '#FFFFFF'} /></mesh>
    <mesh position={[px(at), routeY + .1, pz(at)]}><cylinderGeometry args={[.16, .16, .04, 24]} /><meshBasicMaterial color={navy} /></mesh>
    {/* Étiquette côté terre pour le continent, côté sud pour la Corse (le cap Corse reste visible). */}
    <FlatLabel text={name} at={at} size={.6 * labelScale} color={navy} plate offset={at[1] > 43 ? [0, -1.7 * labelScale] : [1.4 * labelScale, 1.5 * labelScale]} />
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
function Ship({ route, progress, reduceMotion, anchor }: { route: LonLat[]; progress: MutableRefObject<number>; reduceMotion: boolean; anchor?: ShipAnchor }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(route.map(p => new THREE.Vector3(px(p), 0, pz(p))), false, 'centripetal'), [route]);
  const holder = useRef<THREE.Group>(null); const body = useRef<THREE.Group>(null);
  const model = useMemo(ship, []);
  useFrame(({ clock }) => {
    const t = THREE.MathUtils.clamp(progress.current, 0, 1);
    const position = curve.getPointAt(t); const tangent = curve.getTangentAt(Math.min(t, .999));
    anchor?.current.position.copy(position); anchor?.current.heading.copy(tangent);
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

/** Tout le décor ; la caméra reste propre à chaque plateforme. */
export function VoyageWorld({ route, from, to, progress, reduceMotion, anchor, labelScale }: {
  route: LonLat[]; from: { name: string; at: LonLat }; to: { name: string; at: LonLat };
  progress: MutableRefObject<number>; reduceMotion: boolean; anchor?: ShipAnchor; labelScale?: number;
}) {
  return <>
    <color attach="background" args={[sea]} />
    <hemisphereLight args={['#FFFFFF', '#5C86B0', 2.1]} />
    <directionalLight position={[-12, 24, 14]} color="#FFF6E6" intensity={2} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.02, 0]}><planeGeometry args={[400, 400]} /><meshStandardMaterial color={sea} roughness={.55} metalness={.1} /></mesh>
    <Coasts labelScale={labelScale} />
    <Route route={route} progress={progress} />
    <Port name={from.name} at={from.at} end={false} labelScale={labelScale} />
    <Port name={to.name} at={to.at} end labelScale={labelScale} />
    <Ship route={route} progress={progress} reduceMotion={reduceMotion} anchor={anchor} />
  </>;
}
