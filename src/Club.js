import {glow} from './Kit.js?v=20261223-wheel1'
import {getShipTextures} from './ShipTextures.js?v=20261223-wheel1'
import {near,join,seated,stand,talk,tables,describe} from './Salon.js?v=20261223-wheel1'
import {Draw,rank} from './Draw.js?v=20261223-wheel1'
import {THREE as T,loadGLB} from './three.js?v=20261223-wheel1'
import {blackjack,total,spin,wheel} from './Meridian.js?v=20261223-wheel1'
let rotor,ball
export async function installClub(s,g){
 s.felt=[[-2.45,37.95,1.11],[2.52,37.8,1.16],[2.46,33.52,1.16],[-2.82,33.51,1.16]].map(([x,z,y])=>{
 const pile=new T.Group();pile.position.set(x,10.8+y,z+.35)
 const coin=new T.CylinderGeometry(.055,.055,.015,16)
 for(let j=0;j<6;j++){let m=new T.Mesh(coin,new T.MeshStandardMaterial({color:j%2?0xeab65c:0x942b32}));m.position.y=.015*j;pile.add(m)}
 g.add(pile);return pile})
 const root=(await loadGLB('./assets/ship13/Meridian.glb')).scene
 root.position.set(-4,.015,51);root.updateMatrixWorld(true)
 rotor=s.clubRotor=root.getObjectByName('Roulette_spindle');ball=root.getObjectByName('Ivory_ball')
 const batches=new Map()
 function gather(o){
  if(o===rotor||o===ball)return
  if(o.isLight)s.kit.lights.push(['A.aft',o.getWorldPosition(new T.Vector3()).toArray(),o.color.toArray(),2.35,7])
  if(o.isMesh){
   const geo=o.geometry,m=o.material
   if(!batches.has(m))batches.set(m,{p:[],n:[],i:[]})
   const {p,n,i}=batches.get(m),offset=p.length/3,a=new T.Vector3(),nm=new T.Matrix3().getNormalMatrix(o.matrixWorld)
   for(let j=0;j<geo.attributes.position.count;j++){
    a.fromBufferAttribute(geo.attributes.position,j).applyMatrix4(o.matrixWorld);p.push(a.x,a.y,a.z)
    a.fromBufferAttribute(geo.attributes.normal,j).applyNormalMatrix(nm);n.push(a.x,a.y,a.z)
   }
   if(geo.index)for(let j of geo.index.array)i.push(offset+j)
   else for(let j=0;j<geo.attributes.position.count;j++)i.push(offset+j)
  }
  o.children.forEach(gather)
 }
 gather(root)
 for(const [m,{p,n,i}] of batches){
  let geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));geo.setIndex(i)
  const part=new T.Mesh(geo,getShipTextures().upgradeMaterial(glow([m])[0]));part.receiveShadow=true;part.castShadow=/velvet|felt/.test(m.name);g.add(part)
 }
 for(const o of [rotor,ball])if(o){const f=new T.Group();f.matrix.copy(o.parent.matrixWorld);f.matrixAutoUpdate=false;f.add(o);g.add(f)}
 function box(w,h,d,y,color){
  const part=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}))
  part.position.set(0,y,35);g.add(part)
 }
 box(12.1,.12,14.1,13.98,0x38261e);box(12.2,.06,14.2,14.07,0xbb8851)
 const c=document.createElement('canvas');c.width=1024;c.height=112
 const ctx=c.getContext('2d');ctx.fillStyle='#0e2628';ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle=ctx.fillStyle='#f1ce89';ctx.strokeRect(5,5,1014,102);ctx.font='54px Georgia';ctx.textAlign='center';ctx.fillText('♦     T H E   M E R I D I A N   C L U B     ♦',512,75)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 const sign=new T.Mesh(new T.PlaneGeometry(5.2,.57),new T.MeshBasicMaterial({map:tex}));sign.position.set(0,13.56,42.04);g.add(sign)
}
const el=document.createElement('dialog'),tip=document.createElement('div')
el.id='meridian';tip.id='clubTip';tip.hidden=true;document.body.append(el,tip)
let chips=500,stake=20,bet='red',type,hand,rolling=false,msg='',last=[],sound
let poker,table,players,ship,generation=0
const isPoker=()=>table?.i>=2
function showDraw(){
 const names=['You',...players],h=poker,done=h?.phase==='done',live=h&&!done,drawing=h?.phase==='draw'
 const count=h?.selected.size||0
 const opponents=players.map((n,i)=>{
  const j=i+1,fold=h?.folded.includes(j),show=done&&!fold&&!h.folded.includes(0)
  return '<section><small>'+n+' · '+(fold?'Folded':show?rank(h.hands[j]):h?.counts?'Drew '+h.counts[j]:'At the table')+'</small><div class="hand">'+(show?h.hands[j]:Array(5).fill(null)).map(card).join('')+'</div></section>'
 }).join('')
 const yours=(h?.hands[0]||Array(5).fill(null)).map((v,i)=>'<button data-do="card'+i+'" aria-pressed="'+!!h?.selected.has(i)+'" '+(drawing?'':'disabled')+'>'+card(v)+'</button>').join('')
 const status=!h?'Five-card draw · Each player antes the same amount':drawing?'Select up to three cards to replace or keep all five':done?msg:'Check for showdown or bet another '+stake+' chips'
 const actions=drawing?button('draw',count?'Replace '+count:'Keep all five',true):live?button('fold','Fold')+button('check','Check')+button('bet','Bet '+stake,true,chips<stake*2):chips<2?button('reset','New stack · 500'):button('deal','Deal',true,chips<stake)
 el.innerHTML='<header><div><small>THE MERIDIAN CLUB   /   FIVE-CARD DRAW</small><h2>'+type+'</h2></div><div><small>Chips</small><b>'+chips+'</b></div><div><small>Pot</small><b>'+(h?.pot||0)+'</b></div>'+button('leave',live?'Fold & return':'Back to seat')+'</header><main><div class="rivals">'+opponents+'</div><small>Your hand   ·   '+(h?rank(h.hands[0]):'Waiting for deal')+'</small><div class="hand mine">'+yours+'</div></main><div class="result" role="status">'+status+'</div><footer><div><small>Ante</small>'+[...new Set([chips<10?2:10,20,50,100])].map(n=>button('stake'+n,n,n===stake,live||n>chips)).join('')+'</div><div>'+actions+'</div></footer><small>Play chips only   ·   Back at your seat, press T for a lead</small>'
}
function endDraw(action){
 const delta=poker.finish(action)
 if(delta===undefined)return
 chips+=delta;ship?.settleCasino(delta)
 const names=['You',...players]
 msg=poker.winners.map(j=>names[j]).join(' & ')+(poker.winners.length>1?' split the pot':poker.winners[0]===0?' win':' wins')+'   ·   '+(delta>=0?'+':'')+delta+' chips'
 if(delta>0)sound.playChipClink()
}
function handleDraw(a){
 if(a==='leave')return leave()
 if(a==='reset'&&chips<2){chips=500;stake=20;poker=null}
 else if(a.startsWith('stake')){stake=+a.slice(5);poker=null}
 else if(a==='deal'&&chips>=stake){poker=new Draw(stake,Math.random,1+players.length);sound.playCardSnap()}
 else if(a.startsWith('card'))poker.toggle(+a.slice(4))
 else if(a==='draw'){poker.draw();sound.playCardSnap()}
 else if(['bet','check','fold'].includes(a))endDraw(a)
 showDraw()
}
const rumor=document.createElement('div')
rumor.id='clubLead';rumor.hidden=true;document.body.append(rumor)
export const club={
 resetLiving(living){
  generation++;ship=living;chips=500;stake=20;last=[];poker=null;hand=null;msg='';rolling=false;bet='red';
  if(el.open)el.close();
  if(seated())stand();
  tip.hidden=rumor.hidden=true;
 },
 get open(){return el.open},
 hint(p,r,hidden){
  const t=seated(),local=p?.currentRoom?.id==='A.club'
  const off=hidden||el.open||!p||!r||!['live','story'].includes(r.phase)
  tip.hidden=!!(off||p.currentDeck!=='A'||p.position.z<27||p.position.z>45)
  const leads=tables.filter(q=>q.state==='active')
  rumor.hidden=!!(off||!t?.chat&&!leads.length)
  if(!rumor.hidden){
   const text=t?.chat?(t.guests.find(n=>n?.seated)?.name||t.names[0])+'   /   '+t.title+'\n'+describe(t):'CLUB LEADS   ·   '+leads.map(q=>'C'+q.cabin+(r.i?.living?.mode==='live'?'  +$'+q.bonus:'  +£'+q.bonus)).join('   /   ')+'\nKey received · Search the marked cabin on C Deck'
   if(rumor.textContent!==text)rumor.textContent=text
  }
  if(tip.hidden)return
  const a=near(p)
  const text=t?t.name+'   ·   Blended   /   E  Play    T  Talk    L  Stand':a?a.name+'   ·   L  Sit & blend    E  Play':local?'Poker at the rear   ·   Roulette & blackjack up front   ·   L  Sit':'Meridian Club   ·   Enter from the stern'
  if(tip.textContent!==text)tip.textContent=text
 },
 key(p,code){
  if(seated()&&code==='KeyT'){talk();return true}
  if(seated()&&code==='KeyL'){stand();return true}
  if(seated()&&['KeyW','KeyS','KeyD','KeyA','KeyB','KeyX','KeyF','KeyG','KeyZ','KeyR'].includes(code))stand()
  if(code==='KeyL'&&p.currentRoom?.id==='A.club'){
   const t=near(p);if(t)join(t);else tip.textContent='Move closer to an empty stool'
   return true
  }
  return false
 },
 enter(p,a,clear){
  const t=near(p);if(!t||p.isHiding)return false
  if(!seated()&&!join(t))return true
  clear();document.exitPointerLock?.();table=t;players=t.guests.filter(n=>n?.seated&&!n.down).map(n=>n.name);type=t.name;sound=a;hand=null;poker=null;msg='';stake=Math.min(stake,chips-chips%2)||10
  render();el.showModal();return true
 }
}

