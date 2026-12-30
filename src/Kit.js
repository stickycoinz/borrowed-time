import {getShipTextures} from './ShipTextures.js?v=20261223-wheel1'
import {cabinetPart,bindParts} from './Inspection.js?v=20261223-wheel1'
import {THREE as T} from './three.js?v=20261223-wheel1'
import {doorPlates,passageSign} from './CabinKit.js?v=20261223-wheel1'
import {installClub} from './Club.js?v=20261223-wheel1'
import {installSpecie} from './Specie.js?v=20261223-wheel1'
import {reshape} from './ShapeFix.js?v=20261223-wheel1'
import {loadSaloon,installSaloon,installLanding,installLift,landingDoor,passageLeaf,cabinLeaf,installPassages,saloonSkips,hallSigns} from './Saloon.js?v=20261223-wheel1'
import {deckSkips,deckMaterial,installBoatDeck} from './BoatDeck.js?v=20261223-wheel1'
const frame=()=>new Promise(resolve=>document.hidden?setTimeout(resolve):requestAnimationFrame(resolve))   // a tab behind another still puts the ship together
/** While nobody is walking about, the ship goes together as fast as the computer can manage. */
export const rush={on:false}
const TWINS=new WeakMap()
/** One material on single things and on rows of things is set up again each time the two take turns. The rows get a twin that is the same material in every other way. */
function twins(g){g.traverse(o=>{const m=o.material;if(!o.isMesh||!m||Array.isArray(m)||m.transparent&&m.side===T.DoubleSide)return;const k=(o.isInstancedMesh?'i':'')+(o.instanceColor?'c':'')+(o.receiveShadow?'':'n');if(!k||Object.hasOwn(m,'twinOf'))return
 let set=TWINS.get(m);if(!set)TWINS.set(m,set={});o.material=set[k]??=Object.create(m,{id:{value:1e6+m.id*8+Object.keys(set).length},uuid:{value:T.MathUtils.generateUUID()},twinOf:{value:m}})})}
// Lamp globes: bright in the middle, dimmer at the rim like milk glass, and well above white so they bloom.
export function glow(mats){
 for(const m of mats){
 if(m.name==='lamp'){m.color.setHex(0x2a2118);m.emissive.setHex(0xffcf94);m.emissiveIntensity=4.2;m.roughness=.25
 m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance*=mix(.22,1.,pow(abs(dot(normalize(vNormal),normalize(vViewPosition))),1.5));')}
 m.customProgramCacheKey=()=>'bt-lamp'}
 if(m.name==='glass'){m.color.setHex(0x9fb2ba);m.emissive.setHex(0x27384a);m.emissiveIntensity=.2;m.roughness=.04;m.transparent=true;m.opacity=.38;m.depthWrite=false}
 }return mats}
// What casts a shadow: things that stand on the floor. Slabs, ceilings, beams and wall trim do not.
const bbox=new T.Box3()
function stands(geo,list,floor){
 for(const m of list){bbox.copy(geo.boundingBox).applyMatrix4(m);if(bbox.min.y-floor>1.3||bbox.max.y-floor>3.3||bbox.max.y-bbox.min.y<.18||bbox.max.x-bbox.min.x>7.5||bbox.max.z-bbox.min.z>7.5)return false
 // Wall slabs and doors: tall, wide and thin. Half the walls are too long to pass, so none may cast.
 const w=bbox.max.x-bbox.min.x,d=bbox.max.z-bbox.min.z;if(bbox.max.y-bbox.min.y>1.7&&Math.min(w,d)<.35&&Math.max(w,d)>.6)return false}
 return true}
// The storerooms were never given a lamp, and their ceilings stayed black: a small milk-glass dome in each, two in a long one.
function storeLamps(r){
 if(r.kind!=='stores'||r.id==='E.stores'||!r.polygon)return []
 if(r.lampsHere)return r.lampsHere
 const x=r.polygon.map(q=>q[0]),z=r.polygon.map(q=>q[1]),a=Math.min(...x),b=Math.max(...x),c=Math.min(...z),d=Math.max(...z),w=b-a,h=d-c,long=Math.max(w,h)>6.5
 return r.lampsHere=(long?[.27,.73]:[.5]).map(k=>['store',[w>=h?a+w*k:(a+b)/2,r.floor+2.42,w>=h?(c+d)/2:c+h*k],[1,.86,.66],long?1.9:1.7,7.5])}
