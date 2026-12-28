import {Y} from './TacticalYuka.js?v=20261223-wheel1'
import {THREE as T} from './three.js?v=20261223-wheel1'
const point=(x,y,z)=>new T.Vector3(x,y,z)
const eye=a=>[a.x,a.y+1.45,a.z]
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const guard=n=>['guard','officer'].includes(n.role)

// DREADING tactical-perception adapted to the ship collision grid and Three vectors.
export function senses(r,n){
 const p=r.p, a=n.pos
 const vision=new Y.Vision({getWorldPosition:()=>eye(a),getWorldDirection:()=>[Math.sin(n.facing),0,Math.cos(n.facing)]})
 vision.fieldOfView=n===r.hunter?2.55:guard(n)?2.7:2.18
 vision.addObstacle({lineOfSightTest(ray,out,d){
  const [x,y,z]=ray.origin,b=p.position
  if(r.c.sight(n.deck,{x,y,z},{x:b.x,y:b.y+1.45,z:b.z},.02)===1)return null
  out[0]=x;out[1]=y;out[2]=z;return out
 }})
 const memory=new Y.MemorySystem(n).createRecord(p)
 memory.memorySpan=n===r.hunter?12:guard(n)?22:14
 const rec=memory.getRecord(p),clock=new Y.Regulator(n===r.hunter?12:5,n.id%8/40)
 return {vision,memory,rec,clock}
}
export function sees(r,n,range){
 if(n.remote!=null)return false      // another player: what they notice is up to them
 const p=r.p,b=p.position,a=n.pos
 if(n.down||n.lured>0||p.isHiding||Math.abs(a.y-b.y)>1.25||gap(a,b)>range)return false
 const brain=n.brain??=senses(r,n)
 brain.vision.range=range
 return brain.vision.visible(eye(b))||(gap(a,b)<1.05&&r.clear(a,b,n.deck))
}
function remember(r,n,visible,noise=0){
 const m=n.brain.rec,b=r.p.position,t=r.elapsed
 if(visible&&!m.visible)m.timeBecameVisible=t
 m.visible=visible
 if(!visible&&!noise)return
 const angle=n.id*7+Math.floor(t*2)*2.4
 m.lastSensedPosition=[b.x+noise*Math.sin(angle),b.y,b.z+noise*Math.cos(angle)]
 m.timeLastSensed=t;m.deck=r.p.currentDeck
}
export function witnesses(r){
 const found=[]
 for(const n of r.npcs.npcs){
  if(n===r.hunter||n===r.quarry||n.resident?.home.id===r.p.currentRoom?.id)continue
  const brain=n.brain??=senses(r,n)
  if(n.down||r.p.isHiding||n.deck!==r.p.currentDeck||(r.lure>0&&gap(n.pos,r.bait)<10&&gap(n.pos,r.p.position)>1.15)){brain.rec.visible=false;continue}
  if(brain.clock.ready(r.elapsed))remember(r,n,sees(r,n,guard(n)?9:6.5))
  if(brain.rec.visible)found.push(n)
 }
 return found
}
export function social(r,dt,k){
 const p=r.p,b=p.position
 const nearby=r.npcs.npcs.filter(n=>n!==r.hunter&&n!==r.quarry&&!guard(n)&&!n.down&&n.deck===p.currentDeck&&gap(n.pos,b)<3.1&&r.clear(b,n.pos))
 r.nearby=nearby.length
 const restricted=p.currentRoom?.access==='crew'&&p.role==='passenger'
 const identified=r.witnesses.filter(n=>n.brain.rec.report===p.anim.currentSpec?.id&&r.elapsed-n.brain.rec.reportAt<n.brain.memory.memorySpan)
 r.recognized=identified.length
 const watched=r.alert>0&&!r.lure&&!r.stun&&sees(r,r.hunter,11)&&!r.blending
 const speed=r.skills.includes(0)?2.65:.45
 r.block=restricted?'Crew only':identified.length?'Recognized · break sight':watched?'Lose your tail first':p.speed>speed?(r.skills.includes(0)?'Slow down':'Stand still to blend'):r.nearby<2?'Stay near two guests':''
 const valid=k.Space&&!p.isHiding&&!p.activeStair&&!p.inLift&&!k.KeyF&&!k.KeyX&&!k.KeyR&&!k.KeyG&&!r.catchTime&&!r.fireTime
 r.join=valid&&!r.block?Math.min(1,(r.join||0)+dt/.65):0
 r.blending=r.join===1
 if(r.join>0&&p.speed<.1){
  for(const n of nearby.slice(0,2)){
   if(n.transit)continue
   n.waitTimer=Math.max(n.waitTimer,.45)
   n.routine[n.stopIdx].heading=Math.atan2(b.x-n.pos.x,b.z-n.pos.z)
  }
 }
 if(identified.length&&!p.isHiding&&!r.lure&&!r.stun&&r.elapsed>(r.reportNext||0)){
  r.last=b.clone();r.lastDeck=p.currentDeck;r.alert=Math.max(7,r.alert);r.reportNext=r.elapsed+1.4
 }
 return r.nearby>=2
}
export function track(r){
 const h=r.hunter,p=r.p,b=p.position
 const brain=h.brain??=senses(r,h)
 if(brain.clock.ready(r.elapsed)){
  const visible=!r.blending&&!r.lure&&sees(r,h,11)
  const distance=gap(h.pos,b)
  const heard=!p.isHiding&&!r.lure&&h.deck===p.currentDeck&&((p.speed>3&&distance<9)||(r.weapon===2&&r.fireTime>0&&distance<19))
  remember(r,h,visible,!visible&&heard?.45+distance*.13:0)
  const tell=r.job!==3||r.alert>0||r.heat>18||r.fireTime||r.action?.startsWith('lock')&&r.progress>0||p.speed>3||p.currentRoom?.access?.startsWith('private:')
  if((visible&&tell)||heard){
   r.last=point(...brain.rec.lastSensedPosition);r.lastDeck=brain.rec.deck
   r.alert=Math.max(r.alert,r.secured||r.heat>25||heard?9:3.5)
   if(p.activeStair){
    const s=p.activeStair,up=h.deck===s.from_deck
    r.lastDeck=up?s.to_deck:s.from_deck
    r.last=point(...(up?s.top:s.bottom));r.last.z+=up?-1:1;r.alert=15
   }
  }
 }
 return (r.job!==3||r.alert>0)&&!r.blending&&!r.lure&&!p.isHiding&&brain.rec.visible&&sees(r,h,11)
}

