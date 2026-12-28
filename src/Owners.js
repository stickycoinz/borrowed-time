import {bodies,residentCheck} from './Bodies.js?v=20261223-wheel1'
import {struggle} from './Ambush.js?v=20261223-wheel1'
import {beginSearch,inspect} from './Conceal.js?v=20261223-wheel1'
import {THREE as T} from './three.js?v=20261223-wheel1'
import {walk,sees} from './Social.js?v=20261223-wheel1'

const point=(a,[x,z])=>new T.Vector3(x,a.n.pos.y,z)
const face=(n,p)=>n.model.rotation.y=n.facing=Math.atan2(p.x-n.pos.x,p.z-n.pos.z)
const inside=(r,a)=>r.p.currentRoom?.id===a.home.id&&!r.p.isHiding
const visible=(r,a)=>inside(r,a)&&r.clear(a.n.pos,r.p.position,a.home.deck)
const notify=(r,a,text)=>{
 if(r.tracked===a||r.p.currentDeck===a.home.deck||a.missing?.length)r.hud.showToast(a.n.name+' · '+a.code+' · '+text)
}
export function postWatch(r){
 if(!r.cross)return
 r.posts={};r.reserves={}
 for(const [i,id] of [7,8,20,21,47].entries()){
  const deck='BCDEF'[i],g=r.npcs.npcs[id]
  const hub=r.travel.find(a=>a.home.deck===deck).home.lane[0]
  r.place(g,deck,...hub)
  g.isStaticCrowd=g.onWatch=true;g.transit=null;g.huntSpeed=0
  g.model.rotation.y=g.facing=Math.PI
  r.posts[deck]=g
  if(r.cross.guards){
   const other=r.npcs.npcs[[59,85,60,72,73][i]]
   r.place(other,deck,hub[0],hub[1]+1.05)
   other.isStaticCrowd=other.onWatch=true;other.transit=null;other.huntSpeed=0
   other.model.rotation.y=other.facing=Math.PI
   r.reserves[deck]=other
  }
 }
 for(const a of r.travel){
  a.fighter=a.code==='C02'||a.code!=='C01'&&a.n.id%3===0
  a.noticed=new Set()
 }
}
function noteLoss(r,a){
 const items=r.s.cabins.get(a.home.id)?.items||[]
 a.missing=items.filter(m=>r.i.lootCollected.has(m.id)&&!a.noticed.has(m.id))
 for(const m of a.missing)a.noticed.add(m.id)
 return a.missing.length>0
}
function route(a,out){
 const lane=a.home.lane.map(t=>point(a,t))
 lane.push(point(a,a.home.bed))
 return out?lane.reverse():lane
}
function travel(r,a,n,steps,dt,open,speed,stop=0){
 if(n.down)return false
 n.huntSpeed=0
 while(steps.length&&n.pos.distanceTo(steps[0])<(steps.length===1&&stop?stop:.075))steps.shift()
 if(!steps.length)return true
 const p=steps[0],door=a&&r.s.portalsById.get(a.id)
 if(door&&Math.hypot(n.pos.x-door.pos[0],n.pos.z-door.pos[2])<2.4){
  if(!open(r,a.id))return false
  r.locks.set(a.id,2.4)
 }
 for(const o of r.publicDoors[n.deck]||[]){
  if(Math.hypot(o.pos[0]-n.pos.x,o.pos[2]-n.pos.z)<1.55&&!open(r,o.id))return false
 }
 walk(r,n,p,dt,speed)
 return false
}
function run(r,a){
 a.reaction='Fetching security';a.steps=route(a,true);a.n.swing=0
 a.timer=0;a.attack=0
}
function report(r,a,g){
 const c=r.cross
 if(a.coat&&!c.violence){
  c.coat=a.coat;c.incident=point(a,a.home.bed);c.incidentDeck=g.deck
  c.wanted=Math.max(c.wanted,25)
 }
 if(a.guardCall&&a.foundSpot){a.tip=a.foundSpot;a.tipTime=r.voyage;a.foundSpot=null}
 g.thorough=!!a.coat||!!a.guardCall;a.guardCall=false;g.restart=false;g.rejoin=null;g.caseOwner=a;g.steps=route(a,false);g.mode='Responding';g.huntSpeed=0
 a.reaction='Returning with security';a.steps=route(a,false);a.timer=1.2
 notify(r,a,a.coat?'Security has your description':'Officer sent to inspect the room')
}
function officer(r,g,dt,open){
 const a=g.caseOwner
 if(g.down)return
 if(g.trailHome){
  const path=g.trailHome
  if(!g.retrace)while(path.length&&path.at(-1).distanceTo(g.pos)<.11)path.pop()
  if(path.length){
   if(!g.retrace){g.retrace=true;path.reverse()}
   if(!travel(r,a,g,path,dt,open,1.85))return
  }
  g.trailHome=null;g.retrace=false
 }
 if(!a)return
 if(g.gripped){struggle(r,g,dt);return}
 if(g.mode==='Checking'){
  if(inspect(r,g,a,dt)){g.mode='Returning';g.steps=route(a,true)}
 }else if(travel(r,a,g,g.steps,dt,open,2.52,g.mode==='Responding'?.84:0)){
  if(g.mode==='Responding'){g.mode='Checking';beginSearch(r,g,a)}
  else{g.caseOwner=null;g.mode=null;g.model.rotation.y=g.facing=Math.PI}
 }
}
function fight(r,a,dt){
 const n=a.n,p=r.p.position
 if(!visible(r,a)||a.timer>10){run(r,a);notify(r,a,'Running for security');return}
 face(n,p)
 const d=n.pos.distanceTo(p)
 if(a.cool>0){a.cool-=dt;n.swing=Math.max(0,n.swing-dt*4);return}
 if(d>1.45){
  a.attack=n.swing=0
  walk(r,n,p,dt,2.08)
  return
 }
 r.brawler=a
 a.attack+=dt
 n.swing=Math.min(1,a.attack/.85)
 if(a.attack>=.85){
  a.attack=0;a.cool=1.15;a.hits++
  r.audio.playDoor(false);r.heat=Math.min(100,r.heat+12)
  r.hud.showToast(n.name+' landed a blow · '+a.hits+' / 3 · Get outside')
  if(a.hits>=3)r.finish(false,n.name+' subdued you in '+a.code+' and handed you to the watch')
 }
}
export function counter(r){
 const a=r.brawler
 if(!a||a.n.down||a.reaction!=='Fighting'||!visible(r,a))return false
 a.n.down=5;a.n.waitTimer=5
 run(r,a);r.audio?.playKnockout?.()
 r.hud.showToast('Countered · Five seconds before '+a.n.name+' gets up')
 return true
}
export function watchRooms(r,dt,open){
 if(!r.posts||r.phase!=='live')return
 r.brawler=null
 bodies(r,dt)
 for(const g of [...Object.values(r.posts),...Object.values(r.reserves)])officer(r,g,dt,open)
 for(const a of r.travel){
  const n=a.n
  if(n.down||a.at!==a.home)continue
  if(!a.reaction){
   const found=residentCheck(r,a,dt)
   if(found==='busy')continue
   if(found){
    found.reported=true;found.down=Math.min(found.down,26)
    a.coat=found.seenBy===n.id?found.description:null
    a.guardCall=true
    r.audio?.playDiscoverySting?.('high');notify(r,a,'Guard down! Fetching backup')
    run(r,a);continue
   }
   if(a.grace>0){a.grace-=dt;continue}
   const desk=r.s.cabins.get(a.home.id)?.desk
   if(!a.checked&&desk)face(n,{x:desk[0],z:desk[2]})
   const pass=r.uniformPass
   const safe=pass&&pass.room===a.home.id&&pass.id===r.p.anim.currentSpec.id&&pass.remaining>0
   const seen=!safe&&visible(r,a)&&(sees(r,n,7)||n.pos.distanceTo(r.p.position)<1.5||(a.noise=(a.noise||0)+dt)>.95)
   if(!inside(r,a))a.noise=0
   a.look=(a.look||0)+dt
   if(!seen&&a.look<1.65&&!a.tip)continue
   a.checked=true
   const loss=(!a.checkedAt||r.voyage-a.checkedAt>.45||seen)&&noteLoss(r,a)
   if(!a.checkedAt||r.voyage-a.checkedAt>.45||seen)a.checkedAt=r.voyage
   const tip=a.tip&&r.voyage-a.tipTime<3
   if(!seen&&!loss&&!tip)continue
   a.hits=a.attack=a.cool=a.timer=n.swing=0
   a.coat=seen?r.p.anim.currentSpec.id:tip?a.spottedCoat:null
   if(seen)face(n,r.p.position)
   a.reaction=seen&&a.fighter?'Fighting':'Alarmed'
   r.audio?.playDiscoverySting?.(seen||tip?'high':'medium');notify(r,a,tip?'I saw where you hid!':seen?(a.fighter?'Get out! · Dodge or counter with X':'Intruder! I’m getting an officer!'):a.missing.map(m=>m.label).join(' and ')+' missing · Fetching security')
   continue
  }
  a.timer+=dt
  let g=r.posts[a.home.deck]
  if(a.reaction==='Waiting for officer'&&(g.down||g.caseOwner&&a.guardCall)){
   const b=r.reserves[a.home.deck]
   if(b&&!b.down&&!b.caseOwner&&!b.trailHome){
    r.reserves[a.home.deck]=g;r.posts[a.home.deck]=b;g=b
   }
  }
  if(a.reaction==='Fighting'){fight(r,a,dt);continue}
  if(a.reaction==='Alarmed'){
   if(a.timer>.85)run(r,a)
   continue
  }
  if(a.reaction==='Fetching security'){
   if(!a.coat&&visible(r,a)&&sees(r,n,7))a.coat=r.p.anim.currentSpec.id
   if(travel(r,a,n,a.steps,dt,open,2.75,.92)){
    a.reaction='Waiting for officer';a.timer=0
   }
   continue
  }
  if(a.reaction==='Waiting for officer'){
   face(n,g.pos)
   if(!g.down&&!g.caseOwner&&n.pos.distanceTo(g.pos)<2.35&&a.timer>1.05)report(r,a,g)
   continue
  }
  if(a.timer>2.25&&travel(r,a,n,a.steps,dt,open,1.75)){
   a.reaction=null;a.wait=12;a.grace=10;a.noise=0;a.coat=null
  }
 }
}
export function punchPose(n){
 const arm=n.model.getObjectByName('Arm1'),elbow=n.model.getObjectByName('Elbow1')
 if(arm)arm.rotation.x=-.75-.96*n.swing
 if(elbow)elbow.rotation.x=-1.42*(1-n.swing)
}

