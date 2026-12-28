// The struggle when a crewman gets hold of you (Takedown.js): real hands on real arms, on top of the standing pose.
// He has your upper arm and your wrist; you wrench the wrist back and shove at his chest. Each tap throws your weight.
import { THREE } from './three.js?v=20261223-wheel1';

const V = THREE.Vector3, Q = THREE.Quaternion;
const _a = new V(), _b = new V(), _q = new Q(), _p = new Q();
const at = (o, v = new V()) => { o.updateWorldMatrix(true, false); return v.setFromMatrixPosition(o.matrixWorld); };

export function turnWorld(bone, q) {   // q: extra world rotation
  const w = q.clone().multiply(bone.getWorldQuaternion(_p));
  bone.quaternion.copy(bone.parent.getWorldQuaternion(new Q()).invert().multiply(w));
  bone.updateWorldMatrix(false, true);
}
function point(bone, child, to) {
  at(bone, _a); at(child, _b).sub(_a).normalize();
  turnWorld(bone, _q.setFromUnitVectors(_b, to.clone().sub(_a).normalize()).clone());
}

/** Put a hand at `target` (world): shoulder and elbow only, elbow down and a little out, never overstretched. */
export function reach(actor, side, target, k = 1) {
  const B = actor.bones, up = B[side + 'Arm'], fore = B[side + 'ForeArm'], hand = B[side + 'Hand'];
  if (!up || !fore || !hand) return;
  const S = at(up), E = at(fore), W = at(hand), l1 = S.distanceTo(E), l2 = E.distanceTo(W);
  const T = W.clone().lerp(target, k), dir = T.clone().sub(S), d = Math.min(dir.length(), (l1 + l2) * 0.985); dir.normalize();
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), off = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  const out = new V(side === 'Left' ? 0.45 : -0.45, -1, -0.15).applyQuaternion(actor.model.getWorldQuaternion(new Q()));
  out.addScaledVector(dir, -out.dot(dir)).normalize();
  const elbow = S.clone().addScaledVector(dir, along).addScaledVector(out, off);
  point(up, fore, elbow);
  point(fore, hand, S.clone().addScaledVector(dir, d));
}

function fingersOf(actor) {
  if (actor._gripFingers) return actor._gripFingers;
  const list = [], B = actor.bones;
  for (const side of ['Right', 'Left']) {
    const idx = B[side + 'HandIndex1'], pin = B[side + 'HandPinky1']; if (!idx || !pin) continue;
    const u = at(idx).sub(at(pin)).normalize(), s = side === 'Right' ? 1 : -1;
    for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) [0.55, 0.8, 0.45].forEach((ang, i) => {
      const b = B[side + 'Hand' + f + (i + 1)]; if (!b) return;
      const axis = u.clone().applyQuaternion(b.getWorldQuaternion(new Q()).invert()).normalize();
      list.push({ b, q: new Q().setFromAxisAngle(axis, ang * s) });
    });
  }
  return actor._gripFingers = list.map((f) => ({ b: f.b, open: f.b.quaternion.clone(), shut: f.b.quaternion.clone().multiply(f.q) }));
}
const curl = (actor, k) => { for (const f of fingersOf(actor)) f.b.quaternion.slerpQuaternions(f.open, f.shut, k); };

export function lean(actor, pitch, roll, twist) {
  const mq = actor.model.getWorldQuaternion(new Q());
  for (const name of ['Spine', 'Spine1']) {
    const b = actor.bones[name]; if (!b) continue;
    // Drawn again before the animation moved the bone (extra passes, skipped crowd frames): start from its own pose.
    const g = b.userData.grip ||= { base: new Q(), wrote: new Q(0, 0, 0, 0) };
    if (b.quaternion.equals(g.wrote)) { b.quaternion.copy(g.base); b.updateWorldMatrix(false, true); } else g.base.copy(b.quaternion);
    turnWorld(b, mq.clone().multiply(new Q().setFromEuler(new THREE.Euler(pitch / 2, twist / 2, roll / 2))).multiply(mq.clone().invert()));
    g.wrote.copy(b.quaternion);
  }
}

export class Grip {
  constructor(me, him) { this.me = me; this.him = him; this.helpers = []; this.t = 0; this.k = 0; this.tug = 0; this.side = 1; }
  tap(side) { this.side = side; this.tug = 1; }
  step(dt) { this.t += dt; this.k = Math.min(1, this.k + dt * 6); this.tug = Math.max(0, this.tug - dt * 4.5); }
  apply() {
    const { me, him, k, t, tug, side } = this;
    const sway = Math.sin(t * 5.2) * 0.05;
    lean(me, (-0.14 - 0.12 * tug) * k, (sway + side * 0.12 * tug) * k, side * 0.24 * tug * k);
    lean(him, (0.17 + 0.05 * Math.sin(t * 4.1)) * k, (-sway - side * 0.07 * tug) * k, -side * 0.1 * tug * k);
    const mq = me.model.getWorldQuaternion(new Q());
    const chest = at(me.bones.Spine2);
    // Your held right wrist: hauled back towards your own ribs. Your left hand: shoving at his chest.
    reach(me, 'Right', chest.clone().add(new V(-0.27 - 0.03 * tug, -0.1 + 0.04 * tug, 0.27 - 0.1 * tug).applyQuaternion(mq)), k);
    const hq = him.model.getWorldQuaternion(new Q());
    reach(me, 'Left', at(him.bones.Spine2).add(new V(-0.1, 0.02, 0.17).applyQuaternion(hq)), k);
    curl(me, 0.3 * k);
    const arm = (s, u) => at(me.bones[s + 'Arm']).lerp(at(me.bones[s + 'ForeArm']), u);
    // He faces you, so his left hand is across from your right.
    const back = (v, d) => v.add(at(him.bones.Spine2).sub(v).setY(0).normalize().multiplyScalar(d));
    reach(him, 'Left', back(at(me.bones.RightForeArm).lerp(at(me.bones.RightHand), 0.8), 0.05), k);
    reach(him, 'Right', back(arm('Left', 0.55), 0.09), k);
    curl(him, k);
    for (const o of this.helpers) {
      const from = at(o.bones.Spine2), s = at(me.bones.RightArm).distanceTo(from) < at(me.bones.LeftArm).distanceTo(from) ? 'Right' : 'Left';
      if (at(me.bones[s + 'Arm']).distanceTo(from) > 0.95) continue;
      const put = (hand, u) => { const v = arm(s, u); reach(o, hand, v.add(from.clone().sub(v).setY(0).normalize().multiplyScalar(0.08)), k); };
      lean(o, 0.12 * k, 0, 0); put('Right', 0.25); put('Left', 0.75); curl(o, k);
    }
  }
}
