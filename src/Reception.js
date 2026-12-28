// Borrowed Time · Living Ship: the strongbox is looked after, and its owner is no fool.
//
//   The Reception Steward   stands by the box between rounds: a short one to the forward door (about 8 s with the
//       box unwatched), then a longer one to the saloon doors (about 13 s), and so on.
//       While any crewman can see you at the box you can't start on it. Caught with your hand on the dial, you have
//       about a second to leave it before he comes for you. A wrong drop is loud: crew in earshot come to look.
//       Ways past him: wait for his round, throw coins (1), or lead him off.
//       Tumblers you have set stay set if you walk away, so the box can be cracked over two rounds. A slip drops them.
//   The mark                 grows uneasy when the same person keeps close to him: slowly if you walk, hardly at all if you stand and wait for him, fast if you run
//       or sneak, and also when you fall in behind him with B. He looks over his shoulder first. Then he keeps
//       a hand on the key for a while and nobody lifts it, unless something makes him look away (coins).
//       Blend in, keep your distance or change clothes and he settles.
import { sees } from './Social.js?v=20261223-wheel1';

// [x, z, heading, seconds]. Heading 0 looks aft (+z).
const DESK = [-8.5, -9.9, 0.15, 15], FIRST_WATCH = 20;
const ROUND = [DESK, [-1, -10, Math.PI, 6], DESK, [0.6, -1.8, Math.PI / 2, 7]];
const CLERK = 'Reception Steward', PACE = 1.35;
const SIGHT = 8, PASSING = 4.5, CAUGHT_IN = 1.3, EARSHOT = 10;
const ASKS = ['The boxes are for their owners. May I help you?', 'Which box is yours, please?', 'Please stand away from the strongbox.'];

const NEAR = 6.5, UNEASY = 1 / 14, SETTLE = 1 / 7;
const GLANCE_AT = 0.55, GLANCE_SEC = 1.8, GUARD_SEC = 35, GUARD_MORE = 15;
const LINES = ['Are you following me?', 'I have seen you before. Keep your distance.', 'Can I help you with something?'];

const CREW = ['steward', 'officer', 'guard'];
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const bars = (v) => '▮'.repeat(Math.max(1, Math.min(5, Math.ceil(v * 5))));

export class Reception {
  constructor(L) { this.L = L; this.clerk = null; this._clear(); }

  _clear() { this.eyes = 0; this.asked = 0; this.wary = 0; this.guard = 0; this.turn = 0; this.glanced = false; this.times = 0; this.look = null; }

  /** New voyage, after the parts are handed out: he starts at the box. */
  newVoyage() {
    const M = this.L.npcManager, m = this.L.cast?.ashworth;
    this._clear();
    if (m) m.lookLure = false;
    const n = this.clerk ||= (M?.npcs || []).find((o) => o.role === 'steward' && o.deck === 'D' && o.id >= 13 && !o.transit && !o.isStaticCrowd && !o.post);
    if (!n) return;
    const y = this.L.shipLoader.getDeckFloor('D');
    n.name = CLERK; n.deck = 'D'; n.speed = PACE; n.isStaticCrowd = false; n.down = 0; n.stashed = null;
    // NPCManager turns someone who is waiting to the heading of the stop they go to NEXT, so each stop carries the one before it.
    n.routine = ROUND.map(([x, z, , wait], i) => ({ pos: [x, y, z], deck: 'D', heading: ROUND[(i + ROUND.length - 1) % ROUND.length][2], wait }));
    n.stopIdx = 1; n.waitTimer = FIRST_WATCH; n._leg = null; n.stuckTimer = 0;
    n.pos.set(ROUND[0][0], y, ROUND[0][1]); n.root.position.copy(n.pos);
    n.facing = n.model.rotation.y = ROUND[0][2];
  }

  // ---------------------------------------------------------------- the box
  /** Crew who can see you where you stand. Being in a crowd doesn't help with a hand on the dial. */
  watchers() {
    const L = this.L;
    if (!L.raid || L.player.isHiding) return [];
    // The steward is there to look at the box. Officers and sailors going by only notice from close to.
    return L.npcManager.npcs.filter((n) => L.heat._able(n) && sees(L.raid, n, n === this.clerk ? SIGHT : PASSING)).sort((a, b) => flat(a.pos, L.player.position) - flat(b.pos, L.player.position));
  }

  /** Everyone who would report the box being opened: the prompt and the theft both use this. */
  seen() { return [...this.watchers(), ...this.L.heat.witnesses(5).filter((n) => !CREW.includes(n.role))]; }

  get atDesk() { const n = this.clerk; return !!n && n.visible && n.deck === 'D' && !n.down && !(n.lured > 0) && flat(n.pos, this.L.strongboxPos) < 4.5; }

  /** E at the box. True when somebody stops you. */
  refuses() {
    const L = this.L;
    if (L.heat.chase && !L.heat.chase.searching) { L.hud?.showToast?.('Not with ' + L.heat.chase.n.name + ' after you'); return true; }
    const n = this.watchers()[0];
    if (!n) return false;
    if (this.asked <= 0) {
      L.heat._say(n, ASKS);
      L.heat.add(6);
      this.asked = 4;
    }
    L.hud?.showToast?.(n.name + ' is watching the box · Wait for their back, or throw coins (1)');
    return true;
  }

