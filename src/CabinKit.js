// Borrowed Time · what stands in each cabin, who is staying there, and what is on the door.
//
// Cabins.js used to put the same flat-coloured kit desk, lamp and rug in all 104 fill cabins. Here every cabin
// gets a class, a number, an occupant and its own plan: the plan is made from the room's walls, colliders, door
// and walking lane, so nothing blocks a door, a bed, the wardrobe or a passenger's route. Everything drawn is a
// prop-pack model or joinery built here with the AAA library's wood, paint, brass and porcelain.
import {THREE as T} from './three.js?v=20261223-wheel1'
import {aaaSet} from './ShipTextures.js?v=20261223-wheel1'
import {inPassage,buildCabin,cabinPiece} from './Saloon.js?v=20261223-wheel1'

export const FILL=/^[A-F]\.(aft|fore)\d(in|out|p)\d+$/
const DORM=/^[A-F]\.(aft|fore)\dstbd$|^[A-F]\.(aft|fore)\ddorm\d$/
const AAA='./assets/textures/aaa/'
const V2=k=>'V2:aaa_'+k
export const CABIN_MODELS=['TABLE_LAMP','STEAMER_TRUNK','LUGGAGE_PILE','WRITING_DESK','VANITY_DRESSER','HALLWAY_CONSOLE','CLUB_CHAIR','CHAMPAGNE','DIPLOMAT_BRIEFCASE','JEWELRY_BOX',
 V2('dining_chair_velvet'),V2('framed_oil_paintings'),V2('vintage_typewriter_desk'),V2('crystal_decanter_tray'),V2('vintage_gramophone'),V2('cigar_humidor_poker_set'),V2('potted_kentia_palm'),V2('tabletop_clutter_library'),V2('velvet_chaise_lounge')]

// ---- Numbers and names ------------------------------------------------------------------------------------
// Odd numbers to starboard, even to port, counted from the bow. 01-09 belong to the suites amidships.
export function numberCabins(data){
 const decks=new Map()
 for(const r of data.rooms){
  if(r.kind!=='cabins')continue
  r.cabinClass=/^(First-class|Suite|Cabin )/.test(r.name)?1:/^Second/.test(r.name)?2:3
  r.fineCabin=/^(First-class|Suite)/.test(r.name)
  if(FILL.test(r.id)){if(!decks.has(r.deck))decks.set(r.deck,[]);decks.get(r.deck).push(r)}
 }
 for(const [deck,list] of decks){
  const at=(r,i)=>r.polygon.reduce((a,p)=>a+p[i],0)/r.polygon.length
  list.sort((a,b)=>at(a,1)-at(b,1)||at(a,0)-at(b,0))
  let odd=11,even=10
  list.forEach((r,i)=>{
   const port=at(r,0)<0
   r.cabinNo=deck+(port?even:odd);r.cabinSeq=i
   if(port)even+=2;else odd+=2
   r.name=r.name.replace(/(stateroom|cabin)\s+\S+$/,'$1 '+r.cabinNo)
  })
 }
}

// ---- Occupants ---------------------------------------------------------------------------------------------
// desk: what the valuables stand on. side: a second surface with things on it. floor: free-standing pieces.
const FIRST=[
 {who:'actress',desk:'vanity',side:['CHAMPAGNE'],floor:['chaise','LUGGAGE_PILE','palm','STEAMER_TRUNK'],trunk:0},
 {who:'novelist',desk:'writing',side:[V2('vintage_typewriter_desk')],floor:['chair','LUGGAGE_PILE'],trunk:1},
 {who:'collector',desk:'console',side:null,floor:[V2('framed_oil_paintings'),'STEAMER_TRUNK'],trunk:2},
 {who:'widow',desk:'vanity',side:['clock'],floor:['STEAMER_TRUNK','chair'],trunk:3},
 {who:'tenor',desk:'writing',side:null,floor:[V2('vintage_gramophone'),'club','STEAMER_TRUNK'],trunk:2},
 {who:'banker',desk:'writing',side:[V2('crystal_decanter_tray')],floor:['club','DIPLOMAT_BRIEFCASE'],trunk:1},
 {who:'newlyweds',desk:'console',side:['CHAMPAGNE'],floor:['chaise','palm','STEAMER_TRUNK','LUGGAGE_PILE'],trunk:0},
 {who:'gambler',desk:'writing',side:[V2('cigar_humidor_poker_set')],floor:['chair','STEAMER_TRUNK'],trunk:3},
]
const SECOND=[
 {who:'teacher',desk:'writing',side:null,floor:['LUGGAGE_PILE','chair']},
 {who:'salesman',desk:'dresser',side:null,floor:['STEAMER_TRUNK','DIPLOMAT_BRIEFCASE']},
 {who:'governess',desk:'console',side:null,floor:['LUGGAGE_PILE']},
 {who:'clerk',desk:'writing',side:['books'],floor:['STEAMER_TRUNK']},
 {who:'priest',desk:'dresser',side:null,floor:['chair','LUGGAGE_PILE']},
]
const THIRD=[
 {who:'emigrants',desk:'washstand',side:null,floor:['STEAMER_TRUNK','suitcase']},
 {who:'navvy',desk:'chest',side:null,floor:['suitcase','stool']},
 {who:'seamstress',desk:'washstand',side:null,floor:['LUGGAGE_PILE','stool']},
 {who:'farmhand',desk:'chest',side:null,floor:['bench','suitcase']},
]
// Desk: [width, depth, height of its top, how far the front must stay clear]
const DESK={writing:[1.24,.64,.775],vanity:[1.16,.52,.785],console:[1.18,.42,.825],dresser:[1.2,.5,.84],washstand:[1.16,.5,.8],chest:[1.16,.46,.72]}
// Floor pieces: [width, depth, height, scale]
const FLOOR={STEAMER_TRUNK:[.96,.6,.6,1],LUGGAGE_PILE:[.78,.56,.76,1],palm:[.8,.8,1.5,.62],chair:[.5,.56,1,1],club:[.87,.78,1.03,1],DIPLOMAT_BRIEFCASE:[.48,.2,.4,1],
 chaise:[1.79,.77,.95,1],suitcase:[.48,.2,.4,1],[V2('framed_oil_paintings')]:[1.4,.62,1.3,.78],[V2('vintage_gramophone')]:[.62,.8,1.4,.92],stool:[.38,.38,.46,1],bench:[1.1,.32,.46,1],sidetable:[.62,.42,.72,1]}

