// Borrowed Time · Living Ship: blend in, follow a guest, sit down at a table.
//
// These came from Classic Raid (Raid.js / Crossing.js, hold SPACE / B / L) and were lost when the game went to
// one mode. Classic pinned them to three staged tables and three standing groups; here they work on the live
// crowd.
//
//   Blend in   Walk slowly (hold SPACE) into two or more guests. After ~0.8 s you are blended: guests stop
//              counting as witnesses and heat cools as if hidden (Heat.js). Running or leaving the crowd ends it.
//   Follow     B beside a walking guest: you fall in a step behind them and walk their route. B or any move key
//              leaves. Counts as blended.
//   Sit down   L by a free chair at a table where guests are seated: you sit with them. L or any move key stands.
//              Counts as blended. Each voyage seats a few diners in the D saloon so there is a table to join;
//              they get up and leave when the alarm sounds.
import { sees } from './Social.js?v=20261223-wheel1';
import { seated as clubSeated } from './Salon.js?v=20261223-wheel1';
import { sit } from './Sit.js?v=20261223-wheel1';
import { FAIR } from './Place.js?v=20261223-wheel1';

const CREW = ['steward', 'officer', 'guard'];
const JOIN_SEC = 0.8;
const CROWD_IN = 2.4, CROWD_OUT = 2.9;
const DINER_TABLES = ['D.saloon.t02', 'D.saloon.t05', 'D.saloon.t08', 'D.saloon.t11'];
const SIT_ROOMS = FAIR ? ['Fair.cafe', 'Fair.vienna', 'Englewood.restaurant'] : ['D.saloon', 'A.palm'];
const SIT_WHERE = FAIR ? 'the café, Old Vienna' : 'D saloon, Palm Court';
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'];

export class Mingle {
  constructor(L) {
    this.L = L;
    this.mode = null;          // null | 'blend' | 'follow' | 'sit'
    this.join = 0;
    this.prev = {};
    this.diners = [];
    this.released = false;
    this.time = 0;
    this.pending = new Set();   // B / L taps latched on keydown, so a quick tap between frames still counts
    this.tip = document.createElement('div');
    this.tip.id = 'mingleTip';
    this.tip.hidden = true;
    document.body.append(this.tip);
  }

  get blended() { return !!this.mode; }

  /** Keydown hook (LivingSlice.handleKeyDown). The club keeps its own L inside the Meridian Club. */
  press(code) {
    if (code !== 'KeyB' && code !== 'KeyL') return false;
    if (this.L.player.currentRoom?.id === 'A.club' && !this.mode) return false;
    this.pending.add(code);
    return true;
  }

  // ---------------------------------------------------------------- voyage setup
  newVoyage() {
    this.leave(true);
    this._restoreDiners();
    this.released = false;
    this._seatDiners();
  }

  _restoreDiners() {
    for (const d of this.diners) {
      const n = d.n;
      Object.assign(n, { seated: false, isStaticCrowd: d.isStaticCrowd, deck: d.deck, facing: d.facing, stopIdx: n.routine?.[d.stopIdx] ? d.stopIdx : 0, waitTimer: 0, _leg: null });   // walks are traded between voyages (Tale.js)
      n.pos.copy(d.pos);
      n.root.position.copy(n.pos);
      n.model.rotation.y = n.facing;
    }
    this.diners = [];
  }

