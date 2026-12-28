import {THREE as T} from './three.js?v=20261223-wheel1'
import {walk,sees} from './Social.js?v=20261223-wheel1'

export function furniture(room,cols){
 const spots=[]
 for(const [kind,re] of [['bed',/Berth|Suite bed$/],['closet',/Armoire|Suite wardrobe/]]){
  const c=cols.find(o=>re.test(o.id))
  if(!c)continue
  const [x,,z]=c.center,[w,,d]=c.size
  const mid=room.polygon.reduce((m,q)=>[m[0]+q[0]/room.polygon.length,m[1]+q[1]/room.polygon.length],[0,0])
  const front=w>d?(mid[1]>z?0:Math.PI):(mid[0]>x?Math.PI/2:-Math.PI/2)
  spots.push({kind,front,height:c.size[1],room:room.id,x,z,w:w/2,d:d/2,label:kind==='bed'?'Under the bed':'Inside the closet'})
 }
 return spots
}
function edge(b,t){
 return Math.hypot(Math.max(0,Math.abs(b.x-t.x)-t.w),Math.max(0,Math.abs(b.z-t.z)-t.d))
}
export function nearby(r){
 const p=r.p,rec=r.s.cabins.get(p.currentRoom?.id)
 if(!rec||p.isHiding||p.activeStair||p.inLift||p.isSeated)return
 let range=1.24,choice
 for(const t of rec.spots){
  const d=edge(p.position,t)
  if(d>=range)continue
  const x=T.MathUtils.clamp(p.position.x,t.x-t.w,t.x+t.w),z=T.MathUtils.clamp(p.position.z,t.z-t.d,t.z+t.d)
  const lip=new T.Vector3(x,p.position.y,z).lerp(p.position,.22)
  if(!r.clear(p.position,lip))continue
  choice=t;range=d
 }
 return choice
}
export function conceal(r,t){
 if(t.body){r.hud.showToast('A guard is already hidden here');return false}
 const p=r.p,b=p.position
 if(r.voyage<(r.exposedUntil||0)||r.cross?.detain>0){r.hud.showToast('Break away from security first');return false}
 const a=r.travel.find(o=>o.home.id===t.room),g=r.posts[p.currentDeck]
 if(g&&g.caseOwner?.home.id===t.room&&!g.down&&r.clear(g.pos,b)&&(sees(r,g,6)||g.pos.distanceTo(b)<2)){
  r.cross.report();r.hud.showToast('The officer saw you move · Break sight first');return false
 }
 if(a&&!a.n.down&&a.n.deck===p.currentDeck&&r.clear(a.n.pos,b)&&(sees(r,a.n,5)||a.n.pos.distanceTo(b)<1.5)){
  a.tip=t.kind;a.tipTime=r.voyage;a.spottedCoat=p.anim.currentSpec.id
 }
 tuckIn(r,t,a)
 r.alert=0;r.last=null;r.route=[]
 return true
}
// Put the player inside: where the view sits, which way it faces, and where they step out again.
export function tuckIn(r,t,a){
 const p=r.p,b=p.position
 const x=T.MathUtils.clamp(b.x,t.x-t.w,t.x+t.w),z=T.MathUtils.clamp(b.z,t.z-t.d,t.z+t.d)
 const out=new T.Vector3(b.x-x,0,b.z-z).normalize()
 const eye=new T.Vector3(x,b.y+(t.kind==='bed'?.155:1.47),z).addScaledVector(out,.09)
 const room=r.s.cabins.get(t.room),toward=room.center.clone()
 if(a)toward.lerp(new T.Vector3(a.home.bed[0],b.y,a.home.bed[1]),t.kind==='bed'?.74:.2)
 const normal=Math.atan2(-out.x,-out.z),target=Math.atan2(eye.x-toward.x,eye.z-toward.z)
 const diff=Math.atan2(Math.sin(target-normal),Math.cos(target-normal))
 p.shelter={spot:t,eye,normal,yaw:normal+T.MathUtils.clamp(diff,-1.27,1.27),exit:b.clone()}
 if(t.kind==='closet'&&t.parts){
  const h=p.shelter,depth=Math.min(t.w,t.d)-.18
  h.eye.set(t.x+Math.sin(t.front)*depth,b.y+1.39,t.z+Math.cos(t.front)*depth)
  h.yaw=h.normal=t.front+Math.PI
 }
 p.setHiding(true)
 b.set(t.x,b.y,t.z)
 r.audio?.playDoor(false)
}
export function peek(cam,p){
 const h=p.shelter
 if(h!==cam.hideView){
  const shade=document.getElementById('peekShade')
  if(!h){cam.snapTo(p.position,cam.oldYaw);cam.pitch=cam.oldPitch;shade.hidden=true}
  else{
   cam.oldYaw=cam.yaw;cam.oldPitch=cam.pitch
   cam.yaw=h.yaw;cam.pitch=h.spot.kind==='bed'?-.13:0;cam.freeLookYawOffset=0
   shade.className=h.spot.kind;shade.hidden=false
  }
  cam.hideView=h
 }
 if(!h)return false
 if(h.spot.kind==='closet'&&h.spot.parts)document.getElementById('peekShade').style.opacity=String(1-(h.spot.swing||0)*.95)
 else document.getElementById('peekShade').style.opacity='1'
 const bed=h.spot.kind==='bed'
 const range=bed?1.44:.2+1.12*(h.spot.swing||0)
 cam.yaw=T.MathUtils.clamp(cam.yaw,h.normal-range,h.normal+range)
 const g=h.watch
 if(g&&g.inspection){
  const dx=g.pos.x-h.eye.x,dz=g.pos.z-h.eye.z
  const angle=Math.atan2(-dx,-dz)-cam.yaw
  cam.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*.19
  cam.pitch+=((bed?-.28:.04)-cam.pitch)*.14
 }
 cam.pitch=T.MathUtils.clamp(cam.pitch,bed?-.34:-.48,bed?.075:.63)
 cam.camera.position.copy(h.eye)
 cam.camera.lookAt(h.eye.x-Math.sin(cam.yaw),h.eye.y-Math.tan(cam.pitch),h.eye.z-Math.cos(cam.yaw))
 return true
}

