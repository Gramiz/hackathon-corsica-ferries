import * as THREE from 'three';
import { shipDecks } from '@corsica/shared';
import { ModelBuilder, outline, svgPlanShape } from './vessel-model';
import { svgDecks, svgHull } from './svg-decks.generated';
import { deckHeight, toZ } from './boat-view';
import { flatText } from './flat-text';
import { liveryDecal, liveryTextures } from './livery-textures';
import { deckExits, stairCages } from './ship-stairs';
import { deckRooms, partitions } from './ship-rooms';
import { garageDecks, garageRamps } from './ship-garage';
import type { DeckExit, DeckRoom, GarageDeck, GarageRamp, Opening, Rect, RoomKind, Side, StairCage } from './ship-structure';

// Silhouette du Mega Serena : coque et ponts relevés sur les plans SVG, superstructures
// placées d'après le plan longitudinal et la livrée d'après des photos du navire.
// Les positions des cabines et l'identité des ponts viennent toujours de l'inventaire partagé.
type P=[number,number];
const white='#E7EDF5'; const trim='#8295B5'; const navy='#252B6A'; const warm='#F7C67A';
const yellow='#FFCB05'; const red='#B3352E'; const black='#15171D'; const lifeboat='#EE5A2F';
// Hauteur du haut de la coque jaune (fin des ponts garages, sous le pont 4).
const yellowTop=1.14;
function windows(builder: ModelBuilder, y: number, length=27.8, z=3.22, w=.42, h=.19) {
  for(const side of [-1,1]) for(let x=-13.8;x<length-13.8;x+=.71) {
    builder.box(x,y+(.19-h)/2,side*z,w,h,.035,(Math.round((x+14)*10)%3===0) ? '#7FA6CF' : '#4C6E96');
  }
}
function rail(builder:ModelBuilder,y:number,length:number,width:number) {
  for(const side of [-1,1]) {
    builder.box(-.5,y+.35,side*width/2,length-2,.035,.035,white);
    for(let x=-length/2+1;x<length/2-1;x+=1.2) builder.box(x,y,side*width/2,.025,.35,.025,trim);
  }
}
function triangles(builder:ModelBuilder, position:number[], color:string) {
  if(!position.length) return;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(new Array(position.length/3*2).fill(0),2));
  geometry.computeVertexNormals();
  builder.add(geometry,color,[0,0,0]);
}
function ringOf(points:P[]):P[] {
  const [first,last]=[points[0],points[points.length-1]];
  return first&&last&&first[0]===last[0]&&first[1]===last[1] ? points.slice(0,-1) : points;
}
// Bande verticale qui suit un contour fermé (longueur, largeur) entre bottom(x) et top(x),
// limitée aux x de [x0, x1] et décalée de `grow` vers l'extérieur (liserés, façades).
function band(builder:ModelBuilder, contour:P[], x0:number, x1:number, bottom:(x:number)=>number, top:(x:number)=>number, color:string, grow=0) {
  const ring=ringOf(contour); const n=ring.length; const position:number[]=[];
  const cx=ring.reduce((sum,p)=>sum+p[0],0)/n; const cz=ring.reduce((sum,p)=>sum+p[1],0)/n;
  for(let i=0;i<n;i++) {
    const a=ring[i]!; const b=ring[(i+1)%n]!;
    let nx=b[1]-a[1]; let nz=-(b[0]-a[0]); const length=Math.hypot(nx,nz)||1; nx/=length; nz/=length;
    if(nx*((a[0]+b[0])/2-cx)+nz*((a[1]+b[1])/2-cz)<0) { nx=-nx; nz=-nz; }
    const steps=Math.max(1,Math.ceil(length/.3));
    const at=(k:number):P=>[a[0]+(b[0]-a[0])*k/steps+nx*grow,a[1]+(b[1]-a[1])*k/steps+nz*grow];
    for(let k=0;k<steps;k++) {
      const p=at(k); const q=at(k+1);
      if(Math.min(p[0],q[0])<x0||Math.max(p[0],q[0])>x1) continue;
      const [p0,p1,q0,q1]=[bottom(p[0]),top(p[0]),bottom(q[0]),top(q[0])];
      if(p1<=p0&&q1<=q0) continue;
      position.push(p[0],p0,p[1],q[0],q0,q[1],q[0],q1,q[1],p[0],p0,p[1],q[0],q1,q[1],p[0],p1,p[1]);
    }
  }
  triangles(builder,position,color);
}
// Demi-largeur de la coque (plan SVG) à l'abscisse x, côté tribord (1) ou bâbord (-1).
function hullSide(x:number, side:1|-1) {
  let best=0;
  for(let i=0;i<svgHull.length-1;i++) {
    const a=svgHull[i]!; const b=svgHull[i+1]!;
    if(Math.sign(a[1])!==side&&Math.sign(b[1])!==side) continue;
    const [lo,hi]=a[0]<b[0]?[a,b]:[b,a];
    if(x<lo[0]||x>hi[0]||hi[0]===lo[0]) continue;
    best=Math.max(best,Math.abs(lo[1]+(hi[1]-lo[1])*(x-lo[0])/(hi[0]-lo[0])));
  }
  return best;
}
// Étrave inclinée : au-dessus de x = 16,2 (début de l'avant), le contour relevé est
// raccourci et affiné vers la quille, puis s'évase jusqu'au gaillard (y = 2,7) où il
// atteint la pointe x = 21,4. h vaut 0 au gaillard et 1 à la quille (y = -2,2).
const bowStart=16.2; const bowLength=21.4-bowStart;
function hullRing(y:number, points:P[]=svgHull) {
  const h=Math.min(1,Math.max(0,(2.7-y)/4.9));
  const rake=1-.46*h**1.75;
  const keel=1-.1*Math.min(1,Math.max(0,(-1.6-y)/.6));
  return points.map(([l,w]):P=>{
    const u=Math.min(1,Math.max(0,(l-bowStart)/bowLength));
    return [l>bowStart ? bowStart+(l-bowStart)*rake : l, w*keel*(1-.38*h*u**1.4)];
  });
}
// Bordé lissé entre des contours successifs (même nombre de points) : chaque arête
// reçoit sa couleur, les normales sont lissées par couleur. Fonds/couvercles optionnels.
function loft(builder:ModelBuilder, ys:number[], points:P[], colorOf:(i:number,a:P,b:P)=>string, caps:{bottom?:string,top?:string}={}) {
  const ring=ringOf(points);
  const n=ring.length;
  const rings=ys.map(y=>hullRing(y,ring).flatMap(([l,w])=>[l,y,w]));
  const position=rings.flat();
  const faces=new Map<string,number[]>();
  ring.forEach((a,i)=>{
    const color=colorOf(i,a,ring[(i+1)%n] ?? a); const index=faces.get(color) ?? [];
    faces.set(color,index);
    for(let k=0;k<ys.length-1;k++) {
      const p=k*n+i; const q=k*n+(i+1)%n;
      index.push(p,q,q+n,p,q+n,p+n);
    }
  });
  const add=(vertices:number[],index:number[],color:string)=>{
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(new Array(vertices.length/3*2).fill(0),2));
    geometry.setIndex(index); geometry.computeVertexNormals();
    builder.add(geometry,color,[0,0,0]);
  };
  for(const [color,index] of faces) add(position,index,color);
  for(const [vertices,color] of [[rings[0],caps.bottom],[rings[rings.length-1],caps.top]] as const) {
    if(!color||!vertices) continue;
    const contour=ring.map((_,i)=>new THREE.Vector2(vertices[i*3],vertices[i*3+2]));
    add(vertices,THREE.ShapeUtils.triangulateShape(contour,[]).flat(),color);
  }
}
// Tête de Maure de profil (regard vers +u, miroir si mirror) : tête sombre et bandeau
// blanc noué à l'arrière. Coordonnées locales centrées, environ 1,1 × size de haut.
function moorHead(builder:ModelBuilder, x:number, y:number, z:number, side:1|-1, size=1) {
  const s=side;
  const path=(points:P[])=>{
    const [[u0,v0]=[0,0],...rest]=points; const shape=new THREE.Shape(); shape.moveTo(u0*s,v0);
    shape.splineThru(rest.map(([u,v])=>new THREE.Vector2(u*s,v))); shape.closePath(); return shape;
  };
  const head=new THREE.Shape();
  const profile:P[]=[[.14,-.34],[.24,-.3],[.31,-.24],[.31,-.17],[.36,-.13],[.32,-.09],[.37,-.05],[.34,-.01],[.37,.02],[.48,.07],[.37,.18],[.34,.24],[.36,.29],[.33,.39]];
  const skull:P[]=[[.22,.5],[.06,.56],[-.12,.55],[-.27,.46],[-.36,.3],[-.37,.12],[-.32,-.04],[-.22,-.18],[-.17,-.32],[-.17,-.47]];
  head.moveTo(-.18*s,-.56); head.lineTo(.15*s,-.56);
  for(const [u,v] of profile) head.lineTo(u*s,v);
  head.splineThru(skull.map(([u,v])=>new THREE.Vector2(u*s,v))); head.closePath();
  const band=path([[.38,.44],[.38,.27],[.05,.25],[-.24,.19],[-.4,.17],[-.4,.34],[-.22,.38],[.06,.43]]);
  const knot=path([[-.36,.32],[-.52,.38],[-.66,.3],[-.72,.1],[-.62,.13],[-.55,.24],[-.48,.15],[-.54,-.02],[-.44,.03],[-.36,.18]]);
  const extrude=(shape:THREE.Shape,depth:number)=>{
    const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:8}); geometry.scale(size,size,1); return geometry;
  };
  const rotation=new THREE.Euler(0,side===1?0:Math.PI,0);
  builder.add(extrude(head,.03),'#15192F',[x,y,z+side*.005],rotation);
  for(const shape of [band,knot]) builder.add(extrude(shape,.045),white,[x,y,z+side*.005],rotation);
}
// Plan arrondi (longueur x0..x1, demi-largeur half) pour la cheminée.
function rounded(x0:number,x1:number,half:number) {
  const r=Math.min(half*.85,(x1-x0)/2); const shape=new THREE.Shape();
  shape.moveTo(x0+r,-half); shape.lineTo(x1-r,-half); shape.quadraticCurveTo(x1,-half,x1,-half+r);
  shape.lineTo(x1,half-r); shape.quadraticCurveTo(x1,half,x1-r,half); shape.lineTo(x0+r,half);
  shape.quadraticCurveTo(x0,half,x0,half-r); shape.lineTo(x0,-half+r); shape.quadraticCurveTo(x0,-half,x0+r,-half);
  return shape;
}
// Texte peint sur un flanc : centré en x, lisible depuis l'extérieur, mis à la largeur voulue.
function paint(parent:THREE.Object3D, text:string, x:number, y:number, z:number, side:1|-1, width:number, stretch=1, bold=0, color=navy) {
  const geometry=flatText(text,1); const box=geometry.boundingBox!; const k=width/(box.max.x-box.min.x);
  const material=new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide});
  // Graisse simulée : le même texte légèrement décalé, comme le lettrage épais de la coque.
  for(const [dx,dy] of bold ? [[-bold,0],[bold,0],[0,bold],[0,-bold]] : [[0,0]]) {
    const mesh=new THREE.Mesh(geometry,material);
    mesh.scale.set(k,k*stretch,1); mesh.position.set(x+dx!,y+dy!,z); if(side===-1) mesh.rotation.y=Math.PI;
    parent.add(mesh);
  }
}
// Aménagements intérieurs (cloisons, cages d'escaliers, sorties, garages) relevés sur le plan
// général : voir ship-structure.ts. Le dessus du plancher est à y = 0,12 dans le repère du pont.
const floorTop=.12;
const glass='#9CC6EE'; const exitGreen='#2FBF71'; const cabinHull='#D8E4EE'; const cabinInner='#F6ECD9';
const tone={
  wall:'#E3E9F2', cage:'#8EA3C4', cageFloor:'#A7B5CA', step:'#EEF2F7', handrail:'#F2C94C',
  liftWall:'#7D889C', liftDoor:'#C9D1DC', liftShaft:'#141A28', liftCar:'#2A3348', seam:'#46506A', frame:'#4A5A78',
  casing:'#6E7A8E', pillar:'#9AA6B8', lane:'#D5DEE8', ramp:'#7C8AA2', rampMobile:'#9C8B5E', kerb:'#C9D2DE',
  garageDoor:'#F2C200', muster:'#2E8B57', paint:'#EEF3F7', trailer:'#D5DCE6', carGlass:'#2A3346',
};
const roomFloor:Record<RoomKind,string>={
  restaurant:'#D9C2A3', 'self-service':'#E2CFAE', bar:'#BFA8CF', lounge:'#AFC3DC', seats:'#A9BBD3', shop:'#D9C9E6',
  reception:'#C9DCCB', kids:'#F0D58C', conference:'#BCC8D8', toilets:'#BFDCE3', service:'#7E8AA0', crew:'#7A8599',
  lobby:'#CDD6E2', 'open-deck':'#B49A78', casing:'#6E7A8E',
};
// Thème jour : seule la signalisation de sortie garde une légère lueur.
const glow=new Map<string,[string,number]>();
for(const [color,light,intensity] of [[exitGreen,exitGreen,.35]] as const) glow.set(new THREE.Color(color).getHexString(),[light,intensity]);
// BoatContents remet l'opacité des matériaux des ponts visibles à 1 (0,08 pour les ponts fantômes) :
// le vitrage garde sa transparence en multipliant la valeur reçue par la sienne.
function keepGlass(material:THREE.Material) {
  const base=material.opacity; let value=base;
  Object.defineProperty(material,'opacity',{get:()=>value,set:(next:number)=>{ value=next*base; },configurable:true});
  Object.defineProperty(material,'transparent',{get:()=>true,set:()=>{},configurable:true});
  Object.defineProperty(material,'depthWrite',{get:()=>false,set:()=>{},configurable:true});
}
function finish(builder:ModelBuilder) {
  const group=builder.finish();
  group.traverse(object=>{if(object instanceof THREE.Mesh) {
    const material=object.material as THREE.MeshLambertMaterial;
    const light=glow.get(material.color.getHexString());
    if(light) { material.emissive.set(light[0]); material.emissiveIntensity=light[1]; }
    material.side=THREE.DoubleSide;
    if(material.opacity<1) keepGlass(material);
  }});
  return group;
}

