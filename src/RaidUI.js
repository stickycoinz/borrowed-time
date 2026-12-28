import {patrons} from './Salon.js?v=20261223-wheel1'
import {drawRoute} from './Wayfinder.js?v=20261223-wheel1'
import {openWatch} from './Watch.js?v=20261223-wheel1'
import {jobs,arms,tree} from './Loadout.js?v=20261223-wheel1'
import {HAND_RIGS_CATALOG as rigs} from './AnimationController.js?v=20261223-wheel1'
import {label,money} from './Raid.js?v=20261223-wheel1'
const $=id=>document.getElementById(id)
export function panel(r,clear,camera){
 const box=$('contract'),line=$('runLine'),bar=$('risk'),hint=$('runHint'),read=$('readout')
 const who=label(r.quarry)
 let index=0,busy=0
 const name=()=>{$('selectedRig').textContent=rigs[index].label;$('rigRank').textContent=(index+1)+' / '+rigs.length+'   ·   '+rigs[index].role.toUpperCase()}
 const select=async step=>{index=(index+step+rigs.length)%rigs.length;name();busy++;$('board').disabled=true
 try{await r.p.anim.loadRig(index);r.hud.setActiveRigUI(rigs[index].id)}finally{if(!--busy)$('board').disabled=false}}
 $('prevRig').onclick=()=>select(-1);$('nextRig').onclick=()=>select(1);name()
 function options(id,list,key,info){
  const buttons=list.map(([title],idx)=>{const b=document.createElement('button');b.textContent=title;b.onclick=()=>{r[key]=idx;paint()};$(id).append(b);return b})
  function paint(){buttons.forEach((b,n)=>b.className=n===r[key]?'chosen':'');$(info).textContent=list[r[key]][1]+(key==='job'&&!r.job?' Look for '+who+'.':'')}
  paint()
 }
 options('jobs',jobs,'job','instructions');options('arms',arms,'weapon','armInfo')
 const nodes=[]
 tree.forEach(([branch,title,desc,pre],n)=>{
  if(pre===-1){const col=document.createElement('div');col.className='branch';col.innerHTML='<div>'+branch+'</div>';$('tree').append(col);nodes.push(col)}
  const b=document.createElement('button');b.onclick=()=>{r.train(n);refresh()};nodes[nodes.length-1].append(b);tree[n][4]=b
 })
 function refresh(){
  $('points').textContent=r.points+' POINTS'
  tree.forEach(([,title,desc,pre,b],n)=>{const owned=r.skills.includes(n);b.disabled=owned||r.points<1||(pre!==-1&&!r.skills.includes(pre));b.className=owned?'trained':'';b.innerHTML=(owned?'✓ ':pre===-1?'+ ':'↳ ')+title+'<span>'+desc+'</span>'})
 }
 refresh();$('balance').textContent=money(r.bank)+' banked';box.hidden=false
 r.npcs.group.visible=false
 r.preview=dt=>{
   const a=r.p.position;r.p.anim.update(dt,0,false,false,0);r.p.modelSlot.rotation.y=-.24+Math.sin(performance.now()*.0006)*.14
   camera.position.set(a.x,a.y+1.13,a.z+2.64);camera.lookAt(a.x,a.y+.72,a.z)
   camera.setViewOffset(innerWidth,innerHeight,innerWidth*.265,0,innerWidth,innerHeight)
 }
 $('watch').onclick=()=>{r.watch=openWatch(r);$('watch').textContent=r.watch?'Watch ready':'Allow pop-ups';$('watch').disabled=!!r.watch}
 function depart(){clear();r.audio.unlock();r.npcs.group.visible=true;camera.clearViewOffset();r.p.modelSlot.rotation.y=r.p.facing;box.hidden=true;$('arHud').hidden=false}
 $('club04').onclick=async()=>{
   if(busy||r.phase!=='brief')return
   const b=$('club04');b.disabled=true;b.textContent='Opening club…';r.audio.unlock()
   try{await r.s.prepare(['A']);if(r.phase!=='brief')return
    depart();r.job=3;r.start();r.time=600;r.p.teleport(0,10.8,40.14,Math.PI,'A');document.body.classList.add('contractLive')
   }catch(e){b.disabled=false;b.textContent='Retry casino';console.error(e)}
 }
 $('cargo04').onclick=async()=>{
   if(busy||r.phase!=='brief')return
   const b=$('cargo04');b.disabled=true;b.textContent='Loading hold…'
   try{await r.s.prepare(['Lower']);if(r.phase!=='brief')return
    r.cargo=true;r.job=3;depart();r.start();r.p.teleport(5.46,-10.8,37,Math.PI,'Lower');document.body.classList.add('contractLive')
   }catch(e){b.disabled=false;b.textContent='Retry cargo';console.error(e)}
 }
 $('board').onclick=()=>{depart();r.start();document.body.classList.add('contractLive')}
 $('storyOnly').onclick=()=>{depart();r.phase='story';patrons(r)}
 r.onEnd=()=>{
  $('club04').hidden=true;$('cargo04').hidden=true;$('watch').hidden=true;clear();document.exitPointerLock?.();box.hidden=false;$('arHud').hidden=true
  $('briefTitle').textContent=r.payout?'Safe passage':'Contract lost'
  $('choices').hidden=true;$('portrait').hidden=true;$('profile').textContent=r.reason+' · +'+r.earned+' skill points'
  $('profile').textContent+=' — '+(r.bag.map(x=>x.name+'  '+money(x.value)).join('   /   ')||'Empty pockets')+'   —   '+(r.payout?'Banked '+money(r.payout):'Forfeited '+money(r.value))
  $('balance').textContent=money(r.bank)+' in reserve'
  $('board').textContent='New crossing';$('board').onclick=()=>location.reload()
  $('storyOnly').hidden=true
 }
 return ()=>{if(r.phase!=='live')return
 const tag=(key,point,text,height,limit)=>{
  const el=$(key);el.hidden=true
  if(!point||r.p.position.distanceTo(point)>limit||!r.clear(r.p.position,point))return
  const vec=point.clone();vec.y+=height;vec.project(camera)
  if(vec.z>1||vec.z< -1||Math.abs(vec.x)>.93||Math.abs(vec.y)>.9)return
  el.style.left=50+50*vec.x+'%';el.style.top=50-50*vec.y+'%';el.textContent=text;el.hidden=false
 }
 drawRoute(r,camera)
 const safe=$('dispatch'),d=r.dispatch
 safe.hidden=!d
 if(d){
   safe.querySelector('div').textContent=d.done||(!d.near?'Move to the box on the writing desk':d.hold?'Release F in the green zone':'Hold F, then release on green · Miss triggers alarm')
   safe.querySelector('i').style.left=(d.center-.115)*100+'%'
   safe.querySelector('em').style.left=d.cursor*100+'%'
   safe.querySelector('section').hidden=!!d.done||!d.near
 }
 const mark=r.focus
 tag('guestRing',r.job===3?null:mark?.pos,mark?.down?'STUNNED':mark&&r.scans.has(mark.id)?mark===r.quarry?'QUARRY':mark===r.hunter?'PURSUER':'GUEST':'◇',1.91,7.2)
 tag('signalPin',r.signal,'◆   SIGNAL',1.22,17)
 if(r.job!==3)for(let j=0;j<3;j++){const item=r.cases[j];tag('case'+j,item.g.visible?item.pos:null,'✧  '+money(item.value),.24,4.8)}
 const t=Math.ceil(r.time),secs=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
 const status=r.secured?'EXTRACT NOW':r.job?jobs[r.job][0]:(r.known?'CONFIRMED':'FIND')+'   /   '+who
 line.textContent=status+'     ·     '+money(r.value)+'     ·     '+secs
 read.textContent=r.threat+'   /   '+r.witnesses.length+' watching   /   '+Math.ceil(r.heat)+'% suspicion'
 bar.style.width=r.heat+'%'
 $('cover17').style.color=r.blending?'#86e6c2':r.recognized?'#ff967a':'#ffdfaa'

 read.style.color=r.catchTime>0||r.heat>=65?'#ff967a':'#fff5de'
 hint.textContent=r.prompt
  hint.classList.toggle('grabNow',r.prompt?.includes('GRAB & KNOCK OUT')||false)
 $('gun17').textContent='X   '+arms[r.weapon][0]+'   '+(r.cd>0?Math.ceil(r.cd)+'s':r.ammo===Infinity?'Ready':r.ammo+' left')+'     /     G   Coin ×'+r.spares
 $('cover17').textContent=r.p.isHiding?'Hidden · Z to leave':(r.cover?'Z   Hide here     /     ':'')+(r.blending?'Blended · '+r.nearby+' guests':r.block||'Hold SPACE · Join '+r.nearby+' guests')
 $('grip').style.width=(r.catchTime?r.catchTime/1.65:r.join&&!r.blending?r.join:r.progress)*100+'%'
 const note=$('emblem')
 const c=r.cross,host=c.host,active=c.tables.filter(t=>t.stage==='accepted')
 const card=$('whisper')
 const tips=c.chair?'L   Leave table':c.follow?'B   Leave party':[c.nearTable()?'L   Sit down':'',c.nearGroup()?'B   Follow guests':''].filter(Boolean).join('    /    ')
 if(c.chair?.casino)$('cover17').textContent='In cover · Seated with guests'
 else if(tips||r.blending)$('cover17').textContent=(tips||'Blended')+(r.blending?(host?'   ·   T   Talk':''):'   ·   Space   Blend')
 const spot=r.p.shelter?.spot
  if(r.holdGuard)$('cover17').textContent='Subduing security'
  else if(spot)$('cover17').textContent=spot.label+'   ·   Z or E to leave'
  else if(r.cover?.label&&['bed','closet'].includes(r.cover.kind))$('cover17').textContent='Z   Hide '+r.cover.label.toLowerCase()
  else if(r.p.currentRoom?.kind==='cabins'&&!r.p.isHiding)$('cover17').textContent='Z   Hide beside a bed or closet'
  if(r.drag)$('cover17').textContent='Dragging guard   ·   Y to release'
  else if(spot==null&&r.cover?.body)$('cover17').textContent='Hiding spot occupied'
  const speech=c.say&&(c.time-c.spoke<7||c.conversation)
 card.hidden=!speech&&!active.length&&!c.warning
 if(!card.hidden){
  card.querySelector('b').textContent=c.warning|| (speech?(['The black pearls','The signed register','The final hand'][host?.i]||'Overheard aboard'):'Open leads')
  card.querySelector('div').textContent=(speech?c.say+'  ':'')+active.map(t=>'C'+t.cabin+(t.inside?' · pick lock':' · key')+' · '+Math.ceil(t.deadline-c.time)+'s').join('   /   ')
 }
 note.textContent=r.secured?'C aft • standard     /     Boat aft • 1.5x':r.job===3?'Room loot    £'+(c.proceeds||0)+' / £700':'D gallery   /   '+(r.scans.has(r.hunter.id)?'Avoid '+label(r.hunter):'Pursuer unknown')
 }
}