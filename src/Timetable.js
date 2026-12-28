import {watchRooms,postWatch} from './Owners.js?v=20261223-wheel1'
import {atlas} from './Lanes.js?v=20261223-wheel1'
import {THREE as T} from './three.js?v=20261223-wheel1'
import {flight,walk} from './Social.js?v=20261223-wheel1'
const decks=['F','E','D','C','B','A'],links=['stair.crew.FE','stair.crew.ED','stair.grand','stair.grand.CB','stair.grand.BA']
const names='Ada Hugo Miles Agnes Lionel Elsie George Violet Arthur Beatrice Henry Olive Nora Oscar Faye Cecil Evelyn Edith Albert Lily Alice Theo Ruth Louis Walter Anne Frank Eva Leonora Roy Lydia Archie Mabel Charlie Emily Simon May Francis Helen Cyril Stella Eric Max Willa Marie Jack Alma Joseph Pauline'.split(' ')
const dist=(a,b)=>a.distanceTo(b)
const stop=id=>atlas.stops[id]
const vec=(d,[x,z])=>new T.Vector3(x,3.6*(decks.indexOf(d)-2),z)
const at=(p)=>vec(p.deck,p.seat||p.bed||p.lane.at(-1))
const dining={18:'010',19:'013',26:'070',27:'073',28:'130',29:'133'}
const seats=Object.keys(atlas.stops).filter(k=>k.startsWith('meal')&&!['meal011','meal071','meal131'].includes(k)&&!Object.values(dining).includes(k.slice(4)))
const social=Object.values(atlas.stops).filter(o=>o.id.startsWith('bar')||o.id.startsWith('game'))
const airs=Object.values(atlas.stops).filter(o=>o.id.startsWith('air'))
const title=o=>o.bed?'Cabin':o.id.startsWith('meal')?'Dinner':o.id.startsWith('air')?'Promenade':o.id.startsWith('gallery')?'Gallery':o.id.startsWith('bar')?'Club bar':['Roulette','Blackjack','Poker','Private poker'][+o.id[4]]
function assign(r,a,o){
 const n=a.n
 a.visitPlan=null;a.foundGuard=null;a.look=0;a.checked=false;a.noise=0;a.at=o;a.to=null;a.state=o.bed?'home':o.seat?'table':'rest'
 n.seated=!!o.seat;n.casinoGuest=o.id.startsWith('game');n.model.rotation.y=n.facing=o.angle??(o.sign*Math.PI/2);n.huntSpeed=0
 if(n.casinoGuest){
  const t=r.salon[+o.id[4]],j=o.id.endsWith('R')?1:0
  t.guests[j]=n;t.names[j]=n.name
 }
 if(o.id.startsWith('meal')){
  const t=r.cross?.tables.find(t=>t.group===o.id.slice(4,6))
  if(t&&!t.guests.includes(n))t.guests.push(n)
 }
 a.visits[title(o)]=(a.visits[title(o)]||0)+1
 a.wait=(o.bed?23:o.id.startsWith('game')?58:o.seat?42:13)+Math.random()*16
}
export function plan(r){
 const cast=r.npcs.npcs.filter(n=>n.role==='passenger')
 const rooms=atlas.rooms.filter(q=>!/^C\.cabin/.test(q.id)).sort((a,b)=>a.lane.length-b.lane.length)
 const pools=Object.fromEntries(decks.map(k=>[k,rooms.filter(o=>o.deck===k)]))
 const avail=seats.slice(),counts={},startGames=new Map(),taken=new Set()
 for(let i=0;i<4;i++)for(let j=0;j<2;j++)startGames.set(r.salon[i].guests[j],'game'+i+(j?'R':'L'))
 r.travel=[];r.pinned=false;r.tracked=null;r.voyage=0;r.roll=0
 r.laneCache=new Map();r.lanes=new Map();r.locks=new Map()
 for(const [j,n] of cast.entries()){
  const game=startGames.get(n),owner=game?.endsWith('R')
  const home=owner?atlas.rooms.find(o=>o.id==='C.cabin0'+(+game[4]+1)):pools['BCDEF'[r.roll++%5]].shift()
  if(!home)throw Error('No cabin for passenger '+n.id)
  const d=home.deck,code=home.id==='B.cabin05'?'B05':owner?'C0'+(+game[4]+1):r.s.roomsById.get(home.id).cabinNo||d+String(counts[d]=(counts[d]||5)+1).padStart(2,'0')
  // 120 people aboard means more passengers than dinner seats: once the seats run out, share them in turn.
  const meal=stop('meal'+(dining[n.id]||(avail.shift()||seats[j%seats.length]).slice(4)))
  n.name=game?n.name:names[j];n.isStaticCrowd=true;n.party=null;n.flight=n.transit=null
  const a={n,home,code,id:home.door,key:home.key,meal,progress:0,visits:{},pace:1.23+Math.random()*.35,seq:j%2?['meal','home','air','game','home']:['air','meal','game','home'],index:0}
  let o=game?stop(game):dining[n.id]?meal:n===r.quarry?stop('gallery1'):j%5===0?airs[Math.floor(j/5)]:j%5===1?stop('bar'+(j%7+1)):j%5===2?meal:home
  if(taken.has(o))o=home
  taken.add(o)
  n.deck=o.deck;n.pos.copy(at(o));n.resident=a
  r.travel.push(a);assign(r,a,o)
  a.index=(a.seq.indexOf(o===meal?'meal':o===home?'home':o.id.startsWith('air')?'air':'game')+1)%a.seq.length
  a.wait=game?game.endsWith('R')?13+40*(+game[4]):88+34*(+game[4]):dining[n.id]?65+j*2:n===r.quarry?80:4+Math.random()*46
  if(game)a.index=a.seq.indexOf('home')
  if(n===r.quarry)a.index=a.seq.indexOf('meal')
  r.s.roomsById.get(home.id).name=code+' · '+n.name
 }
 postWatch(r)
 r.publicDoors=Object.fromEntries(decks.map(k=>[k,(r.s.portalsByDeck.get(k)||[]).filter(o=>o.leaf&&!o.locked)]))
}
function vacant(r,o){return !r.travel.some(a=>a.at===o||a.to===o)}
function destination(r,a){
 const k=a.seq[a.index%a.seq.length]
 if(k==='home')return a.home
 if(k==='meal')return a.meal
 const free=(k==='air'?airs:social).filter(o=>vacant(r,o))
 const games=free.filter(o=>o.id.startsWith('game'))
 const options=games.length?games:free
 return options[Math.floor(Math.random()*options.length)]
}
// Keep opposite traffic on separate sides of long, unobstructed runs.
function passingLanes(r,route){
 const out=[]
 for(let j=0;j<route.length;j++){
  const a=route[j-1]?.p,b=route[j].p
  if(a&&b&&!route[j].door&&!route[j-1].door&&a.distanceTo(b)>4.5){
   const key=[...a.toArray(),...b.toArray()].join('/')
   if(!r.laneCache.has(key)){
    const dir=b.clone().sub(a).normalize(),side=new T.Vector3(dir.z,0,-dir.x).multiplyScalar(.34)
    const u=a.clone().add(dir).add(side),v=b.clone().sub(dir).add(side)
    const pts=[a,u,v,b]
    let clear=true
    for(let m=1;m<4&&clear;m++){
     const count=Math.ceil(pts[m-1].distanceTo(pts[m])/.15)
     for(let k=0;k<=count;k++){
      const p=pts[m-1].clone().lerp(pts[m],k/count)
      const q=r.c.resolveCapsuleXZ(p.x,p.y,p.z,.30,1.7,null,true)
      if(Math.hypot(q.x-p.x,q.z-p.z)>.001){clear=false;break}
     }
    }
    r.laneCache.set(key,clear?[{p:u},{p:v}]:[])
   }
   out.push(...r.laneCache.get(key))
  }
  out.push(route[j])
 }
 return out
}
function pace(r,a,speed){
 const n=a.n,x=Math.sin(n.facing),z=Math.cos(n.facing)
 for(const other of r.travel){
  if(other===a||other.state!=='walk'||other.n.deck!==n.deck)continue
  const b=other.n,dx=b.pos.x-n.pos.x,dz=b.pos.z-n.pos.z
  if(dx*dx+dz*dz>1.55||Math.abs(dx*z-dz*x)>.48||Math.cos(b.facing-n.facing)<.84)continue
  const ahead=x*dx+z*dz
  if(ahead>.03)speed=Math.min(speed,Math.max(.36,(ahead-.4)*2.9))
 }
 return speed
}
function trip(r,a,to){
 const n=a.n,from=a.at,route=[]
 const push=(deck,points)=>{for(let p of points)route.push({p:vec(deck,p)})}
 let d=decks.indexOf(from.deck),end=decks.indexOf(to.deck)
 push(from.deck,[...from.lane].reverse())
 if(from.bed)route[0].door=a.id
 while(d!==end){
  const up=d<end,id=links[up?d:d-1],s=r.c.stairs.find(st=>st.id===id)
  push(decks[d],atlas.links[decks[d]+id])
  route.push({s,up});d+=up?1:-1
  push(decks[d],[...atlas.links[decks[d]+id]].reverse())
 }
 push(to.deck,to.lane)
 if(to.bed)route.push({p:at(to),door:a.id,unlock:true})
 // Omit the shared part of two routes on the same deck.
 if(from.deck===to.deck){
  let k=0
  while(k+1<Math.min(from.lane.length,to.lane.length)&&from.lane[k+1][0]===to.lane[k+1][0]&&from.lane[k+1][1]===to.lane[k+1][1])k++
  route.splice(from.lane.length-1-k,2*k+1)
 }
 a.to=to;a.path=passingLanes(r,route);a.step=0;a.wait=0;a.start=a.at;a.at=null
 a.state=from.seat?'rise':'walk';a.shift=0
 if(n.casinoGuest&&to.bed&&r.p.currentRoom?.id==='A.club'){
  if(!r.pinned)r.tracked=a
  r.hud.showToast(n.name+' is leaving for '+a.code+' · Follow through the stern door')
 }
 n.seated=false;n.casinoGuest=false
 if(from.id.startsWith('game'))r.salon[+from.id[4]].guests[from.id.endsWith('R')?1:0]=null
 if(from.id.startsWith('meal'))for(const t of r.cross?.tables||[])t.guests=t.guests.filter(m=>m!==n)
}
function open(r,id){
 if(!r.s.doorVisuals.has(id)){
  const deck=r.s.portalsById.get(id).deck
  if(!r.lanes.has(deck))r.lanes.set(deck,r.s.prepare([deck]).finally(()=>r.lanes.delete(deck)))
  return false
 }
 if(!r.i.doorStates.get(id))r.i.setDoorOpen(id,true,true)
 return r.s.doorVisuals.get(id)?.angle===1
}
function turn(n,h,dt){n.model.rotation.y=n.facing+=Math.atan2(Math.sin(h-n.facing),Math.cos(h-n.facing))*Math.min(1,10*dt)}
function move(r,a,dt){
 const n=a.n,p=n.pos
 if(n.down)return
 n.huntSpeed=0
 if(a.at){
  a.wait-=dt
  if(a.wait>0)return
  if(r.cross?.conversation?.guests?.includes(n)||r.cross?.chair?.guests?.includes(n)&&r.cross.chair.guests.filter(Boolean).length<2)return
  if(n.casinoGuest){
   const t=r.salon[+a.at.id[4]]
   if(t.guests.filter(Boolean).length===1&&(r.p.isSeated&&r.guestSeat===t||a.wait>-55&&a.at.id.endsWith('L')))return
  }
  const dest=destination(r,a)
  if(!dest){a.wait=3;return}
  a.index=(a.index+1)%a.seq.length
  trip(r,a,dest)
 }
 if(a.state==='rise'||a.state==='sit'){
  const rise=a.state==='rise',seat=rise?a.start:a.to
  a.shift=Math.min(1,a.shift+dt/.94)
  const u=rise?a.shift:1-a.shift
  n.standing=u
  p.lerpVectors(at(seat),vec(seat.deck,seat.lane.at(-1)),u*u*(3-2*u))
  turn(n,seat.angle+(rise?Math.PI:0),dt)
  if(a.shift>=1){n.standing=null;if(rise)a.state='walk';else assign(r,a,a.to)}
  return
 }
 if(a.wait>0){a.wait-=dt;return}
 const step=a.path[a.step]
 if(!step){
  if(a.to.seat){a.state='sit';a.shift=0}else assign(r,a,a.to)
  return
 }
 if(step.s){
  if(!n.flight)flight(n,step.s,step.up)
  walk(r,n,n.flight.end,dt,pace(r,a,1.42))
  if(!n.flight)a.step++
  return
 }
 if(step.unlock&&a.state!=='unlock'){
  a.state='unlock';a.wait=1.8;n.facing=n.model.rotation.y=a.home.sign*Math.PI/2;return
 }
 if(step.unlock&&a.stolen&&!r.i.doorStates.get(a.id)){
  if(r.p.currentDeck===n.deck&&dist(r.p.position,p)<9)r.hud.showToast(n.name+' is looking for a missing key')
  a.at=a.home;a.state='lost';a.wait=4;a.stolen=false
  const fake={...a.home,bed:null}
  a.to=null;a.at=fake;a.at.angle=n.facing
  if(a.seq[a.index]==='home')a.index=(a.index+1)%a.seq.length
  return
 }
 if(step.door){
  if(!open(r,step.door))return
  if(!step.opened){r.locks.set(step.door,step.unlock?5.8:3.8);step.opened=true}
 }
 for(const o of r.publicDoors[n.deck]||[]){
  const dx=o.pos[0]-p.x,dz=o.pos[2]-p.z
  if(dx*dx+dz*dz>2.8||dx*(step.p.x-p.x)+dz*(step.p.z-p.z)<0)continue
  if(!open(r,o.id))return
 }
 const old=n.facing
 walk(r,n,step.p,dt,pace(r,a,a.pace))
 if(n.huntSpeed>.02){const f=n.facing;n.facing=old;turn(n,f,dt)}
 if(dist(p,step.p)<.042){a.step++;a.state='walk'}
}
export function tick(r,dt){
 r.voyage+=dt
 for(const [id,left] of r.locks){
  if(left>0)r.locks.set(id,left-dt)
  else if(!r.i.doorStates.get(id)||r.i.setDoorOpen(id,false,true))r.locks.delete(id)
 }
 watchRooms(r,dt,open)
 for(const a of r.travel)if(!a.reaction&&!a.visit)move(r,a,dt)
}
export function activity(a){
 if(a.n.down)return 'Unconscious'
 if(a.visit)return 'Checking '+a.visit.t.kind
 if(a.reaction)return a.reaction
 if(a.state==='lost')return 'Searching for key'
 if(a.state==='unlock')return 'Unlocking '+a.code
 if(a.n.flight)return 'Stairs to '+a.n.flight.to
 return a.to?'To '+title(a.to):title(a.at)
}
