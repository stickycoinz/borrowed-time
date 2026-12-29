// Borrowed Time · YOUR FISTS, and the card that says what you are carrying.
//
//   PUNCH    The fire button while the gun is away: a left, then a right, then a left. One staggers anybody, and whoever was chasing you with them.
//            Within eight seconds a guest goes down to two, one of the crew or another player to three.
//   MORE     Keep the button down for a heavy one; shove; swing a bottle or a tray (Moves.js).
//   GUARD    Hold it. Blows from in front do nothing, and nobody can put a knife in you from there; from behind they can. The third one in a row
//            knocks your hands down. Put them up just as the fist comes, and it is the other one who is thrown off balance.
//   STEP     Out of the way altogether, and what comes hits nothing (Ring.js has the footwork, your breath, and the view from the side).
//   CREW     Somebody you have hit, if you stay, squares up to you. The second blow is the last one that comes free: after it his hands are up.
//            He draws his fist back before he throws it. While his hands are up you cannot
//            get through: catch his fist, or hit him just after he has missed. Run while he is reeling and he only chases you.
//   In a match the page of the player who was hit decides whether they were (for a guest, the page that runs the ship), as with a knife (Force.js).
import { keyFor, onChange } from './Keys.js?v=20261223-wheel1';
import { THREE as T } from './three.js?v=20261223-wheel1';
import { Ring, COST } from './Ring.js?v=20261223-wheel1';
import { Company } from './Company.js?v=20261223-wheel1';
import { Moves, MOVE as MORE, WORD } from './Moves.js?v=20261223-wheel1';

const REACH = 1.7, LANDS = 0.27, NEARBY = 0.74, CLOSE = NEARBY, STOP = 0.07, SWING = 0.62, AGAIN = 0.5, KEEP = 8000, REEL = 4, FLOOR = 25, DAZE = 0.55, OUT = 4, CATCH = 350, HANDS = 3, CAUGHT = 1.5;
const MOVE = { Jab: { lands: 0.2, secs: 0.42, rest: 0.05, side: 'Left' }, Punch: { lands: LANDS, secs: SWING, rest: AGAIN - 0.3, side: 'Right' } };
const turnTo = (p, at) => { p.facing = p.modelSlot.rotation.y = Math.atan2(at.x - p.position.x, at.z - p.position.z); };
const CREW = ['steward', 'officer', 'guard', 'purser', 'waiter', 'cook', 'bartender', 'porter', 'sailor'];
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const PISTOL = '<svg viewBox="0 0 48 30"><path d="M3 7h33l4 3v5H25l-2 4h-7l-4 9H4l4-13H3z"/><path d="M17 19c0-2 1-4 3-4M7 11h20"/></svg>';

const THING = { bottle: '<svg viewBox="0 0 48 30"><path d="M3 10h20c5 0 7 3 11 3h10v4H34c-4 0-6 3-11 3H3zM9 10v10M38 13v4"/></svg>', tray: '<svg viewBox="0 0 48 30"><ellipse cx="24" cy="15" rx="17" ry="8"/><ellipse cx="24" cy="15" rx="12" ry="5"/><path d="M7 12c-4 0-4 6 0 6M41 12c4 0 4 6 0 6"/></svg>' };

export class Fists {
  constructor(L) {
    Object.assign(this, { L, swing: null, daze: 0, cool: 0, felt: new Map(), landed: [], refused: 0, up: 0, held: false, stopped: 0, foe: null }); this.ring = new Ring(this); this.company = new Company(this); this.moves = new Moves(this); this.fire = false;
    for (const t of ['keydown', 'keyup']) window.addEventListener(t, (e) => { if (e.code === 'GunFire') this.fire = t === 'keydown'; });
    const css = document.createElement('style'); css.textContent = '#arms{position:fixed;right:22px;bottom:112px;z-index:27;width:270px;box-sizing:border-box;padding:9px 12px;display:grid;grid-template-columns:44px 1fr auto;gap:4px 10px;align-items:center;pointer-events:none;border:1px solid #c9a35c66;border-radius:7px;background:linear-gradient(160deg,#0b1519e0,#0d1417c4);color:#f3ead6;font:600 15px/1.2 "Segoe UI",system-ui,sans-serif;transition:opacity .2s}#arms[hidden]{display:none}body.bt-take #arms{opacity:0}#arms svg{width:44px;height:28px;fill:none;stroke:#e5c98d;stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round}#arms .n{letter-spacing:.01em}#arms .n small{display:block;font-size:11px;font-weight:600;letter-spacing:.06em;color:#c9b88f}#arms .s{display:flex;gap:4px}#arms .s i{width:7px;height:15px;border-radius:3px 3px 1px 1px;background:#e8c66a}#arms .s i.x{background:none;box-shadow:inset 0 0 0 1px #e8c66a77}#arms .k{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:#ded7c6}#arms kbd{font:700 11px "Segoe UI",system-ui,sans-serif;color:#1a1408;background:#e8c66a;border-radius:3px;padding:1px 5px;margin-right:5px}#arms.up{border-color:#ffd890;box-shadow:0 0 0 1px #ffd89088}';
    document.head.append(css); this.ui = document.createElement('div'); this.ui.id = 'arms'; this.ui.hidden = true; this.ui.dataset.keys = '1'; document.body.append(this.ui); onChange(() => { this.drawn = ''; });
  }
  get p() { return this.L.player; }
  get match() { const M = this.L.match; return M?.on ? M : null; }
  reset() { this.company.reset(); this.moves.reset(); this.ring.reset(); this.L.blows?.reset(); this._quit(); this.up = this.stopped = 0; this.next = null; this.swing = null; this.daze = this.cool = 0; this.felt.clear(); this.drawn = ''; }

