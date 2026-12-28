import {THREE as T} from './three.js?v=20261223-wheel1'
// Local asymmetric play. A second display gets a gallery view without the thief's HUD.
export function openWatch(r){
 const w=window.open('','_blank','popup,width=920,height=590')
 if(!w)return false
 const doc=w.document
 doc.title='Borrowed Time · The Watch'
 doc.body.style.cssText='margin:0;background:#06171c;color:#f2ddae;font:16px Georgia;text-align:center;display:grid;align-content:center;height:100vh'
 doc.body.innerHTML='<h3>THE WATCH &nbsp; / &nbsp; Find the thief among the guests</h3><div style="margin:auto;position:relative;width:min(100vw,142vh)"><canvas width="960" height="540" style="width:100%;display:block;cursor:crosshair"></canvas><span style="pointer-events:none;position:absolute;transform:translate(-50%,-50%);font:28px Arial;color:#fff;text-shadow:1px 1px 3px #000">＋</span></div><p>Waiting for boarding · Click a suspect or use left stick and A</p>'
 const canvas=doc.querySelector('canvas'),cursor=doc.querySelector('span'),msg=doc.querySelector('p')
 const ctx=canvas.getContext('2d'),cam=new T.PerspectiveCamera(60,16/9,.09,160)
 let x=.5,y=.5,next=0,miss=0,lock=0,old=false,angle=0,was=false,ready=false
 const cast=new T.Raycaster(),point=new T.Vector2()
 function accuse(){
  if(!ready||r.phase!=='live'||r.elapsed<lock||miss>=3)return
  point.set(x*2-1,1-y*2);cast.setFromCamera(point,cam)
  const candidates=r.npcs.npcs.filter(n=>n.visible).map(n=>n.model)
  if(!r.p.isHiding)candidates.push(r.p.anim.model)
  const hit=cast.intersectObjects(candidates,true)[0]
  if(!hit)return
  const a=cam.position,b=hit.point
  if(r.c.sight(r.p.currentDeck,a,b,.01)<.98)return
  let obj=hit.object
  while(obj&&obj!==r.p.root)obj=obj.parent
  if(obj){
   msg.textContent='Thief identified · The Watch wins'
   r.finish(false,'Identified by the second player · The Watch wins')
  }else{
   miss++;lock=r.elapsed+8
   msg.textContent=miss===3?'Three false reports · Your watch is over':'Innocent guest · Wait eight seconds'
  }
 }
 canvas.onclick=e=>{const box=canvas.getBoundingClientRect();x=(e.clientX-box.left)/box.width;y=(e.clientY-box.top)/box.height;accuse()}
 canvas.oncontextmenu=e=>{e.preventDefault();angle=1-angle}
 return (renderer,now)=>{
  if(w.closed||r.phase!=='live'||miss>=3){
   if(!w.closed&&r.phase==='escaped')msg.textContent='The thief escaped with £'+r.payout
   return
  }
  const pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean)
  if(pad){
   const drift=a=>Math.abs(a)>.16?a*.024:0
   x=T.MathUtils.clamp(x+drift(pad.axes[0]),0,1);y=T.MathUtils.clamp(y+drift(pad.axes[1]),0,1)
   if(pad.buttons[0]?.pressed&&!old)accuse()
   old=pad.buttons[0]?.pressed
   if(pad.buttons[1]?.pressed&&!was)angle=1-angle
   was=pad.buttons[1]?.pressed
  }
  cursor.style.left=x*100+'%';cursor.style.top=y*100+'%'
  if(now<next||r.phase!=='live')return
  next=now+100
  const p=r.p,h=r.s.getDeckFloor(p.currentDeck)
  if(r.elapsed>=lock)msg.textContent=p.currentDeck+' deck · '+(3-miss)+' reports left · Click or A to accuse · Right click or B to reverse view'
  const side=angle?-1:1
  cam.position.set(-1.35,h+2.24,side*9.45);cam.lookAt(.7,h+1.23,side*3.25)
  const visible=p.modelSlot.visible,opacity=p.anim.opacity
  p.modelSlot.visible=!p.isHiding;p.anim.setOpacity(1)
  const hidden=r.npcs.npcs.filter(n=>n.visible&&!n.root.visible)
  for(const n of hidden)n.root.visible=true
  renderer.render(r.scene,cam)
  ctx.drawImage(renderer.domElement,0,0,960,540)
  for(const n of hidden)n.root.visible=false
  p.modelSlot.visible=visible;p.anim.setOpacity(opacity)
  ready=true
 }
}
