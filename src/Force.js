// Borrowed Time · FORCE: two people in one movement, hands really on each other.
//
//   The movements are fitted in pairs to these bodies (assets/anims/takedowns): where both stand, and every joint, thirty times a second.
//   KNOCK OUT  from behind. Cold for two minutes; another player is down for eight seconds.
//   KILL       from any side but in the open only if you like an audience. For good.
//   FROM IN FRONT another player sees it coming: one moment, one key, and they have your arm and throw you off (wrench). From behind they do not.
//   Which movement it is depends on where you are: behind them, face to face, seated, at the rail, in a cabin, a corridor or the lift.
//   In a match one page says yes to each: the player it happens to, or the host for everybody else aboard. Then every page plays the same.
import { THREE as T } from './three.js?v=20261223-wheel1';
import { postPose } from './BT29.js?v=20261223-wheel1';
import { hold, fingers } from './Blade.js?v=20261223-wheel1';
import { reach, turnWorld } from './Grip.js?v=20261223-wheel1';
import { keyFor } from './Keys.js?v=20261223-wheel1';

const PATH = './assets/anims/takedowns/', KO_SECS = 120, OUT_SECS = 8, REACH = 1.9, IN = 0.34, OUT = 0.36, ASK = 1.4, LOOSE = 0.3, OPENS = 0.64, SHUTS = 0.1, WARY = 6000;
const CREW = ['steward', 'officer', 'guard', 'purser', 'waiter', 'cook', 'bartender', 'porter', 'sailor'];
// When the blow lands, when they notice, and when they are down, in seconds of the movement; bend: which way the blow folds them.
const BEAT = {
  rear_stab_blend: { hit: 1.6, wake: 1.1, down: 2.75, bend: -0.42 }, front_hug_stab: { hit: 1.55, wake: 0.95, down: 3.0, bend: 0.4 },
  barstool_kill: { hit: 1.62, wake: 1.1, down: 2.9, bend: -0.3 }, rear_chokehold: { hit: 1.12, wake: 0.85, down: 3.0, bend: -0.28 },
  rail_push_takedown: { hit: 1.95, wake: 1.3, down: 2.9, bend: 0.1, fall: 1.15 }, neck_break: { hit: 1.72, wake: 1.15, down: 2.6, bend: -0.06 }, rail_garrote: { hit: 2.0, wake: 1.25, down: 2.8, bend: -0.12, slow: [1.35, 2.0] },
  chloroform_takedown: { hit: 1.95, wake: 1.2, down: 4.1, bend: 0.12 }, elevator_ambush_takedown_v1: { hit: 2.15, wake: 1.15, down: 3.4, bend: 0.1, slow: [1.3, 2.1] },
};
// These two ended sitting up against a wall that is not there: they go down flat instead, the way another movement lies. [whose lying, from frame, to frame]
/** Seen from this far round from the way the victim faces. */
const FACE = { rail_push_takedown: 2.2, rail_garrote: 1.0, neck_break: 0.9, chloroform_takedown: 0.9, elevator_ambush_takedown_v1: 1.5 };
/** The movements that end with a knee drawn up: from when, and how far it is straightened under a skirt. */
const SKIRT = { neck_break: [1.95, 0.9], rear_stab_blend: [1.85, 0.9], elevator_ambush_takedown_v1: [2.5, 0.8], front_hug_stab: [2.2, 0.8] };
/** The movements that end lying on the floor: from when the floor takes the weight. */
const LIES = { rear_stab_blend: 2.3, front_hug_stab: 2.55, rear_chokehold: 2.55, neck_break: 2.3, rail_garrote: 2.4, chloroform_takedown: 3.4, elevator_ambush_takedown_v1: 2.9 };
const TOPPLE = { neck_break: ['rear_stab_blend', 57, 86], elevator_ambush_takedown_v1: ['front_hug_stab', 74, 106] };
function topple(c, [from, a, b]) {
  const o = bank.get(from), n = c.stride, end = (o.count * 2 - 1) * n, turn = new Q().setFromAxisAngle(UP, heading(c, 1, a) - heading(o, 1, 20)), d = c.data, q = new Q(), z = new Q();
  const p0 = hips(c, 1, a), lie = hips(o, 1, o.count - 1), off = lie.clone().sub(hips(o, 1, 70)).setY(0).applyQuaternion(turn);
  for (let f = a; f < c.count; f++) { const x = Math.min(1, (f - a) / (b - a)), k = x * x * (3 - 2 * x), i = (c.count + f) * n;
    const y0 = d[i + 1]; d[i] = p0.x + off.x * k; d[i + 1] = y0 + (lie.y - y0) * k; d[i + 2] = p0.z + off.z * k;
    for (let j = 0; j < bones.length; j++) { q.fromArray(d, i + 3 + j * 4); z.fromArray(o.data, end + 3 + j * 4); if (bones[j] === 'Hips') z.premultiply(turn); q.slerp(z, k).toArray(d, i + 3 + j * 4); } }
}
const beat = (c) => BEAT[c.name] || { hit: c.secs * 0.4, wake: 0.2, down: c.secs * 0.75, bend: 0 };
/** How fast the movement runs: quick to them, a held breath on the blow, heavy going down, quick away. */
const pace = (c, t, seen) => { const b = beat(c); if (seen && t < b.hit) return 0.95; if (b.slow && t > b.slow[0] && t < b.slow[1]) return 0.8; return t < b.hit - 0.1 ? 1.55 : t < b.hit + 0.1 ? 0.5 : t < b.down ? 1.3 : b.fall || 1.85; };
const BLADE = new Set(['rear_stab_blend', 'front_hug_stab', 'bench_stab', 'barstool_kill', 'chloroform_takedown']);
const V = T.Vector3, Q = T.Quaternion, UP = new V(0, 1, 0);
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = (x) => Math.round(x * 1000) / 1000;
const _v = new V(), _w = new V(), _q = new Q(), _r = new Q(), _p = new Q();

