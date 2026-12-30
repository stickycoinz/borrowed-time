// The D deck dining saloon and the hall beside it (gallery, foyer, grand staircase, lift front), modelled in Blender
// and the C deck landing over it, with their lamplight baked in (tools/blender/saloon: geo.py, hall.py, landing.py,
// bake.py, pack.py -> assets/saloon, assets/hall, assets/landing).
// They replace what kit.json draws in those rooms. Doors and markers are untouched; the hall's new furniture and the
// closed-in space under its stairs have colliders in ship.json ("col.Hall ...").
import {THREE as T} from './three.js?v=20261223-wheel1'
const VER='?v=20261226zd' // change this when assets/saloon or assets/hall changes: the server lets browsers keep binaries for a day
const DIR='./assets/saloon/',HALL='./assets/hall/',LAND='./assets/landing/',LIFT='./assets/lift/',PASS='./assets/passage/',CABS='./assets/cabin/',ROOM='D.saloon'
const KEEP=new Set([510,511,524])   // the floor slab and the two outer walls stay behind the panelling
const TEXT=new Set([483,494])       // gilt lettering on the galley wall moves out onto the panelling
// What stays of the kit in the hall: the deck slabs, the inside of the lift shaft, the call button and the deck letter.
const HALL_KEEP=new Set([104,105,106,107,499,497,64,65,74,77]),LIFT_SKIP=new Set([73,78])
// The landing keeps its deck slabs, end walls and the desk; the cabin fronts keep the number over each door.
const LAND_KEEP=new Set([104,105,106,107,346,347,348,350,419,64,65,74,77]),LETTERS=new Set([393,394,395,396,430,353])
// The rebuilt cabins keep the deck under them, the plain walls behind their panelling, what can be stolen, and the door letters.
const CABIN=/^[CD]\.(cabin0[1-4]|(fore|aft)[1-3](in|out|p)\d+)$/,CABIN_KEEP=new Set([288,294,299,307,310,315,402,404,462,464,851,854,859,862,863, 204,289,290,291,292,293,295,296,297,301,302,303,308,309,311,312,316,317,320,322,324,403,405,463,465,852,853,855,856,860,861,864,
 237,241,249,266,239,255,259,393,394,395,396])
// Rooms on the ship's side have real windows, so the old hull wall must not stand in front of them.
const HULL=new Set([290,295,308,311,316,320,852,855,860])
let pass=null,cabin=null,rooms=null,data=null,job=null,look={v:.98}
export const saloon={ready:false,hall:false,landing:false,light:look,mats:{}}
const tex=(f,srgb,rep=true,dir=DIR)=>new Promise((ok,no)=>new T.TextureLoader().load(dir+f+VER,t=>{if(srgb)t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;ok(t)},undefined,()=>no(Error(f))))
export function loadSaloon(){return job??=(async()=>{
 const get=async(f,k,dir=DIR)=>{const r=await fetch(dir+f+VER);if(!r.ok)throw Error(f);return r[k]()}
 const room=dir=>Promise.all([get('saloon.json','json',dir),get('saloon.bin','arrayBuffer',dir),get('env.bin','arrayBuffer',dir),tex('light.webp',1,false,dir)]).then(([j,bin,env,light])=>{light.anisotropy=4;return{j,bin,env,light}})
 const names={wood_c:1,wood_n:0,wood_r:0,plaster_c:1,plaster_n:0,carpet_c:1,carpet_n:0,border_c:1,damask_c:1,damask_r:0,glass_c:1,linen_n:0,orn_n:0,orn_r:0}
 const [dine,hall,land,lift,walk,cabs,plans,papers,mirC,mir,mirS,mirN,mirLS,mirLN,tile_c,tile_r,orn,...list]=await Promise.all([room(DIR),room(HALL),room(LAND),room(LIFT),room(PASS),room(CABS),get('rooms.json','json',CABS),Promise.all([...Array(10)].map((_,i)=>tex(`paper${i}.webp`,1,true,CABS))),tex('mirror.webp',0,true,LIFT),tex('mirror.webp',0,true,DIR),tex('mirror_s.webp',0,true,HALL),tex('mirror_n.webp',0,true,HALL),tex('mirror_s.webp',0,true,LAND),tex('mirror_n.webp',0,true,LAND),tex('tile_c.jpg',1,true,HALL),tex('tile_r.jpg',0,true,HALL),tex('orn_c.webp',1),...Object.entries(names).map(([n,s])=>tex(n+'.jpg',s))])
 const t=Object.fromEntries(Object.keys(names).map((n,i)=>[n,list[i]]));Object.assign(t,{orn_c:orn,tile_c,tile_r});for(const m of [mirC,mir,mirS,mirN,mirLS,mirLN]){m.generateMipmaps=false;m.minFilter=T.LinearFilter;m.wrapT=T.ClampToEdgeWrapping}
 const pj={...land.j,prims:lift.j.prims.filter(p=>p.obj==='pdoor')};lift.j.prims=lift.j.prims.filter(p=>p.obj!=='pdoor')
 pass={...land,j:pj,bin:lift.bin,t,tag:'passage door'};data={saloon:{...dine,t,tag:'saloon',y:0,mir:[mir,mir]},hall:{...hall,t,tag:'hall',y:0,mir:[mirS,mirN]},landing:{...land,t,tag:'landing',y:3.6,mir:[mirLS,mirLN]},lift:{...lift,t,tag:'lift',y:0,mir:[mirC,mirC]}};const only=(r,leaf)=>({...r.j,prims:r.j.prims.filter(p=>(p.obj==='pdoor')===leaf)})
 cabin={...walk,j:only(walk,true),t,tag:'cabin door'};data.passage={...walk,j:only(walk,false),t,tag:'passage'}
 rooms={...cabs,t,tag:'cabin',plans:Object.entries(plans),papers}
 saloon.cabins=saloon.ready=saloon.hall=saloon.landing=saloon.lift=saloon.passages=true
})().catch(e=>{console.warn('Saloon: keeping the old rooms -',e.message)})}
export const cabinRoom=id=>!!saloon.cabins&&CABIN.test(id)
export const saloonSkips=(room,shape,matrix)=>{
 if(!saloon.ready)return false
 if(room===ROOM)return !KEEP.has(+shape)
 if(room==='D.hall')return !HALL_KEEP.has(+shape)
 if(room===null)return !!saloon.lift
 // the cabins: only the outer faces of their walls and the deck under them stay, behind the panelling
 if(cabinRoom(room)){
  if(!CABIN_KEEP.has(+shape)||HULL.has(+shape)&&/(out|p)\d+$/.test(room))return true
  const e=matrix.elements
  if(LETTERS.has(+shape))e[12]-=.022
  if(+shape===255||+shape===259){e[12]+=.045;for(const i of[0,4,8])e[i]*=.58;e[12]=1.995+(e[12]-1.995)*.58} // the old frames stay inside the wall
  return false}
 // the cabin passages: their own cream walls go; what the cabins, stairs and crew spaces put behind the panelling stays
 if(/^[CD]\.(fore|aft)[1-3](cross|side)$/.test(room))return +shape===284||+shape===305
 const e=matrix.elements
 if(room==='C.hall')return !LAND_KEEP.has(+shape)
 if(/^C\.(cabin0[1-4]|purser|service)$/.test(room)){
  if(+shape===240)return true
  if(LETTERS.has(+shape))e[12]-=+shape===430||+shape===353?.076:.022
  if(+shape===430)e[13]-=.085
  if((+shape===255||+shape===259)&&e[12]<2.2)e[12]+=.045 // frames step back behind the new casings
  return false}
 if(room==='D.liftlobby'||room==='C.liftlobby'){if(LIFT_SKIP.has(+shape))return true;matrix.elements[14]-=.035}
 if(room==='D.galley'&&TEXT.has(+shape)){const e=matrix.elements;e[14]+=.055;e[13]+=+shape===494?-.165:.215}
 return false}
