// Borrowed Time · THE FIGHT, seen from the side, with room made for it.
//
//   VIEW      The camera swings round until you and whoever you are fighting are side by side in the picture. Your mouse still turns it.
//   STANCE    You go on facing them while you step about. Run (or get away from them) and it is over.
//   STEP      The blend-in key, while you fight: a quick step out of the way. A blow that comes meanwhile hits nothing.
//   BREATH    Every blow and every step costs some, a blocked one more. Out of it, you cannot hit until it is back.
//   CROWD     People near a fight back off and look. A few take no notice, as somebody playing one of them might not.
//   In a match everybody's page moves the people it always moves, so they all make room for the same fight.
import { THREE as T } from './three.js?v=20261223-wheel1';

const V = T.Vector3, UPTO = 3.2, LASTS = 4500, SIDE = 1.05, PACE = 1.35, STEP = 0.34, FAST = 3.4, CLEAR = 420, ROOM = 2.3, LOOK = 5.2, WATCH = 6500;
export const COST = { punch: 0.24, blocked: 0.12, step: 0.28 };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

export class Ring {
  constructor(F) {
    Object.assign(this, { F, L: F.L, on: null, at: 0, k: 0, mid: new V(), breath: 1, rest: 0, winded: false, step: null, spots: new Map(), watching: new Set(), feet: new Map() });
    const css = document.createElement('style'); css.textContent = '#ring{position:fixed;left:50%;bottom:74px;transform:translateX(-50%);z-index:27;width:380px;pointer-events:none;opacity:0;transition:opacity .25s;font:600 12px/1.3 "Segoe UI",system-ui,sans-serif;color:#f3ead6;text-align:center;text-shadow:0 1px 3px #000}#ring.on{opacity:1}body.bt-take #ring{opacity:0}body.bt-fight :is(#glSide,#glWho,#mingleTip,#lens,#lsPhaseBanner,#lsWhisperBar){opacity:0!important}#ring .b{height:5px;width:230px;margin:5px auto;border-radius:3px;background:#0b1519cc;box-shadow:0 0 0 1px #c9a35c77;overflow:hidden}#ring .b i{display:block;height:100%;width:100%;transform-origin:left;background:#e8c66a}#ring.w .b i{background:#b4533c}#ring kbd{font:700 11px "Segoe UI",system-ui,sans-serif;color:#1a1408;background:#e8c66a;border-radius:3px;padding:1px 5px;margin-right:4px;text-shadow:none}#ring span{margin:0 6px;white-space:nowrap}';
    document.head.append(css); const u = this.ui = document.createElement('div'); u.id = 'ring'; u.innerHTML = '<div class="t"></div><div class="b"><i></i></div><div class="k"></div>'; document.body.append(u);
    [this.word, , this.keys] = u.children; this.bar = u.querySelector('i');
  }
  reset() { this.on = this.step = null; this.breath = 1; this.winded = false; this.k = 0; this.spots.clear(); for (const n of [...this.watching]) this._free(n); for (const a of this.feet.keys()) a.back = false; this.feet.clear(); const c = this.L.tpCam; if (c) c.pair = null; this.ui.classList.remove('on'); this.shown = false; document.body.classList.remove('bt-fight'); this.said = ''; }

