import * as THREE from 'three';
import { shipDecks } from '@corsica/shared';
import { ModelBuilder, outline } from './vessel-model';
import { deckHeight, toX, toZ } from './boat-view';
import { flatText } from './flat-text';

// A decorative demo vessel. Cabin positions and deck identities still come from
// the shared inventory; this silhouette is not a survey of the assigned ship.
const white='#E7EDF5'; const trim='#8295B5'; const navy='#252B6A'; const warm='#F7C67A';
function windows(builder: ModelBuilder, y: number, length=27.8, z=3.22) {
  for(const side of [-1,1]) for(let x=-13.8;x<length-13.8;x+=.71) {
    builder.box(x,y,side*z,.42,.19,.035,(Math.round((x+14)*10)%3===0) ? warm : '#293B60');
  }
}
function rail(builder:ModelBuilder,y:number,length:number,width:number) {
  for(const side of [-1,1]) {
    builder.box(-.5,y+.35,side*width/2,length-2,.035,.035,white);
    for(let x=-length/2+1;x<length/2-1;x+=1.2) builder.box(x,y,side*width/2,.025,.35,.025,trim);
  }
}
function finish(builder:ModelBuilder) {
  const group=builder.finish();
  group.traverse(object=>{if(object instanceof THREE.Mesh) {
    const material=object.material as THREE.MeshLambertMaterial;
    if(material.color.getHexString()==='f7c67a') { material.emissive.set(warm); material.emissiveIntensity=.65; }
    material.side=THREE.DoubleSide;
  }});
  return group;
}
export function createNightVesselModel() {
  const root=new THREE.Group(); const hull=new ModelBuilder();
  hull.slab(outline(33.6,6.1),-2.2,'#C5AD27',.45,1,.1);
  hull.slab(outline(34.1,6.65),-1.76,'#FFDD32',1.55,1,.12);
  hull.slab(outline(34.1,6.65),-.2,white,.28);
  hull.slab(outline(34,6.6),-.4,'#FFED00',.1);
  windows(hull,-.1);
  const hullGroup=finish(hull); hullGroup.name='night-hull'; root.add(hullGroup);
  // Branding is actual geometric text on the hull, not a texture per cabin.
  for(const side of [-1,1]) {
    const text=flatText('Corsica Ferries',.58);
    const mesh=new THREE.Mesh(text,new THREE.MeshBasicMaterial({color:navy,side:THREE.DoubleSide}));
    mesh.position.set(side===1?-.3:0,-1.22,side*3.13); if(side===-1) mesh.rotation.y=Math.PI;
    root.add(mesh);
  }
  for(const deck of shipDecks) {
    const builder=new ModelBuilder(); const y=deckHeight(deck.level,deck.level,false); const length=deck.level>=9?28:33.4; const width=deck.level>=9?5.7:6.4;
    builder.slab(outline(length,width),0,'#C1CBD8',.12,1,.04);
    // Opaque white exterior ribbons give the lower storeys a believable hull.
    for(const side of [-1,1]) {
      builder.box(-1.3,-.48,side*width/2,length-5,.47,.045,white);
      builder.box(-1.3,-.07,side*(width/2+.015),length-5,.065,.045,navy);
    }
    windows(builder,-.32,length-5,width/2+.03);
    rail(builder,.12,length,width);
    if(deck.cabins) {
      builder.box(-.8,.12,toZ(96),28,.025,.25,'#BAC6D4');
      for(const x of [300,690]) for(let step=0;step<6;step++) builder.box(toX(x)-.3+step*.1,.14+step*.035,toZ(115),.09,.05,.5,white);
      builder.box(toX(320),.12,toZ(70),.55,.38,.5,'#62799A');
    } else if(deck.level>=7) {
      for(let x=-11;x<12;x+=2.2) for(const side of [-1,1]) {
        builder.box(x,.13,side*1.6,.9,.13,.55,'#7892B1');
        builder.box(x,.13,side*.8,.5,.28,.4,'#D6C8AE');
      }
    } else {
      for(let x=-12;x<12;x+=2.7) for(const side of [-1,1]) {
        builder.box(x,.13,side*1.6,1.1,.18,.5,'#8297AF'); builder.box(x,.31,side*1.6,.55,.16,.44,navy);
      }
    }
    const group=finish(builder); group.name=`night-deck-${deck.id}`; group.userData.deckLevel=deck.level; group.position.y=y; root.add(group);
  }
  // A compact stern superstructure survives the cutaway so the silhouette
  // remains recognisably a ferry while its active cabin deck is exposed.
  const castle=new ModelBuilder();
  for(let step=0;step<4;step++) {
    const y=1.6+step*.65; const width=5.8-step*.55;
    castle.box(-14.35,y,0,2.5,.58,width,white);
    for(const side of [-1,1]) for(let x=-15.3;x<-13.25;x+=.44) castle.box(x,y+.2,side*(width/2+.01),.28,.2,.025,'#263A5C');
    rail(castle,y+.6,3,width);
  }
  castle.box(-14.1,4.2,0,2.0,1.5,2.0,'#FFDD32');
  castle.box(-14.1,5.7,0,2.08,.22,2.06,navy);
  for(const z of [-.5,0,.5]) castle.box(-14.1,5.92,z,1.6,.18,.2,'#59708D');
  castle.box(-15.35,4.1,0,.08,2.6,.08,white);
  castle.box(-15.35,6.2,0,1.5,.05,.05,white);
  castle.box(-15.35,6.68,0,.12,.08,.12,warm);
  // Bridge at the pointed bow; placed beyond the demo cabin footprint.
  castle.box(15.6,1.8,0,1.45,.7,1.45,white);
  castle.box(15.6,2.05,0,1.5,.22,1.5,'#284464');
  castle.box(15.6,2.5,0,1.6,.09,1.6,white);
  const castleGroup=finish(castle); castleGroup.name='night-superstructure'; root.add(castleGroup);
  return root;
}