// ---- Plan --------------------------------------------------------------------------------------------------
const YAW={far:0,near:Math.PI,left:Math.PI/2,right:-Math.PI/2}
export function planCabin(rec,cols,portals){
 const {room}=rec,f=room.floor,xs=room.polygon.map(p=>p[0]),zs=room.polygon.map(p=>p[1])
 const x0=Math.min(...xs)+.12,x1=Math.max(...xs)-.12,z0=Math.min(...zs)+.12,z1=Math.max(...zs)-.12
 const cls=room.cabinClass,seq=room.cabinSeq??rec.index
 const pool=cls===1?FIRST:cls===2?SECOND:THIRD,deckShift='BCDEF'.indexOf(room.deck)
 const guest=pool[(seq+Math.max(0,deckShift)*3)%pool.length]
 Object.assign(rec,{cls,seq,guest,paper:(seq*3+deckShift*2)%5,wood:(seq*2+deckShift)%3,rug:(seq*3+deckShift)%4,items2:[]})
 let h=2166136261;for(const c of room.id)h=Math.imul(h^c.charCodeAt(0),16777619)
 const rnd=()=>{h=Math.imul(h^h>>>15,2246822507)+0x9e3779b9|0;return((h^h>>>13)>>>0)/4294967296}
 const solid=[],clear=[]
 const box=(a,x,z,w,d)=>a.push([x-w/2,z-d/2,x+w/2,z+d/2])
 for(const c of cols){
  if(c.type==='floor'||c.id.startsWith('col.Door')||c.id.startsWith('col.Wall')||c.center[1]-c.size[1]/2>f+1.7)continue
  if(rec.ownDesk&&c===rec.ownDesk)continue
  box(solid,c.center[0],c.center[2],c.size[0],c.size[2])
 }
 for(const c of cols)if(/Header .*partition/.test(c.id))box(clear,c.center[0],c.center[2],c.size[0]<c.size[2]?1.9:1.3,c.size[0]<c.size[2]?1.3:1.9)
 for(const p of portals){
  if(p.a!==room.id&&p.b!==room.id)continue
  const [x,,z]=p.pos,onX=Math.min(Math.abs(x-x0),Math.abs(x-x1))<.3
  // the doorway, the swing of the leaf, and where the passenger stands when home (Lanes.js: 1.73 m in)
  if(onX){const s=Math.abs(x-x0)<.3?1:-1;box(clear,x+s*1.15,z,2.3,p.width+.1);const end=Math.abs(z-z1)<Math.abs(z-z0)?z1:z0;clear.push([Math.min(x,x+s*1.6),Math.min(z,end),Math.max(x,x+s*1.6),Math.max(z,end)])}
  else{const s=Math.abs(z-z0)<.3?1:-1;box(clear,x,z+s*1.15,p.width+.1,2.3)}
 }
 for(const t of rec.spots){       // room to stand at the wardrobe and beside the bed
  const n=[Math.sin(t.front),Math.cos(t.front)]
  box(clear,t.x+n[0]*(t.w+.4),t.z+n[1]*(t.d+.4),n[0]?.8:t.w*2,n[1]?.8:t.d*2)
 }
 const hit=(b,list,g=0)=>list.some(c=>c[0]<b[2]+g&&c[2]>b[0]-g&&c[1]<b[3]+g&&c[3]>b[1]-g)
 function spot(w,d,front,walls){
  const found=[]
  for(const wall of walls){
   const side=wall==='left'||wall==='right',lo=(side?z0:x0)+w/2+.04,hi=(side?z1:x1)-w/2-.04
   for(let t=lo;t<=hi+1e-6;t+=.12){
    const off=d/2+(/^[CD]$/.test(room.deck)?.04:.015),x=wall==='left'?x0+off:wall==='right'?x1-off:t,z=wall==='far'?z0+off:wall==='near'?z1-off:t
    const W=side?d:w,D=side?w:d,b=[x-W/2,z-D/2,x+W/2,z+D/2]
    if(hit(b,solid,.03)||hit(b,clear))continue
    const n=[Math.round(Math.sin(YAW[wall])),Math.round(Math.cos(YAW[wall]))]
    const fx=x+n[0]*(d/2+front/2),fz=z+n[1]*(d/2+front/2),fb=[fx-(side?front:w)/2,fz-(side?w:front)/2,fx+(side?front:w)/2,fz+(side?w:front)/2]
    if(hit(fb,solid)||fb[0]<x0-.01||fb[2]>x1+.01||fb[1]<z0-.01||fb[3]>z1+.01)continue
    found.push({x,z,b,fb,yaw:YAW[wall],wall})
   }
   if(found.length)break
  }
  return found
 }
 const mix=a=>{const o=[...a];for(let i=o.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[o[i],o[j]]=[o[j],o[i]]}return o}
 function put(key,size,front,walls,extra={}){
  const list=spot(size[0],size[1],front,walls);if(!list.length)return null
  const at=list[Math.floor(rnd()*list.length)]
  solid.push(at.b);if(front>.3)clear.push(at.fb)
  const it={key,x:at.x,z:at.z,yaw:at.yaw,wall:at.wall,w:size[0],d:size[1],h:size[2],scale:size[3]??1,...extra}
  rec.items2.push(it);return it
 }
 // The desk first: which wall it stands on changes from one cabin to the next.
 const D=DESK[guest.desk]
 let desk
 if(rec.fixed){desk={key:'desk',...rec.fixed,w:D[0],d:D[1],h:D[2]};rec.items2.push(desk);box(solid,desk.x,desk.z,Math.sin(desk.yaw)**2>.5?desk.d:desk.w,Math.sin(desk.yaw)**2>.5?desk.w:desk.d);box(clear,desk.x+Math.sin(desk.yaw)*.75,desk.z+Math.cos(desk.yaw)*.75,1.1,1.1)}
 else{
  const walls=[['far','left','right','near'],['left','far','right','near'],['right','left','far','near']][seq%3]
  desk=put('desk',D,.75,walls)||put('desk',[...DESK.console],.6,walls)
 }
 rec.deskItem=desk;if(desk)desk.desk=guest.desk
 // Things on the valuables' own desk keep to its left end; the boxes sit at -0.155 and +0.35 m.
 if(guest.side){const s=put('side',[.62,.42,.72],.45,mix(['far','left','right','near']));if(s)s.on=guest.side[0]}
 let n=0
 for(const key of guest.floor){
  if(!FLOOR[key])continue
  if(room.polygon.length&&DORM.test(room.id)&&n>1)break
  const small=FLOOR[key][0]*FLOOR[key][1]<.3
  if(put(key,FLOOR[key],small?.1:.3,mix(['far','left','right','near'])))n++
 }
 // Larger rooms (the 9 m ones to port) have space for a second set.
 if((x1-x0)*(z1-z0)>30&&!DORM.test(room.id))for(const key of cls===1?['club','palm','LUGGAGE_PILE']:cls===2?['chair','STEAMER_TRUNK']:['bench','LUGGAGE_PILE'])
  if(!guest.floor.includes(key))put(key,FLOOR[key],.3,mix(['far','left','right','near']))
 const wall=side=>rec.items2.filter(i=>i.wall===side)
 // Pictures: on stretches of wall with nothing tall in front.
 rec.pictures=[]
 if(cls<3){
  const tall=cols.filter(c=>(cls===1?/Armoire|wardrobe/i:/Armoire|wardrobe|Berth/i).test(c.id)).map(c=>[c.center[0]-c.size[0]/2,c.center[2]-c.size[2]/2,c.center[0]+c.size[0]/2,c.center[2]+c.size[2]/2]).concat(clear.slice(0,0))
  const want=cls===1?2:1
  for(const side of mix(['far','right','near','left'])){
   if(rec.pictures.length>=want)break
   const along=side==='left'||side==='right',mid=along?(z0+z1)/2:(x0+x1)/2
   const x=side==='left'?x0:side==='right'?x1:mid+(rnd()-.5)*.5,z=side==='far'?z0:side==='near'?z1:mid+(rnd()-.5)*.5
   const b=along?[x-.3,z-.55,x+.3,z+.55]:[x-.55,z-.3,x+.55,z+.3]
   if(hit(b,tall)||portals.some(p=>(p.a===room.id||p.b===room.id)&&Math.hypot(p.pos[0]-x,p.pos[2]-z)<1.4)||wall(side).some(i=>(i.h>1.2||i.key==='desk'&&(guest.desk==='vanity'||guest.desk==='console'))&&Math.abs(along?i.z-z:i.x-x)<1.1))continue
   rec.pictures.push({x,z,yaw:YAW[side],kind:(seq+rec.pictures.length+deckShift)%3})
  }
 }
 // The rug lies in the open middle, turned the way the room runs.
 rec.rugAt=cls===3&&seq%3!==1?null:{x:x1-x0>7?x0+(x1-x0)*.27:(x0+x1)/2-.1*Math.sign(x0+x1),z:(z0+z1)/2,w:cls===1?2.35:cls===2?1.9:1.5,d:cls===1?1.6:cls===2?1.25:.8,turn:(z1-z0>4.4&&seq%2===1)?Math.PI/2:0}
 const big=x1-x0>7
 rec.lampAt=[big?x0+(x1-x0)*.3:(x0+x1)/2,f+2.98,(z0+z1)/2]
 rec.lamps=[['cabin',[rec.lampAt[0],f+2.2,rec.lampAt[2]],cls===3?[1,.9,.76]:[1,.88,.72],cls===3?2.6:3.6,8.5]]
 if(big)rec.lamps.push(['cabin',[x1-1.7,f+2.2,(z0+z1)/2],[1,.88,.72],3,8])
 return desk
}

