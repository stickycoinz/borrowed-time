// Borrowed Time · WHO ELSE COMES INTO A FIGHT.
//
//   HELP      A second one of the crew who sees his friend in trouble comes and squares up beside him. Never more than two at once,
//             and they take it in turns: while one draws his fist back the other waits, so there is always somebody to answer.
//   RUNNER    A guest who saw it goes for the nearest of the crew who did not. Stop them, or be somewhere else when he comes.
//   In a match the page of whoever is fighting moves both, as it moves anybody who is chasing them (Match.js, _wants).
import { sees, walk } from './Social.js?v=20261223-wheel1';
import { THREE as T } from './three.js?v=20261223-wheel1';

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const SEES = 12, GONE = 7, NEAR = 0.95, OFF = 1.85, AROUND = 1.1, BREATHER = 7, RUN = 3.3, TOLD = 1.6, GIVE_UP = 25, EVERY = 40;
const AID = ['Hold on, I am coming!', 'Two of us now. Your choice.', 'Get away from him!'], TELL = ['There is a fight! Come quickly!', 'They are killing each other in there!', 'Somebody has gone mad! Come and see!'];
const pin = () => { const d = document.createElement('div'); d.className = 'ls-world-pin mark hunt'; d.hidden = true; d.innerHTML = '<span class="ls-pin-diamond">◆</span><span class="ls-pin-label"></span>'; document.body.append(d); return d; };

export class Company {
  constructor(F) { Object.assign(this, { F, L: F.L, two: null, run: null, turn: null, since: 0, rest: 0, next: 0, top: 138, pinTwo: pin(), pinRun: pin() }); }
  /** Everybody this page has to move for it. */
  get people() { const o = []; if (this.two) o.push(this.two.n); if (this.run) o.push(this.run.n); return o; }
  reset() { this._leave(); this._stop(); this.since = this.rest = this.next = 0; this.turn = null; }

