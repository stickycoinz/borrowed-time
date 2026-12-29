import { FAIR } from './Place.js?v=20261223-wheel1';
import {bodyHint} from './Bodies.js?v=20261223-wheel1'
import {instruction} from './Ambush.js?v=20261223-wheel1'
import {patrons} from './Salon.js?v=20261223-wheel1'
import {dispatch,showCabins} from './Cabins.js?v=20261223-wheel1'
import {route,nearestDoor,canEnter} from './Wayfinder.js?v=20261223-wheel1'
import {Crossing} from './Crossing.js?v=20261223-wheel1'
import {senses,sees,track,social,witnesses,flight,walk,traffic} from './Social.js?v=20261223-wheel1'
import {setup,arms,saveSkills,equipment,fillDecks} from './Loadout.js?v=20261223-wheel1'
import {THREE as T} from './three.js?v=20261223-wheel1'
import {HAND_RIGS_CATALOG as outfits} from './AnimationController.js?v=20261223-wheel1'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const v=(x,y,z)=>new T.Vector3(x,y,z)
const eye=p=>({x:p.x,y:p.y+1.4,z:p.z})
const money=n=>'£'+Math.round(n).toLocaleString('en-GB')
const label=n=>outfits.find(o=>o.id===n.rig)?.label||n.name
const pick=a=>a[Math.floor(Math.random()*a.length)]
const relay=v(-1,3.6,12.65),boat=v(-3.6,14.4,9.45)
export class Raid{
 constructor(p,npcs,i,hud,audio,scene,seed){
  Object.assign(this,{p,npcs,i,hud,audio,scene,c:i.collisionWorld,s:i.shipLoader,heat:0,time:360,bag:[],secured:false,known:false,progress:0,action:'',catchTime:0,phase:'brief',blending:false,alert:0,away:0,repath:0,route:[],patrol:0,quiet:0,bonus:false,scans:new Set()})
  this.quarry=npcs.npcs[seed??pick([1,2,3,5])]
  this.hunter=npcs.npcs[pick([25,38,51])]
  this.wardrobe=this.p.anim.currentSpec?.id
  this.exit=relay
  this.cases=[]
  setup(this);this.bank=0
  try{this.bank=+localStorage.getItem('bt16.reserve')||0}catch{}
 }
 get value(){return this.bag.reduce((total,x)=>total+x.value,0)}
 start(){
  this.ammo=arms[this.weapon][2];this.wardrobe=this.p.anim.currentSpec?.id;if(this.npcs.npcs.length>=86)fillDecks(this);this.phase='live';this.i.raid=this;this.witnesses=[];this.threat='Patrolling'
  this.elapsed=0;this.join=0
  for(const n of this.npcs.npcs){n.brain=null;n.transit=null;n.flight=null}
  traffic(this)
  const q=this.quarry,h=this.hunter
  this.place(q,'D',.1,-4.7);this.place(h,'D',-.94,-8.7)
  q.routine=[[-.7,8.2],[.35,1.2],[-.7,-8.5],[.55,-2.5]].map(([x,z],j)=>({pos:[x,0,z],heading:j%2?Math.PI/2:0,wait:3+j}))
  q.waitTimer=3;q.stopIdx=0;q.speed=.93
  h.isStaticCrowd=true
  this.cross=new Crossing(this);patrons(this)
  for(const [z,name,value] of [[7.15,'Pearl earrings',180],[1.35,'Gold watch',280],[-4.45,'Diamond pin',420]]){
   const pos=v(2.94,.87,z),g=new T.Group()
   const gold=new T.MeshStandardMaterial({color:0xe9bf67,metalness:.52,roughness:.28}),velvet=new T.MeshStandardMaterial({color:0x183037})
   for(const [y,w,mat] of [[0,.31,velvet],[.047,.32,gold],[.065,.29,velvet]]){
    const part=new T.Mesh(new T.BoxGeometry(w,.045,.2),mat);part.position.y=y;g.add(part)
   }
   const gem=new T.Mesh(new T.OctahedronGeometry(.064),new T.MeshStandardMaterial({color:0x96efe3,emissive:0x268783}));gem.position.y=.13;g.add(gem)
   g.position.copy(pos);this.scene.add(g);this.cases.push({pos,g,name,value})
  }
  this.objective={text:'Find the courier on D',deck:'D',pos:[0,0,0]}
 }
 place(n,deck,x,z){if(FAIR)return;n.deck=deck;n.pos.set(x,this.s.getDeckFloor(deck),z);n.facing=0;n.model.rotation.y=0}
 clear(a,b,deck=this.p.currentDeck){return Math.abs(a.y-b.y)<1.2&&this.c.sight(deck,eye(a),eye(b),.02)===1}
 sees(n,r=7){
  return sees(this,n,r)
 }
 focused(forward,reach=7){
  let best=null,score=Infinity
  for(const n of this.npcs.npcs){
   const b=n.pos,a=this.p.position,l=dist(a,b)
   if(n.deck!==this.p.currentDeck||l>reach||!this.clear(a,b))continue
   const dot=((b.x-a.x)*forward.x+(b.z-a.z)*forward.z)/(l||1)
   if(dot<.81&&l>.72)continue
   const rank=(1-dot)*8+l*.18
   if(rank<score){best=n;score=rank}
  }
  return best
 }
 crime(amount,observed=null){
  this.witnesses=observed??this.witnesses.filter(n=>this.sees(n,9))
  const count=this.witnesses.length
  if(count)this.cross?.report()
  this.lastDeck=this.p.currentDeck
  for(const n of this.witnesses){n.brain??=senses(this,n);n.brain.rec.report=this.p.anim.currentSpec?.id;n.brain.rec.reportAt=this.elapsed}
  this.heat=Math.min(100,this.heat+amount+Math.min(30,count*7))
  this.quiet=4
  if(count||(!observed&&this.sees(this.hunter,10))){
   this.alert=12;this.last=this.p.position.clone();this.repath=0
   for(const n of this.witnesses){n.waitTimer=3;n.facing=Math.atan2(this.last.x-n.pos.x,this.last.z-n.pos.z);n.model.rotation.y=n.facing}
   this.audio.playLocked()
  }else this.audio.playCluePing()
 }
 loot(name,value){
  this.bag.push({name,value});this.crime(8)
  this.hud.showToast(name+'  +'+money(value)+(this.witnesses.length?'  •  Reported':'  •  Unseen'))
 }
 // Short local paths on the existing collision grid, capped per search.
 path(a,b,deck=this.hunter.deck){
  const y=a.y,open=[],seen=new Set()
  const start={x:Math.round(a.x*2)/2,z:Math.round(a.z*2)/2,cost:0,rank:0}
  let best=start;open.push(start)
  // The ship is 21 m wide and 120 long; the Fair is half a kilometre, so there the search has no hull and reaches further.
  for(let k=0,most=FAIR?2400:540;k<most&&open.length;k++){
   let idx=0;for(let j=1;j<open.length;j++)if(open[j].rank<open[idx].rank)idx=j
   const u=open.splice(idx,1)[0]
   if(dist(u,b)<dist(best,b))best=u
   if(dist(u,b)<.48)break
   for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
    const x=u.x+.5*dx,z=u.z+.5*dz,key=x*8192+z
    if(seen.has(key)||!FAIR&&(Math.abs(x)>10.5||Math.abs(z)>60))continue
    seen.add(key)
    if(this.c.stairs.some(s=>(s.from_deck===deck||s.to_deck===deck)&&Math.abs(x-s.bx)<s.halfW&&z<s.bz&&z>s.tz))continue
    const t=this.c.resolveCapsuleXZ(x,y,z,.265,1.7,null,true)
    if(Math.hypot(t.x-x,t.z-z)>.02)continue
    const cost=u.cost+.5;open.push({x,z,cost,prev:u,rank:cost+1.25*Math.hypot(b.x-x,b.z-z)})
   }
  }
  const steps=[];while(best.prev){steps.unshift(best);best=best.prev}return steps
 }
 hunt(dt){
  const p=this.p,h=this.hunter,a=h.pos,b=p.position
  this.alert=Math.max(0,this.alert-dt)
  if(this.stun>0){this.threat='Pursuer stunned · '+Math.ceil(this.stun)+'s';h.huntSpeed=0;return}
  if(this.lure>0){this.threat='Distracted · '+Math.ceil(this.lure)+'s';this.catchTime=0;this.last=this.bait;this.alert=.1;this.lastDeck=p.currentDeck}

  const visible=track(this),range=dist(a,b)
  if(h.flight){
    walk(this,h,h.flight.end,dt,2.05);this.threat='On the stairs';this.catchTime=0;this.repath=0;return
  }
  const chase=this.alert>0&&this.last
  const goalDeck=this.lure?p.currentDeck:chase?this.lastDeck:'D'
  if(goalDeck&&goalDeck!==h.deck){
   const up=this.s.getDeckFloor(goalDeck)>a.y
   const choices=this.c.stairs.filter(s=>(up?s.from_deck:s.to_deck)===h.deck)
   const cost=s=>dist(a,v(...(up?s.bottom:s.top)))+(chase?dist(this.last,v(...(up?s.top:s.bottom))):0)
   const st=choices.sort((u,w)=>cost(u)-cost(w))[0]
   if(st){
    const dest=v(...(up?st.bottom:st.top));dest.z+=up?.46:-.46;dest.x+=up?.38:-.38
    this.repath-=dt
    if(this.repath<=0){this.route=this.path(a,dest);this.repath=.55}
    while(this.route.length&&dist(this.route[0],a)<.25)this.route.shift()
    walk(this,h,dist(a,dest)<.65?dest:this.route[0]||dest,dt,chase?2.7:1.25)
    if(dist(a,dest)<.05){flight(h,st,up);this.route=[];this.repath=0}
    this.i.npcTouchNearbyDoors(h.deck,a.x,a.z)
    this.threat=chase?'Following the trail':'Patrolling';this.catchTime=0;return
   }
  }
  const points=[[-.6,8],[.45,-8],[-1,9.7],[.3,3]]
  const dest=chase?this.last:v(points[this.patrol][0],a.y,points[this.patrol][1])
  if(!chase&&dist(a,dest)<.85)this.patrol=(this.patrol+1)%points.length
  this.repath-=dt
  if(this.repath<=0){this.route=this.path(a,dest);this.repath=.47}
  if(this.route.length&&dist(this.route[0],a)<.22)this.route.shift()
  const t=this.route[0]||dest,l=dist(t,a),speed=chase?(this.secured||this.heat>25?2.95:1.6):1.15
  h.huntSpeed=0
  if(l>.04&&(!chase||range>.78||!visible)){
   const step=Math.min(l,speed*dt),dx=(t.x-a.x)/l,dz=(t.z-a.z)/l
   const r=this.c.resolveCapsuleXZ(a.x+dx*step,a.y,a.z+dz*step,.28,1.72,null,true)
   h.huntSpeed=dist(a,r)/dt;a.x=r.x;a.z=r.z;h.facing=Math.atan2(dx,dz);h.model.rotation.y=h.facing
   if(chase&&h.huntSpeed<.2)this.i.npcTouchNearbyDoors(h.deck,a.x,a.z)
  }
  this.catchTime=!this.lure&&visible&&range<1.28?this.catchTime+dt:Math.max(0,this.catchTime-dt*2)
  if(this.catchTime>0&&!this.warned)this.audio.playLocked();this.warned=this.catchTime>0
  this.threat=this.lure?'Distracted · '+Math.ceil(this.lure)+'s':this.catchTime>0?'GRABBED · Run now':this.blending?'Blended in':p.isHiding?'Hidden':chase?(visible?'In pursuit':'Searching'):h.deck===p.currentDeck&&range<6?'Nearby':'Patrolling'
  if(this.catchTime>=1.65)this.finish(false,'Your pursuer caught you')
 }
 finish(win,reason){
  if(this.phase!=='live')return
  this.phase=win?'escaped':'lost';this.reason=reason;this.payout=win?Math.round(this.value*(this.skills.includes(3)?1.2:1)*(this.exit===boat?1.5:1)):0
  this.bank+=this.payout;this.earned=win?2:this.bag.length?1:0;this.points+=this.earned;saveSkills(this)
  if(win){try{localStorage.setItem('bt16.reserve',String(this.bank))}catch{}this.audio.playLiftChime()}else this.audio.playLocked()
  this.onEnd?.()
 }
 update(dt,keys,forward){
  if(this.phase!=='live')return
  const p=this.p,b=p.position,q=this.quarry,deck=p.currentDeck
  this.time-=dt;this.quiet-=dt
  if(this.time<=0)return this.finish(false,'The crossing closed')
  this.elapsed+=dt
  this.witnesses=witnesses(this)
  equipment(this,dt,keys,forward)
  const cover=social(this,dt,keys)
  this.cross.update(dt,keys);if(this.phase!=='live')return
  const restricted=p.currentRoom?.access==='crew'&&p.role==='passenger'
  const exposed=!p.isHiding&&!this.blending&&(restricted||p.speed>3)
  this.heat=Math.min(100,Math.max(0,this.heat+dt*(this.blending||p.isHiding?(this.skills.includes(1)?-28:-14):exposed&&this.witnesses.length?(restricted?12:5):this.quiet<=0?-2:0)))
  if(this.heat>=100&&!this.cross.wanted&&!p.isHiding&&this.witnesses.length)this.cross.report()
  const outfit=p.anim.currentSpec?.id
  if(outfit!==this.wardrobe){this.wardrobe=outfit;if(!this.witnesses.length&&!this.sees(this.hunter,11)){this.alert=0;this.last=null;this.heat=Math.max(0,this.heat-28)}else this.crime(5)}
  this.hunt(dt);if(this.phase!=='live')return
  const target=this.focus=this.focused(forward,Math.max(7,arms[this.weapon][3]))
  const near=deck===q.deck&&this.clear(b,q.pos)&&dist(b,q.pos)<1.7
  let cache=null
  for(const item of this.cases){item.g.visible=this.job!==3&&deck==='D'&&!item.taken
    if(item.g.visible&&dist(b,item.pos)<2.18&&this.clear(b,v(item.pos.x,0,item.pos.z)))cache=item}
  const exit=deck==='C'?relay:deck==='Boat'?boat:null
  this.signal=this.secured?exit:null;const ready=this.secured&&exit&&dist(b,exit)<1.35&&this.clear(b,exit)
  const tail=near&&((b.x-q.pos.x)*Math.sin(q.facing)+(b.z-q.pos.z)*Math.cos(q.facing)>0)
  let prompt='',action='',duration=1,complete,held=false
  this.door=nearestDoor(this)
  const locked=this.door&&!canEnter(this,this.door)&&!this.door.strong?this.door:null
  if(locked&&!p.isHiding&&!this.cross.active){
    action='lock'+locked.id;held=keys.KeyF;duration=2.4;prompt='Hold F · Pick lock '+(this.witnesses.length?' · Watched':' · Clear')
    complete=()=>{this.i.keysHeld.add(locked.key||locked.id);this.crime(13);this.hud.showToast('Lock released · E to open')}
  }else if(p.isHiding)prompt='E   Leave cover'
  else if(keys.Space&&!this.blending)prompt=this.block||'Joining group… '+Math.round(this.join*100)+'%'
  else if(this.blending)prompt='Blending in   /   Release SPACE to leave'
  else if(ready){
   prompt=this.heat>65?'Lose suspicion below 65':this.catchTime?'Shake your tail':'Hold F   /   Signal extraction'
   if(this.heat<=65&&!this.catchTime){action='exit';duration=3;held=keys.KeyF;complete=()=>{this.exit=exit;this.finish(true,'Extracted')}}
  }else if(this.job===2&&!this.secured&&this.stun>0&&this.scans.has(this.hunter.id)&&this.hunter.deck===deck&&dist(b,this.hunter.pos)<2.2&&this.clear(b,this.hunter.pos)){
    prompt='Hold F   /   Take dossier';action='file';held=keys.KeyF
    complete=()=>{this.loot('Black ledger',1600);this.secured=true;this.time=Math.min(150,this.time)}
  }else if(this.job===0&&near&&this.known&&!this.secured){
   prompt='Hold F   /   Lift the Vesper'+(tail?'   ·   In view':'   ·   Unseen by quarry')
   action='take';held=keys.KeyF;duration=1.05
   complete=()=>{this.secured=true;this.time=Math.min(this.time,150);this.bag.push({name:'Vesper diamond',value:tail?800:1200});this.crime(tail?28:12);this.hud.showToast('Vesper secured   /   Reach C aft or Boat Deck');q.speed=1.9}
  }else if(cache&&!keys.KeyR){
   action=cache.name;prompt='Hold F   /   '+action+'   '+money(cache.value);held=keys.KeyF
   complete=()=>{cache.taken=true;cache.g.visible=false;this.loot(cache.name,cache.value);if(this.job===1&&!this.secured&&this.cases.filter(t=>t.taken).length>=2){this.secured=true;this.time=Math.min(this.time,150);this.hud.showToast("Two boxes secured · Escape on C or Boat")}}
  }else if(target&&!this.scans.has(target.id)){
   action='read'+target.id;held=keys.KeyR;duration=this.skills.includes(4)?.38:.76;prompt='Hold R   /   Study '+label(target)
   complete=()=>{this.scans.add(target.id);if(target===q)this.known=true
    this.hud.showToast(target===q?'Quarry confirmed   /   Vesper courier':target===this.hunter?'Pursuer identified   /   Keep away':'Civilian   /   '+label(target));this.audio.playCardSnap()}
  }else if(target)prompt=target===this.hunter?'Pursuer   /   Keep your distance':target===q?'Quarry   /   Move within reach':'Civilian   /   '+label(target)
  if(['file','take',...this.cases.map(t=>t.name)].includes(action)&&this.skills.includes(2))duration*=.6
  if(this.action!==action||!held||p.speed>2.6)this.progress=0
  this.action=action;this.prompt=this.catchTime?'Break free · X counter or G distract':prompt||(cover?'Hold SPACE   /   Blend in':'R   Study guest     F   Steal     SPACE   Blend near guests')
  if(this.quick&&this.quick===action){this.quick=null;complete()}else if(held&&action&&p.speed<=2.6){this.progress+=dt/duration;if(this.progress>=1){this.progress=0;complete()}}
  const c=this.cross
  if(c.active||this.blending)this.prompt=c.conversation?'T   Take key    /    Y   Divert patrol · Pick lock for 50% more bonus    /    Move to leave':(c.chair?'Seated':c.follow?'Walking with guests':'Blending')+'    ·    T   Talk    /    Move to leave'
  if(c.warning&&(c.aim||c.detain))this.prompt=c.warning
  dispatch(this,keys,dt)
  showCabins(this)
  if(p.currentRoom?.id==='A.club'){
   this.guide=null;this.objective={deck:'A',text:'Meridian Club · Talk to a guest for a cabin key',pos:[0,10.8,40]}
   if(!this.catchTime&&!c.warning)this.prompt=c.chair?.casino?'Blended   ·   E play   /   T talk   /   L stand':'Walk between the front tables to reach poker'
  }else if(this.job===3)route(this);else this.guidance()
  if(p.shelter){
   const g=this.posts[p.currentDeck],a=this.travel.find(o=>o.home.id===p.currentRoom?.id)
   const search=g?.caseOwner===a&&a
   this.guide=null
   this.prompt=search?(g.mode==='Responding'?'Footsteps in the hall':g.mode==='Returning'?'Officer leaving':g.check?'Officer checking the '+g.check.t.kind:'Officer searching the room'):a?.reaction||'Keep still   ·   Look around with the mouse'
  }
  const take=bodyHint(this)||instruction(this)
  if(take&&!this.catchTime&&!this.cross.detain&&!this.cross.aim){this.prompt=take;this.guide=null}
 }
 guidance(){
  const deck=this.p.currentDeck
  let aim=this.known?this.quarry.pos:v(0,0,0),text=this.known?'Close in and hold F':'Study the courier with R'
  if(this.job===1){const left=this.cases.filter(c=>!c.taken).sort((a,b)=>dist(this.p.position,a.pos)-dist(this.p.position,b.pos));aim=left[0]?.pos||relay;text='D tables · Loot boxes '+(3-left.length)+'/2'}
  if(this.job===2){const found=this.scans.has(this.hunter.id);text=found?(this.stun?'Hold F for dossier':'X · Stun pursuer'):'R · Identify your pursuer';aim=found?this.hunter.pos:v(0,0,0)}
  if(this.secured){
   if(deck==='C'){aim=relay;text='C aft corridor   /   F to signal'}
   else if(deck==='Boat'){aim=boat;text='Aft signal   /   1.5× payout'}
   else{aim=v(-3.6,0,3.2);text='Grand stairs or lift   /   C or Boat'}
  }else if(this.job===0&&deck!==this.quarry.deck){text='Find the courier on '+this.quarry.deck+' deck';aim=this.quarry.pos}else if(deck!=='D'&&this.job===1){text='Return to D gallery';aim=v(-3.6,0,-3.2)}
  this.objective={text:text+'   ·   '+Math.ceil(dist(this.p.position,aim))+' m',deck,pos:aim.toArray()}
 }
}
export {label,money}
