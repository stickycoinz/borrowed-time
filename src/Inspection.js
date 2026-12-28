import {THREE as T} from './three.js?v=20261223-wheel1'
import {wardrobe} from './CabinKit.js?v=20261223-wheel1'
import {cabinWardrobe} from './Saloon.js?v=20261223-wheel1'

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const box=new T.BoxGeometry(1,1,1),knob=new T.SphereGeometry(.032,12,8)
const closed=new T.Matrix4().makeScale(0,0,0)
const active=new Set()
export function cabinetPart(s,room,shape,matrix){
 // Build 13 has separate paneled armoires in the suites and single oak blocks elsewhere.
 if(![225,230,254,268,286].includes(shape))return
 const t=s.cabins?.get(room)?.spots.find(t=>t.kind==='closet')
 if(t&&t.w<.8&&t.d<.8)matrix.wardrobe=t
 // The plain oak blocks are not drawn at all: closetShut() puts a real wardrobe there.
 if(t&&t.height<2){t.parts??=[];return matrix.wardrobe===t}
}
export function closetShut(t,rec,s){
 if(t.kind!=='closet'||t.shut)return
 const own=cabinWardrobe(s,rec)
 if(own){rec.group.add(own.root);t.shut=own;t.parts??=[];return}
 if(t.height>=2)return
 const {root,doors}=wardrobe(t,rec.cls??2,(rec.cls===3?rec.seq:rec.wood)%3)
 root.position.set(t.x,rec.room.floor,t.z);root.rotation.y=t.front
 rec.group.add(root);t.shut={root,doors};t.parts??=[]
}
export function bindParts(mesh,list){
 list.forEach((m,i)=>{
  if(m.wardrobe)(m.wardrobe.parts??=[]).push({mesh,i,m})
 })
}
function original(t,show){
 for(const {mesh,i,m} of t.parts){
  if(mesh.isInstancedMesh){mesh.setMatrixAt(i,show?m:closed);mesh.instanceMatrix.needsUpdate=true}
  else mesh.visible=show
 }
}
function make(s,t){
 if(t.shut){t.unit={root:t.shut.root,doors:t.shut.doors};active.add(t);return}
 const root=new T.Group(),doors=[],rec=s.cabins.get(t.room)
 root.position.set(t.x,rec.room.floor,t.z)
 root.rotation.y=t.front
 const w=2*Math.max(t.w,t.d),d=Math.min(t.w,t.d),h=t.height
 const mat=name=>s.materials.find(m=>m.name===name)
 function part(parent,name,x,y,z,width,height,depth,geo=box){
  const o=new T.Mesh(geo,mat(name));o.position.set(x,y,z);o.scale.set(width,height,depth)
  parent.add(o)
 }
 part(root,'rim',0,h/2,-d+.03,w,h,.06)
 for(const side of [-1,1]){
  part(root,'oak',side*(w/2-.03),h/2,0,.06,h,d*2)
  part(root,'rim',0,side<0?.045:h-.045,0,w,.09,d*2)
  part(root,'gold',0,side<0?.086:h-.086,d+.006,w,.012,.016)
  const hinge=new T.Group();root.add(hinge);doors.push(hinge)
  hinge.position.set(side*(w/2-.05),0,d+.018)
  const span=w/2-.064,x=-side*span/2
  part(hinge,'oak',x,h/2,0,span,h-.18,.052)
  for(const [y,height] of [[h*.286,h*.31],[h*.70,h*.40]]){
   part(hinge,'rim',x,y,.031,span-.094,height,.019)
   part(hinge,'oak',x,y,.043,span-.119,height-.034,.017)
   part(hinge,'rim',x,y,-.03,span-.09,height,.013)
  }
  for(const y of [.28,h-.28])part(hinge,'gold',0,y,.025,.023,.11,.019)
  part(hinge,'gold',-side*(span-.063),1.03,.068,1,1,1,knob)
 }
 root.name='Working wardrobe · '+t.room
 s.shipRoot.add(root);original(t,false)
 t.unit={root,doors};active.add(t)
}
export function animateCabinets(r,dt){
 const voyage=!r?.posts&&r?.wardrobes
 if(!r?.posts&&!voyage)return
 const hide=r.p.shelter?.spot
 for(const t of active)t.used=false
 function use(t,amount){
  if(!t?.parts||t.kind!=='closet')return
  if(!t.unit)make(r.s,t)
  t.used=true;t.opening=amount
 }
 if(hide?.kind==='closet')use(hide,0)
 if(voyage){for(const [t,a] of voyage())if(t.shut||t.height>=2)use(t,a)}
 else{
 if(r.drawer){
  const age=r.voyage-r.drawerAt
  if(age<1.25)use(r.drawer,Math.min(1,age*3,(1.25-age)*3))
  else r.drawer=null
 }
 for(const a of r.travel)if(a.visit&&a.n.deck===r.p.currentDeck)use(a.visit.t,a.n.pull||0)
 const officer=r.posts[r.p.currentDeck]
 if(officer?.check&&officer.mode==='Checking'&&!officer.down&&officer.pos.distanceTo(r.p.position)<11)
  use(officer.check.t,officer.pull||0)
 }
 for(const t of active){
  const target=t.used?t.opening:0
  t.swing=t.used?target:Math.max(0,t.swing-dt*1.5)
  const [l,h]=t.unit.doors
  const gap=hide===t?(voyage?.5:.27):0
  l.rotation.y=-(gap+(1.41-gap)*smooth(t.swing*1.24))
  h.rotation.y=gap+(1.37-gap)*smooth((t.swing-.12)/.88)
  if(!t.used&&!t.swing){
   original(t,true);if(t.shut)for(const h of t.shut.doors)h.rotation.y=0;else t.unit.root.removeFromParent();t.unit=null;active.delete(t)
  }
 }
}
export function searchPose(n){
 const f=n.inspection
 if(!f||!n.check)return
 const bed=n.check.t.kind==='bed',time=n.elapsedCheck,m=n.model
 const bone=k=>m.getObjectByName(k)
 const set=(k,x,y=0,z=0)=>{const b=bone(k);if(b)b.rotation.set(x,y,z)}
 const hips=bone('Hips'),bend=n.lean||0
 if(!hips)return
 set('Hips',0)
 if(bed){
  const scale=m.scale.y
  hips.position.y=(.91-.407*f-.034*bend)/scale
  set('Hips',.1*f)
  set('Spine',.29*f+.74*bend)
  set('Chest',.23*f+.87*bend)
  set('Head',.18*f-1.61*bend,.22*Math.sin((time-2.34)*3.2)*bend)
  for(const sign of [-1,1]){
   set('Thigh'+sign,-.52*f,0,sign*.14*f)
   set('Knee'+sign,1.98*f)
   set('Foot'+sign,.68*f)
   set('Arm'+sign,-.37*f-1.54*bend,0,-sign*.48*f)
   set('Elbow'+sign,-.15*f-.42*bend,0,-sign*.26*f)
  }
 }else{
  const pull=n.pull||0
  set('Spine',.11*f+.13*bend)
  set('Chest',.10*f)
  set('Head',.2*f-.19*bend,.19*bend*Math.sin((time-1.97)*3))
  for(const sign of [-1,1]){
   const reach=f*(1-.34*pull)
   set('Arm'+sign,-1.17*reach,sign*(.25-.75*pull)*reach,sign*(-.69+.91*pull)*f)
   set('Elbow'+sign,-.63*reach,0,-sign*.42*reach)
  }
 }
}