function installStoreLamps(s,g,id){
 const at=[],chunk=s.chunksById.get(id);if(!chunk||!/\.(main|aft)$/.test(id))return
 const {center:[,,z],size:[,,d]}=chunk.bounds
 for(const r of s.data.rooms)if(r.deck===chunk.deck)for(const l of storeLamps(r))if(l[1][2]>=z-d/2&&l[1][2]<z+d/2)at.push([l[1][0],r.floor+3.07,l[1][2]])
 if(!at.length)return
 s.domes??=[[[0,.03],[.13,.03],[.15,.015],[.14,-.01],[.115,-.02],[0,-.02]],[[.112,-.018],[.12,-.05],[.105,-.095],[.065,-.13],[0,-.145]]].map(p=>new T.LatheGeometry(p.reverse().map(([x,y])=>new T.Vector2(x,y)),24))
 for(const [i,n] of ['gold','lamp'].entries()){const o=new T.InstancedMesh(s.domes[i],s.materials.find(m=>m.name===n),at.length);o.name='Store lamp '+n;at.forEach((p,k)=>o.setMatrixAt(k,new T.Matrix4().makeTranslation(...p)));o.computeBoundingSphere();g.add(o)}}
// A cabin's lamp counts only from inside it or past its open door, so it never shines through a wall.
function cabinLamps(s,pos,deck){
 const room=s.getRoomAt(deck,pos.x,pos.z),out=room?[...storeLamps(room)]:[];if(!s.cabins)return out
 for(const c of s.cabins.values()){
 if(!c.lamps||c.room.deck!==deck||(c.center.x-pos.x)**2+(c.center.z-pos.z)**2>64)continue
 const inside=room?.id===c.room.id
 if(inside||(s.cabinDoors?.get(c.room.id)||[]).some(p=>s.doorVisuals.get(p.id)?.angle>.02))out.push(...c.lamps)}
 return out}