type Span=[number,number];
type Axis='x'|'z';
function union(spans:Span[]):Span[] {
  const out:Span[]=[];
  for(const [a,b] of spans.filter(([a,b])=>b>a).sort((p,q)=>p[0]-q[0])) {
    const last=out[out.length-1];
    if(last&&a<=last[1]+.005) last[1]=Math.max(last[1],b); else out.push([a,b]);
  }
  return out;
}
function subtract(spans:Span[], cuts:Span[]):Span[] {
  let out=spans;
  for(const [c0,c1] of cuts) out=out.flatMap(([a,b]):Span[]=>c1<=a||c0>=b ? [[a,b]] : [...(c0>a ? [[a,c0] as Span] : []),...(c1<b ? [[c1,b] as Span] : [])]);
  return out.filter(([a,b])=>b-a>.012);
}
const overlaps=(a:Rect,b:Rect,margin=0)=>a.x0<b.x1+margin&&b.x0<a.x1+margin&&a.z0<b.z1+margin&&b.z0<a.z1+margin;
const rectAt=(x:number,z:number,w:number,d:number):Rect=>({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});
const centre=(r:Rect):P=>[(r.x0+r.x1)/2,(r.z0+r.z1)/2];
const direction:Record<Side,P>={fore:[1,0],aft:[-1,0],port:[0,-1],starboard:[0,1]};
const sides:Side[]=['port','starboard','aft','fore'];
function signedArea(ring:P[]) {
  let sum=0; ring.forEach((a,i)=>{ const b=ring[(i+1)%ring.length]!; sum+=a[0]*b[1]-b[0]*a[1]; }); return sum/2;
}
function contains(ring:P[], x:number, z:number) {
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[i]!; const b=ring[j]!;
    if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) inside=!inside;
  }
  return inside;
}
// Distance de (x, z) au segment ab et abscisse de sa projection le long du segment.
function project(a:P, b:P, x:number, z:number) {
  const dx=b[0]-a[0]; const dz=b[1]-a[1]; const length=Math.hypot(dx,dz)||1e-9;
  const s=Math.min(length,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/length));
  return {s,distance:Math.hypot(a[0]+dx*s/length-x,a[1]+dz*s/length-z)};
}
function edgeDistance(ring:P[], x:number, z:number) {
  let best=Infinity;
  ring.forEach((a,i)=>{ best=Math.min(best,project(a,ring[(i+1)%ring.length]!,x,z).distance); });
  return best;
}
// Contour décalé de d vers l'intérieur (sommets en onglet bornés).
function inset(points:P[], d:number):P[] {
  const ring=ringOf(points).filter((p,i,all)=>{ const q=all[(i+all.length-1)%all.length]!; return Math.hypot(p[0]-q[0],p[1]-q[1])>.015; });
  const sign=signedArea(ring)>0 ? 1 : -1; const n=ring.length;
  const normal=(a:P,b:P):P=>{ const length=Math.hypot(b[0]-a[0],b[1]-a[1])||1; return [-sign*(b[1]-a[1])/length,sign*(b[0]-a[0])/length]; };
  return ring.map((p,i):P=>{
    const n1=normal(ring[(i+n-1)%n]!,p); const n2=normal(p,ring[(i+1)%n]!);
    let mx=n1[0]+n2[0]; let mz=n1[1]+n2[1]; const length=Math.hypot(mx,mz);
    if(length<1e-6) { [mx,mz]=n1; } else { mx/=length; mz/=length; }
    const cos=Math.max(.5,mx*n1[0]+mz*n1[1]);
    return [p[0]+mx*d/cos,p[1]+mz*d/cos];
  });
}
// Plancher percé (trémies d'escaliers et de rampes) : les trémies qui se touchent sont réunies,
// celles qui sortent du contour sont ignorées pour garder une triangulation valide.
function mergeRects(rects:Rect[]) {
  const merged=rects.map(r=>({x0:r.x0,x1:r.x1,z0:r.z0,z1:r.z1}));
  for(let changed=true;changed;) {
    changed=false;
    for(let i=0;i<merged.length&&!changed;i++) for(let j=i+1;j<merged.length;j++) {
      const a=merged[i]!; const b=merged[j]!;
      if(!overlaps(a,b,.03)) continue;
      merged[i]={x0:Math.min(a.x0,b.x0),x1:Math.max(a.x1,b.x1),z0:Math.min(a.z0,b.z0),z1:Math.max(a.z1,b.z1)};
      merged.splice(j,1); changed=true; break;
    }
  }
  return merged;
}
function plate(contour:P[], holes:Rect[]) {
  const shape=svgPlanShape(contour);
  for(const hole of mergeRects(holes)) {
    const corners:P[]=[[hole.x0,hole.z0],[hole.x1,hole.z0],[hole.x1,hole.z1],[hole.x0,hole.z1]];
    if(hole.x1-hole.x0<.05||hole.z1-hole.z0<.05||!corners.every(([x,z])=>contains(contour,x,z)&&edgeDistance(contour,x,z)>.08)) continue;
    const points=corners.map(([x,z])=>new THREE.Vector2(x,-z));
    if(THREE.ShapeUtils.isClockWise(points)) points.reverse();
    shape.holes.push(new THREE.Path(points));
  }
  return shape;
}
// Pavé de a à b (plan x, z), d'épaisseur t, entre y0 et y1 ; extend prolonge les deux bouts.
function wall(builder:ModelBuilder, a:P, b:P, y0:number, y1:number, t:number, color:string, opacity=1, extend=0) {
  const dx=b[0]-a[0]; const dz=b[1]-a[1]; const length=Math.hypot(dx,dz);
  if(length<.008||y1<=y0) return;
  builder.add(new THREE.BoxGeometry(length+2*extend,y1-y0,t),color,[(a[0]+b[0])/2,(y0+y1)/2,(a[1]+b[1])/2],new THREE.Euler(0,-Math.atan2(dz,dx),0),opacity);
}
// Barre de section carrée entre deux points de l'espace (mains courantes, garde-corps).
function beam(builder:ModelBuilder, a:[number,number,number], b:[number,number,number], size:number, color:string) {
  const d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]); const length=d.length();
  if(length<.005) return;
  const rotation=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1,0,0),d.normalize()));
  builder.add(new THREE.BoxGeometry(length,size,size),color,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],rotation);
}
// Cloison vitrée : allège pleine, vitrage teinté transparent, lisse haute et montants.
function glazedWall(builder:ModelBuilder, a:P, b:P, y1:number, t:number, color:string, sill=.08, pitch=.45) {
  wall(builder,a,b,floorTop,floorTop+sill,t,color,1,t/2);
  wall(builder,a,b,floorTop+sill,y1-.035,t*.4,glass,.42);
  wall(builder,a,b,y1-.035,y1,t,color,1,t/2);
  const count=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/pitch));
  for(let k=0;k<=count;k++) builder.box(a[0]+(b[0]-a[0])*k/count,floorTop+sill,a[1]+(b[1]-a[1])*k/count,t*.8,y1-.035-floorTop-sill,t*.8,color);
}
interface Run { axis:Axis; at:number; from:number; to:number; color:string; glazed?:boolean; openings?:Span[] }
const point=(axis:Axis, at:number, s:number):P=>axis==='x' ? [s,at] : [at,s];
// Cloison le long d'un côté d'un rectangle, décalée de offset vers l'intérieur.
function sideRun(r:Rect, side:Side, offset=0):{axis:Axis;at:number;from:number;to:number} {
  if(side==='port') return {axis:'x',at:r.z0+offset,from:r.x0,to:r.x1};
  if(side==='starboard') return {axis:'x',at:r.z1-offset,from:r.x0,to:r.x1};
  if(side==='aft') return {axis:'z',at:r.x0+offset,from:r.z0,to:r.z1};
  return {axis:'z',at:r.x1-offset,from:r.z0,to:r.z1};
}
const openingsOn=(doors:Opening[], side:Side)=>doors.filter(door=>door.side===side).map((door):Span=>[door.at-door.width/2,door.at+door.width/2]);
// Cloisons alignées réunies (cabines dos à dos, locaux mitoyens) : un seul mur par alignement,
// les portes de l'un ou l'autre côté restent ouvertes, le plein l'emporte sur le vitrage.
class WallPool {
  private runs:Run[]=[];
  add(run:Run) { if(run.to-run.from>.02) this.runs.push(run); }
  build(builder:ModelBuilder, top:number, t:number, y0=floorTop, tolerance=.07) {
    const groups=new Map<string,Run[]>();
    for(const run of this.runs) groups.set(run.axis+run.color,[...(groups.get(run.axis+run.color) ?? []),run]);
    for(const runs of groups.values()) {
      runs.sort((p,q)=>p.at-q.at);
      let cluster:Run[]=[];
      const flush=()=>{
        const first=cluster[0]; if(!first) return;
        const at=cluster.reduce((sum,run)=>sum+run.at,0)/cluster.length;
        const cuts=union(cluster.flatMap(run=>run.openings ?? []));
        const solid=union(cluster.filter(run=>!run.glazed).map((run):Span=>[run.from,run.to]));
        const glazed=subtract(union(cluster.filter(run=>run.glazed).map((run):Span=>[run.from,run.to])),solid);
        const open=(s:number)=>cuts.some(([a,b])=>Math.abs(a-s)<1e-6||Math.abs(b-s)<1e-6);
        for(const [a,b] of subtract(solid,cuts)) {
          const ea=open(a) ? 0 : t/2; const eb=open(b) ? 0 : t/2;
          wall(builder,point(first.axis,at,a-ea),point(first.axis,at,b+eb),y0,top,t,first.color);
        }
        for(const [a,b] of subtract(glazed,cuts)) glazedWall(builder,point(first.axis,at,a),point(first.axis,at,b),top,t,first.color);
        cluster=[];
      };
      for(const run of runs) { if(cluster[0]&&run.at-cluster[0].at>tolerance) flush(); cluster.push(run); }
      flush();
    }
  }
}
// Cloisons d'un rectangle posées à l'intérieur de son contour (cages, gaines), ouvertures déduites.
function rectWalls(builder:ModelBuilder, r:Rect, doors:Opening[], top:number, t:number, color:string) {
  for(const side of sides) {
    const run=sideRun(r,side,t/2);
    for(const [a,b] of subtract([[run.from,run.to]],openingsOn(doors,side))) wall(builder,point(run.axis,run.at,a),point(run.axis,run.at,b),floorTop,top,t,color);
  }
}
function tint(builder:ModelBuilder, r:Rect, color:string, height:number) {
  if(r.x1-r.x0>.02&&r.z1-r.z0>.02) builder.box((r.x0+r.x1)/2,floorTop,(r.z0+r.z1)/2,r.x1-r.x0-.01,height,r.z1-r.z0-.01,color);
}