const bank = new Map(); let bones = null, loading = null;
export function loadForce() {
  return loading ||= (async () => {
    const meta = await (await fetch(PATH + 'index.json')).json(), stride = 3 + 4 * meta.bones.length; bones = meta.bones;
    await Promise.all(Object.entries(meta.sets).map(async ([name, count]) => {
      const data = new Float32Array(await (await fetch(PATH + name + '.bin')).arrayBuffer());
      if (data.length !== stride * count * 2) throw Error('Takedown ' + name + ' is the wrong size');
      bank.set(name, { name, count, stride, data, secs: (count - 1) / 30 });
    }));
    const g = bank.get('rail_garrote'); if (g) bank.set('neck_break', { ...g, name: 'neck_break', data: g.data.slice() });
    for (const [name, how] of Object.entries(TOPPLE)) if (bank.has(name)) topple(bank.get(name), how);
    const o = bank.get('rail_push_takedown'); if (o) for (let f = 97; f < o.count; f++) { const i = (o.count + f) * o.stride, x = (f - 96) / 30; o.data[i + 1] = 0.36 - 2.3 * x - 4.9 * x * x; o.data[i + 2] = -0.97 - 0.8 * x; }   // all the way to the water
    if (o) for (let f = 66; f < o.count; f++) o.data[(o.count + f) * o.stride + 2] -= 0.7 * ease((f - 66) / 24);   // clear of the ledge under the rail
    return bank;
  })();
}
/** Hips (metres, in the pair's own frame) of role 0 = you, 1 = them, at a frame. */
const hips = (c, role, frame, out = new V()) => out.fromArray(c.data, (role * c.count + Math.max(0, Math.min(c.count - 1, frame))) * c.stride);
const heading = (c, role, frame) => { _q.fromArray(c.data, (role * c.count + frame) * c.stride + 3); _v.set(0, 0, 1).applyQuaternion(_q); return Math.atan2(_v.x, _v.z); };

