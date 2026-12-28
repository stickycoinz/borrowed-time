// Borrowed Time · YOUR FISTS, and the card that says what you are carrying.
//
//   PUNCH    The fire button while the gun is away. One staggers anybody for a few seconds, and whoever was chasing you with them.
//            A second within eight seconds puts one of the crew or a guest on the floor. Another player takes three.
//   In a match the page of the player who was hit decides whether they were (for a guest, the page that runs the ship), as with a knife (Force.js).
import { keyFor, onChange } from './Keys.js?v=20261223-wheel1';
import { THREE as T } from './three.js?v=20261223-wheel1';

const REACH = 1.7, LANDS = 0.27, CLOSE = 0.74, STOP = 0.07, SWING = 0.62, AGAIN = 0.5, KEEP = 8000, REEL = 4, FLOOR = 25, DAZE = 0.8, OUT = 4;
const CREW = ['steward', 'officer', 'guard', 'purser', 'waiter', 'cook', 'bartender', 'porter', 'sailor'];
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const PISTOL = '<svg viewBox="0 0 48 30"><path d="M3 7h33l4 3v5H25l-2 4h-7l-4 9H4l4-13H3z"/><path d="M17 19c0-2 1-4 3-4M7 11h20"/></svg>';

export class Fists {
  constructor(L) {
    Object.assign(this, { L, swing: null, daze: 0, cool: 0, felt: new Map(), landed: [], refused: 0 });
    const css = document.createElement('style'); css.textContent = '#arms{position:fixed;right:22px;bottom:112px;z-index:27;width:270px;box-sizing:border-box;padding:9px 12px;display:grid;grid-template-columns:44px 1fr auto;gap:4px 10px;align-items:center;pointer-events:none;border:1px solid #c9a35c66;border-radius:7px;background:linear-gradient(160deg,#0b1519e0,#0d1417c4);color:#f3ead6;font:600 15px/1.2 "Segoe UI",system-ui,sans-serif;transition:opacity .2s}#arms[hidden]{display:none}body.bt-take #arms{opacity:0}#arms svg{width:44px;height:28px;fill:none;stroke:#e5c98d;stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round}#arms .n{letter-spacing:.01em}#arms .n small{display:block;font-size:11px;font-weight:600;letter-spacing:.06em;color:#c9b88f}#arms .s{display:flex;gap:4px}#arms .s i{width:7px;height:15px;border-radius:3px 3px 1px 1px;background:#e8c66a}#arms .s i.x{background:none;box-shadow:inset 0 0 0 1px #e8c66a77}#arms .k{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:#ded7c6}#arms kbd{font:700 11px "Segoe UI",system-ui,sans-serif;color:#1a1408;background:#e8c66a;border-radius:3px;padding:1px 5px;margin-right:5px}#arms.up{border-color:#ffd890;box-shadow:0 0 0 1px #ffd89088}';
    document.head.append(css); this.ui = document.createElement('div'); this.ui.id = 'arms'; this.ui.hidden = true; this.ui.dataset.keys = '1'; document.body.append(this.ui); onChange(() => { this.drawn = ''; });
  }
  get p() { return this.L.player; }
  get match() { const M = this.L.match; return M?.on ? M : null; }
  reset() { this.L.blows?.reset(); this.swing = null; this.daze = this.cool = 0; this.felt.clear(); this.drawn = ''; }

