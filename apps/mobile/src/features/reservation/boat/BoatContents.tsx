import React, { memo, useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame,useThree } from './fiber';
import * as THREE from 'three';
import { shipDecks } from '@corsica/shared';
import { angleDelta,deckHeight,nightDeckHeight,mapCenterX,mapTargetCenterY,mapScale,type MapViewport,type SceneMotion } from './boat-view';
import { createVesselModel,disposeVesselModel } from './vessel-model';
import { createNightVesselModel } from './night-vessel-model';
import { CabinLabels,DeckCabins } from './CabinMeshes';
import { PoiMarkers } from './PoiMarkers';
import { SelectedCabinMarker } from './SelectedCabinMarker';
import { shipPois } from './ship-pois';
import type { BoatSceneProps as Props } from './scene-types';

export function MapCamera({ motion, viewport, height, labelsRef, dark, night=false, reduceMotion }: {
  motion: RefObject<SceneMotion>; viewport: RefObject<MapViewport>; height: number;
  labelsRef: RefObject<THREE.Group | null>; dark: boolean; night?: boolean; reduceMotion: boolean;
}) {
  const { camera, gl, size, invalidate } = useThree();
  const focalHeight = useRef(height);
  const centerY = useRef(mapTargetCenterY(viewport.current));
  const vectors = useMemo(() => ({ target: new THREE.Vector3(), up: new THREE.Vector3(),right: new THREE.Vector3() }), []);
  useLayoutEffect(() => {
    viewport.current.width = size.width; viewport.current.height = size.height;
    motion.current.requestFrame = () => invalidate(motion.current.moving ? 1 : 3);
    gl.setClearColor(night ? '#101A3A' : dark ? '#12232D' : '#E4EEF1', night ? 0 : 1);
    invalidate(3);
    return () => { motion.current.requestFrame = undefined; };
  }, [motion, viewport, size, gl, dark, night, invalidate]);
  useLayoutEffect(() => { invalidate(3); }, [height, reduceMotion, invalidate]);
  useFrame((_, delta) => {
    const state = motion.current; const display = state.display; const target = state.view;
    const blend = state.moving || reduceMotion ? 1 : 1 - Math.exp(-Math.min(delta, 1 / 30) * 18);
    display.yaw += angleDelta(target.yaw - display.yaw) * blend;
    for (const key of ['tilt','zoom','panX','panZ'] as const) display[key] += (target[key] - display[key]) * blend;
    focalHeight.current += (height - focalHeight.current) * blend;
    const targetCenter = mapTargetCenterY(viewport.current);
    centerY.current += (targetCenter-centerY.current)*blend;
    const difference = Math.abs(angleDelta(target.yaw - display.yaw)) + Math.abs(target.tilt - display.tilt) + Math.abs(target.zoom - display.zoom) + Math.abs(target.panX - display.panX) + Math.abs(target.panZ - display.panZ) + Math.abs(height - focalHeight.current) + Math.abs(targetCenter-centerY.current)/100;
    const animating = difference > .0005;
    if (!animating) { Object.assign(display, target); focalHeight.current = height; centerY.current = targetCenter; }
    viewport.current.displayCenterY = centerY.current;
    const ortho = camera as THREE.OrthographicCamera;
    const scale = mapScale(viewport.current) * display.zoom;
    if (ortho.zoom !== scale) { ortho.zoom = scale; ortho.updateProjectionMatrix(); }
    const horizontal = Math.cos(display.tilt) * 42;
    vectors.target.set(display.panX, focalHeight.current, display.panZ);
    ortho.position.set(display.panX + Math.sin(display.yaw) * horizontal, focalHeight.current + Math.sin(display.tilt) * 42, display.panZ + Math.cos(display.yaw) * horizontal);
    ortho.lookAt(vectors.target);
    // Keep the useful map area between the floating controls and bottom sheet.
    vectors.up.set(0,1,0).applyQuaternion(ortho.quaternion);
    const offset = (centerY.current - size.height / 2) / scale;
    ortho.position.addScaledVector(vectors.up, offset);
    vectors.target.addScaledVector(vectors.up, offset);
    vectors.right.set(1,0,0).applyQuaternion(ortho.quaternion);
    const horizontalOffset = -(mapCenterX(viewport.current)-size.width/2)/scale;
    ortho.position.addScaledVector(vectors.right,horizontalOffset);
    vectors.target.addScaledVector(vectors.right,horizontalOffset);
    ortho.lookAt(vectors.target); ortho.updateMatrixWorld();
    if (labelsRef.current) labelsRef.current.visible = !state.moving && !animating && scale >= 70;
    if (animating) invalidate();
  });
  return null;
}