export function lampPool(s,lampsOf){
 // Eight real lights shared by every lamp aboard. The count never changes, so shaders never rebuild; a slot
 // fades out, moves while it is dark, then fades in, so lamps do not pop as you walk.
 s.lampGain=.75
 s.pool=Array.from({length:8},()=>{let l=new T.PointLight(0xffffff,0,15,1.6);l.userData={lamp:null,want:null,full:0};s.scene.add(l);return l})
 const setLamp=(l,a)=>{const u=l.userData;u.lamp=a;if(!a){u.full=0;return}
 l.position.fromArray(a[1]);l.color.fromArray(a[2]);u.full=(a[3]>8?Math.min(3.2,Math.log10(a[3])*.72):a[3])*s.lampGain;l.distance=a[4]||15}
 s.tickLights=dt=>{for(const l of s.pool){const u=l.userData
 if(u.lamp!==u.want){l.intensity-=dt*3*Math.max(u.full,.5);if(l.intensity<=0){l.intensity=0;setLamp(l,u.want)}}
 else if(l.intensity<u.full)l.intensity=Math.min(u.full,l.intensity+dt*3*u.full)}}
 s.refreshLights=(pos,deck)=>{
 const lamps=lampsOf(pos,deck)
 const d=([,[x,y,z]])=>(x-pos.x)**2+(z-pos.z)**2+3*(y-pos.y)**2
 lamps.sort((a,b)=>d(a)-d(b))
 const jump=s.lightDeck!==deck;s.lightDeck=deck
 const near=lamps.slice(0,s.pool.length),free=[]
 for(const l of s.pool){const i=near.indexOf(l.userData.want);if(i>=0)near.splice(i,1);else free.push(l)}
 for(const l of free){l.userData.want=near.shift()||null;if(jump){setLamp(l,l.userData.want);l.intensity=l.userData.full}}}
}
export async function initKit(s){
 const [k,bin]=await Promise.all(['kit.json','kit.bin'].map(async n=>{const r=await fetch('./assets/ship13/'+n);if(!r.ok)throw Error(n);return n.endsWith('json')?r.json():r.arrayBuffer()}))
 s.kit=k;s.floors=new Map(k.floors.map(d=>[d.deck,k.floorTemplates[d.layout].map(suffix=>d.deck+suffix)]));s.origins=new Map(k.rooms.map(r=>[r.id,r.origin]))
 const btTex=getShipTextures();s.materials=glow(k.mats.map(({color,emissive,...m})=>btTex.upgradeMaterial(new T.MeshStandardMaterial({...m,color:new T.Color(...color),emissive:new T.Color(...emissive),envMapIntensity:.75}))))
 const shapes=new Map()
 s.shape=id=>{
 if(!shapes.has(id)){
 const {p,n,i,mat}=k.geo[id];let b=new T.BufferGeometry()
 b.setAttribute('position',new T.BufferAttribute(new Float32Array(bin,...p),3))
 b.setAttribute('normal',new T.BufferAttribute(new Float32Array(bin,...n),3))
 if(i)b.setIndex(new T.BufferAttribute(new Uint32Array(bin,...i),1))
 b.computeBoundingBox();const better=reshape(+id,b,k.mats[mat].name);if(better){b=better;b.computeBoundingBox()}
 b.computeBoundingSphere();shapes.set(id,b)}
 return shapes.get(id)}
 lampPool(s,(pos,deck)=>k.lights.filter(([id])=>s.chunksById.get(id).deck===deck).concat(s.practicals||[],cabinLamps(s,pos,deck)))
 const cols=new Map(s.data.colliders.map(c=>[c.id,c]))
 for(const p of s.data.portals){
 if(p.type==='doorway'){p.leaf='Infill '+p.id;p.default_state='closed'}
 if(!p.leaf)continue
 const alongX=Math.abs(Math.cos(p.facing))>.5
 p.dx=alongX?1:0;p.dz=1-p.dx
 const [x,y,z]=p.pos,w=p.width,h=p.height
 let c=cols.get('col.'+p.leaf)
 if(!c){c={id:'col.'+p.leaf,type:'dynamic',deck:p.deck,piece:p.piece,room:p.b};s.data.colliders.push(c)}
 c.center=[x,y+h/2,z];c.size=alongX?[w,h,.065]:[.065,h,w]
 if(p.leaf2){const other=cols.get('col.'+p.leaf2);if(other){other.center=c.center;other.size=c.size}}
 }
 s.queue=Promise.resolve()
 s.prepare=async decks=>{const ids=new Set(['lift.cab']);for(let d of decks){for(let id of s.floors.get(d)||[])ids.add(id);if(d==='Boat'||d==='A'){ids.add('ship.fore');ids.add('ship.aft')}}
 await Promise.all([...ids].map(id=>s.loadChunk(id)))}
 s.behind=async p=>{
 const decks=new Set([p.deck])
 for(const st of s.data.stairs)if([p.a,p.b].some(r=>r&&[st.bottom_landing,st.top_landing].some(l=>l?.startsWith(r+'.')))){decks.add(st.from_deck);decks.add(st.to_deck)}
 await s.prepare(decks);await frame()
 if(!s.doorVisuals.has(p.id))throw Error('Unbound '+p.id)
 }
}
// The lift's lattice gate. It folds up against its post instead of sliding out through the panelling.
// InteractionManager drives position.x from 0 (shut) to -1.17 (open), as it did the old sliding one.
function foldingGate(s,g,floor){
 const N=9,x0=-6.385,pitch=.1465,long=.60,rows=[.42,1.14,1.86],mat=s.materials.find(m=>m.name==='gold')
 const bars=new T.InstancedMesh(new T.BoxGeometry(.013,2.24,.016),mat,N+1),links=new T.InstancedMesh(new T.BoxGeometry(.015,long+.012,.004),mat,(N-2)*rows.length*2)
 const track=new T.Mesh(new T.BoxGeometry(1.2,.022,.05),mat);track.position.set(-5.8,floor+2.285,-3.15)
 bars.name=links.name=track.name='Lift gate';g.add(bars,links,track)
 // the front of the shaft between this gate and the next, seen only from inside the car
 const front=new T.Mesh(new T.PlaneGeometry(1.5,1.32),s.shaftMat??=new T.MeshStandardMaterial({name:'shaft front',color:0x4a3524,roughness:.85,emissive:0x140c07}));front.position.set(-5.8,floor+2.96,-3.115);front.name='Lift shaft front';g.add(front)
 const m=new T.Matrix4(),q=new T.Quaternion(),z=new T.Vector3(0,0,1),one=new T.Vector3(1,1,1),v=new T.Vector3()
 let x=1
 const pose=to=>{
 if(to===x)return;x=to
 const f=1-.88*Math.min(1,-x/1.17),step=pitch*f,h=step*2,a=Math.asin(Math.min(1,h/long))
 for(let i=0;i<N;i++)bars.setMatrixAt(i,m.makeTranslation(x0+i*step,floor+1.14,-3.15))
 bars.setMatrixAt(N,m.makeScale(1.5,.12,3.4).setPosition(x0+(N-1)*step,floor+1.10,-3.15)) // the handle
 let k=0
 for(let i=0;i<N-2;i++)for(const y of rows)for(const d of [-1,1])links.setMatrixAt(k++,m.compose(v.set(x0+(i+1)*step,floor+y,-3.15+d*.011),q.setFromAxisAngle(z,d*a),one))
 bars.instanceMatrix.needsUpdate=links.instanceMatrix.needsUpdate=true}
 pose(0);bars.computeBoundingSphere();links.computeBoundingSphere()
 return{position:{get x(){return x},set x(to){pose(to)}}}}
