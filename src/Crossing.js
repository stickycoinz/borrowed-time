import {bonusFor,pay} from './Salon.js?v=20261223-wheel1'
import { THREE as T } from './three.js?v=20261223-wheel1'
import {sees,walk} from './Social.js?v=20261223-wheel1'
const v=(...a)=>new T.Vector3(...a)
const distance=(a,b)=>a.distanceTo(b)
const uniform=n=>n.role==='guard'||n.role==='officer'
const cabins=['01','02','03','04']
const titles=['The black pearls','The signed register','The final hand']
export const offers=[
 ['I’m the widow at this table. My late husband’s black pearls are in','Take the spare key. Get the pearls before the steward does.'],
 ['I booked this table under a false name. The signed register could ruin me. It’s in','Here’s the key. Take the register when you search the cabin.'],
 ['I lost my stake at cards. The dealer hid his bankroll in','Use my spare key. Take the bankroll before he returns.']]
const prizes=['Black pearls','Signed passenger register','Dealer’s bankroll']
import {sit} from './Sit.js?v=20261223-wheel1'
export {sit} from './Sit.js?v=20261223-wheel1'
export class Crossing{
 constructor(r){
  this.r=r;this.p=r.p;this.time=0;this.previous={};this.tables=[];this.groups=[]
  this.wanted=0;this.violence=0;this.detain=0;this.aim=0;this.picked=new Set()
  const cast=r.npcs.npcs
  if(cast.length<86)return
  const order=cabins.slice()
  for(let j=3;j>0;j--){let k=Math.floor(Math.random()*(j+1));[order[j],order[k]]=[order[k],order[j]]}
  for(const [i,ids] of [[0,[18,19]],[1,[26,27]],[2,[28,29]]]){
   const group=['D.saloon.t01','D.saloon.t07','D.saloon.t13'][i]
   const chairs=r.s.data.markers.filter(m=>m.group===group&&m.kind==='seat')
   const table={i,group:group.slice(-2),chair:v(...chairs[1].pos),guests:[],cabin:order[i],deadline:110+i*55+Math.floor(Math.random()*40),stage:'waiting'}
   this.tables.push(table)
   for(const [j,id] of ids.entries()){
    const n=cast[id],a=chairs[j?3:0].pos
    r.place(n,'D',a[0],a[2]);n.seated=true;n.isStaticCrowd=true;n.model.rotation.y=n.facing=Math.atan2(3.55-a[0],chairs[1].pos[2]+.622-a[2])
    table.guests.push(n)
   }
  }
  for(const [j,ids] of [[0,[9,10,11]],[1,[12,23,24]],[2,[34,35,36]]]){
   const deck=j===2?'C':'D',x=j===1?-.96:.32,z=j===0?-1.2:(j===1?-6.2:5),dir=j===1?1:-1
   const group={deck,x,z,dir,people:ids.map(id=>cast[id]),pause:0,table:this.tables[j]}
   for(const [idx,n] of group.people.entries()){
    r.place(n,deck,x+(idx===1?.95:0),z-(idx===2?1.25:0)*dir);n.isStaticCrowd=true;n.party=group
   }
   this.groups.push(group)
  }
  this.steward=cast[22];this.steward.isStaticCrowd=true
  r.place(this.steward,'D',1.48,-7.85)
  this.visits=[...this.tables].sort(()=>Math.random()-.5)
  this.stop=0;this.rest=0
  this.guards=cast.filter(n=>uniform(n)&&!n.transit&&!n.party&&!n.seated)
  // A uniformed patrol on the cabin deck, even when the roster is shuffled.
  const officer=cast[46]
  r.place(officer,'C',-.65,-7)
  officer.routine=[-8,8].map(z=>({pos:[-.65,3.6,z],wait:1.6,heading:z>0?Math.PI:0}))
  officer.stopIdx=1
 }
 leave(){
  const p=this.p
  if(this.chair){
   p.position.copy(this.returnTo);p.modelSlot.rotation.y=p.facing=this.oldFacing
   p.isSeated=false;p.isCrouching=false;p.anim.mixer?.update(0);this.chair=null
  }
  this.follow=null;this.conversation=null;this.r.blending=false;this.r.join=0
 }
 get active(){return !!(this.chair||this.follow)}
 prepare(dt,k,yaw){
  const p=this.p,r=this.r
  this.time+=dt
  this.hit=key=>k[key]&&!this.previous[key]
  const b=this.hit('KeyB'),l=this.hit('KeyL')
  if(this.active&&(b||l||k.KeyW||k.KeyS||k.KeyA||k.KeyD||k.KeyX||k.KeyR||k.KeyF||k.KeyZ||k.KeyG||k.ShiftLeft)){
   this.leave();return
  }
  if(!this.active&&(b||l)&&!p.isHiding&&!p.activeStair&&!p.inLift){
   if(r.catchTime||r.recognized||this.detain>0||r.alert>0&&!r.stun&&!r.lure&&sees(r,r.hunter,11)){
    r.hud.showToast('Break sight before joining anyone');return
   }
   if(l){
    const t=this.nearTable()
    if(!t){r.hud.showToast('D saloon · Find a free chair beside two diners');return}
    this.chair=t;this.returnTo=p.position.clone();this.oldFacing=p.facing
    p.velocity.set(0,0,0);p.speed=0;p.isSeated=true;p.isRunning=false;p.isCrouching=true
    p.modelSlot.rotation.y=p.facing=Math.PI/4;p.position.copy(t.chair)
   }else{
    const g=this.nearGroup()
    if(!g){r.hud.showToast('Move closer to a walking party in D or C gallery');return}
    this.follow=g
   }
  }
  if(this.chair){
   const c=this.chair
   if(p.anim.seatBT29?.(dt,c.casino?'SitCards':'SitTalk',c.hip??=this.r?.npcs?._seatHip?.({pos:p.position})))return true
   p.anim.update(dt,0,false,false,0);sit(p.anim.model,this.time,1,c.casino)
   return true
  }
  if(this.follow){
   const g=this.follow,target=v(g.x+.78,p.position.y,g.z-g.dir*1.05)
   const delta=target.sub(p.position),d=delta.length()
   if(d>5||p.currentDeck!==g.deck||p.activeStair){this.leave();return}
   p.autoSpeed=Math.min(2.3,d*3.6)
   p.update(dt,d>.08?{KeyW:true}:{},Math.atan2(-delta.x,-delta.z),r.i.lift,r.audio)
   p.autoSpeed=0
   return true
  }
 }
 nearGroup(){
  let best=null,d=3.6
  for(const g of this.groups)for(const n of g.people){
   const l=distance(n.pos,this.p.position)
   if(!n.down&&l<d&&g.deck===this.p.currentDeck&&this.r.clear(n.pos,this.p.position)){best=g;d=l}
  }
  return best
 }
 nearTable(){
  return this.tables.find(t=>this.p.currentDeck==='D'&&distance(t.chair,this.p.position)<2.55&&t.guests.some(n=>!n.down)&&this.r.clear(this.p.position,t.chair))
 }
 rounds(dt){
  const n=this.steward
  if(!n||n.down)return
  const t=this.visits[this.stop]
  if(this.rest>0){
   n.huntSpeed=0;this.rest-=dt
   if(this.rest<=0){
    if(t.stage==='waiting'&&t!==this.conversation&&!t.moved&&this.time>26){
     const other=this.tables.find(a=>a!==t&&a!==this.conversation&&!a.moved&&a.stage==='waiting')
     if(other){const a=t.cabin;t.cabin=other.cabin;other.cabin=a;other.moved=t.moved=true}
    }
    this.stop=(this.stop+1)%this.visits.length
   }
   return
  }
  const target=v(1.44,0,t.chair.z+.57)
  walk(this.r,n,target,dt,1.17)
  if(distance(target,n.pos)<.12){
   this.rest=7;n.model.rotation.y=n.facing=Math.PI/2
   if(this.p.currentDeck==='D'&&distance(this.p.position,n.pos)<4&&this.r.blending&&!this.conversation){
    this.say=t.stage==='accepted'?'The steward hasn’t reached C'+t.cabin+' yet.':t.stage==='waiting'?'I’m collecting luggage soon. Ask your host for the cabin number.':'The cabin has been cleared.'
    this.spoke=this.time
   }
  }
 }
 divert(t){
  if(!t||t.stage!=='waiting')return
  t.stage='accepted';t.inside=true;t.deadline+=50;this.conversation=null
  this.say='I’ll call security to the other end of C. You pick C'+t.cabin+'. You’ll earn half as much again.'
  this.spoke=this.time
  this.r.audio.playChipClink()
 }
 moveGroups(dt){
  for(const g of this.groups){
   if(g.pause>0){g.pause-=dt;if(g.pause<=0)g.dir*=-1}
   else{g.z+=dt*g.dir*1.02;if(g.z*g.dir>8)g.pause=2.4}
   for(const [i,n] of g.people.entries()){
    if(n.down)continue
    const goal=v(g.x+(i===1?.78:0),n.pos.y,g.z-(i===2?1.05:0)*g.dir)
    walk(this.r,n,goal,dt,1.42)
   }
  }
 }
 talk(t){
  if(!t)return
  const r=this.r
  if(t.stage==='gone'||t.stage==='paid'){this.say=t.stage==='gone'?'The steward collected it. You missed the exchange.':'We never met. Understood?';return}
  if(t.stage==='accepted'){this.say='Cabin C'+t.cabin+'. Take the '+prizes[t.i].toLowerCase()+' before the steward comes.';return}
  if(this.conversation!==t){this.conversation=t;this.say=offers[t.i][0]+' C'+t.cabin+'.  T “I’ll take the key.”  Y “Draw the guard. I’ll pick the lock.”';return}
  t.stage='accepted';this.conversation=null;this.say=offers[t.i][1]+'  C'+t.cabin+' key received.'
  r.i.keysHeld.add('C.cabin'+t.cabin);r.audio.playCluePing()
 }
 collect(m){
  const r=this.r,t=this.tables.find(t=>m.room==='C.cabin'+t.cabin&&t.stage==='accepted')
  const lead=bonusFor(m);if(lead)pay(lead)
  const bonus=(lead?.bonus||0)+(t?Math.round([850,1050,1250][t.i]*(t.inside?1.5:1)):0)
  if(t)t.stage='paid'
  for(const other of this.tables)if(other.stage==='waiting'&&m.room==='C.cabin'+other.cabin)other.stage='gone'
  const value=m.value??(m.room==='Lower.vault'?2400:350)
  r.loot(t?m.label+' + '+prizes[t.i]:m.label||'Stateroom cache',value+bonus)
  if(m.display)m.display.visible=false
  this.proceeds=(this.proceeds||0)+value+bonus
  if(r.job===3&&this.proceeds>=700&&!r.secured){r.secured=true;r.time=Math.min(r.time,180);r.hud.showToast('Take secured · C aft or Boat deck to escape')}
 }
 report(armed=false){
  const r=this.r
  const wasWanted=this.wanted>0
  if(armed)this.violence=26
  this.wanted=armed?30:19;this.incident=this.p.position.clone();this.incidentDeck=this.p.currentDeck
  this.coat=this.p.anim.currentSpec.id
  if(!wasWanted||armed)r.audio?.playDiscoverySting?.(armed?'high':'medium')
 }
 security(dt){
  const r=this.r,p=this.p
  this.wanted=Math.max(0,this.wanted-dt);this.violence=Math.max(0,this.violence-dt)
  const intruding=p.currentRoom?.access?.startsWith('private:')&&!['steward','officer','guard'].includes(p.role)
  let near=Infinity
  for(const n of this.guards){
   if(n.down)continue
   if(!n.onWatch&&n.deck==='C'&&this.distraction>this.time&&!this.violence){
    n.isStaticCrowd=true;n.responding=true
    if(distance(n.pos,this.falseAlarm)>.52)walk(r,n,this.falseAlarm,dt,2.25)
    else n.huntSpeed=0
    continue
   }
   const distracted=r.lure>0&&!this.violence&&n.deck===p.currentDeck&&distance(n.pos,r.bait)<12
   const checking=n.caseOwner&&p.currentRoom?.id===n.caseOwner.home.id&&!p.isHiding&&n.pos.distanceTo(p.position)<4&&r.clear(n.pos,p.position)
   const sight=checking||!distracted&&n.deck===p.currentDeck&&sees(r,n,10)&&!r.blending
   if(sight&&(checking||intruding||r.heat>=72||this.wanted&&this.coat===p.anim.currentSpec.id)){
    if(!this.wanted)this.report()
    this.incident=p.position.clone();this.incidentDeck=n.deck;this.wanted=Math.max(this.wanted,8)
    near=Math.min(near,distance(n.pos,p.position))
   }
   if(n.onWatch)continue
   if(!distracted&&this.wanted&&this.incidentDeck===n.deck&&distance(n.pos,this.incident)<19){
    n.isStaticCrowd=true;n.responding=true
    const a=n.pos,lead=r.posts?.[n.deck]?.caseOwner
    // Backup covers the hall while the watch officer checks inside.
    const hall=lead&&!sight&&this.incident.distanceTo(v(lead.home.bed[0],a.y,lead.home.bed[1]))<.4
    const entrance=hall&&lead.home.lane.at(-1)
    const dest=hall?v(entrance[0],a.y,entrance[1]):this.incident
    if((n.nextPath||0)<this.time){
     n.trail=r.path(a,dest,n.deck);n.nextPath=this.time+.55
    }
    while(n.trail?.length&&Math.hypot(a.x-n.trail[0].x,a.z-n.trail[0].z)<.23)n.trail.shift()
    if(distance(a,dest)>.84)walk(r,n,n.trail?.[0]||dest,dt,2.65)
    else n.huntSpeed=0
   }else if(n.responding){n.responding=false;n.isStaticCrowd=false;n.huntSpeed=0}
  }
  this.detain=near<1.65?this.detain+dt:Math.max(0,this.detain-2*dt)
  this.aim=this.violence&&near<8?this.aim+dt:0
  this.warning=this.aim?'OFFICER AIMING · Break sight in '+(Math.max(0,2.7-this.aim)).toFixed(1)+'s':this.detain?'ARREST · Get away from the officer':near<11?'STOP · Security has spotted you':this.wanted?'Searching for your outfit · '+Math.ceil(this.wanted)+'s':''
  if(this.aim>=2.7){r.audio.playDoor(false);r.finish(false,'Shot by ship security after an armed attack')}
  else if(this.detain>1.9&&!this.violence)r.finish(false,'Jailed in the brig · The purser confiscated your haul')
 }
 update(dt,k){
  const r=this.r,p=this.p
  this.moveGroups(dt);this.rounds(dt)
  for(const t of this.tables){
   if(t.stage!=='paid'&&t.stage!=='gone'&&this.time>=t.deadline){
    if(t.stage==='accepted')r.hud.showToast('The steward emptied C'+t.cabin+' · Lead expired')
    t.stage='gone'
   if(this.conversation===t){this.conversation=null;this.say='The steward got there first. The cabin is empty.'}
   }
  }
  if(this.active){
   const inPlace=this.chair||this.follow.people.filter(n=>!n.down&&distance(n.pos,p.position)<2.45).length>=2
   if(r.recognized||r.catchTime||this.detain){this.leave();r.hud.showToast('Recognized · Leave the group')}
   else if(inPlace){r.blending=true;r.join=1}
  }
  const host=this.chair||this.follow?.table||this.nearTable()||this.nearGroup()?.table
  if(this.host!==host){this.conversation=null;this.say=''}
  if(host&&!host.casino&&(r.blending||this.chair)&&this.hit?.('KeyT')){this.talk(host);this.spoke=this.time}
  if(!r.blending||this.conversation!==host||host?.stage!=='waiting')this.conversation=null
  if(this.conversation&&this.hit?.('KeyY'))this.divert(host)
  const decoy=this.tables.find(t=>t.stage==='accepted'&&t.inside&&!t.called)
  if(decoy&&p.currentDeck==='C'){
   decoy.called=true;this.distraction=this.time+18
   this.falseAlarm=v(-.6,3.6,decoy.cabin==='03'?-8:9)
   r.hud.showToast('False alarm · C patrol diverted for 18 seconds')
  }
  this.previous={KeyY:!!k.KeyY,KeyT:!!k.KeyT,KeyB:!!k.KeyB,KeyL:!!k.KeyL}
  this.host=host
  this.security(dt)
 }
}