// Everything here is lit by the bake. Live lights add only their glint, and the key light's shadow map darkens the
// bake, so people still throw a shadow on the carpet and the cloths.
function baked(m,kind,extra=''){
 m.onBeforeCompile=sh=>{
 sh.uniforms.btGain=look.u??={value:look.v};sh.uniforms.btMap={value:m.userData.map2};sh.uniforms.btM={value:m.userData.M}
 const V={light:'attribute vec2 uv1;varying vec2 vBt;',vert:'attribute vec3 bake;varying vec3 vBt;',inst:'attribute float bid;uniform sampler2D btMap;varying vec3 vBt;'}[kind]
 const W={light:'vBt=uv1;',vert:'vBt=bake;',inst:`{int k=gl_InstanceID*${m.userData.per}+int(bid+.5);vBt=texelFetch(btMap,ivec2(k%2048,k/2048),0).rgb;}`}[kind]
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+V).replace('#include <begin_vertex>','#include <begin_vertex>\n'+W)
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float btGain,btM;'+(kind==='light'?'uniform sampler2D btMap;varying vec2 vBt;':'varying vec3 vBt;'))
 .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 {vec3 e=${kind==='light'?'texture2D(btMap,vBt).rgb':'vBt*vBt'}*btM*btGain;
 // the bake has no direction, so carved relief leans toward the lamps overhead
 #ifdef USE_NORMALMAP
 vec3 up=normalize((viewMatrix*vec4(0.,.8,0.,0.)).xyz+geometryViewDir*.6);e*=clamp(1.+1.1*dot(normal-nonPerturbedNormal,up),.45,1.7);
 #endif
 float sh=1.;
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
 sh=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);sh=mix(.42,1.,sh);
 #endif
 reflectedLight.directDiffuse=vec3(0.);reflectedLight.indirectDiffuse=e*sh*material.diffuseColor;
 float l=dot(e,vec3(.3,.6,.1));reflectedLight.indirectSpecular*=clamp(l*2.4,.12,1.5)*mix(.6,1.,sh);reflectedLight.directSpecular*=.35*clamp(l*3.,.1,1.);}`)
 if(extra)sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+extra)}
 m.customProgramCacheKey=()=>'bt-saloon-'+kind+(m.userData.per||'')+extra
 return m}
// Looking-glasses: each shows a picture taken from the middle of the room in front of it, looked up along the true
// reflected ray and corrected for the walls it hits, so it shifts properly as you walk. People do not appear in them.
const GLASS={saloon:[[6.4,1.6,1],[2,0,-6.93],[10.76,3.085,8.86]],lift:[[-5.8,1.5,-2.2],[-6.385,.05,-3.2],[-5.215,2.385,-1.36]],halls:[[-3.7,1.6,6.9],[-9.84,0,3.21],[1.95,3.085,10.83]],halln:[[-3.7,1.6,-6.9],[-9.84,0,-10.83],[1.95,3.085,-3.21]],
 lands:[[-3.7,5.2,6.6],[-9.84,3.6,3.2],[1.95,6.685,10.83]],landn:[[-3.7,5.2,-6.9],[-9.84,3.6,-10.83],[1.95,6.685,-3.21]]}
function glassMat(d){
 const box={hall:['halls','halln'],landing:['lands','landn'],saloon:['saloon','saloon'],lift:['lift','lift']}[d.tag],v=k=>({value:box.map(b=>new T.Vector3(...GLASS[b][k]))})
 const m=new T.ShaderMaterial({name:d.tag+' mirror',fog:false,toneMapped:true,uniforms:{a:{value:d.mir[0]},b:{value:d.mir[1]},P:v(0),A:v(1),B:v(2),g:look.u??={value:look.v}},
 vertexShader:'varying vec3 w,n,cam;void main(){vec4 p=modelMatrix*vec4(position,1.);vec3 off='+(d.tag==='lift'?'modelMatrix[3].xyz':'vec3(0.)')+';w=p.xyz-off;cam=cameraPosition-off;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}',
 fragmentShader:`varying vec3 w,n,cam;uniform sampler2D a,b;uniform vec3 P[2],A[2],B[2];uniform float g;
 void main(){vec3 N=normalize(n),r=reflect(normalize(w-cam),N);int i=w.z>0.?0:1;vec3 o=w+N*.02,k=max((A[i]-o)/r,(B[i]-o)/r);
 vec3 q=normalize(o+r*max(.05,min(k.x,min(k.y,k.z)))-P[i]);vec2 u=vec2(atan(q.z,q.x)*.15915494+.5,asin(clamp(q.y,-1.,1.))*.31830989+.5);
 vec3 c=i==0?textureLod(a,u,0.).rgb:textureLod(b,u,0.).rgb;gl_FragColor=vec4(c*c*4.*g*vec3(.80,.77,.70),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});return m}