/** One body in the movement. Writes its bones just before the picture is drawn; the ship's own animation is left as it was. */
class Figure {
  constructor(actor, clip, role, take) { this.actor = actor; this.clip = clip; this.role = role; this.take = take; this.base = new Map(); this.w = 0; }
  _undo() { for (const [b, s] of this.base) { if (b.quaternion.equals(s.wrote)) b.quaternion.copy(s.q); if (s.p && b.position.equals(s.wroteP)) b.position.copy(s.p); } }
  apply() {
    const { actor, clip, take, role } = this; if (!this.w || !actor.model.parent) return;
    this._undo(); actor.model.updateWorldMatrix(true, true);
    const frame = Math.min(clip.count - 1, take.t * 30), a = Math.floor(frame), b = Math.min(clip.count - 1, a + 1), f = frame - a, i = (role * clip.count + a) * clip.stride, j = (role * clip.count + b) * clip.stride, d = clip.data, w = this.w;
    const turn = _r.setFromAxisAngle(UP, take.angle), B = actor.bones, hip = B.Hips;
    _v.fromArray(d, i).lerp(_w.fromArray(d, j), f).applyQuaternion(turn); const lift = actor.model.userData.baseY || 0;
    _v.add(take.at); _v.y += lift;                         // where the hips belong in the ship
    const keep = (o, pos) => { let s = this.base.get(o); if (!s) this.base.set(o, s = { q: new Q(), wrote: new Q(), p: pos ? new V() : null, wroteP: pos ? new V() : null }); s.q.copy(o.quaternion); if (pos) s.p.copy(o.position); return s; };
    const hs = keep(hip, true), local = hip.parent.worldToLocal(_v); hip.position.lerp(local, w); hs.wroteP.copy(hip.position);
    const into = hip.parent.getWorldQuaternion(new Q()).invert().multiply(turn);
    for (let k = 0; k < bones.length; k++) {
      const o = B[bones[k]]; if (!o) continue; const s = o === hip ? hs : keep(o), n = 3 + k * 4;
      _q.fromArray(d, i + n).slerp(_p.fromArray(d, j + n), f); if (o === hip) _q.premultiply(into); const shut = this.fist?.get(o); if (shut) _q.copy(shut);
      o.quaternion.slerp(_q, w); s.wrote.copy(o.quaternion);
    }
    if (role === 1 && actor.tpl?.female && SKIRT[clip.name]) {   // lying down, the knees stay inside the skirt
      const [from, most] = SKIRT[clip.name], k = most * ease((take.t - from) / 0.6) * w; if (k > 0.01) for (const side of ['Left', 'Right']) for (const n of ['UpLeg', 'Leg']) { const q = bones.indexOf(side + n), o = B[side + n]; if (q >= 0 && o) o.quaternion.slerp(_q.fromArray(d, clip.count * clip.stride + 3 + q * 4), k); }
    }
    if (role === 1 && LIES[clip.name]) this._floor(B, ease((take.t - LIES[clip.name]) / 0.55) * w, take.at.y);
    if (role === 1 && take.fa && take.fa !== this && take.fa.w) this.after = true;
    this._arms(B); this._hands(B, (side) => side === 'Right' && this.fist ? 1 : 0.38);
    if (role === 1) this._flinch(B);
    this._keep(); actor.fit.framed = true; actor.settle(); if (this.after) { this.after = false; take.fa.grip(this); }
  }
  /** The weight goes into the floor: hips, chest and head come to rest on it, and nothing goes through it. */
  _floor(B, k, y) {
    if (k < 0.01) return; const at = (b) => { b.updateWorldMatrix(true, false); return new V().setFromMatrixPosition(b.matrixWorld); };
    const p = at(B.Hips), low = Math.max(0, p.y - y - 0.15) * k; if (low > 0.001) { p.y -= low; B.Hips.position.copy(B.Hips.parent.worldToLocal(p)); }
    const rest = (a, b, min, max) => { if (!B[a] || !B[b]) return; const o = at(B[a]), c = at(B[b]).sub(o), l = c.length() || 1, h = o.y + c.y - y, want = Math.max(min, Math.min(max, h)); if (Math.abs(want - h) < 0.004) return;
      const dy = Math.max(-0.98 * l, Math.min(0.98 * l, y + want - o.y)), flatNow = Math.hypot(c.x, c.z) || 1e-4, flatNew = Math.sqrt(l * l - dy * dy), to = new V(c.x / flatNow * flatNew, dy, c.z / flatNow * flatNew);
      turnWorld(B[a], new Q().slerp(new Q().setFromUnitVectors(c.divideScalar(l), to.divideScalar(l)), k)); };
    rest('Spine', 'Neck', 0.1, 0.14); rest('Neck', 'Head', 0.07, 0.105);
    for (const s of ['Left', 'Right']) { rest(s + 'UpLeg', s + 'Leg', 0.07, 0.3); rest(s + 'Leg', s + 'Foot', 0.06, 0.13); rest(s + 'Arm', s + 'ForeArm', 0.05, 0.2); rest(s + 'ForeArm', s + 'Hand', 0.035, 0.12); }
  }
  _keep() { for (const [b, s] of this.base) s.wrote.copy(b.quaternion); }
  _hands(B, k) { for (const side of ['Left', 'Right']) for (const [b, shut, rest] of fingers(this.actor, side)) { _q.copy(rest).slerp(shut, k(side)); b.quaternion.copy(this.base.get(b)?.q || b.quaternion).slerp(_q, this.w); } }
  /** The blow goes through them: the back arches or folds, the head follows late. */
  _flinch(B) {
    const { take } = this, m = beat(this.clip), x = take.t - m.hit; if (x < 0 || x > 1.1) return; const k = Math.min(1, x / 0.07) * Math.exp(-x * 3.4) * m.bend, late = Math.min(1, x / 0.16) * Math.exp(-x * 3) * m.bend;
    const side = new V(1, 0, 0).applyAxisAngle(UP, take.angle + heading(this.clip, 1, Math.min(this.clip.count - 1, Math.round(m.hit * 30))));
    for (const [n, a] of [['Spine1', k * 0.6], ['Spine2', k * 0.5], ['Neck', -late * 0.5], ['Head', -late * 0.7]]) if (B[n]) { B[n].updateWorldMatrix(true, true); turnWorld(B[n], new Q().setFromAxisAngle(side, a)); }
  }
  /** After both bodies are placed: your hands go to them, not to the air near them. */
  grip(them) {
    const { actor, take, clip } = this, m = beat(clip), t = take.t, B = actor.bones, X = them.actor.bones, win = (a, b, c, d) => ease((t - a) / (b - a)) * ease((d - t) / (d - c)) * this.w; if (!BEAT[clip.name] || !X.Head) return;
    const at = (n) => { X[n].updateWorldMatrix(true, false); return new V().setFromMatrixPosition(X[n].matrixWorld); };
    const l = at('LeftArm'), r = at('RightArm'), left = l.clone().sub(r).normalize(), up = at('Neck').sub(at('Spine')).normalize(), fwd = left.clone().cross(up).normalize();   // their own left, up and front
    const put = (side, p, k) => { if (k > 0.01) reach(actor, side, p, k); }, off = (p, f, u, s) => p.clone().addScaledVector(fwd, f).addScaledVector(up, u).addScaledVector(left, s);
    let hold = 0; if (this._newer(clip.name, m, t, win, off, put, at, fwd, up, left, them)) { this._keep(); actor.settle(); return; }
    if (clip.name === 'rear_chokehold') {
      hold = win(0.7, 1.05, 2.2, 2.6); put('Right', off(at('Neck'), 0.12, 0.02, 0.13), hold); put('Left', off(at('Head'), -0.11, 0.05, 0.05), hold);
      if (hold > 0.01) this._hands(B, () => 0.38 + 0.35 * hold);
    } else {
      const front = clip.name === 'front_hug_stab', seat = clip.name === 'barstool_kill';
      hold = win(m.wake - 0.25, m.wake + 0.1, m.hit + 0.55, m.hit + 0.95);
      put('Left', front ? off(at('RightArm'), -0.09, 0.03, 0.05) : off(at('Head'), 0.13, 0.0, 0.10), hold);
      const go = win(m.hit - 0.45, m.hit - 0.12, m.hit + 0.35, m.hit + 0.65), push = ease((t - (m.hit - 0.14)) / 0.14) * (1 - ease((t - (m.hit + 0.28)) / 0.25));
      if (go > 0.01) {
        const entry = front ? off(at('Spine'), 0.13, 0.04, -0.03) : off(at(seat ? 'Spine2' : 'Spine1'), -0.12, seat ? 0.05 : 0.02, -0.06), into = fwd.clone().multiplyScalar(front ? -1 : 1).addScaledVector(up, front ? 0.35 : seat ? -0.35 : 0.1).normalize();
        put('Right', entry.clone().addScaledVector(into, -(0.10 + 0.26 * (1 - push))), go);
        const U = fingers(actor, 'Right').U, h = B.RightHand; h.updateWorldMatrix(true, true); const now = U.clone().transformDirection(h.matrixWorld), q = new Q().setFromUnitVectors(now, into); turnWorld(h, new Q().slerp(q, go));
      }
      this._hands(B, (side) => side === 'Right' ? 1 : 0.38 + 0.3 * hold);
    }
    this._keep(); actor.settle();
  }
  /** The four later kills. True when it was one of them. */
  _newer(name, m, t, win, off, put, at, fwd, up, left, them) {
    const { actor } = this, X = them.actor.bones, B = actor.bones, claw = (r, l, k) => { if (k <= 0.01) return; reach(them.actor, 'Right', r, k); reach(them.actor, 'Left', l, k); them._keep(); them.actor.settle(); };
    if (name === 'rail_push_takedown') {              // a shove in the back, a hand under the knees, and over
      const c = this.clip, skirt = them.actor.tpl?.female ? ease((t - 1.75) / 0.25) : 0;
      if (skirt > 0.01) { for (const side of ['Left', 'Right']) for (const [b, k] of [['UpLeg', 0.7], ['Leg', 0.9], ['Foot', 0.7]]) { const j = bones.indexOf(side + b); if (j >= 0) X[side + b].quaternion.slerp(_q.fromArray(c.data, c.count * c.stride + 3 + j * 4), k * skirt); } them._keep(); them.actor.settle(); }
      const lift = win(1.55, 1.85, 2.35, 2.65); put('Right', at('RightUpLeg').lerp(at('RightLeg'), 0.75).addScaledVector(fwd, 0.05), lift); put('Left', off(at('Spine1'), -0.13, 0, 0), win(1.25, 1.5, 2.2, 2.5)); this._hands(B, () => 0.38 + 0.2 * lift); return true;
    }
    if (name === 'rail_garrote') {                    // a cord, crossed behind the neck and pulled
      const hold = win(0.95, 1.4, 2.25, 2.55), n = at('Neck'), sh = Math.sin(t * 34) * 0.006 * hold;
      put('Right', off(n, -0.15, 0.06 + sh, -0.12), hold); put('Left', off(n, -0.15, 0.05 - sh, 0.12), hold);
      this._hands(B, () => 0.38 + 0.6 * hold);
      claw(off(n, 0.11, -0.05, -0.095), off(n, 0.11, -0.065, 0.095), win(1.4, 1.62, 2.05, 2.5));
      this._cord(hold, n, off); return true;
    }
    if (name === 'neck_break') {                     // one hand on the jaw, one on the crown, and round
      const hold = win(1.05, 1.42, 1.86, 2.1), set = ease((t - 1.42) / 0.2) * (1 - ease((t - m.hit) / 0.05)), snap = ease((t - m.hit) / 0.07), limp = 1 - 0.6 * ease((t - 1.95) / 0.6), w = them.w * (-0.22 * set + 0.95 * snap * limp);
      if (Math.abs(w) > 0.001) { for (const [b, k] of [['Neck', 0.4], ['Head', 0.6]]) turnWorld(X[b], new Q().setFromAxisAngle(up, w * k)); them._keep(); them.actor.settle(); }
      const q = new Q().setFromAxisAngle(up, w), h = at('Head'), on = (f, u, s) => h.clone().add(new V().addScaledVector(fwd, f).addScaledVector(up, u).addScaledVector(left, s).applyQuaternion(q));
      put('Right', on(0.09, -0.05, -0.07), hold); put('Left', on(-0.02, 0.10, 0.10), hold); this._hands(B, () => 0.38 + 0.15 * hold); return true;
    }
    if (name === 'chloroform_takedown') {        // a hand over the mouth, the blade across, left to right
      const n = at('Neck'), hush = win(m.wake - 0.2, m.wake + 0.12, m.hit + 0.5, m.hit + 0.9), go = win(m.hit - 0.5, m.hit - 0.14, m.hit + 0.3, m.hit + 0.65), cut = ease((t - (m.hit - 0.05)) / 0.16);
      put('Left', off(at('Head'), 0.13, 0.0, 0.09), hush);
      if (go > 0.01) { put('Right', off(n, 0.135, -0.015, -0.08 - 0.21 * cut), go);
        const into = left.clone().addScaledVector(fwd, -0.22).normalize(), U = fingers(actor, 'Right').U, h = B.RightHand; h.updateWorldMatrix(true, true); turnWorld(h, new Q().slerp(new Q().setFromUnitVectors(U.clone().transformDirection(h.matrixWorld), into), go)); }
      this._hands(B, (side) => side === 'Right' ? 1 : 0.38 + 0.25 * hush);
      claw(off(n, 0.11, -0.05, -0.085), off(n, 0.125, -0.07, 0.085), win(m.hit + 0.12, m.hit + 0.35, 2.75, 3.2)); return true;
    }
    if (name === 'elevator_ambush_takedown_v1') {     // both hands on the throat, face to face, and down
      const hold = win(1.0, 1.32, 2.35, 2.65), n = at('Neck'), sh = Math.sin(t * 31) * 0.008 * hold;
      put('Right', off(n, 0.125, -0.02 + sh, 0.075), hold); put('Left', off(n, 0.125, -0.02 - sh, -0.075), hold); this._hands(B, () => 0.38 + 0.35 * hold);
      const wrist = (s) => new V().setFromMatrixPosition(B[s + 'Hand'].matrixWorld).lerp(new V().setFromMatrixPosition(B[s + 'ForeArm'].matrixWorld), 0.28).addScaledVector(up, 0.015);
      claw(wrist('Left'), wrist('Right'), win(1.35, 1.6, 2.1, 2.4)); return true;
    }
    return false;
  }
  _cord(k, n, off) {
    const { actor, take } = this; if (!take.cord) { take.cord = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.9 })); take.cord.frustumCulled = false; take.cord.castShadow = true; let top = actor.model; while (top.parent) top = top.parent; top.add(take.cord); }
    const c = take.cord; if (!(c.visible = k > 0.6)) return; const hand = (s) => actor.bones[s + 'HandMiddle1'].getWorldPosition(new V());
    const pts = [hand('Right'), off(n, -0.06, 0.055, 0.045), off(n, 0.0, 0.05, 0.075), off(n, 0.06, 0.045, 0.045), off(n, 0.078, 0.045, 0), off(n, 0.06, 0.045, -0.045), off(n, 0.0, 0.05, -0.075), off(n, -0.06, 0.055, -0.045), hand('Left')];
    c.geometry.dispose(); c.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, 0.0045, 6);
  }
  /** A coat's armhole gapes when an arm goes straight up, so arms stop a little above the shoulder. */
  _arms(B) {
    if (!B.Spine2 || !B.Neck) return; B.Spine2.updateWorldMatrix(true, true);
    const at = (b) => new V().setFromMatrixPosition(b.matrixWorld), up = at(B.Neck).sub(at(B.Spine2)).normalize();
    for (const side of ['Left', 'Right']) {
      const arm = B[side + 'Arm'], d = at(B[side + 'ForeArm']).sub(at(arm)).normalize(), e = Math.asin(Math.max(-1, Math.min(1, d.dot(up)))), over = e - 0.12; if (over <= 0) continue;
      const q = arm.parent.getWorldQuaternion(new Q()), turn = new Q().setFromAxisAngle(d.clone().cross(up).normalize(), -over * 0.85);
      arm.quaternion.premultiply(q.clone().invert().multiply(turn).multiply(q)); this.base.get(arm)?.wrote.copy(arm.quaternion);
    }
  }
  done() { this._undo(); this.actor.fit.framed = false; }
}