// ---- Materials ---------------------------------------------------------------------------------------------
const mats=new Map()
const cached=(k,make)=>{if(!mats.has(k))mats.set(k,make());return mats.get(k)}
// A library texture redrawn in other colours. paint(r,g,b 0-1) -> [r,g,b 0-1].
function redraw(file,paint,flipY=true){
 const c=document.createElement('canvas');c.width=c.height=4
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.flipY=flipY
 const im=new Image();im.onload=async()=>{
  const n=Math.min(1024,im.width),big=document.createElement('canvas');big.width=n;big.height=Math.round(n*im.height/im.width)
  const x=big.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,big.width,big.height)
  const d=x.getImageData(0,0,big.width,big.height),a=d.data
  // A few milliseconds at a time: a whole wallpaper in one go stopped the game for most of a second.
  let from=performance.now();for(let i=0;i<a.length;i+=4){const o=paint(a[i]/255,a[i+1]/255,a[i+2]/255);a[i]=o[0]*255;a[i+1]=o[1]*255;a[i+2]=o[2]*255
   if(!(i&16383)&&performance.now()-from>4){await new Promise(r=>setTimeout(r,8));from=performance.now()}}
  x.putImageData(d,0,0);t.dispose();t.image=big;t.needsUpdate=true
 };im.src=AAA+file+'_albedo.jpg'
 return t
}
const rgb=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255]
// Damask: the red ground and the gold figure are recoloured separately, keeping the weave's light and dark.
const PAPERS=[null,[0x2a6148,0xc8a860],[0x2c4a80,0xc8b070],[0x5c4058,0xc8a880],[0x8a733a,0xe6d29a]]
const PALE=[[0xb9b08f,0x8d7a4c],[0x9fb0a0,0x5f7a68],[0xa3adb8,0x64758a],[0xc0a79a,0x8e6a5c],[0xc4b88f,0x7d8a5e]]
export function paperMaterial(base,cls,i){
 return cached('paper'+cls+i,()=>{
  const p=cls===1?PAPERS[i]:PALE[i],m=base.clone();m.name='CabinPaper'+cls+i
  // The panel is stretched to fit each wall; the paper on it is not, so the pattern keeps its shape.
  m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
#ifdef USE_INSTANCING
 float btWide=length(instanceMatrix[0].xyz)/length(instanceMatrix[1].xyz);
 #ifdef USE_MAP
 vMapUv.x*=btWide;
 #endif
 #ifdef USE_NORMALMAP
 vNormalMapUv.x*=btWide;
 #endif
 #ifdef USE_ROUGHNESSMAP
 vRoughnessMapUv.x*=btWide;
 #endif
#endif`)};m.customProgramCacheKey=()=>'bt-cabin-paper'
  if(!p)return m
  const [ground,figure]=p.map(rgb)
  m.map=redraw('damask_crimson',(r,g,b)=>{
   const k=Math.min(1,Math.max(0,(g/Math.max(r,.02)-.22)/.38)),v=k>.5?.55+r*.6:.62+r*1.1
   return ground.map((c,j)=>Math.min(1,(c*(1-k)+figure[j]*k)*v))
  },base.map?.flipY??false)
  if(base.map){m.map.repeat.copy(base.map.repeat);m.map.offset.copy(base.map.offset)}
  return m})
}
const COVER=[null,0x2e5a49,0x2c456e,0x8a6a35,0x5b3a5e],WOOL=[null,0x6b3a33,0x3f5a4a,0x46536e,0x77694c]
export function coverMaterial(base,fine,i){
 const c=(fine?COVER:WOOL)[i];if(c==null)return base
 return cached('cover'+fine+i,()=>{const m=base.clone();m.name='CabinCover'+i
  const t=rgb(c);if(base.map)m.map=redraw('velvet_crimson',(r,g,b)=>{const v=.55+(r*.6+g*.3+b*.1)*1.3;return t.map(q=>Math.min(1,q*v))},base.map.flipY),m.color.setHex(0xffffff)
  else m.color.setHex(c)
  return m})
}
function lib(name,set,{color=0xffffff,rough=1,metal=0,nrm=.22,gain}={}){
 return cached(name,()=>{const s=aaaSet(set,{normal:nrm>0});const m=new T.MeshStandardMaterial({name,map:s.map,roughnessMap:s.rough,roughness:rough,metalness:metal,color,envMapIntensity:.75})
  if(gain)m.color.setRGB(...gain)
 if(s.nrm){m.normalMap=s.nrm;m.normalScale.set(nrm,nrm)}return m})
}
const wood=i=>[()=>lib('CabinMahogany','mahogany_wood',{rough:.8,gain:[2.1,1.75,1.5]}),()=>lib('CabinWalnut','walnut_wood',{rough:.8,gain:[2.3,2,1.7]}),()=>lib('CabinTeak','mahogany_wood',{rough:.85,gain:[2.6,2.5,1.7]})][i]()
const paint=i=>cached('paint'+i,()=>new T.MeshStandardMaterial({name:'CabinPaint'+i,color:[0xcfc6ad,0x8fa08c,0x9aa5ad][i],roughness:.62,envMapIntensity:.6}))
const brass=()=>lib('CabinBrass','antique_brass',{metal:.92,nrm:0})
const china=()=>cached('china',()=>new T.MeshStandardMaterial({name:'CabinChina',color:0xe9e6dc,roughness:.16,envMapIntensity:.9,side:T.DoubleSide}))
const canvas=()=>cached('canvas',()=>new T.MeshStandardMaterial({name:'CabinCanvas',color:0x85795a,roughness:.95}))
const mirror=()=>cached('mirror',()=>new T.MeshStandardMaterial({name:'CabinMirror',color:0xc9d0d2,roughness:.07,metalness:.95,envMapIntensity:1.6}))
const shade=()=>cached('shade',()=>new T.MeshStandardMaterial({name:'CabinShade',color:0x3a3026,emissive:0xffcf94,emissiveIntensity:2.1,roughness:.35}))
const picture=i=>cached('pic'+i,()=>{const t=new T.TextureLoader().load(AAA+(i?'painting_gilded_portrait.jpg':'painting_ocean_liner.jpg'));t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return new T.MeshStandardMaterial({name:'CabinPicture'+i,map:t,roughness:.6})})
const RUGS=[null,[.35,.55,1],[.5,.72,.55],[1.05,.82,.45]]
const rugMaterial=i=>cached('rug'+i,()=>{const s=aaaSet('persian_rug',{normal:true}),m=new T.MeshStandardMaterial({name:'CabinRug'+i,map:s.map,normalMap:s.nrm,roughness:1})
 const k=RUGS[i];if(k)m.map=redraw('persian_rug',(r,g,b)=>{const v=r*.45+g*.4+b*.15,s2=r-g;return s2>.12?[v*k[0]*1.35,v*k[1]*1.35,v*k[2]*1.35].map(q=>Math.min(1,q)):[r,g,b]});return m})