function materials(r,d){
 const {t,env,light,j,tag}=d,own_=saloon.mats[tag]={}
 const eq=new T.DataTexture(new Uint16Array(env),512,256,T.RGBAFormat,T.HalfFloatType,T.EquirectangularReflectionMapping,T.RepeatWrapping,T.ClampToEdgeWrapping,T.LinearFilter,T.LinearFilter);eq.needsUpdate=true
 const pm=new T.PMREMGenerator(r),envMap=pm.fromEquirectangular(eq).texture;pm.dispose();eq.dispose()
 const n=(x,y=x)=>new T.Vector2(x,y),D=T.DoubleSide
 const P={
 wood:{map:t.wood_c,color:new T.Color(1.15,1.62,1.8),normalMap:t.wood_n,normalScale:n(.35),roughnessMap:t.wood_r,roughness:.92,envMapIntensity:.9},
 plaster:{map:t.plaster_c,color:0xcfc3ac,normalMap:t.plaster_n,normalScale:n(.3),roughness:.8,envMapIntensity:.5},
 carpet:{map:t.carpet_c,normalMap:t.carpet_n,roughness:.96,envMapIntensity:.25},border:{map:t.border_c,color:0xd8d0c4,roughness:.96,envMapIntensity:.25},
 damaskw:{map:t.damask_c,color:new T.Color(.8,.85,.85),roughnessMap:t.damask_r,roughness:1,envMapIntensity:.7},drape:{map:t.damask_c,color:new T.Color(.95,.9,.9),roughness:.82,envMapIntensity:.5,side:D},
 cloth:{color:0xe4d6bc,normalMap:t.linen_n,normalScale:n(.25),roughness:.9,envMapIntensity:.35,side:D},napkin:{color:0xf4ecdc,roughness:.9,envMapIntensity:.4,side:D},
 hide2:{color:0x24140c,roughness:.5,envMapIntensity:.7},linen:{color:0xf2eadb,normalMap:t.linen_n,normalScale:n(.3),roughness:.9,envMapIntensity:.4,side:D},mirror2:{color:0xc9c2b4,metalness:1,roughness:.05,envMapIntensity:1.1},
 tile:{map:t.tile_c,roughnessMap:t.tile_r,roughness:1,envMapIntensity:.8},clockh:{color:0x1a0f0a,roughness:.5},clockf:{color:0xefe6d0,roughness:.75,envMapIntensity:.4},
 leather:{color:0x35503d,roughness:.52,envMapIntensity:.9},
 gold:{color:0xd2a050,metalness:1,roughness:.3,envMapIntensity:1.15},fringe:{color:0xa87a34,metalness:.6,roughness:.6,side:D},silver:{color:0xd8d8d6,metalness:1,roughness:.2},
 orn:{map:t.orn_c,normalMap:t.orn_n,normalScale:n(1),roughnessMap:t.orn_r,roughness:1,metalness:.85,alphaTest:.42,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,envMapIntensity:1.25},
 china:{color:0xf6f1e6,roughness:.18},petal:{color:0xe08a94,roughness:.8,side:D},leaf:{color:0x4a6b36,roughness:.7,side:D},wine:{color:0x4a0a10,roughness:.08},
 glassw:{color:0xdfe8ea,roughness:.03,transparent:true,opacity:.2,depthWrite:false,envMapIntensity:2.6,side:D},
 crystal:{color:0xfff4e4,metalness:1,roughness:.04,envMapIntensity:1.9,emissive:0xffc88a,emissiveIntensity:.05},
 mirror:{color:0xcfc8ba,metalness:1,roughness:.04,envMapIntensity:1.1},
 glass:{color:0x0a0a0a,emissive:0xffffff,emissiveMap:t.glass_c,emissiveIntensity:.5,roughness:.25,envMapIntensity:.6},
 shade:{color:0x40352a,emissive:0xffc27c,emissiveIntensity:2.6,roughness:.3,side:D},lampshade:{color:0x5a4a30,emissive:0xffb868,emissiveIntensity:.8,roughness:.9,side:D},bulb:{color:0,emissive:0xffd9a8,emissiveIntensity:7}}
 const HIDE=[0x84492a,0x6a3f28,0x8f6238,0x7a3530,0x5f4a30],LIT=[1.35,1.45,1.9,1.5,1.25]
 const WOOL=[0x8a3a32,0x5b7259,0x66789c,0x80607a,0x97804f]
 return (mat,obj,v)=>{
 if(v!=null)P[mat+v]??=mat==='paper'?{map:d.papers[v],color:v<5?new T.Color(.95,.95,.95):0xe6dfd2,roughnessMap:t.damask_r,roughness:1,envMapIntensity:v<5?.7:.35}:mat==='hide'?{color:HIDE[v%5],roughness:.55,envMapIntensity:.7}:mat==='damaskw'?{map:d.papers[v%5],roughnessMap:t.damask_r,roughness:1,envMapIntensity:.7}:mat==='wool'?{color:WOOL[v%5],normalMap:t.linen_n,normalScale:n(.5),roughness:.95,envMapIntensity:.3}
  :{map:d.papers[v%5],color:new T.Color().setScalar(LIT[v%5]),roughness:mat==='cover'?.72:.82,envMapIntensity:.5,side:D}
 if(v!=null)mat+=v
 const key=obj==='chair'||obj==='set'||obj==='lib'||(obj==='door'||obj==='pdoor')?obj+mat:mat;if(own_[key])return own_[key];if(key==='mirror')return own_[key]=glassMat(d);if(mat==='mirror2')return own_[key]=looking().mat
 const own=key==='chairwood'?{color:new T.Color(1.1,1.35,1.3)}:(tag==='lift'||tag==='passage'||tag==='cabin door'||tag==='cabin')&&mat==='gold'?{envMapIntensity:.6,roughness:.36}:null // a lamp two feet away
 const m=new T.MeshStandardMaterial({name:tag+' '+mat,envMap,...P[mat],...own}),u=m.userData
 const glow=mat==='shade'?'totalEmissiveRadiance*=mix(.45,1.,pow(abs(dot(normalize(vNormal),normalize(vViewPosition))),1.2));':''
 if(obj==='arch'){u.map2=light;u.M=j.M.light;baked(m,'light')}
 else if(obj==='trim'||obj==='lib'||(obj==='door'||obj==='pdoor')){u.M=j.M.trim;baked(m,'vert')}
 else if(mat!=='bulb'&&(obj==='chair'||obj==='set')){const i=j.inst[obj];u.map2=i.map2??=instTex(i,d.bin);u.M=i.M;u.per=i.per;baked(m,'inst',glow&&mat==='shade'?glow:'')}
 else if(glow&&mat==='shade'){m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+glow)};m.customProgramCacheKey=()=>'bt-saloon-shade'}
 return own_[key]=m}}