export class Force {
  constructor(L) { Object.assign(this, { L, takes: new Set(), laid: new Map(), asking: null, out: null, cut: new Set(), count: 0, refused: 0, log: [], wary: new Map() }); this._ring(); loadForce().then(() => { this.ready = true; }).catch((e) => console.error('[Force]', e)); }
  get p() { return this.L.player; }
  get match() { const M = this.L.match; return M?.on ? M : null; }
  get mine() { for (const t of this.takes) if (t.a.me || t.v.me) return t; return null; }
  get busy() { return !!(this.mine || this.asking || this.out); }
  reset() { for (const t of this.takes) this._drop(t); for (const n of [...this.laid.keys()]) this._rise(n, true); this.takes.clear(); this.cut.clear(); this.wary.clear(); this.wrist.classList.remove('on'); this.overside = false; this.kills = Math.floor(Math.random() * 4); for (const n of this.L.npcManager?.npcs || []) n.sunk = false; this.asking = this.out = null; }

  // ---------------------------------------------------------------- the wheel
  slots(n) { if (!this.ready || !n?.bt29 || n.dead || n.down) return []; return [{ id: 'ko', label: 'KNOCK OUT', icon: 5 }, { id: 'slay', label: 'KILL', icon: 6 }]; }
  _behind(n) { const p = this.p.position, d = flat(p, n.pos) || 1; return ((p.x - n.pos.x) * Math.sin(n.facing) + (p.z - n.pos.z) * Math.cos(n.facing)) / d < 0.25; }
  block(kind, n) {
    const p = this.p, td = this.L.takedown;
    if (this.busy || td?.struggle || td?.dead || td?.brig?.inside || p.isSeated || p.isHiding) return 'HANDS FULL';
    if (this.L.heat?.chase && !this.L.heat.chase.searching) return 'THEY ARE ON YOU';
    if (this.L.tools?.powers?.choked) return 'YOU CANNOT SEE';
    if (kind === 'ko' && n.seated) return 'WAIT TILL THEY STAND';
    if (n.flight || p.activeStair || n.onStair || p.inLift !== !!n.inLift && p.inLift) return 'NOT ON THE STAIRS';
    if (p.position.distanceTo(n.pos) > REACH) return 'MOVE CLOSER';
    if (kind === 'ko' && !this._behind(n)) return 'GET BEHIND THEM';
    if (n.squared && !this._behind(n)) return 'THEIR FISTS ARE UP'; if (n.remote != null && !this._behind(n) && this.wary.get(n.remote) > performance.now()) return 'THEY ARE READY FOR YOU';
    const step = this.L.evening?.step; if (step?._protected(n)) return 'YOU STILL NEED THEM'; if (n.remote == null && step?.of(n)?.immune?.(n)) return 'NOT THIS ONE';
    if (!n.seated && this._fence(p.position, n.pos)) return 'SOMETHING IS BETWEEN YOU';
    return this.plan(kind, n) ? '' : 'NO ROOM HERE';
  }