const roomMid=r=>{const q=r?.polygon||r?.floor_polygon;if(!q)return r?.origin?[r.origin[0],r.origin[2]]:[0,0];const x=q.map(a=>a[0]),z=q.map(a=>a[1]);return[(Math.min(...x)+Math.max(...x))/2,(Math.min(...z)+Math.max(...z))/2]}
function bindDoor(s,g,p){
 const v={portal:p,leaves:[],angle:0,target:0}
 // Glazed pairs for passages and public rooms, panelled pairs for cabins: they swing into the room behind.
 const half=p.width/2,far=s.data.rooms.find(r=>r.id===p.b)
 const hang=passageLeaf(s,p,half)?passageLeaf:cabinLeaf(s,p,half)?cabinLeaf:null
 if(hang){
 const [x,y,z]=p.pos,c=roomMid(far),side=Math.sign((c[0]-x)*p.dz+(c[1]-z)*p.dx)||1 // which way the room behind lies
 for(const sign of [1,-1]){
 const pivot=new T.Group(),face=new T.Group();pivot.position.set(x-sign*half*p.dx,y,z-sign*half*p.dz);pivot.rotation.y=Math.atan2(-p.dz*sign,p.dx*sign)
 pivot.add(face);g.add(pivot);face.add(hang(s,p,half))
 // the leaf's free end moves along local z; pick the turn that sends it to that side
 const zx=Math.sin(pivot.rotation.y),zz=Math.cos(pivot.rotation.y);v.leaves.push({face,sign,turn:-Math.sign(zx*p.dz+zz*p.dx)*side*1.52})}
 s.doorVisuals.set(p.id,v);return}
 for(const [i,name] of [p.leaf,p.leaf2].entries()){
 if(!name)continue
 const id=s.kit.doors[name]??s.kit.doors['Door D.aft1stbd.door'],b=s.shape(id)
 const w=p.width/(p.leaf2?2:1),[x,y,z]=p.pos,hinge=i?p.pivot2:p.pivot
 const sign=hinge?Math.sign((x-hinge[0])*p.dx+(z-hinge[2])*p.dz)||1:1
 const pivot=new T.Group(),face=new T.Group()
 pivot.position.set(x-sign*p.width*.5*p.dx,y,z-sign*p.width*.5*p.dz)
 pivot.rotation.y=Math.atan2(-p.dz*sign,p.dx*sign)
 pivot.add(face);g.add(pivot)
 const leaf=new T.Mesh(b,s.materials[s.kit.geo[id].mat])
 const size=b.boundingBox.getSize(new T.Vector3())
 leaf.scale.set((w-.014)/size.x,(p.height-.025)/size.y,1)
 leaf.position.set(w/2,.012-b.boundingBox.min.y*leaf.scale.y,0)
 const fine=landingDoor(s,p,w)
 face.add(fine||leaf)
 const brass=s.materials.find(m=>m.name==='gold')
 s.knob??=new T.SphereGeometry(.048,8,6)
 s.trim??=new T.BoxGeometry(1,1,1)
 for(const side of [-1,1]){
 const knob=new T.Mesh(s.knob,brass);knob.position.set(w-(fine?.062:.125),1.03,.065*side);face.add(knob)
 if(fine)continue // it has its own kickplate
 const rail=new T.Mesh(s.trim,brass);rail.scale.set(w-.13,.021,.012);rail.position.set(w/2,.22,side*.034);face.add(rail)
 }
 v.leaves.push({face,sign})
 }
 s.doorVisuals.set(p.id,v)
}