const instTex=(i,bin)=>{const t=new T.DataTexture(new Uint8Array(bin,...i.tex),i.w,i.h,T.RGBAFormat);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t}
function geometry(p,bin){
 const b=new T.BufferGeometry(),a=(k,A,n,norm,v=p[k])=>v&&b.setAttribute({pos:'position',nor:'normal',idx:'index'}[k]||k,new T.BufferAttribute(new A(bin,...v),n,norm))
 a('pos',Float32Array,3);a('nor',Int8Array,4,true);a('uv',Float32Array,2);a('uv1',Uint16Array,2,true);a('bake',Uint8Array,4,true);a('bid',Float32Array,1)
 b.setIndex(new T.BufferAttribute(new Uint32Array(bin,...p.idx),1));b.computeBoundingSphere();b.computeBoundingBox()
 return b}
function build(s,g,d){
 const {j,bin}=d,of=d.of??=materials(s.renderer,d),box=new T.Group();box.name={hall:'Hall',landing:'Landing',saloon:'Saloon',lift:'Lift car'}[d.tag];box.position.y=d.y
 for(const p of j.prims){
 if(p.obj==='door')continue
 const b=geometry(p,bin)
 const i=j.inst[p.obj],m=of(p.mat,p.obj);let o
 if(i){o=new T.InstancedMesh(b,m,i.at.length);const M=new T.Matrix4();i.at.forEach(([c,sn,x,y,z],k)=>{M.set(c,0,sn,x, 0,1,0,y, -sn,0,c,z, 0,0,0,1);o.setMatrixAt(k,M)});o.computeBoundingSphere()}
 else o=new T.Mesh(b,m)
 o.name=box.name+' '+p.obj+' '+p.mat;o.receiveShadow=true;o.castShadow=false;if(p.mat==='glassw')o.renderOrder=2;box.add(o)}
 d.bin=d.env=null
 // The hall and the landing look into each other through the stairwells, so they are shown apart from their decks.
 if(d.tag==='saloon'||d.tag==='lift'||!g.parent)g.add(box)
 else{g.parent.add(box);box.visible=false;box.updateMatrixWorld(true);box.traverse(o=>{if(o.isMesh)o.matrixAutoUpdate=false})}
 return box}