  _seatDiners() {
    const L = this.L, seats = L.shipLoader.data.markers.filter((m) => m.kind === 'seat');
    const busy = new Set(Object.values(L.cast || {}).flat().filter(Boolean));
    (L.cast?.holders || []).forEach((n) => busy.add(n));
    if (L.raid?.quarry) busy.add(L.raid.quarry);
    const pool = (L.npcManager?.npcs || []).filter((n) => n.deck === 'D' && n.role === 'passenger' && n.id >= 13 &&
      !n.isStaticCrowd && !n.seated && !n.transit && !n.casinoGuest && !busy.has(n));
    // In a match somebody at these tables looks like each player, so one of them who sits down is not the only one of their kind.
    const first = []; if (L.match?.dealt || L.match?.on) for (const deck of ['Boat', 'E', 'A', 'C', 'B', 'D']) for (const n of L.npcManager.npcs) if (n.twinOf != null && n.deck === deck && !n.isStaticCrowd && !n.seated && !n.transit && !n.casinoGuest && !n.cabinGuest && !busy.has(n) && !L.match._part?.(n) && !first.some((o) => o.twinOf === n.twinOf)) first.push(n);
    for (const g of DINER_TABLES) {
      const chairs = seats.filter((m) => m.group === g);
      if (chairs.length < 4) continue;
      const c = chairs.reduce((s, m) => [s[0] + m.pos[0] / chairs.length, s[1] + m.pos[2] / chairs.length], [0, 0]);
      pool.sort((a, b) => Math.hypot(a.pos.x - c[0], a.pos.z - c[1]) - Math.hypot(b.pos.x - c[0], b.pos.z - c[1]));
      for (const m of [chairs[0], chairs[2]]) {
        const n = first.shift() || pool.shift(); if (pool.includes(n)) pool.splice(pool.indexOf(n), 1);
        if (!n) return;
        this.diners.push({ n, pos: n.pos.clone(), deck: n.deck, facing: n.facing, stopIdx: n.stopIdx, isStaticCrowd: n.isStaticCrowd, seat: m });
        n.deck = m.deck;
        n.pos.set(m.pos[0], m.pos[1], m.pos[2]);
        n.root.position.copy(n.pos);
        n.facing = (m.heading || 0) + Math.PI;   // seat markers point out of the chair's back; people face the table
        n.model.rotation.y = n.facing;
        n.seated = true;
        n.isStaticCrowd = true;
        if (n.bt29) { n.bt29.seatStyle = null; n.bt29.seatHip = null; }   // NPCManager re-measures the chair
      }
    }
  }

  // Called every live frame before the evacuation starts: diners get up at the alarm and go with everyone else.
  update(boatsOpen) {
    const L = this.L;
    if (!this.released && L.run.clockSec >= boatsOpen) {
      this.released = true;
      for (const d of this.diners) { d.n.seated = false; d.n.isStaticCrowd = d.isStaticCrowd; }
    }
  }

  // ---------------------------------------------------------------- player
  leave(quiet = false, msg = '') {
    const p = this.L.player;
    if (this.mode === 'sit' && this.seat) {
      p.position.copy(this.returnTo);
      p.modelSlot.rotation.y = p.facing = this.oldFacing;
      p.isSeated = p.isCrouching = false;
      p.anim.mixer?.update(0);
    }
    if (this.mode === 'follow') p.autoSpeed = 0;
    const was = this.mode;
    this.mode = null; this.seat = null; this.leader = null; this.join = 0; this._lostT = 0;
    if (this.L.raid && !clubSeated()) this.L.raid.blending = false;
    if (was && !quiet && msg) this.L.hud?.showToast?.(msg);
  }

  _blocked() {
    const L = this.L, c = L.heat?.chase;
    if (c && c.n && L.raid && sees(L.raid, c.n, 11)) { L.hud?.showToast?.(`${c.n.name} is watching you · Break their line of sight first`); return true; }
    return false;
  }

  _crowd(r) {
    const p = this.L.player;
    return (this.L.npcManager?.npcs || []).filter((n) => n.visible && !n.down && !n.flight && !n.aboard && n.role === 'passenger' &&
      n.deck === p.currentDeck && Math.abs(n.pos.y - p.position.y) < 1.2 && n.pos.distanceTo(p.position) < r);
  }

  _nearLeader() {
    const p = this.L.player;
    let best = null, bd = 3.5;
    for (const n of this._crowd(3.5)) {
      if (n.seated || n.isStaticCrowd || !n.routine?.length || n.routine.length < 2) continue;
      const d = n.pos.distanceTo(p.position);
      if (d < bd) { best = n; bd = d; }
    }
    return best;
  }