// ---- Joinery -----------------------------------------------------------------------------------------------
class Joiner{
 constructor(){this.parts=new Map()}
 add(mat,g,x=0,y=0,z=0,ry=0){
  if(ry)g.rotateY(ry);g.translate(x,y,z);const q=g.index?g.toNonIndexed():g
  if(!this.parts.has(mat))this.parts.set(mat,[]);this.parts.get(mat).push(q);return this}
 // A board with its edges eased, so they catch the light.
 board(mat,w,h,d,x,y,z,b=.006){
  b=Math.min(b,w/3,h/3,d/3);const s=new T.Shape(),X=w/2-b,Y=h/2-b
  s.moveTo(-X,-Y);s.lineTo(X,-Y);s.lineTo(X,Y);s.lineTo(-X,Y);s.closePath()
  const g=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:1,steps:1});g.translate(0,0,-d/2+b)
  return this.add(mat,g,x,y,z)}
 turn(mat,pts,x,y,z,n=20){return this.add(mat,new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n),x,y,z)}
 knob(x,y,z,r=.016){const g=new T.SphereGeometry(r,10,8);return this.add(brass(),g,x,y,z)}
 build(name){
  const root=new T.Group();root.name=name
  for(const [mat,gs] of this.parts){
   const n=gs.reduce((a,g)=>a+g.attributes.position.count,0),P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let o=0
   for(const g of gs){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count;g.dispose()}
   // grain runs up the piece; mapped in metres so every board has the same scale
   for(let i=0;i<n;i++){const ax=Math.abs(N[i*3]),ay=Math.abs(N[i*3+1]),az=Math.abs(N[i*3+2]),x=P[i*3],y=P[i*3+1],z=P[i*3+2]
    const [u,v]=ay>ax&&ay>az?[z,x]:ax>az?[z,y]:[x,y];U[i*2]=u*1.1;U[i*2+1]=v*1.1}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2))
   const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;root.add(m)
  }
  return root}
}
function legs(j,mat,w,d,h,t=.045){for(const x of [-1,1])for(const z of [-1,1])j.board(mat,t,h,t,x*(w/2-t/2-.015),h/2,z*(d/2-t/2-.015))}
const BASIN=[[0,.012],[.07,.012],[.13,.045],[.165,.1],[.18,.105],[.165,.112],[.125,.058],[.06,.026],[0,.024]]
const JUG=[[0,0],[.05,0],[.075,.04],[.082,.09],[.066,.15],[.044,.19],[.05,.225],[.058,.235],[.048,.228],[.038,.19]]
const made=new Map()
function piece(kind,v){
 const k=kind+v;if(made.has(k))return made.get(k).clone()
 const j=new Joiner()
 if(kind==='dresser'){const m=wood(v),[w,d,h]=DESK.dresser;j.board(m,w-.06,h-.12,d-.04,0,.08+(h-.12)/2,-.01);j.board(m,w,.035,d,0,h-.0175,0,.01);j.board(m,w-.02,.08,d-.02,0,.04,0)
  for(let r=0;r<3;r++)for(const s of r?[0]:[-1,1]){const W=r?w-.13:(w-.16)/2;j.board(m,W,.2,.03,s*(W/2+.015),h-.155-r*.23,d/2-.025,.009);for(const q of r?[-.3,.3]:[0])j.knob(s*(W/2+.015)+q,h-.155-r*.23,d/2+.004)}}
 if(kind==='washstand'){const m=paint(v),[w,d,h]=DESK.washstand;legs(j,m,w,d,h-.03);j.board(m,w,.03,d,0,h-.015,0,.008);j.board(m,w-.08,.14,.025,0,h-.11,d/2-.04);j.board(m,w-.08,.022,d-.08,0,.2,0);j.board(m,w,.16,.02,0,h+.07,-d/2+.012)
  for(const s of [-1,1]){j.board(m,.022,.14,d-.1,s*(w/2-.05),h-.11,0)}j.knob(0,h-.11,d/2-.012)
  j.turn(china(),JUG,.1,.211,0);j.turn(china(),BASIN,-.24,.211,0,28)}
 if(kind==='chest'){const m=paint(v),[w,d,h]=DESK.chest;j.board(m,w-.03,h-.1,d-.03,0,.05+(h-.1)/2,0);j.board(m,w,.035,d,0,h-.0175,0,.01);for(let r=0;r<2;r++){j.board(m,w-.1,.25,.024,0,.2+r*.28,d/2-.018,.008);for(const q of [-.28,.28])j.knob(q,.2+r*.28,d/2+.006)}for(const x of [-1,1])for(const z of [-1,1])j.board(m,.06,.06,.06,x*(w/2-.05),.03,z*(d/2-.05))}
 if(kind==='sidetable'){const m=wood(v),w=.62,d=.42,h=.72;legs(j,m,w,d,h-.03,.036);j.board(m,w,.028,d,0,h-.014,0,.009);j.board(m,w-.07,.1,.02,0,h-.085,d/2-.032);for(const s of [-1,1])j.board(m,.02,.1,d-.08,s*(w/2-.034),h-.085,0);j.board(m,w-.07,.1,.02,0,h-.085,-d/2+.03);j.board(m,w-.08,.018,d-.08,0,.19,0);j.knob(0,h-.085,d/2-.014,.013)}
 if(kind==='night'){const m=wood(v),w=.7,d=.5,h=.66;j.board(m,w-.04,h-.09,d-.03,0,.055+(h-.09)/2,0);j.board(m,w,.032,d,0,h-.016,0,.01);j.board(m,w-.02,.06,d-.015,0,.03,0);j.board(m,w-.11,.15,.025,0,h-.135,d/2-.022,.008);j.board(m,w-.11,.32,.025,0,.23,d/2-.022,.008);j.knob(0,h-.135,d/2);j.knob(w/2-.11,.27,d/2)}
 if(kind==='stool'){const m=paint(v);j.board(m,.38,.03,.3,0,.445,0,.009);legs(j,m,.36,.28,.43,.034);j.board(m,.28,.03,.02,0,.16,0)}
 if(kind==='bench'){const m=paint(v);j.board(m,1.1,.035,.3,0,.443,0,.01);for(const s of [-1,1])j.board(m,.03,.425,.26,s*.45,.2125,0,.008);j.board(m,.88,.08,.022,0,.33,0)}
 if(kind==='lamp'){j.turn(brass(),[[0,.03],[.13,.03],[.15,.015],[.14,-.01],[.115,-.02],[.0,-.02]],0,0,0,28);j.turn(shade(),[[.112,-.018],[.12,-.05],[.105,-.095],[.065,-.13],[0,-.145]],0,0,0,28)}
 const g=j.build('Cabin '+kind);made.set(k,g);return g.clone()
}
function framed(kind){
 const j=new Joiner(),[w,h]=kind===1?[.5,.66]:kind===2?[.52,.78]:[.82,.56],gold=kind===2?wood(0):brass()
 for(const s of [-1,1]){j.board(gold,.05,h+.1,.035,s*(w/2+.025),0,.02,.012);j.board(gold,w,.05,.035,0,s*(h/2+.025),.02,.012)}
 const g=j.build('Cabin picture'),p=new T.Mesh(new T.PlaneGeometry(w,h),kind===2?mirror():picture(kind));p.position.z=.014;g.add(p);return g
}

