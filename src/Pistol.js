// The officers' revolver: the snub .38 from the prop pack, held in the right hand with the arm levelled.
// Used by the armed officer aboard (Takedown.js) and the one guarding Lifeboat 1 (LastWatch.js).
import { THREE, loadGLB } from './three.js?v=20261223-wheel1';
import { lean } from './Grip.js?v=20261223-wheel1';

const DIR = './assets/props/v1.1.0/hideout-weapons-trophies/', SNUB = 'WEAPON_SNUB_REVOLVER';
// Grip centre and muzzle of each, in the prop's own metres.
const KINDS = { WEAPON_SNUB_REVOLVER: ['weapon_snub_revolver', [-0.056, 0.046], [0.09, 0.098]], WEAPON_DERRINGER: ['weapon_derringer', [-0.044, 0.030], [0.07, 0.064]], WEAPON_POCKET_PISTOL: ['weapon_pocket_pistol', [-0.058, 0.048], [0.105, 0.1]],
  WEAPON_SUPPRESSED_PISTOL: ['weapon_suppressed_pistol', [-0.130, 0.048], [0.168, 0.109]], WEAPON_FILIGREE_REVOLVER: ['weapon_filigree_revolver', [-0.088, 0.042], [0.123, 0.095]],
  WEAPON_SUNDOWN: ['../../treasure/gun_sundown', [-0.088, 0.055], [0.124, 0.115]], WEAPON_MOTH: ['../../treasure/gun_moth', [-0.066, 0.045], [0.088, 0.094]] };
// Model space of the prop: barrel +x, up +y. Grip centre and muzzle, in metres.
const FINGERS = [['Index', [0.35, 0.75, 0.5]], ['Middle', [1.05, 1.25, 0.7]], ['Ring', [1.1, 1.25, 0.7]], ['Pinky', [1.15, 1.2, 0.7]]];
const V = THREE.Vector3, Q = THREE.Quaternion;
const _a = new V(), _b = new V(), _q = new Q(), _p = new Q(), _w = new Q(), _m = new THREE.Matrix4();

let flashMat = null;
function flashMaterial() {
  if (flashMat) return flashMat;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 1, 32, 32, 31);
  r.addColorStop(0, '#fff'); r.addColorStop(0.18, '#ffd27a'); r.addColorStop(0.5, '#8a3208'); r.addColorStop(1, '#000');
  g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.fillStyle = r; g.beginPath();   // a ragged burst, not a ball
  const len = [31, 17, 25, 13, 29, 19, 22, 15, 27];
  for (let i = 0; i < len.length * 2; i++) { const a = i / (len.length * 2) * Math.PI * 2, d = i % 2 ? 6 : len[i / 2]; g.lineTo(32 + Math.cos(a) * d, 32 + Math.sin(a) * d); }
  g.fill();
  return flashMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(2.4, 2, 1.6) });
}

/** A loose revolver (barrel along +z), for old characters that have no hand bones. */
export function revolver(kind = SNUB) {
  const [file, GRIP, MUZZLE] = KINDS[kind] || KINDS[SNUB];
  const g = new THREE.Group(); g.name = 'OfficerRevolver';
  const turn = new THREE.Group(); turn.rotation.y = -Math.PI / 2; turn.position.set(0, -GRIP[1], -GRIP[0]); g.add(turn);
  g.muzzle = new THREE.Object3D(); g.muzzle.position.set(MUZZLE[0], MUZZLE[1], 0); turn.add(g.muzzle);
  g.flash = new THREE.Sprite(flashMaterial()); g.flash.scale.setScalar(0.26); g.flash.visible = false; g.muzzle.add(g.flash);
  loadGLB(DIR + file + '.glb').then((gltf) => { const m = gltf.scene.clone(true); m.traverse((o) => { if (o.isMesh) o.castShadow = true; }); turn.add(m); })
    .catch((e) => console.warn('Officer revolver missing', e));
  return g;
}

