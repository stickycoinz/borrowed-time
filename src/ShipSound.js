import { FAIR } from './Place.js?v=20261223-wheel1';
// Base air resonance, structural rumble, air level, machinery level, propeller pulse.
// MERGE NOTE (Borrowed Time integration): Cody had every continuous white/pink-noise bed removed from the game.
// Codex's Sounds of the Ship builds its room tone from five looping filtered-noise layers, so those beds are kept
// silent here. Deck tone/motor hum (oscillators), footsteps and the short occasional detail sounds still play.
const NOISE_BEDS_ENABLED=false;
const decks = {
 Boat:[780,84,.055,.024,.004], A:[510,91,.049,.04,.005],
 B:[355,76,.04,.05,.006], C:[270,86,.047,.068,.008],
 D:[460,106,.055,.09,.012], E:[620,118,.061,.123,.018],
 F:[390,98,.072,.16,.024], Lower:[235,130,.086,.22,.041]
};
// Name, surface, local resonances, local gain, rhythmic modulation, details.
const spaces={
 open:['teak',250,1380,.22,.17,'rigging'],
 glass:['teak',190,580,.1,.14,'frame'],
 bridge:['wood',360,915,.057,.12,'paper'],
 quiet:['carpet',185,460,.024,.08,'timber'],
 books:['carpet',260,560,.025,.12,'paper'],
 office:['wood',410,860,.033,.16,'paper'],
 cards:['carpet',380,890,.092,.38,'chips'],
 dining:['wood',450,1050,.096,.29,'crystal'],
 cafe:['tile',640,1450,.079,.34,'cup'],
 lounge:['carpet',385,780,.071,.22,'crystal'],
 berths:['wood',175,415,.049,.11,'timber'],
 common:['wood',375,845,.108,.47,'cup'],
 kitchen:['tile',1020,3250,.081,.7,'pan'],
 wash:['tile',360,2180,.113,.81,'water'],
 bath:['tile',810,1780,.028,.2,'water'],
 engine:['grate',109,258,.29,2.08,'piston'],
 turbine:['grate',218,985,.155,3.24,'steam'],
 boiler:['steel',175,2430,.16,.59,'steam'],
 pumps:['grate',124,520,.21,1.26,'piston'],
 coal:['steel',130,476,.14,.39,'grit'],
 cargo:['wood',150,310,.089,.15,'chain'],
 vault:['steel',120,295,.035,.14,'lock'],
 store:['wood',204,390,.042,.18,'timber'],
 linen:['wood',300,790,.036,.17,'cloth'],
 china:['wood',275,560,.045,.13,'cup'],
 lift:['steel',158,640,.071,.44,'cable'],
 moving:['steel',97,386,.21,2.9,'cable'],
 stairs:['wood',315,690,.067,.2,'frame'],
 hall:['carpet',320,605,.051,.145,'timber'],
 service:['steel',212,680,.081,.27,'pipe'],
 passage:['wood',275,486,.063,.17,'frame']
};
const rules=[
 [/^boat\.deck|^a\.deck|open promenade/,'open'],[/enclosed promenade/,'glass'],
 [/bridge approach/,'bridge'],[/library|reading lounge/,'books'],[/purser|post office|mail and specie/,'office'],
 [/meridian|smoking|card room/,'cards'],[/dining|restaurant$|la carte/,'dining'],
 [/cafe|back bar/,'cafe'],[/palm court|reception/,'lounge'],[/bath/,'bath'],
 [/galley|pantry/,'kitchen'],[/laundry/,'wash'],[/general room|common room|mess/,'common'],
 [/engine room/,'engine'],[/turbine/,'turbine'],[/boiler/,'boiler'],[/pump room/,'pumps'],
 [/coal/,'coal'],[/specie|vault|guard room/,'vault'],[/lift/,'lift'],[/stair/,'stairs'],
 [/baggage|cargo|loading hold/,'cargo'],[/wardrobe|linen|closet/,'linen'],[/china|wine store/,'china'],
 [/store|lamp room/,'store'],[/passage|corridor|gallery|entrance/,'corridor'],
 [/bunks|berths|quarters|porters/,'berths'],[/stateroom|cabin|officer|suite|sitting room/,'cabin']
];
// Underworld re-dressing (integration): these rooms no longer match their original ship.json names.
const UNDERWORLD={ 'E.mess':'cards','F.fore1port':'cards','D.aft1port':'cards','F.dining':'lounge','E.stores':'lounge',
 'Lower.vault':'vault','Lower.aft1stbd':'vault','Lower.aft1port':'vault','Lower.aft3stbd':'cargo' };