  // ---------------------------------------------------------------- when it is a fight
  /** Something has happened between you and n. */
  touch(n) { if (!n) return; if (!this.on) { this.began = performance.now(); this.side = 0; } this.on = n; this.at = performance.now(); }
  tick(dt, keys) {
    const F = this.F, L = this.L, p = L.player, now = performance.now(), n = this.on, run = !!(keys.ShiftLeft || keys.ShiftRight) && (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD);
    const him = F.brawl && F.company.facing; if (him && (him !== n || now - this.at > 300) && flat(him.pos, p.position) < UPTO && !run) this.touch(him);
    if (this.on && (run && !this.step || L.mode !== 'live' || L.gun?.on || keys.GunAim || L.force?.busy || L.takedown?.struggle || L.takedown?.brig?.inside || L.match?.pvp?.dying || p.isHiding || p.isSeated || p.activeStair || p.inLift || this.on.down > 0 && now - this.at > 900 || this.on.dead || this.on.stashed || this.on.deck !== p.currentDeck || flat(this.on.pos, p.position) > UPTO || now - this.at > LASTS && !F.guarding)) { this.on = this.step = null; }
    this.rest = Math.max(0, this.rest - dt); if (!this.rest) this.breath = Math.min(1, this.breath + dt * (F.guarding ? 0.2 : 0.34)); if (this.breath > 0.5) this.winded = false;
  }
  spend(x) { this.breath = Math.max(0, this.breath - x); this.rest = 0.55; if (this.breath < 0.08) this.winded = true; }
  /** Out of the way still? You may go as soon as the fist is drawn back; another player gives you less. */
  slip(ms = CLEAR) { return performance.now() - (this.went || -1e9) < ms || !!this.L.roll?.slip(); }

