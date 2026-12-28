// Scene beds stay on the master bus. The clock takes priority over room activity.
export function sceneFor(room,t,water){
 if(water)return '';   // over: silence. A screaming loop used to run on here until the page was closed.
 if(t>=300)return 'panic';
 if(t>=150)return 'alarm';
 if(['A.club','A.smoking'].includes(room))return 'casino';
 // Downstairs underworld rooms (integration): gambling rings and velvet clubs use the betting-chatter bed.
 if(['E.mess','F.fore1port','D.aft1port','F.dining','E.stores'].includes(room))return 'casino';
 if(['D.saloon','B.aft1port','D.hall','D.fore1port','D.stairfore','A.lounge','A.hall','B.aft1stbd'].includes(room))return 'dining';   // the public rooms: heard only as far as there are people near you
 return '';
}
// Crowd beds follow the people actually around the player. Before, a room's bed played at full volume
// from its room id alone, so an empty dining saloon or card room sounded packed.
// heard = people within earshot, weighted by distance (NPCManager visible NPCs, see main.js).
// Dining/casino chatter is silent with nobody there and full at ~8 people. Alarm and panic keep a
// small floor (bells and distant shouting carry through the hull) and fill in as people get close.
// The floors were .45/.3: an emptied saloon blared 'help!' at half volume while nobody was there.
const FULL_AT=8;
export function crowdLevel(scene,heard){
 if(!scene)return 0;
 const near=Math.min(1,Math.max(0,heard)/FULL_AT);
 if(scene==='alarm')return .1+.9*near;
 if(scene==='panic')return .14+.86*near;
 return near<.06?0:Math.pow(near,.7);
}
export function crowdMixer(a){
 let ctx,master,filter,detail,people,scene='',revision=0,loop,phrase,at=0,last='',pos=0,level=-1;
 const cache=new Map(),order={};
 function read(name){
   if(!cache.has(name))cache.set(name,fetch('./assets/beds/'+name).then(res=>{
    if(!res.ok)throw Error(name);return res.arrayBuffer()
   }).then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>{
     let energy=0,channel=buffer.getChannelData(0);
     for(let i=0;i<channel.length;i+=4)energy+=channel[i]*channel[i];
     return {buffer,rms:Math.sqrt(energy*4/channel.length)}
   }).catch(err=>{console.warn('Crowd track missing',err);return null}));
   return cache.get(name)
 }
 function stop(node){
   if(!node)return;
   node.g.gain.setTargetAtTime(0,ctx.currentTime,.16);node.src.stop(ctx.currentTime+.8)
 }
 function start(data,bed,pan){
   const src=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner();
   src.buffer=data.buffer;src.loop=bed;
   p.pan.value=pan;
   g.gain.value=0;g.gain.setTargetAtTime(Math.min(2,(bed ? .08:scene==='alarm'||scene==='panic'?.045:.085)/Math.max(.003,data.rms)),ctx.currentTime,bed ? .32:.015);
   src.connect(g).connect(p).connect(bed?filter:detail);
   src.start(0,bed?Math.random()*data.buffer.duration:0);
   return {src,g}
 }
 let lastHeard=0;
 const update=function(mode,room,t,quiet,underwater,heard=FULL_AT){
   lastHeard=heard;
   if(!a.ctx||!a.compressor)return;
   if(!ctx){
    ctx=a.ctx;master=ctx.createGain();filter=ctx.createBiquadFilter();detail=ctx.createGain();
    people=ctx.createGain();filter.connect(people);people.connect(master);detail.connect(filter);master.connect(a.compressor)
   }
   const over=mode==='foundering',next=['foundering','live','classic'].includes(mode)?sceneFor(room,t,over):'';
   const now=ctx.currentTime;
   if(next!==scene){
    const token=++revision;scene=next;stop(loop);stop(phrase);loop=phrase=null;
    at=now+1.8;
    // alarm.mp3 and panic.mp3 are recordings of people screaming: never looped (owner's rule: no blaring screams, no constant loops).
    // After the alarm only the spoken lines below are heard, now and then, and only from people near you.
    if(scene&&scene!=='alarm'&&scene!=='panic')read(scene+'.mp3').then(data=>{if(token===revision&&data)loop=start(data,true,0)});
   }
   if(!scene)return;
   const want=crowdLevel(scene,heard);   // at sea too: heard = swimmers near you (LastWatch)
   if(Math.abs(want-level)>.02){level=want;people.gain.setTargetAtTime(want,now,.6)}
   const privateRoom=['quiet','books','vault','berths','engine','cargo','store','linen','boiler'].includes(a.currentZone);
   const key=[scene,privateRoom,quiet,underwater].join('/');
   if(key!==last){
    last=key;const distant=privateRoom||underwater;
    filter.frequency.setTargetAtTime(distant?920:12500,now,.22);
    master.gain.setTargetAtTime((quiet ? .16:1)*(distant ? .32:1),now,.14);
    detail.gain.setTargetAtTime(quiet||distant?0:.84,now,.07)
   }
   // A voice phrase needs someone to say it: at least two people close by.
   if(now<at||quiet||privateRoom||over||a.muted||heard<2)return;
   const token=revision;
   const i=order[scene]??0;order[scene]=(i+1)%4;
   at=now+(t>=150?14:8)+(i%2?5:0)+Math.random()*1.4;
   read(scene+i+'.wav').then(data=>{
    if(data&&revision===token)phrase=start(data,false,i%2 ? .38:-.38)
   })
 };
 update.state=()=>({scene,level:+level.toFixed(2),heard:+lastHeard.toFixed(1),voices:lastHeard>=2});
 return update
}