  // ---------------------------------------------------------------- the punch
  block() {
    const why = this.L.gun?.block(); if (why === 'They took your gun') return ''; return why || '';
  }
  press(code) {
    if (this.L.force?.wrench?.(code)) return true;
    if (code === 'Space') return this.ring.press();
    if (code === 'KeyX') return this._shove();
    if (code !== 'GunFire' || this.L.gun?.on) return false; if (this.swing || this.cool > 0 || this.daze > 0 || this.ring.step) { this.eager = performance.now(); return true; }   // a moment early: the next one follows on
    const why = this.block(); if (why) return true; if (this.ring.winded) { this.L.hud?.showToast?.('Out of breath'); return true; }
    if (this.moves.held) return this._begin(this.moves.held, this._find());
    const p = this.p, n = this._find(); this.ring.spend(COST.punch); if (n) this.ring.touch(n); if (n) p.facing = p.modelSlot.rotation.y = Math.atan2(n.pos.x - p.position.x, n.pos.z - p.position.z);
    const now = performance.now(), act = this.next && now - this.nextAt < 900 ? this.next : 'Jab'; this.next = act === 'Jab' ? 'Punch' : 'Jab'; this.nextAt = now + MOVE[act].secs * 1000; this.up = 0;
    this.swing = { t: 0, n, act, m: MOVE[act] }; this.L.blows?.punch(p.anim?.bt29, n?.bt29, MOVE[act].side); p.isCrouching = false; p.velocity?.set(0, 0, 0); p.anim?.bt29?.setAct(act, true); return true;
  }
  _shove() {
    if (this.L.gun?.on || this.swing || this.cool > 0 || this.daze > 0 || this.ring.step || this.block()) return !!this.ring.on; const n = this._find(); if (!n) return !!this.ring.on;
    if (this.ring.winded || this.ring.breath < 0.2) { this.L.hud?.showToast?.('Out of breath'); return true; } return this._begin('shove', n);
  }
  /** One of the four big ones (Moves.js). */
  _begin(move, n) {
    const p = this.p, m = MORE[move]; this.ring.spend(m.cost); if (n) { this.ring.touch(n); turnTo(p, n.pos); } this.next = null; this.up = 0; this.L.blows?.punch(null);
    this.swing = { t: 0, n, act: m.act, move, m }; p.isCrouching = false; p.velocity?.set(0, 0, 0); p.anim?.bt29?.setAct(m.act, true); return true;
  }
  /** KNOCK OUT on the wheel, face to face: one hard punch. '' when it can be done. */
  front(n) { const p = this.p; if (n.seated || n.remote == null && CREW.includes(n.role) || this.L.force?._behind(n)) return null; return flat(n.pos, p.position) > REACH ? 'MOVE CLOSER' : this.swing || this.daze > 0 || p.isSeated || p.isHiding || p.activeStair || p.inLift || this.moves.held ? 'HANDS FULL' : this.ring.winded ? 'CATCH YOUR BREATH' : ''; }
  smack(n) { this._begin('heavy', n); }
  /** Whoever is in front of you and near enough. */
  _find() {
    const p = this.p, fx = Math.sin(p.facing), fz = Math.cos(p.facing), chase = this.L.heat?.chase?.n, eyes = this.L.lens?.target(); let best = null, least = 1e9;
    for (const n of this.L.npcManager.npcs) {
      if (n.stashed || n.dead || n.down || n.taken || n.seated || !n.bt29 || n.deck !== p.currentDeck || n.flight || n.onStair) continue; const d = flat(n.pos, p.position); if (d > REACH || Math.abs(n.pos.y - p.position.y) > 0.8) continue;
      const on = ((n.pos.x - p.position.x) * fx + (n.pos.z - p.position.z) * fz) / (d || 1); if (on < (n === chase ? -0.2 : 0.45)) continue;
      const w = d - on * 0.6 - (n === chase ? 1 : 0) - (n === eyes ? 0.7 : 0) - (n === this.foe && performance.now() - this.foeAt < 4000 ? 1.4 : 0); if (w < least) { least = w; best = n; }
    }
    return best;
  }
  /** True: your legs are not yours this frame. */
  pre(dt, keys = {}) {
    this.ring.tick(dt, keys); this._hands(!!keys.Guard, keys);
    this.cool = Math.max(0, this.cool - dt); const p = this.p, A = p.anim?.bt29;
    if (this.L.match?.pvp?.dying) { p.velocity?.set(0, 0, 0); p.speed = 0; return true; }
    if (this.daze > 0 && !this.up) { this.daze -= dt; p.velocity?.set(0, 0, 0); p.speed = 0; const key = this.reel?.key || 'Stagger'; p.anim?.actBT29?.(dt, key); if (this.reel) { const r = this.reel, was = r.t; r.t += dt; this.moves.walk(p.position, p.facing, Moves.went(A, key, was, r.t) * r.far); } if (this.daze <= 0) { this.reel = null; A?.setAct(null); } return true; }
    this.reel = null;
    if (this.eager && !this.swing && this.cool <= 0 && !this.ring.step) { const late = performance.now() - this.eager; this.eager = 0; if (late < 450) this.press('GunFire'); }
    const s = this.swing; if (!s) return this.ring.walk(dt, keys);
    p.velocity?.set(0, 0, 0); p.speed = 0; const W = this.L.blows, n = s.n;
    if (s.stop > 0) { s.stop -= dt; return true; }   // the fist stays a moment where it landed
    if (!s.move && !s.hit && this.fire && s.t >= 0.14 && !this.ring.winded && this.ring.breath > 0.2) { this.ring.breath += COST.punch; return this._begin('heavy', n); }   // still down: he means it
    const was = s.t; s.t += dt; p.anim?.actBT29?.(dt, s.act); const at = s.m.lands, CLOSE = s.m.close || NEARBY;
    if (s.move && (s.hit || !n)) { const far = Moves.went(A, s.act, was, s.t); if (far < 0 || !n || n.down > 0 || flat(n.pos, p.position) - far > CLOSE - 0.1) this.moves.walk(p.position, p.facing, far); }
    // A step in, so the fist reaches: a blow thrown from arm's length and a half used to stop short of the face.
    if (n && !s.hit && (!s.move || s.t > at - 0.42)) { const d = flat(n.pos, p.position), far = Math.min(Math.max(0, d - CLOSE), 4.2 * dt), x = p.position.x + (n.pos.x - p.position.x) / (d || 1) * far, z = p.position.z + (n.pos.z - p.position.z) / (d || 1) * far; if (far > 0 && this.L.npcManager._free(x, p.position.y, z)) { p.position.x = x; p.position.z = z; } p.facing = p.modelSlot.rotation.y = Math.atan2(n.pos.x - p.position.x, n.pos.z - p.position.z); }
    if (W?.aim) W.aim.k = Math.max(0, s.t < at ? (s.t - at * 0.48) / (at * 0.52) : 1 - (s.t - at) / 0.16);
    if (!s.hit && s.t >= at) { s.hit = true; if (s.n && !s.n.down && flat(s.n.pos, p.position) < CLOSE + 0.45) { this._land(s.n, s.move); s.stop = STOP; } }
    if (s.t >= s.m.secs) { this.swing = null; W?.punch(null); this.cool = s.m.rest; A?.setAct(null); }
    return true;
  }
  // ---------------------------------------------------------------- your fists up
  get guarding() { return this.up > 0; }
  _hands(want, keys) {
    const L = this.L, p = this.p, can = want && !this.swing && !this.ring.step && !this.spent && !(this.daze > DAZE - 0.2) && L.mode === 'live' && !L.gun?.on && !p.isHiding && !p.isSeated && !p.inLift && !p.activeStair && !L.force?.busy && !L.isModalOpen?.() && !L.takedown?.struggle && !L.takedown?.brig?.inside && !this.match?.pvp.dying;
    if (!want) this.spent = false; if (!can) { this.up = 0; return; }
    if (!this.up) { this.up = performance.now(); const f0 = this._foe(); if (f0) this.ring.touch(f0); if (this.daze > 0) { this.daze = 0; p.anim?.bt29?.setAct(null); } } p.isCrouching = false; keys.ShiftLeft = keys.ShiftRight = false;
    if ((p.speed || 0) < 0.15) { const f = this._foe(); if (f) turnTo(p, f.pos); }
  }
  /** Whoever you ought to be facing. */
  _foe() { const p = this.p, near = (n) => n && !n.down && !n.dead && !n.stashed && n.deck === p.currentDeck && flat(n.pos, p.position) < 3; return near(this.ring?.on) ? this.ring.on : near(this.foe) ? this.foe : near(this.brawl?.n) ? this.brawl.n : near(this.L.heat?.chase?.n) ? this.L.heat.chase.n : null; }
  /** Would this one be stopped? Only from in front. */
  stops(from) { const p = this.p, d = flat(from, p.position) || 1; return this.up > 0 && ((from.x - p.position.x) * Math.sin(p.facing) + (from.z - p.position.z) * Math.cos(p.facing)) / d > 0.3; }
  /** A blow comes in. 0 it hurts, 1 it puts you down, 2 blocked, 3 caught, 4 you were not there. */
  _take(from, slow, move) {
    const now = performance.now(); if (this.ring.slip(slow)) return 4;
    const m = MORE[move];
    if (m && this.stops(from) && !(move === 'heavy' && now - this.up < CATCH)) { this.up = 0; this.spent = true; this.stopped = 0; this.L.hud?.showToast?.('Straight through your guard'); const n = m.w ? this._count('me') : 0; if (n >= 3) this.felt.delete('me'); return n >= 3 ? 1 : 0; }
    if (this.stops(from)) { if (now - this.up < CATCH) { this.stopped = 0; return 3; } if (now - (this.stoppedAt || 0) > KEEP) this.stopped = 0; this.stoppedAt = now; if (++this.stopped < HANDS) return 2; this.stopped = 0; this.up = 0; this.spent = true; this.L.hud?.showToast?.('Your guard is down · Let go of ' + keyFor('Guard') + ' and put it up again'); }
    if (m && !m.w) return 0; const n = this._count('me', m?.w); if (n >= 3) this.felt.delete('me'); return n >= 3 ? 1 : 0;
  }
  /** What the tag over his head says. */
  get sign() { return this.signOf(this.brawl); }
  signOf(b) { return b.n.stagger > 0 ? 'REELING · HIT AGAIN OR RUN' : b.at === 'draw' ? 'ABOUT TO SWING' : b.at === 'throw' ? 'SWINGING' : b.at === 'open' ? 'OPEN · HIT NOW' : 'FISTS UP'; }
  get hurt() { const now = performance.now(); return (this.felt.get('me') || []).filter((t) => now - t < KEEP).length; }