export class Pistol {
  constructor(actor) {
    this.actor = actor; this.f = 0; this.pitch = 0;
    const B = actor.bones; this.hand = B.RightHand;
    actor.model.updateWorldMatrix(true, true);
    // Hand frame in the hand bone's own space: F along the fingers, U on the thumb side, N out of the palm.
    const at = (n) => this.hand.worldToLocal(B[n].getWorldPosition(new V()));
    this.F = at('RightHandMiddle1').normalize();
    this.U = at('RightHandIndex1').sub(at('RightHandPinky1')); this.U.addScaledVector(this.F, -this.U.dot(this.F)).normalize();
    this.N = new V().crossVectors(this.U, this.F);
    this.basis = new Q().setFromRotationMatrix(_m.makeBasis(this.N, this.U, this.F));
    this.gun = revolver();
    // Bones carry the rig's scale; the gun is built in metres.
    const s = 1 / this.hand.getWorldScale(_a).x; this.gun.scale.setScalar(s);
    this.gun.quaternion.copy(this.basis);
    this.gun.position.set(0, 0, 0).addScaledVector(this.F, 0.082 * s).addScaledVector(this.N, 0.030 * s).addScaledVector(this.U, 0.004 * s);
    this.hand.add(this.gun);
    // Fingers close about the thumb-side axis, each joint from its pose at rest.
    const hw = this.hand.getWorldQuaternion(new Q()), up = this.U.clone().applyQuaternion(hw);
    this.fingers = [];
    for (const [name, bend] of FINGERS) bend.forEach((ang, i) => {
      const b = B['RightHand' + name + (i + 1)]; if (!b) return;
      const axis = up.clone().applyQuaternion(b.getWorldQuaternion(new Q()).invert()).normalize();
      const open = b.quaternion.clone();
      this.fingers.push({ b, open, shut: open.clone().multiply(new Q().setFromAxisAngle(axis, ang)) });
    });
  }

  /** Which gun it is. */
  hold(kind) {
    if (this.kind === kind) return; this.kind = kind; const was = this.gun, g = revolver(kind); g.scale.copy(was.scale); g.quaternion.copy(was.quaternion); g.position.copy(was.position); g.visible = was.visible; was.removeFromParent(); this.hand.add(g); this.gun = g;
  }

  /** f 0 (away) .. 1 (levelled); pitch in radians, positive up. */
  aim(f, pitch = 0, turn = 0) { this.f = f; this.pitch = pitch; this.turn = turn; this.apply(); }   // turn: the hips go with the step, the gun does not

  /** Runs after the animation each frame (BT29.js), so walking and idling never drop the arm. */
  apply() {
    const f = this.f; this.gun.visible = f > 0.05;
    if (!f && !this.up) return;
    this.up = f > 0;
    for (const { b, open, shut } of this.fingers) b.quaternion.slerpQuaternions(open, shut, f);
    if (!f) return;
    if (Math.abs(this.turn || 0) > 0.01) lean(this.actor, 0, 0, this.turn * f);
    const B = this.actor.bones, mq = this.actor.model.getWorldQuaternion(_w).clone(); if (this.turn) mq.premultiply(new Q().setFromAxisAngle(new V(0, 1, 0), this.turn));
    const dir = (x) => new V(x, Math.sin(this.pitch), Math.cos(this.pitch)).normalize().applyQuaternion(mq);
    this._point(B.RightArm, B.RightForeArm, dir(0.16), f);      // slightly across the chest, so the sights meet the eye line
    this._point(B.RightForeArm, B.RightHand, dir(0.02), f);
    const F = dir(0), U = new V(0, 1, 0).applyQuaternion(mq); U.addScaledVector(F, -U.dot(F)).normalize();
    _q.setFromRotationMatrix(_m.makeBasis(new V().crossVectors(U, F), U, F)).multiply(_p.copy(this.basis).invert());
    this._world(this.hand, _q, f);
    B.RightArm.updateMatrixWorld(true);
  }

  _point(bone, child, want, f) {
    bone.updateWorldMatrix(true, true);
    _a.setFromMatrixPosition(bone.matrixWorld); _b.setFromMatrixPosition(child.matrixWorld).sub(_a).normalize();
    this._world(bone, _q.setFromUnitVectors(_b, want).multiply(bone.getWorldQuaternion(_p)), f);
  }

  _world(bone, q, f) {
    const local = bone.parent.getWorldQuaternion(new Q()).invert().multiply(q);
    bone.quaternion.slerp(local, f); bone.updateWorldMatrix(false, true);
  }

  fire(seconds = 0.09) {
    const s = this.gun.flash; s.visible = true; s.material.rotation = Math.random() * 6;
    setTimeout(() => { s.visible = false; }, seconds * 1000);
  }
}

/** The actor's pistol, made the first time it is drawn. */
export const pistolOf = (actor) => (actor.pistol ||= new Pistol(actor));