export function zone(deck,room,stairs=false,moving=false){
 const rid=typeof room==='string'?room:room?.id;
 if(!moving&&!stairs&&UNDERWORLD[rid])return {type:UNDERWORLD[rid],surface:spaces[UNDERWORLD[rid]][0]};
 const name=typeof room==='string'?room:(room?.id||'')+' '+(room?.name||'');
 const key=moving?'moving':stairs?'stairs':rules.find(([re])=>re.test(name.toLowerCase()))?.[1];
 const crew=['E','F','Lower'].includes(deck);
 const type=key==='cabin'?(crew?'berths':'quiet'):(!key||key==='corridor')?
   FAIR?(room?.kind==='promenade'||!room?'passage':deck==='CastleCellar'?'service':'hall'):(deck==='Lower'||deck==='E'?'service':deck==='F'||deck==='Boat'?'passage':'hall'):key;
 const surface=type==='stairs'&&crew?'grate':spaces[type][0];
 return {type,surface}
}

// Short, spatially scattered sounds. Each burst uses a fresh stretch of noise.
function hit(a,out,time,freq,level,length,pan,noise=false,end=freq,attack=.003){
 const c=a.ctx,s=noise?c.createBufferSource():c.createOscillator(),g=c.createGain(),p=c.createStereoPanner();
 const f=noise?c.createBiquadFilter():s;
 if(noise){s.buffer=a.noiseBuffer;f.type='bandpass';f.Q.value=.92;s.connect(f)}
 f.frequency.setValueAtTime(freq,time);f.frequency.exponentialRampToValueAtTime(end,time+length);
 p.pan.value=pan;g.gain.setValueAtTime(0,time);g.gain.linearRampToValueAtTime(level,time+attack);
 g.gain.exponentialRampToValueAtTime(.00001,time+length);
 f.connect(g).connect(p).connect(out);
 if(noise)s.start(time,Math.random()*.85);else s.start(time);
 s.stop(time+length+.01)
}
const steps={
 // impact, sole, scuff, first resonance, resonance length
 carpet:[310,76,630,0,0],wood:[740,122,1060,282,.14],teak:[550,104,870,194,.19],
 tile:[1770,145,2350,937,.099],steel:[1200,91,1420,418,.27],grate:[1960,119,2680,673,.33]
};
export function step(a,surface,intensity){
 const [impact,sole,scuff,ring,len]=steps[surface]||steps.carpet;
 const k=.935+Math.random()*.13,level=intensity*(ring?1:.65),t=a.ctx.currentTime;
 a.heelSide=-(a.heelSide||1);
 const play=(d,f,v,l,n=false,end=f)=>hit(a,a.compressor,t+d,f*k,v*level,l,a.heelSide*.09,n,end*k);
 play(0,impact,.38,.078,true,impact*.65);play(.002,sole,.086,.135,false,sole*.53);
 play(.051,scuff,.165,.104,true,scuff*.67);
 if(ring){play(.004,ring,.032,len);play(.009,ring*1.61,.013,len*.63)}
 if(surface==='grate')play(.058,817,.024,.15);
 if(surface==='tile')play(.079,1310,.073,.076,true)
}
// Wading: a dull slap and a trickle.
export function splash(a,intensity){
 const t=a.ctx.currentTime,k=.85+Math.random()*.3,pan=Math.random()*.4-.2;
 hit(a,a.compressor,t,640*k,.3*intensity,.16,pan,true,240,.012);
 hit(a,a.compressor,t+.07,1500*k,.12*intensity,.2,-pan,true,700,.02);
}
// A lurch: plates and glasses go over, somewhere near on the passenger decks, dull iron below.
export function smash(a,deck){
 const t=a.ctx.currentTime,below=['E','F','Lower'].includes(deck);
 hit(a,a.compressor,t,82,.34,.5,0,false,38,.02);
 for(let i=0;i<9;i++){
  const d=.25+i*.09+Math.random()*.12,pan=Math.random()*1.6-.8,f=below?320+Math.random()*300:1700+Math.random()*2300;
  hit(a,a.compressor,t+d,f,.1*(1-i*.07),.09,pan,true,f*.7);hit(a,a.compressor,t+d,f*1.3,.016,.22,pan);
 }
}
function detail(a,kind,out){
 const t=a.ctx.currentTime,pan=Math.random()*1.4-.7,k=.91+Math.random()*.18;
 const note=(d,f,v,l,end=f)=>hit(a,out,t+d,f*k,v,l,pan,false,end*k);
 const rustle=(d,f,v,l,end=f)=>hit(a,out,t+d,f*k,v,l,pan,true,end*k,.016);
 switch(kind){
 case 'crystal':case 'cup':case 'pan':case 'lock':{
   const f={crystal:2250,cup:1370,pan:582,lock:319}[kind];
   for(const d of [0,.12+Math.random()*.14]){
    rustle(d,f,.087,.09);note(d,f,.017,.28);note(d,f*1.52,.01,.17)
   }break}
 case 'chips':for(let i=0;i<5;i++){const d=i*.067;rustle(d,3300,.18,.047);note(d,1340+i*34,.013,.048)}break;
 case 'rigging':rustle(0,820,.24,1.23,255);note(.24,331,.006,.5,278);rustle(.47,510,.13,.16);break;
 case 'cloth':case 'paper':case 'grit':{
   const f=kind==='paper'?3050:kind==='cloth'?960:550;
   rustle(0,f,.12,.37,f*.54);rustle(.19,f*.7,.09,.33,f);break}
 case 'timber':case 'frame':rustle(0,390,.15,.54,185);note(.08,184,.012,.35,250);rustle(.38,205,.09,.19);break;
 case 'steam':rustle(0,3290,.19,1.45,720);rustle(.17,1910,.135,.85,1570);break;
 case 'piston':for(const d of [0,.32]){rustle(d,330,.19,.27);note(d,106,.053,.3,63)}break;
 case 'water':for(const d of [0,.27]){note(d,734,.013,.135,1450);rustle(d,1270,.093,.18)}break;
 case 'cable':case 'chain':case 'pipe':for(let i=0;i<(kind==='chain'?4:2);i++){
   const d=i*.104;rustle(d,770,.147,.095);note(d,kind==='pipe'?230:548+i*76,.014,.36)
 }break
 }
}