  /** Which movement, and where it stands. The nearest turn that keeps both of them out of the furniture. */
  plan(kind, n) {
    const p = this.p, room = p.currentRoom, id = (room?.id || '') + ' ' + (room?.kind || ''), hull = this.L.shipLoader?.data?.hull, half = hull?.half_beam ?? hull?.beam / 2 ?? 11;
    const rail = room?.kind === 'promenade' && Math.abs(n.pos.x) > half - 2.6, list = [];
    if (kind === 'slay') {
      if (n.seated) list.push('barstool_kill');
      else {   // a different one each time; the others stand by for where that one has no room
        const back = this._behind(n), all = back ? ['rear_stab_blend', 'rail_garrote', 'neck_break', 'chloroform_takedown'] : ['front_hug_stab', 'elevator_ambush_takedown_v1'], k = (this.kills || 0) % all.length;
        if (back && !(n.remote == null && this.L.evening?.step?.of(n))) list.push('rail_push_takedown');   // never somebody a story needs: the sea keeps what they carry
        list.push(...all.slice(k), ...all.slice(0, k));
        const want = this.match?.pvp.deals?.wants?.(n); if (want === 'blade' || want === 'hands') { const cut = (c) => /stab|elevator|chloroform/.test(c) === (want === 'blade') && c !== 'rail_push_takedown' ? 0 : 1; list.sort((a, b) => cut(a) - cut(b)); }   // the way the client asked for, when there is room for it
      }
    } else {
      list.push('rear_chokehold');
    }
    for (const name of this.only ? [this.only] : list) { const c = bank.get(name); if (!c) continue;
      if (name === 'rail_push_takedown') { const o = this._over(c, n); if (o) return o; continue; }
      const a0 = hips(c, 0, 0), v0 = hips(c, 1, 0), line = n.pos.clone().sub(p.position), src = v0.clone().sub(a0);
      const angle = n.seated ? n.facing - heading(c, 1, 0) : Math.atan2(line.x, line.z) - Math.atan2(src.x, src.z);
      // First where they stand, then a short step to one side, away from whatever is in the way.
      for (const step of n.seated ? [0] : [0, 0.35]) for (let q = 0; q < (step ? 8 : 1); q++) for (const k of n.seated ? [0] : step ? [0, 0.5, -0.5] : [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8]) {
        const h = angle + k, at = n.pos.clone().sub(v0.clone().setY(0).applyAxisAngle(UP, h)); at.x += Math.cos(q * Math.PI / 4) * step; at.z += Math.sin(q * Math.PI / 4) * step;
        if (this._room(c, at, h, n)) return { c: name, at, angle: h };
      } }
    return null;
  }
  /** At an open rail with the sea behind it: where it stands, square to the rail. */
  _over(c, n) {
    const room = this.p.currentRoom, N = this.L.npcManager, y = n.pos.y; if (!room?.features?.includes('open_air') || n.seated || Math.abs(this.p.position.x) > Math.abs(n.pos.x) + 0.25 || Math.sin(n.facing) * Math.sign(n.pos.x) < -0.35) return null; const half = (this.L.shipLoader?.data?.hull?.beam || 22) / 2, sd = Math.sign(n.pos.x) || 1;
    let x = Math.abs(n.pos.x); const x0 = x; while (x < half + 0.2 && N._free(x * sd, y, n.pos.z)) x += 0.05; if (x - x0 > 1.5 || x < half - 1.6 || x > half + 0.1) return null;
    const h = -sd * Math.PI / 2, at = new V((x - 0.1) * sd, y, n.pos.z);
    for (let f = 0; f < c.count; f += 10) { hips(c, 0, f, _v).setY(0).applyAxisAngle(UP, h).add(at); if (!N._free(_v.x, y, _v.z)) return null; }
    return { c: c.name, at, angle: h };
  }
  _room(c, at, h, n) {
    const N = this.L.npcManager, ok = (role, f) => { hips(c, role, f, _v).setY(0).applyAxisAngle(UP, h).add(at); return N._free(_v.x, at.y, _v.z); };
    if (n.seated) return ok(0, 18) && ok(0, c.count - 1);          // in between, the chair they are sitting on is meant to be in the way
    for (let f = 0; f < c.count; f += 10) { if (f > 5 && !ok(0, f)) return false; if (!ok(1, f)) return false; }
    if (!ok(0, c.count - 1) || !ok(1, c.count - 1)) return false;
    // Open floor on the far side of a railing is no use: nobody is carried through one.
    const end = (role) => hips(c, role, c.count - 1, new V()).setY(0).applyAxisAngle(UP, h).add(at); return !this._fence(this.p.position, end(0)) && !this._fence(n.pos, end(1));
  }
  /** Something solid on the straight line from one to the other, however low: a railing, a counter, a wall. */
  _fence(a, b) {
    const C = this.p.collisionWorld, lo = a.y + 0.28, hi = a.y + 1.6, dx = b.x - a.x, dz = b.z - a.z;
    for (const c of C._queryGrid(C.blockingGrid, this.p.currentDeck, (a.x + b.x) / 2, (a.z + b.z) / 2, Math.max(Math.abs(dx), Math.abs(dz)) / 2 + 0.01)) {
      if (!c.active || c.maxY <= lo || c.minY >= hi) continue; let near = 0, far = 1;
      for (const [p, v, min, max] of [[a.x, dx, c.minX, c.maxX], [a.z, dz, c.minZ, c.maxZ]]) { if (Math.abs(v) < 1e-7) { if (p < min || p > max) far = -1; } else { const u = (min - p) / v, w = (max - p) / v; near = Math.max(near, Math.min(u, w)); far = Math.min(far, Math.max(u, w)); } }
      if (far >= near) return true;
    }
    return false;
  }

  begin(kind, n) {
    const why = this.block(kind, n); if (why) { this._toast(why); return false; }
    const o = this.plan(kind, n), M = this.match, d = { c: o.c, k: kind, at: [r2(o.at.x), r2(o.at.y), r2(o.at.z)], h: r2(o.angle), d: this.p.currentDeck, n: n.remote == null ? n.id : null, s: n.remote ?? null };
    this.p.velocity?.set(0, 0, 0); this.p.speed = 0;
    if (!M) { this.start({ ...d, by: 0 }); return true; }
    this.asking = { t: 0, n };
    if (n.remote != null) M.net.ev('v.take', d, n.remote); else if (M.isHost) this._judge(M.me, d); else M.net.ev('v.take', d, M.net.host);
    return true;
  }

