// Borrowed Time · FOUR MORE THINGS TO DO TO SOMEBODY: a heavy punch, a shove, a bottle, a silver tray.
//
//   HEAVY     Keep the punch button down. Slow, and it costs a lot of breath, but fists held up do not stop it. It counts for two.
//   SHOVE     Its own key. It does not hurt anybody: it puts them two steps further off, with time to run.
//   BOTTLE    Taken off a table. Whoever gets it over the head goes down, the crew as well. It only breaks once.
//   TRAY      Taken off a table. Flat in the face, through any guard. It counts for two, and then you drop it.
//   The people in the clips walk while they hit and are hit; here that walk is taken off the clip and given to the person, so nobody goes through a wall.
//   In a match the page that runs the ship says who has picked up what, and everybody checks a bottle is in your hand before it breaks on anyone.
import { THREE as T, loadGLB } from './three.js?v=20261223-wheel1';
import { postPose } from './BT29.js?v=20261223-wheel1';
import { fingers } from './Blade.js?v=20261223-wheel1';
import { reach, turnWorld } from './Grip.js?v=20261223-wheel1';

const V = T.Vector3, Q = T.Quaternion, UP = new V(0, 1, 0), X = new V(1, 0, 0), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, bump = (a, b, c, t) => (t < a ? 0 : t < b ? ss(a, b, t) : 1 - ss(b, c, t));
const path = (pts, t) => { let i = 0; while (i + 2 < pts.length && t >= pts[i + 1][0]) i++; const a = pts[i], b = pts[i + 1]; return a[1].clone().lerp(b[1], ss(a[0], b[0], t)); };
const boneAt = (b) => { b.updateWorldMatrix(true, false); return new V().setFromMatrixPosition(b.matrixWorld); };
const REACT = { HitHead: 1.45, Reel: 1.33 }, AGAIN = 150, NEAR = 1.6;

/** How each is thrown: when it lands, how close it has to be, what it costs, and how much it counts for. */
export const MOVE = {
  heavy: { act: 'Heavy', lands: 0.6, secs: 1.15, rest: 0.2, close: 0.72, cost: 0.42, w: 2, react: 'HitHead', reel: 2.4, daze: 1.1 },
  shove: { act: 'Shove', lands: 0.42, secs: 0.82, rest: 0.1, close: 0.72, cost: 0.3, w: 0, react: 'Reel', reel: 2.8, daze: 1.2, far: 1.55 },
  bottle: { act: 'Heavy', lands: 0.6, secs: 1.15, rest: 0.2, close: 0.72, cost: 0.3, w: 2, react: 'HitHead', reel: 2.4, daze: 1.3, floors: true },
  tray: { act: 'Heavy', lands: 0.6, secs: 1.15, rest: 0.2, close: 0.78, cost: 0.3, w: 2, react: 'HitHead', reel: 3.2, daze: 1.3 },
};
export const WORD = { bottle: 'the bottle', tray: 'the tray' };
/** Where they stand: deck, x, height, z, which way round. The same on every page. */
const TABLES = [
  ['bottle', 'D', -4.05, 0.72, 8.15], ['bottle', 'D', -4.2, 0.72, -8.35], ['bottle', 'D', 5.95, 0.85, 4.0], ['bottle', 'D', 4.0, 0.85, -1.2], ['bottle', 'D', 8.8, 0.85, -4.25],
  ['bottle', 'A', 6.35, 11.9, -9.2], ['bottle', 'A', 5.5, 11.9, -9.12], ['bottle', 'A', 4.72, 11.54, -4.4], ['bottle', 'A', 5.65, 11.54, 5.65], ['bottle', 'B', -7.4, 7.95, 13.5], ['bottle', 'B', 4.65, 7.95, 13.5],
  ['tray', 'B', -4.9, 7.95, 13.4], ['tray', 'B', -9.7, 7.95, 14.2], ['tray', 'D', -9.7, 0.75, 13.4], ['tray', 'A', 4.85, 11.915, -9.2],
];

export class Moves {
  constructor(F) { Object.assign(this, { F, L: F.L, holds: new Map(), hands: new Map(), poses: new Map(), things: [], loose: [], shards: [], ready: false }); if (!/place=fair/.test(location.search)) this._load(); }
  get me() { return this.F.match ? this.F.match.me : 0; }
  get held() { return this.holds.get(this.me) || null; }
  reset() { this.let(this.me, true); for (const n of this.L.npcManager?.npcs || []) n.react = null; }