  _nearSeat() {
    const L = this.L, p = L.player, npcs = L.npcManager?.npcs || [];
    let best = null, bd = 1.7;
    for (const m of L.shipLoader.data.markers) {
      if (m.kind !== 'seat' || m.deck !== p.currentDeck || !SIT_ROOMS.includes(m.room)) continue;
      const d = Math.hypot(m.pos[0] - p.position.x, m.pos[2] - p.position.z);
      if (d >= bd || Math.abs(m.pos[1] - p.position.y) > 1.2) continue;
      if (npcs.some((n) => n.visible && Math.hypot(n.pos.x - m.pos[0], n.pos.z - m.pos[2]) < 0.45)) continue;   // taken
      const table = L.shipLoader.data.markers.filter((o) => o.kind === 'seat' && o.group === m.group);
      const company = npcs.some((n) => n.seated && !n.down && table.some((o) => Math.hypot(n.pos.x - o.pos[0], n.pos.z - o.pos[2]) < 0.45));
      if (!company) continue;
      best = m; bd = d;
    }
    return best;
  }

  /** In a match: ask the page that runs the ship for a double or two beside you (Knots.js). */
  _company(dt, every) {
    const m = this.L.match, p = this.L.player, how = this.mode === 'sit' ? 1 : this.mode ? 0 : 2; if (how !== this.mixS) { this.mixS = how; if (how !== 2) this.mixT = 0; } if (!m?.on || (this.mixT = (this.mixT || 0) - dt) > 0) return; this.mixT = every;
    const d = { d: p.currentDeck, x: +p.position.x.toFixed(2), z: +p.position.z.toFixed(2), s: how }; if (m.isHost) m.mixer?.ask(m.me, d); else m.net.ev('mix', d, -1);
  }