  // ---------------------------------------------------------------- saying yes or no (the victim, or the host)
  heard(from, k, d) {
    const M = this.match; if (!M) return;
    if (k === 'v.take') return this._judge(from, d);
    if (k === 'v.no') { if (this.asking) { this.asking = null; this._toast('They moved off'); } return; }
    if (k === 'p.pair') { if (d.s === from || d.s == null && from === M.net.host) this.start(d); }
    if (k === 'p.free' && d?.s === from) for (const t of this.takes) if (t.d.s === d.s && t.d.by === d.by && t.d.f && t.broke == null) this._break(t);
  }
  _judge(from, d) {
    const M = this.match, no = (why) => { this.refused++; this.lastNo = why; if (from === M.me) { this.asking = null; this._toast('They moved off'); } else M.net.ev('v.no', {}, from); };
    if (!bank.has(d?.c) || !['ko', 'slay'].includes(d.k) || !Array.isArray(d.at) || d.at.length !== 3 || ![...d.at, d.h].every(Number.isFinite)) return no('shape');
    const by = from === M.me ? { pos: this.p.position, deck: this.p.currentDeck } : M.rivals.get(from)?.n, r = M.rivals.get(from); if (!by || r && (r.dead || r.done || r.left)) return no('gone');
    if ([...this.takes].some((t) => t.d.by === from)) return no('busy');
    if (d.s != null) {
      if (d.s !== M.me || M.pvp.finished || M.pvp.dying || M.pvp.safe || this.busy || this.L.mode !== 'live' && this.L.mode !== 'transition' || this.L.boarding || this.p.isHiding || this.p.activeStair || this.p.inLift || !M.pvp.reachable(from)) return no('cannot');
      if (flat({ x: d.at[0], z: d.at[2] }, this.p.position) > 4) return no('far');
      if (this.L.fists?.stops(by.pos)) return no('guard'); if (this.L.fists?.ring.slip()) return no('stepped');
      const p = this.p, q = flat(by.pos, p.position) || 1, seen = d.k === 'slay' && !p.isSeated && ((by.pos.x - p.position.x) * Math.sin(p.facing) + (by.pos.z - p.position.z) * Math.cos(p.facing)) / q > 0.25; if (seen && this.wary.get(from) > performance.now()) return no('ready');
      M.net.ev('p.pair', { ...d, by: from, f: seen ? 1 : 0 }); return;
    } else {
      const n = M.world.npc(d.n); if (!n || n.dead || n.down || n.stashed || n.taken || n.flight || n.owner != null && n.owner !== from) return no('npc');
      if (from !== M.me && !M.world.near(r, n)) return no('far'); if (this.L.evening?.step.of(n)?.immune?.(n)) return no('immune');
    }
    M.net.ev('p.pair', { ...d, by: from });
  }

  // ---------------------------------------------------------------- it happens, on every page
  start(d) {
    const M = this.match, clip = bank.get(d.c), me = M ? M.me : 0; if (!clip) return;
    const who = (seat) => seat === me ? { me: true, actor: this.p.anim?.bt29 } : { n: M?.rivals.get(seat)?.n }, a = who(d.by), v = d.s != null ? who(d.s) : { n: M ? M.world.npc(d.n) : this.L.npcManager.npcs.find((n) => n.id === d.n) };
    for (const q of [a, v]) if (q.n) q.actor = q.n.bt29; if (!a.actor || !v.actor) return;
    if (d.by === me) this.asking = null;
    const t = { d, clip, a, v, t: 0, at: new V(...d.at), angle: d.h, seen: new Set(), crew: false, owner: d.s != null ? d.s === me : !M ? true : v.n?.owner != null ? v.n.owner === me : M.isHost };
    if (v.n) { this._rise(v.n, true); v.n.taken = t; v.n.paired = true; } if (a.n) a.n.paired = true;
    if (t.owner && v.n) { v.n.saved3 = { isStaticCrowd: v.n.isStaticCrowd }; v.n.isStaticCrowd = true; v.n.huntSpeed = 0; v.n.talking = false; }
    t.fa = new Figure(a.actor, clip, 0, t); t.fv = new Figure(v.actor, clip, 1, t); postPose.add(t.fa); postPose.add(t.fv);
    if (BLADE.has(d.c)) { t.knife = hold(a.actor); t.fa.fist = new Map(t.knife.userData.fist || []); }
    if (v.me) { const L = this.L; L._closeSocial?.(); L._closeSafe?.(); L._closePickpocket?.(); L.lens?.cancel?.(); L.mingle?.leave?.(true); L.clearInputs?.(); L.takedown?._endStruggle?.(); L.audio?.playDiscoverySting?.('high'); }
    if (a.me || v.me) { this.p.velocity?.set(0, 0, 0); this.p.speed = 0; }
    if (d.by === me && d.f) this._toast('They have seen you · From in front they can throw you off');
    if (d.by === me && d.k === 'slay') this.kills = (this.kills || 0) + 1;
    this.takes.add(t); this.count++; this.log.push([d.c, d.by, d.s ?? 'n' + d.n]);
  }
  _place(q, clip, role, t) { const f = t.t * 30; hips(clip, role, Math.round(f), _v).setY(0).applyAxisAngle(UP, t.angle).add(t.at); const k = ease(t.t / IN); return [k, _v.x, _v.z]; }

  /** True: your own legs are not yours this frame. */
  pre(dt) { if (!this.busy) return false; const p = this.p; p.velocity?.set(0, 0, 0); p.speed = 0; if (this.out) p.anim?.actBT29?.(dt, 'Down'); else p.anim?.update?.(dt, 0, false, false, 0); return true; }