  // ---------------------------------------------------------------- the things themselves
  async _load() {
    try {
      const [b, t] = await Promise.all([loadGLB('./assets/props/v1.0.0/classic-ship/champagne.glb'), loadGLB('./assets/props/_embedded/v2/pack-d/aaa_crystal_decanter_tray.glb')]);
      const glass = this.glass = new T.MeshPhysicalMaterial({ color: 0x16301c, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.9, clearcoat: 1, envMapIntensity: 1.4 });
      const bottle = this.bottle = new T.Group(), neck = this.neck = new T.Group(), tray = this.tray = new T.Group(); b.scene.updateMatrixWorld(true); t.scene.updateMatrixWorld(true);
      b.scene.traverse((o) => {
        if (!o.isMesh || /ivory/.test(o.material.name)) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld); g.translate(0.089, 0, 0); const m = new T.Mesh(g, /crimson/.test(o.material.name) ? glass : o.material); m.castShadow = true; bottle.add(m);
        // what is left in your hand: everything above a jagged line round the shoulder
        const s = g.index ? g.toNonIndexed() : g.clone(), p = s.attributes.position, keep = []; for (let i = 0; i < p.count; i += 3) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3; if (y > 0.2 + 0.022 * Math.sin(a * 3) + 0.012 * Math.sin(a * 7)) keep.push(i, i + 1, i + 2); }
        const k = new T.BufferGeometry(); for (const [n, at] of Object.entries(s.attributes)) { const arr = new at.array.constructor(keep.length * at.itemSize); keep.forEach((v, i) => { for (let c = 0; c < at.itemSize; c++) arr[i * at.itemSize + c] = at.array[v * at.itemSize + c]; }); k.setAttribute(n, new T.BufferAttribute(arr, at.itemSize, at.normalized)); }
        const mm = m.material.clone(); mm.side = T.DoubleSide; neck.add(new T.Mesh(k, mm));
      });
      let silver = null; t.scene.traverse((o) => { if (o.isMesh && /silver/.test(o.material.name)) silver ||= o.material; }); silver = silver.clone(); silver.roughness = 0.4; silver.metalness = 0.7; silver.color.set(0xd4d1c8);
      t.scene.traverse((o) => { if (!o.isMesh || !/mahogany|silver/.test(o.material.name)) return; const m = new T.Mesh(o.geometry.clone().applyMatrix4(o.matrixWorld), silver); m.castShadow = true; tray.add(m); });
      const sg = this.sliver = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0.034, 0.008, 0.004, 0.012, 0.03, 0, 0, 0, 0, 0.012, 0.03, 0, -0.016, 0.017, 0.006], 3)); sg.computeVertexNormals(); this.bits = glass.clone(); this.bits.side = T.DoubleSide; this.bits.color.set(0x2c5a36); this.bits.opacity = 0.8;
      this.things = TABLES.map(([kind, deck, x, y, z, a = 0], i) => { const g = this[kind].clone(); g.position.set(x, y, z); g.rotation.y = a; g.name = 'Pickup ' + kind; g.visible = false; this.scene.add(g); return { i, kind, deck, pos: g.position, g, gone: 0 }; });
      this.ready = true;
    } catch (e) { console.warn('[Moves] no bottles tonight', e); }
  }
  get scene() { return this.L.scene || this.L.npcManager.parentGroup; }

  // ---------------------------------------------------------------- picking one up, putting it down
  /** F, beside a table with something on it. */
  reach(p) {
    if (!this.ready || this.held || this.F.swing || this.L.gun?.on) return null; let best = null, least = NEAR;
    for (const t of this.things) { if (t.gone || t.deck !== p.currentDeck || Math.abs(t.pos.y - p.position.y) > 1.6) continue; const d = flat(t.pos, p.position); if (d < least) { least = d; best = t; } }
    return best && { say: 'Take ' + WORD[best.kind], go: () => { const M = this.F.match; if (!M) return this.take(0, best.i); if (M.isHost) this._judge(M.me, best.i); else M.net.ev('v.pick', { i: best.i }, M.net.host); } };
  }
  _judge(from, i) {
    const M = this.F.match, t = this.things[i], r = M.rivals.get(from), at = from === M.me ? this.L.player.position : r?.n.pos; if (!t || t.gone || this.holds.has(from) || !at || from !== M.me && (r.dead || r.left || r.done) || flat(t.pos, at) > NEAR + 1.4) return;
    t.gone = performance.now(); this.holds.set(from, t.kind); M.net.ev('p.pick', { i, by: from });   // his from this moment: nobody else gets it while the word goes round
  }
  heard(from, k, d) {
    const M = this.F.match; if (!M || !d) return; if (k === 'v.pick') { if (M.isHost) this._judge(from, d.i); }
    else if (k === 'p.pick') { if (from === M.net.host) this.take(d.by, d.i); } else if (k === 'p.drop' && from !== M.me) this._gone(from);
  }
  take(by, i) {
    const t = this.things[i]; if (!t) return; t.gone = performance.now(); t.g.visible = false; this._gone(by); this.holds.set(by, t.kind);
    if (by === this.me) { this.L.audio?.playChipClink?.(); this.L.hud?.showToast?.('You have ' + WORD[t.kind]); }
  }
  /** Nobody saw where it went: put away, not dropped on the floor. */
  let(who, quiet) { if (!this.holds.has(who)) return; this._gone(who); if (who === this.me) this.F.match?.net.ev('p.drop', {}); if (!quiet) this.L.hud?.showToast?.('You put it down'); }
  _gone(who) { this.holds.delete(who); const h = this.hands.get(who); if (h) { h.g.removeFromParent(); this.hands.delete(who); } }

  /** It has been used on somebody: it breaks, or it is dropped. */
  used(by, kind, head, dir) {
    if (this.holds.get(by) !== kind) return; const h = this.hands.get(by); this.holds.delete(by); this.hands.delete(by); const seen = head && this._here(head);
    if (h && seen) { h.g.updateWorldMatrix(true, true); const from = kind === 'bottle' ? this.neck : this.tray, src = kind === 'bottle' ? h.g.children[0] : h.g, g = from.clone(); src.matrixWorld.decompose(g.position, g.quaternion, g.scale); g.scale.setScalar(1); this.scene.add(g); this.loose.push({ g, t: 0, v: dir.clone().multiplyScalar(0.5).add(new V(0, 0.6, 0)), w: new V(2 + Math.random() * 3, 1, Math.random() * 4 - 2), floor: this._floor(by), flat: kind === 'bottle' ? 0.03 : 0.012 }); }
    h?.g.removeFromParent(); if (seen && kind === 'bottle') this._smash(head.clone().add(new V(0, 0.12, 0)), dir, this._floor(by));
  }
  _here(at) { const p = this.L.player.position; return flat(at, p) < 25 && Math.abs(at.y - p.y) < 3.2; }
  _floor(by) { return by === this.me ? this.L.player.position.y : this.F.match?.rivals.get(by)?.n.pos.y ?? this.L.player.position.y; }
  _smash(at, dir, floor) {
    const N = 34, m = new T.InstancedMesh(this.sliver, this.bits, N); m.frustumCulled = false; m.name = 'Glass'; this.scene.add(m);
    this.shards.push({ m, t: 0, floor, all: Array.from({ length: N }, () => ({ p: at.clone(), r: new T.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6), s: new V(0.4 + Math.random() * 1.1, 0.4 + Math.random(), 1), v: new V(Math.random() - 0.5, Math.random() * 0.7, Math.random() - 0.5).multiplyScalar(2.6).addScaledVector(dir, 1 + Math.random() * 1.6), w: [Math.random() * 14 - 7, Math.random() * 14 - 7] })) });
  }

  // ---------------------------------------------------------------- what it does to them
  /** On every page: the body goes with the blow. True when a clip has it. */
  struck(n, m, from, down) {
    const M = MOVE[m], A = n?.bt29; if (!A?.a[M.react] || n.seated) return false; const a = Math.atan2(from.x - n.pos.x, from.z - n.pos.z), off = Math.atan2(Math.sin(a - n.facing), Math.cos(a - n.facing)); if (Math.abs(off) > 1.25) return false;   // from behind they fall another way
    n.react = { key: M.react, t: 0, dur: down ? 0.2 : REACT[M.react], face: a, far: M.far || 1, fresh: true }; return true;
  }
  /** For the crowd's animation: undefined when none of this is going on. */
  static act(n) { const r = n.react; if (!r) return undefined; if (r.t < r.dur) { const f = r.fresh; r.fresh = false; return [r.key, f]; } return n.stagger > 0 && !(n.down > 0) ? [null, false] : undefined; }
  /** How far somebody has walked by now in this clip, forwards. */
  static went(actor, key, t0, t1) { const w = actor?.tpl?.clips[key]?.travel; if (!w) return 0; const at = (t) => { const f = Math.max(0, Math.min(w.length - 1.001, t * 30)), i = Math.floor(f); return w[i] + (w[i + 1] - w[i]) * (f - i); }; return at(t1) - at(t0); }
  walk(pos, facing, far) { const x = pos.x + Math.sin(facing) * far, z = pos.z + Math.cos(facing) * far; if (!far || !this.L.npcManager._free(x, pos.y, z)) return; pos.x = x; pos.z = z; }

  update(dt) {
    const L = this.L, M = this.F.match, p = L.player, now = performance.now();
    for (const n of L.npcManager?.npcs || []) {
      const r = n.react; if (!r) continue; const was = r.t; r.t += dt; if (r.t >= r.dur) { if (!(n.stagger > 0) || n.down > 0) n.react = null; continue; }
      if (M && (n.owner != null ? n.owner !== M.me : !M.isHost)) continue; const off = Math.atan2(Math.sin(r.face - n.facing), Math.cos(r.face - n.facing)); n.facing = n.model.rotation.y = n.facing + off * Math.min(1, dt * 12);
      this.walk(n.pos, n.facing, Moves.went(n.bt29, r.key, was, r.t) * r.far); n.root.position.copy(n.pos);
    }
    for (const t of this.things) { if (t.gone && now - t.gone > AGAIN * 1000 && (p.currentDeck !== t.deck || flat(t.pos, p.position) > 14)) t.gone = 0; const on = !t.gone && t.deck === p.currentDeck && flat(t.pos, p.position) < 30; if (t.g.visible !== on) t.g.visible = on; }
    if (this.held && (L.mode !== 'live' || L.gun?.on || p.isHiding || p.isSeated || p.inLift || L.takedown?.brig?.inside || M?.pvp.dying || M?.pvp.finished || L.force?.busy)) this.let(this.me, true);
    for (const who of [...this.holds.keys()]) if (who !== this.me && (!M || !M.rivals.get(who) || M.rivals.get(who).left || M.rivals.get(who).dead)) this._gone(who);
    this._posers(dt); this._fall(dt);
  }
  _fall(dt) {
    for (const o of [...this.loose]) { o.t += dt; if (o.t > 25) { o.g.removeFromParent(); this.loose.splice(this.loose.indexOf(o), 1); continue; } if (o.rest) continue; o.v.y -= 9.8 * dt; o.g.position.addScaledVector(o.v, dt); o.g.rotation.x += o.w.x * dt; o.g.rotation.z += o.w.z * dt; if (o.g.position.y < o.floor + o.flat) { o.g.position.y = o.floor + o.flat; o.rest = true; o.g.rotation.set(o.flat > 0.02 ? Math.PI / 2 : 0, o.g.rotation.y, 0); } }
    const M4 = this.m4 ||= new T.Matrix4(), q = new Q();
    for (const c of [...this.shards]) { c.t += dt; if (c.t > 12) { c.m.removeFromParent(); c.m.dispose(); this.shards.splice(this.shards.indexOf(c), 1); continue; } if (c.t > 2.5) continue; c.all.forEach((h, i) => { if (h.p.y > c.floor + 0.012) { h.v.y -= 9.8 * dt; h.p.addScaledVector(h.v, dt); h.r.x += h.w[0] * dt; h.r.y += h.w[1] * dt; if (h.p.y <= c.floor + 0.012) { h.p.y = c.floor + 0.012; h.r.x = Math.PI / 2; } } c.m.setMatrixAt(i, M4.compose(h.p, q.setFromEuler(h.r), h.s)); }); c.m.instanceMatrix.needsUpdate = true; }
  }

  // ---------------------------------------------------------------- hands
  /** Everybody who is throwing one of these, or has something in their hands, on this page. */
  _posers(dt) {
    const F = this.F, L = this.L, p = L.player, A = p.anim?.bt29, seen = new Set(), s = F.swing, mine = s && MOVE[s.move];
    if (A && (mine || this.held)) { seen.add(this.me); this._pose(this.me, A, mine ? s.move : null, mine ? s.t : 0, s?.n?.bt29, p.facing, true, dt); }
    for (const r of F.match?.rivals.values() || []) {
      const n = r.n, B = n?.bt29, on = B && (n.act === 'Heavy' || n.act === 'Shove'), kind = this.holds.get(n?.remote); if (!B || !on && !kind) continue; seen.add(n.remote); let him = null, least = 1.7;
      if (on) for (const o of [...L.npcManager.npcs, { bt29: A, pos: p.position, deck: p.currentDeck, me: true }]) { if (o === n || !o.bt29 || o.stashed || o.deck !== n.deck) continue; const d = flat(o.pos, n.pos), ahead = ((o.pos.x - n.pos.x) * Math.sin(n.facing) + (o.pos.z - n.pos.z) * Math.cos(n.facing)) / (d || 1); if (d < least && ahead > 0.6) { least = d; him = o.bt29; } }
      this._pose(n.remote, B, on ? n.act === 'Shove' ? 'shove' : kind || 'heavy' : null, on ? B.a[n.act]?.time || 0 : 0, him, n.facing, n.visible && !n.stashed && !n.down, dt);
    }
    for (const [who, o] of this.poses) if (!seen.has(who)) { postPose.delete(o); o.open(); this.poses.delete(who); }
  }
  _pose(who, actor, move, t, him, facing, shown, dt) {
    let o = this.poses.get(who); if (o && o.actor !== actor) { postPose.delete(o); o.open(); o = null; const h = this.hands.get(who); if (h) { h.g.removeFromParent(); this.hands.delete(who); } } if (!o) { this.poses.set(who, o = new Pose(actor)); postPose.add(o); }
    const kind = this.holds.get(who) || null; let h = this.hands.get(who); if (kind && !h) { h = { kind, g: kind === 'bottle' ? this._mount(actor) : this.tray.clone() }; if (kind === 'tray') this.scene.add(h.g); this.hands.set(who, h); }
    if (h) h.g.visible = shown; o.carry = Math.min(1, (o.carry || 0) + dt / 0.25); Object.assign(o, { move, t, him, facing, thing: h || null });
  }
  /** The bottle by its neck, in the right hand. */
  _mount(A) {
    const B = A.bones, h = B.RightHand; h.updateWorldMatrix(true, true); const at = (n) => h.worldToLocal(B[n].getWorldPosition(new V())), F = at('RightHandMiddle1').normalize(), U = at('RightHandIndex1').sub(at('RightHandPinky1')); U.addScaledVector(F, -U.dot(F)).normalize();
    const N = new V().crossVectors(U, F), s = 1 / h.getWorldScale(new V()).x, g = new T.Group(); g.scale.setScalar(s); g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(N.clone().negate(), F, U)); g.position.addScaledVector(F, 0.085 * s).addScaledVector(N, 0.03 * s);
    const r = new T.Group(); r.rotation.x = -Math.PI / 2; r.position.z = 0.27; r.add(this.bottle.clone()); g.add(r); h.add(g); return g;
  }
}