// Repère d'une cage : u suit la montée de la première volée, v la traverse.
interface Frame { at:(u:number,v:number)=>P; u:P; v:P; lu:number; lv:number }
function frameOf(r:Rect, climb:Side):Frame {
  const sx=r.x1-r.x0; const sz=r.z1-r.z0;
  if(climb==='fore') return {at:(u,v)=>[r.x0+u,r.z0+v],u:[1,0],v:[0,1],lu:sx,lv:sz};
  if(climb==='aft') return {at:(u,v)=>[r.x1-u,r.z0+v],u:[-1,0],v:[0,1],lu:sx,lv:sz};
  if(climb==='starboard') return {at:(u,v)=>[r.x0+v,r.z0+u],u:[0,1],v:[1,0],lu:sz,lv:sx};
  return {at:(u,v)=>[r.x0+v,r.z1-u],u:[0,-1],v:[1,0],lu:sz,lv:sx};
}
function frameRect(f:Frame, u0:number, u1:number, v0:number, v1:number):Rect {
  const [ax,az]=f.at(u0,v0); const [bx,bz]=f.at(u1,v1);
  return {x0:Math.min(ax,bx),x1:Math.max(ax,bx),z0:Math.min(az,bz),z1:Math.max(az,bz)};
}
const cageWall=.04;
// Palier d'étage du côté du départ, volées entre start et end, demi-palier au fond de la cage.
function stairLayout(cage:StairCage) {
  const f=frameOf(cage,cage.climb); const landing=Math.min(.3,Math.max(.1,(f.lu-2*cageWall)*.2));
  return {f,start:cageWall+landing,end:f.lu-cageWall-landing};
}
// Volée droite : profil en dents de scie extrudé sur la largeur [v0, v1], montant de rise
// depuis y0 à partir de u0 dans le sens dir (1 : vers u croissant).
function flight(builder:ModelBuilder, f:Frame, u0:number, dir:1|-1, v0:number, v1:number, y0:number, rise:number, run:number, steps:number, color:string) {
  const tread=run/steps; const riser=rise/steps; const thickness=.045;
  const profile=[new THREE.Vector2(0,y0>floorTop+.01 ? y0-thickness : y0)];
  for(let k=0;k<steps;k++) profile.push(new THREE.Vector2(k*tread,y0+(k+1)*riser),new THREE.Vector2((k+1)*tread,y0+(k+1)*riser));
  profile.push(new THREE.Vector2(run,y0+rise-thickness));
  const ux=f.u[0]*dir; const uz=f.u[1]*dir; const across:P=[-uz,ux];
  const [ox,oz]=f.at(u0,across[0]*f.v[0]+across[1]*f.v[1]>0 ? v0 : v1);
  const geometry=new THREE.ExtrudeGeometry(new THREE.Shape(profile),{depth:v1-v0,bevelEnabled:false,steps:1});
  geometry.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(ux,0,uz),new THREE.Vector3(0,1,0),new THREE.Vector3(across[0],0,across[1])).setPosition(ox,0,oz));
  builder.add(geometry,color,[0,0,0]);
}
// Cage d'escalier : cloisons, palier, escalier à deux volées et demi-palier vers le pont du dessus
// (rise) ; garde-corps autour de la trémie quand l'escalier s'arrête à ce pont.
function stairCage(builder:ModelBuilder, cage:StairCage, rise:number|undefined, holeBelow:boolean, top=.53) {
  const {f,start,end}=stairLayout(cage); const t=cageWall; const run=end-start; const mid=f.lv/2; const gap=.03;
  rectWalls(builder,cage,cage.doors,top,t,tone.cage);
  tint(builder,frameRect(f,t,holeBelow ? start : f.lu-t,t,f.lv-t),tone.cageFloor,.008);
  const p=(u:number,v:number,y:number):[number,number,number]=>{ const [x,z]=f.at(u,v); return [x,y,z]; };
  const rail=.15;
  if(rise!==undefined&&run>.12&&f.lv>.24) {
    const steps=Math.max(3,Math.round(6*rise/.68)); const half=floorTop+rise/2;
    flight(builder,f,start,1,t,mid-gap/2,floorTop,rise/2,run,steps,tone.step);
    flight(builder,f,end,-1,mid+gap/2,f.lv-t,half,rise/2,run,steps,tone.step);
    const landing=frameRect(f,end,f.lu-t,t,f.lv-t);
    builder.box((landing.x0+landing.x1)/2,half-.045,(landing.z0+landing.z1)/2,landing.x1-landing.x0,.045,landing.z1-landing.z0,tone.step);
    // Mains courantes le long des cloisons ; côté jour seulement si les volées sont assez larges.
    const inner=mid-gap/2-t>=.22;
    beam(builder,p(start,t+.012,floorTop+rail),p(end,t+.012,half+rail),.011,tone.handrail);
    beam(builder,p(end,f.lv-t-.012,half+rail),p(start,f.lv-t-.012,floorTop+rise+rail),.011,tone.handrail);
    if(inner) {
      beam(builder,p(start,mid-gap/2-.01,floorTop+rail),p(end,mid-gap/2-.01,half+rail),.011,tone.handrail);
      beam(builder,p(end,mid+gap/2+.01,half+rail),p(start,mid+gap/2+.01,floorTop+rise+rail),.011,tone.handrail);
      for(const [u,v,y] of [[start,mid-gap/2-.01,floorTop],[start,mid+gap/2+.01,floorTop+rise]] as const) beam(builder,p(u,v,y),p(u,v,y+rail),.01,tone.handrail);
    }
  } else if(holeBelow) {
    // Haut de l'escalier : la trémie s'ouvre sur la volée montante du pont inférieur.
    const y=floorTop+.3;
    beam(builder,p(start,t,y),p(start,mid,y),.014,tone.handrail);
    beam(builder,p(start,mid,y),p(f.lu-t,mid,y),.014,tone.handrail);
    for(const [u,v] of [[start,t+.02],[start,mid],[f.lu-t-.02,mid]] as const) beam(builder,p(u,v,floorTop),p(u,v,y),.012,tone.handrail);
  }
}
// Ascenseur : gaine fermée, portes palières métalliques, cabine sombre éclairée.
function liftCage(builder:ModelBuilder, cage:StairCage, top=.53) {
  const t=.04; rectWalls(builder,cage,[],top,t,tone.liftWall); const door=Math.min(.32,top-floorTop-.03);
  const inner={x0:cage.x0+t,x1:cage.x1-t,z0:cage.z0+t,z1:cage.z1-t}; const [cx,cz]=centre(inner);
  const w=inner.x1-inner.x0; const d=inner.z1-inner.z0;
  if(w>.05&&d>.05) {
    builder.box(cx,floorTop,cz,w,.012,d,tone.liftShaft);
    builder.box(cx,floorTop+.012,cz,w-.05,.2,d-.05,tone.liftCar);
    builder.box(cx,floorTop+.212,cz,Math.min(w,d)*.35,.008,Math.min(w,d)*.35,warm);
  }
  for(const opening of cage.doors) {
    const run=sideRun(cage,opening.side,-.009); const half=Math.min(opening.width,run.to-run.from)/2;
    wall(builder,point(run.axis,run.at,opening.at-half),point(run.axis,run.at,opening.at+half),floorTop,floorTop+door,.014,tone.liftDoor);
    const outer=sideRun(cage,opening.side,-.018);
    wall(builder,point(outer.axis,outer.at,opening.at-.004),point(outer.axis,outer.at,opening.at+.004),floorTop,floorTop+door,.01,tone.seam);
    if(top>floorTop+.38) wall(builder,point(outer.axis,outer.at,opening.at-.02),point(outer.axis,outer.at,opening.at+.02),floorTop+.36,floorTop+.38,.01,warm);
  }
}

