import {make,nodes} from '../assets/story/share.js?v=20261223-wheel1'
import {thiefContext,allowed,mode} from '../assets/story/rules.js?v=20261223-wheel1'
import {FAIR} from './Place.js?v=20261223-wheel1'
import {keyFor} from './Keys.js?v=20261223-wheel1'
const places={soup:['D','Dining saloon','D.saloon','D.hall'],nightcap:['A','Palm Court','A.palm','A.barback'],clock:['A','Lounge','A.lounge'],wax:['B','Grand staircase','B.hall'],register:['C','Purser’s office','C.purser','C.hall'],guest:['Lower','Mail room','Lower.mailroom','Lower.vestibule']}
const names={target:'Oscar Byrne',bookie:'Hugh Archer',fixer:'Anna Ward',porter:'Philip Wood',seller:'Sybil Palmer',collector:'Lillian Vale',reader:'Reader',watch:'Watch officer',spouse:'Companion',waiter:'Waiter',clerk:'Clerk',wine:'Wine steward',cook:'Cook',rival:'Rival',record:'Document'}
const doc={D:'bill',C:'register',B:'proof',E:'wages',A:'catalogue',Lower:'carbon',F:'index',Boat:'order'}
const $=id=>document.getElementById(id)
export async function voyage({getLiving=()=>null,audio,hud,player,interaction,clear}){
 const [book,voices]=await Promise.all(['loop','voice-by-key'].map(async f=>(await fetch('./assets/story/'+f+'.json')).json()))
 const state={},seen=new Set(),flags={},draw=mode(Math.floor(Math.random()*10000)),route=book.voyages[Math.floor(Math.random()*book.voyages.length)]
 const engine=make({seed:202612,motive:'claim',suspect:'collector',jewel:'The Bellamy sapphire',blackmail:'The missing wedding portrait',securities:'Unsigned railway bonds',featured:'The Vesper Diamond',stationName:'the purser’s desk',who:names})
 const words={...route,...book.bindings,...thiefContext([{id:1}],1).words}
 const fill=s=>(s||'').replace(/\{(\w+)\}/g,(_,k)=>{let v=book.variants[k];return v?v[flags[v[0]]?1:2]:words[k]??k})
 const find=(k,t)=>getLiving()?.mode==='live'?null:voices[k]?.text===t?voices[k]:null
 const panel=document.createElement('dialog');panel.id='casebook';document.body.append(panel)
 const key=document.createElement('button');key.id='storyKey';key.textContent='J   /   Story log';document.body.append(key)
 let generation=0,playing=null,timer=0,lastLine='',lastSpeaker='',active='',ended=false
 function stop(){generation++;clearTimeout(timer);if(playing){playing.onended=null;playing.stop();playing=null}}
 async function speak(v,done=()=>{}){
  stop();let rev=generation
  if(v&&!audio.muted){
   try{audio.unlock()
    const data=await fetch('./assets/story/audio/'+v.path.split('/').pop().replace('.wav','.ogg'))
    if(!data.ok)throw Error('Audio unavailable')
    const buffer=await audio.ctx.decodeAudioData(await data.arrayBuffer())
    if(rev!==generation)return
    const src=audio.ctx.createBufferSource();src.buffer=buffer;src.connect(audio.compressor);src.onended=()=>{if(rev===generation){playing=null;timer=setTimeout(done,320)}}
    playing=src;src.start();audio.sfxCount++;return
   }catch(e){console.warn('Using transcript',e)}
  }
  if(rev===generation)timer=setTimeout(done,Math.max(1700,(v?.seconds||2.7)*1000))
 }
 function el(tag,text,cls=''){const b=document.createElement(tag);b.className=cls;b.textContent=text;panel.append(b);return b}
 function button(text,f,cls=''){let b=el('button',text,cls);b.onclick=()=>{audio.unlock();f()};return b}
 function close(){if(ended)return;stop();panel.close();clear();key.hidden=false}
 function page(kicker,title,body){
  stop();clear();document.exitPointerLock?.();panel.replaceChildren();key.hidden=true
  if(!panel.open)panel.showModal();panel.scrollTop=0
  if(!ended)button('×',close,'dismiss')
  el('small',kicker);el('h2',title);if(body)el('p',body)
 }
 panel.oncancel=e=>{e.preventDefault();close()}
 function sequence(lines,i=0){
  if(i>=lines.length)return
  const l=lines[i],v=find(l.key,l.text),p=el('p','', 'spoken')
  let b=document.createElement('strong');b.textContent=v?.speaker||l.speaker;p.append(b,document.createTextNode(l.text))
  p.onclick=()=>speak(v,()=>{if(!p.nextElementSibling?.classList.contains("spoken"))sequence(lines,i+1)})
  panel.insertBefore(p,panel.querySelector('button:not(.dismiss)'))
  speak(v,()=>sequence(lines,i+1))
 }
 function log(){
  const ship=getLiving()
  if(ship && ship.mode!=='classic'){
    if(ship.mode!=='live'||ship.isModalOpen())return
    page(FAIR?'WORLD’S FAIR, CHICAGO   /   1893':'RMS TITANIC   /   APRIL 14–15, 1912','Your heist','You’re a thief from the future. Your disguise and what you know determine which stories people believe.')
    el('p',ship.dom.leadChip.textContent)
    const leads=[...ship.dom.jobs.children].map(e=>(e.classList.contains('done')?'✓  ':'')+e.lastChild.textContent)
    if(leads.length){el('h3','Your leads');for(const l of leads.filter(l=>!l.startsWith('???')))el('p',l);if(!FAIR&&leads.some(l=>l.startsWith('???')))el('p','More to find · Talk to passengers on D Deck')}
    for(const [head,lines] of ship.goals?.notes()||[]){el('h3',head);for(const line of lines)el('p',line)}
    if(FAIR){
     el('h3','The treasury vault');for(const line of ship.vault.notes())el('p',line)
     el('h3','How it works');el('p','Tap '+keyFor('KeyE')+' to talk. Behind somebody, press '+keyFor('KeyF')+' to pick their pocket or '+keyFor('Kill')+' to kill them. Press '+keyFor('Space')+' while you run to roll clear of a shot.')
     el('p','The lights fail at 8:11 PM. After that there are three ways out: the cabs at the far end of the Midway, the evening train, and the lake steamer. Be on one of them, or lose your haul.')
     button('Back to the fair',close);return
    }
    el('h3','How it works')
    el('p','Tap E to talk. Behind somebody, press F to pick their pocket or V to kill them. Press Space while you run to roll clear of a shot. Press E at the Reception strongbox to try the dial or use the key.')
    el('p','Climb the Grand Staircase or take the lift to Boat Deck. Head to starboard and press E beside lifeboat 1 or 2. Be aboard before 12:40 AM or lose your haul.')
    el('p','Casino profit · $' + ship.casinoProfit().toLocaleString('en-US') + ' included in haul. Free chips do not count.');
    button('Back to the ship',close)
    return
  }
  page('BORROWED TIME   /   '+player.currentDeck+' DECK','Story log','Choose a conversation in your current room. Visit the other locations to unlock their stories.')
  for(let [k,[d,label,...rooms]] of Object.entries(places)){
   const here=rooms.includes(player.currentRoom?.id),ready=here||state[k]
   let b=button((seen.has(k)?'✓  ':state[k]?'Resume   ·   ':'')+book.titles[k]+'   /   '+d+'   ·   '+label,()=>scene(k,state[k]||book.starts[k]),ready?'available':'')
   b.disabled=!ready
  }
  button('The Twelfth Share    /    Inspect '+doc[player.currentDeck]+' record',()=>interview('record',0))
  if(engine.S.flags.length>2)el('p','Case notes    ·    '+engine.S.flags.slice(2).map(f=>f.replace(/([A-Z])/g,' $1')).join('  /  '))
  if(lastLine)el('p',lastSpeaker+'    ·    '+lastLine)
 }
 function scene(k,id,lead=[]){
  flags.staff=player.role!=='passenger';flags.hasLoot=interaction.lootCollected.size>0
  if(id==='guest'){flags[draw]=true;id=draw==='fatal'?'crate':draw==='loose'?'supper':'still'}
  const n=book.nodes[id];state[k]=id
  page(book.titles[k]+'   /   '+fill(n.place),fill(n.beat)||book.titles[k])
  const lines=lead.concat(n.turns.map((t,i)=>({key:k+'|'+id+'.turn.'+i+'|'+t.who+'|',speaker:book.cast[t.who]?.[0]||t.who,text:fill(t.line)})))
  function choose(o,i){
   const go=()=>{for(let flag of o.effect||[])flags[flag]=true
    const text=fill(o.text),key=k+'|'+id+'.choice.'+i+'.0|player|'
    scene(k,o.next,find(key,text)?[{text,key,speaker:'You'}]:[])}
   if(o.seconds===30){page(book.titles[k],'Waiting at the bar','Stay for thirty seconds or close to leave.');let t=30,p=el('p','30');function tick(){p.textContent=String(--t);if(t>0)timer=setTimeout(tick,1000);else go()}timer=setTimeout(tick,1000)}
   else go()
  }
  if(n.input){let field=el('input','');field.placeholder='Three digits';field.maxLength=3;field.inputMode='numeric';button('Try combination',()=>{let i=field.value===String(route.code)?0:1;choose(n.options[i],i)})}
  else n.options.forEach((o,i)=>{if(allowed(o,flags))button(fill(o.text),()=>choose(o,i))})
  if(!n.options.length){seen.add(k);interaction.cluesDiscovered.add(k);button('Return to the ship',close)}
  button('Story log',log,'quiet');sequence(lines)
 }
 const shareKey=(id,role)=>'The-Twelfth-Share|'+id+'|'+role+'|'
 function interview(role,seed=0,id=null){
  const facts=['at.'+doc[player.currentDeck],'outfit.'+player.role]
  if(interaction.lootCollected.size)facts.push('carryingFeatured')
  const ctx={facts,values:{memoryText:'Last seen in the saloon.',lastCache:'aft cabin trunk',activeCache:'forward cabin trunk',d1:1,d2:2,d3:3}}
  const entries=engine.entries(role,ctx)
  id=id||entries[seed%entries.length]
  if(!id){page('THE TWELFTH SHARE',names[role],'Nothing more to say for now.');button('Story log',log);return}
  let n=engine.open(id,role,ctx),text=n.line
  page('THE TWELFTH SHARE   /   '+player.currentDeck+' DECK',names[role],lastLine||'')
  n.options.forEach(o=>button(o.text,()=>{
    const result=n.choose(o.i,cmd=>{if(cmd==='@walk')engine.add('onWalk');else if(cmd.startsWith('@d'))engine.add(cmd.slice(1));return true})
    const reply=result.reply||'The conversation ends.'
    page('THE TWELFTH SHARE',names[role])
    if(result.next!=='EXIT')button('Continue',()=>interview(role,0,result.next))
    button('Return to the ship',close);button('Story log',log,'quiet')
    let choice=shareKey(id+'.choice.'+o.i,'player')
    sequence([...(find(choice,o.text)?[{text:o.text,key:choice,speaker:'You'}]:[]),{text:reply,key:shareKey(id+'.reply.'+o.i,role),speaker:names[role]}])
  }))
  sequence([{text,key:shareKey(id+'.line',role),speaker:names[role]}])
 }
 key.onclick=()=>{if(!hud.pauseOpen&&!hud.mapOpen&&!hud.blackjackOpen){audio.unlock();log()}}
 window.addEventListener('keydown',e=>{
  if(document.querySelector('#meridian[open],#register[open]'))return
    if(panel.open){e.stopImmediatePropagation();if(e.code==='Escape'||e.code==='KeyJ'&&!e.repeat&&e.target.tagName!=='INPUT'){e.preventDefault();close()}return}
  if(!document.getElementById('contract').hidden)return
  if(e.code==='KeyJ'&&!e.repeat)key.click()
 },true)
 interaction.talk=(npc,entry,i)=>{lastLine=entry.line;lastSpeaker=entry.speaker}
 function finish(won){
  ended=true;page('BORROWED TIME   /   VOYAGE REPORT',won?'Signal received':'Extraction missed',interaction.lootCollected.size+' valuables   ·   '+seen.size+' stories closed   ·   '+interaction.cluesDiscovered.size+' leads')
  button('Start a new crossing',()=>location.reload())
 }
 return {get open(){return panel.open},update(){
  const face=getLiving()?.mode==='live'?'<kbd>J</kbd>&nbsp; Notes':'J   /   Story log';if(key._face!==face){key._face=face;key.innerHTML=face}
  key.hidden=!!getLiving()?.isModalOpen()||panel.open||hud.pauseOpen||hud.mapOpen||hud.blackjackOpen||hud.hudHidden
  if(ended||interaction.raid||getLiving()&&getLiving().mode!=='classic')return
  if(interaction.objectives.every(o=>o.done))finish(true)
  else if(interaction.extractionCountdown===0)finish(false)
 }}
}