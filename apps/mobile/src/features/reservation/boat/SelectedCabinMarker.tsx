import React,{useEffect,useMemo,useRef,type RefObject} from 'react';
import * as THREE from 'three';
import type {Cabin} from '@corsica/shared';
import {useFrame} from './fiber';
import {flatText} from './flat-text';
import {toX,toZ,type SceneMotion} from './boat-view';

// One overview callout ties the actual selection to its place on the active
// deck. Constant screen size keeps it readable without labelling every cabin.
export function SelectedCabinMarker({cabins,y,motion,onSelect}:{cabins:Cabin[];y:number;motion:RefObject<SceneMotion>;onSelect:(id:string)=>void}) {
  const billboard=useRef<THREE.Group>(null);
  const label=cabins.map(cabin=>cabin.id).join(' + ');
  const text=useMemo(()=>flatText(label,12),[label]);
  const width=Math.max(68,(text.boundingBox?.max.x??0)-(text.boundingBox?.min.x??0)+24);
  const position=useMemo(()=>new THREE.Vector3(cabins.reduce((sum,cabin)=>sum+toX(cabin.x+cabin.width/2),0)/Math.max(1,cabins.length),y,cabins.reduce((sum,cabin)=>sum+toZ(cabin.y+cabin.height/2),0)/Math.max(1,cabins.length)),[cabins,y]);
  useEffect(()=>()=>text.dispose(),[text]);
  useFrame(({camera})=>{
    if(!billboard.current) return;
    billboard.current.quaternion.copy(camera.quaternion);
    billboard.current.scale.setScalar(1/(camera as THREE.OrthographicCamera).zoom);
    billboard.current.visible=!motion.current.moving && cabins.length>0;
  });
  if(!cabins.length) return null;
  return <group position={position}><group ref={billboard} onClick={event=>{event.stopPropagation(); if(!motion.current.moving && Date.now()>=motion.current.blockTapUntil) onSelect(cabins[0]!.id);}}>
    <mesh position={[0,0,.2]} renderOrder={39}><circleGeometry args={[4,16]} /><meshBasicMaterial color="#FFED00" depthTest={false} depthWrite={false} /></mesh>
    <mesh position={[0,15,.2]} renderOrder={39}><planeGeometry args={[1.5,26]} /><meshBasicMaterial color="#FFED00" depthTest={false} depthWrite={false} /></mesh>
    <mesh position={[0,36,.2]} renderOrder={40}><planeGeometry args={[width,28]} /><meshBasicMaterial color="#FFED00" depthTest={false} depthWrite={false} /></mesh>
    <mesh geometry={text} position={[0,32,.3]} renderOrder={41}><meshBasicMaterial color="#252B6A" side={THREE.DoubleSide} depthTest={false} depthWrite={false} /></mesh>
  </group></group>;
}
