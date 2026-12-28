// Opt-in local regression route. No test code runs on a normal crossing.
export async function trial(p,s,d,i,cam,keys,renderer){
 const out=document.createElement('div');out.style.cssText='position:fixed;z-index:99999;top:16%;left:2%;background:#142226;color:white;padding:14px;font:16px monospace;max-width:85%';document.body.append(out)
 const report=t=>{out.textContent='Route check | '+t}
 let times=[],last=0,stage='',results=[]
 const frame=async()=>{const t=await new Promise(requestAnimationFrame);if(last)times.push(t-last);last=t}
 const wait=async(f)=>{let t=performance.now();while(!f()){await frame();if(performance.now()-t>12000)throw Error('timeout '+stage+' '+p.currentDeck+' '+p.position.toArray().map(n=>n.toFixed(2)))}}
 const place=async(x,y,z)=>{p.teleport(x,y,z);cam.snapTo(p.position,0);await frame();await frame()}
 const walk=async(key,f)=>{keys[key]=true;try{await wait(f)}finally{keys[key]=false}}
 const segment=name=>{if(times.length){times.sort((a,b)=>a-b);results.push(stage+' '+[.5,.95,1].map(n=>Math.round(times[Math.ceil(n*times.length)-1])).join('/'));times=[]}stage=name;report(stage+' '+results.join(' | '))}
 try{
 segment('warmup')
 for(let n=0;n<45;n++)await frame()
 await place(-1,0,-9.96)
 segment('door')
 const v=s.doorVisuals.get('D.fore1corr.core'),c=i.collisionWorld.collidersById.get('col.'+v.portal.leaf)
 for(let dir of [1,-1]){
 await walk(dir>0?'KeyW':'KeyS',()=>Math.abs(p.position.z+10.91)<.35)
 if(!c.active||i.nearestPrompt?.portal!==v.portal)throw Error('prompt '+i.nearestPrompt?.label)
 i.interact(p,null,cam.getForwardXZ())
 await wait(()=>{if(v.angle<1&&!c.active)throw Error('early release');return v.angle===1})
 await walk(dir>0?'KeyW':'KeyS',()=>dir*(p.position.z+10.91)<-.83)
 if(!i.toggleDoor(v.portal,p.role).ok)throw Error('close')
 await wait(()=>v.angle===0)
 }
 await place(-3.6,0,3.43)
 segment('stairs')
 for(let cycle=0;cycle<2;cycle++){
 await walk('KeyW',()=>p.currentDeck==='C'&&p.position.z< -3.38)
 await walk('KeyS',()=>p.currentDeck==='D'&&p.position.z>3.38)
 }
 await place(-5.8,0,-4.05)
 segment('lift')
 await walk('KeyS',()=>p.position.z> -2.45)
 for(const dest of ['B','D','B','D']){
 if(!p.inLift||!i.dispatchLiftToDeck(dest))throw Error('board')
 await wait(()=>!i.lift.moving&&!i.lift.waiting&&p.currentDeck===dest&&s.liftGateMeshes.get(dest).position.x<=-1.16)
 }
 await walk('KeyW',()=>p.position.z< -3.9)
 segment('PASS')
 report('PASS | median/p95/max ms | '+results.join(' | ')+' | '+s.loadedChunks.size+' cached | '+renderer.info.render.calls+' calls')
 }catch(e){report('FAIL '+e.message+' | '+results.join(' | '));console.error(e)}
}