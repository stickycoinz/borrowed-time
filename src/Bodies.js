import {THREE as T} from './three.js?v=20261223-wheel1'
import {nearby,approaches,follow} from './Conceal.js?v=20261223-wheel1'

const uniform=n=>n.role==='guard'||n.role==='officer'
const tell=(r,s)=>r.hud.showToast(s)
const roomAt=(r,g)=>r.s.getRoomAt(g.deck,g.pos.x,g.pos.z)?.id
const name=t=>t.kind==='bed'?'under the bed':'in the closet'
const watching=(r,n,p)=>n&&!n.down&&r.clear(n.pos,p,n.deck)&&n.pos.distanceTo(p)<5.8&&
 (n.pos.distanceTo(p)<1.45||(p.x-n.pos.x)*Math.sin(n.facing)+(p.z-n.pos.z)*Math.cos(n.facing)>0)
export function release(r){
 r.drag=null;r.p.dragging=false
}
function candidate(r){
 const p=r.p
 if(p.isHiding||p.activeStair||p.inLift||p.isSeated||r.holdGuard||r.cross.active)return
 let g,range=2.1
 for(const n of r.npcs.npcs){
  if(!uniform(n)||!n.down||n.stashed||n.deck!==p.currentDeck||n.flight)continue
  const d=n.pos.distanceTo(p.position)
  if(d<range&&r.clear(n.pos,p.position)){range=d;g=n}
 }
 return g
}
function evidence(r,g){
 const p=r.p
 for(const a of r.travel){
  if(a.n.deck!==p.currentDeck||a.n.down||a.n.seated)continue
  if(!watching(r,a.n,p.position))continue
  if(a.home.id===p.currentRoom?.id&&a.at===a.home){
   g.seenBy=a.n.id;g.description=p.anim.currentSpec.id
  }else if(!g.bystander){
   g.bystander=true;r.audio?.playDiscoverySting?.('high');r.cross.report();tell(r,a.n.name+' saw you dragging a guard')
  }
 }
 for(const n of r.cross.guards)if(n.deck===p.currentDeck&&watching(r,n,p.position)){
  r.cross.report();break
 }
}
export function toggleDrag(r){
 if(r.drag){release(r);tell(r,'Guard released');return}
 const g=candidate(r)
 if(!g)return
 if(g.down<1){tell(r,'Too late · Waking up');return}
 r.drag=g;r.p.dragging=true;g.fallen=true
 g.trailHome??=[g.pos.clone()]
 g.bystander=false
 const line=r.p.position.clone().sub(g.pos)
 g.facing=g.model.rotation.y=Math.atan2(line.x,line.z)
 r.blending=false;r.uniformPass=null
 tell(r,'Move slowly · Z to hide the guard · Y to drop')
}
export function stow(r){
 const p=r.p,g=r.drag,t=nearby(r)
 if(!g||!g.down)return
 if(!t){tell(r,'Move beside a bed or closet');return}
 if(t.body){tell(r,'Already occupied');return}
 if(roomAt(r,g)!==t.room||g.pos.distanceTo(p.position)>1.44){tell(r,'Pull the guard closer into the room');return}
 evidence(r,g)
 t.body=g;g.stashed=t;g.hiddenAt=r.voyage;g.reported=false
 if(!g.extended){g.down=Math.max(180,g.down);g.extended=true}
 if(t.kind==='closet'){r.drawer=t;r.drawerAt=r.voyage;r.audio.playDoor(true)}
 g.dropPoint=g.pos.clone();g.pos.set(t.x,g.pos.y,t.z);g.visible=false;g.root.visible=false
 release(r)
 tell(r,'Guard hidden '+name(t)+' · '+Math.ceil(g.down)+'s until waking')
}
export function uncover(r,g){
 const t=g.stashed
 if(!t)return
 if(g.dropPoint)g.pos.copy(g.dropPoint);g.dropPoint=null;t.body=null;g.stashed=null;g.root.visible=g.deck===r.p.currentDeck
 if(t.kind==='closet'&&g.deck===r.p.currentDeck){r.drawer=t;r.drawerAt=r.voyage}
}
export function bodies(r,dt){
 if(!r.posts||!r.cross.guards)return
 const p=r.p
 for(const n of r.npcs.npcs){
  if(!uniform(n))continue
  if(n.stashed&&!n.down){uncover(r,n);if(n.deck===p.currentDeck)tell(r,'A hidden guard woke up')}
  if(!n.down&&n.trailHome&&!n.onWatch)n.trailHome=null
  if(!n.down){n.reported=n.extended=n.bystander=false;n.seenBy=null}
 }
 r.nearBody=candidate(r)
 const g=r.drag
 if(!g)return
 const d=g.pos.distanceTo(p.position)
 if(!g.down||d>2.45||p.currentDeck!==g.deck||p.activeStair||p.inLift||p.isHiding||p.isSeated||r.catchTime){
  release(r);return
 }
 const goal=p.position.clone()
 goal.x-=Math.sin(p.facing)*.42;goal.z-=Math.cos(p.facing)*.42
 const v=goal.sub(g.pos);v.y=0
 if(v.length()>.012){
  const b=g.pos.clone().add(v.clampLength(0,dt*3.3))
  const q=r.c.resolveCapsuleXZ(b.x,b.y,b.z,.29,1.7,null,true)
  g.pos.x=q.x;g.pos.z=q.z
  if(g.trailHome.at(-1).distanceTo(g.pos)>.25)g.trailHome.push(g.pos.clone())
 }
 g.facing=g.model.rotation.y=Math.atan2(p.position.x-g.pos.x,p.position.z-g.pos.z)
 if(!g.observedAt||r.voyage-g.observedAt>.26){g.observedAt=r.voyage;evidence(r,g)}
}
export function bodyHint(r){
 const p=r.p,g=r.drag
 if(g){
  const t=nearby(r)
  return 'Y  Drop   ·   '+(t?t.body?'Occupied':'Z  Hide '+name(t):'Move beside a bed or closet')+'   ·   '+Math.ceil(g.down)+'s'
 }
 if(r.nearBody?.down&&!r.nearBody.stashed&&!p.isHiding&&!r.changeTime)
  return 'Y  Drag guard'+(r.uniformTarget&&!r.uniformTarget.stripped?'   ·   Hold U  Take uniform':'')+'   ·   '+Math.ceil(r.nearBody.down)+'s'
}
export function dragPose(p){
 if(!p.dragging||!p.anim.model)return
 const pose=(name,x,z=0)=>p.anim.model.getObjectByName(name)?.rotation.set(x,0,z)
 pose('Spine',.26);pose('Chest',.18)
 for(const s of [-1,1]){pose('Arm'+s,.29,-s*.54);pose('Elbow'+s,-.27)}
}
export function residentCheck(r,a,dt){
 if(!r.cross.guards)return
 const n=a.n
 if(a.visit){
  const v=a.visit
  n.huntSpeed=0
  if(!follow(r,n,v.path,dt))return 'busy'
  if(v.back){
   a.visit=null
   return v.found
  }
  n.model.rotation.y=n.facing=Math.atan2(v.t.x-n.pos.x,v.t.z-n.pos.z)
  v.clock+=dt
  n.check=v;n.elapsedCheck=v.clock
  n.inspection=Math.max(0,Math.min(1,v.clock*1.8,(2.9-v.clock)*1.8))
  n.lean=n.inspection;n.pull=n.inspection
  if(v.clock>1.45&&!v.found&&v.t.body?.down){
   a.foundSpot=v.t.kind;v.found=v.t.body;uncover(r,v.found)
   r.audio?.playDiscoverySting?.('high');tell(r,n.name+' found a guard '+name(v.t)+' in '+a.code)
  }
  if(v.clock>=2.9){n.check=null;n.inspection=n.pull=n.lean=0;v.back=true;v.path=v.original.slice().reverse()}
  return 'busy'
 }
 for(const g of r.npcs.npcs){
  if(!g.down||g.reported||!uniform(g)||g.deck!==n.deck)continue
  const t=g.stashed
  if(t){
   if(t.room!==a.home.id)continue
   if(g.seenBy===n.id){a.foundSpot=t.kind;uncover(r,g);return g}
   if(!a.visitPlan||a.visitPlan.body!==g||a.visitPlan.time!==g.hiddenAt){
    a.visitPlan={body:g,time:g.hiddenAt,delay:2.3+Math.random()*2.5,kind:Math.random()<.5?'bed':'closet'}
   }
   const plan=a.visitPlan
   if(plan.done)continue
   if((plan.delay-=dt)>0){if(!r.p.isHiding&&r.p.currentRoom?.id===a.home.id)continue;return 'busy'}
   plan.done=true
   const choice=approaches(r,n,r.s.cabins.get(a.home.id)).find(q=>q.t.kind===plan.kind)
   if(!choice)continue
   a.visit={t:choice.t,original:choice.path,path:choice.path.slice(),clock:0}
   return 'busy'
  }
  if(roomAt(r,g)!==a.home.id||!r.clear(n.pos,g.pos,n.deck))continue
  if(g.seenBy===n.id)return g
  if(a.foundGuard!==g){a.foundGuard=g;a.notice=0}
  if((a.notice+=dt)>3.4)return g
 }
}

