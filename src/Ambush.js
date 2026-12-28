import {THREE as T} from './three.js?v=20261223-wheel1'
const clamp=x=>Math.max(0,Math.min(x,1))
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
const label=g=>g.role==='officer'?'officer':'sailor'
// The hiding-spot grab (X when a guard leans in) and the uniform it gave (U) are switched off (2026-12-25):
// the grab looked as bad as the Living Ship takedowns. ?force=1 turns both back on.
export const GRAB_ENABLED=new URLSearchParams(location.search).get('force')==='1'
export function opening(r){
 if(!GRAB_ENABLED)return null
 const h=r.p.shelter,g=h?.watch
 if(!g||g.down||g.gripped||!g.inspection||g.check?.t!==h.spot||g.mode!=='Checking')return null
 const bed=h.spot.kind==='bed',start=bed?1.42:1.04,end=bed?3.06:2.7
 return {g,start,end,time:g.elapsedCheck,bed}
}
export function grab(r){
 const w=opening(r)
 if(!w||w.time<w.start||w.time>=w.end)return false
 const g=w.g
 g.gripped=true
 r.holdGuard={g,age:0,spot:r.p.shelter.spot,bed:w.bed}
 r.audio?.playKnockout?.()
 return true
}
function reported(r,g){
 const q=g.pos
 const seen=r.npcs.npcs.some(n=>{
  if(n===g||n.down||n.deck!==g.deck||n.pos.distanceTo(q)>5.8)return false
  const dx=q.x-n.pos.x,dz=q.z-n.pos.z
  if(dx*Math.sin(n.facing)+dz*Math.cos(n.facing)<.28*Math.hypot(dx,dz))return false
  return r.clear(n.pos,q,g.deck)
 })
 if(seen){
  r.cross.report();r.cross.incident=q.clone()
  r.heat=Math.min(100,r.heat+22);r.quiet=6
 }
 return seen
}
export function struggle(r,g,dt){
 const h=r.holdGuard
 if(!h||h.g!==g)return
 h.age+=dt
 g.huntSpeed=0
 g.lean=1;g.inspection=1
 if(!h.bed)g.pull=1
 if(h.age<.72)return
 g.down=36;g.waitTimer=36;g.gripped=false;g.fallen=true
 g.inspection=g.lean=g.pull=0
 g.checked.push(h.spot.kind)
 g.back=g.check.path.slice().reverse();g.check=null;g.plan=[];g.steps=[]
 g.restart=false
 r.holdGuard=null
 r.p.shelter&&(r.p.shelter.watch=null)
 r.audio?.playKnockout?.()
 r.hud.showToast((label(g)==='officer'?'Officer':'Sailor')+' unconscious · '+(reported(r,g)?'Someone saw the struggle':'36 seconds'))
}
export function grabPose(n,r){
 if(n.fallen){
  if(!n.down){n.fallen=false;n.model.rotation.order='XYZ';n.model.rotation.z=0;n.model.rotation.x=0;n.model.position.y=n.homeY||0;return}
  const f=(n.trailHome||n.down>36?1:smooth((36-n.down)/.46))*smooth(n.down/.68)
  const drag=r?.drag===n
  if(n.trailHome){
   n.model.rotation.set(-(drag?1.98:1.56)*f,n.facing,0,'YXZ')
   n.model.position.y=(n.homeY||0)+(drag?.81:.18)*f
   const joint=k=>n.model.getObjectByName(k)
   for(const k of ['Hips','Spine','Chest','Head'])joint(k)?.rotation.set(0,0,0)
   const hips=joint('Hips')
   if(hips)hips.position.set(0,.88/n.model.scale.y,0)
   for(const i of [-1,1]){
    joint('Thigh'+i)?.rotation.set(.045,0,i*.03)
    joint('Knee'+i)?.rotation.set(.08,0,0)
    joint('Foot'+i)?.rotation.set(-.2,0,0)
    joint('Arm'+i)?.rotation.set(-.19,0,-i*.29)
    joint('Elbow'+i)?.rotation.set(-.28,0,-i*.26)
   }
  }else{
   n.model.rotation.z=1.48*f;n.model.rotation.x=0;n.model.position.y=(n.homeY||0)+.19*f
  }
  return
 }
 const h=r?.holdGuard
 if(!h||h.g!==n)return
 const t=h.age,reach=smooth(t/.28),pull=smooth((t-.23)/.38)
 const bone=k=>n.model.getObjectByName(k)
 const hips=bone('Hips')
 if(hips){
  hips.position.z=.24*pull/n.model.scale.y
  hips.position.y=(h.bed?.48:.91)/n.model.scale.y-.24*pull/n.model.scale.y
 }
 const head=bone('Head')
 if(head){head.rotation.x+=.44*pull;head.rotation.z=-.36*pull}
 for(const i of [-1,1]){
  const arm=bone('Arm'+i),elbow=bone('Elbow'+i)
  if(arm)arm.rotation.z+=i*.59*reach
  if(elbow)elbow.rotation.x-=.83*reach
 }
}
function target(r){
 if(!GRAB_ENABLED)return
 const g=r.posts?.[r.p.currentDeck]
 if(r.drag||g?.stashed||!g?.fallen||!g.down||!g.caseOwner||g.caseOwner.home.id!==r.p.currentRoom?.id)return
 if(r.p.shelter)return g.checked.at(-1)===r.p.shelter.spot.kind?g:null
 if(!r.p.isHiding&&g.pos.distanceTo(r.p.position)<2.1&&r.clear(g.pos,r.p.position))return g
}
function removeInsignia(g){
 g.model.traverse(o=>{
  if(!o.isMesh)return
  const change=m=>{
   if(!/Evening wool|Shirting|Silk facing|Gold|Welts|Seams|Marcella shirt/i.test(m.name))return m
   const copy=m.clone()
   copy.color.set(/shirt/i.test(m.name)?0xa79278:0x55493f);copy.metalness=0;copy.roughness=.92
   return copy
  }
  o.material=Array.isArray(o.material)?o.material.map(change):change(o.material)
 })
}
export function dress(r,dt,k){
 const pass=r.uniformPass
 if(pass){
  if(!r.p.isHiding)pass.remaining-=dt
  if(r.p.currentRoom?.id!==pass.room||pass.remaining<=0||r.i.lootCollected.size!==pass.loot||k.KeyX||pass.id!==r.p.anim.currentSpec.id)r.uniformPass=null
 }
 const g=target(r)
 r.uniformTarget=g
 if(!g||g.stripped||r.holdGuard||r.changing||!k.KeyU||r.p.speed>.5||r.catchTime||r.cross.detain){
  r.changeTime=0;return
 }
 r.changeTime=(r.changeTime||0)+dt
 if(r.changeTime<1.25)return
 r.changeTime=0;r.changing=true
 r.p.anim.loadRig(g.rig).then(spec=>{
  if(spec.id!==g.rig)return
  r.hud.setActiveRigUI(spec.id)
  g.stripped=true;removeInsignia(g)
  r.audio.playChipClink()
  const spotted=reported(r,g)
  r.uniformPass=spotted?null:{id:spec.id,room:g.caseOwner.home.id,remaining:8,loot:r.i.lootCollected.size}
  r.hud.showToast(spec.label+' uniform equipped · '+(spotted?'Disguise witnessed':'Keep moving'))
 }).catch(()=>r.hud.showToast('Uniform unavailable · Try again')).finally(()=>{r.changing=false})
}
export function instruction(r){
 if(r.holdGuard)return 'Grabbing the '+label(r.holdGuard.g)+'…'
 const w=opening(r)
 if(w){
  if(w.time<w.start)return 'Wait for the '+label(w.g)+' to lean in…'
  return 'X   GRAB & KNOCK OUT     ·     '+(w.end-w.time).toFixed(1)+'s'
 }
 const g=r.uniformTarget
 if(!g)return ''
 const left=Math.ceil(g.down)+'s'
 if(r.changing)return 'Changing uniform…'
 if(g.stripped)return r.uniformPass&&!r.p.isHiding?'In uniform   ·   Leave cabin within '+Math.ceil(r.uniformPass.remaining)+'s':'Uniform taken   ·   Wakes in '+left
 return 'Hold U   Take '+label(g)+' uniform   ·   '+(r.changeTime?Math.floor(80*r.changeTime)+'%':left)
}

