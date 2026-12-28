import {THREE as T} from './three.js?v=20261223-wheel1'
import {tick,activity} from './Timetable.js?v=20261223-wheel1'
export {plan} from './Timetable.js?v=20261223-wheel1'
const V=(x,y,z)=>new T.Vector3(x,y,z)
const dist=(a,b)=>a.distanceTo(b)
export function departures(r,dt,keys){
 if(!r?.travel)return
 tick(r,dt)
 const p=r.p,b=p.position
 let nearest=null,range=8
 for(const a of r.travel){
  const d=dist(b,a.n.pos)
  if(d<range&&!a.n.down&&p.currentDeck===a.n.deck&&r.clear(b,a.n.pos)){nearest=a;range=d}
 }
 if(keys.KeyN&&!r.cycleKey){r.tracked=r.pinned?null:nearest;r.pinned=!!r.tracked}
 r.cycleKey=keys.KeyN
 if(!r.pinned&&(!r.tracked||dist(b,r.tracked.n.pos)>15||keys.KeyK||range<2))r.tracked=range<3?nearest:null
 const a=r.tracked
 if(!a){r.lastK=keys.KeyK;for(const o of r.travel)o.progress=0;return}
 const n=a.n,d=dist(b,n.pos),behind=(b.x-n.pos.x)*Math.sin(n.facing)+(b.z-n.pos.z)*Math.cos(n.facing)<-.28
 a.owned=r.i.keysHeld.has(a.key)
 a.inRange=d<1.95&&r.clear(b,n.pos)&&!n.down&&!p.isSeated&&!p.isHiding
 a.can=a.inRange&&behind&&!a.owned&&a.state==='walk'&&!p.isRunning&&!n.flight
 for(const other of r.travel)if(other!==a)other.progress=0
 if(a.can&&keys.KeyK){
  a.progress+=dt
  if(a.progress>=.85){
   r.i.keysHeld.add(a.key);a.stolen=a.owned=r.pinned=true;a.progress=0
   if(r.phase==='live')r.crime(8)
   r.audio?.playPickpocket?.(true);r.hud.showToast('Lifted '+a.code+' key · E to unlock')
  }
 }else a.progress=0
 if(keys.KeyK&&!r.lastK&&a.inRange&&!behind&&!a.owned&&a.state==='walk'&&r.phase==='live'){
  r.crime(20);r.audio?.playPickpocket?.(false);r.hud.showToast(n.name+' spotted your hand · Get behind them')
 }
 r.lastK=keys.KeyK
}
export function rising(n){
 if(n.standing==null)return
 const u=1-n.standing
 for(let side of [-1,1])for(let [name,x] of [['Thigh',-1.54],['Knee',1.46],['Arm',-.65],['Elbow',-.8]]){
  const bone=n.model.getObjectByName(name+side)
  if(bone)bone.rotation.x=bone.rotation.x*(1-u)+x*u
 }
}


export const register=document.createElement('dialog')
register.id='register'
document.body.append(register)
export function showRegister(r){
 document.exitPointerLock?.()
 register.innerHTML='<header><button>Close &nbsp; P</button><small>MERIDIAN &nbsp; / &nbsp; PASSENGER SERVICES</small><h2>Passenger register</h2>Choose a guest to follow. Press N to release the marker.</header><section></section>'
 register.querySelector('button').onclick=()=>register.close()
 const list=register.querySelector('section')
 for(const a of [...r.travel].sort((a,b)=>a.code.localeCompare(b.code))){
  const btn=document.createElement('button')
  const selected=r.pinned&&r.tracked===a
  btn.classList.toggle('chosen',!!selected)
  const next={home:a.code,air:'Deck walk',game:'Casino',meal:'Dinner'}[a.seq[a.index]]
  const action=a.at&&!a.reaction&&!a.n.down&&a.wait>0?' → '+next+' in '+Math.ceil(a.wait)+'s':''
  btn.innerHTML='<b>'+a.code+'</b><strong>'+a.n.name+(r.i.keysHeld.has(a.key)?' · Key':'')+'</strong><span>'+a.n.deck+' deck &nbsp; / &nbsp; '+activity(a)+action+'</span>'
  btn.onclick=()=>{r.tracked=selected?null:a;r.pinned=!selected;register.close()}
  list.append(btn)
 }
 register.showModal();list.scrollTop=0
}
const strip=document.createElement('div'),pin=document.createElement('div')
strip.id='tailStrip';pin.id='tailPin';strip.hidden=pin.hidden=true
document.body.append(strip,pin)
export function trailHUD(r,camera,hidden){
 const a=r?.tracked,p=r?.p
 pin.hidden=strip.hidden=true
 if(hidden||!r?.travel||!['live','story'].includes(r.phase)||p.isSeated||p.isHiding)return

 const b=p.position
 if(r.brawler&&!r.brawler.n.down){
  strip.hidden=false;strip.textContent=r.brawler.n.name+'   /   X   Counter now    ·    Back away    ·    Hits '+r.brawler.hits+' / 3'
  return
 }
 if(!a){
  const next=p.currentRoom?.id==='A.club'&&r.travel.filter(o=>o.n.casinoGuest&&o.wait>0).sort((a,b)=>a.wait-b.wait)[0]
  if(next||r.voyage<8){strip.hidden=false;strip.textContent=next?(next.n.name+' · Leaves in '+Math.ceil(next.wait)+'s   /   P Register'):'P Passenger register  ·  N Follow guest  ·  K Pickpocket'}
  return
 }
 const n=a.n,d=dist(b,n.pos),code=a.code,door=r.s.portalsById.get(a.id),opened=r.i.doorStates.get(a.id)
 const home=!a.reaction&&a.state==='home',showDoor=(a.owned||home)&&p.currentDeck===a.home.deck&&p.currentRoom?.id!==a.home.id
 const pos=showDoor?V(...door.pos):n.pos.clone()
 let text=n.deck+' deck · '+activity(a)+(a.at&&a.wait>0?' · '+Math.ceil(a.wait)+'s':'')
 if(a.inRange&&!a.owned&&!n.flight&&a.state==='walk')text=a.can?'Hold K   Lift key   '+Math.floor(a.progress/.85*100)+'%':'Step behind at walking pace'
 if(a.owned)text='Key held · E at '+code+' on '+a.home.deck+' deck'
 if(a.state==='unlock'&&!a.owned)text='Unlocking · Wait for the door'
 if(opened&&p.currentDeck===a.home.deck&&p.currentRoom?.id!==a.home.id)text='Slip in now · '+Math.max(0,Math.ceil(r.locks.get(a.id)||0))+'s'
 if(a.reaction)text=a.reaction+(a.coat?' · Outfit seen':'')
 if(n.down)text='Guest incapacitated'
 strip.hidden=false
 strip.textContent=n.name+'   /   '+code+'   ·   '+text+(r.pinned?'   /   N release':'   /   P register')
 if(!r.pinned&&d<3&&!a.owned)return
 pos.y+=showDoor?1.4:2.04
 const q=pos.project(camera),back=q.z>1,side=back?-Math.sign(q.x||1):q.x
 pin.hidden=false;pin.style.left=Math.max(9,Math.min(91,50+side*50))+'%';pin.style.top=Math.max(24,Math.min(65,back?50:50-50*q.y))+'%'
 pin.textContent=(side<-.83?'◀  ':side>.83?'▶  ':'◆  ')+(showDoor?code:n.name)+'   '+Math.round(showDoor?dist(V(...door.pos),b):d)+' m'
}