  // ---------------------------------------------------------------- the second man
  /** Which of them you should have your eyes on. */
  get facing() { const b = this.two, F = this.F; if (b && (b.at === 'draw' || b.at === 'throw' || F.foe === b.n && performance.now() - F.foeAt < 2500)) return b.n; return F.brawl?.n || null; }
  /** Is it his turn to swing? */
  may(b) { const o = b === this.two ? this.F.brawl : this.two; if (!o || o.at === 'come' || o.n.stagger > 0) return true; if (o.at === 'draw' || o.at === 'throw') return false;
    return b === this.two ? this.turn === b && !!b.set : this.turn !== o || performance.now() - this.turnAt > 2400; }   // a friend who cannot get at you does not hold him up for ever
  over(b) { this.turn = b === this.two ? this.F.brawl : this.two; this.turnAt = performance.now(); }
  join(n) {
    const L = this.L, H = L.heat; if (this.two || !n) return; this.two = { n, home: H.pursuit.take(n), at: 'come', left: 0.5, t: 0, side: 1, route: [], hop: 0 }; n.isStaticCrowd = true;
    H.remember(n); H._say(n, AID); L.hud?.showToast?.(n.name + ' is coming to help');
  }
  _leave() { const b = this.two; if (!b) return; const n = b.n; n.squared = n.jab = false; n.swing = 0; n.huntSpeed = 0; if (n.bt29) n.bt29.back = false; this.two = null; this.pinTwo.hidden = true; this.L.heat?.pursuit.dismiss(b.home); }
  _help(dt) {
    const F = this.F, L = this.L, H = L.heat, p = L.player, lead = F.brawl, b = this.two; this.rest = Math.max(0, this.rest - dt);
    if (!b) {
      if (!lead) { this.since = 0; return; } this.since += dt; if (this.since < 2.2 || this.rest || (this.look = (this.look || 0) - dt) > 0) return; this.look = 0.4;
      this.join(L.npcManager.npcs.filter((n) => n !== lead.n && n !== H.chase?.n && H._able(n) && !n.post && !n.squared && flat(n.pos, p.position) < SEES && sees(L.raid, n, SEES)).sort((u, w) => flat(u.pos, p.position) - flat(w.pos, p.position))[0]); return;
    }
    const n = b.n, near = flat(n.pos, p.position); b.t += dt;
    if (n.down > 0 || n.dead || n.stashed) { this.rest = BREATHER; return this._leave(); }
    if (L.mode !== 'live' || L.takedown?.struggle || L.takedown?.brig?.inside || L.match?.pvp?.dying || p.isHiding || p.activeStair || p.inLift || n.deck !== p.currentDeck || L.match?.theirs(n) || b.at !== 'come' && near > GONE || b.t > 60) return this._leave();
    if (!lead) {   // his friend is down: it is between the two of you now
      const c = H.chase; if (c && !(c.n.down > 0)) return this._leave(); if (c) H._release(); this._leave(); this.rest = BREATHER; H.value = Math.max(H.value, 60); H._start(n); F.brawl = { n, t: 0, at: 'wait', left: 0.8 }; return;
    }
    if (L.force?.busy) return; if (n.stagger > 0) { F.bout(dt, b, near); return; }
    // Beside his friend, on the side away from the camera, a step further off until it is his turn.
    const eye = L.tpCam?.camera?.position || p.position, mine = this.turn === b && lead.at !== 'draw' && lead.at !== 'throw', y = Math.atan2(eye.x - p.position.x, eye.z - p.position.z), at = Math.atan2(lead.n.pos.x - p.position.x, lead.n.pos.z - p.position.z), to = (s) => at + s * AROUND; if (b.at === 'come' && near > 3 || Math.cos(to(b.side) - y) > 0.6) b.side = Math.cos(to(1) - y) < Math.cos(to(-1) - y) ? 1 : -1;
    const far = b.at === 'come' || !mine ? OFF : NEAR, want = new T.Vector3(p.position.x + Math.sin(to(b.side)) * far, n.pos.y, p.position.z + Math.cos(to(b.side)) * far), x = n.pos.x, z = n.pos.z;
    // From the near side he goes round behind his friend, never between the two of you and never across the picture.
    const lies = wrap(Math.atan2(n.pos.x - p.position.x, n.pos.z - p.position.z) - at) * b.side; if (lies < 0.3 || lies > 2.4) { const o = at + b.side * (lies < -0.12 || lies > 2.4 ? 0.1 : 1.1); want.set(lead.n.pos.x + Math.sin(o) * 1.1, n.pos.y, lead.n.pos.z + Math.cos(o) * 1.1); } b.set = lies > 0.45 && lies < 1.9 && near < 1.3; const busy = b.at === 'draw' || b.at === 'throw' || b.at === 'open'; let turn = 0;
    if (!busy) {
      if (b.at === 'come' && near > 3) {
        if ((b.hop -= dt) <= 0) { b.route = L.raid.path(n.pos, p.position, n.deck); b.hop = 0.5; } while (b.route.length && flat(b.route[0], n.pos) < 0.3) b.route.shift(); walk(L.raid, n, b.route[0] || want, dt, RUN); L.interaction?.npcTouchNearbyDoors?.(n.deck, n.pos.x, n.pos.z); if (b.t > 12) this._leave(); return;
      }
      if (b.at === 'come') { b.at = 'wait'; b.left = 0.7; this.turn = lead; this.turnAt = performance.now(); }
      if (flat(want, n.pos) > 0.16) walk(L.raid, n, want, dt, mine ? 2.1 : 1.5); else n.huntSpeed = 0; n.root.position.copy(n.pos);
      const f = Math.atan2(p.position.x - n.pos.x, p.position.z - n.pos.z); n.facing = f; turn = F.ring.legs(n.bt29, n.model, f, (n.pos.x - x) / dt, (n.pos.z - z) / dt, dt);
    }
    b.turn = turn; F.bout(dt, b, near);
  }

