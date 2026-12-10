import React, { memo, useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame,useThree,type ThreeEvent } from './fiber';
import * as THREE from 'three';
import { cabinDecks, shipDecks } from '@corsica/shared';
import { angleDelta,deckHeight,nightDeckHeight,mapCenterX,mapTargetCenterY,mapScale,type MapViewport,type SceneMotion } from './boat-view';
import { createVesselModel,disposeVesselModel } from './vessel-model';
import { createNightVesselModel } from './night-vessel-model';
import { onLiveryLoaded } from './livery-textures';
import { CabinLabels,DeckCabins } from './CabinMeshes';
import { PoiMarkers } from './PoiMarkers';
import { SelectedCabinMarker } from './SelectedCabinMarker';
import { GuideOverlay } from './GuideOverlay';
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

type VesselProps = Pick<Props, 'deckId' | 'cabins' | 'occupied' | 'selected' | 'compatible' | 'onSelect' | 'exploded' | 'dark' | 'night' | 'selectedPoi' | 'onSelectPoi' | 'relatives' | 'highlight' | 'onSelectDeck' | 'guide'> & {
  reduceMotion?: boolean;
  guideReduceMotion?: boolean;
  labelsRef: RefObject<THREE.Group | null>; motion: RefObject<SceneMotion>;
};
const noRelatives: Record<string, string> = {};
const noHighlight: string[] = [];
type DeckMaterial = { material: THREE.Material; base: number };
export const Vessel = memo(function Vessel({ deckId, cabins, occupied, selected, compatible, onSelect, exploded, dark, night=false, reduceMotion, guideReduceMotion=reduceMotion, selectedPoi, onSelectPoi, relatives=noRelatives, highlight=noHighlight, onSelectDeck, guide, labelsRef, motion }: VesselProps) {
  const level = shipDecks.find(deck => deck.id === deckId)!.level;
  const model = useMemo(() => night ? createNightVesselModel() : createVesselModel(deckId, exploded, dark), [night,night ? null : deckId,night ? null : exploded,night ? null : dark]);
  const invalidate = useThree(state => state.invalidate);
  // Ponts du modèle et leurs matériaux, pour les fondus de changement de pont.
  const nightDecks=useMemo(()=>night ? model.children.filter(child=>child.userData.deckLevel!==undefined).map(group=>{
    const materials: DeckMaterial[]=[]; const meshes: THREE.Mesh[]=[];
    group.traverse(object=>{ if(object instanceof THREE.Mesh) { meshes.push(object); for(const material of [object.material].flat()) materials.push({ material, base: material.opacity }); } });
    group.userData.fade=-1;
    return { group, level: group.userData.deckLevel as number, materials, meshes };
  }) : [],[night,model]);
  useLayoutEffect(() => { invalidate(3); },[model,selected,occupied,compatible,selectedPoi,invalidate]);
  // Images de la livrée (logo de la coque, tête de Maure) : redessiner à leur arrivée.
  useEffect(() => onLiveryLoaded(() => invalidate(2)), [invalidate]);
  useEffect(() => () => disposeVesselModel(model), [model]);
  // Pont actif opaque ; ponts inférieurs translucides ; ponts supérieurs qui s'envolent et s'estompent.
  const fadeTarget=(deckLevel:number)=>exploded ? 1 : deckLevel===level ? 1 : deckLevel<level ? (deckLevel===3.5 ? 0 : .32) : 0;
  const applyFade=(item: typeof nightDecks[number], fade:number)=>{
    item.group.userData.fade=fade;
    item.group.visible=fade>.01;
    for(const { material, base } of item.materials) {
      material.transparent=fade<.999 || base<1; material.opacity=base*fade; material.depthWrite=fade>.6 && base>=1;
    }
    // Un pont effacé n'intercepte plus les clics (calque hors du rayon de sélection).
    for(const mesh of item.meshes) { if(fade>.2) mesh.layers.enable(0); else mesh.layers.disable(0); }
  };
  useLayoutEffect(()=>{
    // Premier affichage (fade=-1) ou mouvement réduit : état final appliqué tout de suite.
    for(const item of nightDecks) if(reduceMotion || (item.group.userData.fade as number)<0) {
      applyFade(item,fadeTarget(item.level));
      item.group.position.y=nightDeckHeight(item.level,level,exploded)+(item.level>level && !exploded ? 3.2 : 0);
    }
    invalidate(3);
  },[nightDecks,level,exploded,reduceMotion,invalidate]);
  useFrame((_,delta) => {
    if (!night) return;
    let moving=false;
    const blend=reduceMotion ? 1 : 1-Math.exp(-Math.min(delta,.05)*9);
    for (const item of nightDecks) {
      const child=item.group;
      const target=nightDeckHeight(item.level,level,exploded)+(item.level>level && !exploded ? 3.2 : 0);
      child.position.y+=(target-child.position.y)*blend;
      const fade=child.userData.fade as number; const goal=fadeTarget(item.level);
      if(Math.abs(goal-fade)>.004) { applyFade(item,fade+(goal-fade)*blend); moving=true; }
      else if(fade!==goal) applyFade(item,goal);
      if(Math.abs(target-child.position.y)>.002) moving=true;
    }
    if(moving) invalidate();
  });
  const occupiedSet = useMemo(() => new Set(occupied), [occupied]);
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const compatibleSet = useMemo(() => new Set(compatible), [compatible]);
  const relativeMap = useMemo(() => new Map(Object.entries(relatives)), [relatives]);
  const highlightSet = useMemo(() => new Set(highlight), [highlight]);
  const byDeck = useMemo(() => cabinDecks.map(deck => ({ deck, cabins: cabins.filter(cabin => cabin.deck === deck) })), [cabins]);
  const pois = useMemo(() => shipPois.filter(poi => poi.deck === deckId), [deckId]);
  const activeY = night ? nightDeckHeight(level,level,exploded) : deckHeight(level, level, exploded);
  const markedCabins=useMemo(()=>cabins.filter(cabin=>String(cabin.deck)===deckId && selectedSet.has(cabin.id)),[cabins,deckId,selectedSet]);
  // Clic sur un autre pont visible dans la 3D : on y descend (ou on y remonte en mode éclaté).
  const pickDeck=(event: ThreeEvent<MouseEvent>)=>{
    if(!onSelectDeck || motion.current.moving || Date.now()<motion.current.blockTapUntil) return;
    for(const hit of event.intersections) {
      let object: THREE.Object3D | null=hit.object; let deckLevel: number | undefined;
      while(object && deckLevel===undefined) { deckLevel=object.userData.deckLevel as number | undefined; object=object.parent; }
      if(deckLevel===undefined) continue;
      const entry=nightDecks.find(item=>item.level===deckLevel);
      if(!entry || (entry.group.userData.fade as number)<.2) continue;
      event.stopPropagation();
      if(deckLevel===level) return;
      const target=shipDecks.find(deck=>deck.level===deckLevel);
      if(target) onSelectDeck(target.id);
      return;
    }
  };
  return <group>
    <primitive object={model} dispose={null} onClick={night ? pickDeck : undefined} />
    {byDeck.map(item => (String(item.deck) === deckId || exploded) && <DeckLayer key={item.deck} height={night ? nightDeckHeight(item.deck,level,exploded) : deckHeight(item.deck,level,exploded)} animate={night && !reduceMotion}>
      <DeckCabins cabins={item.cabins} y={.1} occupied={occupiedSet} selected={selectedSet} compatible={compatibleSet} relatives={relativeMap} highlight={highlightSet} onSelect={onSelect} ghost={String(item.deck) !== deckId} reduceMotion={reduceMotion} />
      {String(item.deck) === deckId && <group ref={labelsRef}><CabinLabels cabins={item.cabins} y={.56} /></group>}
    </DeckLayer>)}
    {guide && <DeckLayer height={activeY} animate={night && !reduceMotion}><GuideOverlay data={guide} reduceMotion={!!guideReduceMotion} /></DeckLayer>}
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

