import {dress} from './Ambush.js?v=20261223-wheel1'
import {nearby,conceal} from './Conceal.js?v=20261223-wheel1'
import {counter} from './Owners.js?v=20261223-wheel1'
import {THREE as T} from './three.js?v=20261223-wheel1'
export const jobs=[
 ['The Vesper Job','Find the named courier in D gallery. Hold R to study, then F to steal. Approach from behind for £1,200.'],
 ['Second Sitting','Loot two jewel boxes from the first row of D dining tables. Take the third for extra cash or cut your losses.'],
 ['Turn the Tables','Study guests with R. Identify your pursuer, stun them with X and hold F near them to steal the £1,600 dossier.'],
 ['Open Take','Rob a cabin for £700. Follow the gold marker upstairs. Hold F at the lock, E to open and E to steal each jewel. Escape at C aft.']]
export const arms=[
 ['Sleeve dart','3 shots · 7 m · Quiet. Face the marked guest to stun for 9s.',3,7,9,5],
 ['Sword cane','Unlimited · 2 m · Break a grab with a 6s stun. Recharges in 9s.',Infinity,2,6,9],
 ['Pocket pistol','2 shots · 10 m · A loud shot stops a guest for 18s and draws attention.',2,10,18,24]]
export const tree=[
 ['Shadow','Socialite','Blend while walking',-1],['Shadow','Ghost','Lose suspicion twice as fast',0],
 ['Thief','Quick hands','Steal 40% faster',-1],['Thief','Fence','20% better payouts',2],
 ['Hunter','Sharp eye','Study twice as fast',-1],['Hunter','Enforcer','Stuns last 6s longer',4]]