// ---- Wardrobe ----------------------------------------------------------------------------------------------
// Same joinery shut and open, so nothing changes shape when somebody pulls a door.
export function wardrobe(t,cls,v){
 const w=2*Math.max(t.w,t.d),d=2*Math.min(t.w,t.d),h=t.height,m=cls===3?paint(v):wood(v)
 const glass=cls===1&&v!==1,j=new Joiner()
 j.board(m,w-.05,h-.06,.022,0,h/2,-d/2+.02);for(const s of [-1,1])j.board(m,.03,h-.05,d-.05,s*(w/2-.035),h/2,-.01)
 j.board(m,w-.02,.11,d-.02,0,.055,0,.012);j.board(m,w-.05,.03,d-.06,0,h-.085,-.01)
 j.board(m,w-.01,.05,d-.01,0,h-.055,0,.014);j.board(m,w,.03,d,0,h-.015,0,.012)
 const rail=new T.CylinderGeometry(.012,.012,w-.1,10);rail.rotateZ(Math.PI/2);j.add(brass(),rail,0,h-.24,0)
 const root=j.build('Wardrobe'),doors=[],W=w/2-.05,H=h-.21
 for(const s of [-1,1]){
  const k=new Joiner(),x=-s*W/2,y=.115+H/2
  for(const e of [-1,1]){k.board(m,.075,H,.03,x+e*(W/2-.04),y,0,.007);k.board(m,W-.15,.085,.03,x,y+e*(H/2-.0425),0,.007)}
  if(glass){k.board(m,W-.14,H-.15,.012,x,y,-.007);k.add(mirror(),new T.PlaneGeometry(W-.155,H-.175),x,y,.0005)}
  else{const lo=H*.36;k.board(m,W-.15,.075,.03,x,.115+lo,0,.007);k.board(m,W-.14,H-.15,.012,x,y,-.007);k.board(m,W-.21,lo-.19,.012,x,.115+lo/2+.02,.003,.006);k.board(m,W-.21,H-lo-.19,.012,x,.115+lo+(H-lo)/2-.02,.003,.006)}
  k.knob(-s*(W-.04),1.02,.028,.018)
  const hinge=k.build('Wardrobe door');hinge.position.set(s*(w/2-.05),0,d/2-.035);root.add(hinge);doors.push(hinge)
 }
 root.traverse(o=>{if(o.isMesh)o.castShadow=true})
 return {root,doors}
}