// Search the walkable part of the room for a spot beside each piece of furniture.
export function approaches(r,g,rec){
 const origin=g.pos.clone(),q=[{p:origin,i:0,j:0}],visited=new Set(['0,0'])
 const xs=rec.room.polygon.map(v=>v[0]),zs=rec.room.polygon.map(v=>v[1])
 const left=Math.min(...xs)+.31,right=Math.max(...xs)-.31,low=Math.min(...zs)+.31,high=Math.max(...zs)-.31
 for(let k=0;k<q.length;k++){
  const from=q[k]
  for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const i=from.i+di,j=from.j+dj,key=i+','+j
   if(visited.has(key))continue
   visited.add(key)
   const x=origin.x+.2*i,z=origin.z+.2*j
   if(x<left||x>right||z<low||z>high)continue
   const fix=r.c.resolveCapsuleXZ(x,origin.y,z,.305,1.7,null,true)
   if(Math.hypot(fix.x-x,fix.z-z)>.002)continue
   q.push({i,j,p:new T.Vector3(x,origin.y,z),from})
  }
 }
 return rec.spots.map(t=>{
  let best,score=Infinity
  for(const item of q){
   const b=item.p,cost=Math.hypot(b.x-t.x-Math.sin(t.front)*(Math.min(t.w,t.d)+(t.kind==='bed'?.99:.8)),b.z-t.z-Math.cos(t.front)*(Math.min(t.w,t.d)+(t.kind==='bed'?.99:.8)))
   if(cost<score){best=item;score=cost}
  }
  const path=[]
  for(let u=best;u;u=u.from)path.unshift(u.p)
  return {t,path}
 })
}
export function beginSearch(r,g,a){
 const rec=r.s.cabins.get(a.home.id)
 const options=approaches(r,g,rec)
 const tip=a.tip&&r.voyage-a.tipTime<100?a.tip:null
 if(tip)options.sort((x,y)=>Number(y.t.kind===tip)-Number(x.t.kind===tip))
 else if(Math.random()<.5)options.reverse()
 g.plan=options.slice(0,g.thorough?2:1)
 g.pull=g.lean=0;g.check=null;g.back=null;g.pause=1.3;g.inspection=0;g.checked=[]
 a.tip=null
}
export function follow(r,g,list,dt){
 while(list.length&&list[0].distanceTo(g.pos)<.062)list.shift()
 if(!list.length)return true
 walk(r,g,list[0],dt,1.54)
 return false
}
export function inspect(r,g,a,dt){
 const p=r.p
 g.huntSpeed=0
 if(!p.isHiding&&p.currentRoom?.id===a.home.id&&r.clear(g.pos,p.position,g.deck)){
  g.model.rotation.y=g.facing=Math.atan2(p.position.x-g.pos.x,p.position.z-g.pos.z)
  if(g.pos.distanceTo(p.position)>1.16)walk(r,g,p.position,dt,1.94)
  g.inspection=g.pull=g.lean=0;g.thorough=true;g.restart=true
  return false
 }
 if(g.restart){
  g.restart=false;beginSearch(r,g,a)
  // Return to the entry line after a pursuit.
  const home=new T.Vector3(a.home.bed[0],g.pos.y,a.home.bed[1])
  g.rejoin=r.path(g.pos,home,g.deck).map(p=>new T.Vector3(p.x,g.pos.y,p.z))
  g.rejoin.push(home)
 }
 if(g.pause>0){g.pause-=dt;return false}
 if(g.back){
  if(follow(r,g,g.back,dt))g.back=null
  return false
 }
 if(!g.check){
  if(!g.plan.length){
   if(g.rejoin){if(!follow(r,g,g.rejoin,dt))return false;g.rejoin=null}
   if(p.shelter?.spot.room===a.home.id)r.hud.showToast('Search over · Stay quiet until the officer leaves')
   return true
  }
  g.check=g.plan.shift();g.steps=g.check.path.slice();g.elapsedCheck=0
 }
 const t=g.check.t
 if(!follow(r,g,g.steps,dt))return false
 g.model.rotation.y=g.facing=Math.atan2(t.x-g.pos.x,t.z-g.pos.z)
 const bed=t.kind==='bed',end=bed?4.75:4.25
 const s=g.elapsedCheck+=dt
 const smooth=x=>{x=Math.min(1,Math.max(x,0));return x*x*(3-2*x)}
 const beat=(a,b,c,d)=>smooth((s-a)/(b-a))*smooth((d-s)/(d-c))
 g.inspection=beat(0,bed?.97:.54,end-(bed?.92:.58),end)
 g.lean=bed?beat(.69,1.76,3.12,3.95):beat(1.1,1.75,2.68,3.24)
 g.pull=bed?0:beat(.46,1.41,2.76,3.84)
 if(p.shelter?.spot===t){
  const h=p.shelter
  h.watch=g
  const target=Math.atan2(h.eye.x-g.pos.x,h.eye.z-g.pos.z)
  const diff=target-g.facing
  g.model.rotation.y=g.facing+=Math.atan2(Math.sin(diff),Math.cos(diff))*g.inspection*(bed?.76:1)
 }
 if(!bed&&p.currentDeck===g.deck&&p.position.distanceTo(g.pos)<7){
  if(s>=.48&&s-dt<.48)r.audio.playDoor(true)
  if(s>=3.76&&s-dt<3.76)r.audio.playDoor(false)
 }
 if(s>=(bed?3.06:2.7)&&p.shelter?.spot===t){
  p.setHiding(false);r.exposedUntil=r.voyage+4
  r.blending=false;r.heat=Math.max(74,r.heat);r.cross.report()
  r.audio?.playDiscoverySting?.('high');r.hud.showToast('Found '+(t.kind==='bed'?'under the bed':'inside the closet')+' · Run!')
  g.checked.push(t.kind)
  g.inspection=0;g.check=null
  return false
 }
 if(s<end)return false
 if(t.body){
  const found=t.body;if(found.dropPoint)found.pos.copy(found.dropPoint);found.dropPoint=null;t.body=null;found.stashed=null;found.reported=true
  found.down=Math.min(found.down,18)
  r.audio?.playDiscoverySting?.('high');r.hud.showToast('Security found an unconscious guard in '+a.code)
  g.thorough=true
 }
 g.inspection=0
 g.checked.push(t.kind)
 g.back=g.check.path.slice().reverse();g.check=null
 return false
}