export function setup(r){
 r.job=3;r.weapon=0;r.skills=[];r.points=2;r.cd=0;r.stun=0;r.lure=0;r.fireTime=0;r.spares=2;r.old={}
 try{const save=JSON.parse(localStorage.getItem('bt17.skills'));if(save){r.skills=save.skills;r.points=save.points}}catch{}
 r.train=n=>{
  if(!tree[n]||r.points<1||r.skills.includes(n)||tree[n][3]>=0&&!r.skills.includes(tree[n][3]))return false
  r.points--;r.skills.push(n);saveSkills(r);return true
 }
}
export function saveSkills(r){try{localStorage.setItem('bt17.skills',JSON.stringify({skills:r.skills,points:r.points}))}catch{}}
const length=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function fillDecks(r){
 const groups=[['D',32],['C',14],['A',10],['B',10],['Boat',8],['E',4],['F',4],['Lower',4]]
 let cursor=0
 for(const [deck,total] of groups){
  const y=r.s.getDeckFloor(deck)
  for(let j=0;j<total;j++){
   const n=r.npcs.npcs[cursor++];if(!n)return
   if(n===r.hunter||n===r.quarry)continue
   let lanes=deck==='D'?[-1.11,.02,1.18]:[-1.2,.18,1.1]
   let x=lanes[j%3],z=-9+(Math.floor(j/3)+.38)*18/Math.ceil(total/3)
   if(deck==='D'&&j>=24){x=2.25;z=-5.55+(j-24)*1.79}
   if(deck==='C'&&j>10){x=-1;z=12+(j-11)*2.2}
   const fix=r.c.resolveCapsuleXZ(x,y,z,.29,1.72,null,true)
   r.place(n,deck,fix.x,fix.z)
   const top=z>11?17:x>2?7.8:9.25,low=z>11?11.8:x>2?-5.6:-9.25
   const route=[top,low].map((z,k)=>({pos:[x,y,z],heading:k?0:Math.PI,wait:1+j%3}))
   if(j<24&&deck==='D'){
    const inward=.75*Math.sin(j*1.43)
    route[0].pos[0]=inward;route[1].pos[0]=-inward
    route[0].pos[2]-=j%4;route[1].pos[2]+=j%5
    route.splice(1,0,{pos:[x,0,-4+(j*7%9)],heading:Math.PI*.5,wait:.6+(j%3)*.5})
   }
   n.routine=route;n.stopIdx=(j+Math.floor(j/3))%2*(route.length-1);n.waitTimer=(j%4)*.13;n.speed=.74+(j%5)*.12
   n.facing=n.stopIdx?Math.PI:0;n.model.rotation.y=n.facing
  }
 }
}
export function equipment(r,dt,keys,forward){
 const p=r.p,b=p.position,h=r.hunter,spec=arms[r.weapon]
 const pressed=k=>keys[k]&&!r.old[k]
 r.cd=Math.max(0,r.cd-dt);r.lure=Math.max(0,r.lure-dt);r.stun=Math.max(0,r.stun-dt)
 r.fireTime=Math.max(0,r.fireTime-dt)
 if(r.trace&&r.fireTime<=0){r.scene.remove(r.trace);r.trace.geometry.dispose();r.trace.material.dispose();r.trace=null}
 const table=p.currentDeck==='D'&&r.s.markersByDeck.get('D').find(m=>m.kind==='serve'&&Math.hypot(b.x-m.pos[0],b.z-m.pos[2])<1.85&&r.clear(b,new T.Vector3(...m.pos)))
 const hide=(r.s.markersByDeck.get(p.currentDeck)||[]).find(m=>m.kind==='hide'&&Math.hypot(b.x-m.pos[0],b.z-m.pos[2])<2.2&&r.clear(b,new T.Vector3(...m.pos)))
 const cabin=r.s.cabins.get(p.currentRoom?.id)
 r.cover=cabin?nearby(r):hide&&!r.s.cabins.has(hide.room)?hide:table
 dress(r,dt,keys)
 if(!r.holdGuard&&pressed('KeyZ')){
  if(p.isHiding)p.setHiding(false)
  else if(r.cover&&!r.catchTime&&cabin){conceal(r,r.cover)}
  else if(r.cover&&!r.catchTime){p.setHiding(true);r.alert=0;r.last=null;r.route=[];r.audio.playDoor(false)}
  else r.hud.showToast(r.catchTime?'Escape the grab first':cabin?'Move beside the bed or closet':'Move to a dining table or hiding spot')
 }
 if(!p.isHiding&&pressed('KeyG')&&r.spares>0){
  r.spares--;r.lure=5;r.alert=0;r.catchTime=0;r.repath=0
  r.bait=b.clone().add(new T.Vector3(forward.x*6,0,forward.z*6))
  if(r.door&&p.currentDeck==='C'&&Math.abs(b.x)<2)r.bait.set(.4,b.y,b.z+(b.z>0?-6:6))
  r.audio.playChipClink();r.hud.showToast('Coin tossed · 5 seconds to slip away')
  for(const n of r.npcs.npcs)if(n.deck===p.currentDeck&&n.pos.distanceTo(b)<9){
   n.waitTimer=4;n.facing=Math.atan2(r.bait.x-n.pos.x,r.bait.z-n.pos.z);n.model.rotation.y=n.facing
   n.routine[n.stopIdx].heading=n.facing
  }
 }
 if(!p.isHiding&&pressed('KeyX')&&!counter(r)&&r.cd===0){
  const victim=r.catchTime>0?h:r.focused(forward,spec[3])
  if(!r.ammo)r.hud.showToast('Empty · Throw a coin with G')
  else if(!victim||length(victim.pos,b)>spec[3]||!r.clear(b,victim.pos))r.hud.showToast('Face a guest within '+spec[3]+' m')
  else{
   r.ammo--;r.cd=r.weapon===1?9:1;r.fireTime=.21
   const hunter=victim===h
   victim.down=spec[4]+(r.skills.includes(5)?6:0);victim.waitTimer=victim.down
   if(hunter){r.stun=victim.down;r.catchTime=0;r.alert=0;r.last=null;r.route=[]}
   const pts=[b.clone().add(new T.Vector3(.12,1.16,0)),victim.pos.clone().add(new T.Vector3(0,1.23,0))]
   r.trace=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xffdf93}));r.scene.add(r.trace)
   r.audio.playCardSnap()
   if(r.weapon===2)r.audio.playDoor(false)
   if(r.audio.ctx?.createOscillator&&r.audio.compressor&&!r.audio.muted){
     const ctx=r.audio.ctx,osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime
     osc.type=['sine','triangle','sawtooth'][r.weapon]
     osc.frequency.setValueAtTime([1750,330,156][r.weapon],t)
     osc.frequency.exponentialRampToValueAtTime([260,92,35][r.weapon],t+.13)
     gain.gain.setValueAtTime([.09,.18,.19][r.weapon],t);gain.gain.exponentialRampToValueAtTime(.001,t+.18)
     osc.connect(gain);gain.connect(r.audio.compressor);osc.start(t);osc.stop(t+.19)
   }
   if(r.weapon===2||r.witnesses.some(n=>n!==victim))r.cross?.report(true)
   r.crime(spec[5]+(hunter?0:24));r.hud.showToast((hunter?'Pursuer stunned':'Bystander hit')+' · '+victim.down+'s')
  }
 }
 r.old={KeyG:keys.KeyG,KeyX:keys.KeyX,KeyZ:keys.KeyZ}
}
