import React, { memo, useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { PanResponder, View, type GestureResponderEvent } from 'react-native';
import { Canvas, useFrame, useThree } from '@react-three/fiber/native';
import * as THREE from 'three';
import { shipDecks, type Cabin, type ShipDeckId } from '@corsica/shared';
import { anchorView, angleDelta, clamp, deckHeight, mapCenterY, mapScale, maxZoom, minZoom, pointOnDeck, type BoatView, type MapViewport, type SceneMotion } from './boat-view';
import { createVesselModel, disposeVesselModel } from './vessel-model';
import { CabinLabels, DeckCabins } from './CabinMeshes';
import { PoiMarkers } from './PoiMarkers';
import { shipPois } from './ship-pois';

type Props = {
  deckId: ShipDeckId; cabins: Cabin[]; occupied: string[]; selected: string[];
  compatible: string[]; view: BoatView; onView: (view: BoatView) => void;
  onSelect: (id: string) => void; dark: boolean; exploded: boolean;
  selectedPoi: string | null; onSelectPoi: (id: string) => void;
  padding: { top: number; bottom: number }; reduceMotion: boolean;
};

function MapCamera({ motion, viewport, height, labelsRef, dark, reduceMotion }: {
  motion: RefObject<SceneMotion>; viewport: RefObject<MapViewport>; height: number;
  labelsRef: RefObject<THREE.Group | null>; dark: boolean; reduceMotion: boolean;
}) {
  const { camera, gl, size, invalidate } = useThree();
  const focalHeight = useRef(height);
  const vectors = useMemo(() => ({ target: new THREE.Vector3(), up: new THREE.Vector3() }), []);
  useLayoutEffect(() => {
    viewport.current.width = size.width; viewport.current.height = size.height;
    motion.current.requestFrame = invalidate;
    gl.setClearColor(dark ? '#12232D' : '#E4EEF1', 1);
    invalidate();
    return () => { motion.current.requestFrame = undefined; };
  }, [motion, viewport, size, gl, dark, invalidate]);
  useLayoutEffect(() => { invalidate(); }, [height, reduceMotion, invalidate]);
  useFrame((_, delta) => {
    const state = motion.current; const display = state.display; const target = state.view;
    const blend = state.moving || reduceMotion ? 1 : 1 - Math.exp(-Math.min(delta, 1 / 30) * 18);
    display.yaw += angleDelta(target.yaw - display.yaw) * blend;
    for (const key of ['tilt','zoom','panX','panZ'] as const) display[key] += (target[key] - display[key]) * blend;
    focalHeight.current += (height - focalHeight.current) * blend;
    const difference = Math.abs(angleDelta(target.yaw - display.yaw)) + Math.abs(target.tilt - display.tilt) + Math.abs(target.zoom - display.zoom) + Math.abs(target.panX - display.panX) + Math.abs(target.panZ - display.panZ) + Math.abs(height - focalHeight.current);
    const animating = difference > .0005;
    if (!animating) { Object.assign(display, target); focalHeight.current = height; }
    const ortho = camera as THREE.OrthographicCamera;
    const scale = mapScale(viewport.current) * display.zoom;
    if (ortho.zoom !== scale) { ortho.zoom = scale; ortho.updateProjectionMatrix(); }
    const horizontal = Math.cos(display.tilt) * 42;
    vectors.target.set(display.panX, focalHeight.current, display.panZ);
    ortho.position.set(display.panX + Math.sin(display.yaw) * horizontal, focalHeight.current + Math.sin(display.tilt) * 42, display.panZ + Math.cos(display.yaw) * horizontal);
    ortho.lookAt(vectors.target);
    // Keep the useful map area between the floating controls and bottom sheet.
    vectors.up.set(0,1,0).applyQuaternion(ortho.quaternion);
    const offset = (mapCenterY(viewport.current) - size.height / 2) / scale;
    ortho.position.addScaledVector(vectors.up, offset);
    vectors.target.addScaledVector(vectors.up, offset);
    ortho.lookAt(vectors.target); ortho.updateMatrixWorld();
    if (labelsRef.current) labelsRef.current.visible = !state.moving && !animating && display.zoom >= 1.8;
    if (animating) invalidate();
  });
  return null;
}

type VesselProps = Pick<Props, 'deckId' | 'cabins' | 'occupied' | 'selected' | 'compatible' | 'onSelect' | 'exploded' | 'dark' | 'selectedPoi' | 'onSelectPoi'> & {
  labelsRef: RefObject<THREE.Group | null>; motion: RefObject<SceneMotion>;
};
const Vessel = memo(function Vessel({ deckId, cabins, occupied, selected, compatible, onSelect, exploded, dark, selectedPoi, onSelectPoi, labelsRef, motion }: VesselProps) {
  const level = shipDecks.find(deck => deck.id === deckId)!.level;
  const model = useMemo(() => createVesselModel(deckId, exploded, dark), [deckId, exploded, dark]);
  useEffect(() => () => disposeVesselModel(model), [model]);
  const occupiedSet = useMemo(() => new Set(occupied), [occupied]);
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const compatibleSet = useMemo(() => new Set(compatible), [compatible]);
  const byDeck = useMemo(() => [4,5,6].map(deck => ({ deck, cabins: cabins.filter(cabin => cabin.deck === deck) })), [cabins]);
  const pois = useMemo(() => shipPois.filter(poi => poi.deck === deckId), [deckId]);
  const activeY = deckHeight(level, level, exploded);
  return <group>
    <primitive object={model} dispose={null} />
    {byDeck.map(item => (String(item.deck) === deckId || exploded) && <group key={item.deck} position={[0,deckHeight(item.deck,level,exploded),0]}>
      <DeckCabins cabins={item.cabins} y={.1} occupied={occupiedSet} selected={selectedSet} compatible={compatibleSet} onSelect={onSelect} ghost={String(item.deck) !== deckId} />
      {String(item.deck) === deckId && <group ref={labelsRef}><CabinLabels cabins={item.cabins} y={.56} /></group>}
    </group>)}
    <PoiMarkers pois={pois} y={activeY} selected={selectedPoi} motion={motion} onSelect={onSelectPoi} />
  </group>;
});

function touchSample(event: GestureResponderEvent) {
  // Identifier order remains stable when a second finger lands or leaves.
  const touches = [...event.nativeEvent.touches].sort((a,b) => a.identifier - b.identifier).slice(0,2);
  const a = touches[0]; const b = touches[1];
  return {
    signature: touches.map(touch => touch.identifier).join(':'),
    x: a ? b ? (a.pageX + b.pageX) / 2 : a.pageX : 0,
    y: a ? b ? (a.pageY + b.pageY) / 2 : a.pageY : 0,
    distance: a && b ? Math.hypot(b.pageX - a.pageX,b.pageY - a.pageY) : 0,
    angle: a && b ? Math.atan2(b.pageY - a.pageY,b.pageX - a.pageX) : 0,
  };
}
export const BoatScene = memo(function BoatScene(props: Props) {
  const live = useRef(props); live.current = props;
  const root = useRef<React.ElementRef<typeof View>>(null); const origin = useRef({ x: 0, y: 0 });
  const labelsRef = useRef<THREE.Group>(null);
  const viewport = useRef<MapViewport>({ width: 390, height: 844, ...props.padding });
  viewport.current.top = props.padding.top; viewport.current.bottom = props.padding.bottom;
  const motion = useRef<SceneMotion>({ view: { ...props.view }, display: { ...props.view }, moving: false, blockTapUntil: 0 });
  const gesture = useRef({ signature: '', distance: 0, angle: 0, view: props.view, anchor: { x: 0, z: 0 } });
  useLayoutEffect(() => {
    motion.current.view = { ...props.view }; motion.current.requestFrame?.();
  }, [props.view, props.deckId, props.exploded, props.padding.top, props.padding.bottom]);
  const selectCabin = useMemo(() => (id: string) => {
    if (!motion.current.moving && Date.now() >= motion.current.blockTapUntil) live.current.onSelect(id);
  }, []);
  const selectPoi = useMemo(() => (id: string) => live.current.onSelectPoi(id), []);
  const responder = useMemo(() => {
    function rebase(event: GestureResponderEvent) {
      const sample = touchSample(event);
      gesture.current = { ...sample, view: { ...motion.current.view }, anchor: pointOnDeck(motion.current.view, sample.x - origin.current.x, sample.y - origin.current.y, viewport.current) };
    }
    function finish() {
      motion.current.moving = false;
      motion.current.blockTapUntil = Date.now() + 180;
      motion.current.requestFrame?.();
      live.current.onView({ ...motion.current.view });
    }
    return PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => g.numberActiveTouches > 1 || (g.x0 > 24 && Math.hypot(g.dx,g.dy) > 6),
      onPanResponderGrant: event => {
        // Interrupt a button transition from the camera's actual visible pose.
        Object.assign(motion.current.view, motion.current.display);
        motion.current.moving = true; rebase(event); motion.current.requestFrame?.();
      },
      onPanResponderMove: event => {
        const sample = touchSample(event); const start = gesture.current;
        if (sample.signature !== start.signature) { rebase(event); return; }
        const next = motion.current.view;
        Object.assign(next, start.view);
        if (sample.distance && start.distance > 10) {
          next.zoom = clamp(start.view.zoom * sample.distance / start.distance,minZoom,maxZoom);
          const angle = angleDelta(sample.angle - start.angle);
          // A small dead zone avoids twisting the ship during a normal pinch.
          next.yaw = start.view.yaw + Math.sign(angle) * Math.max(0,Math.abs(angle) - .08);
        }
        anchorView(next,start.anchor,sample.x - origin.current.x,sample.y - origin.current.y,viewport.current);
        motion.current.requestFrame?.();
      },
      onPanResponderEnd: event => { if (event.nativeEvent.touches.length) rebase(event); },
      onPanResponderRelease: finish, onPanResponderTerminate: finish,
      onPanResponderTerminationRequest: () => true,
    });
  }, []);
  const level = shipDecks.find(deck => deck.id === props.deckId)!.level;
  return <View ref={root} collapsable={false} onLayout={() => root.current?.measureInWindow((x,y) => { origin.current = { x,y }; })} style={{ flex: 1 }} {...responder.panHandlers} accessible={false} importantForAccessibility="no-hide-descendants">
    <Canvas orthographic camera={{ position: [-25,34,3], near: .1, far: 180, zoom: 14 }} frameloop="demand" gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }} style={{ flex: 1 }}>
      <MapCamera motion={motion} viewport={viewport} height={deckHeight(level,level,props.exploded) + .12} labelsRef={labelsRef} dark={props.dark} reduceMotion={props.reduceMotion} />
      <ambientLight intensity={.7} /><directionalLight position={[-10,25,12]} intensity={.9} />
      <Vessel deckId={props.deckId} cabins={props.cabins} occupied={props.occupied} selected={props.selected} compatible={props.compatible} onSelect={selectCabin} exploded={props.exploded} dark={props.dark} selectedPoi={props.selectedPoi} onSelectPoi={selectPoi} labelsRef={labelsRef} motion={motion} />
    </Canvas>
  </View>;
});