  // ---------------------------------------------------------------- one of the crew who has had enough of you
  fights(n) { return this.brawl?.n === n; }
  _quit() { const b = this.brawl; if (b) { b.n.squared = b.n.jab = false; b.n.swing = 0; } this.brawl = null; }
  _brawl(dt) {
    const b = this.brawl, L = this.L, p = this.p, n = b.n, W = L.blows, c = L.heat?.chase, me = this.match?.me;
    b.t += dt; const mine = !this.match || n.owner === me, near = flat(n.pos, p.position);
    if (n.down > 0 || n.dead || n.stashed || L.takedown?.struggle || L.takedown?.brig?.inside || L.mode !== 'live' || this.match?.pvp.dying || p.isHiding || p.activeStair || n.flight || n.deck !== p.currentDeck || near > 7 || b.t > 25 || !mine && b.t > 2 || c && c.n !== n || !c && b.t > 2) return this._quit();
    if (!mine || L.force?.busy) return;
    if (!b.begun) { b.begun = true; if (this.match && b.t < 1.5) n.stagger = Math.max(n.stagger || 0, (b.reel || REEL) - b.t); }   // he was reeling on the host's page; now he is on yours
    this.bout(dt, b, near);
  }
  /** One of them, a blow at a time: he waits, draws his fist back, throws it, and is open for a moment. */
  bout(dt, b, near) {
    const L = this.L, p = this.p, n = b.n; if (n.stagger > 0) { b.at = 'wait'; b.left = 0.45; n.squared = n.jab = false; n.swing = 0; if (n.stagger < REEL - 1.4 && !b.caught && near < 2.6) n.stagger = 0; return; }
    b.caught = false; b.left -= dt; const face = () => { if (b.at === 'throw' && this.ring.step) return; n.facing = n.model.rotation.y = Math.atan2(p.position.x - n.pos.x, p.position.z - n.pos.z); };
    if (near < 3) face(); n.squared = near < 3 && b.at !== 'open' && b.at !== 'throw';
    if (b.at === 'wait') { if (b.left <= 0 && near < 1.45 && this.company.may(b) && L.raid?.c?.sight(n.deck, { x: n.pos.x, y: n.pos.y + 1.3, z: n.pos.z }, { x: p.position.x, y: p.position.y + 1.3, z: p.position.z }, 0.02) === 1) { b.at = 'draw'; b.left = 0.5; b.jab = !b.jab && Math.random() < 0.4; } }
    else if (b.at === 'draw') { n.huntSpeed = 0; if (b.left <= 0) { b.at = 'throw'; b.done = false; b.m = b.jab ? MOVE.Jab : MOVE.Punch; b.left = b.m.secs; } }
    else if (b.at === 'throw') {
      const gone = b.m.secs - b.left; n.huntSpeed = 0; n.squared = false; if (b.jab) n.jab = true; else n.swing = 0.3;
      if (gone < b.m.lands && near > CLOSE && !this.ring.step) { const far = Math.min(near - CLOSE, 2.2 * dt), x = n.pos.x + Math.sin(n.facing) * far, z = n.pos.z + Math.cos(n.facing) * far; if (L.npcManager._free(x, n.pos.y, z)) { n.pos.x = x; n.pos.z = z; n.root.position.copy(n.pos); } }
      if (!b.done && gone >= b.m.lands) { b.done = true; b.miss = true; if (near < CLOSE + 0.45) b.miss = this._struck(n, b) === 4; else this.L.hud?.showToast?.('They missed · ' + keyFor('GunFire') + ' now'); }
      if (b.left <= 0) { n.jab = false; n.swing = 0; b.at = 'open'; b.left = b.miss ? 1.05 : 0.6; }
    } else if (b.left <= 0) { this.company.over(b); b.at = 'wait'; b.left = 0.5 + Math.random() * 0.8; }
  }
  /** His fist has reached you. */
  _struck(n, b) {
    const L = this.L, W = L.blows, p = this.p; if (L.force?.busy || L.boarding) return 0; this.foe = n; this.ring.touch(n); this.foeAt = performance.now(); const k = this._take(n.pos, 580); this.landed.push(['crew', 'me', k]);
    this._felt(n.bt29, n.pos, k); if (k === 3) { n.stagger = CAUGHT; n.jab = false; n.swing = 0; if (b) b.caught = true; W?.slide(n, n.pos, new T.Vector3(n.pos.x - p.position.x, 0, n.pos.z - p.position.z), 0.25, () => n.root.position.copy(n.pos)); } return k;
  }
  /** What it does to you, whoever threw it. */
  _felt(actor, from, k, move) {
    const L = this.L, W = L.blows, p = this.p, away = new T.Vector3(p.position.x - from.x, 0, p.position.z - from.z), A = p.anim?.bt29;
    if (k === 4) { this.cool = 0; this.next = 'Punch'; this.nextAt = performance.now() + 900; L.goals && (L.goals.tally.sidestepped = (L.goals.tally.sidestepped || 0) + 1); L.hud?.showToast?.('They missed · ' + keyFor('GunFire') + ' now'); return; }
    this.ring.mark('me', p.position, p.currentDeck); L.audio?.playKnockout?.(k >= 2 ? 0.45 : 1);
    if (k >= 2) { W?.jolt(k === 3 ? 0.4 : 0.8, -1); if (k === 2) { W?.slide('me', p.position, away, 0.14); if (A) W?.flinch(A, away, 0.22, 0.2); L.hud?.showToast?.('Blocked'); } else { this.cool = 0; this.next = 'Punch'; this.nextAt = performance.now() + 700; L.goals && (L.goals.tally.caughtFists = (L.goals.tally.caughtFists || 0) + 1); L.hud?.showToast?.('You caught it · ' + keyFor('GunFire') + ' now'); } return; }
    const m = MORE[move]; if (m && !k && A?.a[m.react] && ((from.x - p.position.x) * Math.sin(p.facing) + (from.z - p.position.z) * Math.cos(p.facing)) > 0) {   // thrown back, not only shaken
      this.swing = null; this.eager = 0; W?.punch(null); L.gun && (L.gun.on = false); turnTo(p, from); this.reel = { key: m.react, t: 0, far: m.far || 1 }; this.daze = m.daze; A.setAct(m.react, true); W?.jolt(m.w ? 1.9 : 1.1, -1); if (m.w) W?.flinch(A, away, 0.8, 1); L.hud?.showToast?.(m.w ? 'That one hurt · Get away from them' : 'They pushed you off'); return;
    }
    this.reel = null; this.swing = null; W?.punch(null); L.gun && (L.gun.on = false); if (A) this._thud(A, p.position, from, 1); W?.jolt(1.6, -1); W?.slide('me', p.position, away, 0.35);
    if (k) { this.daze = 0; if (L.force) L.force.out = { t: OUT }; L.hud?.showToast?.('You have been knocked down'); } else { this.daze = DAZE; A?.setAct('Stagger', true); L.hud?.showToast?.('Somebody hit you · Hold ' + keyFor('Guard') + ' to block, ' + keyFor('GunFire') + ' to hit back'); }
  }
  /** Every step, on every page: who has their fists up. */
  update(dt) {
    const L = this.L, W = L.blows, p = this.p; if (this.brawl) this._brawl(dt); this.company.tick(dt); this.moves.update(dt); if (!W) return;
    const R = this.ring, A = p.anim?.bt29; R.look(dt); R.crowd(dt); R.draw(keyFor); if (this.brawl) R.mark('me', p.position, p.currentDeck);
    if (A && (this.up || R.on)) {
      const free = !this.swing && this.daze <= 0 && !this.moves.held, turn = R.legs(A, p.modelSlot, p.facing, free ? p.velocity?.x || 0 : 0, free ? p.velocity?.z || 0 : 0, dt), s = R.step, e = s ? Math.sin(Math.PI * Math.min(1, s.t / 0.34)) : 0; this.low = (this.low ?? 1) + ((this.up ? 0 : 1) - (this.low ?? 1)) * Math.min(1, dt * 14);
      if (this.up || free) W.guard(A, { left: 1, right: 1, draw: 0, low: this.low, turn, tilt: s ? { f: Math.cos(s.way - p.facing) * e, l: Math.sin(s.way - p.facing) * e } : null });
    }
    for (const r of this.match?.rivals.values() || []) {   // the other players, the same way
      const n = r.n; if (!n?.bt29 || !(n.squared || n.ready) || n.act || n.down || n.stashed || n.taken) { if (n) n._was = null; continue; }
      const w = n._was ||= { x: n.pos.x, z: n.pos.z, vx: 0, vz: 0, low: 1 }, q = Math.min(1, dt * 12); w.vx += ((n.pos.x - w.x) / dt - w.vx) * q; w.vz += ((n.pos.z - w.z) / dt - w.vz) * q; w.x = n.pos.x; w.z = n.pos.z; w.low += ((n.squared ? 0 : 1) - w.low) * q;
      W.guard(n.bt29, { left: 1, right: 1, draw: 0, low: w.low, turn: R.legs(n.bt29, n.model, n.facing, w.vx, w.vz, dt), tilt: null });
    }
    R.settle();
    for (const n of L.npcManager?.npcs || []) if (n.squared && n.remote == null && n.bt29 && !n.down && !n.stashed && !n.taken) { const two = this.company.two, o = this.brawl?.n === n ? this.brawl : two?.n === n ? two : null, b = o?.at === 'draw' ? o : null; W.guard(n.bt29, { left: 1, right: 1, draw: b ? Math.min(1, (0.5 - b.left) / 0.22) : 0, low: o === two && o && this.company.turn !== o ? 0.7 : 0, turn: o?.turn || 0 }); }
  }
  _land(n, move) {
    const more = MORE[move];
    const M = this.match, d = { n: n.remote == null ? n.id : null, s: n.remote ?? null, ...(move && { m: move }) }, step = this.L.evening?.step;
    if (n.remote == null && (step?._protected(n) || step?.of(n)?.immune?.(n))) { this.L.hud?.showToast?.('Not this one'); return; }
    this.foe = n; this.foeAt = performance.now(); const back = ((this.p.position.x - n.pos.x) * Math.sin(n.facing) + (this.p.position.z - n.pos.z) * Math.cos(n.facing)) < 0.2 * flat(n.pos, this.p.position);
    if (n.remote == null && n.squared && !back && !more) { const dir = new T.Vector3(n.pos.x - this.p.position.x, 0, n.pos.z - this.p.position.z); this.L.blows?.flinch(n.bt29, dir, 0.2, 0.2); this.L.blows?.jolt(0.6, 1); this.L.audio?.playKnockout?.(0.45); this.landed.push(['me', 'n' + n.id, 2]); this.ring.spend(COST.blocked); this.ring.mark('n' + n.id, n.pos, n.deck); this.L.hud?.showToast?.('Blocked · Wait for the swing: catch it with ' + keyFor('Guard') + ', or hit after a miss'); return; }
    const stopped = n.remote != null && n.squared && !back && !more; this._thud(n.bt29, n.pos, this.p.position, stopped ? 0.25 : move === 'shove' ? 0.7 : more ? 1.15 : 1, stopped || move === 'shove'); this.L.audio?.playKnockout?.(stopped || move === 'shove' ? 0.45 : 1); this.L.blows?.jolt(more?.w ? 1.8 : 1, 1);
    if (!M) return this.hit(0, { ...d, ...this._sum(n, move) });
    if (n.remote != null) M.net.ev('v.fist', d, n.remote); else if (M.isHost) this._judge(M.me, d); else M.net.ev('v.fist', d, M.net.host);
  }
  /** The body of whoever was hit gives way. */
  _thud(actor, at, from, k, clean) {
    const W = this.L.blows; if (!W || !actor?.bones) return; const dir = new T.Vector3(at.x - from.x, 0, at.z - from.z); if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); dir.normalize();
    W.flinch(actor, dir, k, 1); if (clean) return; const face = W.face(actor).addScaledVector(dir, -0.12); W.puff(face, dir);
  }
  /** What that comes to, for one of the crowd: c blows so far, and k when they are out. */
  _sum(n, move) { const who = 'n' + n.id, m = MORE[move], w = m ? m.w : 1, c = this._count(who, w), k = m?.floors || w && c >= (CREW.includes(n.role) ? 3 : 2) ? 1 : 0; if (k) this.felt.delete(who); return { c, k }; }
  _count(who, w = 1) { const now = performance.now(), list = (this.felt.get(who) || []).filter((t) => now - t < KEEP); for (let i = 0; i < w; i++) list.push(now); this.felt.set(who, list); return list.length; }

  // ---------------------------------------------------------------- on every page
  heard(from, k, d) {
    const M = this.match; if (!M || !d) return; if (k === 'v.fist') return this._judge(from, d);
    if (k === 'p.fist' && (d.s != null ? d.s === from : from === M.net.host)) { this.hit(d.by, d); if (d.s != null && d.k === 1) M.pvp.deals.stopped(d.s, d.by); }
  }
  _judge(from, d) {
    const M = this.match, L = this.L, now = performance.now(), r = M.rivals.get(from), tally = (this.tally ||= new Map()), no = () => { this.refused++; };
    if (from !== M.me && (!r || r.dead || r.done || r.left || now - (tally.get(from) || -1e9) < 330)) return no(); tally.set(from, now); const move = MORE[d.m] ? d.m : undefined; if (WORD[move] && this.moves.holds.get(from) !== move) return no();   // nobody hits with a bottle they have not got
    if (d.s != null) {
      if (d.s !== M.me || M.pvp.finished || M.pvp.dying || M.pvp.safe || L.mode !== 'live' || L.boarding || this.p.isHiding || this.p.activeStair || this.p.inLift || L.force?.busy || !M.pvp.reachable(from)) return no();
      let k = this._take(r?.n.pos || this.p.position, undefined, move); if (!k && M.pvp.deals.stuns(from, move)) { k = 1; this.felt.delete('me'); }   // I was after them, and they saw me first (Contracts.js)
      M.net.ev('p.fist', { s: M.me, by: from, k, m: move });
    } else {
      const n = M.world.npc(d.n); if (!n || n.dead || n.down || n.stashed || n.taken || n.flight || L.evening?.step.of(n)?.immune?.(n)) return no(); if (from !== M.me && !M.world.near(r, n)) return no();
      M.net.ev('p.fist', { n: d.n, by: from, m: move, ...this._sum(n, move) });
    }
  }
  hit(by, d) {
    const L = this.L, M = this.match, me = M ? M.me : 0, mine = by === me, p = this.p; this.landed.push([by, d.s != null ? 's' + d.s : 'n' + d.n, d.k]);
    const n = d.s != null ? M?.rivals.get(d.s)?.n : M ? M.world.npc(d.n) : L.npcManager.npcs.find((q) => q.id === d.n), at = d.s === me && M ? p.position : n?.pos;
    const more = MORE[d.m]; if (at) this.ring.mark(d.s != null ? 's' + d.s : 'n' + d.n, at, d.s === me && M ? p.currentDeck : n.deck);
    const from = mine ? p.position : M?.rivals.get(by)?.n.pos; if (!mine && d.k !== 4 && from && at && !(d.s === me && M) && (d.s === me || n?.deck === p.currentDeck && flat(at, p.position) < 25)) this._thud(d.s === me ? p.anim?.bt29 : n?.bt29, at, from, d.k >= 2 ? 0.25 : 1, d.k >= 2);
    const W = this.L.blows, away = from && at && new T.Vector3(at.x - from.x, 0, at.z - from.z);
    if (WORD[d.m] && d.k !== 4 && away && at) { const A = d.s === me && M ? p.anim?.bt29 : n?.bt29; this.moves.used(by, d.m, A?.bones && W ? W.face(A) : null, away.clone().normalize()); }
    const thrown = more && d.s == null && n && from && d.k !== 4 && this.moves.struck(n, d.m, from, d.k);
    if (at && !mine && d.k !== 4 && !(d.s === me && M) && (d.s === me || n?.deck === p.currentDeck && flat(at, p.position) < 9)) L.audio?.playKnockout?.(d.k >= 2 ? 0.45 : 1);
    if (d.s === me && M) {
      this.foe = M.rivals.get(by)?.n; this.foeAt = performance.now(); this.ring.touch(this.foe); this._felt(null, from || p.position, d.k, d.m); return;
    }
    if (d.s != null && d.k >= 2) { if (mine) { if (d.k === 4) { this.cool = 0.6; L.hud?.showToast?.('They stepped out of the way'); return; } if (d.k === 2) this.ring.spend(COST.blocked); if (d.k === 3) { this.swing = null; W?.punch(null); this.daze = 0.95; p.anim?.bt29?.setAct('Stagger', true); W?.jolt(1.2, 1); } L.hud?.showToast?.(d.k === 3 ? 'They caught your fist · You are off balance' : 'Blocked · Get behind them, or keep hitting'); this._seen(n, false); } return; }
    if (d.s != null) { if (mine && d.k) L.goals.tally.floored++; if (mine) L.hud?.showToast?.(d.k ? 'Out cold' : d.m === 'shove' ? 'Now run' : 'Staggered · Hit again to put them down'); if (mine) this._seen(n, false); return; }
    if (!n) return; const crew = CREW.includes(n.role); if (d.k) n.flooredTill = performance.now() + FLOOR * 1000;   // whoever moves him next keeps him there (Match.js, _wake)
    if (!M || (n.owner != null ? n.owner === me : M.isHost)) { n.huntSpeed = 0; if (away && !(thrown && !d.k)) W?.slide(n, n.pos, away, d.k ? 0.25 : 0.4, () => n.root.position.copy(n.pos)); if (d.k) { n.stagger = 0; n.ko = true; n.down = FLOOR; n.waitTimer = FLOOR; n._leg = null; } else { n.stagger = more ? more.reel : crew && d.c >= 2 ? 0.3 : REEL; n.waitTimer = Math.max(n.waitTimer || 0, REEL); } }
    const helper = this.company.two?.n === n; if (mine && crew && !d.k && !helper) this.brawl = this.brawl?.n === n ? this.brawl : (this._quit(), { n, t: 0, at: 'wait', left: 0.4 }); if (mine && this.brawl?.n === n) this.brawl.t = 0; if (mine && more && !d.k) for (const b of [this.brawl, this.company.two]) if (b?.n === n) { b.caught = true; b.reel = more.reel; }   // he takes his time getting over that
    if (mine) { if (d.k) L.goals.tally.floored++; L.hud?.showToast?.(d.k ? 'Out cold' : d.m === 'shove' ? 'Now run' : crew ? 'Staggered · Run, or hit again' : 'Staggered · Hit again to put them down'); this._seen(n, crew && !d.k); }
    if (mine && crew && !d.k && !helper && L.heat && L.heat.chase?.n !== n && !M?.theirs(n)) { if (L.heat.chase) L.heat._release(); L.heat._start(n); }   // it is him you have to deal with
  }
  /** A blow is loud and rude, but nobody sends for a pistol over it. */
  _seen(n, known) {
    const L = this.L, H = L.heat; if (!H) return; const seen = (L.takedown?._witnesses(n || {}) || []).filter((w) => w !== n && w.remote == null); this.company.saw(seen); if (H.chase && !H.chase.searching) return; const crew = seen.filter((w) => ['steward', 'officer', 'guard'].includes(w.role));
    if (known) H.remember(n); crew.slice(0, 2).forEach((w) => H.remember(w)); if (known) H.add(60); else if (crew.length) H.add(40); else if (seen.length) H.add(18);
  }

  // ---------------------------------------------------------------- what you are carrying
  card() {
    const L = this.L, G = L.gun, inside = L.takedown?.brig?.inside, hide = L.mode !== 'live' || !L.tools || L.tools.ui.hidden || !G || !!this.match?.pvp.dying; if (this.ui.hidden !== hide) this.ui.hidden = hide; if (hide) return;
    const hurt = this.hurt, held = this.moves.held, key = [G.id, G.shotsLeft, G.on, inside, hurt, held].join(); if (key === this.drawn) return; this.drawn = key; this.ui.classList.toggle('up', G.on || !!held);
    const k = (id, what, hold) => '<span><kbd>' + (hold ? 'Hold ' : '') + keyFor(id) + '</kbd>' + what + '</span>', n = G.total, left = G.shotsLeft;
    if (held) { this.ui.innerHTML = THING[held] + '<div class="n">' + (held === 'tray' ? 'Silver tray' : 'Champagne bottle') + '<small>IN YOUR HAND' + (held === 'tray' ? 'S' : '') + '</small></div><div></div><div class="k">' + k('GunFire', 'Swing it, once') + k('KeyX', 'Shove') + k('GunAim', 'Put it down, draw your gun', 1) + '</div>'; return; }
    this.ui.innerHTML = PISTOL + '<div class="n">' + G.spec.name + '<small>' + (inside ? 'TAKEN FROM YOU' : left ? G.on ? 'IN YOUR HAND' : 'IN YOUR POCKET' : 'EMPTY') + '</small></div><div class="s">' + Array.from({ length: n }, (_, i) => '<i class="' + (i < left && !inside ? '' : 'x') + '"></i>').join('') + '</div><div class="k">' + (inside ? '' : k('GunAim', 'Aim', 1)) + k('GunFire', G.on ? 'Fire' : 'Punch, hold for a heavy one') + (G.on ? '' : k('KeyX', 'Shove') + k('Guard', 'Block', 1)) + k('KeyE', 'Knife, up close', 1) + '</div>' + (hurt ? '<div class="k" style="color:#f0b9a0">Hurt · ' + (hurt > 1 ? 'One more blow and you are down' : 'Two more blows and you are down') + '</div>' : '');
  }
  state() { return { swing: !!this.swing, daze: +this.daze.toFixed(2), up: !!this.up, hurt: this.hurt, brawl: this.brawl && { n: this.brawl.n.id, at: this.brawl.at, t: +this.brawl.t.toFixed(1) }, landed: this.landed, refused: this.refused }; }
}
