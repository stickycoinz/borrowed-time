export function rng(seed){let a=seed|0;return ()=>((a=Math.imul(a,1664525)+1013904223>>>0)/4294967296)}
export function inventory(layout,seed){
 const r=rng(seed),pick=a=>a[Math.floor(r()*a.length)]
 const pools={deposit:['Bearer bond','Silver watch','Opera pearls','Ivory comb'],gold:['Mint bar','Sovereign roll'],jewel:['Ruby solitaire','Emerald brooch','Pearl collar'],contraband:['Forged seal','Uncut sapphire','Smuggled opal'],luggage:['Cufflinks','Hat pin','Love letters','Brass compass'],chips:['Club plaques','House chips']}
 const items=layout.containers.flatMap(c=>Array.from({length:c.slots},(_,i)=>({id:c.id+'.'+i,location:c.id,name:pick(pools[c.pool]),owner:1+Math.floor(r()*100),rare:false})))
 const rare=pick(items);Object.assign(rare,{name:'The Midnight Star',rare:true})
 return items
}
export const wheel=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26]
export function spin(bet,r=Math.random){
 const index=Math.floor(r()*37),n=wheel[index],color=!n?'green':index%2?'red':'black'
 const won=bet===n||n!==0&&[color,n%2?'odd':'even',n<=18?'low':'high'].includes(bet)
 return {n,color,index,net:won?(typeof bet==='number'?35:1):-1}
}
export function deck(r=Math.random){
 const a=Array.from({length:52},(_,i)=>'23456789TJQKA'[i%13]+'CDHS'[Math.floor(i/13)])
 for(let i=51;i;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a
}
export function total(a){let n=a.reduce((s,c)=>s+Math.min(10,'A23456789TJQK'.indexOf(c[0])+1),0);return n<=11&&a.some(c=>c[0]=='A')?n+10:n}
export function blackjack(r=Math.random){
 const cards=deck(r),draw=()=>cards.pop(),player=[draw(),draw()],dealer=[draw(),draw()]
 let net=null
 if(total(player)==21||total(dealer)==21)net=total(player)==total(dealer)?0:total(player)==21?1.5:-1
 return {player,dealer,get net(){return net},act(a){
 if(net!==null)throw Error('Round over')
 if(a==='hit'){player.push(draw());if(total(player)<21)return}
 else if(a!=='stand')throw Error('Action')
 if(total(player)>21){net=-1;return}
 while(total(dealer)<17)dealer.push(draw())
 net=total(dealer)>21?1:Math.sign(total(player)-total(dealer))
 }}
}
export function pokerScore(hand){
 const v=hand.map(c=>'23456789TJQKA'.indexOf(c[0])+2).sort((a,b)=>b-a)
 const counts=v.map(x=>v.filter(y=>x===y).length).sort((a,b)=>b-a)
 const flush=hand.every(c=>c[1]===hand[0][1]),low=v.join()==='14,5,4,3,2',straight=low||new Set(v).size===5&&v[0]-v[4]===4
 const rank=straight&&flush?8:counts[0]===4?7:counts[0]===3&&counts[3]===2?6:flush?5:straight?4:counts[0]===3?3:counts[2]===2?2:counts[0]===2?1:0
 const count=x=>v.filter(y=>x===y).length
 const order=low?[5,4,3,2,1]:v.slice().sort((a,b)=>count(b)-count(a)||b-a)
 return order.reduce((s,x)=>s*15+x,rank)
}
