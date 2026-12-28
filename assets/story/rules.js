function mode(i){if(!Number.isInteger(i)||i<0||i>=10000)throw Error('draw');return i===0?'fatal':i<=500?'loose':'sealed'}
function approach(ms,inside,free,met){return inside&&ms>30000&&free&&!met}
function allowed(o,s){return !o.when||(o.when.startsWith('!')?!s[o.when.slice(1)]:!!s[o.when])}

function choose(a,s,code,v){return a.input?a.options[code===v.code?0:1]:a.options.filter(o=>allowed(o,s))}
function thiefContext(party,id){
const p=party.find(a=>a.id===id)
if(!p||new Set(party.map(x=>x.id)).size!==party.length)throw Error('Unknown or duplicate thief')
const h=p.history||{},n=party.length,history=!!(h.visits||h.loot||h.crime||h.death||h.relation)
const relationLine=({bound:'You held the lid down until the wax set. I could hear your breathing through the wood.',betray:'You sold me one of your own. The watch was worth very little.',dead:'I still have your tag. I took it off you with my teeth.',smuggled:'I remember the light in the receiving bay. I have been trying to find it again.',spared:'You got Paul away from me. He died in the water two hours later.'})[h.relation]||'I leave a line blank for what you do next.'
return {multi:n>1,history,words:{
recognition:history?'I know that return number. '+(h.coat&&p.coat&&h.coat!==p.coat?'Last time, '+h.coat+'. Tonight, '+p.coat+'.':'I wondered when you’d come back.'):'A return tag I haven’t seen before. Do sit down.',
crewLine:n===1?'Just you tonight. Shall I take the other cup away?':'I count '+n+' of you on this crossing. One ship, '+n+' different ways home.',
memory:h.relation?relationLine:h.visits?'I have '+h.visits+' earlier '+(h.visits===1?'crossing':'crossings')+' against your number.':'I’ll start a fresh page for you.',
lootLine:h.loot?'The last prize I saw you take was '+h.loot+'.':'I have no entry for stolen goods under your number.',
crimeLine:h.crime?'One entry in the margin. '+h.crime:'No witness has given me anything I can use against you.',
deathLine:h.death?'The last time I saw you die, it was '+h.death+'.':'How you die is still a blank on this page.',
relationLine}}
}
function rememberThief(party,id,flags,run){
const p=party.find(x=>x.id===id)
if(!p||!run)throw Error('Missing thief or voyage')
if(p.history?.lastRun===run)return party
const h={...p.history,lastRun:run,visits:(p.history?.visits||0)+1,coat:p.coat}
if(flags.watchAcquired)h.loot='my silver watch'
if(flags.silverAcquired)h.loot='the silver miniature'
if(flags.betray)h.crime='You sold a companion’s route.'
if(flags.dead)h.death=flags.consumed?'beside the unopened freight':'in my arms'
const rel=['bound','betray','dead','smuggled'].find(k=>flags[k])||(flags.dinerSafe?'spared':null)
if(rel)h.relation=rel
return party.map(x=>x.id===id?{...x,history:h}:x)}
export {mode,approach,allowed,choose,thiefContext,rememberThief}