// ---- Prop-pack models ----------------------------------------------------------------------------------------
const cut=new Map()
// The parts of a model, optionally without whatever stands above its top (the desk's own typewriter and lamp).
function modelParts(ps,key,maxY){
 const k=key+(maxY??'');if(cut.has(k))return cut.get(k)
 let parts=ps.models.has(key)?ps._parts(key):[]
 if(maxY!==undefined)parts=parts.map(p=>{
  const g=p.geometry.index?p.geometry.toNonIndexed():p.geometry,a=g.attributes.position,keep=[],v=new T.Vector3()
  for(let i=0;i<a.count;i+=3){let lo=9;for(let q=0;q<3;q++)lo=Math.min(lo,v.fromBufferAttribute(a,i+q).applyMatrix4(p.matrix).y);if(lo<maxY)keep.push(i,i+1,i+2)}
  if(!keep.length)return null
  const o=new T.BufferGeometry();for(const [n,at] of Object.entries(g.attributes)){const arr=new Float32Array(keep.length*at.itemSize);keep.forEach((q,i)=>{for(let c=0;c<at.itemSize;c++)arr[i*at.itemSize+c]=at.getComponent(q,c)});o.setAttribute(n,new T.BufferAttribute(arr,at.itemSize))}
  return {...p,geometry:o}}).filter(Boolean)
 cut.set(k,parts);return parts
}
const HIDE=[0x88394a,0x3c6b52,0x3a5688,0x96703c]
function model(ps,key,{maxY,scale=1,tint,mirrors,drop}={}){
 const g=new T.Group();g.name='Cabin '+key
 for(const p of modelParts(ps,key,maxY)){
  let m=p.material;if(drop?.test(m.name))continue
  if(tint!=null&&/burgundy|crimson/i.test(m.name)&&!/label|wax/.test(m.name))m=cached('tint'+m.uuid+tint,()=>{const c=p.material.clone();c.name=p.material.name+' tint'+tint;c.color.setHex(HIDE[tint]);return c})
  if(mirrors&&/cream/i.test(m.name))m=mirror()
  const o=new T.Mesh(p.geometry,m);o.matrix.copy(p.matrix);o.matrix.decompose(o.position,o.quaternion,o.scale);o.castShadow=p.castShadow;o.receiveShadow=true;g.add(o)
 }
 g.scale.setScalar(scale);return g
}