export function soundscape(a){
 const c=a.ctx,bus=c.createGain();bus.connect(a.compressor);
 const tone=c.createOscillator(),motor=c.createGain();tone.type='triangle';tone.connect(motor).connect(bus);
 tone.frequency.value=51;motor.gain.value=0;tone.start();
 // Replace settings on the same few filters rather than starting new loops per doorway.
 function layer(pan,low=false){
  const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain(),stereo=c.createStereoPanner();
  source.buffer=a.noiseBuffer;source.loop=true;source.playbackRate.value=.89+Math.random()*.21;
  if(NOISE_BEDS_ENABLED){source.loop=true;source.start(0,Math.random()*2)} // beds stay unstarted (silent) in this merge
  filter.type=low?'lowpass':'bandpass';filter.Q.value=.73;gain.gain.value=0;stereo.pan.value=pan;
  source.connect(filter).connect(gain).connect(stereo).connect(bus);
  const mod=c.createOscillator(),depth=c.createGain();mod.connect(depth).connect(gain.gain);depth.gain.value=0;mod.start();
  return (freq,level,rate,amount=.23)=>{
    const t=c.currentTime;
    if(!NOISE_BEDS_ENABLED)level=0;
    for(const [param,target] of [[filter.frequency,freq],[gain.gain,level],[mod.frequency,rate],[depth.gain,amount*level]])
      param.setTargetAtTime(target,t,.28)
  }
 }
 const air=layer(-.19),hull=layer(0,true),left=layer(-.51),right=layer(.51),stress=layer(0);
 let key='',next=0,duck=-1,kind='';
 return function update(deck,room,stairs,lift,phase,quiet,water){
  const id=[deck,room?.id||room,!!stairs,lift,phase,water].join('/');
  if(key!==id){
   key=id;
   const {type}=zone(deck,room,stairs,lift),[airHz,bass,roomVol,lowVol,hum]=decks[deck]||decks.D;
   const [,lo,hi,v,hz,event]=spaces[water?'open':type];
   a.currentZone=water?'water':type;
   const closed=['quiet','books','vault','linen'].includes(type);
   air(airHz,water?0:roomVol,.115);hull(bass,water?0:lowVol*(closed ? .53:1),.41);
   motor.gain.setTargetAtTime(water?0:lift ? .041:hum,c.currentTime,.22);
   tone.frequency.setTargetAtTime(lift?82:48+airHz*.009,c.currentTime,.16);
   left(lo,v,hz,.51);right(hi,v*.64,hz*1.38,.57);
   stress(water?297:phase===2?173:118,water ? .23:phase===2 ? .165:phase===1 ? .075:0,.31,.68);
   kind=event;next=c.currentTime+.55+Math.random()*1.25;
  }
  const level=quiet ? .29:1;
  if(duck!==level){bus.gain.setTargetAtTime(level,c.currentTime,.14);duck=level}
  if(c.currentTime>=next&&!a.muted&&!quiet){
   const urgent=phase>0&&!water;
   detail(a,urgent&&['chips','cup','crystal','pan'].includes(kind)?'frame':kind,bus);
   next=c.currentTime+(urgent?1.3:2.6)+Math.random()*(urgent?2.4:5.3)
  }
 }
}