// Porte de sortie : chambranle, linteau et pictogramme vert éclairé côté intérieur.
function exitDoor(builder:ModelBuilder, c:P, tangent:P, inward:P, width=.32) {
  const at=(s:number,n=0):P=>[c[0]+tangent[0]*s+inward[0]*n,c[1]+tangent[1]*s+inward[1]*n];
  for(const s of [-width/2-.015,width/2+.015]) wall(builder,at(s,-.035),at(s,.035),floorTop,floorTop+.38,.03,tone.frame);
  wall(builder,at(-width/2-.03),at(width/2+.03),floorTop+.35,floorTop+.39,.07,tone.frame);
  wall(builder,at(-.075,.04),at(.075,.04),floorTop+.4,floorTop+.47,.012,exitGreen);
  wall(builder,at(-.03,.047),at(.01,.047),floorTop+.42,floorTop+.45,.004,tone.paint);
}
function signPost(builder:ModelBuilder, x:number, z:number, facing:Side) {
  const [fx,fz]=direction[facing]; const tangent:P=[-fz,fx];
  builder.box(x,floorTop,z,.02,.3,.02,tone.frame);
  wall(builder,[x-tangent[0]*.08,z-tangent[1]*.08],[x+tangent[0]*.08,z+tangent[1]*.08],floorTop+.29,floorTop+.39,.012,exitGreen);
  wall(builder,[x-tangent[0]*.035+fx*.008,z-tangent[1]*.035+fz*.008],[x+tangent[0]*.01+fx*.008,z+tangent[1]*.01+fz*.008],floorTop+.32,floorTop+.36,.004,tone.paint);
}
const corners=(r:Rect):P[]=>[[r.x0,r.z0],[r.x1,r.z0],[r.x1,r.z1],[r.x0,r.z1]];
// Escalier extérieur : une volée le long du bord (perpendiculaire à `facing`). Sur le bord du pont
// (poupe), il est accroché à l'extérieur du plancher et descend au pont inférieur s'il y en a un
// (terrasses arrière) ; ailleurs il est posé sur le pont et monte d'un étage (trémie au-dessus).
function outsideStairs(exit:DeckExit, contour:P[], up:number, down:number|undefined) {
  const [fx,fz]=direction[exit.facing]; const along=.66; const across=.28; const runX=fz!==0;
  const edge=!contains(contour,exit.x,exit.z)||edgeDistance(contour,exit.x,exit.z)<.25;
  let [x,z]=[exit.x,exit.z];
  const rect=()=>runX ? rectAt(x,z,along,across) : rectAt(x,z,across,along);
  for(let k=0;k<40;k++) {
    const r=rect();
    if(edge) {
      if(corners(r).every(([cx,cz])=>!contains(contour,cx,cz)&&edgeDistance(contour,cx,cz)>.06)) break;
      x+=fx*.03; z+=fz*.03;
    } else {
      const out=corners(r).filter(([cx,cz])=>!contains(contour,cx,cz)||edgeDistance(contour,cx,cz)<.1);
      if(!out.length) break;
      for(const [cx,cz] of out) { const l=Math.hypot(x-cx,z-cz)||1; x+=(x-cx)/l*.04; z+=(z-cz)/l*.04; }
    }
  }
  const r=rect(); const descend=edge&&down!==undefined&&exit.x<-15.2; const rise=descend ? down : up;
  const f=frameOf(r,runX ? 'fore' : z>=0 ? 'starboard' : 'port'); const base=descend ? floorTop-rise : floorTop;
  return {r,hole:edge ? undefined : descend ? 'own' as const : 'above' as const,draw:(builder:ModelBuilder)=>{
    flight(builder,f,0,1,0,f.lv,base,rise,f.lu,Math.max(4,Math.round(10*rise/.68)),tone.step);
    for(const v of [.012,f.lv-.012]) {
      const [ax,az]=f.at(0,v); const [bx,bz]=f.at(f.lu,v);
      beam(builder,[ax,base+.16,az],[bx,base+rise+.16,bz],.014,tone.handrail);
      for(const [px,pz,py] of [[ax,az,base],[bx,bz,base+rise]] as const) beam(builder,[px,py,pz],[px,py+.16,pz],.012,tone.handrail);
    }
  }};
}
function floorMarks(builder:ModelBuilder, exit:DeckExit) {
  const [fx,fz]=direction[exit.facing];
  if(exit.kind==='muster-station') {
    builder.box(exit.x,floorTop,exit.z,.5,.01,.5,tone.muster);
    builder.box(exit.x,floorTop,exit.z,.38,.013,.38,tone.paint);
    builder.box(exit.x,floorTop,exit.z,.16,.016,.16,tone.muster);
    signPost(builder,exit.x-fx*.27-fz*.2,exit.z-fz*.27+fx*.2,exit.facing);
  } else if(exit.kind==='lifeboat-embarkation') {
    const alongX=!fx; const [w,d]=alongX ? [.72,.32] : [.32,.72];
    builder.box(exit.x,floorTop,exit.z,w,.01,d,lifeboat);
    for(const s of [-.22,0,.22]) builder.box(exit.x+(alongX ? s : 0),floorTop,exit.z+(alongX ? 0 : s),alongX ? .06 : .26,.013,alongX ? .26 : .06,tone.paint);
    signPost(builder,exit.x+(alongX ? .42 : -fx*.1),exit.z+(alongX ? -fz*.1 : .42),exit.facing);
  }
}

// Cloisons du pourtour, en retrait du contour (la façade pend sous le pont supérieur) ; ouvertes
// sur les terrasses arrière, vitrées, percées aux portes de sortie. Le pont supérieur, à ciel
// ouvert, n'a qu'un pavois bas.
const terraces=-15.2;
function perimeter(builder:ModelBuilder, contour:P[], exits:DeckExit[], kind:'cabins'|'salons'|'open') {
  const ring=inset(contour,.07); const n=ring.length; const t=.04; const aft=terraces;
  const sign=signedArea(ring)>0 ? 1 : -1; const cuts=new Map<number,Span[]>(); const drawn=new Set<DeckExit>();
  for(const exit of exits) {
    if(exit.kind!=='exit-door') continue;
    let best={distance:Infinity,i:-1,s:0};
    ring.forEach((a,i)=>{ const hit=project(a,ring[(i+1)%n]!,exit.x,exit.z); if(hit.distance<best.distance) best={...hit,i}; });
    const a=ring[best.i]; const b=ring[(best.i+1)%n];
    if(!a||!b||best.distance>.45) continue;
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]); const tangent:P=[(b[0]-a[0])/length,(b[1]-a[1])/length];
    cuts.set(best.i,[...(cuts.get(best.i) ?? []),[best.s-.17,best.s+.17]]);
    exitDoor(builder,[a[0]+tangent[0]*best.s,a[1]+tangent[1]*best.s],tangent,[-sign*tangent[1],sign*tangent[0]]);
    drawn.add(exit);
  }
  for(let i=0;i<n;i++) {
    const a=ring[i]!; const b=ring[(i+1)%n]!; const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(length<.005||(a[0]<aft&&b[0]<aft)) continue;
    const s0=a[0]<aft ? length*(aft-a[0])/(b[0]-a[0]) : 0; const s1=b[0]<aft ? length*(aft-a[0])/(b[0]-a[0]) : length;
    const at=(s:number):P=>[a[0]+(b[0]-a[0])*s/length,a[1]+(b[1]-a[1])*s/length];
    for(const [p,q] of subtract([[s0,s1]],cuts.get(i) ?? [])) {
      if(kind==='open') wall(builder,at(p),at(q),floorTop,floorTop+.18,t,white,1,t/2);
      else glazedWall(builder,at(p),at(q),.52,t,white,kind==='salons' ? .07 : .12,kind==='salons' ? .6 : .71);
    }
  }
  return drawn;
}