function leave(){
 if(rolling)return
 if(isPoker()&&poker&&poker.phase!=="done")endDraw("fold")
 if(hand&&hand.net===null){hand.act('stand');settle(hand.net)}
 el.close()
}
el.oncancel=e=>{e.preventDefault();leave()}
function settle(net){
 const amount=net*stake;chips+=amount;ship?.settleCasino(amount)
 msg=amount===0?'Push   ·   Stake returned':(amount>0?'Won '+amount:'Lost '+(-amount))+' chips'
 if(hand?.net===1.5)msg='Blackjack!   ·   '+msg
 if(amount>0)sound.playChipClink()
}
function card(c){
 if(!c)return '<i class="back">♦</i>'
 const suit='CDHS'.indexOf(c[1])
 return '<i class="'+([1,2].includes(suit)?'ruby':'')+'">'+(c[0]==='T'?'10':c[0])+'<span>'+'♣♦♥♠'[suit]+'</span></i>'
}
const button=(id,text,selected=false,disabled=false)=>'<button data-do="'+id+'" class="'+(selected?'on':'')+'" '+(disabled?'disabled':'')+'>'+text+'</button>'
function render(){
 if(isPoker())return showDraw()
 const bj=type==='Blackjack',live=hand?.net===null,locked=live||rolling
 let field=''
 if(bj){
  for(let [who,cards] of [['Dealer',hand?(live?[hand.dealer[0],null]:hand.dealer):[null,null]],['Your hand',hand?.player||[null,null]]]){
   field+='<section><small>'+who+'   ·   '+(hand?total(cards.filter(Boolean)):'—')+'</small><div class="hand">'+cards.map(card).join('')+'</div></section>'
  }
 }else{
  field='<div class="roulette"><div class="disk"><canvas width="600" height="600"></canvas><strong>'+(last[0]?.n??'♦')+'</strong></div><div><small>Choose a bet   ·   '+String(bet).toUpperCase()+'</small><div class="odds">'+['red','black','odd','even','low','high'].map((x,i)=>button('bet'+x,['Red','Black','Odd','Even','1–18','19–36'][i],x===bet,rolling)).join('')+'</div><div class="numbers">'+Array.from({length:37},(_,i)=>button('num'+i,i,bet===i,rolling)).join('')+'</div><small>Recent   ·   '+(last.map(q=>q.n).join('  /  ')||'—')+'</small></div></div>'
 }
 const min=chips<10?2:10
 const actions=live?button('hit','Hit')+button('stand','Stand'):chips<2?button('reset','New stack · 500'):button('play',bj?'Deal':'Spin',true,rolling||stake>chips)
 el.innerHTML='<header><div><small>THE MERIDIAN CLUB    /    A DECK</small><h2>'+type+'</h2></div><div><small>Table chips</small><b>'+chips+'</b></div>'+button('leave',live?'Stand & return':'Back to seat',false,rolling)+'</header><main>'+field+'</main><div class="result" role="status">'+(msg||(bj?'Blackjack pays 3:2   ·   Dealer stands on 17':'Single number pays 35:1   ·   Outside bets pay 1:1'))+'</div><footer><div><small>Stake</small>'+[...new Set([min,20,50,100])].map(n=>button('stake'+n,n,n===stake,locked||n>chips)).join('')+'</div><div>'+actions+'</div></footer><small>Play chips only   ·   Shared between tables   ·   Esc to leave</small>'
 if(!bj)paintWheel()
}
function paintWheel(){
 const ctx=el.querySelector('canvas').getContext('2d'),step=2*Math.PI/37
 ctx.translate(300,300)
 for(const [i,n] of wheel.entries()){
  ctx.fillStyle=i===0?'#157052':i%2?'#ac3934':'#15222a'
  ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,295,-Math.PI/2-step/2,-Math.PI/2+step/2);ctx.closePath();ctx.fill();ctx.strokeStyle='#d6ad68';ctx.lineWidth=2;ctx.stroke()
  ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 28px Georgia';ctx.fillText(n,0,-247);ctx.rotate(step)
 }
 ctx.beginPath();ctx.arc(0,0,226,0,Math.PI*2);ctx.fillStyle='#39251e';ctx.fill();ctx.stroke()
 ctx.beginPath();ctx.arc(0,0,204,0,Math.PI*2);ctx.fillStyle='#0e3331';ctx.fill();ctx.stroke()
 ctx.canvas.style.transform='rotate('+(-360*(last[0]?.index||0)/37)+'deg)'
}
el.onclick=e=>{
 const a=e.target.closest('button')?.dataset.do
 if(!a||rolling)return
 if(isPoker())return handleDraw(a)
 if(a==='leave')return leave()
 if(a==='reset'&&chips<2){chips=500;stake=20;msg='';hand=null}
 if(a.startsWith('stake')){stake=+a.slice(5);msg='';hand=null}
 if(a.startsWith('bet')){bet=a.slice(3);msg=''}
 if(a.startsWith('num')){bet=+a.slice(3);msg=''}
 if(a==='play'&&stake<=chips){
  if(type==='Blackjack'){hand=blackjack();sound.playCardSnap();msg='Hit or stand';if(hand.net!==null)settle(hand.net)}
  else{
   const result=spin(bet),from=-360*(last[0]?.index||0)/37,to=1440-360*result.index/37
   rolling=true;msg='No more bets';render();sound.playChipClink()
   const canvas=el.querySelector('canvas'),start=performance.now()
   const round=generation;
   const frame=t=>{
    if(round!==generation)return;
    const u=Math.min(1,(t-start)/2700),turn=(to-from)*(1-(1-u)**4)
    canvas.style.transform='rotate('+(from+turn)+'deg)'
    if(rotor){rotor.rotation.y=-(from+turn)*Math.PI/180;rotor.updateMatrix()}
    if(ball&&rotor){const theta=4*Math.PI*(1-u)**2;ball.position.x=rotor.position.x+.47*Math.cos(theta);ball.position.z=rotor.position.z+.47*Math.sin(theta);ball.updateMatrix()}
    if(u<1)return requestAnimationFrame(frame)
    last.unshift(result);last.length=Math.min(last.length,6);rolling=false;settle(result.net);msg=result.n+' '+result.color+'   ·   '+msg;render()
   };requestAnimationFrame(frame);return
  }
 }
 if((a==='hit'||a==='stand')&&hand?.net===null){sound.playCardSnap();hand.act(a);if(hand.net!==null)settle(hand.net)}
 render()
}