// ---- Furnish -----------------------------------------------------------------------------------------------
export function furnish(rec,ps){
 const {room,group,guest,cls,seq,wood:wd}=rec,f=room.floor
 // The rebuilt cabins on C and D deck bring their own walls, bed, wardrobe and lamps, and furniture to match.
 const nu=buildCabin(ps.s,rec),lift=nu?.012:0,own=n=>cabinPiece(ps.s,n,rec)
 const place=(o,x,y,z,yaw=0)=>{o.position.set(x,y,z);o.rotation.y=yaw;group.add(o);return o}
 const local=(it,lx,ly,lz,o,yaw=0)=>{const c=Math.cos(it.yaw),s=Math.sin(it.yaw);return place(o,it.x+lx*c+lz*s,f+ly+lift,it.z-lx*s+lz*c,it.yaw+yaw)}
 for(const it of rec.items2){
  if(it.key==='desk'){
   const k=guest.desk,top=it.h
   if(nu){
    local(it,0,0,0,own({writing:'desk',vanity:'vanity',console:'console'}[k]||'dresser'))
    const o=own('lamp');o.scale.setScalar(k==='vanity'?.62:.84);local(it,k==='writing'?-.51:-.49,top,k==='vanity'?.04:-.08,o)
    continue}
   if(k==='writing')local(it,0,0,0,model(ps,'WRITING_DESK',{maxY:.772}))
   else if(k==='vanity')local(it,0,0,.15,model(ps,'VANITY_DRESSER',{mirrors:true}))
   else if(k==='console')local(it,0,0,0,model(ps,'HALLWAY_CONSOLE',seq%2?{maxY:.822}:{drop:/teal|green/i}))
   else local(it,0,0,0,piece(k,cls===3?seq%3:wd))
   if(cls<3)local(it,-.5,top,k==='vanity'?.02:-.06,model(ps,'TABLE_LAMP',{scale:k==='vanity'?.6:.78}))
   continue
  }
  if(it.key==='side'){
   local(it,0,0,0,nu?own('side'):piece('sidetable',wd));const t=.72
   if(it.on==='books'||it.on==='clock')local(it,0,t,0,model(ps,V2('tabletop_clutter_library'),{scale:.84}))
   else local(it,0,t,0,model(ps,it.on,{scale:it.on==='CHAMPAGNE'?.95:.86}),it.on==='CHAMPAGNE'?.3:0)
   continue
  }
  if(it.key==='night'){local(it,0,0,0,nu?own('night'):piece('night',wd));local(it,0,.66,0,model(ps,it.on,{scale:.8}));continue}
  const tint=(seq+(guest.trunk??0))%4,bag=nu&&{STEAMER_TRUNK:['trunk',1],LUGGAGE_PILE:['pile',1],DIPLOMAT_BRIEFCASE:['valise',.74],suitcase:['valise',.74],club:['club',1],chaise:['chaise',1]}[it.key]
  if(bag){const o=own(bag[0]);o.scale.setScalar(bag[1]);local(it,0,0,0,o,(seq%5-2)*.03);continue}
  if(it.key==='palm')local(it,0,0,0,model(ps,V2('potted_kentia_palm'),{scale:.62}))
  else if(it.key==='chair')local(it,0,0,0,nu?own('chair'):model(ps,V2('dining_chair_velvet')),(seq%3-1)*.25)
  else if(it.key==='club')local(it,0,0,0,model(ps,'CLUB_CHAIR',{tint}),(seq%3-1)*.12)
  else if(it.key==='chaise')local(it,0,0,0,model(ps,V2('velvet_chaise_lounge')))
  else if(it.key==='suitcase')local(it,0,0,0,model(ps,'DIPLOMAT_BRIEFCASE',{scale:1.1}),(seq%5-2)*.09)
  else if(it.key==='stool'||it.key==='bench')local(it,0,0,0,piece(it.key,seq%3))
  else local(it,0,0,0,model(ps,it.key,{tint,scale:it.scale}))
 }
 if(!nu)for(const p of rec.pictures||[])place(framed(p.kind),p.x+Math.sin(p.yaw)*.012,f+1.72,p.z+Math.cos(p.yaw)*.012,p.yaw)
 if(rec.rugAt&&!nu){const r=rec.rugAt,m=cls===3?cached('rag',()=>{const s=aaaSet('awning_stripe');return new T.MeshStandardMaterial({name:'CabinRagRug',map:s.map,color:0x9a8f7a,roughness:1})}):rugMaterial(rec.rug)
  const o=new T.Mesh(cached('rugbox',()=>new T.BoxGeometry(1,1,1)),m);o.scale.set(r.w,.014,r.d);o.receiveShadow=true;place(o,r.x,f+.008,r.z,r.turn)}
 if(rec.lampAt&&!nu){const dome=()=>{const o=piece('lamp',0);o.traverse(q=>{q.castShadow=false});return o};place(dome(),...rec.lampAt);if(rec.lamps[1])place(dome(),rec.lamps[1][1][0],rec.lampAt[1],rec.lamps[1][1][2])}
 group.traverse(o=>{if(o!==group){o.updateMatrix();o.matrixAutoUpdate=false}})
}