/** Decks seen through the open stairwells: called whenever the set of visible decks changes. */
export function showWells(ids,deck,pos){
 const h=saloon.hallGroup,l=saloon.landGroup,by=pos&&Math.abs(pos.z)<11.2&&pos.x>-10
 if(h)h.visible=ids.has('D.main')||deck==='C'&&by&&pos.x<2.3
 if(l)l.visible=ids.has('C.main')||deck==='D'&&by&&pos.x<6}
/** The hall below and the landing above, as they look into each other. */
export const wellRooms=()=>[['D',saloon.hallGroup],['C',saloon.landGroup]]
export function installSaloon(s,g){
 if(!saloon.ready)return
 saloon.group=build(s,g,data.saloon);saloon.hallGroup=build(s,g,data.hall);const {j}=data.saloon,hallLamps=data.hall.j.lamps
 // The shared lamp pool: this room's own fittings, so people are lit from where the light is.
 const inRoom=([id,[x,,z]])=>id==='D.main'&&(x>2.3&&x<11&&z>-7&&z<9||x>-10&&x<=2.3&&Math.abs(z)<11)
 s.kit.lights=s.kit.lights.filter(l=>!inRoom(l))
 for(const [k,p] of j.lamps)if(k==='flush')s.kit.lights.push(['D.main',[p[0],2.62,p[2]],[1,.79,.55],1.5,7])
 for(const z of [4.2,-2.2])s.kit.lights.push(['D.main',[6.42,2.45,z],[1,.77,.52],2.6,9])
 for(const [k,p] of hallLamps)if(k==='flush')s.kit.lights.push(['D.main',[p[0],2.62,p[2]],[1,.79,.55],1.6,7])
 for(const z of [-8.98,-5.165,0,5.165,8.98])s.kit.lights.push(['D.main',[-.07,2.55,z],[1,.78,.53],2.2,8])
 for(const [x,z] of [[-3.6,2.9],[-3.6,-1.2],[-8.9,2.1]])s.kit.lights.push(['D.main',[x,z>0?2.3:4.3,z],[1,.80,.56],1.8,7])
 data.saloon=data.hall=null}
export function installLanding(s,g){
 if(!saloon.landing||!data.landing)return
 const {j}=data.landing;saloon.landGroup=build(s,g,data.landing);data.landing=null
 s.kit.lights=s.kit.lights.filter(([id,[x,,z]])=>!(saloon.cabins&&id==='C.main'&&x>4&&x<8&&z>-10&&z<5.9)&&!(id==='C.main'&&x>-10&&x<=2.3&&Math.abs(z)<11))
 const lamp=(x,y,z,p,r)=>s.kit.lights.push(['C.main',[x,3.6+y,z],[1,.785,.545],p,r])
 for(const [k,p] of j.lamps)if(k==='flush')lamp(p[0],2.62,p[2],1.6,7)
 for(const z of [-8.98,-5.165,0,5.165,8.98])lamp(-.07,2.55,z,2.2,8)
 for(const [x,y,z] of [[-3.6,2.3,2.9],[-3.6,1.6,-3.4],[-8.9,2.1,2.1]])lamp(x,y,z,1.8,7)}
/** The panelled door that hangs in the landing's cabin wall, or null to keep the kit's own leaf. */
export function landingDoor(s,p,w){
 const d=data?.landing;if(!saloon.landing||!d||p.a!=='C.hall'||!p.leaf||p.type!=='door')return null
 const of=d.of??=materials(s.renderer,d),o=new T.Group();d.leaf??=d.j.prims.filter(q=>q.obj==='door').map(q=>[geometry(q,d.bin),q.mat])
 for(const [b,mat] of d.leaf){const m=new T.Mesh(b,of(mat,'door'));m.receiveShadow=true;m.name='Landing door '+mat;o.add(m)}
 o.scale.x=(w-.002)/1.386
 o.position.set(w/2,.012,0);return o}