  update(dt) {
    const L = this.L, p = this.p, M = this.match;
    if (this.asking && (this.asking.t += dt) > ASK) { this.asking = null; this._toast('They moved off'); }
    this._wrist();
    for (const t of [...this.takes]) {
      if (t.broke != null) { this._loose(t, dt); continue; }
      const { clip, a, v, d } = t, m = beat(clip); t.t += dt * pace(clip, t.t, d.f); if (!t.struck && t.t >= m.hit) { t.struck = true; const at = v.n ? v.n.pos : p.position; if (d.d === p.currentDeck && flat(at, p.position) < 7) L.audio?.playKnockout?.(); } const left = clip.secs - t.t;
      if (a.n && (a.n.bt29 !== a.actor) || v.n && v.n.bt29 !== v.actor || a.me && p.anim.bt29 !== a.actor) { this._drop(t); continue; }
      t.fa.w = ease(t.t / IN) * ease(left / OUT); t.fv.w = ease((t.t - m.wake + 0.3) / 0.4); if (t.knife) t.knife.visible = t.t > 0.25 && left > 0.5;
      // The page that moves somebody walks their place along under them, so the camera, the shadow and the others follow.
      const go = (role, pos, k0) => { const [k, x, z] = this._place(null, clip, role, t); pos.x += (x - pos.x) * k; pos.z += (z - pos.z) * k; };
      if (a.me) go(0, p.position); if (v.me) go(1, p.position);
      if (t.owner && v.n) { go(1, v.n.pos); v.n.root.position.copy(v.n.pos); v.n.huntSpeed = 0; v.n.waitTimer = 2; }
      if (a.me) { p.facing = p.modelSlot.rotation.y = t.angle + heading(clip, 0, Math.min(clip.count - 1, Math.round(t.t * 30))); if ((t.look = (t.look || 0) - dt) <= 0) { t.look = 0.2; if (v.n) for (const w of L.takedown._witnesses(v.n)) t.seen.add(w); } }
      if (v.me) p.facing = p.modelSlot.rotation.y = t.angle + heading(clip, 1, Math.min(8, clip.count - 1));
      if (!t.thud && t.t > clip.secs * 0.55 && (a.me || v.me)) { t.thud = true; L.audio?.playKnockout?.(); }
      if (left <= 0) this._end(t);
    }
    for (const [n, s] of this.laid) {
      const up = s.me ? !this.out && !M?.pvp.dying && !M?.pvp.finished : !(n.down > 0 || n.act === 'Down') && performance.now() - s.since > 1500, moved = !s.me && flat(n.pos, s.lie) > 0.6;
      s.f.w = up || moved ? Math.max(0, s.f.w - dt / (up ? 0.8 : 0.2)) : 1; if (!s.f.w) this._rise(n, true);
    }
    if (this.out && (this.out.t -= dt) <= 0) { this.out = null; this._toast('You come round · Your head is splitting'); }
  }
  /** Your own takedown, or the one done to you, seen from close beside. Called after the shoulder camera has had its say. */
  camera(cam) {
    if (this.overside) this.p.modelSlot.visible = false;
    const t = this.mine; document.body.classList.toggle('bt-take', !!t && t.t < t.clip.secs - 0.5); if (!t || !t.a.actor.model.parent) return; const c = t.clip, left = c.secs - t.t, k = ease(t.t / 0.55) * ease(left / 0.6) * (t.broke == null ? 1 : 1 - ease(t.broke / LOOSE)); if (k <= 0) return;
    const N = this.L.npcManager, spot = (r, o) => { _w.setFromMatrixPosition(o.bones.Hips.matrixWorld); return _w.clone(); }, h0 = spot(0, t.a.actor), h1 = spot(1, t.v.actor), mid = h0.clone().lerp(h1, 0.55), floor = t.at.y;
    if (t.side == null) { t.side = 1.35; t.far = 1.15; let best = -1; const m = c.name === 'front_hug_stab' || c.name === 'elevator_ambush_takedown_v1' ? 1.35 : 1.95; const h = FACE[c.name] && heading(c, 1, Math.round(beat(c).hit * 30)), f = FACE[c.name]; for (const s of f ? [h + f, h - f, h + f + 0.35, h - f - 0.35, h + f - 0.35, h - f + 0.35] : [m, -m, m + 0.3, -m - 0.3, m - 0.4, 0.4 - m, m - 0.8, 0.8 - m]) { let d = 0.45; while (d < 2.2 && N._free(mid.x + Math.sin(t.angle + s) * d, floor, mid.z + Math.cos(t.angle + s) * d)) d += 0.15; if (d > best + 0.25) { best = d; t.side = s; } } t.seat = c.name === 'barstool_kill'; t.far = Math.max(t.seat ? 1.95 : 1.1, Math.min(2.5, best - 0.1)); t.mid = mid.clone(); }
    t.mid.lerp(mid, 0.12); const low = ease((t.t - beat(c).hit - 0.2) / 1.1), x = t.t - beat(c).hit, jolt = x > 0 && x < 0.5 ? Math.exp(-x * 9) * 0.035 : 0, a = t.angle + t.side * (1 - 0.05 * t.t);
    const near = t.far * (1 - 0.2 * ease((t.t - 0.3) / 0.9) * (1 - low)), eye = new V(t.mid.x + Math.sin(a) * near, floor + (t.seat ? 1.78 : 1.5) - 0.1 * low + Math.sin(x * 70) * jolt, t.mid.z + Math.cos(a) * near), see = new V(t.mid.x, floor + 1.2 - (t.seat ? 0.12 : 0.38) * low + jolt, t.mid.z);
    // Nobody walks between you and it: whoever would stand in the picture is left out of it for the moment.
    t.unseen ||= new Set(); for (const o of N.npcs) { if (o === t.a.n || o === t.v.n || !o.root) continue; const ax = o.pos.x - eye.x, az = o.pos.z - eye.z, bx = t.mid.x - eye.x, bz = t.mid.z - eye.z, u = (ax * bx + az * bz) / (bx * bx + bz * bz || 1), near2 = u > -0.5 && u < 0.95 && Math.hypot(ax - bx * Math.max(0, u), az - bz * Math.max(0, u)) < 1.05 && Math.abs(o.pos.y - floor) < 1.5;
      if (near2 && o.root.visible) { o.root.visible = false; t.unseen.add(o); } else if (!near2 && t.unseen.delete(o)) o.root.visible = true; }
    const was = cam.quaternion.clone(); cam.position.lerp(eye, k); cam.up.set(0, 1, 0); const m = new T.Matrix4().lookAt(eye, see, UP); cam.quaternion.copy(was.slerp(new Q().setFromRotationMatrix(m), k)); cam.updateMatrixWorld();
  }
  // ---------------------------------------------------------------- somebody comes at you with a knife, and you see it
  _ring() {
    const css = document.createElement('style'); css.textContent = '#wrist{position:fixed;left:50%;bottom:17%;transform:translateX(-50%);z-index:40;width:340px;text-align:center;pointer-events:none;opacity:0;transition:opacity .12s;font:600 15px/1.3 "Segoe UI",system-ui,sans-serif;color:#f3ead6;text-shadow:0 1px 4px #000}#wrist.on{opacity:1}#wrist .o{position:relative;width:64px;height:64px;margin:34px auto 38px}#wrist .o i{position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 1.5px #e8c66a}#wrist .o b{position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 2px #f3ead6}#wrist.now .o i{background:#e8c66a55;box-shadow:0 0 0 3px #ffd890}#wrist.no .o{opacity:.35}#wrist kbd{font:700 13px "Segoe UI",system-ui,sans-serif;color:#1a1408;background:#e8c66a;border-radius:3px;padding:2px 7px;margin-right:7px;text-shadow:none}';
    const u = this.wrist = document.createElement('div'); u.id = 'wrist'; u.innerHTML = '<div class="o"><i></i><b></b></div><div class="w"></div>'; document.head.append(css); document.body.append(u);
  }
  _due(t) { const h = beat(t.clip).hit; return t.t < h - OPENS ? -1 : t.t > h - SHUTS ? 1 : 0; }
  _wrist() {
    const t = this.mine, u = this.wrist, on = !!t && !!t.v.me && !!t.d.f && t.broke == null && this._due(t) < 1; u.classList.toggle('on', on); if (!on) return; const mid = beat(t.clip).hit - (OPENS + SHUTS) / 2;
    u.classList.toggle('now', !t.tried && !this._due(t)); u.classList.toggle('no', !!t.tried); u.querySelector('b').style.transform = 'scale(' + Math.max(0.55, 1 + 1.7 * (mid - t.t) / mid).toFixed(3) + ')';
    const s = t.tried ? 'Too soon' : keyFor('GunFire'); if (u.dataset.s !== s) { u.dataset.s = s; u.lastChild.innerHTML = t.tried ? 'Too soon' : '<kbd>' + s + '</kbd>Grab their arm as the rings meet'; }
  }
  /** Your one try. True when the key was meant for this. */
  wrench(code) {
    const t = this.mine; if (code !== 'GunFire' || !t?.v.me || !t.d.f || t.broke != null) return false; const w = this._due(t); if (t.tried || t.sent || w > 0) return true;
    if (w) t.tried = true; else { t.sent = true; this.match?.net.ev('p.free', { s: t.d.s, by: t.d.by }); } return true;
  }
  _break(t) {
    const L = this.L, W = L.blows, w = performance.now() + WARY; t.broke = 0; t.w0 = [t.fa.w, t.fv.w]; if (t.knife) t.knife.visible = false; if (t.a.me || t.v.me) { L.audio?.playKnockout?.(); W?.jolt(1.4, t.a.me ? -1 : 1); }
    if (t.v.me) { this.wary.set(t.d.by, w); L.goals.tally.threwOff = (L.goals.tally.threwOff || 0) + 1; this._toast('You threw them off · Hit back, or run'); }
    if (t.a.me) { this.wary.set(t.d.s, w); this._toast('They threw you off'); if (t.seen.size) L.heat?.add?.(45); }
  }
  /** Both of them come out of it over a third of a second, one reeling. */
  _loose(t, dt) {
    t.broke += dt; const k = 1 - ease(t.broke / LOOSE), L = this.L, F = L.fists; t.fa.w = t.w0[0] * k; t.fv.w = t.w0[1] * k; const a = t.a.n?.pos || this.p.position, v = t.v.n?.pos || this.p.position;
    if (t.broke < LOOSE) return; this._drop(t); const away = new V(a.x - v.x, 0, a.z - v.z); if (away.lengthSq() < 1e-4) away.set(0, 0, 1); L.blows?.flinch(t.a.actor, away, 1, 0.6);
    if (t.a.me) { L.blows?.slide('me', this.p.position, away, 0.8); F.foe = t.v.n; F.foeAt = performance.now(); F.ring.touch(t.v.n); F.daze = 1.25; F.swing = null; t.a.actor.setAct('Stagger', true); }
    if (t.v.me) { F.foe = t.a.n; F.foeAt = performance.now(); F.ring.touch(t.a.n); F.cool = 0; F.next = 'Punch'; F.nextAt = performance.now() + 900; this.p.facing = this.p.modelSlot.rotation.y = Math.atan2(a.x - v.x, a.z - v.z); }
  }
  _drop(t) { for (const f of [t.fa, t.fv]) { postPose.delete(f); f.done(); } t.knife?.removeFromParent(); for (const o of t.unseen || []) o.root.visible = true; t.cord?.removeFromParent(); t.cord?.geometry.dispose(); if (t.a.n) t.a.n.paired = false; if (t.v.n) { t.v.n.taken = null; t.v.n.paired = false; if (t.owner) t.v.n.isStaticCrowd = t.v.n.saved3?.isStaticCrowd; } this.takes.delete(t); }
  _rise(n, now) { const s = this.laid.get(n); if (!s) return; if (now) { postPose.delete(s.f); s.f.done(); this.laid.delete(n); } }

