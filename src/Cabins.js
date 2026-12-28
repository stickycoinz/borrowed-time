import {treasure as pack,isTreasure,FINE,KEEPSAKE} from './Treasure.js?v=20261223-wheel1'
import {redLoot} from './RedRoom.js?v=20261223-wheel1'
import {closetShut} from './Inspection.js?v=20261223-wheel1'
import {furniture} from './Conceal.js?v=20261223-wheel1'
import {THREE as T,loadGLB} from './three.js?v=20261223-wheel1'
import {FILL,numberCabins,planCabin,furnish} from './CabinKit.js?v=20261223-wheel1'
import {noteCabin,lookIn} from './Saloon.js?v=20261223-wheel1'
import {createLootProp} from './UnderworldRooms.js?v=20261223-wheel1'
const vec=(...a)=>new T.Vector3(...a)
const gold=0xffc055,ivory=0xfff0cf
const gemColors=[0x27e0ad,0xe72957,0x408fff,0xc07aff]
const LOWER_LOOT_POOL=[
  {label:'Smuggler Cash Roll',value:380,style:'cash'},
  {label:'Sovereign Coin Pouch',value:440,style:'coins'},
  {label:'Jewelled Greek Vase',value:520,style:'chalice'},
  {label:'Smuggled Absinthe Case',value:460,style:'absinthe'},
  {label:'Private Lockbox',value:620,style:'lockbox'},
  {label:'Roll of Bearer Bonds',value:580,style:'bonds'},
  {label:'Crimson Signet Ring',value:490,style:'ring'},
  {label:'High-Roller Chip Tray',value:420,style:'chips'},
]
const cache=new Map()
function treasure(kind,style){
 if(isTreasure(style))return pack(style)
 if(style==='absinthe'){const g=redLoot(style);g.scale.multiplyScalar(.68);return g}
 if(style)return createLootProp(style)
 if(cache.has(kind))return cache.get(kind).clone()
 const root=new T.Group(),pieces=new Map()
 function piece(g,c,x,y,z,rx=0,ry=0,rz=0){
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
  if(!pieces.has(c))pieces.set(c,[])
  pieces.get(c).push(g.index?g.toNonIndexed():g)
 }
 function box(c,w,h,d,x,y,z,rx=0){piece(new T.BoxGeometry(w,h,d),c,x,y,z,rx)}
 function ring(c,r,t,x,y,z,rx=0){piece(new T.TorusGeometry(r,t,6,28),c,x,y,z,rx)}
 function bead(c,r,x,y,z){piece(new T.SphereGeometry(r,8,6),c,x,y,z)}
 const watch=kind===4
 box(0x411d23,.48,.065,.34,0,.035,0)
 box(gold,.477,.009,.342,0,.06,0)
 box(0x1b1224,.45,.016,.31,0,.07,0)
 box(0x411d23,.48,.34,.04,0,.224,-.21,-.31)
 box(gold,.455,.311,.011,0,.224,-.186,-.31)
 box(0x172033,.435,.293,.014,0,.224,-.177,-.31)
 if(watch){
  ring(gold,.104,.016,0,.098,.015,Math.PI/2)
  piece(new T.CylinderGeometry(.096,.096,.028,32),ivory,0,.099,.015)
  for(let i=0;i<12;i++)bead(0x573219,.007,.082*Math.cos(i*Math.PI/6),.115,.015+.082*Math.sin(i*Math.PI/6))
  box(0x1b1722,.009,.009,.073,0,.121,-.02);box(0x1b1722,.06,.01,.01,.028,.122,.015)
  for(let i=0;i<15;i++)ring(gold,.013,.004,.14*Math.sin(i*.2),.108-i*.001,-.11+i*.016,Math.PI/2)
  ring(gold,.042,.008,0,.16,-.15)
 }else{
  for(let i=0;i<=22;i++){
   const t=Math.PI*i/22,u=Math.sin(t)
   bead(i%3?ivory:gold,.016,.166*Math.cos(t),.336-.151*u,-.15+.055*u)
  }
  ring(gold,.068,.012,0,.17,-.088,-.27)
  const gem=new T.OctahedronGeometry(.068,1);gem.scale(.86,1.17,.66)
  piece(gem,gemColors[kind],0,.169,-.072,-.26)
  for(const sx of [-1,1]){
   ring(gold,.035,.008,.112*sx,.094,.047,Math.PI/2)
   bead(gemColors[kind],.025,.112*sx,.117,.047)
  }
 }
 const xyz=[],rgb=[],norm=[]
 for(const [color,gs] of pieces){
  const col=new T.Color(color)
  for(const g of gs){
   xyz.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array)
   for(let i=0;i<g.attributes.position.count;i++)rgb.push(col.r,col.g,col.b)
  }
 }
 const geo=new T.BufferGeometry()
 for(const [key,arr] of [['position',xyz],['normal',norm],['color',rgb]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,3))
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.26,metalness:.08})
 root.add(new T.Mesh(geo,mat))
 cache.set(kind,root);return root.clone()
}
export async function setupCabins(s){
 numberCabins(s.data)
 const records=s.cabins=new Map()
 for(const room of s.data.rooms.filter(r=>r.kind==='cabins')){
  const index=records.size,f=room.floor,cols=s.data.colliders.filter(c=>c.room===room.id)
  const bed=cols.find(c=>c.id.includes('Berth')),deskCol=cols.find(c=>c.id.includes('Desk'))
  const minX=Math.min(...room.polygon.map(p=>p[0])),maxX=Math.max(...room.polygon.map(p=>p[0]))
  const minZ=Math.min(...room.polygon.map(p=>p[1])),maxZ=Math.max(...room.polygon.map(p=>p[1]))
  noteCabin(room,minX,maxX,minZ,maxZ)
  const rug=/^[CD]$/.test(room.deck)?.012:0 // the carpet of the rebuilt cabins lifts what stands on it
  const center=vec((minX+maxX)/2,f,(minZ+maxZ)/2)
  const desk=/^[CB].cabin/.test(room.id)?[4.755,f+.84,maxZ-.48]:room.id.includes('fore3dorm')?[-3.32,f+.84,minZ+.54]:room.id==='B.suite'?[6.55,f+.61,5.625]:deskCol?[deskCol.center[0],deskCol.center[1]+deskCol.size[1]/2+.012,deskCol.center[2]]:bed?[bed.center[0]>center.x?bed.center[0]-1.81:bed.center[0]+1.81,f+.84,minZ+.54]:[center.x,f+.84,minZ+.54]
  const side=desk[2]>center.z?-1:1
  const night=/^[CB].cabin/.test(room.id)?[4.74,minZ+.54]:null
  const record={spots:furniture(room,cols),room,index,center,bed,desk,side,night,added:!!night||!deskCol&&!!bed,items:[]}
  records.set(room.id,record)
  let fern=3.95
  const plan=FILL.test(room.id)||room.id.includes('dorm')||room.id==='E.fore4stbd'
  record.yaw=side>0?0:Math.PI
  function solid(name,x,z,w,h,d){
   s.data.colliders.push({id:'parlor.'+room.id+'.'+name,room:room.id,deck:room.deck,piece:room.piece,type:'solid',center:[x,f+h/2,z],size:[w,h,d]})
  }
  if(plan){
   if(deskCol){record.ownDesk=deskCol;record.fixed={x:deskCol.center[0],z:deskCol.center[2],yaw:side>0?0:Math.PI}}
   const at=planCabin(record,cols,s.data.portals)
   if(at){record.yaw=at.yaw;record.desk=[at.x,f+at.h+.004+rug,at.z+(rug&&at.desk==='vanity'?Math.cos(at.yaw)*.07:0)]}
   for(const [i,it] of record.items2.entries()){
    if(it.key==='desk'&&deskCol)continue
    const t=Math.abs(Math.sin(it.yaw))>.5;solid(it.key==='desk'?'bureau':'piece'+i,it.x,it.z,t?it.d:it.w,it.h,t?it.w:it.d)
   }
  }else if(record.added){
   // The mapped staterooms amidships keep their places; only what stands there is new.
   // B05's desk used to stand across the connecting door to the suite.
   if(room.id==='B.cabin05'){desk[0]=4.6;desk[2]=-9.55;record.yaw=0;night[0]=2.6;night[1]=-9.56;fern=3.4}
   Object.assign(record,{cls:1,seq:index,wood:index%3,guest:{desk:'writing',trunk:index%4},items2:[{key:'desk',x:desk[0],z:desk[2],yaw:record.yaw,w:1.24,d:.63,h:.775}]})
   record.desk=[desk[0],f+.779+rug,desk[2]]
   if(night)record.items2.push({key:'night',x:night[0],z:night[1],yaw:0,on:['CHAMPAGNE','V2:aaa_crystal_decanter_tray','V2:aaa_cigar_humidor_poker_set','V2:aaa_tabletop_clutter_library'][index%4]},{key:'palm',x:fern,z:night[1],yaw:0})
   record.lamps=[['cabin',[center.x,f+2.2,center.z],[1,.88,.72],2.8,8]]
   solid('bureau',desk[0],desk[2],1.24,.78,.63)
  }
  const top=record.desk,spin=(lx,lz)=>[top[0]+lx*Math.cos(record.yaw)+lz*Math.sin(record.yaw),top[1],top[2]-lx*Math.sin(record.yaw)+lz*Math.cos(record.yaw)]
  if(night){solid('cabinet',...night,.72,.66,.6);solid('fern',fern,night[1],.38,.84,.38)}
  for(const m of s.data.markers)if(m.room===room.id&&m.kind==='loot')m.originalCache=true

  const isLower=room.deck==='E'||room.deck==='F'||(room.deck==='D'&&room.id.includes('aft'))
  for(let j=0;j<2;j++){
   const m={id:room.id+'.jewel'+j,kind:'loot',deck:room.deck,room:room.id}
   s.data.markers.push(m);s.markersById.set(m.id,m);s.markersByDeck.get(room.deck).push(m)
   if(isLower){
    const pick=LOWER_LOOT_POOL[(index*2+j)%LOWER_LOOT_POOL.length]
    Object.assign(m,{jewel:true,kindId:index%4,lootStyle:pick.style,pos:spin(j?.35:-.155,.03),label:pick.label,value:pick.value})
   }else{
    const kind=j?4:(index%4)
    const [style,label,value]=j?KEEPSAKE[index*3%KEEPSAKE.length]:FINE[index%FINE.length]
    Object.assign(m,{jewel:true,kindId:kind,lootStyle:style,pos:spin(j?.35:room.id==='B.cabin05'?.13:-.155,.03),label,value})
   }
   record.items.push(m)
  }
 }
}
// A cabin is drawn when you are in it or its door is off the latch: nobody can see in otherwise.
function open(s,id){
 let any=false
 for(const p of s.cabinDoors.get(id)||[]){const v=s.doorVisuals.get(p.id);if(!v||v.angle||v.target||p.type!=='door')return true;any=true}
 return !any
}
function make(r,rec){
 rec.group=new T.Group();r.s.shipRoot.add(rec.group);if(rec.items2&&r.s.propSwap)furnish(rec,r.s.propSwap)
 for(const t of rec.spots)closetShut(t,rec,r.s)
 for(const m of rec.items){
  const obj=treasure(m.kindId,m.lootStyle);obj.position.fromArray(m.pos);obj.rotation.y=rec.yaw
  rec.group.add(obj);Object.defineProperty(m,'display',{value:obj,configurable:true})
 }
}
/** Behind the loading screen: a handful of whole cabins, so the first door does not stop the game. Returns the undo. */
export function warmRooms(r){
 if(!r?.s.cabins||r.s.propSwap&&!r.s.propSwap.ready)return ()=>{}
 const some=[...r.s.cabins.values()].filter((c,i)=>i%5===0&&!c.group),was=[]
 for(const c of some){make(r,c);c.group.traverse(o=>{was.push([o,o.frustumCulled]);o.frustumCulled=false})}
 return ()=>{for(const [o,f] of was)o.frustumCulled=f;for(const c of some)c.group.visible=false}
}
export function showCabins(r){
 const p=r.p
 if(!r.s.cabins||r.s.propSwap&&!r.s.propSwap.ready)return
 if(!r.s.cabinDoors){r.s.cabinDoors=new Map();for(const q of r.s.data.portals)for(const id of [q.a,q.b])if(r.s.cabins.has(id)){if(!r.s.cabinDoors.has(id))r.s.cabinDoors.set(id,[]);r.s.cabinDoors.get(id).push(q)}}
 let built=0,seen=''
 for(const rec of r.s.cabins.values()){
  const far=p.currentDeck===rec.room.deck?rec.center.distanceToSquared(p.position):999,near=far<81
  const show=near&&p.currentRoom?.id===rec.room.id||far<225&&open(r.s,rec.room.id)
  if(!rec.group&&(show||near&&!built++)){
   make(r,rec)
  }
  if(rec.group)rec.group.visible=show
  if(show)seen+=rec.room.id
  if(show&&p.currentRoom?.id===rec.room.id)lookIn(r.s,rec,p.position)
  if(show)for(const m of rec.items)m.display.visible=!r.i.lootCollected.has(m.id)
 }
 if(seen!==r.s.cabinsSeen){r.s.cabinsSeen=seen;r.s.refreshLights?.(p.position,p.currentDeck)}
}