  /** Runs before the player moves. Returns true when it drove the player this frame (follow / sit). */
  prepare(dt, k) {
    const L = this.L, p = L.player;
    const hit = (c) => k[c] && !this.prev[c];
    const moved = MOVE.some(hit) || MOVE.some((c) => k[c] && this.mode === 'sit');
    const b = hit('KeyB') || this.pending.has('KeyB'), l = hit('KeyL') || this.pending.has('KeyL');
    this.pending.clear();
    for (const c of ['KeyB', 'KeyL', ...MOVE]) this.prev[c] = !!k[c];
    this.time += dt;
    if (L.mode !== 'live' || L.boarding || L.isModalOpen() || clubSeated() || p.isHiding || p.inLift) {
      if (this.mode) this.leave(true);
      this._tip('');
      return false;
    }
    if (L.raid) L.raid.blending = !!this.mode;

    if (this.mode === 'sit') {
      this._company(dt, 4);
      if (l || moved) { this.leave(false, 'You stand up from the table.'); return false; }
      const s = this.seat;
      if (!p.anim.seatBT29?.(dt, 'SitTalk', s.hip ??= L.npcManager?._seatHip?.({ pos: p.position }))) {
        p.anim.update(dt, 0, false, false, 0); sit(p.anim.model, this.time, 1, false);
      }
      this._tip('Seated · Blended   /   L  Stand up');
      return true;
    }

    if (this.mode === 'follow') {
      this._company(dt, 2);
      const n = this.leader;
      if (b || MOVE.some((c) => k[c])) { this.leave(false, 'You drift away from ' + n.name + '.'); return false; }
      // Trail a step behind and to the side of the way they are actually walking. While they stop (or turn on
      // the spot) stay put, closing in only if they drift more than 1.7 m away - no circling round them.
      const lp = this._lp ||= n.pos.clone();
      const vx = (n.pos.x - lp.x) / Math.max(dt, 1e-3), vz = (n.pos.z - lp.z) / Math.max(dt, 1e-3);
      lp.copy(n.pos);
      this._v = this._v || [0, 0];
      this._v[0] += (vx - this._v[0]) * Math.min(1, dt * 4); this._v[1] += (vz - this._v[1]) * Math.min(1, dt * 4);
      const sp = Math.hypot(this._v[0], this._v[1]);
      let tx, tz;
      if (sp > 0.3) {
        const sx = this._v[0] / sp, sz = this._v[1] / sp;
        tx = n.pos.x - sx * 1.1 + sz * 0.45; tz = n.pos.z - sz * 1.1 - sx * 0.45;
      } else {
        const ox = p.position.x - n.pos.x, oz = p.position.z - n.pos.z, od = Math.hypot(ox, oz) || 1;
        tx = od > 1.7 ? n.pos.x + ox / od * 1.2 : p.position.x; tz = od > 1.7 ? n.pos.z + oz / od * 1.2 : p.position.z;
      }
      const dx = tx - p.position.x, dz = tz - p.position.z, d = Math.hypot(dx, dz);
      this._lostT = n.deck !== p.currentDeck ? (this._lostT || 0) + dt : 0;
      if (n.down || !n.visible && n.deck === p.currentDeck || n.pos.distanceTo(p.position) > 6 || this._lostT > 2.5) {
        this.leave(false, 'You lost ' + n.name + ' in the crowd.'); return false;
      }
      p.autoSpeed = Math.min(2.6, Math.max(0.6, d * 2.2));
      p.update(dt, d > 0.12 ? { KeyW: true } : {}, Math.atan2(-dx, -dz), L.interaction?.lift, L.audio);
      p.autoSpeed = 0;
      this._tip('Following ' + n.name + ' · Blended   /   B  Leave');
      return true;
    }

    // On foot: blend in by walking slowly into a crowd; B follows a guest, L sits down.
    if (b || l) {
      if (this._blocked()) return false;
      if (l) {
        const m = this._nearSeat();
        if (!m) { L.hud?.showToast?.(`Find a free chair at a table where guests are sitting (${SIT_WHERE})`); return false; }
        this.leave(true);
        this.mode = 'sit'; this.seat = { marker: m, hip: undefined };
        this.returnTo = p.position.clone(); this.oldFacing = p.facing;
        p.velocity?.set?.(0, 0, 0); p.speed = 0; p.isRunning = false; p.isSeated = p.isCrouching = true;
        p.position.set(m.pos[0], m.pos[1], m.pos[2]);
        p.modelSlot.rotation.y = p.facing = (m.heading || 0) + Math.PI;
        L.raid && (L.raid.blending = true);
        L.hud?.showToast?.('You take a seat with the guests · Blended');
        return true;
      }
      const n = this._nearLeader();
      if (!n) { L.hud?.showToast?.('Get closer to a guest who is walking somewhere'); return false; }
      this.leave(true);
      this.mode = 'follow'; this.leader = n; this._lostT = 0; this._lp = null; this._v = null;
      L.raid && (L.raid.blending = true);
      L.hud?.showToast?.('You fall in behind ' + n.name + ' · Blended');
      return false;
    }

    if (FAIR && !this.mode) this._company(dt, 5);
    const crowd = this._crowd(this.mode === 'blend' ? CROWD_OUT : CROWD_IN);
    if (this.mode === 'blend') {
      if (crowd.length < 2 || p.isRunning) { this.leave(false, 'Out of the crowd.'); this._tip(''); return false; }
      this._company(dt, 4);
      this._tip('Blended in the crowd   /   B  Follow a guest   ·   L  Sit down');
      return false;
    }
    if (crowd.length >= 2 && k.Space && !p.isRunning && !p.activeStair) {
      this.join = Math.min(1, this.join + dt / JOIN_SEC);
      this._tip('Blending in… ' + Math.round(this.join * 100) + '%');
      if (this.join >= 1) { this.mode = 'blend'; L.raid && (L.raid.blending = true); L.hud?.showToast?.('Blended in · Guests won’t pick you out'); }
    } else {
      this.join = Math.max(0, this.join - dt * 2);
      // the tip searches seats and walkers 4 times a second, not every frame
      if ((this._tipT = (this._tipT || 0) - dt) <= 0) {
        this._tipT = 0.25;
        const seat = this.L.player.depth > 0.1 ? null : this._nearSeat(), lead = this._nearLeader();
        this._tip(crowd.length >= 2 ? 'Hold SPACE  Blend in' + (lead ? '   ·   B  Follow' : '') + (seat ? '   ·   L  Sit down' : '')
          : seat ? 'L  Sit down with the guests' : lead ? 'B  Follow ' + lead.name : '');
      }
    }
    return false;
  }

  _tip(text) {
    this.tip._raw = text;   // LitHud.js draws the keys
    this.tip.hidden = !text || !!this.L.oneGlass?.busy;   // not over a conversation
  }
}
