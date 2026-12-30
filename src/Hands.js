// Borrowed Time · YOUR HANDS. One key for each thing you do to somebody, at once, without a menu.
//
//   PICK A POCKET   Tap F behind somebody. A small dial comes up beside them; tap again when the needle is in the gold. Nothing stops for it:
//                   you keep your mouse and your legs, and if you touch nothing you stay close behind them. Running, or too far off, and it is over.
//   KILL            Tap the kill key. From a few steps off you close in first, so it does not matter that you were half a metre short.
//   LOOT            Tap F by a body, or while you are still putting it down: you kneel, go through the pockets, and get up. Walk to break off.
//   The wheel (hold E) still has everything, for the rest of it.
import { postPose } from './BT29.js?v=20261223-wheel1';
import { reach } from './Grip.js?v=20261223-wheel1';
import { THREE as T } from './three.js?v=20261223-wheel1';

const FROM = 3.3, PACE = 3.7, GIVE_UP = 1.2, NEAR = 1.02, LOST = 2.7, FOUND = 0.62, KNEEL = 1.05, EARLY = 1600;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
export const plain = (s) => (s ? s[0] + s.slice(1).toLowerCase() : '');

/** The right hand, on its way to the pocket. Shoulder and elbow only, and never at full stretch. */
class Lifting {
  constructor() { this.k = 0; this.actor = null; this.at = new T.Vector3(); }
  apply() {
    const A = this.actor, S = A?.bones?.RightArm; if (this.k < 0.02 || !S || !A.model.parent) return; S.updateWorldMatrix(true, false); const s = new T.Vector3().setFromMatrixPosition(S.matrixWorld), v = this.at.clone().sub(s), d = v.length();
    reach(A, 'Right', s.add(v.multiplyScalar(Math.min(1, 0.5 / (d || 1)))), this.k * this.k * (3 - 2 * this.k));
  }
}

export class Hands {
  constructor(L) {
    Object.assign(this, { L, go: null, low: null, want: 0, arm: new Lifting() }); postPose.add(this.arm);
    const css = document.createElement('style'); css.textContent = `body #lsPickpocket{pointer-events:none;background:none}body #lsPickpocket .ls-mini-card{width:auto;padding:0;border:0;background:none;box-shadow:none;backdrop-filter:none;display:flex;flex-direction:column;align-items:center;gap:7px;text-align:center}
#lsPickpocket :is(.ls-eyebrow,h3,.ls-mini-sub,.ls-mini-actions,#lsPpStyle){display:none}body #lsPickpocket .ls-pp-dial{border-radius:50%;background:radial-gradient(circle,#0b1216d9 58%,#0b121600 72%)}body #lsPickpocket .ls-pp-dial svg{display:block;width:132px;height:132px}
body #lsPpWatch{order:2;padding:3px 9px;border-radius:5px;background:#0b1216cc;font-size:13px!important;text-align:center!important}#lsPpKey{order:3;padding:4px 10px;border-radius:5px;background:#0b1216cc;border:1px solid #b9975788;color:#f3ead6;font:600 14px/1.4 "Segoe UI",system-ui,sans-serif;white-space:nowrap}#lsPpKey kbd{margin-right:7px}`;
    document.head.append(css); this.key = document.createElement('div'); this.key.id = 'lsPpKey'; this.key.innerHTML = '<kbd>F</kbd>In the gold'; L.dom.ppModal.firstElementChild.append(this.key);
  }
  reset() { this.go = this.low = null; this.want = 0; this.arm.k = 0; }
  /** Hands on somebody, or down by a body: nothing else is begun meanwhile. */
  get busy() { return !!(this.go || this.low); }
  _held() {
    const L = this.L, p = L.player, td = L.takedown, v = L.match?.pvp;
    return L.mode !== 'live' || L.isModalOpen() || L.lens?.open || L.oneGlass?.busy || v?.dying || v?.finished || p.isHiding || p.isSeated || p.activeStair || p.inLift || p.dragging || L.force?.busy || td?.struggle || td?.dead || td?.busy || td?.brig?.inside || td?.brig?.moving || L.tools?.changing || L.roll?.on || L.gun?.on || L.fists?.swing || L.fists?.daze > 0;
  }
  _say(s) { this.L.hud?.showToast?.(s); }