export function dispatch(r,keys,dt){
 const p=r.p,id=p.currentRoom?.id,box=r.s.markersById.get(id+'.box')
 if(!box?.originalCache||p.isHiding||r.door||r.catchTime||!r.i.lootCollected.has(id+'.jewel0')){
  r.dispatch=null;return
 }
 const d=r.dispatch??={id,cursor:0,center:.58+Number(id.slice(-1))*.045,hold:false}
 if(d.id!==id){r.dispatch=null;return}
 d.near=Math.hypot(p.position.x-box.pos[0],p.position.z-box.pos[2])<2.25
 if(box.outcome){d.done=box.outcome;return}
 if(!d.near){d.hold=false;d.cursor=0;return}
 if(keys.KeyF){
  d.hold=true;d.cursor+=dt*.62
  if(d.cursor<1)return
 }
 if(!d.hold)return
 d.hold=false
 if(Math.abs(d.cursor-d.center)<=.115){
  d.done='Bearer bonds taken · +£950'
  r.loot('Bearer bonds',950);r.cross.proceeds+=950
  if(r.job===3&&!r.secured){r.secured=true;r.time=Math.min(r.time,180)}
 }else{
  d.done='Alarm tripped · Leave the cabin'
  r.audio.playLocked();r.cross.report();r.heat=Math.min(100,r.heat+36)
  r.last=p.position.clone();r.lastDeck=p.currentDeck;r.alert=17;r.repath=0
 }
 box.outcome=d.done
}
