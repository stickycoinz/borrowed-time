import {deck,pokerScore} from './Meridian.js?v=20261223-wheel1'
const titles=['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush']
const category=h=>Math.floor(pokerScore(h)/15**5)
export const rank=h=>titles[category(h)]
export function compare(a,b){
 return pokerScore(a)-pokerScore(b)
}
function discard(h){
 const strength=category(h)
 if(strength>=4)return []
 const groups=h.map(c=>h.filter(b=>b[0]===c[0]).length)
 const low=h.map((_,i)=>i).filter(i=>groups[i]===1).sort((a,b)=>'23456789TJQKA'.indexOf(h[a][0])-'23456789TJQKA'.indexOf(h[b][0]))
 if(!strength)for(const suit of 'CDHS')if(h.filter(c=>c[1]===suit).length===4)return low.filter(i=>h[i][1]!==suit)
 return low.slice(0,3)
}
export class Draw{
 constructor(stake,random=Math.random,players=3){
  this.random=random;this.cards=deck(random);this.hands=Array.from({length:players},()=>this.cards.splice(0,5))
  this.phase='draw';this.selected=new Set();this.stake=stake;this.pot=players*stake;this.cost=stake;this.folded=[];this.winners=[]
 }
 toggle(i){
  if(this.phase!=='draw'||i<0||i>4)return
  if(this.selected.has(i))this.selected.delete(i)
  else if(this.selected.size<3)this.selected.add(i)
 }
 draw(){
  if(this.phase!=='draw')return
  this.counts=this.hands.map((h,j)=>{
   const out=j?discard(h):[...this.selected]
   for(const i of out)h[i]=this.cards.pop()
   return out.length
  })
  this.selected.clear();this.phase='bet'
 }
 finish(action){
  if(this.phase==='done'||(this.phase!=='bet'&&action!=='fold'))return
  if(action==='fold')this.folded.push(0)
  if(action==='bet'){
   this.cost+=this.stake;this.pot+=this.stake
   for(let i=1;i<this.hands.length;i++){
    const kind=category(this.hands[i]),high=Math.floor(pokerScore(this.hands[i])/15**4)%15
    if(kind>=2||this.random()<(kind?high>=9?.92:.65:.18))this.pot+=this.stake
    else this.folded.push(i)
   }
  }
  for(let j=0;j<this.hands.length;j++)if(!this.folded.includes(j)){
   const diff=this.winners.length?compare(this.hands[j],this.hands[this.winners[0]]):1
   if(diff>0)this.winners=[j];else if(!diff)this.winners.push(j)
  }
  this.phase='done'
  return (this.winners.includes(0)?Math.ceil(this.pot/this.winners.length):0)-this.cost
 }
}
