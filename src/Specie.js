import {THREE as T,loadGLB} from './three.js?v=20261223-wheel1'
export async function installSpecie(s,g){
 const root=(await loadGLB('./assets/ship13/Specie.glb')).scene
 const sx=10.919/12,sz=21.5/24
 root.scale.set(sx,1,sz);root.position.set(2*sx,0,40-3*sz)
 const hinge=root.getObjectByName('V04_hinge'),wheel=root.getObjectByName('Vault_wheel')
 if(!hinge)throw Error('Build 04 vault missing')
 const portal=s.portalsById.get('Lower.aft2stbd.door')
 s.doorVisuals.set(portal.id,{portal,leaves:[],angle:0,target:0,hinge,wheel})
 const hold=root.getObjectByName('Lowerhold')||root.children.find(o=>o.position.z>-6)
 for(const o of [...hold.children]){
  let {x,y,z}=o.position
  if(o.name==='Side004'||o.name==='Side.004'||x< -1.9&&y<2.31&&z>.73&&z<3.35||x< -5.55&&z>1&&z<2.92)hold.remove(o)
 }
 root.updateMatrixWorld(true)
 const remove=[],lamps=[]
 root.traverse(o=>{if(o.isLight){lamps.push(['Lower.aft',o.getWorldPosition(new T.Vector3()).toArray(),o.color.toArray(),2.5,7]);remove.push(o)}})
 remove.forEach(o=>o.removeFromParent())
 s.kit.lights.push(...lamps)
 const wall=s.materials.find(m=>m.name==='bt_crew_enamel')||new T.MeshStandardMaterial({color:0x486066})
 for(const [x,y,z,w,h,d] of [[.06,1.55,30.88,.12,3.1,6.84],[.06,1.55,37.85,.12,3.1,4.3],[.06,2.7,35,.12,.8,1.4],[5.46,1.55,39.94,10.72,3.1,.12]]){
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),wall);o.position.set(x,y-10.8,z);g.add(o)
 }
 // Combine static geometry by material while keeping the wheel and door independent.
 const batches=new Map(),staticParts=new T.Group()
 g.add(staticParts)
 const gather=o=>{
  if(o===hinge)return
  if(o.isMesh){
   const geo=o.geometry,m=o.material
   if(!batches.has(m))batches.set(m,{p:[],n:[],i:[]})
   let {p,n,i}=batches.get(m),offset=p.length/3,a=new T.Vector3(),nm=new T.Matrix3().getNormalMatrix(o.matrixWorld)
   for(let j=0;j<geo.attributes.position.count;j++){
    a.fromBufferAttribute(geo.attributes.position,j).applyMatrix4(o.matrixWorld);p.push(a.x,a.y,a.z)
    a.fromBufferAttribute(geo.attributes.normal,j).applyNormalMatrix(nm);n.push(a.x,a.y,a.z)
   }
   if(geo.index)for(let j of geo.index.array)i.push(offset+j)
   else for(let j=0;j<geo.attributes.position.count;j++)i.push(offset+j)
  }
  o.children.forEach(gather)
 }
 gather(root)
 for(const [m,{p,n,i}] of batches){
  let geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));geo.setIndex(i)
  staticParts.add(new T.Mesh(geo,m))
 }
 const frame=new T.Group();frame.matrix.copy(hinge.parent.matrixWorld);frame.matrixAutoUpdate=false;frame.add(hinge);g.add(frame)
 const star=s.markersById.get('specie.cache0')
 const gem=new T.Mesh(new T.OctahedronGeometry(.145),new T.MeshStandardMaterial({color:0x89faff,emissive:0x1783ae,metalness:.26,roughness:.16}))
 gem.position.set(5.46,-9.48,22.99);g.add(gem);star.display=gem
}
