// Borrowed Time · WHAT A BLOW LOOKS LIKE. The body gives way from where it was hit, dust comes off the cloth, and your view jumps.
//
//   Only pictures: who was hit, and what became of them, is settled in Fists.js and Gun.js.
import { THREE as T } from './three.js?v=20261223-wheel1';
import { postPose } from './BT29.js?v=20261223-wheel1';
import { lean, turnWorld, reach } from './Grip.js?v=20261223-wheel1';
import { dustTexture } from './Tools.js?v=20261223-wheel1';

const V = T.Vector3, Q = T.Quaternion, CLOTH = 0x8b8074, LIFE = 0.7;
const headOf = (A) => { const h = A.bones.Head; h.updateWorldMatrix(true, false); return new V().setFromMatrixPosition(h.matrixWorld); };

/** Bent back from the blow: there in a twentieth of a second, gone in half of one. */
class Flinch {
  constructor(actor, dir, k, head) { Object.assign(this, { actor, dir: dir.clone().setY(0).normalize(), k, head, t: 0 }); }
  apply() {
    const A = this.actor, h = A.bones?.Head; if (!h || !A.model.parent) return; const f = this.k * Math.min(1, this.t / 0.05) * Math.exp(-Math.max(0, this.t - 0.05) * 6.5); if (f < 0.01) return;
    const mq = A.model.getWorldQuaternion(new Q()), d = this.dir.clone().applyQuaternion(mq.clone().invert());
    lean(A, d.z * 0.27 * f, -d.x * 0.3 * f, 0.22 * f);
    const g = h.userData.blow ||= { base: new Q(), wrote: new Q(0, 0, 0, 0) }; if (h.quaternion.equals(g.wrote)) h.quaternion.copy(g.base); else g.base.copy(h.quaternion);
    turnWorld(h, mq.clone().multiply(new Q().setFromEuler(new T.Euler(d.z * 0.34 * this.head * f, 0.75 * this.head * f, -d.x * 0.4 * this.head * f))).multiply(mq.clone().invert())); g.wrote.copy(h.quaternion);
  }
}
/** The fist arrives where the face is. */
class Aim {
  constructor(actor, him) { Object.assign(this, { actor, him, k: 0 }); }
  apply() { if (this.k > 0.01 && this.him.bones?.Head && this.him.model.parent) { const at = headOf(this.him), me = headOf(this.actor), d = me.clone().sub(at).setY(0).normalize(); at.addScaledVector(d, 0.13); at.y -= 0.01; reach(this.actor, 'Right', at, this.k); } }
}

export class Blows {
  constructor(L) { Object.assign(this, { L, bent: new Set(), clouds: [], slides: new Map(), jump: null, last: 0 }); }
  reset() { for (const b of this.bent) postPose.delete(b); this.bent.clear(); this.slides.clear(); this.jump = null; this.punch(null); for (const c of this.clouds) this._clear(c); this.clouds.length = 0; }

  flinch(actor, dir, k = 1, head = 1) { if (!actor?.bones) return; for (const b of this.bent) if (b.actor === actor) { postPose.delete(b); this.bent.delete(b); } const b = new Flinch(actor, dir, k, head); this.bent.add(b); postPose.add(b); }
  punch(actor, him) { if (this.aim) postPose.delete(this.aim); this.aim = null; if (actor && him?.bones) postPose.add(this.aim = new Aim(actor, him)); }
  /** Back a step, never through anything. pos: a Vector3 that is moved. */
  slide(who, pos, dir, far, set) { const d = dir.clone().setY(0).normalize(); this.slides.set(who, { pos, d, left: far, set }); }
  jolt(k, side = 0) { this.jump = { k, side, at: performance.now() }; }
  face(actor) { return headOf(actor); }

  /** Dust knocked out of cloth, or plaster out of a wall. */
  puff(at, dir, { size = 1, color = CLOTH, n = 9 } = {}) {
    const map = this.map ||= dustTexture(), g = new T.Group(); g.position.copy(at); g.name = 'BlowDust';
    const bits = Array.from({ length: n }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map, color, transparent: true, depthWrite: false, opacity: 0, rotation: Math.random() * 6 })); g.add(s); return { s, v: new V(Math.random() - 0.5, Math.random() - 0.35, Math.random() - 0.5).multiplyScalar(1.5 * size).addScaledVector(dir, (0.4 + Math.random()) * 1.1 * size), r: (0.07 + Math.random() * 0.09) * size, k: 0.2 + Math.random() * 0.2 }; });
    (this.L.scene || this.L.npcManager.parentGroup).add(g); const c = { g, bits, t: 0 }; this.clouds.push(c); if (this.clouds.length > 4) this._clear(this.clouds.shift());
  }
  _clear(c) { c.g.removeFromParent(); for (const b of c.bits) b.s.material.dispose(); }

  after(dt, cam) {
    for (const b of this.bent) { b.t += dt; if (b.t > 0.75) { postPose.delete(b); this.bent.delete(b); } }
    for (const c of [...this.clouds]) {
      c.t += dt; if (c.t > LIFE) { this._clear(c); this.clouds.splice(this.clouds.indexOf(c), 1); continue; }
      const u = c.t / LIFE; for (const b of c.bits) { b.v.multiplyScalar(Math.exp(-dt * 5)); b.v.y -= dt * 0.25; b.s.position.addScaledVector(b.v, dt); b.s.scale.setScalar(b.r * (1 + 2.2 * Math.sqrt(u))); b.s.material.opacity = b.k * Math.min(1, u * 12) * (1 - u) ** 1.5; }
    }
    for (const [who, s] of this.slides) {
      const far = Math.min(s.left, Math.max(0.25, s.left * 9) * dt), x = s.pos.x + s.d.x * far, z = s.pos.z + s.d.z * far; if (far < 0.001 || !this.L.npcManager._free(x, s.pos.y, z)) { this.slides.delete(who); continue; }
      s.pos.x = x; s.pos.z = z; s.left -= far; s.set?.(); if (s.left < 0.01) this.slides.delete(who);
    }
    const j = this.jump; if (j && cam) { const t = (performance.now() - j.at) / 1000, f = j.k * Math.exp(-t * 11); if (t > 0.5) this.jump = null; else { cam.translateZ(-0.09 * f * Math.cos(t * 34)); cam.translateY(0.035 * f * Math.sin(t * 41)); cam.rotateZ(0.022 * f * (j.side || 1) * Math.cos(t * 29)); cam.updateMatrixWorld(); } }
  }
}