/** The lift car. It hangs in the kit's own cab group, so it rides with it; the needle over the lever follows the floors. */
const DIAL=[-5.2295,1.85,-2.83]
export function installLift(s,g){
 if(!saloon.lift||!data?.lift)return
 build(s,g,data.lift);data.lift=null
 const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d'),n=s.lifts?.[0]?.stops||s.data.lifts[0].stops,ang=i=>Math.PI*(.90-.80*i/(n.length-1))
 x.fillStyle='#efe4c8';x.beginPath();x.arc(256,256,254,Math.PI,0);x.fill();x.strokeStyle='#5a3c1c';x.lineWidth=4;x.beginPath();x.arc(256,256,146,Math.PI*1.06,-Math.PI*.06);x.stroke()
 x.fillStyle='#2a170c';x.textAlign='center';x.textBaseline='middle'
 n.forEach((q,i)=>{const a=ang(i),t=q.deck==='Boat'?'BT':q.deck;x.font='700 '+(t.length>1?46:62)+'px Georgia,serif';x.fillText(t,256+194*Math.cos(a),256-194*Math.sin(a));x.beginPath();x.arc(256+146*Math.cos(a),256-146*Math.sin(a),8,0,7);x.fill()})
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 const face=new T.Mesh(new T.PlaneGeometry(.292,.146),new T.MeshStandardMaterial({name:'lift dial',map:t,emissiveMap:t,emissive:0xffd9a8,emissiveIntensity:.32,alphaTest:.5,roughness:.6}))
 face.position.set(DIAL[0]-.0015,DIAL[1]+.073,DIAL[2]);face.rotation.y=-Math.PI/2;g.add(face)
 const needle=new T.Group(),sh=new T.Shape([[-.005,-.016],[.005,-.016],[.0012,.094],[-.0012,.094]].map(p=>new T.Vector2(...p))),dark=new T.MeshStandardMaterial({name:'lift needle',color:0x1c0f08,roughness:.4,metalness:.4})
 needle.add(new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.002,bevelEnabled:false}),dark),new T.Mesh(new T.CylinderGeometry(.010,.010,.006,16).rotateX(Math.PI/2),dark))
 needle.position.set(DIAL[0]-.004,DIAL[1]+.004,DIAL[2]);needle.rotation.y=-Math.PI/2;g.add(needle)
 const at=y=>{let i=0;while(i<n.length-2&&y>n[i+1].cab_floor)i++;const k=(y-n[i].cab_floor)/(n[i+1].cab_floor-n[i].cab_floor);return ang(i)+(ang(i+1)-ang(i))*Math.max(0,Math.min(1,k))}
 s.liftNeedle=y=>{const a=at(y);if(needle.userData.a!==a){needle.userData.a=a;needle.rotation.z=a-Math.PI/2}}
 s.liftNeedle(0)}
/** One leaf of the glazed pair for the passages on C and D deck, hinged at x=0, or null to keep the kit's own leaf. */
export function passageLeaf(s,p,w){
 if(!saloon.lift||!pass||p.type!=='doorway'||!/^[CD]$/.test(p.deck))return null
 const of=pass.of??=materials(s.renderer,pass),o=new T.Group();pass.leaf??=pass.j.prims.map(q=>[geometry(q,pass.bin),q.mat])
 for(const [b,mat] of pass.leaf){const m=new T.Mesh(b,of(mat,'pdoor'));m.receiveShadow=true;m.name='Passage door '+mat;o.add(m)}
 o.scale.x=(w-.001)/.892;o.position.set(w/2,.008,0);return o}
// Which sections of the cabin passages (tools/blender/saloon/passage.py) each part of the ship uses; C and D share most.
const WALKS={'C.main':[0,1,3],'D.main':[0,2,4],'C.aft':[5],'D.aft':[5]}
export function installPassages(s,g,id){
 const d=data?.passage,use=WALKS[id];if(!saloon.passages||!d||!use)return
 const of=d.of??=materials(s.renderer,d),deck=id[0],y=deck==='C'?3.6:0,box=new T.Group();box.name='Passages '+id;box.position.y=y
 d.geo??=d.j.prims.map(p=>[p.part,geometry(p,d.bin),p.mat,p.obj])
 for(const [part,b,mat,obj] of d.geo)if(use.includes(part)){const o=new T.Mesh(b,of(mat,obj));o.name='Passage '+obj+' '+mat;o.receiveShadow=true;box.add(o)}
 g.add(box)
 const mine=([l,[x,,z]])=>l===id&&Math.abs(z)>11&&(x>-2&&x<0||x>0&&x<6.4&&inPassage(deck,x,z))
 s.kit.lights=s.kit.lights.filter(l=>!mine(l))
 for(const [k,[lx,ly,lz]] of d.j.lamps){const part=Math.floor(ly/20);if(use.includes(part)&&k==='flush')s.kit.lights.push([id,[lx,y+2.62,lz],[1,.79,.55],1.6,6.5])}}
/** One leaf of the panelled pair that closes a cabin or a crew space on C and D deck, or null to keep the kit's own. */
export function cabinLeaf(s,p,w){
 if(!saloon.passages||!cabin||p.type!=='door'||!p.leaf||p.leaf2||p.specie||p.key==='brig'||!/^[CD]$/.test(p.deck)||Math.abs(p.width-1.4)>.01)return null
 const of=cabin.of??=materials(s.renderer,cabin),o=new T.Group();cabin.leaf??=cabin.j.prims.map(q=>[geometry(q,cabin.bin),q.mat])
 for(const [b,mat] of cabin.leaf){const m=new T.Mesh(b,of(mat,'pdoor'));m.receiveShadow=true;m.name='Cabin door '+mat;o.add(m)}
 o.scale.x=(w-.001)/.693;o.position.set(w/2,.010,0);return o}
/** The corridors, cross passages and side passages between the cabins of C and D deck. */
export const inPassage=(deck,x,z)=>{
 if(!saloon.passages||deck!=='C'&&deck!=='D')return false
 if(x>-2.05&&x<.02)return z>10.9&&z<40||z<-10.9&&z>-38
 if(x<0||x>6.45)return false
 const front=deck==='C'?-11:-20
 if(x>4.55&&(z>18.5&&z<40||z>-38&&z<front))return true
 return [19.4,30.9,-20.9,-32.1,...(deck==='C'?[-11.9]:[])].some(c=>Math.abs(z-c)<.9)}