// Locaux : sol teinté, cloisons (sauf halls et ponts découverts), mobilier simple par usage.
function quietSide(room:DeckRoom):Side|undefined {
  const free=sides.filter(side=>!room.doors.some(door=>door.side===side));
  const calm=free.filter(side=>!room.glazed?.includes(side));
  const length=(side:Side)=>side==='port'||side==='starboard' ? room.x1-room.x0 : room.z1-room.z0;
  return [...(calm.length ? calm : free)].sort((p,q)=>length(q)-length(p))[0];
}
function grid(r:Rect, px:number, pz:number, place:(x:number,z:number,i:number)=>void) {
  const nx=Math.floor((r.x1-r.x0)/px); const nz=Math.floor((r.z1-r.z0)/pz); let i=0;
  for(let a=0;a<nx;a++) for(let b=0;b<nz;b++) place((r.x0+r.x1)/2+(a-(nx-1)/2)*px,(r.z0+r.z1)/2+(b-(nz-1)/2)*pz,i++);
}
function furnish(builder:ModelBuilder, room:DeckRoom) {
  const y=floorTop; const r={x0:room.x0+.13,x1:room.x1-.13,z0:room.z0+.13,z1:room.z1-.13};
  if(r.x1-r.x0<.25||r.z1-r.z0<.25) return;
  const kind=room.kind;
  if(kind==='bar'||kind==='self-service') {
    const side=quietSide(room);
    if(side) {
      const run=sideRun(r,side,.07); const length=(run.to-run.from)*(kind==='bar' ? .6 : .8); const mid=(run.from+run.to)/2;
      wall(builder,point(run.axis,run.at,mid-length/2),point(run.axis,run.at,mid+length/2),y,y+.18,.12,'#9C6B4E');
      wall(builder,point(run.axis,run.at,mid-length/2),point(run.axis,run.at,mid+length/2),y+.18,y+.2,.15,'#EEE3D0');
      if(side==='port') r.z0+=.3; else if(side==='starboard') r.z1-=.3; else if(side==='aft') r.x0+=.3; else r.x1-=.3;
    }
  }
  if(kind==='restaurant'||kind==='self-service'||kind==='bar') {
    const size=kind==='bar' ? .16 : .22;
    grid(r,.5,.56,(x,z)=>{
      builder.box(x,y,z,.04,.15,.04,'#5F6670'); builder.box(x,y+.15,z,size,.022,size,'#F2E6D2');
      for(const side of [-1,1]) { builder.box(x,y,z+side*.17,.1,.1,.08,'#B9785E'); builder.box(x,y+.1,z+side*.205,.1,.1,.015,'#B9785E'); }
    });
  } else if(kind==='lounge') {
    grid(r,.72,.7,(x,z)=>{
      builder.box(x,y,z,.16,.05,.16,'#E4D7C6');
      for(const side of [-1,1]) { builder.box(x,y,z+side*.22,.36,.08,.12,'#5D7A9A'); builder.box(x,y,z+side*.29,.36,.15,.035,'#4C6787'); }
    });
  } else if(kind==='seats') {
    const zc=(r.z0+r.z1)/2; const blocks:Span[]=r.z1-r.z0>.6 ? [[r.z0,zc-.1],[zc+.1,r.z1]] : [[r.z0,r.z1]];
    for(let x=r.x0+.08;x<=r.x1-.06;x+=.23) for(const [a,b] of blocks) {
      builder.box(x,y,(a+b)/2,.11,.07,b-a,'#46618A'); builder.box(x-.065,y,(a+b)/2,.03,.17,b-a,'#3A5279');
    }
  } else if(kind==='shop') {
    for(const side of ['port','starboard'] as const) {
      const run=sideRun(r,side,.03);
      for(const [a,b] of subtract([[run.from,run.to]],openingsOn(room.doors,side).map(([a,b]):Span=>[a-.1,b+.1]))) wall(builder,point('x',run.at,a),point('x',run.at,b),y,y+.24,.08,'#7F6FA3');
    }
    for(let z=r.z0+.35;z<r.z1-.3;z+=.42) builder.box((r.x0+r.x1)/2,y,z,Math.max(.2,r.x1-r.x0-.6),.18,.1,'#B9A6D6');
  } else if(kind==='reception') {
    const [x,z]=centre(r); const alongX=r.x1-r.x0>=r.z1-r.z0; const length=Math.min(.8,(alongX ? r.x1-r.x0 : r.z1-r.z0)*.6);
    builder.box(x,y,z,alongX ? length : .16,.16,alongX ? .16 : length,'#3C536B');
    builder.box(x,y+.16,z,alongX ? length+.03 : .19,.02,alongX ? .19 : length+.03,'#E8DCC8');
  } else if(kind==='kids') {
    const colors=['#E85D5D','#4FA3E0','#F2C94C','#5CC28A'];
    const count=Math.min(14,Math.round((r.x1-r.x0)*(r.z1-r.z0)*3));
    for(let i=0;i<count;i++) {
      const u=(Math.sin(i*12.9898+room.x0*7.1)*43758.5453)%1; const v=(Math.sin(i*78.233+room.z0*3.7)*24634.6345)%1;
      const s=.1+.05*(i%3);
      builder.box(r.x0+s/2+Math.abs(u)*(r.x1-r.x0-s),y,r.z0+s/2+Math.abs(v)*(r.z1-r.z0-s),s,.05+.03*(i%3),s,colors[i%colors.length]!);
    }
  } else if(kind==='conference') {
    const [x,z]=centre(r); const alongX=r.x1-r.x0>=r.z1-r.z0; const length=(alongX ? r.x1-r.x0 : r.z1-r.z0)*.7;
    builder.box(x,y+.14,z,alongX ? length : .26,.025,alongX ? .26 : length,'#8A6A50');
    builder.box(x,y,z,alongX ? length*.8 : .05,.14,alongX ? .05 : length*.8,'#5F6670');
    for(let s=-length/2+.1;s<=length/2-.1;s+=.2) for(const side of [-1,1]) builder.box(alongX ? x+s : x+side*.2,y,alongX ? z+side*.2 : z+s,.09,.1,.09,'#3F4D66');
  } else if(kind==='toilets') {
    const side=quietSide(room) ?? 'port'; const run=sideRun(r,side,0); const inward=side==='port'||side==='aft' ? 1 : -1;
    for(let s=run.from;s<=run.to+.001;s+=.2) {
      const [x,z]=point(run.axis,run.at,s); const [nx,nz]=run.axis==='x' ? [0,inward] : [inward,0];
      wall(builder,[x,z],[x+nx*.28,z+nz*.28],y,y+.3,.015,'#C7D6E3');
      if(s+.1<=run.to) { const [bx,bz]=point(run.axis,run.at,s+.1); builder.box(bx+nx*.06,y,bz+nz*.06,.06,.06,.06,'#F2F5F8'); }
    }
  }
}
function room(builder:ModelBuilder, pool:WallPool, room:DeckRoom, contour:P[], skipHullSides:boolean) {
  if(room.kind==='casing') {
    builder.box((room.x0+room.x1)/2,floorTop,(room.z0+room.z1)/2,room.x1-room.x0,.4,room.z1-room.z0,tone.casing); return;
  }
  tint(builder,room,roomFloor[room.kind],.006);
  if(room.kind==='lobby'||room.kind==='open-deck') return;
  for(const side of sides) {
    const run=sideRun(room,side);
    // Côté contre le bordé, en avant des terrasses : la cloison du pourtour fait office de mur.
    if(skipHullSides&&[run.from,(run.from+run.to)/2,run.to].every(s=>{ const [x,z]=point(run.axis,run.at,s); return x>=terraces&&(!contains(contour,x,z)||edgeDistance(contour,x,z)<.16); })) continue;
    pool.add({...run,color:tone.wall,glazed:room.glazed?.includes(side),openings:openingsOn(room.doors,side)});
  }
  furnish(builder,room);
}

// Cabines relevées sur les plans SVG (ponts 7 et 8), traitées comme les cabines réservables :
// sol teinté et cloisons basses de la même couleur, porte côté coursive.
function svgCabins(builder:ModelBuilder, cabins:{x:number;z:number;w:number;h:number}[], contour:P[], blocked:Rect[]) {
  // Le générateur range l'emprise transversale dans w : on garde l'orientation sans chevauchement.
  const make=(swap:boolean)=>cabins.map(c=>rectAt(c.x,c.z,swap ? c.w : c.h,swap ? c.h : c.w));
  const clashes=(rects:Rect[])=>rects.reduce((sum,a,i)=>sum+rects.slice(i+1).filter(b=>overlaps(a,b,-.03)).length,0);
  const plain=make(false); const swapped=make(true); const rects=clashes(swapped)<clashes(plain) ? swapped : plain;
  const free=(x:number,z:number)=>contains(contour,x,z)&&edgeDistance(contour,x,z)>.1;
  const pool=new WallPool();
  const neighbour=(r:Rect,i:number,axis:Axis)=>rects.some((o,j)=>{
    if(j===i) return false;
    if(axis==='x') return (Math.abs(o.x0-r.x1)<.12||Math.abs(r.x0-o.x1)<.12)&&Math.min(o.z1,r.z1)-Math.max(o.z0,r.z0)>.5*Math.min(o.z1-o.z0,r.z1-r.z0);
    return (Math.abs(o.z0-r.z1)<.12||Math.abs(r.z0-o.z1)<.12)&&Math.min(o.x1,r.x1)-Math.max(o.x0,r.x0)>.5*Math.min(o.x1-o.x0,r.x1-r.x0);
  });
  const clearance=(r:Rect,i:number,side:Side)=>{
    const [dx,dz]=direction[side]; const run=sideRun(r,side); const [x,z]=point(run.axis,run.at,(run.from+run.to)/2);
    for(let s=.03;s<=.8;s+=.04) {
      const px=x+dx*s; const pz=z+dz*s;
      if(!free(px,pz)||rects.some((o,j)=>j!==i&&px>o.x0-.005&&px<o.x1+.005&&pz>o.z0-.005&&pz<o.z1+.005)||blocked.some(o=>px>o.x0&&px<o.x1&&pz>o.z0&&pz<o.z1)) return s;
    }
    return .8;
  };
  rects.forEach((r,i)=>{
    const [cx,cz]=centre(r);
    const hull=Math.min(...[[r.x0,r.z0],[r.x1,r.z0],[r.x1,r.z1],[r.x0,r.z1]].map(([x,z])=>edgeDistance(contour,x!,z!)))<.45;
    const color=hull ? cabinHull : cabinInner;
    builder.box(cx,floorTop,cz,r.x1-r.x0-.012,.035,r.z1-r.z0-.012,color);
    // Porte sur un côté perpendiculaire à la rangée, vers l'espace le plus dégagé.
    const inRowX=neighbour(r,i,'x'); const inRowZ=neighbour(r,i,'z');
    const candidates:Side[]=inRowX&&!inRowZ ? ['port','starboard'] : inRowZ&&!inRowX ? ['aft','fore'] : sides;
    const best=candidates.map(side=>({side,room:clearance(r,i,side)})).sort((p,q)=>q.room-p.room)[0];
    for(const side of sides) {
      const run=sideRun(r,side);
      if([run.from,run.to].every(s=>{ const [x,z]=point(run.axis,run.at,s); return x>=terraces&&edgeDistance(contour,x,z)<.12; })) continue;
      const mid=(run.from+run.to)/2;
      pool.add({...run,color,openings:best&&best.side===side&&best.room>=.14 ? [[mid-.085,mid+.085]] : []});
    }
  });
  pool.build(builder,.51,.035);
}