  // ---------------------------------------------------------------- the punch
  block() {
    const why = this.L.gun?.block(); if (why === 'They took your gun') return ''; return why || '';
  }
  press(code) {
    if (code !== 'GunFire' || this.L.gun?.on) return false; if (this.swing || this.cool > 0 || this.daze > 0) { this.eager = performance.now(); return true; }   // a moment early: the next one follows on
    const why = this.block(); if (why) return true;
    const p = this.p, n = this._find(); if (n) p.facing = p.modelSlot.rotation.y = Math.atan2(n.pos.x - p.position.x, n.pos.z - p.position.z);
    this.swing = { t: 0, n }; this.L.blows?.punch(p.anim?.bt29, n?.bt29); p.isCrouching = false; p.velocity?.set(0, 0, 0); p.anim?.bt29?.setAct('Punch', true); return true;
  }
  /** Whoever is in front of you and near enough. */
  _find() {
    const p = this.p, fx = Math.sin(p.facing), fz = Math.cos(p.facing), chase = this.L.heat?.chase?.n, eyes = this.L.lens?.target(); let best = null, least = 1e9;
    for (const n of this.L.npcManager.npcs) {
      if (n.stashed || n.dead || n.down || n.taken || n.seated || !n.bt29 || n.deck !== p.currentDeck || n.flight || n.onStair) continue; const d = flat(n.pos, p.position); if (d > REACH || Math.abs(n.pos.y - p.position.y) > 0.8) continue;
      const on = ((n.pos.x - p.position.x) * fx + (n.pos.z - p.position.z) * fz) / (d || 1); if (on < (n === chase ? -0.2 : 0.45)) continue;
      const w = d - on * 0.6 - (n === chase ? 1 : 0) - (n === eyes ? 0.7 : 0); if (w < least) { least = w; best = n; }
    }
    return best;
  }
  /** True: your legs are not yours this frame. */
  pre(dt) {
    this.cool = Math.max(0, this.cool - dt); const p = this.p, A = p.anim?.bt29;
    if (this.L.match?.pvp?.dying) { p.velocity?.set(0, 0, 0); p.speed = 0; return true; }
    if (this.daze > 0) { this.daze -= dt; p.velocity?.set(0, 0, 0); p.speed = 0; p.anim?.actBT29?.(dt, 'Stagger'); if (this.daze <= 0) A?.setAct(null); return true; }
    if (this.eager && !this.swing && this.cool <= 0) { const late = performance.now() - this.eager; this.eager = 0; if (late < 450) this.press('GunFire'); }
    const s = this.swing; if (!s) return false;
    p.velocity?.set(0, 0, 0); p.speed = 0; const W = this.L.blows, n = s.n;
    if (s.stop > 0) { s.stop -= dt; return true; }   // the fist stays a moment where it landed
    s.t += dt; p.anim?.actBT29?.(dt, 'Punch');
    // A step in, so the fist reaches: a blow thrown from arm's length and a half used to stop short of the face.
    if (n && !s.hit) { const d = flat(n.pos, p.position), far = Math.min(Math.max(0, d - CLOSE), 4.2 * dt), x = p.position.x + (n.pos.x - p.position.x) / (d || 1) * far, z = p.position.z + (n.pos.z - p.position.z) / (d || 1) * far; if (far > 0 && this.L.npcManager._free(x, p.position.y, z)) { p.position.x = x; p.position.z = z; } p.facing = p.modelSlot.rotation.y = Math.atan2(n.pos.x - p.position.x, n.pos.z - p.position.z); }
    if (W?.aim) W.aim.k = Math.max(0, s.t < LANDS ? (s.t - 0.13) / (LANDS - 0.13) : 1 - (s.t - LANDS) / 0.16);
    if (!s.hit && s.t >= LANDS) { s.hit = true; if (s.n && !s.n.down && flat(s.n.pos, p.position) < CLOSE + 0.45) { this._land(s.n); s.stop = STOP; } }
    if (s.t >= SWING) { this.swing = null; W?.punch(null); this.cool = AGAIN - 0.3; A?.setAct(null); }
    return true;
  }
  _land(n) {
    const M = this.match, d = { n: n.remote == null ? n.id : null, s: n.remote ?? null }, step = this.L.evening?.step;
    if (n.remote == null && (step?._protected(n) || step?.of(n)?.immune?.(n))) { this.L.hud?.showToast?.('Not this one'); return; }
    this._thud(n.bt29, n.pos, this.p.position, 1); this.L.audio?.playKnockout?.(); this.L.blows?.jolt(1, 1);
    if (!M) return this.hit(0, { ...d, k: this._count('n' + n.id) >= 2 ? 1 : 0 });
    if (n.remote != null) M.net.ev('v.fist', d, n.remote); else if (M.isHost) this._judge(M.me, d); else M.net.ev('v.fist', d, M.net.host);
  }
  /** The body of whoever was hit gives way. */
  _thud(actor, at, from, k) {
    const W = this.L.blows; if (!W || !actor?.bones) return; const dir = new T.Vector3(at.x - from.x, 0, at.z - from.z); if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); dir.normalize();
    W.flinch(actor, dir, k, 1); const face = W.face(actor).addScaledVector(dir, -0.12); W.puff(face, dir);
  }
  _count(who) { const now = performance.now(), list = (this.felt.get(who) || []).filter((t) => now - t < KEEP); list.push(now); this.felt.set(who, list); return list.length; }

  // ---------------------------------------------------------------- on every page
  heard(from, k, d) {
    const M = this.match; if (!M || !d) return; if (k === 'v.fist') return this._judge(from, d);
    if (k === 'p.fist' && (d.s != null ? d.s === from : from === M.net.host)) this.hit(d.by, d);
  }
  _judge(from, d) {
    const M = this.match, L = this.L, now = performance.now(), r = M.rivals.get(from), tally = (this.tally ||= new Map()), no = () => { this.refused++; };
    if (from !== M.me && (!r || r.dead || r.done || r.left || now - (tally.get(from) || -1e9) < 400)) return no(); tally.set(from, now);
    if (d.s != null) {
      if (d.s !== M.me || M.pvp.finished || M.pvp.dying || M.pvp.safe || L.mode !== 'live' || L.boarding || this.p.isHiding || this.p.activeStair || this.p.inLift || L.force?.busy || !M.pvp.reachable(from)) return no();
      const n = this._count('me'); if (n >= 3) this.felt.delete('me'); M.net.ev('p.fist', { s: M.me, by: from, k: n >= 3 ? 1 : 0 });
    } else {
      const n = M.world.npc(d.n); if (!n || n.dead || n.down || n.stashed || n.taken || n.flight || L.evening?.step.of(n)?.immune?.(n)) return no(); if (from !== M.me && !M.world.near(r, n)) return no();
      const c = this._count('n' + n.id); if (c >= 2) this.felt.delete('n' + n.id); M.net.ev('p.fist', { n: d.n, by: from, k: c >= 2 ? 1 : 0 });
    }
  }
  hit(by, d) {
    const L = this.L, M = this.match, me = M ? M.me : 0, mine = by === me, p = this.p; this.landed.push([by, d.s != null ? 's' + d.s : 'n' + d.n, d.k]);
    const n = d.s != null ? M?.rivals.get(d.s)?.n : M ? M.world.npc(d.n) : L.npcManager.npcs.find((q) => q.id === d.n), at = d.s === me && M ? p.position : n?.pos;
    const from = mine ? p.position : M?.rivals.get(by)?.n.pos; if (!mine && from && at && (d.s === me || n?.deck === p.currentDeck && flat(at, p.position) < 25)) this._thud(d.s === me ? p.anim?.bt29 : n?.bt29, at, from, 1);
    const W = this.L.blows, away = from && at && new T.Vector3(at.x - from.x, 0, at.z - from.z);
    if (at && !mine && (d.s === me || n?.deck === p.currentDeck && flat(at, p.position) < 9)) L.audio?.playKnockout?.();
    if (d.s === me && M) {
      this.swing = null; W?.punch(null); L.gun && (L.gun.on = false); W?.jolt(1.6, -1); if (away) W?.slide('me', p.position, away, 0.35);
      if (d.k) { this.daze = 0; if (L.force) L.force.out = { t: OUT }; L.hud?.showToast?.('You have been knocked down'); } else { this.daze = DAZE; p.anim?.bt29?.setAct('Stagger', true); L.hud?.showToast?.('Somebody hit you · ' + keyFor('GunFire') + ' to hit back'); }
      return;
    }
    if (d.s != null) { if (mine && d.k) L.goals.tally.floored++; if (mine) L.hud?.showToast?.(d.k ? 'Out cold' : 'Staggered · Hit again to put them down'); if (mine) this._seen(n, false); return; }
    if (!n) return; const crew = CREW.includes(n.role);
    if (!M || (n.owner != null ? n.owner === me : M.isHost)) { n.huntSpeed = 0; if (away) W?.slide(n, n.pos, away, d.k ? 0.25 : 0.4, () => n.root.position.copy(n.pos)); if (d.k) { n.stagger = 0; n.ko = true; n.down = FLOOR; n.waitTimer = FLOOR; n._leg = null; } else { n.stagger = REEL; n.waitTimer = Math.max(n.waitTimer || 0, REEL); } }
    if (mine) { if (d.k) L.goals.tally.floored++; L.hud?.showToast?.(d.k ? 'Out cold' : crew ? 'Staggered · Run, or hit again' : 'Staggered · Hit again to put them down'); this._seen(n, crew && !d.k); }
  }
  /** A blow is loud and rude, but nobody sends for a pistol over it. */
  _seen(n, known) {
    const L = this.L, H = L.heat; if (!H || H.chase && !H.chase.searching) return; const seen = (L.takedown?._witnesses(n || {}) || []).filter((w) => w !== n && w.remote == null), crew = seen.filter((w) => ['steward', 'officer', 'guard'].includes(w.role));
    if (known) H.remember(n); crew.slice(0, 2).forEach((w) => H.remember(w)); if (known) H.add(60); else if (crew.length) H.add(40); else if (seen.length) H.add(18);
  }

  // ---------------------------------------------------------------- what you are carrying
  card() {
    const L = this.L, G = L.gun, inside = L.takedown?.brig?.inside, hide = L.mode !== 'live' || !L.tools || L.tools.ui.hidden || !G || !!this.match?.pvp.dying; if (this.ui.hidden !== hide) this.ui.hidden = hide; if (hide) return;
    const key = [G.id, G.shotsLeft, G.on, inside].join(); if (key === this.drawn) return; this.drawn = key; this.ui.classList.toggle('up', G.on);
    const k = (id, what, hold) => '<span><kbd>' + (hold ? 'Hold ' : '') + keyFor(id) + '</kbd>' + what + '</span>', n = G.spec.shots, left = G.shotsLeft;
    this.ui.innerHTML = PISTOL + '<div class="n">' + G.spec.name + '<small>' + (inside ? 'TAKEN FROM YOU' : left ? G.on ? 'IN YOUR HAND' : 'IN YOUR POCKET' : 'EMPTY') + '</small></div><div class="s">' + Array.from({ length: n }, (_, i) => '<i class="' + (i < left && !inside ? '' : 'x') + '"></i>').join('') + '</div><div class="k">' + (inside ? '' : k('GunAim', 'Aim', 1)) + k('GunFire', G.on ? 'Fire' : 'Punch') + k('KeyE', 'Knife, up close', 1) + '</div>';
  }
  state() { return { swing: !!this.swing, daze: +this.daze.toFixed(2), landed: this.landed, refused: this.refused }; }
}
