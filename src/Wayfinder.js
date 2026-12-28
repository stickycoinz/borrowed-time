import {bonusFor} from './Salon.js?v=20261223-wheel1'
import {THREE as T} from './three.js?v=20261223-wheel1'
const v=(...a)=>new T.Vector3(...a)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function cabinDoor(r,o){
 return r.s.cabins?.has(o.b)||r.s.cabins?.has(o.a)
}
export function canEnter(r,o){
 return (r.p.currentRoom?.id===o.b&&cabinDoor(r,o))||!o.locked||r.i.keysHeld.has(o.key||o.id)||o.roles?.includes(r.p.role)||r.p.role==='officer'||r.i.doorStates.get(o.id)
}
export function nearestDoor(r){
 const p=r.p,b=p.position
 let best=null,min=2.04
 for(const o of r.s.portalsByDeck.get(p.currentDeck)||[]){
  if(!o.specie&&!cabinDoor(r,o))continue
  const t=v(...o.pos),d=dist(t,b)
  if(d>=min||r.c.sight(p.currentDeck,{x:b.x,y:b.y+1.3,z:b.z},{x:t.x,y:t.y+1.3,z:t.z},.01,o)<.99)continue
  min=d;best=o
 }
 return best
}
export function prizeValue(r,m){
 const t=r.cross.tables.find(t=>m.room==='C.cabin'+t.cabin&&t.stage==='accepted')
 return m.value+(bonusFor(m)?.bonus||0)+(t?Math.round([850,1050,1250][t.i]*(t.inside?1.5:1)):0)
}
export function route(r){
 const p=r.p,b=p.position,s=r.s,i=r.i,deck=p.currentDeck,room=s.cabins.get(p.currentRoom?.id)
 const next=(stage,name,text,pos,action)=>{
  const d=Math.round(dist(b,pos))
  r.objective={deck,text:text+'   ·   '+d+' m',pos:pos.toArray()}
  r.guide={stage,name,text,pos,d}
  if(action&&!p.isHiding&&!r.blending&&!r.cross.active&&!r.catchTime&&!r.cross.detain&&!r.cross.aim)r.prompt=action
 }
 if(r.tracked&&r.pinned&&!r.secured&&!room&&deck!=='Lower'){r.guide=null;r.objective={deck,text:'Follow '+r.tracked.n.name+' · '+r.tracked.code,pos:r.tracked.n.pos.toArray()};return}
 if(deck==='Lower'&&(r.cargo||b.z>18&&b.z<=40)){
  const inside=p.currentRoom?.id,hold='Lower.aft3stbd',vault='Lower.aft2stbd',gate=s.portalsById.get(vault+'.door'),pick=i.nearestPrompt
  const action=pick?.marker?.specie?'E   Take '+pick.marker.label+'   +£'+pick.marker.value:pick?.portal&&!r.action?'E   '+pick.label:null
  if(!r.secured&&inside===hold){
   const unlocked=canEnter(r,gate)
   return next('01  /  LOADING HOLD','Specie Room',i.doorStates.get(gate.id)?'Walk through the round door':unlocked?'Press E at the vault':'Go around the desk · Hold F at the wheel',v(...gate.pos).add(v(0,1.45,0)),r.door===gate&&!unlocked?'Hold F   Crack vault':action)
  }
  if(!r.secured&&inside===vault)return next('02  /  TAKE THE JEWELS','Midnight Star','Press E at the appraisal table',v(5.46,-9.65,23.9),action)
  if(r.secured&&inside===vault)return next('03  /  GET OUT','Vault door','Return to the loading hold',v(...gate.pos).add(v(0,1.45,0)),action)
  if(inside===hold||!r.secured)return next('03  /  LOADING HOLD','Cargo door',r.secured?'Leave through the side door':'Enter opposite the cargo stairs',v(.06,-9.4,35),action)
  if(inside==='Lower.staircargo')return next('04  /  ESCAPE','Cargo stairs','Go up to F',v(-9.88,-9.4,38.2),action)
  if(b.z>29)return next('04  /  ESCAPE','Cargo stairs','Cross the corridor to the stairs',v(-2.06,-9.4,39.075),action)
 }
 if(room){
  const items=room.items.filter(m=>!i.lootCollected.has(m.id)).sort((a,b)=>b.value-a.value)
  const door=s.portalsByDeck.get(deck).find(o=>[o.a,o.b].includes(room.room.id))
  if(items.length&&!r.secured){
   const m=items[0],pos=v(...m.pos),name=m.label+'  £'+prizeValue(r,m)
   pos.y+=.48
   const pick=i.nearestPrompt?.marker
   return next('03  /  TAKE THE JEWELS',name,'Find the open cases',pos,pick?.jewel?'E   Take '+pick.label+'   +£'+prizeValue(r,pick):'Walk up to the open cases')
  }
  if(door)return next('04  /  LEAVE THE CABIN','Cabin door',r.secured?'Get out with the haul':'Find another cabin',v(...door.pos).add(v(0,1.5,0)),i.nearestPrompt?.marker?.jewel?'E   Take extra loot · '+i.nearestPrompt.marker.label:'Return to the hallway')
 }
 if(r.secured&&(deck==='C'||deck==='Boat')){
  const door=s.portalsById.get('C.aft1corr.core')
  if(deck==='C'&&b.z<11.5&&door&&!i.doorStates.get(door.id))return next('05  /  ESCAPE','Aft passage','Open the aft door',v(...door.pos).add(v(0,1.45,0)),b.z>9?'E   Open the aft door':'Head down the gallery towards the stern')
  const pt=deck==='C'?v(-1,3.6,12.65):v(-3.6,14.4,9.45)
  return next('05  /  ESCAPE','Extraction','Reach the signal',pt.clone().add(v(0,1.3,0)),dist(b,pt)>1.35?'Move to the signal · Hold F to escape':null)
 }
 const local=r.door
 if(deck==='C'&&p.activeStair&&b.y<3.55)return next('01  /  REACH C DECK','C landing','Finish climbing',v(-3.6,4.6,-3.7),'Keep walking up the stairs')
 if(deck==='C'||local&&!r.secured){
  const lead=r.salon?.find(t=>t.state==='active')||r.cross.tables.find(t=>t.stage==='accepted')
  const target=lead&&deck==='C'?s.portalsById.get('C.door'+lead.cabin):local||s.portalsById.get('C.door'+(lead?.cabin||'01'))
  const pos=v(...target.pos),near=dist(b,pos)<2.04
  const open=i.doorStates.get(target.id),allowed=canEnter(r,target)
  const label=s.roomsById.get(s.cabins.has(target.b)?target.b:target.a)?.name||'Cabin'
  const instruction=open?'Walk through the opening':allowed?'E   Open '+label:'Hold F   Pick lock   ·   '+(r.witnesses.length?'Watched · G to distract':'Clear')
  return next('02  /  BREAK IN',label,near?(open?'Enter the cabin':allowed?'E to open':'Hold F to pick lock'):'Approach '+label,pos.add(v(0,1.75,0)),near?instruction:'Approach the marked door · Any passenger cabin holds jewelry')
 }
 if(deck==='D'){
  if(p.activeStair||Math.abs(b.x+3.6)<1.22&&b.z<4.85&&b.z>2.9)return next('01  /  GO UP ONE DECK','C deck','Walk up the red stairs',v(-3.6,4.6,-3.7),'Walk up the stairs toward the bow')
  return next('01  /  REACH C DECK','Grand staircase','Go to the foot of the stairs',v(-3.6,1,3.85),'Follow the gold marker · Or sit with L and ask for a key with T')
 }
 if(p.activeStair&&deck==='C')return
 const up=b.y<3.6,x=b.y<0?-8.2:-3.6
 next('01  /  REACH C DECK','Staircase',up?'Go upstairs to C':'Go downstairs to C',v(x,b.y+1.1,up?3.9:-3.9),'Reach C deck or rob a nearby cabin')
}
export function drawRoute(r,camera){
 const box=document.getElementById('routeCard'),pin=document.getElementById('routePin'),g=r.guide
 box.hidden=pin.hidden=!g
 if(!g)return
 const p=g.pos.clone().project(camera),behind=p.z>1
 const x=behind?(p.x>0?-1:1):p.x,y=behind?0:p.y
 const side=x<-.85?'◀  ':x>.85?'▶  ':'◆  '
 
 const left=Math.max(12,Math.min(88,50+50*x)),top=Math.max(24,Math.min(68,50-50*y))
 pin.style.left=left+'%';pin.style.top=top+'%'
 pin.textContent=side+(g.d<2?'':g.name+'   '+g.d+' m')
 pin.hidden=g.d<1.85||!!r.i.nearestPrompt?.marker?.jewel||!!r.cross.active||r.p.isHiding||!!r.cross.conversation
 box.querySelector('small').textContent=g.stage
 box.querySelector('strong').textContent=g.name
 box.querySelector('div').textContent=g.text+'   ·   '+g.d+' m'
 box.querySelector('i').style.width=Math.min(100,(r.cross.proceeds||0)/7)+'%'
}