// All ship flights run toward negative Z. Walk past the last tread before turning.
export function flight(n,s,up){
 const lane=(up?1:-1)*Math.min(.38,s.halfW*.38)
 const entry=up?s.bottom:s.top,exit=up?s.top:s.bottom
 n.flight={s,up,from:n.deck,to:up?s.to_deck:s.from_deck,
   start:point(entry[0]+lane,entry[1],entry[2]+(up?.46:-.46)),
   end:point(exit[0]+lane,exit[1],exit[2]+(up?-.46:.46))}
}
export function walk(r,n,t,dt,speed){
 const a=n.pos,l=gap(a,t),step=Math.min(l,dt*speed)
 n.huntSpeed=0
 if(l<.001)return
 const x=a.x+(t.x-a.x)*step/l,z=a.z+(t.z-a.z)*step/l
 const f=n.flight,st=f?.s
 const y=st?st.by+(st.ty-st.by)*Math.max(0,Math.min(1,(st.bz-z)/st.runLen)):a.y
 const fix=r.c.resolveCapsuleXZ(x,y,z,.265,1.7,st||null,true)
 n.huntSpeed=gap(fix,a)/dt
 n.facing=Math.atan2(fix.x-a.x,fix.z-a.z);n.model.rotation.y=n.facing
 a.set(fix.x,y,fix.z)
 if(f){
  n.deck=Math.abs(y-st.by)<Math.abs(y-st.ty)?st.from_deck:st.to_deck
  if(gap(a,t)<.025){n.deck=f.to;n.flight=null;n.crossings=(n.crossings||0)+1}
 }
}
export function traffic(r){
 // Two opposing lanes, staggered departures, a pause at each landing.
 const ids=[[13,14,15,16],[32,33],[39,40],[52,53],[66,67],[78,79],[82,83]]
 const floors=['D','C','B','A','E','F','Lower']
 for(const [j,deck] of floors.entries()){
  const s=r.c.stairs.find(st=>st.from_deck===deck&&st.bx===(j<4?-3.6:-8.2))
  if(!s)continue
  ids[j].forEach((id,k)=>{
   const n=r.npcs.npcs[id];if(!n||n===r.hunter||n===r.quarry)return
   const up=k%2===0,home=up?deck:s.to_deck,sign=up?1:-1
   const x=s.bx+(up?.38:-.38)
   r.place(n,home,x,sign*(3.75+Math.floor(k/2)*.93))
   n.transit={s,up,stops:[]};n.isStaticCrowd=true;n.waitTimer=k*3+j*.6;n.huntSpeed=0
  })
 }
}
export function commute(r,n,dt){
 if(n.down)return
 n.huntSpeed=0
 if(n.waitTimer>0){n.waitTimer-=dt;return}
 const t=n.transit
 if(n.flight){
  walk(r,n,n.flight.end,dt,1.13)
  if(!n.flight){
   t.up=!t.up
   const sign=t.up?1:-1,y=n.pos.y
   // Walk out into the gallery, then return on the opposite side.
   const x=t.s.bx===-8.2?-4.8+n.id%3*.5:n.deck==='Boat'?-2.35:-.8+n.id%3*.46
   t.stops=[point(x,y,sign*3.66)]
   if(t.s.bx===-3.6&&n.deck!=='Boat'){
    t.stops.push(point(x,y,sign*(5+n.id%4)),point(x,y,sign*3.66))
   }
  }
 }else{
  if(t.stops.length){
   const next=t.stops[0]
   walk(r,n,next,dt,1.14)
   if(gap(n.pos,next)<.025||n.huntSpeed<.03){
    t.stops.shift()
    if(t.stops.length!==2)n.waitTimer=1+n.id%4
   }
   return
  }
  const sign=t.up?1:-1
  const stop=point(t.s.bx+sign*.38,n.pos.y,sign*3.66)
  walk(r,n,stop,dt,1.1)
  if(gap(n.pos,stop)<.025)flight(n,t.s,t.up)
 }
}
