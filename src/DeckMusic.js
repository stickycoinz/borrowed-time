import { FAIR } from './Place.js?v=20261223-wheel1';
// One cue per deck. Only decode visited decks and keep three recently heard buffers.
/** The Fair has no score of its own yet: it borrows the ship's. */
const SCORE={Fair:'D',Intramural:'D',Englewood:'C',Castle2:'F',Castle3:'F',CastleCellar:'Lower'};
export function deckMusic(audio) {
  const cache=new Map(), slider=document.getElementById('scoreVolume');
  let bus,active,requested,revision=0,level=-1;
  try {slider.value=localStorage.getItem('bt.score.level')??'.5'} catch {}
  slider.oninput=()=>{try{localStorage.setItem('bt.score.level',slider.value)}catch{}};
  const gain=(value)=>{if(level!==value){level=value;bus.gain.setTargetAtTime(value,audio.ctx.currentTime,.19)}};
  async function load(deck){
    if(cache.has(deck))return cache.get(deck);
    const response=await fetch('./assets/music/'+deck+'.mp3');
    if(!response.ok)throw Error(deck+' music '+response.status);
    const buf=await audio.ctx.decodeAudioData(await response.arrayBuffer());
    // Fold the last second into the first for a smooth repeat. Masters remain intact.
    const len=buf.sampleRate;
    for(let i=0;i<buf.numberOfChannels;i++){
      const data=buf.getChannelData(i);
      for(let j=0;j<len;j++){
        const a=j/len*Math.PI*.5;
        data[j]=data[data.length-len+j]*Math.cos(a)+data[j]*Math.sin(a);
      }
    }
    cache.set(deck,buf);
    if(cache.size>3)cache.delete(cache.keys().next().value);
    return buf
  }
  function play(deck,buf){
    const c=audio.ctx,now=c.currentTime;
    if(active){
      const {src,amp}=active;
      if(amp.gain.cancelAndHoldAtTime)amp.gain.cancelAndHoldAtTime(now);else{const v=amp.gain.value;amp.gain.cancelScheduledValues(now);amp.gain.setValueAtTime(v,now)}   // Firefox has no cancelAndHold: the first deck's music used to play on for ever there
      amp.gain.linearRampToValueAtTime(0,now+1.6);
      src.stop(now+1.65);active=null
    }
    if(!buf)return;
    const src=c.createBufferSource(),amp=c.createGain();
    src.buffer=buf;src.loop=true;src.loopEnd=buf.duration-1;
    src.connect(amp).connect(bus);
    amp.gain.setValueAtTime(0,now);const trim={D:1,C:.9,B:.8,A:.93,Boat:1,E:1.9,F:.88,Lower:1.55};
    amp.gain.linearRampToValueAtTime(trim[deck]||1,now+1.6);
    src.start(0,1);active={deck,src,amp}
  }
  return function update(deck,quiet){
    if(FAIR)deck=SCORE[deck];
    if(!audio.ctx||!audio.compressor)return;
    if(!bus){bus=audio.ctx.createGain();bus.gain.value=0;bus.connect(audio.compressor)}
    gain(Number(slider.value)*(quiet ? .36 : 1.1));
    if(requested===deck)return;
    requested=deck;const token=++revision;
    if(!deck)return play(null,null);
    if(deck===active?.deck)return;
    load(deck).then(buf=>{if(revision===token)play(deck,buf)}).catch(err=>{console.warn('Score unavailable',err);if(revision===token)play(null,null)})
  }
}