  /** A tumbler dropped wrong. True when a crewman heard it. */
  slip() {
    const L = this.L, at = L.player.position, H = L.heat;
    if (H.chase || H.cry) return false;
    const n = H._nearest(at);
    if (!n || flat(n.pos, at) > EARSHOT) return false;
    H._start(n, at.clone());
    return true;
  }

  _box(dt) {
    const L = this.L, C = L.heat.chase;
    if (this.asked > 0) this.asked -= dt;
    if (!L.safe.open) { this.eyes = 0; return; }
    if (L.takedown?.busy || (C && !C.searching)) { L._closeSafe(); return; }
    const n = this.watchers()[0];
    this.eyes = n ? this.eyes + dt / CAUGHT_IN : Math.max(0, this.eyes - dt);
    if (this.eyes >= 1) {
      this.eyes = 0;
      L._closeSafe();
      L.style.fumble();
      L.heat.theft([n]);
      return;
    }
    const k = this.clerk, back = k && k.visible && !(k.waitTimer > 1.5) && ROUND[k.stopIdx] === DESK;   // a moment before he turns round
    const s = n ? n.name + ' sees you · Esc to step back ' + bars(this.eyes) : C?.searching ? C.n.name + ' is coming to look' : back ? CLERK + ' is coming back' : this.L.hunter?.n && this.L.hunter.seen ? 'Somebody has an eye on you · Esc to step back' : 'No crew watching';
    const el = L.dom.safeWatch;
    if (el && el.textContent !== s) { el.textContent = s; el.classList.toggle('seen', !!(n || back || C)); }
  }

  // ---------------------------------------------------------------- the mark
  /** Why his pocket can't be tried now, or ''. */
  block(n) { return n === this.L.cast.ashworth && this.guard > 0 && !(n.lured > 0) && !this.L.run.hasAshworthKey ? 'HAND ON THE KEY' : ''; }

  /** For the pin over him. */
  mood() { return this.guard > 0 ? 'Hand on the key ' + Math.ceil(this.guard) + 's' : this.wary > 0.12 ? 'Uneasy ' + bars(this.wary) : ''; }

  // lureH must be set together with lookLure: NPCManager reads it on the very next frame, and undefined there is NaN for good.
  _face(n, sec) { this.turn = sec; this._look(n); }
  _look(n) {
    const p = this.L.player.position;
    n.lureH = Math.atan2(p.x - n.pos.x, p.z - n.pos.z); n.lookLure = true; n.waitTimer = Math.max(n.waitTimer || 0, 0.3);
  }

  _mark(dt) {
    const L = this.L, p = L.player, r = L.run, n = L.cast.ashworth;
    if (!n) return;
    const off = r.hasAshworthKey || r.safeCracked || n.down || n.flight || n.climbing || n.out || n.stashed || !n.visible;
    if (this.turn > 0) {
      this.turn -= dt;
      if (this.turn <= 0 || off) { this.turn = 0; if (!(n.lured > 0)) n.lookLure = false; }
      else if (!(n.lured > 0)) this._look(n);
    }
    if (this.guard > 0 && (this.guard -= dt) <= 0) { this.guard = 0; this.wary = 0.3; }
    // In other clothes you are somebody else.
    const look = (p.anim?.currentSpec?.id || '') + (L.tools?.own ? '*' : '');
    if (this.look !== null && look !== this.look) { this.wary = 0; this.guard = 0; this.glanced = false; }
    this.look = look;
    if (off) { this.wary = Math.max(0, this.wary - SETTLE * dt); return; }
    if (this.guard > 0) return;
    const d = flat(p.position, n.pos), M = L.mingle, trailing = M?.mode === 'follow' && M.leader === n;
    const near = !p.isHiding && !(n.lured > 0) && p.currentDeck === n.deck && d < NEAR && (trailing || !M?.mode) && L.raid.clear(p.position, n.pos);
    if (near) {
      const how = p.isRunning && p.speed > 1.9 ? 3 : p.isCrouching ? 1.8 : trailing ? 1 : p.speed < 0.3 ? 0.15 : 1;   // waiting where he will come by is the clever way, and hardly noticed
      this.wary += dt * UNEASY * how * (d < 3 ? 1.6 : 1);
    } else this.wary = Math.max(0, this.wary - SETTLE * dt);
    if (this.wary < 0.3) this.glanced = false;
    if (this.wary >= 1) {
      this.wary = 1; this.glanced = false;
      this.guard = GUARD_SEC + GUARD_MORE * this.times++;
      this._face(n, 2.4);
      if (trailing) M.leave(true);
      L.heat._say(n, LINES);
      L.heat.add(8);
      L.hud?.showToast?.(n.name + ' has noticed you · He keeps a hand on the key. Give him room, or make him look away');
    } else if (near && this.wary >= GLANCE_AT && !this.glanced) {
      this.glanced = true;
      this._face(n, GLANCE_SEC);
      L.hud?.showToast?.(n.name + ' looks over his shoulder · Drop back or blend in');
    }
  }

  update(dt) {
    this._box(dt);
    if (!this.L.isModalOpen()) this._mark(dt);
  }

  state() { const k = this.clerk; return { clerk: k && { id: k.id, at: [+k.pos.x.toFixed(2), +k.pos.z.toFixed(2)], stop: k.stopIdx, wait: +(k.waitTimer || 0).toFixed(1), deck: k.deck }, atDesk: this.atDesk, watchers: this.watchers().map((n) => n.name), eyes: +this.eyes.toFixed(2), wary: +this.wary.toFixed(2), guard: +this.guard.toFixed(1) }; }
}