  // ---------------------------------------------------------------- the one who goes for help
  /** Somebody was hit, and these saw it. */
  saw(seen) {
    const L = this.L, H = L.heat, now = performance.now(), F = this.F; if (this.run || now < this.next || !H || L.takedown?.brig?.inside || L.npcManager.evacuating) return;
    const n = seen.filter((w) => w.role === 'passenger' && w.bt29 && !L.match?.theirs(w) && F.ring._near(w, new Set([F.foe]), true)).sort((a, b) => flat(b.pos, L.player.position) - flat(a.pos, L.player.position))[0]; if (!n) return;
    const man = this._man(n); if (!man) return; this.next = now + EVERY * 1000; F.ring._free(n);
    this.run = { n, man, was: n.isStaticCrowd, t: -0.9, hop: 0, route: [], at: L.player.position.clone(), deck: L.player.currentDeck }; n.isStaticCrowd = true; n.huntSpeed = 0; L.hud?.showToast?.('A guest is running for help · Stop them, or be gone');
  }
  /** The nearest who is not near enough to have seen it already. */
  _man(n) { const H = this.L.heat, F = this.F; return this.L.npcManager.npcs.filter((o) => H._able(o) && !o.post && o !== H.chase?.n && o !== F.brawl?.n && o !== this.two?.n && flat(o.pos, n.pos) < 45 && flat(o.pos, this.L.player.position) > SEES - 2).sort((u, w) => flat(u.pos, n.pos) - flat(w.pos, n.pos))[0] || null; }
  _stop() { const r = this.run; if (!r) return; const n = r.n; this.run = null; this.pinRun.hidden = true; n.isStaticCrowd = r.was; n.huntSpeed = 0; n._leg = null; n.waitTimer = Math.max(n.waitTimer || 0, 5); }
  _runs(dt) {
    const r = this.run, L = this.L, H = L.heat; if (!r) return; const n = r.n, p = L.player; r.t += dt;
    if (n.down > 0 || n.dead || n.stashed || n.taken || n.paired || L.mode !== 'live' || L.match?.theirs(n) || r.t > GIVE_UP || L.npcManager.evacuating) { if (n.down > 0 || n.dead) L.hud?.showToast?.('They will not be telling anybody'); return this._stop(); }
    if (n.stagger > 0) { n.huntSpeed = 0; return; } if (r.t < 0) { n.facing = n.model.rotation.y = Math.atan2(r.at.x - n.pos.x, r.at.z - n.pos.z); return; }
    const m = r.man; if (m.down > 0 || m.dead || m.stashed || m.deck !== n.deck || !m.visible) { r.man = this._man(n); if (!r.man) return this._stop(); r.hop = 0; return; }
    if (flat(m.pos, n.pos) < TOLD) {
      n.facing = n.model.rotation.y = Math.atan2(m.pos.x - n.pos.x, m.pos.z - n.pos.z); H._say(n, TELL); this._stop(); if (p.currentDeck !== r.deck || !H._able(m)) return;
      if (this.F.brawl) { if (this.two) H.remember(m); else this.join(m); } else if (!H.chase && !H.cry && !L.takedown?.struggle) H._start(m, r.at); else H.remember(m); return;
    }
    if ((r.hop -= dt) <= 0) { r.route = L.raid.path(n.pos, m.pos, n.deck); r.hop = 0.6; } while (r.route.length && flat(r.route[0], n.pos) < 0.3) r.route.shift();
    walk(L.raid, n, r.route[0] || m.pos, dt, RUN); L.interaction?.npcTouchNearbyDoors?.(n.deck, n.pos.x, n.pos.z);
  }

  tick(dt) {
    const H = this.L.heat; if (H && !H.fistsKnow) { const hunt = H._hunt, F = this.F; H.fistsKnow = true; H._hunt = function (t) { const c = hunt.call(this, t), k = this.chase; if (k && F.fights(k.n)) k.grab = 0; return c; }; }   // he wants to hit you back, not take your arm
    // In a match the last word from the page that had him before can say he is free to stroll: he is not, while this page moves him.
    if (this.L.match) for (const n of [this.L.heat?.chase?.n, ...this.people]) if (n && !this.L.match.theirs(n) && !n.puppet) n.isStaticCrowd = true;
    if (this.F.ring.on && (this.meas = (this.meas || 0) - dt) <= 0) { this.meas = 0.25; this.top = Math.max(138, (document.getElementById('arToast')?.getBoundingClientRect().bottom || 0) + 46); }   // names stay below whatever is being said
    this._help(dt); this._runs(dt);
  }
  /** The names over their heads, once everybody has stopped moving for this frame. */
  late() {
    const L = this.L, F = this.F, b = this.two, r = this.run, H = L.heat, put = (d, n, s) => { if (!n) { d.hidden = true; return; } if (d.lastChild.textContent !== s) d.lastChild.textContent = s; L._placePin(d, n.pos, 2.15, true, n.deck); };
    if (H?.chase && F.fights(H.chase.n) && !H.pin.hidden) put(H.pin, H.chase.n, H.chase.n.name + ' · ' + F.sign);
    put(this.pinTwo, b?.n, b && b.n.name + ' · ' + (b.at === 'come' ? 'COMING TO HELP' : F.signOf(b))); put(this.pinRun, r && r.t > -0.6 ? r.n : null, 'RUNNING FOR HELP'); this._apart();
  }
  /** Two names, one above the other rather than one on top of the other. */
  _apart() { const seen = []; for (const d of [this.L.heat?.pin, this.pinTwo, this.pinRun]) { if (!d || d.hidden) continue; let y = parseFloat(d.style.top); const x = parseFloat(d.style.left); for (const o of seen) if (Math.abs(o.x - x) < 230 && Math.abs(o.y - y) < 34) y = o.y + 36; d.style.top = y.toFixed(1) + 'px'; seen.push({ x, y }); } }
  state() { return { two: this.two && { n: this.two.n.id, at: this.two.at, t: +this.two.t.toFixed(1) }, turn: this.turn?.n?.id ?? null, run: this.run && { n: this.run.n.id, man: this.run.man.id, t: +this.run.t.toFixed(1) } }; }
}