  _end(t) {
    const { d, clip, a, v } = t, L = this.L, M = this.match, kill = d.k === 'slay';
    this.takes.delete(t); postPose.delete(t.fa); t.fa.done(); t.knife?.removeFromParent(); for (const o of t.unseen || []) o.root.visible = true; t.cord?.removeFromParent(); t.cord?.geometry.dispose();
    t.t = clip.secs; t.fv.w = 1; const lie = hips(clip, 1, clip.count - 1).setY(0).applyAxisAngle(UP, t.angle).add(t.at), n = v.n;
    if (d.c === 'rail_push_takedown') { postPose.delete(t.fv); t.fv.done(); if (n) { n.sunk = true; n.root.visible = false; } else { this.overside = true; this.p.modelSlot.visible = false; const q = hips(clip, 0, clip.count - 1).setY(0).applyAxisAngle(UP, t.angle).add(t.at); this.p.position.x = q.x; this.p.position.z = q.z; } } else this.laid.set(n || 'me', { f: t.fv, lie, me: v.me, since: performance.now() });
    if (a.n) a.n.paired = false; if (n) { n.taken = null; n.paired = false;
      if (t.owner) { n.isStaticCrowd = n.saved3.isStaticCrowd; if (kill) { if (M) L.evening.step._fall(n, d.by); else L.evening.step._fall(n); if (n.sunk) { n.stashed = { kind: 'sea' }; const b = L.evening.step.bodies.at(-1); if (b?.n === n) b.gone = true; } } else { n.ko = true; n.down = KO_SECS; n.waitTimer = KO_SECS; n._leg = null; } }
      else n.down = Math.max(n.down || 0, 0.6); }
    if (v.me) { if (kill) M?.pvp.die(d.by, d.c); else { this.out = { t: OUT_SECS }; this._toast('You have been knocked out'); } }
    if (a.me && kill) { this.cut.add(n.id); if (d.c === 'rail_push_takedown') L.goals.tally.over++; }
    if (a.me) this._reckon(d, n, [...t.seen].filter((w) => !w.down));
  }
  /** Who saw you do it. */
  _reckon(d, n, seen) {
    const L = this.L, what = d.c === 'rail_push_takedown' ? 'Over the side' : d.k === 'slay' ? 'It is done' : 'Out cold', crew = seen.filter((w) => CREW.includes(w.role) && w.remote == null);
    if (!seen.length) { this._toast(what + ' · Nobody saw'); return; }
    for (const w of seen) if (w.remote == null && !w.puppet) { w.waitTimer = Math.max(w.waitTimer || 0, 1.4); w.facing = w.model.rotation.y = Math.atan2(n.pos.x - w.pos.x, n.pos.z - w.pos.z); }
    crew.slice(0, 3).forEach((w) => L.heat?.remember?.(w)); L.heat?.add?.(crew.length ? 100 : d.k === 'slay' ? 70 : 45);
    this._toast(what + ' · ' + (seen[0].name || 'Somebody') + ' saw you' + (crew.length ? ' · Run' : ''));
  }
  _toast(s) { this.L.hud?.showToast?.(s); }
  state() { return { ready: !!this.ready, busy: this.busy, takes: [...this.takes].map((t) => [t.d.c, +t.t.toFixed(2), t.d.by, t.d.s ?? 'n' + t.d.n]), laid: [...this.laid.keys()].map((n) => n.id ?? n), out: this.out && +this.out.t.toFixed(1), refused: this.refused, why: this.lastNo, log: this.log }; }
}