/** The arms, on top of the clip: the fist finds the face, both hands find the chest, the tray stays between two hands. */
class Pose {
  constructor(actor) { Object.assign(this, { actor, move: null, t: 0, was: new Map(), carry: 0 }); }
  shut(side, k) { for (const [b, q] of fingers(this.actor, side)) { let g = this.was.get(b); if (!g) this.was.set(b, g = { base: b.quaternion.clone(), wrote: new Q(0, 0, 0, 0) }); if (!b.quaternion.equals(g.wrote)) g.base.copy(b.quaternion); b.quaternion.copy(g.base).slerp(q, k); g.wrote.copy(b.quaternion); } }
  open() { for (const [b, g] of this.was) if (b.quaternion.equals(g.wrote)) b.quaternion.copy(g.base); this.was.clear(); }
  apply() {
    const A = this.actor, B = A.bones, t = this.t; if (!B?.Head || !A.model.parent) return; const D = new V(Math.sin(this.facing), 0, Math.cos(this.facing)), R = new V().crossVectors(D, UP), turn = new Q().setFromAxisAngle(UP, this.facing + Math.PI), him = this.him?.bones?.Head && this.him.model.parent ? this.him : null;
    const shoulder = (s) => boneAt(B[s + 'Arm']), chest = boneAt(B.Spine2 || B.Spine1), face = him ? boneAt(him.bones.Head).addScaledVector(D, -0.12).add(new V(0, 0.02, 0)) : shoulder('Right').addScaledVector(D, 0.6).add(new V(0, 0.16, 0));
    if (this.move === 'heavy') { const k = ss(0, 0.2, t) * (1 - ss(0.95, 1.15, t)); this.shut('Right', k); this.shut('Left', k); const r = bump(0.42, 0.6, 0.78, t); if (him && r > 0.01) reach(A, 'Right', face, r); return; }
    if (this.move === 'shove') {
      const k = bump(0.1, 0.3, 0.8, t); if (k < 0.01) return; const to = him ? boneAt(him.bones.Spine2 || him.bones.Spine1) : chest.clone().addScaledVector(D, 0.6);
      for (const [s, x] of [['Right', 0.11], ['Left', -0.11]]) { const sh = shoulder(s), back = sh.clone().addScaledVector(D, 0.2).add(new V(0, -0.18, 0)), on = to.clone().addScaledVector(R, x).addScaledVector(D, -0.17).add(new V(0, 0.05, 0)); let at = t < 0.42 ? back.lerp(on, ss(0.24, 0.42, t)) : on; if (t >= 0.42 && at.clone().sub(sh).dot(D) > 0.56) at = sh.clone().addScaledVector(D, 0.55).add(new V(0, -0.06, 0)); reach(A, s, at, k); } return;
    }
    const kind = this.move || this.thing?.kind;
    if (kind === 'bottle') {
      this.shut('Right', 1); if (!this.move) { this._aim(new V().copy(D).multiplyScalar(0.55).add(new V(0, -0.85, 0)), 1); return; }
      const sh = shoulder('Right'), crown = him ? boneAt(him.bones.Head) : sh.clone().addScaledVector(D, 0.7).add(new V(0, 0.16, 0)); const hit = t > 0.6 && this.hit ? this.hit : (this.hit = crown.addScaledVector(D, -0.27).add(new V(0, 0.2, 0)));
      const side = sh.clone().addScaledVector(R, 0.12).addScaledVector(D, -0.02).add(new V(0, -0.5, 0)), up = sh.clone().addScaledVector(R, 0.06).addScaledVector(D, -0.12).add(new V(0, 0.46, 0)), end = hit.clone().addScaledVector(D, 0.02).addScaledVector(R, -0.2).add(new V(0, -0.5, 0)), k = ss(0, 0.12, t) * (1 - ss(0.9, 1.15, t));
      reach(A, 'Right', path([[0, side], [0.4, up], [0.6, hit], [0.85, end], [2, side]], t), k); const w = path([[0, new V(0, 0.6, 0.8)], [0.42, new V(0, 0.55, 0.85)], [0.6, new V(0, -0.12, -1)], [0.85, new V(0, -0.6, -0.8)], [2, new V(0, -0.6, -0.8)]], t).normalize().applyQuaternion(turn); this._aim(w, k); return;
    }
    if (kind === 'tray') {
      const g = this.thing?.g, swing = !!this.move; if (!g && !swing) return; if (t <= 0.6 || !this.f) this.f = face;
      const carry = chest.clone().addScaledVector(D, 0.38).add(new V(0, -0.2, 0)), back = chest.clone().addScaledVector(R, 0.3).addScaledVector(D, 0.1).add(new V(0, 0.2, 0)), hit = this.f.clone().addScaledVector(D, -0.03), fol = this.f.clone().addScaledVector(D, -0.12).addScaledVector(R, -0.25).add(new V(0, -0.25, 0));
      const pos = swing ? path([[0, carry], [0.4, back], [0.6, hit], [0.82, fol], [1.4, carry]], t) : carry, q0 = new Q(), qb = new Q().setFromAxisAngle(UP, -1).multiply(new Q().setFromAxisAngle(X, -1.35)), qh = new Q().setFromAxisAngle(X, -1.5), qf = new Q().setFromAxisAngle(UP, 0.6).multiply(new Q().setFromAxisAngle(X, -1.2)), q = q0.clone();
      if (swing) { const seq = [[0, q0], [0.4, qb], [0.6, qh], [0.82, qf], [1.4, q0]]; let i = 0; while (i + 2 < seq.length && t >= seq[i + 1][0]) i++; q.copy(seq[i][1]).slerp(seq[i + 1][1], ss(seq[i][0], seq[i + 1][0], t)); } q.premultiply(turn);
      if (g) { g.position.copy(pos); g.quaternion.copy(q); g.updateMatrixWorld(true); } const k = g ? this.carry : 1 - ss(0.75, 1, t); if (k < 0.01) return; for (const [s, x] of [['Right', 0.27], ['Left', -0.27]]) { reach(A, s, new V(x, -0.02, 0.06).applyQuaternion(q).add(pos), k); this.shut(s, 0.7 * k); }
    }
  }
  /** Turn the hand so that the bottle points this way. */
  _aim(way, k) { const g = this.thing?.g; if (!g) return; g.updateWorldMatrix(true, false); turnWorld(this.actor.bones.RightHand, new Q().slerp(new Q().setFromUnitVectors(new V(0, 0, 1).transformDirection(g.matrixWorld), way.normalize()), k)); }
}
