// The stiletto: in the right hand, blade out past the thumb. Only there while it is used (Force.js).
import { THREE as T, loadGLB } from './three.js?v=20261223-wheel1';
const V = T.Vector3; let model = null;
const CURL = { Index: [1.0, 1.25, 0.7], Middle: [1.1, 1.3, 0.7], Ring: [1.15, 1.3, 0.75], Pinky: [1.2, 1.25, 0.75], Thumb: [0.35, 0.45, 0.35] };
/** Finger joints closed about the grip, worked out from the hand at rest: [bone, its closed local turn]. */
export function fingers(actor, side) {
  const key = '_fist' + side; if (actor[key]) return actor[key];
  const B = actor.bones, hand = B[side + 'Hand']; hand.updateWorldMatrix(true, true); const at = (n) => hand.worldToLocal(B[side + n].getWorldPosition(new V()));
  const F = at('HandMiddle1').normalize(), U = at('HandIndex1').sub(at('HandPinky1')); U.addScaledVector(F, -U.dot(F)).normalize();
  return actor[key] = Object.assign(fist(actor, U, F, side), { U, F });
}
function fist(actor, U, F, side = 'Right') {
  let sk = null; actor.model.traverse((o) => { if (!sk && o.isSkinnedMesh) sk = o.skeleton; }); const B = actor.bones, out = [], M4 = T.Matrix4;
  const bind = (b) => { const i = sk.bones.indexOf(b); return i < 0 ? null : new T.Quaternion().setFromRotationMatrix(new M4().extractRotation(sk.boneInverses[i].clone().invert())); };
  const hand = bind(B[side + 'Hand']), sign = side === 'Right' ? 1 : -1; if (!hand) return out;
  for (const [name, bend] of Object.entries(CURL)) { let up = hand; const axis = (name === 'Thumb' ? F.clone().negate() : U.clone()).applyQuaternion(hand);
    bend.forEach((ang, i) => { const b = B[side + 'Hand' + name + (i + 1)], q = b && bind(b); if (!q) return;
      const rest = up.clone().invert().multiply(q), own = axis.clone().applyQuaternion(q.clone().invert()).normalize(); out.push([b, rest.clone().multiply(new T.Quaternion().setFromAxisAngle(own, ang * sign)), rest]); up = q; }); }
  return out;
}
export function hold(actor) {
  const B = actor.bones, hand = B.RightHand, g = new T.Group(); g.name = 'Stiletto'; g.visible = false; if (!hand) return g;
  hand.updateWorldMatrix(true, true); const at = (n) => hand.worldToLocal(B[n].getWorldPosition(new V()));
  const F = at('RightHandMiddle1').normalize(), U = at('RightHandIndex1').sub(at('RightHandPinky1')); U.addScaledVector(F, -U.dot(F)).normalize(); const N = new V().crossVectors(U, F);
  const s = 1 / hand.getWorldScale(new V()).x; g.scale.setScalar(s); g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(N.clone().negate(), F, U));
  g.position.addScaledVector(F, 0.085 * s).addScaledVector(N, 0.028 * s); hand.add(g); g.userData.fist = fist(actor, U, F);
  (model ||= loadGLB('./assets/props/force/stiletto.glb')).then((x) => { const m = x.scene.clone(true); m.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.add(m); }).catch((e) => console.warn('Stiletto missing', e));
  return g;
}