// ---- Brass on the doors, and the signs over the cabin passages ------------------------------------------------
function plateSheet(s){
 if(s.plateSheet)return s.plateSheet
 const list=s.data.rooms.filter(r=>r.cabinNo),c=document.createElement('canvas');c.width=1024;c.height=1024
 const x=c.getContext('2d'),at=new Map();x.fillStyle='#b98d45';x.fillRect(0,0,1024,1024);x.textAlign='center';x.textBaseline='middle'
 list.forEach((r,i)=>{const X=(i%8)*128,Y=(i>>3)*64;const g=x.createLinearGradient(0,Y,0,Y+64);g.addColorStop(0,'#d9b26a');g.addColorStop(.5,'#b98d45');g.addColorStop(1,'#8f6a30');x.fillStyle=g;x.fillRect(X,Y,128,64)
  x.strokeStyle='#4a3314';x.lineWidth=2;x.strokeRect(X+7,Y+7,114,50);x.fillStyle='#24170a';x.font='600 38px Georgia,serif';x.fillText(r.cabinNo,X+64,Y+34);at.set(r.id,[X/1024,1-(Y+64)/1024,128/1024,64/1024])})
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return s.plateSheet={at,mat:new T.MeshStandardMaterial({name:'CabinPlates',map:t,roughness:.42,metalness:.45,envMapIntensity:.9})}
}
// In the rebuilt passages the number goes on the board over the door, twice the size.
export function doorPlates(s,group,rooms){
 const sheet=plateSheet(s),P=[],N=[],U=[]
 for(const id of new Set(rooms)){
  const room=s.roomsById.get(id),uv=sheet.at.get(id);if(!uv)continue
  const p=s.data.portals.find(q=>q.leaf&&(q.a===id||q.b===id));if(!p)continue
  const cx=room.polygon.reduce((a,q)=>a+q[0],0)/room.polygon.length,cz=room.polygon.reduce((a,q)=>a+q[1],0)/room.polygon.length
  const alongX=p.dx===1,out=alongX?-Math.sign(cz-p.pos[2]):-Math.sign(cx-p.pos[0]),to=alongX?Math.sign(cx-p.pos[0]):Math.sign(cz-p.pos[2])
  const over=alongX?false:inPassage(p.deck,p.pos[0]+out*.3,p.pos[2])
  const g=new T.BoxGeometry(over?.27:.17,over?.135:.085,.012).toNonIndexed(),a=g.attributes
  for(let i=0;i<a.uv.count;i++){const front=a.normal.getZ(i)>.5;a.uv.setXY(i,uv[0]+uv[2]*(front?a.uv.getX(i):.03),uv[1]+uv[3]*(front?a.uv.getY(i):.5))}
  g.rotateY(Math.atan2(alongX?0:out,alongX?out:0))
  const off=p.width/2+.17
  if(over)g.translate(p.pos[0]+out*.139,p.pos[1]+2.525,p.pos[2])
  else g.translate(p.pos[0]+(alongX?to*off:out*.068),p.pos[1]+1.58,p.pos[2]+(alongX?out*.068:to*off))
  P.push(...a.position.array);N.push(...a.normal.array);U.push(...a.uv.array)
 }
 if(!P.length)return
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2))
 const m=new T.Mesh(g,sheet.mat);m.name='Cabin door plates';group.add(m)
}
// Gold lettering for the plaque over each cabin passage: which cabins are down there.
export function passageSign(s,deck,aft){
 const nos=s.data.rooms.filter(r=>r.deck===deck&&r.cabinNo&&r.id.startsWith(deck+(aft?'.aft':'.fore'))).map(r=>+r.cabinNo.slice(1))
 const text=nos.length?`CABINS  ${deck}${Math.min(...nos)} – ${deck}${Math.max(...nos)}`:'PASSAGE'
 const c=document.createElement('canvas');c.width=1024;c.height=128;const x=c.getContext('2d');x.clearRect(0,0,1024,128)
 x.font='600 74px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#ffe0a0';x.fillText(text,512,68)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 const m=new T.Mesh(new T.PlaneGeometry(1,.125),new T.MeshStandardMaterial({name:'PassageSign',map:t,transparent:true,alphaTest:.3,metalness:.35,roughness:.4,emissive:0xffd890,emissiveMap:t,emissiveIntensity:.45}))
 m.name='Passage sign '+text;return m
}
