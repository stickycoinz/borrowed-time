export function sit(model,t,phase,high=false){
 if(!model)return
 const hips=model.getObjectByName('Hips')
 if(!hips)return
 hips.position.set(0,(high?.95:.545)/model.scale.y,0)
 hips.rotation.set(0,0,0)
 for(const sign of [-1,1]){
  model.getObjectByName('Thigh'+sign)?.rotation.set(-1.54,sign*.12,0)
  model.getObjectByName('Knee'+sign)?.rotation.set(1.46,0,0)
  model.getObjectByName('Foot'+sign)?.rotation.set(.08,0,0)
  model.getObjectByName('Arm'+sign)?.rotation.set(-.5,0,-sign*.13)
  model.getObjectByName('Elbow'+sign)?.rotation.set(-.83,0,0)
 }
 model.getObjectByName('Head')?.rotation.set(.07*Math.sin(t*2+phase),.36*Math.sin(t*.86+phase),0)
}