/** On the landing, where the deck above shows through the stairwells. */
export const onLanding=(x,z)=>!!saloon.landGroup&&x>-10&&x<2&&Math.abs(z)<11
/** Are you inside one of the baked rooms? */
export const inBaked=(deck,x,z)=>inPassage(deck,x,z)||inCabin(deck,x,z)||(deck==='C'?onLanding(x,z):!!saloon.group&&deck==='D'&&(x>1.7?z>-7&&z<9:x>-10&&Math.abs(z)<11))
/** The passage signs hang over their doors (x = -1) on the new boards; the kit's old plaques sat a metre to the side. */
export const hallSigns=id=>{const y=id==='D.main'&&saloon.hall?0:id==='C.main'&&saloon.landing?3.6:null;return y===null?null:[[-1,y+2.615,10.81-.078,true],[-1,y+2.615,-10.81+.078,false]]}
// The ship's hard grade crushes mahogany to pure red, so this room eases to a softer one and back again.
const ROOMY={contrast:1.08,sat:.94,bloom:.5}
let ship=null
// ---- The cabins (tools/blender/saloon/cabin.py): fourteen modelled rooms, and furniture stood where CabinKit.js plans it.
// Each cabin has its own wallpaper: five dark silks in first class, five pale papers in second.
const boxes=[]
let kit=null
function cabinKit(s){
 if(kit)return kit
 const parts=[],lib={}
 for(const p of rooms.j.prims){const e=[geometry(p,rooms.bin),p.mat,p.obj];if(p.obj==='lib')(lib[p.piece]??=[]).push(e);else (parts[p.part]??=[]).push(e)}
 kit={of:materials(s.renderer,rooms),parts,lib};rooms.bin=rooms.env=null
 return kit}
