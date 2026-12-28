// Build 29. Call once per SkeletonUtils.clone, before first render.
export const drapeSource = `uniform vec3 btJoint[6];
uniform mat4 btFrame;   // where the hips have carried the coat (identity unless a clip turns or tips them)
uniform float btRest;   // 0 standing .. 1 on the floor: loose cloth lies down over the legs and the boards
float btRamp(float p,float a,float b){return clamp((p-a)/(b-a),0.0,1.0);}
// Cloth lies over a raised thigh instead of cutting through it. A thigh is an ellipse about the hip-knee line:
// ht deep towards the front, wd wide. Front panels are lifted onto it; sides and back are left alone.
vec3 btLap(vec3 P, vec3 A, vec3 B, bool male, float lift) {
vec3 ab=B-A; float len=max(length(ab),1e-4); vec3 d=ab/len;
float flat_=smoothstep(.35,.72,1.0-abs(d.z)); if(flat_<=0.0) return P;
vec3 n=normalize(vec3(0.0,0.0,1.0)-d*d.z), s=cross(d,n), q=P-A;
float along=dot(q,d)/len, t=clamp(along,0.0,1.0);
float end=1.0-smoothstep(1.1,1.3,along), wl=flat_*smoothstep(-.65,-.3,along)*end;
float ht=male?mix(.205,.142,t):mix(.172,.112,t), wd=male?.155:.128;
float a=dot(q,s), b=dot(q,n);
float need=ht*sqrt(max(0.0,1.0-a*a/(wd*wd*1.3)));
float up=mix(b,max(b,need),(1.0-smoothstep(.85,1.12,abs(a)/wd))*smoothstep(-.09,.0,b));
return P+n*(up-b)*lift*wl;
}
vec3 btAt(int i){vec3 j=btJoint[i];return (btFrame*vec4(j.x,j.z,-j.y,1.0)).xyz;}
float btOver(vec3 M,vec3 A,vec3 B){vec2 ab=B.xz-A.xz;float t=clamp(dot(M.xz-A.xz,ab)/max(dot(ab,ab),1e-4),0.0,1.0);
return mix(A.y,B.y,t)+.15-max(0.0,length(M.xz-mix(A.xz,B.xz,t))-.07)*1.1;}
vec3 btSettle(vec3 M){
vec3 a=btAt(0),b=btAt(1),c=btAt(2),d=btAt(3),e=btAt(4),f=btAt(5);
float top=max(.02,max(btOver(M,a,d),max(max(btOver(M,a,b),btOver(M,b,c)),max(btOver(M,d,e),btOver(M,e,f)))));
float y=M.y>top?top+(M.y-top)*.06:M.y;
M.y=mix(M.y,max(y,.012),btRest);return M;}
vec3 btDrape(vec3 pos, vec3 skin, int kind) {
bool male=kind>2;
float x=pos.x,y=-pos.z,z=pos.y;
vec3 l=btJoint[0],k=btJoint[1],a=btJoint[2],r=btJoint[3],h=btJoint[4],bn=btJoint[5];
float H = (male ? .858 : .844);
float K = (male ? .48 : .468);
float mask = btRamp(z,.958,.839)*max(btRamp(abs(x),.275,.234),btRamp(z,.84,.815));
float hy = (l[1]+r[1])*.5;
float hz = (l[2]+r[2])*.5;
float ky = (k[1]+h[1])*.5;
float kz = (k[2]+h[2])*.5;
float bend = btRamp(hy-ky,.123,.366);
float t = btRamp(z,H,K);
float u = btRamp(z,K,-.055);
float cx = mix((l[0]+r[0])*.5,(k[0]+h[0])*.5,t);
cx = mix(cx,(a[0]+bn[0])*.5,u);
float dz = mix(hz-H,kz-K,t);
dz = mix(dz,min(a[2],bn[2])-.085,u);
float flatZ = z+(hz-H)*btRamp(z,.09,H);
float mid = btRamp(z,.84,.38);
float Z = mix(flatZ,z+dz,bend);
Z = Z+max(0.0,kz-flatZ-.018)*btRamp(z,.32,.47)*btRamp(z,.75,.5)*.36*(1.0-bend);
float cy = -.016*btRamp(z,.6,.87)+.015*btRamp(z,.45,.04);
float rad = .145+.057*btRamp(z,.57,.08);
float v = (y-cy)/rad;
float w = x/(.201+.046*mid);
float ly = mix(mix(l[1],k[1],t),a[1],u);
float ry = mix(mix(r[1],h[1],t),bn[1],u);
float diff = ly-ry;
float forward = btRamp(-v,-.5,.5);
float Y = (ly+ry)*.5+(y-cy)*mix(1.0,.80,bend*mid)+diff*w*.16+abs(diff)*.35*(1.0-2.0*forward);
float X = cx+x*(1.0+.075*mid+.08*bend)+max(0.0,(k[0]-h[0])*.5-.124)*w*t;
Z = Z-(y-cy)*bend*.68*btRamp(z,.95,.83)*btRamp(z,.26,.47);
Z = Z+btRamp(z,.45,.02)*(.014+.12*abs(diff)+.058*bend);
Y = Y+bend*(.116*(1.0-forward)*btRamp(z,.87,.5)*btRamp(z,.06,.45)+.04*forward*btRamp(z,.69,.46));
Z = Z+bend*.022*forward*btRamp(z,.95,.8)*btRamp(z,.21,.46);
Z = Z+.078*abs(diff)*btRamp(z,.8,.43);
Y = Y-.042*forward*btRamp(z,.92,.62)*btRamp(z,.09,.45)*(1.0-bend);
float corner = btRamp(abs(z-K),.195,0.0);
Y = Y+bend*corner*corner*(.047+.046*(1.0-forward));
Z = Z-bend*corner*corner*.052*forward;
Y = Y+(.5-forward)*.042*btRamp(z,.43,.06)*btRamp(abs(diff),.27,.68);
float rise = btRamp(hy-min(k[1],h[1]),.114,.211)*(1.0-bend)*btRamp(abs(h[1]-k[1]),.035,.175);
float sidelead = btRamp((h[1]-k[1])*x,-.042,.042);
float advance = (male ? (.061+.070*sidelead) : (.028+.042*sidelead));
Y = Y-rise*advance*btRamp(z,.915,.81)*btRamp(z,.32,.55)*btRamp(-v,-.38,.52);
float kneeLift = bend*btRamp(-v,-.32,.54)*btRamp(z,.80,.54)*btRamp(z,.19,.42);
Y = Y-.051*kneeLift;
Z = Z+.026*kneeLift;
float deep = btRamp(hz,.68,.41)*btRamp(abs(k[2]-h[2]),.045,.22);
float lap = deep*btRamp(z,.93,.72)*btRamp(z,.25,.45);
float high = btRamp(-v,-.56,.38);
Z = Z+lap*high*(.117+.039*btRamp(z,.8,.62))*(.48+.52*btRamp(x,-.16,.04));
Y = Y-lap*high*.034;
X = X+lap*high*.071;
X = X+deep*w*.037*btRamp(z,.89,.65);
float kick = btRamp(max(a[2],bn[2]),.165,.468)*btRamp(max(a[1],bn[1])-hy,.07,.29);
float rear = btRamp(v,-.17,.54);
if (!male) {
float trail = kick*rear;
Y = Y+trail*max(0.0,max(a[1],bn[1])+.117-Y)*btRamp(z,.78,.35)*btRamp(z,-.055,.22)+trail*.068*btRamp(z,.79,.41);
Z = Z+trail*.185*btRamp(z,.66,.08);
X = X+kick*w*.023*btRamp(z,.7,.42);
} else if (kind == 4) {
Y = Y+kick*rear*.092*btRamp(z,.70,.43);
}
float sit = btRamp(hy-ky,.26,.355)*(1.0-deep);
X = X-sit*w*.052*btRamp(z,.93,.66)*btRamp(z,.34,.59)*btRamp(v,-.72,-.1);
vec3 lapP=vec3(X,Y,Z);
float lift=btRamp(-v,-.10,.35);
if (!male) lift*=btRamp(z,.44,.56);   // a skirt hangs free below the knee
lapP=btLap(lapP,l,k,male,lift);
lapP=btLap(lapP,r,h,male,lift);
vec3 M=(btFrame*vec4(lapP.x,lapP.z,-lapP.y,1.0)).xyz;
if(btRest>0.0)M=btSettle(M);
return mix(skin,M,mask);
}`;
export function fitWardrobe(THREE,root) {
 const names=['LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot'];
 const joints=names.map(()=>new THREE.Vector3()), inv=new THREE.Matrix4(), frame=new THREE.Matrix4(), back=new THREE.Matrix4(), rest={value:0}, low=new THREE.Vector3();
 const meshes=[];
 root.traverse(m=>{if(!m.isSkinnedMesh)return; const id=m.userData.btDrape || m.parent?.userData.btDrape; if(id){m.userData.btDrape=id;meshes.push(m)}});
 if(!meshes.length)throw Error('Expected Build 29 garment extras');
 const bones=names.map(n=>meshes[0].skeleton.bones.find(b=>b.name.endsWith(n)));
 const sk=meshes[0].skeleton, hi=sk.bones.findIndex(b=>b.name.endsWith('Hips'));
 if(bones.some(b=>!b))throw Error('Missing Mixamo joints');
 const materials=new Set();
 function patch(mat,id){
  materials.add(mat);
  mat.customProgramCacheKey=()=> 'bt29b-'+id;
  mat.onBeforeCompile=s=>{
   const token='#include <skinning_vertex>';
   if(!s.vertexShader.includes(token))throw Error('Skinning chunk missing');
   s.uniforms.btJoint={value:joints};s.uniforms.btFrame={value:frame};s.uniforms.btRest=rest;
   s.vertexShader=drapeSource+'\n'+s.vertexShader.replace(token,token+'\ntransformed=btDrape(position, transformed, '+id+');');
  };
  return mat;
 }
 for(const m of meshes){
  const id=Number(m.userData.btDrape);
  const copy=x=>patch(x.clone(),id);
  m.material=Array.isArray(m.material)?m.material.map(copy):copy(m.material);
  m.customDepthMaterial=patch(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}),id);
  m.customDistanceMaterial=patch(new THREE.MeshDistanceMaterial(),id);
  m.frustumCulled=false;
 }
 function update(){
  root.updateWorldMatrix(true,true);
  inv.copy(meshes[0].matrixWorld).invert();
  // api.framed: the clip turns or tips the hips (takedowns), so the coat is draped in the hips' own frame.
  if(api.framed&&hi>=0){frame.copy(inv).multiply(sk.bones[hi].matrixWorld).multiply(sk.boneInverses[hi]).multiply(meshes[0].bindMatrix);back.copy(frame).invert();low.setFromMatrixPosition(sk.bones[hi].matrixWorld).applyMatrix4(inv);rest.value=1-THREE.MathUtils.smoothstep(low.y,.3,.62)}else{rest.value=0;frame.identity();back.identity()}
  bones.forEach((b,i)=>{
   const p=joints[i].setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv).applyMatrix4(back);
   p.set(p.x,-p.z,p.y);
  });
 }
 const api={framed:false,update,joints,frame,rest,meshes,dispose(){materials.forEach(m=>m.dispose())}};
 update();
 return api;
}

