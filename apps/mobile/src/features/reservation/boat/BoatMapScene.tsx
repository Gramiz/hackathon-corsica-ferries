import React, { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { PanResponder, View, type GestureResponderEvent } from 'react-native';
import { Canvas, useFrame, useThree } from './fiber';
import { isLiveryReady } from './livery-textures';
import { MapCamera,Vessel } from './BoatContents';
import * as THREE from 'three';
import { shipDecks } from '@corsica/shared';
import { anchorView, angleDelta, clamp, deckHeight, nightDeckHeight, maxZoom, minZoom, normalizeBoatView, pointOnDeck, type MapViewport, type SceneMotion } from './boat-view';
type Props = import('./scene-types').BoatSceneProps;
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
  viewport.current.fitBottom = props.padding.fitBottom;
  const motion = useRef<SceneMotion>({ view: normalizeBoatView(props.view), display: normalizeBoatView(props.view), moving: false, blockTapUntil: 0 });
  const gesture = useRef({ signature: '', distance: 0, angle: 0, view: props.view, anchor: { x: 0, z: 0 } });
  useLayoutEffect(() => {
    motion.current.view = normalizeBoatView(props.view); motion.current.requestFrame?.();
  }, [props.view, props.deckId, props.exploded, props.padding.top, props.padding.bottom,props.padding.fitBottom]);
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
      <MapCamera motion={motion} viewport={viewport} height={(props.night ? nightDeckHeight : deckHeight)(level,level,props.exploded) + .12} labelsRef={labelsRef} dark={props.dark} night={props.night} reduceMotion={props.reduceMotion} />
      <ambientLight intensity={.7} /><directionalLight position={[-10,25,12]} intensity={.9} />
      {/* Snap deck geometry on phones: no half-hidden interiors while a native sheet transitions.
          Camera movement still follows the system Reduce Motion preference above. */}
      <Vessel deckId={props.deckId} cabins={props.cabins} occupied={props.occupied} selected={props.selected} compatible={props.compatible} onSelect={selectCabin} exploded={props.exploded} dark={props.dark} night={props.night} reduceMotion relatives={props.relatives} highlight={props.highlight} guide={props.guide} onSelectDeck={props.onSelectDeck} selectedPoi={props.selectedPoi} onSelectPoi={selectPoi} labelsRef={labelsRef} motion={motion} />
      <SceneReady onReady={props.onReady} />
    </Canvas>
  </View>;
});

function SceneReady({ onReady }: { onReady?: () => void }) {
  const invalidate = useThree(state => state.invalidate);
  const frames = useRef(0); const sent = useRef(false); const frame = useRef<number | null>(null);
  useEffect(() => () => { if (frame.current !== null) cancelAnimationFrame(frame.current); }, []);
  useFrame(() => {
    if (sent.current || !onReady) return;
    if (!isLiveryReady() || ++frames.current < 3) { invalidate(); return; }
    sent.current = true;
    // The next animation frame runs after R3F has submitted this frame to native GL.
    frame.current = requestAnimationFrame(onReady);
  });
  return null;
}