function alignWayfindingSigns(id, batch) {
 const textByChunk = { 'B.main': 345, 'C.main': 418, 'D.main': 498 }
 const textShape = textByChunk[id]
 if (!textShape) return
 const plaques = batch.get(128)
 if (!plaques || !plaques.length) return
 let texts = batch.get(textShape)
 if (!texts || !texts.length) return
 // 1. Realign any existing gold lettering vertically to its parent plaque
 for (const tm of texts) {
  const tx = tm.elements[12], tz = tm.elements[14]
  const match = plaques.find(pm => Math.abs(pm.elements[12] - tx) < 0.25 && Math.abs(pm.elements[14] - tz) < 0.25)
  if (match && Math.abs(match.elements[13] - tm.elements[13]) > 0.02) {
   tm.elements[13] = match.elements[13]
  }
 }
 // Over the cabin passages the plaque says which cabins are down there (it used to repeat the deck's own sign).
 for(let i=texts.length-1;i>=0;i--)if(Math.abs(texts[i].elements[12])<.1)texts.splice(i,1)
 // 2. Populate blank +Z plaques with properly oriented gold lettering facing into the hall (-Z)
 const sample = texts[0]
 if(!sample)return
 const rotY180 = new T.Matrix4().makeRotationY(Math.PI)
 for (const pm of plaques) {
  const px = pm.elements[12], py = pm.elements[13], pz = pm.elements[14]
  if(Math.abs(px)<.1)continue
  const hasText = texts.some(tm => Math.abs(tm.elements[12] - px) < 0.25 && Math.abs(tm.elements[14] - pz) < 0.25)
  if (hasText) continue
  const m = sample.clone()
  if (pz > 0) {
   // Rotate 180° around Y so lettering faces -Z into the hall and reads left-to-right
   m.elements[12] = m.elements[13] = m.elements[14] = 0
   m.premultiply(rotY180)
   m.elements[12] = px; m.elements[13] = py; m.elements[14] = pz - 0.07
  } else {
   m.elements[12] = px; m.elements[13] = py; m.elements[14] = pz + 0.07
  }
  texts.push(m)
 }
}
/**
 * Everything of one cloth that never moves becomes one mesh: a deck is drawn in a fifth of the calls, and nothing looks different.
 * bits: [{geo,list}], list holding each copy's matrix. A lone copy turned inside out by a mirror keeps its faces outward, as a Mesh of its own did.
 */