type VesselProps = Pick<Props, 'deckId' | 'cabins' | 'occupied' | 'selected' | 'compatible' | 'onSelect' | 'exploded' | 'dark' | 'night' | 'selectedPoi' | 'onSelectPoi'> & {
  reduceMotion?: boolean;
  labelsRef: RefObject<THREE.Group | null>; motion: RefObject<SceneMotion>;
};
export const Vessel = memo(function Vessel({ deckId, cabins, occupied, selected, compatible, onSelect, exploded, dark, night=false, reduceMotion, selectedPoi, onSelectPoi, labelsRef, motion }: VesselProps) {
  const level = shipDecks.find(deck => deck.id === deckId)!.level;
  const model = useMemo(() => night ? createNightVesselModel() : createVesselModel(deckId, exploded, dark), [night,night ? null : deckId,night ? null : exploded,night ? null : dark]);
  const invalidate = useThree(state => state.invalidate);
  const nightDecks=useMemo(()=>night ? model.children.filter(child=>child.userData.deckLevel!==undefined) : [],[night,model]);
  useLayoutEffect(() => { invalidate(3); },[model,selected,occupied,compatible,selectedPoi,invalidate]);
  useEffect(() => () => disposeVesselModel(model), [model]);
  useLayoutEffect(()=>{
    for (const child of nightDecks) {
      const childLevel=child.userData.deckLevel as number;
      child.visible=(childLevel<=level || exploded) && (childLevel!==3.5 || childLevel===level);
      child.traverse(object=>{if(object instanceof THREE.Mesh) {
        const material=object.material as THREE.MeshLambertMaterial;
        material.transparent=childLevel>level; material.opacity=childLevel>level ? .08 : 1; material.depthWrite=childLevel<=level;
      }});
    }
    invalidate(3);
  },[nightDecks,level,exploded,invalidate]);
  useFrame((_,delta) => {
    if (!night) return;
    let moving=false;
    for (const child of nightDecks) {
      const childLevel=child.userData.deckLevel as number;
      const target=nightDeckHeight(childLevel,level,exploded)+(childLevel>level ? 2 : 0);
      const blend=reduceMotion ? 1 : 1-Math.exp(-Math.min(delta,.05)*12);
      child.position.y+=(target-child.position.y)*blend;
      if(Math.abs(target-child.position.y)>.002) moving=true;
    }
    if(moving) invalidate();
  });
  const occupiedSet = useMemo(() => new Set(occupied), [occupied]);
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const compatibleSet = useMemo(() => new Set(compatible), [compatible]);
  const byDeck = useMemo(() => [4,5,6].map(deck => ({ deck, cabins: cabins.filter(cabin => cabin.deck === deck) })), [cabins]);
  const pois = useMemo(() => shipPois.filter(poi => poi.deck === deckId), [deckId]);
  const activeY = night ? nightDeckHeight(level,level,exploded) : deckHeight(level, level, exploded);
  const markedCabins=useMemo(()=>cabins.filter(cabin=>String(cabin.deck)===deckId && selectedSet.has(cabin.id)),[cabins,deckId,selectedSet]);
  return <group>
    <primitive object={model} dispose={null} />
    {byDeck.map(item => (String(item.deck) === deckId || exploded) && <DeckLayer key={item.deck} height={night ? nightDeckHeight(item.deck,level,exploded) : deckHeight(item.deck,level,exploded)} animate={night && !reduceMotion}>
      <DeckCabins cabins={item.cabins} y={.1} occupied={occupiedSet} selected={selectedSet} compatible={compatibleSet} onSelect={onSelect} ghost={String(item.deck) !== deckId} night={night} />
      {String(item.deck) === deckId && <group ref={labelsRef}><CabinLabels cabins={item.cabins} y={.56} /></group>}
    </DeckLayer>)}
    <PoiMarkers pois={pois} y={activeY} selected={selectedPoi} motion={motion} onSelect={onSelectPoi} />
    {night && <SelectedCabinMarker cabins={markedCabins} y={activeY+.7} motion={motion} onSelect={onSelect} />}
  </group>;
});

function DeckLayer({height,animate,children}:{height:number;animate:boolean;children:React.ReactNode}) {
  const ref=useRef<THREE.Group>(null); const invalidate=useThree(state=>state.invalidate);
  useFrame((_,delta)=>{
    if(!ref.current) return;
    ref.current.position.y+=(height-ref.current.position.y)*(animate ? 1-Math.exp(-Math.min(delta,.05)*12) : 1);
    if(Math.abs(height-ref.current.position.y)>.002) invalidate();
  });
  useLayoutEffect(()=>{invalidate(3);},[height,animate,invalidate]);
  return <group ref={ref} position={[0,animate ? height-.65 : height,0]}>{children}</group>;
}

