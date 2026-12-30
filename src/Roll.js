// Borrowed Time · THE ROLL. Down, over and up again, the way you were going: a shot that comes meanwhile goes over you.
//
//   HOW       While you run, the blend-in key. When a gun is on you, the same key, whatever you are doing. It has a key of its own as well.
//   GUN ON YOU  Somebody has theirs up and pointed at you, and nothing is between: the screen says so and which way, a moment after they have.
//   WHAT IT DOES  From just after you start till you are nearly up, shots, fists and knives all miss. Then you need a moment before the next.
//   Nobody at a party does this. Whoever sees it will remember you.
//   In a match your own page says whether you were hit (Gun.js), so what you saw is what happened. The others see you roll.
import { GUNS } from './Gun.js?v=20261223-wheel1';

const SECS = 0.98, FAST = 5.1, SAFE = [0.05, 0.68], REST = 0.9, TOLD = 0.22, COST = 0.3, MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Roll {
  constructor(L) {
    Object.assign(this, { L, on: null, cool: 0, by: null, since: 0, clear: 0 });
    const css = document.createElement('style'); css.textContent = '#gunOnYou{position:fixed;left:50%;top:50%;z-index:27;width:0;height:0;pointer-events:none;opacity:0;transition:opacity .1s}#gunOnYou.on{opacity:1}#gunOnYou i{position:absolute;left:-11px;top:-150px;width:22px;height:30px;transform-origin:11px 150px;background:#ff6a4d;clip-path:polygon(50% 0,100% 100%,50% 76%,0 100%);filter:drop-shadow(0 0 3px #000)}#gunOnYou div{position:absolute;left:0;top:112px;transform:translateX(-50%);white-space:nowrap;padding:6px 13px;border-radius:6px;border:1px solid #ff6a4d99;background:#120b0ae0;color:#fff;font:600 16px/1.35 "Segoe UI",system-ui,sans-serif}#gunOnYou kbd{margin:0 8px 0 0}';
    document.head.append(css); this.ui = document.createElement('div'); this.ui.id = 'gunOnYou'; this.ui.innerHTML = '<i></i><div><kbd>Space</kbd>Roll · A gun is on you</div>'; document.body.append(this.ui); this.way = this.ui.firstElementChild;
  }
  reset() { this._end(); this.cool = 0; this.by = null; this.was = 0; this.ui.className = ''; }
  _end() { if (this.on) { this.on = null; const p = this.L.player; p.rolling = false; p.anim?.bt29?.setAct(null); } }
  /** A shot, a fist or a knife, now: does it find you? A little is allowed for the road between two computers. */
  slip() { const t = this.on?.t; return t != null && t >= SAFE[0] && t <= SAFE[1] || performance.now() - this.clear < 110; }

  /** The one whose gun is on you, or was a moment ago: you press when you see it, and that takes time. */
  _lately() { return this.by || (performance.now() - (this.was || 0) < 500 ? this.who : null); }
  _held() {
    const L = this.L, p = L.player, td = L.takedown, v = L.match?.pvp;
    return L.mode !== 'live' || L.isModalOpen() || L.lens?.open || L.oneGlass?.busy || L.boarding || v?.dying || v?.finished || p.isHiding || p.isSeated || p.activeStair || p.inLift || p.dragging || L.force?.busy || td?.struggle || td?.dead || td?.busy || td?.brig?.inside || td?.brig?.moving || L.tools?.changing || L.fists?.daze > 0 || !p.anim?.bt29?.a.Roll;
  }
  press(code) {
    const L = this.L, k = L.keys || {}, p = L.player, moving = MOVE.some((q) => k[q]);
    if (code !== 'Roll' && !(code === 'Space' && (this._lately() || moving && (k.ShiftLeft || k.ShiftRight) && !L.fists?.ring.on))) return false;
    if (this._held()) return false; if (this.on || this.cool > 0) return true;
    if (L.fists?.ring.winded) { L.hud?.showToast?.('Out of breath'); return true; }
    const y = L.tpCam?.yaw ?? 0, f = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
    // Standing still with a gun on you: across their aim, on the side with more room.
    const way = f || s ? Math.atan2(-Math.sin(y) * f + Math.cos(y) * s, -Math.cos(y) * f - Math.sin(y) * s) : this._lately() ? this._across(this._lately()) : p.facing;
    this.on = { t: 0, way }; p.rolling = true; p.isCrouching = false; L._closePickpocket(); L.mingle?.leave?.(true); if (L.gun) L.gun.eager = 0; if (L.fists) { L.fists.up = 0; L.fists.swing = null; L.blows?.punch?.(null); L.fists.ring.spend(COST); }
    p.anim.bt29.setAct('Roll', true); const seen = L.heat?.witnesses?.(6) || []; if (seen.length) L.heat.add?.(6); return true;
  }
  _across(n) { const p = this.L.player, a = Math.atan2(p.position.x - n.pos.x, p.position.z - n.pos.z), room = (w) => { let d = 0; while (d < 3 && this.L.npcManager._free(p.position.x + Math.sin(w) * (d + 0.3), p.position.y, p.position.z + Math.cos(w) * (d + 0.3))) d += 0.3; return d; }; return room(a + 1.45) >= room(a - 1.45) ? a + 1.45 : a - 1.45; }

  /** True: your legs are not yours this frame. */
  pre(dt) {
    this.cool = Math.max(0, this.cool - dt); const r = this.on; if (!r) return false; const L = this.L, p = L.player;
    if (L.mode !== 'live' || L.force?.busy || L.match?.pvp?.dying || p.activeStair && r.t > 0.1) { this._end(); return false; }
    const was = p.autoSpeed; if (!r.t) p.velocity?.set(Math.sin(r.way) * FAST, 0, Math.cos(r.way) * FAST); r.t += dt; const u = r.t / SECS;
    if (this.slip()) this.clear = performance.now();
    p.autoSpeed = FAST * (1 - 0.72 * u * u); p.update(dt, { KeyW: true }, r.way + Math.PI, L.interaction?.lift, L.audio); p.autoSpeed = was; p.isRunning = false;
    if (r.t >= SECS) { this._end(); this.cool = REST; } return true;
  }

  // ---------------------------------------------------------------- is there a gun on you
  _aimed() {
    const L = this.L, p = L.player, sight = (a) => L.raid?.c.sight(p.currentDeck, { x: a.x, y: a.y + 1.4, z: a.z }, { x: p.position.x, y: p.position.y + 1.2, z: p.position.z }, 0.02) === 1; if (L.mode !== 'live' || p.isHiding || L.match?.pvp?.dying) return null;
    const g = L.takedown?.gun; if (g && g.aim > 0.05 && g.n.deck === p.currentDeck) return g.n;
    for (const o of L.gun?.others.values() || []) { const n = o.n; if (!o.on || o.f < 0.4 || n.deck !== p.currentDeck || n.down || n.stashed) continue; const x = p.position.x - n.pos.x, z = p.position.z - n.pos.z, d = Math.hypot(x, z); if (d < GUNS[o.g].far + 2.5 && Math.abs(wrap(Math.atan2(x, z) - n.facing)) < Math.max(0.13, Math.min(0.5, 0.75 / d)) && sight(n.pos)) return n; }
    return null;
  }
  after(dt) {
    const n = this._aimed(); this.since = n ? this.since + dt : 0; this.by = n && this.since > TOLD ? n : null; if (this.by) { this.was = performance.now(); this.who = n; } const on = !!this.by && !this.on; if (on !== this.shown) { this.shown = on; this.ui.classList.toggle('on', on); } if (!on) return;
    const c = this.L.camera, p = this.L.player.position, d = c.getWorldDirection(this.v ||= c.position.clone()), a = wrap(Math.atan2(n.pos.x - p.x, n.pos.z - p.z) - Math.atan2(d.x, d.z)); this.way.style.transform = 'rotate(' + (-a * 180 / Math.PI).toFixed(0) + 'deg)';
  }
  state() { return { on: this.on && +this.on.t.toFixed(2), slip: this.slip(), cool: +this.cool.toFixed(2), by: this.by?.id ?? null }; }
}
