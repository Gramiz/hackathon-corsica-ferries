import React, { memo,useEffect,useLayoutEffect,useMemo,useRef } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { shipDecks } from '@corsica/shared';
import { MapCamera,Vessel } from './BoatContents';
import { anchorView,angleDelta,clamp,deckHeight,nightDeckHeight,initialBoatView,mapCenterX,maxZoom,minZoom,normalizeBoatView,pointOnDeck,type MapViewport,type SceneMotion } from './boat-view';
import type { BoatSceneProps } from './scene-types';

export const BoatScene = memo(function BoatScene(props: BoatSceneProps) {
  const live=useRef(props); live.current=props;
  const root=useRef<HTMLDivElement>(null); const labelsRef=useRef<THREE.Group>(null);
  const viewport=useRef<MapViewport>({ width: 390,height: 844,...props.padding });
  Object.assign(viewport.current,props.padding);
  const motion=useRef<SceneMotion>({ view: normalizeBoatView(props.view),display: normalizeBoatView(props.view),moving: false,blockTapUntil: 0 });
  const pointers=useRef(new Map<number,{ x: number;y: number }>());
  const start=useRef({ signature: '',x: 0,y: 0,distance: 0,angle: 0,view: { ...props.view },anchor: { x: 0,z: 0 },orbit: false });
  const wheelTimer=useRef<ReturnType<typeof setTimeout> | null>(null);
  useLayoutEffect(() => { motion.current.view=normalizeBoatView(props.view); motion.current.requestFrame?.(); },[props.view,props.deckId,props.exploded,props.padding.top,props.padding.bottom,props.padding.left,props.padding.right]);
  function sample() {
    const points=[...pointers.current.entries()].sort((a,b) => a[0]-b[0]).slice(0,2);
    const a=points[0]?.[1]; const b=points[1]?.[1];
    return { signature: points.map(point => point[0]).join(':'),x: a ? b ? (a.x+b.x)/2 : a.x : 0,y: a ? b ? (a.y+b.y)/2 : a.y : 0,distance: a && b ? Math.hypot(b.x-a.x,b.y-a.y) : 0,angle: a && b ? Math.atan2(b.y-a.y,b.x-a.x) : 0 };
  }
  function rebase(orbit=start.current.orbit) {
    const next=sample(); const rect=root.current!.getBoundingClientRect();
    start.current={ ...next,view: { ...motion.current.view },anchor: pointOnDeck(motion.current.view,next.x-rect.left,next.y-rect.top,viewport.current),orbit };
  }
  function publish() { motion.current.requestFrame?.(); live.current.onView({ ...motion.current.view }); }
  function finish() {
    if (motion.current.moving) { motion.current.blockTapUntil=Date.now()+180; motion.current.moving=false; publish(); }
  }
  useEffect(() => {
    const node=root.current!;
    const wheel=(event: WheelEvent) => {
      event.preventDefault(); const rect=node.getBoundingClientRect(); const view=motion.current.view;
      const anchor=pointOnDeck(view,event.clientX-rect.left,event.clientY-rect.top,viewport.current);
      const delta=event.deltaY*(event.deltaMode===1 ? 16 : event.deltaMode===2 ? viewport.current.height : 1);
      view.zoom=clamp(view.zoom*Math.exp(-clamp(delta,-200,200)*.002),minZoom,maxZoom);
      anchorView(view,anchor,event.clientX-rect.left,event.clientY-rect.top,viewport.current);
      motion.current.blockTapUntil=Date.now()+180; motion.current.requestFrame?.();
      if (wheelTimer.current) clearTimeout(wheelTimer.current);
      wheelTimer.current=setTimeout(publish,100);
    };
    const blur=() => { pointers.current.clear(); finish(); };
    node.addEventListener('wheel',wheel,{ passive: false }); window.addEventListener('blur',blur);
    return () => { node.removeEventListener('wheel',wheel); window.removeEventListener('blur',blur); if (wheelTimer.current) clearTimeout(wheelTimer.current); };
  },[]);
  const selectCabin=useMemo(() => (id: string) => { if (!motion.current.moving && Date.now()>=motion.current.blockTapUntil) live.current.onSelect(id); },[]);
  const selectPoi=useMemo(() => (id: string) => live.current.onSelectPoi(id),[]);
  const selectDeck=useMemo(() => (id: Parameters<NonNullable<BoatSceneProps['onSelectDeck']>>[0]) => live.current.onSelectDeck?.(id),[]);
  const level=shipDecks.find(deck => deck.id===props.deckId)!.level;
  return <div ref={root} tabIndex={0} role="region" aria-label="Navire en 3D. Glisser pour déplacer, molette pour zoomer, clic droit pour tourner. Cliquez sur un pont pour y descendre. Le plan 2D, accessible au clavier, est disponible dans les commandes."
    style={{ flex: 1,width: '100%',height: '100%',minHeight: 0,touchAction: 'none',outlineOffset: -3,cursor: 'grab' }}
    onContextMenu={event => event.preventDefault()}
    onPointerDown={event => {
      if (event.button!==0 && event.button!==2) return;
      if (!pointers.current.size) Object.assign(motion.current.view,motion.current.display);
      pointers.current.set(event.pointerId,{ x: event.clientX,y: event.clientY }); rebase(event.button===2 || event.shiftKey);
    }}
    onPointerMove={event => {
      if (!pointers.current.has(event.pointerId)) return;
      pointers.current.set(event.pointerId,{ x: event.clientX,y: event.clientY }); const next=sample();
      if (next.signature!==start.current.signature) { rebase(); return; }
      if (!motion.current.moving && Math.hypot(next.x-start.current.x,next.y-start.current.y)<5 && !next.distance) return;
      if (!motion.current.moving) { motion.current.moving=true; event.currentTarget.setPointerCapture(event.pointerId); }
      const view=motion.current.view; Object.assign(view,start.current.view);
      if (next.distance && start.current.distance>10) {
        view.zoom=clamp(start.current.view.zoom*next.distance/start.current.distance,minZoom,maxZoom);
        const angle=angleDelta(next.angle-start.current.angle); view.yaw=start.current.view.yaw+Math.sign(angle)*Math.max(0,Math.abs(angle)-.08);
      } else if (start.current.orbit) {
        view.yaw+=(next.x-start.current.x)*.006; view.tilt=clamp(view.tilt+(next.y-start.current.y)*.004,.7,1.565);
      }
      const rect=event.currentTarget.getBoundingClientRect();
      anchorView(view,start.current.anchor,next.x-rect.left,next.y-rect.top,viewport.current); motion.current.requestFrame?.();
    }}
    onPointerUp={event => {
      pointers.current.delete(event.pointerId);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      if (pointers.current.size) rebase(); else finish();
    }}
    onPointerCancel={() => { pointers.current.clear(); finish(); }}
    onLostPointerCapture={event => { if (pointers.current.has(event.pointerId)) { pointers.current.delete(event.pointerId); if (pointers.current.size) rebase(); else finish(); } }}
    onKeyDown={event => {
      const view=motion.current.view; const step=48; const centerX=mapCenterX(viewport.current); const centerY=viewport.current.displayCenterY ?? viewport.current.height/2;
      const anchor=pointOnDeck(view,centerX,centerY,viewport.current);
      if (event.key==='+' || event.key==='=') view.zoom=clamp(view.zoom*1.25,minZoom,maxZoom);
      else if (event.key==='-') view.zoom=clamp(view.zoom/1.25,minZoom,maxZoom);
      else if (event.key==='ArrowLeft') anchorView(view,anchor,centerX+step,centerY,viewport.current);
      else if (event.key==='ArrowRight') anchorView(view,anchor,centerX-step,centerY,viewport.current);
      else if (event.key==='ArrowUp') anchorView(view,anchor,centerX,centerY+step,viewport.current);
      else if (event.key==='ArrowDown') anchorView(view,anchor,centerX,centerY-step,viewport.current);
      else if (event.key.toLowerCase()==='r') Object.assign(view,initialBoatView);
      else return;
      event.preventDefault(); Object.assign(view,normalizeBoatView(view)); publish();
    }}>
    <Canvas orthographic camera={{ position: [-25,34,3],near: .1,far: 180,zoom: 14 }} frameloop="demand" dpr={[1,1.5]} gl={{ antialias: true,alpha: !!props.night,powerPreference: 'high-performance' }} fallback={<div role="status">Le rendu 3D est indisponible. Utilisez le bouton « Liste des cabines ».</div>}>
      <MapCamera motion={motion} viewport={viewport} height={(props.night ? nightDeckHeight(level,level,props.exploded) : deckHeight(level,level,props.exploded))+.12} labelsRef={labelsRef} dark={props.dark} night={props.night} reduceMotion={props.reduceMotion} />
      {props.night ? <><hemisphereLight args={['#FFFFFF','#AFC4DA',2.3]} /><directionalLight position={[-10,22,12]} color="#FFF8EC" intensity={2.1} /><directionalLight position={[12,8,-14]} color="#DCE8F7" intensity={1.0} /></> : <><ambientLight intensity={.7} /><directionalLight position={[-10,25,12]} intensity={.9} /></>}
      <Vessel {...props} onSelect={selectCabin} onSelectPoi={selectPoi} onSelectDeck={props.onSelectDeck ? selectDeck : undefined} labelsRef={labelsRef} motion={motion} />
    </Canvas>
  </div>;
});