// Camera-relative gloved hands close around the searching guard.
function gloves(){
 const pair=new T.Group(),dark=new T.MeshStandardMaterial({color:0x30201c,roughness:.6}),cloth=new T.MeshStandardMaterial({color:0x162332}),trim=new T.MeshStandardMaterial({color:0xb98b43,metalness:.48})
 const ball=new T.SphereGeometry(1,12,9)
 for(const i of [-1,1]){
  const palm=new T.Group();pair.add(palm)
  const piece=(par,mat,x,y,z,w,h,d)=>{
   const m=new T.Mesh(ball,mat);m.scale.set(w,h,d);m.position.set(x,y,z);par.add(m);return m
  }
  piece(palm,cloth,i*.047,-.09,.16,.068,.078,.24).rotation.x=.49
  piece(palm,trim,i*.009,-.038,.064,.057,.055,.014).rotation.x=.48
  piece(palm,dark,0,0,0,.052,.037,.083)
  piece(palm,dark,-i*.044,.021,-.02,.019,.021,.052).rotation.y=i*.46
  const fingers=new T.Group();palm.add(fingers);fingers.position.z=-.049
  for(let j=0;j<4;j++){
   const x=(j-1.5)*.023,L=.048-.004*Math.abs(j-1)
   piece(fingers,dark,x,0,-.026,.013,.016,L*.76)
   piece(fingers,dark,x,.018,-.061,.012,.029,.014).rotation.x=-.46
  }
  palm.userData={i,fingers}
 }
 return pair
}
export function hands(r,camera){
 if(!r)return
 const h=r.holdGuard
 if(!h){if(r.gloves)r.gloves.visible=false;return}
 if(!r.gloves){r.gloves=gloves();r.scene.add(r.gloves)}
 const root=r.gloves
 root.visible=true;root.position.copy(camera.position);root.quaternion.copy(camera.quaternion)
 const reach=smooth(h.age/.24),pull=smooth((h.age-.29)/.44)
 for(const hand of root.children){
  const {i,fingers}=hand.userData
  hand.position.set(i*(.23-.087*reach-.042*pull),-.34+.29*reach-.24*pull,-.26-.29*reach+.28*pull)
  hand.rotation.set(.44+pull*.2,i*.36,-i*1.16)
  fingers.rotation.x=.82*smooth((h.age-.16)/.15)
 }
}

