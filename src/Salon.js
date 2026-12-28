import {THREE as T} from './three.js?v=20261223-wheel1'
import {plan} from './Departures.js?v=20261223-wheel1'
import {sit} from './Sit.js?v=20261223-wheel1'
import {Draw} from './Draw.js?v=20261223-wheel1'
import {blackjack,spin,total} from './Meridian.js?v=20261223-wheel1'
import {phase,cover} from './HeistTalk.js?v=20261223-wheel1'
export const list=[
 ['Roulette',-2.45,37.95,39.19,39.19,'Rose','Felix','Loaded wheel','The croupier paid me in brass. His real stake is in C01. Take a jewel from his desk. I have his key.',750],
 ['Blackjack',2.52,37.8,39.31,38.88,'Vera','James','The wedding gift','My husband pawned my wedding gift to cover his losses. Take a desk jewel in C02 before he returns.',950],
 ['Draw poker',2.46,33.52,35.03,34.6,'Clara','Edwin','The riverboat debt','My cousin bought his seat with my inheritance. Take the jewels from his desk in C03. I can get you in.',1250],
 ['Private poker',-2.82,33.51,35.02,34.59,'Leon','Iris','The last diamond','My partner vanished after dinner. Take a jewel from the desk in C04 before they seal it.',1550]
]
const ids=[54,55,56,57,58,65,68,69]
// The club seats these people after the parts are handed out, and not all of them are marked as its guests before the first voyage.
export const clubGuest=n=>ids.includes(n.id)
const vec=(...a)=>new T.Vector3(...a)
let raid,clock=0,storySeat
export let tables=[]
export function patrons(r,schedule=true){
 raid=r;clock=0
 tables=list.map(([name,x,z,front,edge,left,right,title,line,bonus],i)=>{
  const t={casino:true,name,x,z,chair:vec(x,10.8,front),guests:[],names:[left,right],title,line,bonus,cabin:'0'+(i+1),state:'new',i,cycle:-1}
  for(let j=0;j<2;j++){
   const n=r.npcs.npcs[ids[2*i+j]]
   if(!n)continue
   r.place(n,'A',x+(j?1.12:-1.12),edge)
   n.casinoGuest=n.isStaticCrowd=n.seated=true;n.transit=null;n.name=t.names[j]
   n.model.rotation.y=n.facing=Math.atan2((x-n.pos.x)*(i?1:.2),z-edge)
   t.guests.push(n)
  }
  return t
 })
 r.salon=tables;if(schedule)plan(r)
}
export function seated(){return raid?.cross?.chair?.casino?raid.cross.chair:storySeat}
export function near(p){
 if(p?.currentRoom?.id!=='A.club')return
 if(seated())return seated()
 return tables.filter(t=>t.guests.some(n=>n?.seated&&!n.down)&&Math.abs(t.x-p.position.x)<(t.i>1?2.85:2.33)&&p.position.z>=t.z+.42&&t.chair.distanceTo(p.position)<2.91)
 .sort((a,b)=>a.chair.distanceTo(p.position)-b.chair.distanceTo(p.position))[0]
}
export function join(t){
 const r=raid,p=r.p,c=r.cross
 if(!t||p.isHiding||r.recognized||r.catchTime||c?.detain||c?.active||r.alert>0&&r.hunter.deck==='A'&&r.hunter.pos.distanceTo(p.position)<9){r.hud.showToast('Break sight before taking a seat');return false}
 const a=c||t
 a.returnTo=p.position.clone();a.oldFacing=p.facing
 r.guestSeat=t;if(c)c.chair=t;else storySeat=t
 p.velocity.set(0,0,0);p.speed=0;p.isSeated=p.isCrouching=true;p.isRunning=false;p.position.copy(t.chair)
 p.modelSlot.rotation.y=p.facing=Math.PI
 r.blending=true;r.join=1;t.chat=false
 return true
}
export function stand(){
 const t=seated();if(!t)return
 t.chat=false;raid.guestSeat=null
 if(raid.cross){raid.cross.leave();return}
 const p=raid.p;p.position.copy(t.returnTo);p.modelSlot.rotation.y=p.facing=t.oldFacing;p.isSeated=p.isCrouching=false
 p.anim.mixer?.update(0);storySeat=null;raid.blending=false
}
export function talk(){
 const t=seated();if(!t)return
 const r=raid
 if(t.state!=='new'){t.chat=!t.chat;return}
 if(!t.chat){t.chat=true;return}
 const room='C.cabin'+t.cabin
 if(!r.s.data.markers.some(m=>m.room===room&&m.kind==='loot'&&(r.i.living?.mode==='live'||!!m.jewel===!!r.cross)&&!r.i.lootCollected.has(m.id))){t.state='gone';return}
 t.state='active';t.chat=false;r.i.keysHeld.add(room);r.audio.playCluePing()
 r.hud.showToast('C'+t.cabin+' key received · '+t.title)
}
export function bonusFor(m){return tables.find(t=>t.state==='active'&&m.room==='C.cabin'+t.cabin&&m.kind==='loot')}
export function pay(t){
 t.state='paid';raid.audio.playChipClink()
 raid.hud.showToast(t.title+(raid.i?.living?.mode==='live'?' · +$'+t.bonus+' job bonus':' · +£'+t.bonus+' secured'))
}
export function storyPose(dt){
 if(!storySeat)return false
 const p=raid.p
 // Build 29 characters sit with the card-table clip on the measured stool; the old characters keep the old pose.
 if(p.anim.seatBT29?.(dt,'SitCards',storySeat.hip??=raid.npcs?._seatHip?.({pos:p.position})))return true
 p.anim.update(dt,0,false,false,0);sit(p.anim.model,clock,1,true);return true
}
export function animateGuests(dt){
 if(!raid||raid.p.currentDeck!=='A')return
 clock+=dt
 for(const t of tables){
  const f=clock+t.i*1.91,cycle=Math.floor(f/8),u=f%8
  if(cycle!==t.cycle){
   t.cycle=cycle
   if(t.i>1){let h=new Draw(10);h.draw();h.finish('fold');t.winner=h.winners[0]-1}
   else if(t.i===1){const hands=t.guests.map(()=>{const h=blackjack();while(h.net===null)h.act(total(h.player)<17?'hit':'stand');return h.net});t.winner=hands[0]===hands[1]?-1:hands[0]>hands[1]?0:1}
   else {let q=spin('red');t.winner=!q.n?-1:q.net>0?0:1}
  }
  t.guests.forEach((n,j)=>{
   if(!n||n.down||!n.visible||!n.seated)return
   // Build 29 guests play their own card-table clip (BT29.js SitCards). The old procedural sit and arm swing below
   // went through the old-rig proxy and bent them into a hunch with a reaching arm.
   if(n.bt29)return
   const m=n.model
   sit(m,clock,n.id,true)
   const reach=Math.max(0,1-Math.abs(u-1-j*1.8)/.92),win=j===t.winner?Math.max(0,1-Math.abs(u-6)/1.25):0
   const arm=m.getObjectByName('Arm1'),elbow=m.getObjectByName('Elbow1'),head=m.getObjectByName('Head')
   if(arm)arm.rotation.x=-.95-reach*.53-win*.55
   if(elbow)elbow.rotation.x=-.88+reach*.69-win*.42
   if(head)head.rotation.x=.15+.09*Math.sin(f+j)-win*.28
  })
  if(t.i===0&&raid.s.clubRotor){
   const wheel=raid.s.clubRotor
   wheel.rotation.y=(Math.min(1,u/5)-1)**3*12.56637
   wheel.updateMatrix()
  }
  const stack=raid.s.felt?.[t.i]
  if(stack){
   const a=u<5?0:Math.min(1,(u-5)*1.6)
   stack.position.x=t.x+(t.winner<0?0:t.winner?1:-1)*.65*a
   stack.visible=u<7.6&&t.guests.every(n=>n?.seated)
  }
 }
}
export const clubWarnings=['The croupier cheated me.','My husband lost my wedding gift.','My cousin gambled away my inheritance.','My partner’s missing.'];
export function describe(t){
 const ship=raid?.i?.living;
 if(ship?.mode==='live'){
   if(t.state==='gone')return 'The cabin has already been cleared.'
   if(t.state==='paid')return 'Job paid · $'+t.bonus
   if(t.state==='active')return 'You have the key. Search C'+t.cabin+'.'
   const form=cover(raid.p.role), address=form==='Guest'?'':form+'! ';
   const stage=phase(ship.run);
   const pitch=stage===2?clubWarnings[t.i]+' I’m leaving for the boats. Take my key. The jewels are in C'+t.cabin+'.':
     (stage===1?'Did you feel that? ':'')+t.line;
   return address+pitch+'   T “I’ll take the key.” · +$'+t.bonus
 }
 if(t.state==='gone')return 'The cabin has already been cleared.'
 if(t.state==='paid')return 'Job paid · £'+t.bonus
 if(t.state==='active')return 'C'+t.cabin+' key held · Take a desk jewel for +£'+t.bonus
 return t.line+'   T “I’ll take the key.” · +£'+t.bonus
}