  // ---------------------------------------------------------------- your feet
  /** The blend-in key. True when it was a step out of the way. */
  press() {
    if (!this.on || this.step) return !!this.on; if (this.F.swing || this.F.daze > 0) { this.want = performance.now(); return true; }
    if (this.winded || this.breath < 0.15) { this.L.hud?.showToast?.('Out of breath'); return true; }
    const k = this.held || {}, y = this.L.tpCam?.yaw ?? 0, f = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), p = this.L.player;
    const way = f || s ? Math.atan2(-Math.sin(y) * f + Math.cos(y) * s, -Math.cos(y) * f - Math.sin(y) * s) : Math.atan2(p.position.x - this.on.pos.x, p.position.z - this.on.pos.z);
    this.spend(COST.step); this.F.up = 0; this.step = { t: 0, way }; this.went = performance.now(); return true;
  }
  /** Walking while you fight. True when your legs were seen to. */
  walk(dt, keys) {
    const p = this.L.player; this.held = keys; if (!this.on) return false; const f = this.on, s = this.step;
    if (this.want && !this.F.swing && this.F.daze <= 0) { const late = performance.now() - this.want; this.want = 0; if (late < 350) this.press(); }
    if (s && (s.t += dt) > STEP) this.step = null;
    const go = this.step, was = p.autoSpeed; p.autoSpeed = go ? FAST * (1 - 0.55 * (go.t / STEP) ** 2) : PACE; if (go && go.t <= dt) p.velocity?.set(Math.sin(go.way) * FAST, 0, Math.cos(go.way) * FAST);
    const face = p.facing; p.update(dt, go ? { KeyW: true } : { KeyW: keys.KeyW, KeyA: keys.KeyA, KeyS: keys.KeyS, KeyD: keys.KeyD }, go ? go.way + Math.PI : this.L.tpCam.yaw, this.L.interaction?.lift, this.L.audio); p.autoSpeed = was;
    // Never through them: two people do not stand in one place.
    const d = flat(f.pos, p.position), to = Math.atan2(f.pos.x - p.position.x, f.pos.z - p.position.z); if (d < 0.8 && !f.down) { const x = p.position.x - Math.sin(to) * (0.8 - d), z = p.position.z - Math.cos(to) * (0.8 - d); if (this.L.npcManager._free(x, p.position.y, z)) { p.position.x = x; p.position.z = z; } }
    p.facing = face + wrap(to - face) * Math.min(1, dt * 14); p.modelSlot.rotation.y = p.facing; return true;
  }
  /** Whoever steps about with their eyes on somebody: the hips turn with the step, the shoulders do not, and going back the legs go backwards. */
  legs(actor, root, facing, vx, vz, dt) {
    let s = this.feet.get(actor); if (!s) this.feet.set(actor, s = { a: 0 }); const v = Math.hypot(vx, vz); let want = 0;
    if (v > 0.3) { const m = wrap(Math.atan2(vx, vz) - facing); s.back = Math.abs(m) > (s.back ? 1.35 : 1.75); want = Math.max(-0.85, Math.min(0.85, s.back ? wrap(m + Math.PI) : m)); } else s.back = false;
    s.a += (want - s.a) * Math.min(1, dt * 9); s.seen = true; s.root = root; const p = this.L.player; s.facing = root === p.modelSlot ? () => p.facing : () => facing; actor.back = s.back; root.rotation.y = facing + s.a; return -s.a;
  }

  /** Whoever has stopped stands as they face. */
  settle() { for (const [a, s] of this.feet) { if (!s.seen) { a.back = false; s.root.rotation.y = s.facing(); this.feet.delete(a); } s.seen = false; } }

  // ---------------------------------------------------------------- the view
  look(dt) {
    const L = this.L, p = L.player, c = L.tpCam, n = this.on && this.F.company.two && this.F.brawl?.n || this.on; if (!c) return; this.k = Math.max(0, Math.min(1, this.k + (n ? dt / 0.45 : -dt / 0.6)));
    if (!this.k) { c.pair = null; return; }
    if (n) { const want = p.position.clone().lerp(n.pos, 0.5); if (!c.pair) this.mid.copy(want); this.mid.lerp(want, Math.min(1, dt * 8)); }
    c.pair = { at: this.mid, k: ease(this.k), far: 2.55 }; if (!n) return;
    const now = performance.now(), age = now - this.began, line = Math.atan2(n.pos.x - p.position.x, n.pos.z - p.position.z);
    if (!this.side) this.side = this._side(line); if (age > 700 && now - (c.moved || 0) < 1100) return;   // your own hand on the mouse comes first
    const off = wrap(line + Math.PI + this.side * SIDE - c.yaw); if (Math.abs(off) > (age < 700 ? 0.03 : this.F.company.two ? 0.15 : 0.5)) c.yaw += off * Math.min(1, dt * (age < 700 ? 6.5 : 1.6)); if (age < 700) c.pitch += (0.1 - c.pitch) * Math.min(1, dt * 4);
  }
  /** Which side has room, fewer people in the way, and is nearer to where you were looking from. */
  _side(line) {
    const L = this.L, c = L.tpCam, from = this.mid.clone(); from.y += 1.35; let best = 1, most = -1e9;
    for (const s of [1, -1]) { const yaw = line + Math.PI + s * SIDE, dir = new V(Math.sin(yaw), 0.1, Math.cos(yaw)), free = L.raid.c.castCameraRay(from, from.clone().addScaledVector(dir, 2.55), 0.24, true); let crowd = 0;
      for (const o of L.npcManager.npcs) if (o !== this.on && o.visible && o.deck === L.player.currentDeck && Math.hypot(o.pos.x - from.x - dir.x * 1.5, o.pos.z - from.z - dir.z * 1.5) < 1.1) crowd++;
      const v = free * 3 - crowd * 0.4 - Math.abs(wrap(yaw - c.yaw)) * 0.5; if (v > most) { most = v; best = s; } }
    return best;
  }
  /** Somebody standing between the camera and the two of you is left out of the picture for the moment. */
  hides(n, eye) {
    if (this.k < 0.3 || n === this.on || n === this.F.company.two?.n || n === this.F.brawl?.n || n.paired || n.down > 0) return false; const bx = this.mid.x - eye.x, bz = this.mid.z - eye.z, l = bx * bx + bz * bz || 1, u = ((n.pos.x - eye.x) * bx + (n.pos.z - eye.z) * bz) / l;
    return u > -0.1 && u < 0.86 && Math.hypot(n.pos.x - eye.x - bx * u, n.pos.z - eye.z - bz * u) < 0.38 + 0.45 * Math.max(0, u);
  }

  // ---------------------------------------------------------------- the people round about
  /** A blow has fallen here. On every page. */
  mark(who, pos, deck) { if (pos) this.spots.set(who, { x: pos.x, y: pos.y, z: pos.z, deck, till: performance.now() + WATCH }); }
  _free(n) { this.watching.delete(n); if (n.eyesOn) { n.holdFace = null; n.eyesOn = false; } if (n.bt29) n.bt29.back = false; if (n.backing) { n.backing = false; n.huntSpeed = 0; } }
  crowd(dt) {
    const L = this.L, now = performance.now(), N = L.npcManager; for (const [k, s] of this.spots) if (now > s.till) this.spots.delete(k); if (!this.spots.size && !this.watching.size) return;
    const fighters = new Set([this.on, this.F.brawl?.n, ...this.F.company.people]);
    for (const n of N.npcs) {
      const s = this._near(n, fighters); if (!s) { if (this.watching.has(n)) this._free(n); continue; }
      const dx = n.pos.x - s.x, dz = n.pos.z - s.z, d = Math.hypot(dx, dz) || 0.01, near = ROOM + (n.id % 5) * 0.16, calm = n.id % 3 === 0;
      const back = (v) => { const x = n.pos.x + dx / d * v * dt, z = n.pos.z + dz / d * v * dt; if (!N._free(x, n.pos.y, z)) return false; n.pos.x = x; n.pos.z = z; n.root.position.copy(n.pos); return true; };
      if (calm) { if (d < 1.7) back(0.9); continue; }                       // goes on their way, only not through the middle of it
      this.watching.add(n); n.eyesOn = true; n.holdFace = Math.atan2(-dx, -dz); n.waitTimer = Math.max(n.waitTimer || 0, 0.7 + (n.id % 7) * 0.2);
      const turned = Math.abs(wrap(n.holdFace - n.facing)) < 0.8, go = d < near && turned && back(0.95); n.huntSpeed = go ? 0.95 : 0; n.backing = go; if (n.bt29) n.bt29.back = go;
    }
  }
  _near(n, fighters, any) {   // any: one the host's page is moving will do
    if (n.remote != null || n.puppet && !any || !n.visible || n.seated || n.isStaticCrowd || n.transit || n.flight || n.onStair || n.down || n.dead || n.stashed || n.taken || n.paired || n.grappling || n.stagger > 0 || n.squared || n.talking || n.part || n.post || n.inspection || n.climbing || n.errand || n.muster || n.held || fighters.has(n) || this.L.heat?.chase?.n === n || this.L.npcManager.evacuating) return null;
    for (const s of this.spots.values()) if (s.deck === n.deck && Math.abs(s.y - n.pos.y) < 1 && Math.hypot(n.pos.x - s.x, n.pos.z - s.z) < LOOK) return s; return null;
  }

  // ---------------------------------------------------------------- what the screen says
  draw(keyFor) {
    const on = !!this.on && !this.L.force?.busy; this.ui.classList.toggle('on', on); if (on !== this.shown) { this.shown = on; document.body.classList.toggle('bt-fight', on); } if (!on) return; this.bar.style.transform = 'scaleX(' + this.breath.toFixed(3) + ')'; this.ui.classList.toggle('w', this.winded);
    const hurt = this.F.hurt, s = [this.winded, hurt, keyFor('Space'), keyFor('Guard'), keyFor('KeyX'), keyFor('ShiftLeft')].join(); if (s === this.said) return; this.said = s;
    this.word.textContent = this.winded ? 'OUT OF BREATH' : hurt ? 'BREATH · ' + (hurt === 1 ? 'HURT' : 'BADLY HURT') : 'BREATH';
    this.keys.innerHTML = [['Guard', 'Block'], ['Space', 'Step away'], ['KeyX', 'Shove'], ['ShiftLeft', 'Run']].map(([k, w]) => '<span><kbd>' + keyFor(k) + '</kbd>' + w + '</span>').join('');
  }
}