// Garages : plancher suivant la coque, files peintes, caissons, épontilles, rampes, portes
// arrière et véhicules garés dans les files, jamais dans les caissons ni sur les rampes.
function garageOutline(y:number) { return inset(hullRing(y-.08,ringOf(svgHull)),.1); }
function ramp(builder:ModelBuilder, r:GarageRamp, rise:number) {
  const length=r.x1-r.x0; const width=r.z1-r.z0; if(length<.1||width<.1) return;
  const low=r.rise==='fore' ? r.x0 : r.x1; const high=r.rise==='fore' ? r.x1 : r.x0; const z=(r.z0+r.z1)/2;
  const slope=Math.atan2(rise,length)*(r.rise==='fore' ? 1 : -1);
  builder.add(new THREE.BoxGeometry(Math.hypot(length,rise),.03,width),r.fixed ? tone.ramp : tone.rampMobile,[(r.x0+r.x1)/2,floorTop+rise/2-.015,z],new THREE.Euler(0,0,slope));
  for(const side of [-1,1]) beam(builder,[low,floorTop+.02,z+side*(width/2-.02)],[high,floorTop+rise+.02,z+side*(width/2-.02)],.035,tone.kerb);
  builder.box(low+(high>low ? .04 : -.04),floorTop,z,.06,.006,width-.08,tone.handrail);
}
// Caisson central : bloc fermé jusqu'au pont supérieur ; les cages d'escaliers et d'ascenseurs
// qu'il renferme restent visibles par des ouvertures du toit, leurs portes percent ses parois.
function casingBox(builder:ModelBuilder, casing:Rect, top:number, cages:StairCage[]) {
  const t=.05; const inside=cages.filter(cage=>overlaps(cage,casing,-.02));
  if(!inside.length) { builder.box((casing.x0+casing.x1)/2,floorTop,(casing.z0+casing.z1)/2,casing.x1-casing.x0,top-floorTop,casing.z1-casing.z0,tone.casing); return; }
  for(const side of sides) {
    const run=sideRun(casing,side,t/2); const edge=sideRun(casing,side).at;
    const cuts=inside.flatMap(cage=>Math.abs(sideRun(cage,side).at-edge)<.15 ? openingsOn(cage.doors,side) : []);
    for(const [a,b] of subtract([[run.from,run.to]],cuts)) wall(builder,point(run.axis,run.at,a),point(run.axis,run.at,b),floorTop,top,t,tone.casing);
  }
  const roof=new THREE.Shape(corners(casing).map(([x,z])=>new THREE.Vector2(x,-z)));
  const inner={x0:casing.x0+t+.005,x1:casing.x1-t-.005,z0:casing.z0+t+.005,z1:casing.z1-t-.005};
  for(const cage of mergeRects(inside)) {
    const r={x0:Math.max(cage.x0,inner.x0),x1:Math.min(cage.x1,inner.x1),z0:Math.max(cage.z0,inner.z0),z1:Math.min(cage.z1,inner.z1)};
    if(r.x1-r.x0<.05||r.z1-r.z0<.05) continue;
    const points=corners(r).map(([x,z])=>new THREE.Vector2(x,-z)); if(THREE.ShapeUtils.isClockWise(points)) points.reverse();
    roof.holes.push(new THREE.Path(points));
  }
  builder.slab(roof,top-.03,tone.casing,.03);
}
function vehicles(builder:ModelBuilder, g:GarageDeck, blocked:Rect[], contour:P[]) {
  const colors=['#B8C4D6','#5F7896','#9A4A45','#D8DDE4','#3E4A61','#C9A44C'];
  let index=0;
  // Files rangées par écart à l'axe : remorques et voitures alternent, symétriques bâbord/tribord.
  const offset=(lane:Rect)=>Math.round(Math.abs(lane.x1-lane.x0>=lane.z1-lane.z0 ? lane.z0+lane.z1 : lane.x0+lane.x1)*10);
  const bands=[...new Set(g.lanes.map(offset))].sort((a,b)=>a-b);
  g.lanes.forEach(lane=>{
    const alongX=lane.x1-lane.x0>=lane.z1-lane.z0;
    const [a0,a1]=alongX ? [lane.x0,lane.x1] : [lane.z0,lane.z1];
    const c=alongX ? (lane.z0+lane.z1)/2 : (lane.x0+lane.x1)/2; const across=alongX ? lane.z1-lane.z0 : lane.x1-lane.x0;
    const truck=g.vehicles==='trucks'||(g.vehicles==='mixed'&&bands.indexOf(offset(lane))%2===1);
    const length=truck ? 3 : .9; const width=Math.min(truck ? .52 : .4,across-.08);
    if(width<.2) return;
    for(let s=a0+.12;s+length<=a1-.08;) {
      const r=alongX ? {x0:s,x1:s+length,z0:c-width/2,z1:c+width/2} : {x0:c-width/2,x1:c+width/2,z0:s,z1:s+length};
      const corners:P[]=[[r.x0,r.z0],[r.x1,r.z0],[r.x1,r.z1],[r.x0,r.z1]];
      if(blocked.some(b=>overlaps(r,b,.04))||!corners.every(([x,z])=>contains(contour,x,z))) { s+=.2; continue; }
      const color=colors[index++%colors.length]!;
      const box=(from:number,to:number,y0:number,h:number,w:number,tint:string)=>{
        if(alongX) builder.box(s+(from+to)/2,y0,c,to-from,h,w,tint); else builder.box(c,y0,s+(from+to)/2,w,h,to-from,tint);
      };
      if(truck) { box(length-.5,length,floorTop+.01,.28,width-.02,color); box(0,length-.55,floorTop+.02,.3,width,tone.trailer); }
      else { box(0,length,floorTop+.01,.11,width,color); box(.22,.7,floorTop+.12,.09,width-.05,tone.carGlass); }
      s+=length+(truck ? .3 : .18);
    }
  });
}
function garage(builder:ModelBuilder, g:GarageDeck, storey:number, blocked:Rect[], contour:P[], cages:StairCage[]) {
  const top=storey-.08; const lines=new WallPool();
  const obstacles=[...g.casings,...blocked];
  for(const lane of g.lanes) {
    const alongX=lane.x1-lane.x0>=lane.z1-lane.z0;
    for(const at of alongX ? [lane.z0,lane.z1] : [lane.x0,lane.x1]) {
      const cuts=obstacles.filter(o=>alongX ? at>o.z0-.02&&at<o.z1+.02 : at>o.x0-.02&&at<o.x1+.02).map((o):Span=>alongX ? [o.x0,o.x1] : [o.z0,o.z1]);
      lines.add({axis:alongX ? 'x' : 'z',at,from:alongX ? lane.x0 : lane.z0,to:alongX ? lane.x1 : lane.z1,color:tone.lane,openings:cuts});
    }
  }
  lines.build(builder,floorTop+.004,.022,floorTop,.03);
  for(const casing of g.casings) casingBox(builder,casing,top,cages);
  for(const [x,z] of g.pillars) builder.box(x,floorTop,z,.06,top-floorTop,.06,tone.pillar);
  for(const door of g.doors) {
    const acrossZ=door.x1-door.x0<=door.z1-door.z0; const h=Math.min(.5,top-floorTop-.02);
    const [a,b]=acrossZ ? [door.z0,door.z1] : [door.x0,door.x1]; const at=acrossZ ? (door.x0+door.x1)/2 : (door.z0+door.z1)/2;
    for(const s of [a,b]) builder.box(acrossZ ? at : s,floorTop,acrossZ ? s : at,.06,h,.06,tone.garageDoor);
    wall(builder,point(acrossZ ? 'z' : 'x',at,a),point(acrossZ ? 'z' : 'x',at,b),floorTop+h-.05,floorTop+h,.06,tone.garageDoor);
  }
  vehicles(builder,g,[...obstacles,...g.pillars.map(([x,z])=>rectAt(x,z,.08,.08)),...g.doors],contour);
}
export function createNightVesselModel() {
  const root=new THREE.Group(); const hull=new ModelBuilder();
  // Coque relevée sur MSE-Background.svg (Mega Serena, 175,4 m x 30,8 m). Livrée d'après
  // les photos : liseré rouge à la flottaison, coque jaune jusqu'au-dessus des garages.
  loft(hull,[-2.2,-2.02,-1.9],svgHull,()=>red,{bottom:red});
  loft(hull,[-1.9,-1.6,-1.3,-1,-.6,-.2,.3,.7,yellowTop],svgHull,()=>yellow);
  const bulb=new THREE.SphereGeometry(1,18,10); bulb.scale(1.15,.36,.42);
  hull.add(bulb,red,[19.1,-1.84,0]);
  // Gaillard d'avant : pavois blanc au-dessus du jaune, jusqu'au pont avant (y = 2,3).
  const bow=svgHull.filter(([l])=>l>=bowStart);
  loft(hull,[yellowTop,1.5,1.9,2.3],bow,()=>white);
  loft(hull,[2.3,2.36],bow,()=>white,{top:'#C9D3DE'});
  // Rebord du pont entre la coque et la superstructure, plus étroite.
  const ledge=svgPlanShape(hullRing(yellowTop)); const inner=svgDecks['7']?.outline;
  if(inner) { const hole=new THREE.Path(); inner.forEach(([l,w],i)=>i ? hole.lineTo(l,-w) : hole.moveTo(l,-w)); ledge.holes.push(hole); }
  hull.slab(ledge,yellowTop-.02,'#D7DEE7',.04);
  // Filet bleu marine le long des œuvres vives, relevé vers la poupe et effilé vers l'avant.
  const sweep=(x:number)=>x<-15.6 ? -.3*(-15.6-x)/1.3 : 0;
  const taper=(x:number)=>Math.min(1,Math.max(0,(10.6-x)/2));
  band(hull,svgHull,-16.9,10.6,x=>-1.14+sweep(x)-.18*taper(x),x=>-1.14+sweep(x),navy,.012);
  // Portes arrière (rampes garages) nervurées, sur le tableau.
  for(const side of [-1,1]) {
    hull.box(-17.2,-1.5,side*1.35,.05,2.4,1.9,'#F2C200');
    for(let y=-1.38;y<.85;y+=.24) hull.box(-17.235,y,side*1.35,.03,.05,1.8,'#C99A00');
    for(const dz of [-.95,.95]) hull.box(-17.23,-1.5,side*1.35+dz,.04,2.4,.08,'#C99A00');
  }
  // Écubier et sabords d'amarrage à l'avant.
  for(const side of [-1,1] as const) {
    hull.box(16.1,-1.1,side*(hullSide(16.1,side)+.01),1.1,.55,.03,black);
    for(const x of [14.9,15.8]) hull.box(x,.82,side*(hullSide(x,side)+.01),.28,.16,.03,black);
  }
  // Logo de la coque : le vrai logo « corsica ferries · sardinia ferries » (image), centré sur la
  // tête de Maure ; à défaut d'images (hors navigateur), lettrage et tête de Maure dessinés.
  const logoX=-.37; const livery=liveryTextures();
  if(!livery) for(const side of [-1,1] as const) moorHead(hull,logoX,-.35,side*(hullSide(logoX,side)+.008),side,1.3);
  const hullGroup=finish(hull); hullGroup.name='night-hull'; root.add(hullGroup);
  // Lettrage de la coque, lu de gauche à droite sur chaque flanc comme sur les photos.
  for(const side of [-1,1] as const) {
    const z=(x:number)=>side*(hullSide(x,side)+.015);
    const at=(offset:number)=>logoX+side*offset;
    if(livery) {
      // Image 1280 × 141, tête de Maure à 48,8 % de la largeur : placée à logoX sur chaque flanc.
      const width=18.2; const centre=logoX+side*.012*width;
      const flank=Math.max(...[-1,-.5,0,.5,1].map(k=>hullSide(centre+k*width/2,side)));
      root.add(liveryDecal(livery.hull,centre,-.3,side*(flank+.02),side,width,width*141/1280));
    } else {
      paint(root,'corsica ferries',at(-5.1),-.82,z(at(-5.1)),side,7.3,1.5,.022);
      paint(root,'sardinia ferries',at(5.6),-.82,z(at(5.6)),side,8.4,1.5,.022);
    }
    paint(root,'MEGA SERENA',15.1,.2,z(15.1),side,1.5);
    paint(root,'MEGA SERENA',-15.4,.45,z(-15.4),side,1.2);
    paint(root,'GENOVA',-15.4,.22,z(-15.4),side,.55);
  }
  const topLevel=Math.max(...shipDecks.map(deck=>deck.level));
  const levelOf=new Map<string,number>(shipDecks.map(deck=>[deck.id,deck.level]));
  const order=[...shipDecks].sort((a,b)=>a.level-b.level);
  const storeyAbove=(level:number)=>{ const next=order.find(deck=>deck.level>level); return next ? deckHeight(next.level,0,false)-deckHeight(level,0,false) : undefined; };
  // Les ponts de la superstructure suivent le contour relevé (identique sur les plans 7, 8 et 11),
  // les garages (2 à 3C) le bordé de la coque à leur hauteur.
  const contours=new Map<string,P[]>(shipDecks.map(deck=>{
    const svg=svgDecks[deck.id]?.outline ?? (deck.level>=4 ? svgDecks['11']?.outline : undefined);
    const fallback=()=>outline(deck.level>=9 ? 28 : 33.4,deck.level>=9 ? 5.7 : 6.4).getPoints(6).map((p):P=>[p.x,-p.y]);
    return [deck.id,deck.level<4 ? garageOutline(deckHeight(deck.level,0,false)) : svg ?? fallback()];
  }));
  // Une cage d'escalier rejoint la cage du même puits au pont immédiatement supérieur (au plus un
  // niveau plus haut : le pont 3C peut être sauté) ; le plancher de ce pont est alors percé.
  const cageAbove=(cage:StairCage)=>{
    const level=levelOf.get(cage.deck) ?? 0;
    return stairCages.filter(other=>other!==cage&&other.shaft===cage.shaft&&(levelOf.get(other.deck) ?? 0)>level&&(levelOf.get(other.deck) ?? 0)-level<=1.001)
      .sort((a,b)=>(levelOf.get(a.deck) ?? 0)-(levelOf.get(b.deck) ?? 0))[0];
  };
  const holes=new Map<string,Rect[]>(); const addHole=(deck:string,r:Rect)=>holes.set(deck,[...(holes.get(deck) ?? []),r]);
  const arrivals=new Set<StairCage>();
  for(const cage of stairCages) {
    const upper=cage.kind==='stairs' ? cageAbove(cage) : undefined;
    if(!upper) continue;
    const {f,start}=stairLayout(cage); arrivals.add(upper);
    addHole(upper.deck,frameRect(f,start,f.lu-cageWall,cageWall,f.lv-cageWall));
  }
  for(const r of garageRamps) addHole(r.to,r);
  const outside=new Map<DeckExit,ReturnType<typeof outsideStairs>>();
  for(const exit of deckExits) {
    const level=levelOf.get(exit.deck); const contour=contours.get(exit.deck);
    if(exit.kind!=='outside-stairs'||level===undefined||!contour) continue;
    const below=[...order].reverse().find(deck=>deck.level<level);
    const stair=outsideStairs(exit,contour,storeyAbove(level) ?? .68,below&&below.level>=4 ? deckHeight(level,0,false)-deckHeight(below.level,0,false) : undefined);
    outside.set(exit,stair);
    const next=order.find(deck=>deck.level>level);
    if(stair.hole==='own') addHole(exit.deck,stair.r); else if(stair.hole==='above'&&next) addHole(next.id,stair.r);
  }
  for(const deck of shipDecks) {
    const builder=new ModelBuilder(); const y=deckHeight(deck.level,deck.level,false);
    const plan=svgDecks[deck.id];
    const svgContour=plan?.outline ?? (deck.level>=4 ? svgDecks['11']?.outline : undefined);
    const contour=contours.get(deck.id) ?? [];
    const length=svgContour?32.8:deck.level>=9?28:33.4; const width=svgContour?6.3:deck.level>=9?5.7:6.4;
    // Plancher percé des trémies ; son dessus est à y = 0,12 (le chanfrein ajoute 0,04 de part et d'autre).
    // Un garage à plancher partiel (plateformes relevables) n'a de plancher que sur ses plateformes,
    // bordées côté bord libre d'un garde-corps.
    const partial=garageDecks.find(item=>item.deck===deck.id)?.floor;
    if(partial) for(const r of partial) {
      builder.slab(plate([[r.x0,r.z0],[r.x1,r.z0],[r.x1,r.z1],[r.x0,r.z1]],[]),-.04,'#C1CBD8',.12,1,.04);
      const edge=Math.abs(r.z0)>Math.abs(r.z1) ? r.z0+.03 : r.z1-.03;
      builder.box((r.x0+r.x1)/2,floorTop,edge,r.x1-r.x0,.05,.04,tone.garageDoor);
      builder.box((r.x0+r.x1)/2,floorTop+.2,edge,r.x1-r.x0,.025,.025,tone.garageDoor);
      for(let x=r.x0+.05;x<r.x1;x+=.6) builder.box(x,floorTop,edge,.025,.2,.025,tone.garageDoor);
    }
    else builder.slab(plate(contour,holes.get(deck.id) ?? []),-.04,'#C1CBD8',.12,1,.04);
    // Les ponts garages (2 à 3C) sont dans la coque jaune ; au-dessus, façades blanches avec un
    // filet bleu au pont 6 et le bandeau vitré bleu des salons au pont 9 (photos). L'arrière
    // reste ouvert en terrasses, comme sur les photos de la poupe.
    if(svgContour) {
      band(builder,svgContour,-15.2,99,()=>-.48,()=>-.01,deck.id==='9' ? navy : white);
      if(deck.id==='6') band(builder,svgContour,-15.2,99,()=>-.17,()=>-.08,navy,.008);
      if(deck.id==='9') windows(builder,-.34,27.8,3.2,.5,.25);
      else if(deck.level<=5) windows(builder,-.32,27.8,3.2,.2,.13);
      else windows(builder,-.32,27.8,3.2);
      rail(builder,.12,length,width);
      builder.box(-16.4,.47,0,.035,.035,width-.3,white);
      for(let z=-width/2+.3;z<width/2-.2;z+=.6) builder.box(-16.4,.12,z,.025,.35,.025,trim);
    }
    const cages=stairCages.filter(cage=>cage.deck===deck.id); const rooms=deckRooms.filter(item=>item.deck===deck.id);
    const exits=deckExits.filter(exit=>exit.deck===deck.id); const g=garageDecks.find(item=>item.deck===deck.id);
    const ramps=garageRamps.filter(item=>item.from===deck.id||item.to===deck.id);
    const stairs=exits.flatMap(exit=>{ const stair=outside.get(exit); return stair ? [stair] : []; });
    const blocked:Rect[]=[...cages,...rooms,...ramps,...stairs.map(stair=>stair.r),...exits.filter(exit=>exit.kind!=='outside-stairs').map(exit=>rectAt(exit.x,exit.z,.6,.6))];
    const storey=storeyAbove(deck.level);
    // Cloisons : pourtour, locaux et cloisons isolées (alignements réunis), cages.
    const doors=deck.level>=4 ? perimeter(builder,svgContour ?? contour,exits,deck.level===topLevel ? 'open' : deck.id==='9' ? 'salons' : 'cabins') : new Set<DeckExit>();
    const pool=new WallPool();
    for(const item of rooms) room(builder,pool,item,svgContour ?? contour,deck.level>=4&&deck.level<topLevel);
    for(const part of partitions.filter(item=>item.deck===deck.id)) {
      const [from,to]=[Math.min(part.x0,part.x1),Math.max(part.x0,part.x1)]; const [zFrom,zTo]=[Math.min(part.z0,part.z1),Math.max(part.z0,part.z1)];
      if(zTo-zFrom<.02) pool.add({axis:'x',at:(part.z0+part.z1)/2,from,to,color:tone.wall});
      else if(to-from<.02) pool.add({axis:'z',at:(part.x0+part.x1)/2,from:zFrom,to:zTo,color:tone.wall});
      else wall(builder,[part.x0,part.z0],[part.x1,part.z1],floorTop,.515,.04,tone.wall,1,.02);
    }
    // Sous les ponts garages rapprochés (0,34), les cloisons s'arrêtent sous le plancher supérieur.
    const ceiling=Math.min(.53,(storey ?? .68)-.09);
    pool.build(builder,ceiling-.015,.04);
    for(const cage of cages) {
      if(cage.kind==='lift') { liftCage(builder,cage,ceiling); continue; }
      const upper=cageAbove(cage); const upperLevel=upper ? levelOf.get(upper.deck) : undefined;
      stairCage(builder,cage,upperLevel===undefined ? undefined : deckHeight(upperLevel,0,false)-deckHeight(deck.level,0,false),arrivals.has(cage),ceiling);
    }
    // Sorties : escaliers extérieurs, portes (hors pourtour), postes de rassemblement, embarquement.
    for(const stair of stairs) stair.draw(builder);
    for(const exit of exits) {
      if(exit.kind==='exit-door'&&!doors.has(exit)) {
        const [fx,fz]=direction[exit.facing]; exitDoor(builder,[exit.x,exit.z],[-fz,fx],[-fx,-fz]);
      }
      floorMarks(builder,exit);
    }
    if(deck.cabins) {
      // Coursive centrale (ponts de démo sans plan relevé), interrompue par les cages et les locaux qui la traversent.
      // Les cabines réservables elles-mêmes sont dessinées à part, cliquables.
      const z=toZ(96); const across=blocked.filter(r=>r.z0<z+.125&&r.z1>z-.125).map((r):Span=>[r.x0,r.x1]);
      if(!plan) for(const [a,b] of subtract([[-14.8,13.2]],across)) builder.box((a+b)/2,floorTop,z,b-a,.006,.25,'#BAC6D4');
    } else if(plan) {
      svgCabins(builder,plan.cabins,svgContour ?? contour,blocked);
    } else if(deck.level>=7) {
      // Mobilier générique des ponts 9 et 10, seulement hors des locaux et des cages relevés.
      const clear=(x:number,z:number,w:number,d:number)=>!blocked.some(r=>overlaps(rectAt(x,z,w,d),r,.3));
      for(let x=-11;x<12;x+=2.2) for(const side of [-1,1]) {
        if(clear(x,side*1.6,.9,.55)) builder.box(x,floorTop,side*1.6,.9,.13,.55,'#7892B1');
        if(clear(x,side*.8,.5,.4)) builder.box(x,floorTop,side*.8,.5,.28,.4,'#D6C8AE');
      }
    } else if(g) {
      garage(builder,g,storey ?? .68,blocked,contour,cages);
    } else {
      for(let x=-12;x<12;x+=2.7) for(const side of [-1,1]) {
        if(blocked.some(r=>overlaps(rectAt(x,side*1.6,1.1,.5),r,.05))) continue;
        builder.box(x,floorTop,side*1.6,1.1,.18,.5,'#8297AF'); builder.box(x,floorTop+.18,side*1.6,.55,.16,.44,navy);
      }
    }
    for(const item of garageRamps) {
      const to=levelOf.get(item.to);
      if(item.from===deck.id&&to!==undefined) ramp(builder,item,deckHeight(to,0,false)-deckHeight(deck.level,0,false));
    }
    const group=finish(builder); group.name=`night-deck-${deck.id}`; group.userData.deckLevel=deck.level; group.position.y=y; root.add(group);
  }
  // Superstructures du pont supérieur, placées d'après le plan longitudinal et les photos
  // (positions rapportées à la superstructure, de x = -16,5 à 16,3). Elles appartiennent au
  // pont le plus haut : la vue en coupe les masque quand un pont inférieur est affiché.
  const top=new ModelBuilder(); const t=.12;
  // Roufs : salon arrière, rouf central (cheminée, nom du navire) et socle du grand mât.
  for(const [x0,x1,w,h] of [[-14,-11,4.2,.7],[-6.6,4.1,4.6,1],[10.1,11.9,2.4,.8]] as const) {
    top.box((x0+x1)/2,t,0,x1-x0,h,w,white);
    for(const side of [-1,1]) for(let x=x0+.35;x<x1-.3;x+=.5) top.box(x,t+h*.42,side*(w/2+.01),.28,.2,.02,'#263A5C');
  }
  // Cheminée au tiers arrière : bandes bleu marine / jaune / bleu marine, couronne noire ajourée.
  const base=t+1;
  for(const [x0,x1,half,y0,y1,color] of [[-5.9,-1.36,1.15,0,.55,navy],[-5.78,-1.38,1.12,.55,2.1,yellow],[-5.6,-1.42,1.1,2.1,2.7,navy]] as const) {
    top.slab(rounded(x0,x1,half),base+y0,color,y1-y0);
  }
  const funnelMoor=liveryTextures();
  if(!funnelMoor) for(const side of [-1,1] as const) moorHead(top,-3.58,base+1.32,side*1.12,side,1.15);
  top.slab(rounded(-5.2,-1.8,.75),base+2.7,black,.85);
  const crown=rounded(-5.5,-1.45,1.08).getSpacedPoints(26);
  for(const point of crown.slice(0,-1)) top.box(point.x,base+2.7,-point.y,.07,.85,.07,black);
  top.slab(rounded(-5.6,-1.35,1.16),base+3.55,black,.1);
  top.slab(rounded(-5.55,-1.4,1.12),base+3.1,black,.05);
  // Tour radar en treillis surmontée de son radôme.
  for(const dx of [-.25,.25]) for(const dz of [-.25,.25]) top.box(5.35+dx,t,dz,.06,2,.06,trim);
  for(let k=0;k<4;k++) for(const dz of [-.25,.25]) {
    top.add(new THREE.BoxGeometry(.04,.62,.04),trim,[5.35,t+.25+k*.45,dz],new THREE.Euler(0,0,k%2 ? .7 : -.7));
  }
  top.box(5.35,t+2,0,.75,.07,.75,white);
  top.add(new THREE.SphereGeometry(.3,14,10),white,[5.35,t+2.32,0]);
  // Grand mât blanc avec plateformes, vergue et radar.
  top.box(11,t+.8,0,.22,2.8,.22,white);
  top.box(11,t+2.25,0,.6,.06,.9,white);
  top.box(11,t+2.95,0,.08,.08,1.7,white);
  top.box(11,t+3.3,0,.08,.06,1.2,navy);
  // Passerelle à l'avant de la superstructure : deux niveaux, ailerons et bandeau vitré.
  top.box(14.65,t,0,3.3,1.45,5.6,white);
  top.box(15.75,t+.95,0,1.1,.5,6.9,white);
  top.box(16.31,t+1.02,0,.03,.28,6.7,'#1E2C4F');
  for(const side of [-1,1]) {
    top.box(14.2,t+1.02,side*2.81,2.1,.28,.02,'#1E2C4F');
    top.box(15.75,t+1.02,side*3.46,1,.28,.02,'#1E2C4F');
    for(let z=-2.4;z<=2.4;z+=.6) top.box(16.31,t+.42,z,.03,.2,.32,'#263A5C');
  }
  // Canots de sauvetage orange sur bossoirs : deux à l'arrière de la cheminée, un canot de
  // secours et un canot à l'avant, de chaque bord.
  for(const side of [-1,1]) {
    for(const [x0,x1,r] of [[-8.45,-6.2,.3],[-6,-3.75,.3],[4.1,5.7,.22],[6.2,8.7,.3]] as const) {
      top.add(new THREE.CapsuleGeometry(r,x1-x0-2*r,4,10),lifeboat,[(x0+x1)/2,t+.55,side*3.42],new THREE.Euler(0,0,Math.PI/2));
      for(const x of [x0+.35,x1-.35]) {
        top.box(x,t,side*3.12,.1,1,.12,'#B8C2CC');
        top.box(x,t+.95,side*3.3,.08,.08,.5,'#B8C2CC');
      }
    }
  }
  const topGroup=finish(top); topGroup.name='night-top-structures'; topGroup.userData.deckLevel=topLevel;
  topGroup.position.y=deckHeight(topLevel,topLevel,false);
  // Panneau jaune « MEGA SERENA » sur le rouf central, comme sur les photos.
  for(const side of [-1,1] as const) {
    const board=new THREE.Mesh(new THREE.BoxGeometry(2.1,.28,.04),new THREE.MeshLambertMaterial({color:yellow}));
    board.position.set(1.9,t+1.16,side*2.32); topGroup.add(board);
    paint(topGroup,'MEGA SERENA',1.9,t+1.09,side*2.345,side,1.8);
  }
  // Tête de Maure de la cheminée (image du logo), sur la bande jaune de chaque bord.
  if(funnelMoor) for(const side of [-1,1] as const) topGroup.add(liveryDecal(funnelMoor.moor,-3.58,base+1.32,side*1.135,side,1.14*98/110,1.14));
  root.add(topGroup);
  return root;
}
