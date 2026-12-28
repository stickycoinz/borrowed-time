import { halfBeam } from './ShapeFix.js?v=20261223-wheel1';
import { THREE as T } from './three.js?v=20261223-wheel1';
import {sit} from './Sit.js?v=20261223-wheel1';
import {pistolOf,revolver} from './Pistol.js?v=20261223-wheel1';
import {clockAt} from './Sinking.js?v=20261223-wheel1';
import {tiltAt,floodDepth,FLOOD} from './ShipTilt.js?v=20261223-wheel1';
const V=T.Vector3, {sin,cos,abs,hypot}=Math, clamp=x=>Math.max(0,Math.min(1,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x));
import {createEscape} from './Escape.js?v=20261223-wheel1';
import {createEnding} from './Ending.js?v=20261223-wheel1';
import {hullAtSea} from './HullSkin.js?v=20261223-wheel1';
export function createSea(game){
 const {scene,camera,player:p,shipLoader:s,ocean,audio}=game,root=s.shipRoot,fore=s.foreGroup,aft=s.aftGroup;
 const Y=ocean.position.y,seam=s.data.break.line_z,up=new V(0,1,0);
 const localCam=camera.position.clone(),localRot=camera.quaternion.clone();
 let stage='live',flood=null,holdAt=null,holdBoat=0,swimmers=[],veil,clock=0,elapsed=0,cold=0,near=0,warning=0,done,timeShot=0,deckPiece,side,heading=0,jump,loss;
 const boats=[],keys={},world=new V(),tmp=new V(),camTo=new V(),look=new V(),crew=game.npcManager.npcs.filter(n=>n.model&&n.root&&!n.down);
 const hud=document.createElement('div');hud.id='seaHud';
 hud.innerHTML=`<style>
 body:has(#seaHud)>:not(#viewport):not(#seaHud){visibility:hidden!important}
 #seaHud{position:fixed;inset:0;pointer-events:none;z-index:2147483645;font:600 clamp(12px,1.8vw,17px)/1.4 system-ui;color:#fff4dd;text-align:center;box-shadow:inset 0 0 90px #0006;text-shadow:0 1px 4px #000}
 #seaHud header,#seaHud footer{position:absolute;left:50%;transform:translateX(-50%);max-width:96%;width:max-content;padding:9px 18px;background:#06111de0;border:1px solid #d3b57b66;border-radius:5px}
 #seaHud header{top:3%;color:#ffd396;letter-spacing:.06em}
 #seaHud footer{bottom:4%}#seaHud small{display:block;color:#bddeef;font:500 .86em system-ui;margin-top:4px}
 #seaHud label{position:absolute;padding:3px 7px;background:#051423df;border-radius:4px;color:#ffe3a6;transform:translate(-50%,-100%);font-size:.8em}
 </style><header></header><footer><b></b><small></small></footer><label></label><label></label>`;
 const head=hud.querySelector('header'),prompt=hud.querySelector('b'),help=hud.querySelector('small');
 function sound(duration,freq,volume,delay=0){
  const a=audio?.ctx;if(!a||!audio.compressor||a.state!=='running')return;
  const b=a.createBuffer(1,Math.ceil(a.sampleRate*duration),a.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-3*i/d.length);
  const n=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();n.buffer=b;f.frequency.value=freq;g.gain.value=volume;n.connect(f).connect(g).connect(audio.compressor);n.start(a.currentTime+delay)
 }
 function list(t){
  clock=t;const k=tiltAt(t),u=k.u;   // same tilt as play (ShipTilt), so the plunge carries on from it
  localCam.copy(camera.position);localRot.copy(camera.quaternion);
  root.position.y=k.y;root.rotation.set(k.pitch,0,k.roll);
  root.updateMatrixWorld(true);camera.position.applyMatrix4(root.matrixWorld);camera.quaternion.premultiply(root.quaternion);
  if(t>=330)camera.rotateZ(u*.07)
 }
 function restore(){
  root.position.y=0;root.rotation.set(0,0,0);camera.position.copy(localCam);camera.quaternion.copy(localRot)
 }
 const lifted=[];
 // Release the two existing boat hulls from the batched Boat Deck geometry.
 function launch(i,z,free=[]){   // free: benches left empty (the ending seats you on one)
  const g=new T.Group(),chunk=s.loadedChunks.get('Boat.main'),m=new T.Matrix4();
  g.name='Lifeboat '+i;
  for(const mesh of chunk.children){
   if(!mesh.isInstancedMesh)continue;
   const shape=[36,43,44].find(id=>s.shape(id)===mesh.geometry);if(!shape)continue;
   for(let j=0;j<mesh.count;j++){
    mesh.getMatrixAt(j,m);const q=new V().setFromMatrixPosition(m);
    if(abs(q.x-10)>.1||abs(q.z-z)>.1)continue;
    lifted.push({mesh,j,m:m.clone()});mesh.setMatrixAt(j,new T.Matrix4().makeScale(0,0,0));mesh.instanceMatrix.needsUpdate=true;
    if(shape===36){
     const part=new T.Mesh(mesh.geometry,mesh.material);m.decompose(part.position,part.quaternion,part.scale);part.position.sub(new V(10,15.3,z));g.add(part)
    }
   }
  }
  const plank=new T.MeshStandardMaterial({color:0x784924});
  const trim=new T.Mesh(s.shape(44),plank);trim.position.y=.45;g.add(trim);
  for(const side of [-1,1]){
   for(let j=-2;j<=2;j+=2){
    const ring=new T.Mesh(new T.TorusGeometry(.245,.063,7,24),new T.MeshStandardMaterial({color:0xc48146}));
    ring.rotation.y=Math.PI/2;ring.position.set(side*(halfBeam(j)+.04),.2,j);g.add(ring)
   }
  }
  for(let j=-3;j<=3;j++){
   const bench=new T.Mesh(new T.BoxGeometry(halfBeam(j*.9)*1.94,.1,.28),plank);bench.position.set(0,.48,j*.9);g.add(bench);
   if(free.includes(j))continue;
   const k=crew.findIndex(n=>j===0?['guard','officer'].includes(n.role):!['guard','officer'].includes(n.role));
   const n=crew.splice(Math.max(0,k),1)[0];if(!n)continue;
   g.add(n.root);n.root.visible=n.model.visible=true;n.root.position.set((j%2 ? 1 : -1)*(abs(j)===3 ? .1 : .25),j===0 ? .49 : -.04,j*.9);
   n.root.rotation.y=j===0?-Math.PI/2:(j%2&&j!==-3?Math.PI:0);   // the bow seat faces in: no feet through the hull
   n.model.rotation.y=0;   // drop the way they last faced on deck
   if(j!==0&&n.bt29){
    // Build 29 crew: seated rest clip on the bench (top 0.53 m in the boat, root 0.04 m below the boat floor).
    n.seated=true;n.bt29.seatStyle='SitRest';n.bt29.seatHip=n.seatHipFixed=.66
    for(let i=0;i<3;i++)n.bt29.update(1,0,true)
   }
   else if(j!==0)sit(n.model,j,0);
   else if(i===1){
    g.userData.officer=n.root;
    if(n.bt29){   // stand easy in the boat, revolver levelled down at the water
     n.bt29.setAct?.(null);for(let i=0;i<4;i++)n.bt29.update(1,0);
     g.userData.pistol=pistolOf(n.bt29);g.userData.pistol.aim(1,-.2)
    }else{
    const arm=n.model.getObjectByName('Arm1');
    if(arm)arm.rotation.set(-1.54,0,0);
    n.model.getObjectByName('Elbow1')?.rotation.set(0,0,0);
    const gun=revolver();gun.position.set(.22,1.39,.72);n.root.add(gun)
    }
   }
  }
  // A ship's lantern on a post at the stern: brass foot and hood, glass chimney, a small flame.
  const lamp=new T.Group(),brass=new T.MeshStandardMaterial({color:0xb98a45,metalness:1,roughness:.38});lamp.position.set(0,1,3.12);
  const lathe=(p,m)=>{const o=new T.Mesh(new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),20),m);lamp.add(o);return o};
  lathe([[0,-.13],[.085,-.13],[.09,-.115],[.072,-.095],[.075,-.05],[.05,-.035],[0,-.03]],brass);
  lathe([[.07,.125],[.078,.135],[.06,.165],[.03,.185],[.032,.21],[.018,.222],[0,.224]],brass);
  lathe([[.052,-.04],[.066,0],[.07,.045],[.063,.09],[.058,.13]],new T.MeshStandardMaterial({color:0xffe2b0,transparent:true,opacity:.22,roughness:.08,depthWrite:false,side:T.DoubleSide}));
  for(let i=0;i<4;i++){const a=i*Math.PI/2+.4,w=new T.Mesh(new T.CylinderGeometry(.004,.004,.19,6),brass);w.position.set(cos(a)*.079,.035,sin(a)*.079);lamp.add(w)}
  const bail=new T.Mesh(new T.TorusGeometry(.062,.004,6,20,Math.PI),brass);bail.position.y=.19;lamp.add(bail);
  const flame=lathe([[0,-.03],[.011,-.015],[.015,.004],[.009,.03],[0,.058]],new T.MeshBasicMaterial({color:new T.Color(7,3.9,1.4)}));
  const post=new T.Mesh(new T.CylinderGeometry(.018,.022,.62,10),plank);post.position.y=-.43;lamp.add(post);
  const glow=new T.PointLight(0xffbb65,5,6);lamp.add(glow);g.userData.lamp={flame,glow};
  g.add(lamp);scene.add(g);
  const start=new V(10,15.3,z).applyMatrix4(root.matrixWorld);g.position.copy(start);
  boats.push({g,start,z,full:i===1,tag:hud.querySelectorAll('label')[i-1]})
 }
 // Flat surface with animated highlights. Movement and collisions never sample waves.
 let bare=null;
 function surface(){
  bare||=hullAtSea(s);
  ocean.geometry=new T.PlaneGeometry(700,700).rotateX(-Math.PI/2);
  ocean.material=new T.ShaderMaterial({uniforms:{t:{value:0},dawn:{value:0},sun:{value:new V(.62,.55,-.42)}},vertexShader:`
   varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
   fragmentShader:`uniform float t,dawn; uniform vec3 sun; varying vec3 w;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
   // Black, nearly calm water, in linear light (Cinema.js applies the tone curve).
   float h(vec2 p,float far){float a=0.,k=.5;mat2 r=mat2(.8,.6,-.6,.8);vec2 q=p*.32+vec2(t*.10,t*.06);
    for(int i=0;i<5;i++){a+=k*noise(q)*(i>2?1.-far:1.);q=r*q*2.03+vec2(-t*.17,t*.13)*float(i+1)*.5;k*=.5;}return a;}
   void main(){vec3 v=cameraPosition-w;float d=length(v);v/=d;float far=smoothstep(15.,90.,d),e=.05+d*.004;vec2 p=w.xz;
    float c=h(p,far);vec3 n=normalize(vec3((c-h(p+vec2(e,0.),far))/e*.55,1.,(c-h(p+vec2(0.,e),far))/e*.55));n=normalize(mix(n,vec3(0.,1.,0.),far*.75));
    float f=.02+.98*pow(1.-max(dot(n,v),0.),5.);vec3 r=reflect(-v,n);
    vec3 sky=mix(vec3(.022,.030,.042),vec3(.007,.010,.016),clamp(r.y*1.6,0.,1.));
    sky=mix(sky,mix(vec3(.50,.31,.22),vec3(.12,.17,.27),clamp(r.y*2.2,0.,1.)),dawn);
    vec3 l=normalize(sun);float s=max(dot(r,l),0.);
    vec3 col=mix(vec3(.011,.019,.024),vec3(.022,.040,.052),dawn)*(.35+1.5*c*c)+sky*(f*1.6+.10)*mix(1.,.72,dawn)+mix(vec3(.50,.62,.85),vec3(1.5,.80,.36),dawn)*(pow(s,220.)*2.2+pow(s,24.)*.07);
    gl_FragColor=vec4(mix(col,mix(vec3(.013,.018,.027),vec3(.50,.30,.20),dawn),smoothstep(60.,260.,d)),1.);
   }`})
 }
 const mistGeo=new T.BufferGeometry(),dots=new Float32Array(480*3);
 mistGeo.setAttribute('position',new T.BufferAttribute(dots,3));
 const dot=document.createElement('canvas');dot.width=dot.height=32;
 const pen=dot.getContext('2d'),fade=pen.createRadialGradient(16,16,0,16,16,16);
 fade.addColorStop(0,'#fff');fade.addColorStop(1,'#fff0');pen.fillStyle=fade;pen.fillRect(0,0,32,32);
 const mist=new T.Points(mistGeo,new T.PointsMaterial({map:new T.CanvasTexture(dot),size:.125,color:0xb3e3fa,transparent:true,opacity:.68,depthWrite:false}));mist.frustumCulled=false;
 function spray(t){
  for(let i=0;i<480;i++){
   const local=i<54,age=(t*(local?1.85:.84)+i*.713)%1,rad=age*(local?.86:6);
   const j=i*3;dots[j]=(local?world.x:(i%2?-11:11))+cos(i*79)*rad;
   dots[j+1]=Y+(local?(stage==='swim' ? .28 : -10):t<19?4:-10)*4*age*(1-age)*sin(i*33)**2;
   dots[j+2]=(local?world.z:seam+sin(i*93)*11)+sin(i*73)*rad
  }
  mistGeo.attributes.position.needsUpdate=true
 }
 function moveShip(t){
  const gap=smooth(t/6),bow=smooth((t-5)/15),stern=smooth((t-5)/11);
  for(const part of [fore,aft]){
   const rear=part===aft;
   const angle=rear?-.99*stern+.1*gap:-.49*smooth((t-5)/9);
   part.rotation.x=angle;
   part.position.set(0,(rear?-11*stern-61*smooth((t-13)/10):-56*bow)-sin(-angle)*seam,
    seam*(1-cos(angle))+(rear?6:-8)*gap);
   part.updateWorldMatrix(true,false)
  }
  for(const {g,start,z} of boats){
   const u=smooth(t/4);
   g.position.set(start.x+4*smooth(t/1.6)+6*smooth(t/7),start.y+(Y+.18-start.y)*u+.085*sin(t*2+z),start.z+sin(t*.43+z)*.25);
   g.rotation.z=.045*sin(t*1.8+z);g.rotation.x=.03*cos(t+z)
  }
 }
 let deckY,nextWash=0,expired=false,shotFlash;
 // Still indoors at 12:40: no deck to jump from and no swimming out through the hull. The sea comes in.
 // You stay in the room you were in, as it was: main.js keeps the hull, lamps and camera as in play (ShipTilt).
 let early=false,rise=0;
 function trap(at){
  stage='trapped';early=at<359.5;clock=at;
  // The people on your deck are still there (the ones who refused to leave are sitting), and the water rises past you.
  for(const n of game.npcManager.npcs)if(n.deck===p.currentDeck&&!n.stashed&&n.root.parent===game.npcManager.group)n.root.visible=n.model.visible=true;
  const floor=s.getDeckFloor(p.currentDeck);
  flood=root.children.find(c=>c.isMesh&&c.renderOrder===2&&Math.abs(c.position.y-floor)<3.5&&c.position.y>=floor-.01)||root.children.find(c=>c.isMesh&&c.renderOrder===2);
  const depth=floodDepth(p.currentDeck,at,p.position.z);
  if(flood){flood.visible=true;if(depth<.3)flood.userData.flat?.();flood.userData.from=floor;rise=3.3-(depth<.3?0:depth)}
  veil=document.createElement('div');veil.style.cssText='position:absolute;inset:0;background:#02121f;opacity:0;transition:opacity 5s ease-in';
  hud.prepend(veil);for(const l of hud.querySelectorAll('label'))l.hidden=true;requestAnimationFrame(()=>requestAnimationFrame(()=>veil.style.opacity='1'));
  head.textContent=clockAt(at)+'   ·   STILL BELOW DECKS   ·   '+loss+' LOST';
  prompt.textContent=early?'The water closes over your head.':'The sea comes in through the corridor.';
  help.textContent=early?(p.currentDeck==='Lower'?'The lower deck':p.currentDeck+' Deck')+' starts to flood at '+clockAt(FLOOD[p.currentDeck]?.[0]??at).replace(/ AM$/,'')+', from the bow. Get up the stairs before it reaches you.':'Nobody indoors gets out at 12:40. Be on an open deck before then.';
  sound(5,260,.8);sound(4,140,.7,1.5);
 }
 // The people who went into the sea with you. The crowd sound at sea follows how many are near (status().heard).
 function drown(){
  const left=game.npcManager.npcs.filter(n=>n.model&&n.root&&!n.down&&n.root.parent!==null&&!boats.some(b=>b.g===n.root.parent)&&n.role==='passenger');
  for(let i=0;i<Math.min(26,left.length);i++){
   const n=left[i],a=i*2.39996,r=7+((i*37)%23);
   scene.attach(n.root);n.root.visible=n.model.visible=true;n.swimming=true;n.mixer?.stopAllAction?.();
   const x=(i%3===0?-1:1)*(13+((i*53)%17)),z=-34+((i*71)%70);
   n.root.position.set(x+Math.cos(a)*1.5,Y-1.31,z+Math.sin(a)*1.5);n.root.rotation.set(0,a,0);
   swimmers.push({n,phase:i*1.7,seek:i%4===0})
  }
 }
 function moveSwimmers(dt){
  for(const w of swimmers){
   const q=w.n.root.position,tired=clamp(1-(elapsed-30)/40);
   if(w.seek&&tired>0){
    const b=boats.reduce((l,r)=>q.distanceTo(l.g.position)<q.distanceTo(r.g.position)?l:r).g;
    const dx=b.position.x-q.x,dz=b.position.z-q.z,d=hypot(dx,dz);
    if(d>3.2){q.x+=dx/d*dt*1.1*tired;q.z+=dz/d*dt*1.1*tired;w.n.root.rotation.y=Math.atan2(dx,dz)}
   }
   q.y=Y-1.31+.06*sin(elapsed*3.1+w.phase);
   const stroke=elapsed*(w.seek?4:1.6)*tired+w.phase,m=w.n.model;
   m.rotation.x=w.seek&&tired>0?.42:.1;
   for(const sign of [-1,1]){
    const arm=m.getObjectByName('Arm'+sign),leg=m.getObjectByName('Thigh'+sign);
    if(arm)arm.rotation.set(-1.28+sign*.77*cos(stroke)*tired,sign*.48,sign*(.99+.44*sign*sin(stroke)*tired));
    if(leg)leg.rotation.x=.38+sign*.34*sin(stroke)*tired
   }
  }
 }
 function heardAt(){
  let h=0;for(const w of swimmers){const d=w.n.root.position.distanceTo(world);h+=d<4?1:d<14?(14-d)/10:0}
  return h*clamp(1-(elapsed-40)/40)
 }
 function begin(finish,lost,at=360){
  done=finish;loss=lost;stage='deck';document.body.append(hud);
  if(p.currentRoom?.kind!=='promenade')return trap(at);
  list(360);surface();scene.add(mist);
  for(const [id,g] of s.loadedChunks)g.visible=['ship.fore','ship.aft','Boat.main','Boat.ceiling','A.main','A.aft',p.currentDeck+'.main',p.currentDeck+'.aft'].includes(id);
  for(const n of game.npcManager.npcs)n.root.visible=false;
  for(const child of root.children)if(![p.root,fore,aft].includes(child))child.visible=false;
  launch(1,1);launch(2,-7.5);
  drown();
  const lamp=new T.HemisphereLight(0x90bbff,0x738da1,1.3);scene.add(lamp);
  deckPiece=p.position.z>=seam?aft:fore;side=p.position.x>=0?1:-1;
  deckPiece.add(p.root);p.root.visible=true;p.modelSlot.visible=true;p.isHiding=false;p.isSeated=false;
  p.contactShadow.visible=false;p.velocity.set(0,0,0);p.root.getWorldPosition(world);deckY=p.position.y;
  look.copy(world);look.y+=1;
  window.addEventListener('keydown',key,true);window.addEventListener('keyup',key,true);window.addEventListener('blur',reset);
  sound(4,170,.85);sound(1.4,1200,.3,.3);sound(4,350,.54,3);sound(6,230,.6,10);
  head.textContent='12:40 AM   ·   HULL BREACH   ·   '+loss+' LOST';
  tick(0)
 }
 // You bought a seat (Escape.js): down the side in that boat and away, with the ship as she is at that minute.
 let escape=null;
 function away(at,name,otherGone,line,finish){
  stage='away';list(at);surface();
  for(const [id,g] of s.loadedChunks)g.visible=['ship.fore','ship.aft','Boat.main','Boat.ceiling','A.main','A.aft'].includes(id);
  for(const n of game.npcManager.npcs)n.root.visible=false;
  for(const child of root.children)if(![fore,aft,game.npcManager.group].includes(child))child.visible=false;
  // The people already sitting in the other boat stay in it if it still hangs there.
  const i=name==='Lifeboat 2'?2:1,Z={1:1,2:-7.5};
  const score=n=>n.rode===name?0:n.rode?(otherGone?1:4):n.deck==='Boat'?3:2;
  crew.sort((a,b)=>score(a)-score(b));
  launch(i,Z[i],[2,3]);const mine=boats[0];
  if(otherGone)launch(3-i,Z[3-i]);
  for(const b of boats)if(b.g.userData.pistol){const q=b.g.userData.pistol;q.aim(0,0);q.gun.visible=false;q.actor?.update(.1,0)}
  mine.start.local=new V(10,15.3,mine.z);
  // Her davit arms and falls are drawn turned inboard. Escape.js swings its own pair out with the boat.
  const m=new T.Matrix4(),q=new V();let steel;
  for(const mesh of s.loadedChunks.get('Boat.main').children){
   if(!mesh.isInstancedMesh)continue;
   for(let j=0;j<mesh.count;j++){
    mesh.getMatrixAt(j,m);q.setFromMatrixPosition(m);
    if(q.x<9.7||q.x>10.7||q.y<16||q.y>17.8||abs(abs(q.z-mine.z)-3.9)>.2)continue;
    if(q.y>17.3)steel=mesh.material;
    lifted.push({mesh,j,m:m.clone()});mesh.setMatrixAt(j,new T.Matrix4().makeScale(0,0,0));mesh.instanceMatrix.needsUpdate=true
   }
  }
  // The red paint ends at the waterline (-5 on the hull); the sea of the last plunge lies lower.
  const W=ocean.position.y=-5.7;
  escape=createEscape({game,sea:{root,fore,aft,mine:mine.g,start:mine.start,away:boats[1]?.g,Y:W,seam,ocean,sound,steel},facts:line,done:finish,waiting:n=>!n.rode||n.rode!==name&&!otherGone});tick(0)
 }
 function clearEscape(){
  if(!escape)return;escape.clear();escape=null;bare?.();bare=null;ocean.position.y=Y;
  for(const b of boats)b.g.removeFromParent();boats.length=0;
  for(const q of lifted){q.mesh.setMatrixAt(q.j,q.m);q.mesh.instanceMatrix.needsUpdate=true}lifted.length=0
 }
 // The debt is paid (Ending.js): same ship, same sea, you in Lifeboat 2.
 let ending=null;
 function epilogue(facts,finish){
  clearEscape();stage='epilogue';list(360);surface();scene.add(mist);
  for(const [id,g] of s.loadedChunks)g.visible=['ship.fore','ship.aft','Boat.main','Boat.ceiling','A.main','A.aft'].includes(id);
  for(const n of game.npcManager.npcs)n.root.visible=false;
  for(const child of root.children)if(![fore,aft].includes(child))child.visible=false;
  launch(1,1);launch(2,-7.5,[2,3]);
  ending=createEnding({game,sea:{fore,aft,boats,Y,seam,ocean,mist,moveShip,sound},facts,done:finish});tick(0)
 }
 function reset(){for(const k in keys)keys[k]=false}
 function end(code,title){
  if(expired)return;expired=true;stage=code;
  window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',key,true);window.removeEventListener('blur',reset);
  hud.remove();done(code,title)
 }
 function key(e){
  if(!['KeyW','KeyS','KeyD','KeyA','KeyE','KeyX','ArrowLeft','ArrowRight','Space'].includes(e.code))return;
  e.preventDefault();e.stopImmediatePropagation();keys[e.code]=e.type==='keydown';
  if(e.code==='KeyE'&&e.type==='keyup'){holdAt=null;holdBoat=0}
  if(!keys[e.code]||e.repeat||stage==='shot')return;
  if(e.code==='KeyX')return end('optedOut','Left at sea');
  if(e.code==='Space'&&canJump())leap();
  // Lifeboat 1 is full: E brings the officer's warning, and only HOLDING E after it climbs anyway (and is
  // shot). Before, a second tap fired at once. Lifeboat 2 has room: hold E to be pulled in.
  if(e.code==='KeyE'&&near&&stage==='swim'){
   if(boats[near-1].full&&warning!==near){
    warning=near;const g=boats[near-1].g,officer=g.userData.officer;
    if(officer)officer.rotation.y=Math.atan2(world.x-g.position.x,world.z-g.position.z);
    return
   }
   holdAt=elapsed;holdBoat=near
  }
 }
 function canJump(){return stage==='deck'&&['Boat','A'].includes(p.currentDeck)&&abs(p.position.x)>7.25}
 function detach(){
  p.root.getWorldPosition(world);scene.attach(p.root);p.root.rotation.set(0,0,0)
 }
 function leap(){
  detach();stage='jump';jump={v:3.8,x:Math.sign(world.x)*4.9};heading=0;
  sound(.65,720,.18)
 }
 function splash(){
  if(stage==='deck')detach();
  stage='swim';cold=25;sound(1.8,1700,.44);sound(2.8,420,.52);
  p.modelSlot.rotation.order='YXZ';
  p.position.y=Math.min(p.position.y,Y-1.31);
 }
 function steer(yaw){
  const a=Number(!!keys.KeyD)-Number(!!keys.KeyA),b=Number(!!keys.KeyS)-Number(!!keys.KeyW),scale=1/Math.max(1,hypot(a,b));
  return tmp.set(a*cos(yaw)+b*sin(yaw),0,b*cos(yaw)-a*sin(yaw)).multiplyScalar(scale)
 }
 function step(dt){
  if(stage==='deck'){
   const dir=steer(side*Math.PI/2),pos=p.position;
   const x=pos.x+dir.x*dt*3.4,z=pos.z+dir.z*dt*3.4;
   const r=p.collisionWorld.resolveCapsuleXZ(x,deckY,z,p.capsuleRadius,p.height,p.activeStair,false);
   pos.x=r.x;pos.z=deckPiece===fore?Math.min(seam-.23,r.z):Math.max(seam+.23,r.z);
   if(dir.lengthSq())p.modelSlot.rotation.y=Math.atan2(dir.x,dir.z);
   p.anim.update(dt,dir.length()*3,false,false,0);
   p.root.getWorldPosition(world);
   if(world.y<Y-1.31)splash()
  }else if(stage==='jump'){
   jump.v-=9.8*dt;p.position.y+=jump.v*dt;p.position.x+=jump.x*dt;p.position.z+=steer(0).z*dt*1.7;
   p.modelSlot.rotation.y=Math.sign(jump.x)*Math.PI/2;
   if(p.position.y<=Y-1.31)splash()
  }else if(stage==='swim'){
   cold-=dt;
   const dir=steer(heading),pos=p.position;
   if(dir.lengthSq()>0){
    p.modelSlot.rotation.y=Math.atan2(dir.x,dir.z);
    const x=pos.x+dir.x*dt*2.6,z=pos.z+dir.z*dt*2.6;
    // Stay outside a section until the rail has gone under.
    let blocked=false;
    for(const part of [fore,aft]){
     const pt=new V(x,Y,z).applyMatrix4(new T.Matrix4().copy(part.matrixWorld).invert());
     if(pt.y<14.6&&pt.y>-12.5&&abs(pt.x)<11.35&&
       (part===fore?pt.z<seam&&pt.z>-56:pt.z>=seam&&pt.z<52)&&abs(pos.x)>11.4&&abs(x)<abs(pos.x))blocked=true
    }
    if(!blocked)pos.x=x;
    pos.z=z;
    if(Math.floor((elapsed-dt)*1.8)!==Math.floor(elapsed*1.8))sound(.45,1100,.13)
   }
   pos.y=Math.min(pos.y+dt*2.6,Y-1.31+.065*sin(elapsed*3.8));
   near=0;
   for(const [i,{g}] of boats.entries()){
    const dx=pos.x-g.position.x,dz=pos.z-g.position.z;
    if(abs(dx)<1.17&&abs(dz)<3.7)pos.x=g.position.x+(dx>=0?1.17:-1.17);
    if(abs(dx)<2.05&&abs(dz)<3.85)near=i+1
   }
   // Holding on: you hang on the gunwale of that boat while it drifts.
   if(holdAt!=null&&holdBoat){
    const g=boats[holdBoat-1].g;near=holdBoat;
    pos.x=g.position.x+(pos.x>=g.position.x?1.2:-1.2);pos.z=Math.max(g.position.z-3.4,Math.min(g.position.z+3.4,pos.z))
   }
   if(near!==warning)warning=0;
   const stroke=elapsed*(dir.lengthSq()?5:2);
   p.modelSlot.rotation.x=dir.lengthSq() ? .46 : .1;
   for(const sign of [-1,1]){
    const arm=p.anim.model?.getObjectByName('Arm'+sign),leg=p.anim.model?.getObjectByName('Thigh'+sign);
    if(arm)arm.rotation.set(-1.28+sign*.77*cos(stroke),sign*.48,sign*(.99+.44*sign*sin(stroke)));
    if(leg)leg.rotation.x=.38+sign*.34*sin(stroke)
   }
  }
  p.root.getWorldPosition(world);
 }
 function view(dt){
  const deck=stage==='deck',u=smooth(elapsed/2);
  if(deck){
   camTo.copy(world).add(new V(side*(5+u*38),4+u*10,3));
   tmp.copy(world);tmp.y+=1.15;tmp.z+=u*10
  }else{
   const distance=stage==='jump'?8:5.9;
   camTo.copy(world).add(new V(distance*sin(heading),4.1,distance*cos(heading)));
   if(stage==='swim'&&elapsed<20&&abs(world.x)<11.5){
    camTo.x+=side*30;camTo.y+=14
   }
   tmp.copy(world);tmp.y+=1.55;
  }
  camera.position.lerp(camTo,1-Math.exp(-dt*(deck?3.3:4.5)));look.lerp(tmp,1-Math.exp(-dt*6));
  camera.position.y=Math.max(Y+.66,camera.position.y);camera.lookAt(look);camera.updateMatrixWorld();
  for(const [i,{g,tag}] of boats.entries()){
   const d=hypot(world.x-g.position.x,world.z-g.position.z);
   tmp.copy(g.position);tmp.y+=2.6;tmp.project(camera);
   tag.hidden=tmp.z>1||abs(tmp.x)>.97||abs(tmp.y)>.72||near===i+1;
   tag.style.left=50+tmp.x*50+'%';tag.style.top=50-tmp.y*50+'%';tag.textContent='Boat '+(i+1)+(boats[i].full?' · full, armed':' · has room')+' · '+Math.ceil(d)+' m'
  }
  if(deck){
   prompt.textContent=canJump()?'SPACE   Jump over the rail':'Move to the outer rail on Boat Deck or A Deck';
   help.textContent='WASD   Move   /   X   End run'
  }else if(stage==='jump'){
   prompt.textContent='Overboard';help.textContent='WASD   Swim on impact'
  }else if(stage==='shot'){
   prompt.textContent='The officer fires as you grab the rail.';help.textContent=''
  }else{
   head.textContent='EXPOSURE   ·   '+Math.ceil(Math.max(0,cold))+'s   /   '+loss+' LOST';
   const b=boats.reduce((l,r)=>world.distanceTo(l.g.position)<world.distanceTo(r.g.position)?l:r).g;
   const dx=b.position.x-world.x,dz=b.position.z-world.z;
   const right=dx*cos(heading)-dz*sin(heading),back=dx*sin(heading)+dz*cos(heading);
   const bearing=abs(right)>abs(back)?(right>0?'D →':'← A'):(back>0?'S ↓':'W ↑');
   const nb=near&&boats[near-1];
   prompt.textContent=warning?'“Stay back or I’ll shoot! We’re full!”   Hold E   Climb anyway   ·   Lifeboat 2 has room':nb&&!nb.full?(holdAt!=null?'Hands reach down for you…':'Hold E   Take the hands in Lifeboat '+near):near?'E   Reach for Lifeboat '+near:'Nearest boat   '+bearing+'   '+Math.ceil(hypot(dx,dz))+' m';
   help.textContent='WASD   Swim   /   ← →   Turn view   /   X   End run'
  }
 }
 function tick(dt){
  if(expired)return;
  if(escape){elapsed+=dt;escape.tick(dt);return}
  if(ending){elapsed+=dt;ocean.material.uniforms.t.value=elapsed;ending.tick(dt);if(!ending.dawn)spray(Math.max(0,ending.t-6));return}
  if(stage==='trapped'){
   elapsed+=Math.min(dt,.1);
   if(flood)flood.position.y=flood.userData.from+rise*smooth(elapsed/4.5);
   if(elapsed>6.5)end('drowned',early?'Drowned on '+(p.currentDeck==='Lower'?'the lower deck':p.currentDeck+' Deck'):'Went down with the ship');
   return
  }
  const n=Math.max(1,Math.ceil(Math.min(dt,2)/.033)),h=Math.min(dt,2)/n;
  for(let j=0;j<n;j++){
   elapsed+=h;
   if(stage==='swim')heading+=h*1.75*(Number(!!keys.ArrowLeft)-Number(!!keys.ArrowRight));
   moveShip(elapsed);step(h)
  }
  if(elapsed>=nextWash){
   sound(3.3,680+200*sin(elapsed),.14);
   sound(2.7,170,.19);
   nextWash=elapsed+1.9+.35*cos(elapsed)
  }
  ocean.material.uniforms.t.value=elapsed;spray(elapsed);moveSwimmers(Math.min(.25,dt));view(Math.min(.25,dt));
  if(stage==='swim'&&holdAt!=null&&near){
   const b=boats[near-1],held=elapsed-holdAt;
   if(!b.full&&held>=1.2)return end('rescued','Pulled into Lifeboat '+near);
   if(b.full&&warning===near&&held>=1.5){
    holdAt=null;stage='shot';timeShot=elapsed;sound(.7,3600,.79);sound(1,500,.74);
    shotFlash=new T.PointLight(0xffb960,36,8);shotFlash.position.set(-.68,1.65,0);
    const gun=b.g.userData.pistol;
    if(gun){gun.fire(.14);b.g.worldToLocal(gun.gun.muzzle.getWorldPosition(shotFlash.position))}
    b.g.add(shotFlash)
   }
  }
  if(stage==='shot'){
   shotFlash.intensity=elapsed-timeShot<.14?36:0;
   if(elapsed-timeShot>1.4)end('shot','Shot while boarding')
  }else if(stage==='swim'&&cold<=0){
   end('frozen','Lost to the cold')
  }
 }
 function status(){return {stage,clock,elapsed,near,cold,heard:ending?ending.heard():stage==='away'?0:stage==='trapped'?0:heardAt(),swimmers:swimmers.length,pos:world.toArray(),boats:boats.map(b=>b.g.position.toArray()),angles:[fore.rotation.x,aft.rotation.x]}}
 return {begin,away,escape:()=>escape,epilogue,ending:()=>ending,tick,status,list,restore}
}