  // ---------------------------------------------------------------- the keys
  press(code) {
    const L = this.L; if (L.mode !== 'live') return false;
    if (L.pickpocket.open) {
      if (['KeyF', 'Space', 'GunFire'].includes(code)) { L._attemptPickpocket(); return true; }
      if (code === 'Escape' || code === 'KeyE') { L._closePickpocket(); return true; }
      if (['Kill', 'GunAim', 'Guard', 'KeyX', 'Roll'].includes(code)) L._closePickpocket();
    }
    if (this.low) return code === 'KeyF';
    return code === 'KeyF' ? this._f() : code === 'Kill' ? this._kill() : false;
  }
  _f() {
    const L = this.L; if (this._held()) { if (L.force?.busy) { this.want = performance.now(); return true; } return false; }
    const r = L.evening?.step?._reach(); if (r?.hold) return false;
    if (r) { if (r.body) this._kneel(r); else r.go(); return true; }
    if (L.lockpick?.prompt() || L.takedown?.brig?.nearDoor || L.takedown?._bodyNear?.()) return false;
    const n = L.lens?.target(); if (!n || n.pos.distanceTo(L.player.position) > 2.6) return false;
    const why = L.liftBlock(n); if (why) { this._say(plain(why)); return true; }
    L._openPickpocket(n); return true;
  }
  _kneel(r) { const p = this.L.player, b = r.body.pos; this.low = { t: 0, n: r.body, done: false }; p.velocity?.set(0, 0, 0); p.isCrouching = false; if (flat(b, p.position) > 0.2) p.facing = p.modelSlot.rotation.y = Math.atan2(b.x - p.position.x, b.z - p.position.z); const a = p.anim?.bt29; if (a?.a.SearchLow) { a.setAct('SearchLow', true); a.a.SearchLow.time = 0.35; } }
  _kill() {
    const L = this.L; if (this._held() || !L.force?.ready) return false; const n = L.lens?.target(); if (!n || !L.force.slots(n).length) return false;
    const why = L.force.block('slay', n), d = flat(n.pos, L.player.position);
    if (!why) { L.force.begin('slay', n); return true; }
    if (why === 'MOVE CLOSER' && d < FROM && Math.abs(n.pos.y - L.player.position.y) < 0.6) { this.go = { n, t: 0 }; return true; }
    this._say(plain(why)); return true;
  }

  // ---------------------------------------------------------------- every frame
  /** True: your legs are not yours this frame. */
  pre(dt, keys) {
    const L = this.L, p = L.player, now = performance.now(); if (L.mode !== 'live') { this.reset(); return false; }
    if (this.want && !L.force?.busy) { const late = now - this.want; if (late > EARLY) this.want = 0; else if (!this._held()) { this.want = 0; this._f(); } }
    if (this.low) return this._down(dt, keys);
    if (this.go) return this._close(dt, keys);
    return this._pocket(dt, keys);
  }
  _down(dt, keys) {
    const L = this.L, p = L.player, w = this.low, off = () => { this.low = null; p.anim?.bt29?.setAct(null); return false; };
    if (L.force?.busy || L.match?.pvp?.dying || L.fists?.daze > 0) { this.low = null; return false; }
    if (!w.done && w.t > 0.12 && MOVE.some((k) => keys[k])) return off();
    w.t += dt; p.velocity?.set(0, 0, 0); p.speed = 0; if (!p.anim?.actBT29?.(dt, 'SearchLow')) p.anim?.update?.(dt, 0, true, false, 0);
    if (!w.done && w.t >= FOUND) { w.done = true; const r = L.evening?.step?._reach(); if (r?.body === w.n) r.go(); }
    return w.t >= KNEEL ? off() : true;
  }
  _close(dt, keys) {
    const L = this.L, p = L.player, g = this.go, n = g.n, d = flat(n.pos, p.position); g.t += dt; const stop = (why) => { this.go = null; if (why) this._say(why); return false; };
    if (this._held() || keys.KeyS || n.down || n.dead || n.stashed || n.deck !== p.currentDeck) return stop();
    const why = L.force.block('slay', n); if (!why && d < 1.75) { this.go = null; L.force.begin('slay', n); return true; }
    if (why && why !== 'MOVE CLOSER') return stop(plain(why)); if (g.t > GIVE_UP || d > FROM + 1) return stop('They got away from you');
    this._walk(dt, n, PACE); return true;
  }
  _walk(dt, n, v) { const p = this.L.player, was = p.autoSpeed; p.autoSpeed = v; p.update(dt, { KeyW: true }, Math.atan2(n.pos.x - p.position.x, n.pos.z - p.position.z) + Math.PI, this.L.interaction?.lift, this.L.audio); p.autoSpeed = was; }
  _pocket(dt, keys) {
    const L = this.L, p = L.player, k = L.pickpocket, n = k.target, A = this.arm; if (!k.open) { A.k = Math.max(0, A.k - dt / 0.22); return false; }
    const d = flat(n.pos, p.position), gone = n.down || n.dead || n.stashed || n.deck !== p.currentDeck || d > LOST, run = (keys.ShiftLeft || keys.ShiftRight) && MOVE.some((q) => keys[q]);
    if (this._held() || gone || run) { L._closePickpocket(); if (gone) this._say('They moved off'); return false; }
    A.actor = p.anim?.bt29; A.k = Math.min(1, A.k + dt / 0.3); A.at.copy(L.lens.pocket(n)); if (n.remote == null && !n.puppet) n.waitTimer = Math.max(n.waitTimer || 0, 0.6);
    if (MOVE.some((q) => keys[q])) return false;
    if (d > NEAR + 0.12) { this._walk(dt, n, Math.min(2.4, 0.7 + (d - NEAR) * 2.2)); return true; }
    let q = Math.atan2(n.pos.x - p.position.x, n.pos.z - p.position.z) - p.facing; q = Math.atan2(Math.sin(q), Math.cos(q)); p.facing += q * Math.min(1, dt * 10); p.modelSlot.rotation.y = p.facing; return false;
  }
  state() { return { go: !!this.go, low: this.low && +this.low.t.toFixed(2), pocket: this.L.pickpocket.open, arm: +this.arm.k.toFixed(2) }; }
}