export function welded(bits){
 let nv=0,ni=0;for(const {geo,list} of bits){nv+=geo.attributes.position.count*list.length;ni+=(geo.index?geo.index.count:geo.attributes.position.count)*list.length}
 const out=new T.BufferGeometry(),names=Object.keys(bits[0].geo.attributes),A={},idx=nv>65535?new Uint32Array(ni):new Uint16Array(ni),v=new T.Vector3(),N=new T.Matrix3();let at=0,ii=0
 for(const n of names)A[n]=new Float32Array(nv*bits[0].geo.attributes[n].itemSize)
 for(const {geo,list} of bits)for(const m of list){
  const c=geo.attributes.position.count,flip=list.length===1&&m.determinant()<0;N.getNormalMatrix(m)
  for(const n of names){const a=geo.attributes[n],k=a.itemSize,o=A[n]
   for(let i=0;i<c;i++){
    if(n==='position'||n==='normal'||n==='tangent'){v.fromBufferAttribute(a,i);if(n==='position')v.applyMatrix4(m);else if(n==='normal')v.applyNormalMatrix(N);else v.transformDirection(m);const q=(at+i)*k;o[q]=v.x;o[q+1]=v.y;o[q+2]=v.z;if(k===4)o[q+3]=a.getW(i)}
    else for(let j=0;j<k;j++)o[(at+i)*k+j]=a.getComponent(i,j)
   }}
  const q=geo.index,cnt=q?q.count:c;for(let i=0;i<cnt;i+=3){const w=j=>at+(q?q.getX(i+j):i+j);idx[ii++]=w(0);idx[ii++]=w(flip?2:1);idx[ii++]=w(flip?1:2)}
  at+=c
 }
 for(const n of names)out.setAttribute(n,new T.BufferAttribute(A[n],bits[0].geo.attributes[n].itemSize))
 out.setIndex(new T.BufferAttribute(idx,1));out.computeBoundingBox();out.computeBoundingSphere();return out
}
/** Doors of one make are drawn together, seventy at a time; only one that is swinging is worked out again. */
const NONE=new T.Vector3(0,0,0)
function hangTogether(s,g){
 const kinds=new Map(),live=[],m=new T.Matrix4();g.updateMatrixWorld(true)
 for(const v of s.doorVisuals.values())for(const {face} of v.leaves){const pivot=face.parent;if(pivot?.parent!==g)continue
  const mine=[];face.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!Array.isArray(o.material))mine.push(o)})
  for(const o of mine){const local=new T.Matrix4();for(let q=o;q!==face;q=q.parent){q.updateMatrix();local.premultiply(q.matrix)}
   const key=o.geometry.uuid+o.material.uuid+o.castShadow+o.receiveShadow;if(!kinds.has(key))kinds.set(key,[]);kinds.get(key).push({o,face,pivot,local})}}
 // Some doors swing, the rest slide into the jamb and are gone (InteractionManager.tickDoors): turn, width and whether it shows all count.
 const pose=f=>f.visible?f.rotation.y+f.scale.x*10:-1
 const put=(e)=>{e.face.updateMatrix();m.multiplyMatrices(e.pivot.matrix,e.face.matrix).multiply(e.local);if(!e.face.visible)m.scale(NONE);e.im.setMatrixAt(e.i,m);e.im.instanceMatrix.needsUpdate=true;e.was=pose(e.face)}
 for(const list of kinds.values()){if(list.length<3)continue
  const {o}=list[0],im=new T.InstancedMesh(o.geometry,o.material,list.length);im.name='Doors · '+(o.name||o.material.name);im.castShadow=o.castShadow;im.receiveShadow=o.receiveShadow;im.matrixAutoUpdate=false
  list.forEach((e,i)=>{e.im=im;e.i=i;e.pivot.updateMatrix();put(e);e.o.removeFromParent();live.push(e)});im.computeBoundingSphere();im.boundingSphere.radius+=1.2;g.add(im)}
 g.userData.swing=()=>{for(const e of live)if(pose(e.face)!==e.was)put(e)}
}
/** Nobody works out where the thousands of things on a deck out of sight are. What it missed, it makes up when it is next seen. */
function rests(g){g.userData.deckPart=true;const place=g.updateMatrixWorld;let owed=false;g.updateMatrixWorld=function(force){if(!this.visible){owed||=!!force;return}const f=force||owed;owed=false;this.userData.swing?.();place.call(this,f)}}
const WELD=!new URLSearchParams(location.search).has('noweld')
export function requestChunk(s,id){
 if(s.loadedChunks.has(id))return Promise.resolve(s.loadedChunks.get(id))
 if(s.loadingPromises.has(id))return s.loadingPromises.get(id)
 const job=s.queue.then(async()=>{
 if(s.propSwapReady)await s.propSwapReady
 if(/^[CD]\.(main|aft)$/.test(id)||id==='lift.cab')await loadSaloon()
 const meta=s.chunksById.get(id),c=s.kit.chunks.find(c=>c.id===id),g=new T.Group()
 g.name=id;g.visible=false
 const batch=new Map()
 let start=performance.now()
 for(const [room,template] of c.instances){
 if(room==='Lower.aft2stbd'||room==='Lower.aft3stbd')continue
 const origin=s.origins.get(room)||[0,0,0]
 for(const [shape,...a] of s.kit.templates[template]){
 if(deckSkips(id,shape))continue
 for(let i=0;i<3;i++)a[12+i]+=origin[i]
 if(!batch.has(shape))batch.set(shape,[])
 const matrix=new T.Matrix4().fromArray(a)
 if((/^[CD]\.(main|aft)$/.test(id)||id==='lift.cab')&&saloonSkips(room,shape,matrix))continue
 // A mapped furniture box with a prop-pack model is drawn as that model instead (PropSwap.js).
 if(cabinetPart(s,room,shape,matrix))continue
 // (a wardrobe wired up as a hiding closet keeps its kit parts: Inspection.js animates them)
 if(!matrix.wardrobe&&s.propSwap?.ready&&s.propSwap.claim(g,room,shape,s.shape(shape),matrix))continue
 batch.get(shape).push(matrix)
 }
 if(performance.now()-start>(rush.on?30:2)){await frame();start=performance.now()}
 }
 alignWayfindingSigns(id,batch)
 const weld=new Map(),whole=WELD&&id!=='Boat.main'&&id!=='lift.cab'   // boats and the lift are taken apart in play
 for(const [shape,list] of batch){
 if(!list.length)continue
 const geo=s.shape(shape)
 const isSignText = (shape===345||shape===418||shape===498||id==='C.main'&&[393,394,395,396,430,353].includes(+shape))
 const mat = deckMaterial(s,id,shape) || (isSignText ? (s.signGoldMat ??= new T.MeshStandardMaterial({name:'signGold',color:0xffe082,emissive:0x6b470c,emissiveIntensity:0.55,metalness:0.72,roughness:0.24})) : shape==154 ? (s.leafMat ??= new T.MeshStandardMaterial({name:'palmLeaf',color:0x4d7a33,roughness:.55,side:T.DoubleSide})) : s.materials[s.kit.geo[shape].mat])
 const casts=!!meta.deck&&!id.includes('ceiling')&&stands(geo,list,s.getDeckFloor(meta.deck))
 if(whole&&!Array.isArray(mat)&&!Object.keys(geo.morphAttributes).length&&geo.attributes.position.count*list.length<=12000&&!list.some(m=>m.wardrobe)){
  const key=mat.uuid+casts+Object.entries(geo.attributes).map(([n,a])=>n+a.itemSize).sort();if(!weld.has(key))weld.set(key,{mat,casts,bits:[]});weld.get(key).bits.push({geo,list});continue}
 let mesh
 if(list.length===1){mesh=new T.Mesh(geo,mat);mesh.matrix.copy(list[0]);mesh.matrixAutoUpdate=false}
 else{mesh=new T.InstancedMesh(geo,mat,list.length);list.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere()}
 bindParts(mesh,list);mesh.receiveShadow=true;mesh.castShadow=casts;g.add(mesh)
 if(performance.now()-start>(rush.on?30:2)){await frame();start=performance.now()}
 }
 for(const {mat,casts,bits} of weld.values()){const mesh=new T.Mesh(welded(bits),mat);mesh.matrixAutoUpdate=false;mesh.receiveShadow=true;mesh.castShadow=casts;g.add(mesh);if(performance.now()-start>(rush.on?30:2)){await frame();start=performance.now()}}
 if(c.gates.length){
 s.liftGateMeshes.set(meta.deck,foldingGate(s,g,s.getDeckFloor(meta.deck)))
 }
 if(id==='lift.cab'){s.liftCabGroup=g;installLift(s,g)}
 if(['main','aft'].includes(meta.zone))for(const p of s.portalsByDeck.get(meta.deck)||[]){
 if(!p.specie&&p.leaf&&((p.piece==='aft'&&s.chunksById.has(p.deck+'.aft'))?'aft':'main')===meta.zone)bindDoor(s,g,p)
 }
 ;(meta.piece==='aft'?s.aftGroup:s.foreGroup).add(g)
 if(id==='A.aft')await installClub(s,g)
 if(id==='Lower.aft')await installSpecie(s,g)
 if(id==='D.main')installSaloon(s,g)
 if(id==='C.main')installLanding(s,g)
 installPassages(s,g,id);installBoatDeck(s,g,id);installStoreLamps(s,g,id)
 const boards=hallSigns(id)
 if(boards)for(const [x,y,z,aft] of boards){const m=passageSign(s,meta.deck,aft);m.scale.setScalar(1.62);m.position.set(x,y,z);m.rotation.y=aft?Math.PI:0;g.add(m)}
 else if(/^[BCD]\.main$/.test(id))for(const pm of batch.get(128)||[]){const e=pm.elements;if(Math.abs(e[12])>.1)continue
 const aft=e[14]>0,m=passageSign(s,meta.deck,aft);m.scale.setScalar(1.7);m.position.set(e[12],e[13],e[14]+(aft?-.064:.064));m.rotation.y=aft?Math.PI:0;g.add(m)}
 doorPlates(s,g,c.instances.map(i=>i[0]))
 s.propSwap?.mount(g,c.instances.map(i=>i[0]))
 if(WELD){hangTogether(s,g);twins(g)}
 g.updateMatrixWorld(true);g.traverse(o=>{if(o.isMesh)o.matrixAutoUpdate=false});rests(g);await s.warm?.(g);s.loadedChunks.set(id,g)
 if(performance.now()-start>(rush.on?30:2))await frame()
 return g
 }).finally(()=>s.loadingPromises.delete(id))
 s.loadingPromises.set(id,job);s.queue=job.catch(()=>{});return job
}