const TONED=new Set(['paper','damaskw','drape','cover','wool','hide'])
// The looking-glasses in the cabins: one picture of the cabin you stand in, taken once as you walk in and looked up
// along the reflected ray, corrected for the walls. Only the room itself is on its layer, so it costs one short frame.
const LOOK=11
let look2=null
function looking(){
 if(look2)return look2
 const rt=new T.WebGLCubeRenderTarget(512,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cam=new T.CubeCamera(.04,30,rt);cam.layers.set(LOOK)
 const V=()=>({value:new T.Vector3()})
 const mat=new T.ShaderMaterial({name:'cabin mirror2',fog:false,uniforms:{map:{value:rt.texture},P:V(),A:V(),B:V(),inv:{value:new T.Matrix4()}},
 vertexShader:'uniform mat4 inv;varying vec3 w,n,c;void main(){mat4 m=inv*modelMatrix;w=(m*vec4(position,1.)).xyz;n=mat3(m)*normal;c=(inv*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 w,n,c;uniform samplerCube map;uniform vec3 P,A,B;
 void main(){vec3 N=normalize(n),r=reflect(normalize(w-c),N),o=w+N*.02,k=max((A-o)/r,(B-o)/r);
 gl_FragColor=vec4(textureCube(map,o+r*max(.05,min(k.x,min(k.y,k.z)))-P).rgb*vec3(.84,.82,.76),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});return look2={rt,cam,mat,key:null}}
export function lookIn(s,rec,pos){
 const g=rec.room3;if(!g||!look2)return
 const x=pos.x-g.position.x,far=g.userData.kind==='port'&&x<g.userData.W-3.56,key=rec.room.id+far;if(look2.key===key)return
 look2.key=key
 const {W,D,kind}=g.userData,u=look2.mat.uniforms,a=kind==='port'&&!far?W-3.49:.13,b=far?W-3.63:W-.13
 u.A.value.set(a,.01,.13);u.B.value.set(b,3.08,D-.13);u.P.value.set((a+b)/2,1.5,D/2);g.updateWorldMatrix(true,true);u.inv.value.copy(g.matrixWorld).invert()
 look2.cam.position.copy(u.P.value).applyMatrix4(g.matrixWorld);look2.cam.updateMatrixWorld()
 rec.group.traverse(o=>{if(o.isMesh&&o.material!==look2.mat)o.layers.enable(LOOK)})
 let top=s.shipRoot;while(top.parent)top=top.parent;top.traverse(o=>{if(o.isLight)o.layers.enable(LOOK)})
 const r=s.renderer,S=r.shadowMap,was=[S.autoUpdate,S.needsUpdate,r.autoClear];S.autoUpdate=S.needsUpdate=false;r.autoClear=true
 look2.cam.update(r,top);[S.autoUpdate,S.needsUpdate,r.autoClear]=was}
function meshes(s,list,rec,name,cast,into=new T.Group()){
 for(const [b,mat,obj] of list){const m=new T.Mesh(b,cabinKit(s).of(mat,obj,TONED.has(mat)?rec.tone:null));m.name=name+' '+mat;m.receiveShadow=true;m.castShadow=cast&&mat!=='orn'&&mat!=='lampshade'&&mat!=='mirror2';into.add(m)}
 into.name=name;return into}
/** Every cabin part in every colour, drawn once behind the loading screen: the first door you open must not freeze the game. */
export function warmCabins(s,scene,pos){
 if(!saloon.cabins)return ()=>{}
 const {parts,lib}=cabinKit(s),g=new T.Group(),all=[...parts.flat(),...Object.values(lib).flat()],seen=new Set()
 for(const e of all)for(const tone of TONED.has(e[1])?[0,1,2,3,4,5,6,7,8,9]:[null]){
  if(tone&&seen.has(e[1]+e[2]+tone))continue
  seen.add(e[1]+e[2]+tone);g.add(meshes(s,[e],{tone},'warm',true))}
 g.traverse(o=>{o.frustumCulled=false;if(o.isMesh&&o.material!==look2?.mat)o.layers.enable(LOOK)});g.position.copy(pos);scene.add(g);g.updateMatrixWorld(true)
 scene.traverse(o=>{if(o.isLight)o.layers.enable(LOOK)})
 if(look2){look2.cam.position.copy(pos);look2.cam.updateMatrixWorld();look2.cam.update(s.renderer,scene)}
 return ()=>scene.remove(g)}
/** One piece of cabin furniture, standing at its own origin and facing +z. */
export const cabinPiece=(s,name,rec,cast=true)=>meshes(s,cabinKit(s).lib[name],rec,'Cabin '+name,cast)
export const noteCabin=(room,x0,x1,z0,z1)=>{if(CABIN.test(room.id))boxes.push([room.deck,x0,x1,z0,z1])}
const inCabin=(deck,x,z)=>!!saloon.cabins&&(deck==='C'||deck==='D')&&boxes.some(b=>b[0]===deck&&x>b[1]&&x<b[2]&&z>b[3]&&z<b[4])
/** Panelling, ceiling, carpet, beds and lamps of one cabin, or null to keep the old room. */
export function buildCabin(s,rec){
 const r=rec.room;if(!cabinRoom(r.id))return null
 const xs=r.polygon.map(p=>p[0]),zs=r.polygon.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),w=x1-x0,h=Math.max(...zs)-z0
 const kind=/cabin0/.test(r.id)?'suite':{in:'in',out:'out',p:'port'}[/(in|out|p)\d+$/.exec(r.id)[1]],first=r.cabinClass===1?1:0
 let best=null;rooms.plans.forEach(([name,[k,W,D,c]],i)=>{const off=k===kind&&c===first?Math.abs(W-w)+Math.abs(D-h):9;if(off<(best?.off??.3))best={i,off,W,name}})
 if(!best){console.warn('No modelled room for',r.id);return null}
 rec.tone=(rec.paper??rec.index%5)+(first?0:5)
 const ox=kind==='port'?x1-best.W:x0,fit=rooms.plans[best.i][1][4],g=new T.Group();g.name='Cabin room '+best.name;g.position.set(ox,r.floor,z0)
 meshes(s,cabinKit(s).parts[best.i],rec,'Cabin wall',false,g);g.name='Cabin room '+best.name
 for(const [n,x,z,turn,k] of fit){
  if(n.startsWith('wdoor'))continue
  if(n==='ward'){rec.wardrobe={x:ox+x,z:z0+z,turn,k,leaf:first?'wdoor':'wdoor2'};continue}
  const o=cabinPiece(s,n,rec,false);o.position.set(x,.012,z);o.rotation.y=turn;o.scale.set(...k);g.add(o)}
 if(kind==='port'){const o=cabinPiece(s,'chair',rec);o.position.set(6.47,.012,.72);o.rotation.y=.35;g.add(o)}
 if(kind==='suite'){const o=cabinPiece(s,'lamp',rec);o.position.set(4.05,.862,3.60);g.add(o);const v=cabinPiece(s,'valise',rec);v.position.set(4.45,.012,1.90);g.add(v)}
 rec.group.add(g);rec.room3=g;g.userData={kind,W:best.W,D:rooms.plans[best.i][1][2]}
 rec.lamps=rooms.j.lamps.filter(([k,p])=>k==='flush'&&Math.floor(p[1]/20)===best.i).map(([,p])=>['cabin',[ox+p[0],r.floor+2.62,z0+p[2]],[1,.79,.55],1.7,7])
 return best}
/** The wardrobe of a rebuilt cabin with its two hinged doors, as Inspection.js opens them. */
export function cabinWardrobe(s,rec){
 const w=rec.wardrobe;if(!w)return null
 const root=cabinPiece(s,'ward',rec,false),doors=[]
 for(const e of[-1,1]){const hinge=new T.Group(),leaf=cabinPiece(s,w.leaf,rec,false);leaf.scale.x=-e;hinge.position.set(e*.49,0,.255);hinge.add(leaf);root.add(hinge);doors.push(hinge)}
 root.scale.set(...w.k);root.position.set(w.x,rec.room.floor+.012,w.z);root.rotation.y=w.turn
 return{root,doors}}
// The open deck at night: softer shadows, so dark coats and wet boards keep their shape.
const NIGHT={contrast:1.07,sat:.92,bloom:.55}
export function gradeSaloon(look,inside,dt,out=false){
 ship??={contrast:look.contrast,sat:look.sat,bloom:look.bloom}
 const to=out?NIGHT:inside?ROOMY:ship,k=Math.min(1,dt*2.5)
 for(const n in to)look[n]+=(to[n]-look[n])*k}
