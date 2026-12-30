// Borrowed Time · Living Ship: the hidden hunter.
//
//   One ordinary guest is a detective. Nothing marks him: same clothes, same walk, half the time he is dressed
//   like you. He builds a case from what he sees you do, then closes in and grabs you.
//
//   sure 0..100   how certain he is that it is you.
//     up    running, sneaking, picking a lock, cracking the safe or lifting a purse where he can see it;
//           every theft on his deck, more if he saw it. Thefts also leave a floor it never drops below.
//     down  out of his sight, hidden, or blended in with the guests (Mingle.js).
//   roam (under FOLLOW)   he idles about the rooms near you, like anyone else
//   follow (to DROP)      he keeps a few metres behind you, stops when you stop, looks away when you come close
//   close (100)           he walks straight at you. Lose him, or accuse him before he reaches you.
//
//   You are told that somebody is watching, never who or where.
//   Hold E on a guest, ACCUSE: right, he is finished and you take his expenses; wrong, you have made a scene.
//   Lifting his pocket works too, if your hand is steady: his warrant card is in it.
//   When he is found out, or you break his grip, he leaves and another man takes over a while later.
//
// He walks on the ordinary guest code (NPCManager routines) until he closes in, so he moves like a guest.
import { THREE as T } from './three.js?v=20261223-wheel1';
import { sees, walk } from './Social.js?v=20261223-wheel1';
import { floodDepth } from './ShipTilt.js?v=20261223-wheel1';
import { inView } from './Knots.js?v=20261223-wheel1';
const withPowers = (L, s) => { const own = L.tools?.ids || [], a = own.indexOf('change'), b = own.indexOf('snuff'); return s.replace(' change clothes (2),', a < 0 ? '' : ' change clothes (' + (a + 1) + '),').replace(' throw snuff (3),', b < 0 ? '' : ' throw snuff (' + (b + 1) + '),'); };
import { lookalike } from './Holding.js?v=20261223-wheel1';
import { hash01 } from './Look.js?v=20261223-wheel1';

const FIRST = 45, NEXT = 75, AFTER_GRAB = 50;     // seconds before the first man, and before each new one
const ALARM = 150, LAST = 330;                    // ship's clock: the evacuation starts; he saves himself
const FOLLOW = 30, DROP = 12, CLOSE = 100, GIVE_UP = 55;
const SIGHT = 16, SIGHT_BLENDED = 1.5;
const RATE = { lock: 12, safe: 9, lift: 9, run: 10, sneak: 7, room: 4, view: 1.2, calm: -1.5, unseen: -2.5, tail: -0.8, hidden: -5, blended: -7, lost: -8 };
const SAW_THEFT = 45, HEARD_THEFT = 12, HEAR = 25, FLOOR_EACH = 7, FLOOR_MAX = 45;
const WALK = 1.25, TAIL = 1.7, CLOSING = 2.6, LUNGE = 3.4, LUNGE_AT = 1.8;   // you: walk 2.4, sprint 4.9
const GRAB_AT = 1.2, GRAB_SEC = 0.8, MAKE_UP_MIND = 1.8;   // time between the last warning and his first step
export const REWARD = 500;
const WRONG_HEAT = 28, HUSH = 10;

const RIGHT = ['Keep your voice down. All right. You have sharp eyes.', 'Damn you. Three weeks I have been on this ship.', 'Lower your voice! Very well. I am finished here.'];
const WRONG = ['I beg your pardon? Steward!', 'How dare you! Do you know who I am?', 'A detective? You are drunk. Somebody fetch a steward!'];
const HOLD = ['Company detective. You have been busy tonight.', 'I have been watching you all evening. Come along.', 'That is far enough. Turn out your coat.'];
const SAY = ['', 'SOMEONE IS WATCHING YOU', 'YOU ARE BEING FOLLOWED', 'THEY ARE CLOSING IN'];
const TIP = ['', 'Walk. Do nothing strange', 'Blend in, change clothes (2), or find them:  Hold E · Accuse', 'Get out of sight, throw snuff (3), or accuse them first'];

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const eye = (a) => ({ x: a.x, y: a.y + 1.45, z: a.z });
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export class Hunter {
  constructor(L) {
    this.L = L;
    this.leaving = [];
    this.map = {};
    this.used = new Set();     // most guests get a turn before anyone is the detective twice
    const css = document.createElement('style');
    css.textContent = '#hunterSense{position:fixed;inset:0;z-index:28;pointer-events:none;opacity:0;transition:opacity .9s,box-shadow .9s;box-shadow:inset 0 0 90px 0 rgba(12,8,6,.45)}' +
      '#hunterSense.on{opacity:1}#hunterSense.l2{box-shadow:inset 0 0 100px 4px rgba(50,14,8,.5)}#hunterSense.l3{box-shadow:inset 0 0 110px 8px rgba(110,16,10,.6)}' +
      '#hunterSense div{position:absolute;top:19%;left:50%;transform:translateX(-50%);text-align:center;padding:8px 20px 9px;background:#0b1519c9;border-top:1px solid #c9a35c88;border-bottom:1px solid #c9a35c88;font:700 15px Georgia,serif;letter-spacing:.2em;color:#f3e3c2;text-shadow:0 1px 6px #000,0 0 2px #000;white-space:nowrap}' +
      '#hunterSense small{display:block;margin-top:5px;font:600 12px system-ui,sans-serif;letter-spacing:.03em;color:#e2ddd0}#hunterSense.l3 div{color:#ffb09c}';
    this.ui = document.createElement('div');
    this.ui.id = 'hunterSense';
    this.ui.innerHTML = '<div role="status"><b></b><small></small></div>';
    document.head.append(css); document.body.append(this.ui);
    this._clear();
  }

  _clear() {
    this.n = null; this.saved = null; this.sure = 0; this.tail = false; this.floor = 0; this.closing = false; this.grab = 0; this.grabbing = false;
    this.wait = FIRST; this.count = 0; this.hush = 0; this.scene = null; this.trail = []; this.goalAt = null; this.idle = 0; this.off = 0; this.offFor = 0;
    this.last = null; this.lost = 0; this.decoy = null; this.decoyT = 8; this.level = 0; this.levelT = 0; this.think = 0; this.route = []; this.repath = 0;
    this._show(0);
  }

  /** New voyage, or back to the hideout: everyone he used goes home. Call before NPCManager.resetVoyage. */
  reset() {
    this._endDecoy();
    if (this.n) { this.leaving.push({ n: this.n, saved: this.saved }); this.n = null; }
    for (const g of this.leaving.splice(0)) this._home(g, true);
    this.map = {};
    this._clear();
  }

  // The voyage is over (caught, sunk or away): no more warnings.
  stop() { this._show(0); }

  get danger() { return this.closing && this.level === 3 ? 0.7 : 0; }   // main.js heartbeat
  get npcs() { return this.L.npcManager?.npcs || []; }
  _public(r) { return !r || (r.access === 'public' && r.id !== 'A.club'); }
  _open(deck, x, z) { const r = this.L.shipLoader.getRoomAt(deck, x, z); return !!r && this._public(r); }

  // ---------------------------------------------------------------- who he is
  _free(n) {
    const L = this.L, c = L.cast || {};
    this._busy ||= new Set(Object.values(c).flat().filter(Boolean));
    return n.role === 'passenger' && !L.match?.theirs(n) && n.id >= 13 && !n.isStaticCrowd && !n.seated && !n.transit && !n.casinoGuest && !n.cabinGuest && !n.base?.locked &&
      !n.down && !n.stashed && !n.stay && !n.climbing && !n.out && !n.aboard && !n.muster && !n.post && !n.flight && !n.hunting && !n.grappling && !n.part &&
      n !== L.raid?.quarry && n !== L.raid?.hunter && !this._busy.has(n) && n.routine?.length > 1;
  }

  _choose() {
    const L = this.L, p = L.player;
    this._busy = null;
    const pool = this.npcs.filter((n) => this._free(n) && !(n.visible && (flat(n.pos, p.position) < 7 || L.interaction?.nearestPrompt?.npc === n)));
    if (!pool.length) return false;
    if (this.used.size > pool.length * 0.6) this.used.clear();
    const fresh = pool.filter((n) => !this.used.has(n));     // from any deck: he comes to you
    // Half the time he has gone to the trouble of dressing like you.
    const close = fresh.filter((n) => lookalike(n) >= 3);
    const n = pick(close.length && Math.random() < 0.5 ? close : fresh.length ? fresh : pool);
    this.used.add(n);
    this.n = n; this.saved = this._save(n);
    n.hunting = true;
    this.sure = 0; this.floor = Math.min(this.floor, 15); this.closing = false; this.grab = 0; this.goalAt = null; this.idle = 0; this.off = 0; this.offFor = 4;
    this.count++;
    if (this.count === 1) L._phaseBanner?.({ name: 'DETECTIVE ABOARD', at: L.run.clockSec, say: 'Dressed like any other guest. Run, sneak or steal in front of them and they will come for you. Find them first: hold E on a guest and accuse.' });
    else L.hud?.showToast?.('They have sent another detective');
    return true;
  }

  _save(n) {
    return { routine: n.routine, stopIdx: n.stopIdx, speed: n.speed, deck: n.deck, pos: n.pos.clone(), early: !this.L.npcManager?.evacuating };
  }

  // Back to being an ordinary guest. `hard`: the voyage is being reset, nobody is looking.
  _home(g, hard) {
    const { n, saved: s } = g, M = this.L.npcManager;
    n.hunting = false; n.huntSpeed = 0; n._leg = null; n.isStaticCrowd = false; n.waitTimer = 1;
    Object.assign(n, { routine: s.routine, stopIdx: s.stopIdx, speed: s.speed });
    if (s.early && n._pre) {   // the alarm went off while he was at work
      Object.assign(n._pre, { routine: s.routine, stopIdx: s.stopIdx, speed: s.speed, deck: s.deck, pos: s.pos.clone(), isStaticCrowd: false });
      if (!hard) { n.leaveAt = (M.evacClock || 0) + 1; n.climbing = false; }   // he leaves with everyone else, from where he stands
    } else if (hard || !n.visible && !inView(this.L.match, n.deck, n.pos) && !inView(this.L.match, s.deck, s.pos)) { n.deck = s.deck; n.pos.copy(s.pos); }
    else if (n.deck !== s.deck) return false;
    return true;
  }

  // His part is over: he walks off, and becomes a guest again once you cannot see him.
  _release(wait) {
    const n = this.n;
    if (n) { n.isStaticCrowd = false; n.huntSpeed = 0; n.speed = 1.7; this.leaving.push({ n, saved: this.saved, t: 0, sent: false }); }
    this.n = this.saved = null; this.closing = this.tail = false; this.sure = 0; this.grab = 0; this.wait = wait;
    this._endDecoy();
  }

  _leaveTick(dt) {
    const L = this.L, p = L.player;
    for (let i = this.leaving.length - 1; i >= 0; i--) {
      const g = this.leaving[i], n = g.n;
      if (n.grappling || n.stagger > 0) continue;
      g.t += dt;
      if (n.visible && !g.sent) {
        g.sent = true;
        const far = this._stops(n.deck).filter((s) => flat(s, p.position) > 14).sort((a, b) => flat(a, n.pos) - flat(b, n.pos))[0];
        if (far) this._goTo(n, far.x, far.z, far.h, 60);
      }
      const unseen = !n.visible || (g.t > 4 && flat(n.pos, p.position) > 9 && L.raid.c.sight(n.deck, eye(p.position), eye(n.pos), 0.02) !== 1);
      if (unseen) { if (n.visible && n.deck !== g.saved.deck && !(g.saved.early && n._pre)) n.visible = n.root.visible = false; this._home(g); this.leaving.splice(i, 1); }
    }
  }

  // ---------------------------------------------------------------- places a guest would stand
  _stops(deck) {
    if (this.map[deck]) return this.map[deck];
    const out = [];
    for (const n of this.npcs) for (const s of n.hunting ? [] : n.routine || []) {
      if ((s.deck || n.deck) !== deck) continue;
      const [x, , z] = s.pos;
      if (!this._open(deck, x, z) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 1.2)) continue;
      out.push({ x, z, h: s.heading || 0 });
    }
    return (this.map[deck] = out);
  }

  _goTo(n, x, z, heading, wait) {
    const s = { pos: [x, this.L.shipLoader.getDeckFloor(n.deck), z], deck: n.deck, heading, wait };
    n.routine = [s, s]; n.stopIdx = 0; n.waitTimer = 0; n._leg = null; n.stuckTimer = 0;
    return s;
  }

  // Where you have been on this deck, a point a metre.
  _trailTick() {
    const p = this.L.player, b = p.position, t = this.trail;
    if (this.trailDeck !== p.currentDeck) { t.length = 0; this.trailDeck = p.currentDeck; }
    if (p.activeStair || p.inLift || p.isHiding) return;
    if (!t.length || flat(t[t.length - 1], b) > 1) {
      t.push({ x: b.x, z: b.z, ok: this._public(p.currentRoom) });
      if (t.length > 80) t.shift();
    }
  }

  // The place on your trail `back` metres behind you, in a room he may stand in.
  _behind(back) {
    const t = this.trail;
    let d = 0, prev = this.L.player.position;
    for (let i = t.length - 1; i >= 0; i--) {
      d += flat(prev, t[i]); prev = t[i];
      if (d >= back && t[i].ok) return t[i];
    }
    return t.find((q) => q.ok) || null;
  }

  // ---------------------------------------------------------------- what he makes of you
  /** Heat.theft calls this for every theft, seen or not. Returns the witnesses without him: he does not shout, he remembers. */
  theft(seen) {
    const n = this.n, p = this.L.player;
    this.floor = Math.min(FLOOR_MAX, this.floor + FLOOR_EACH);
    if (!n) return seen;
    const same = n.visible && n.deck === p.currentDeck;
    const saw = (seen || []).includes(n) || (same && !this.L.raid.blending && sees(this.L.raid, n, 10));
    if (saw) this.sure = Math.min(CLOSE, this.sure + SAW_THEFT);
    else if (n.deck === p.currentDeck && flat(n.pos, p.position) < HEAR) this.sure = Math.min(CLOSE - 1, this.sure + HEARD_THEFT);
    if (n.deck === p.currentDeck) this.scene = { x: p.position.x, z: p.position.z, t: 25 };
    return (seen || []).filter((o) => o !== n);
  }

  _sense(dt) {
    const L = this.L, p = L.player, n = this.n, raid = L.raid, b = p.position;
    const d = this.d = flat(n.pos, b);
    const same = this.same = n.visible && n.deck === p.currentDeck && Math.abs(n.pos.y - b.y) < 1.25;
    const seen = this.seen = same && sees(raid, n, SIGHT) && (!raid.blending || d < SIGHT_BLENDED);
    let r;
    if (seen) {
      this.last = { x: b.x, z: b.z }; this.lost = 0;
      const running = p.isRunning && p.speed > 2.6;
      r = L.lockpick?.held > 0 ? RATE.lock : L.safe?.open ? RATE.safe : L.pickpocket?.open ? RATE.lift
        : running ? RATE.run * (L.npcManager.evacuating ? 0.25 : 1)     // after the alarm most people run
        : p.isCrouching && !p.isSeated ? RATE.sneak : !this._public(p.currentRoom) ? RATE.room
        : this.closing ? 0 : this.floor > 0 ? RATE.view : RATE.calm;
    } else {
      this.lost += dt;
      r = this.closing ? (this.lost > 1.5 ? RATE.lost : 0) : raid.blending ? RATE.blended : p.isHiding ? RATE.hidden : this.tail && this.d < 20 ? RATE.tail : RATE.unseen;
    }
    this.sure = Math.max(this.closing ? 0 : Math.min(this.floor, this.sure), Math.min(CLOSE, this.sure + r * dt));
    if (!this.closing && this.sure < this.floor) this.sure = Math.min(this.floor, this.sure + dt * 2);
    this.tail = this.sure >= (this.tail ? DROP : FOLLOW);
    this.rate = r;
  }

  // ---------------------------------------------------------------- every live frame
  update(dt) {
    const L = this.L, p = L.player, td = L.takedown;
    if (this.decoy && (L.run.clockSec >= ALARM || (this.decoy.t -= dt) <= 0)) this._endDecoy();
    this._trailTick();
    this._leaveTick(dt);
    if (this.hush > 0) this.hush -= dt;
    if (this.scene && (this.scene.t -= dt) <= 0) this.scene = null;
    if (td?.struggle) { if (this.level) this._show(0); return; }
    if (L.oneGlass?.busy && !L.oneGlass.caged) return;   // you are in the middle of a conversation: he waits
    if (this.grabbing) {             // he had you, and you are loose
      this.grabbing = false;
      if (this.n) { this._release(AFTER_GRAB); L.run.shaken = (L.run.shaken || 0) + 1; }
    }
    if (L.oneGlass?.caged || td?.brig?.inside || td?.brig?.moving || td?.dead || L.run.clockSec >= LAST || L.boarding) {
      if (this.n) this._release(AFTER_GRAB);
      if (this.level) this._show(0);
      return;
    }
    if (!this.n) {
      if (this.level) this._show(0);
      if ((this.wait -= dt) <= 0 && !this._choose()) this.wait = 5;
      return;
    }
    const n = this.n;
    if (n.down || n.stashed) return this._release(NEXT);
    if (n.deck !== p.currentDeck) { this._changeDeck(dt); this.d = 99; this.same = this.seen = false; this.sure = Math.max(this.floor, this.sure + RATE.unseen * dt); if (this.sure < GIVE_UP) this._backOff(); this._level(0, dt); return; }
    this.off = 0;
    this._sense(dt);
    if (!this.closing && this.sure >= CLOSE && !L.heat?.chase) this._startClosing();
    if (this.closing) {
      if (L.heat?.chase || this.sure < GIVE_UP) this._backOff();     // a steward is after you already: he waits
      else { this._close(dt); if (this.grabbing) return; }
    }
    if (!this.closing && !(n.lured > 0) && (this.think -= dt) <= 0) { this.think = 0.4; this._wander(); }
    if (!this.closing) this._look();
    this._decoyTick(dt);
    this._level(this.closing ? (this.seen || this.lost < 3 ? 3 : 2) : this.tail && this.d < 20 ? 2 : (this.watched = this.seen && this.d < 13 ? (this.watched || 0) + dt : 0) > 2.5 || (this.sure > 8 && this.d < 18) ? 1 : 0, dt);
  }

  // He idles near you, then follows. The walking itself is NPCManager's.
  _wander() {
    const L = this.L, p = L.player, n = this.n, b = p.position, follow = this.tail;
    const resting = n.waitTimer > 0;
    if (resting) this.idle += 0.4;
    if (follow) {
      n.speed = this.d > 10 ? 2.1 : TAIL;
      if (this.goalAt && this.mode === 'follow' && flat(this.goalAt, b) < 2.2) return;     // you stopped: so does he
      this.mode = 'follow'; this.goalAt = { x: b.x, z: b.z }; this.idle = 0;
      if (this.d < 5 && this.same) { this._goTo(n, n.pos.x, n.pos.z, n.facing, 30); return; }
      const q = this._behind(6);
      if (q && this._open(n.deck, q.x, q.z)) this._goTo(n, q.x, q.z, Math.atan2(b.x - q.x, b.z - q.z), 30);
      return;
    }
    n.speed = this.d > 22 ? 1.9 : WALK;
    if (this.mode === 'roam' && this.goalAt && !(resting && this.idle > this.stay) && !(this.d > 24 && this.idle > 1.5) && !(this.scene && !this.scene.told)) return;
    this.mode = 'roam'; this.goalAt = { x: b.x, z: b.z }; this.idle = 0; this.stay = 5 + Math.random() * 7;
    let list;
    if (this.scene && !this.scene.told) { this.scene.told = true; list = this._stops(n.deck).slice().sort((u, w) => flat(u, this.scene) - flat(w, this.scene)).slice(0, 2); }   // where something went missing
    else {
      const all = this._stops(n.deck);
      list = all.filter((s) => { const d = flat(s, b); return d > 4 && d < 15 && flat(s, n.pos) > 2; });
      if (!list.length) list = all.slice().sort((u, w) => flat(u, b) - flat(w, b)).slice(0, 4);
    }
    const s = pick(list);
    if (s) this._goTo(n, s.x, s.z, s.h, 30);
  }

  // Where he looks while he stands. This is what gives him away: his eyes are on you, until you come close.
  _look() {
    const n = this.n, b = this.L.player.position, s = n.routine[n.stopIdx];
    if (!(n.waitTimer > 0) || n.lured > 0 || !this.same || !s) return;
    const at = Math.atan2(b.x - n.pos.x, b.z - n.pos.z);
    if (this.d < 3) s.heading = at + 2.2;
    else if (this.tail || Math.floor(this.idle / 2.5) % 3 === 1) s.heading = at;
  }

  // You changed decks. He comes too, by some stairs or door you are not looking at.
  _changeDeck(dt) {
    const L = this.L, p = L.player, n = this.n, deck = p.currentDeck;
    if (this.offDeck !== deck) { this.offDeck = deck; this.off = 0; this.offFor = this.closing ? 5 : 8 + Math.random() * 9; }
    if (n.visible || n.flight || p.activeStair || p.inLift || (this.off += dt) < this.offFor) return;
    this.off = this.offFor - 1;     // no good spot: try again in a second
    const b = p.position, y = L.shipLoader.getDeckFloor(deck);
    const spots = [...(this.trail[0]?.ok ? [this.trail[0]] : []), ...this._stops(deck)].filter((s) => {
      const d = flat(s, b);
      return d > 8 && d < 34 && floodDepth(deck, L.run.clockSec, s.z) < 0.1 && L.raid.c.sight(deck, eye(b), { x: s.x, y: y + 1.45, z: s.z }, 0.02) !== 1;
    }).sort((u, w) => flat(u, b) - flat(w, b)).slice(0, 4);
    const s = pick(spots.filter((q) => !inView(L.match, deck, { x: q.x, y, z: q.z })));
    if (!s || inView(L.match, n.deck, n.pos)) return;   // no other player may see them go, or come
    n.deck = deck; n.isStaticCrowd = false; n.pos.set(s.x, y, s.z); n._leg = null; n.waitTimer = 0;
    this.goalAt = null; this.mode = null; this.offDeck = null; this.lost = 0;
    this._goTo(n, s.x, s.z, s.h || 0, 1);
  }

  // ---------------------------------------------------------------- closing in
  _startClosing() {
    const L = this.L;
    this.closing = true; this.pause = MAKE_UP_MIND; this.grab = 0; this.route = []; this.repath = 0; this.lost = 0;
    this.n.isStaticCrowd = true; this.n.waitTimer = 0;
    this.last ||= { x: L.player.position.x, z: L.player.position.z };
    L.audio?.playDiscoverySting?.('medium');
  }

  _backOff() {
    if (!this.closing) return;
    this.closing = false; this.grab = 0; this.sure = Math.min(this.sure, GIVE_UP); this.goalAt = null; this.mode = null;
    this.n.isStaticCrowd = false; this.n.huntSpeed = 0;
    this._goTo(this.n, this.n.pos.x, this.n.pos.z, this.n.facing, 2);
  }

  _close(dt) {
    const L = this.L, p = L.player, n = this.n, b = p.position, raid = L.raid;
    if (n.stagger > 0) { n.huntSpeed = 0; this.grab = 0; return; }
    if (this.pause > 0 && !p.isHiding) {             // he makes up his mind: eyes on you, hands out of his pockets
      this.pause -= dt; n.huntSpeed = 0;
      if (this.seen) n.facing = n.model.rotation.y = Math.atan2(b.x - n.pos.x, b.z - n.pos.z);
      return;
    }
    // He saw you climb in: that is no hiding place.
    const cornered = p.isHiding && this.lost < 1.6 && this.d < 7;
    if (cornered) this.lost = 0;
    const on = this.seen || cornered, to = on ? b : this.last;
    const inside = !this._public(p.currentRoom) && !on;
    const crowd = raid.blending && !on;              // one of these people: he stops short and looks them over
    const reach = !p.activeStair && !p.inLift && Math.abs(n.pos.y - b.y) < 1.25;
    this.grab = on && reach && this.d < (cornered ? 1.9 : GRAB_AT) ? this.grab + dt : Math.max(0, this.grab - dt * 2);
    if (this.grab >= GRAB_SEC) return this._take(cornered);
    const left = Math.hypot(to.x - n.pos.x, to.z - n.pos.z);
    if ((this.repath -= dt) <= 0) { this.route = raid.path(n.pos, new T.Vector3(to.x, n.pos.y, to.z), n.deck); this.repath = 0.5; }
    while (this.route.length && flat(this.route[0], n.pos) < 0.3) this.route.shift();
    if (left > (on ? 0.85 : crowd ? 2.8 : 0.7) && !(inside && left < 1.5)) {
      const t = on && this.d < 2.2 ? b : this.route[0] || new T.Vector3(to.x, n.pos.y, to.z);
      walk(raid, n, t, dt, on && this.d < LUNGE_AT ? LUNGE : CLOSING);
    } else {
      n.huntSpeed = 0;
      n.facing = n.model.rotation.y = on ? Math.atan2(b.x - n.pos.x, b.z - n.pos.z) : n.facing + dt * 1.5;
    }
    L.interaction?.npcTouchNearbyDoors?.(n.deck, n.pos.x, n.pos.z);
  }

  _take(cornered) {
    const L = this.L, n = this.n;
    if (L.takedown?.busy) return;
    this.grabbing = true; this.closing = false;
    n.isStaticCrowd = false; n.huntSpeed = 0;
    L._closeSocial?.(); L._closeSafe?.(); L._closePickpocket?.(); L.lens?.cancel?.(); L.mingle?.leave(true);
    if (cornered) L.hiding?.leave?.();
    L.run.mistakes++;
    L.hud?.showSubtitle?.('Detective', pick(HOLD), 3.5);
    L.audio?.playNpcVoice?.(n.bt29?.tpl?.female ? 320 : 210);
    L.takedown.grabbed(n);
  }

  /** Takedown.js: you lost the struggle. A sailor stands guard at the brig, not the detective. */
  handOver(n) {
    if (n !== this.n) return n;
    const L = this.L;
    this.grabbing = false;
    this._release(AFTER_GRAB);
    return this.npcs.find((o) => o.role === 'guard' && !L.match?.theirs(o) && !o.down && !o.stashed && !o.post && !o.transit && !o.isStaticCrowd && !o.climbing) ||
      this.npcs.find((o) => ['guard', 'steward', 'officer'].includes(o.role) && !L.match?.theirs(o) && !o.down && !o.stashed && !o.post && !o.climbing) || n;
  }

  // ---------------------------------------------------------------- finding him
  slot(n) { return n && (n.role === 'passenger' || this.L.match?.on) && !n.seated ? { id: 'accuse', label: 'ACCUSE', icon: 7 } : null; }

  block(n) {
    if (this.hush > 0) return 'PEOPLE ARE STILL STARING';
    if (n === this.L.heat?.chase?.n) return 'TOO LATE FOR THAT';
    return this.L.player.position.distanceTo(n.pos) > 3 ? 'MOVE CLOSER' : '';
  }

  // Study (Lens.js). Two or three people will look your way for no reason at all.
  hint(n) {
    const hot = n === this.n ? this.tail : n === this.decoy?.n || hash01(n.id, 900 + (this.L.run?.combo?.[0] || 0)) < 0.12;
    return hot ? '  /  Keeps looking your way' : '';
  }

  accuse(n) {
    const L = this.L;
    this.hush = HUSH;
    L.takedown?._noise?.(n.pos, 9);            // heads turn
    if (n === this.n) return this.expose('accuse');
    if (n.remote != null) return L.match.pvp.accused(n);
    L.hud?.showSubtitle?.(n.name || 'Guest', pick(WRONG), 3.5);
    L.audio?.playNpcVoice?.(n.bt29?.tpl?.female ? 340 : 220);
    L.audio?.playLocked?.();
    L.heat?.add(WRONG_HEAT);
    L.run.misjudged = (L.run.misjudged || 0) + 1;
    if (this.n && this.n.deck === L.player.currentDeck && this.d < 20) this.sure = Math.min(CLOSE - 1, this.sure + 20);
    L.hud?.showToast?.('Wrong person · You have made a scene, and the real one is still here');
  }

  expose(how) {
    const L = this.L, n = this.n;
    if (how === 'accuse') { L.hud?.showSubtitle?.('Detective', pick(RIGHT), 4); L.audio?.playNpcVoice?.(n.bt29?.tpl?.female ? 320 : 210); }
    L.audio?.playLeadTriggered?.();
    L.run.unmasked = (L.run.unmasked || 0) + 1;
    L._awardHaul(REWARD + (L.style?.detective(how, REWARD) || 0), '+$' + REWARD + ' · ' + (how === 'lift' ? 'The detective’s wallet' : 'Expenses, for your silence'));
    if (L.heat) L.heat.value = Math.max(0, L.heat.value - 20);
    L._phaseBanner?.({ name: 'DETECTIVE FOUND', at: L.run.clockSec, say: how === 'lift' ? 'That was a warrant card in the pocket. Now you know the face, this one is finished. They will send another.' : 'Now you know the face, this one is finished. They will send another.' });
    this.floor = 0;
    this._release(NEXT);
  }

  /** LivingSlice: a hand went into n's pocket. True if it was his, and dealt with here. */
  lifted(n, hit) {
    if (!n || n !== this.n) return false;
    if (hit) { this.L.run.pickpocketedIds.add(n.id); this.L.audio?.playPickpocket?.(true); this.expose('lift'); }
    else { this.L.style?.fumble(); this.L.audio?.playPickpocket?.(false); this.L.run.pickpocketCooldown = 3; this._take(false); }
    return true;
  }

  /** Tools.js: you put on other clothes. False: he watched you do it. */
  changed(seen) {
    if (!this.n) { this.floor = 0; return true; }
    if (seen) { this.sure = Math.min(CLOSE, Math.max(this.sure, 50) + 15); return false; }
    this.sure = this.floor = 0; this.tail = false; this.last = this.scene = null; this.trail.length = 0;
    this._backOff();
    return true;
  }

  /** Tools.js: snuff in his eyes. He has no doubts left, but he cannot see you for a while. */
  stung() {
    this.sure = CLOSE; this.grab = 0;
    this.last = { x: this.L.player.position.x, z: this.L.player.position.z };
  }

  // ---------------------------------------------------------------- guests who only happen to be coming your way
  _decoyTick(dt) {
    const L = this.L, p = L.player, b = p.position;
    if (this.decoy || this.level < 1 || L.run.clockSec >= ALARM - 2 || (this.decoyT -= dt) > 0) return;
    this.decoyT = 9 + Math.random() * 10;
    if (!this._public(p.currentRoom) || p.activeStair) return;
    this._busy = null;
    const n = pick(this.npcs.filter((o) => o.visible && this._free(o) && flat(o.pos, b) > 5 && flat(o.pos, b) < 14 && L.raid.clear(b, o.pos)));
    if (!n) return;
    // Past your shoulder and on.
    const d = flat(n.pos, b), ux = (b.x - n.pos.x) / d, uz = (b.z - n.pos.z) / d, side = Math.random() < 0.5 ? 1 : -1;
    const x = b.x + ux * 1.6 + uz * side, z = b.z + uz * 1.6 - ux * side;
    if (!this._open(n.deck, x, z)) return;
    this.decoy = { n, routine: n.routine, stopIdx: n.stopIdx, speed: n.speed, t: 14 };
    n.speed = 1.6;
    this._goTo(n, x, z, Math.atan2(ux, uz), 3);
  }

  _endDecoy() {
    const q = this.decoy;
    this.decoy = null;
    if (q && !q.n.climbing && !q.n._pre) Object.assign(q.n, { routine: q.routine, stopIdx: q.stopIdx, speed: q.speed, _leg: null });
  }

  // ---------------------------------------------------------------- the warning
  _level(v, dt) {
    if (this.L.isModalOpen() && v < 3 && !this.L.safe?.open && !this.L.pickpocket?.open) v = 0;   // with your hands busy you are still told
    this.levelT += dt;
    if (v === this.level || (v < this.level && v < 3 && this.levelT < 4)) return;
    if (v > this.level && v === 2) this.L.audio?.playHeartbeat?.(0.35 + v * 0.15);     // one beat, not a loop
    this.levelT = 0;
    this._show(v);
  }

  _show(v) {
    this.level = v;
    this.ui.className = v ? 'on l' + v : '';
    if (!v) return;                              // keep the words while it fades
    this.ui.querySelector('b').textContent = SAY[v];
    this.ui.querySelector('small').textContent = withPowers(this.L, TIP[v]);
  }

  state() {
    const n = this.n;
    return { on: !!n, id: n?.id, wait: +this.wait.toFixed(1), sure: +this.sure.toFixed(1), floor: this.floor, rate: this.rate, level: this.level, closing: this.closing, grab: +this.grab.toFixed(2), mode: this.mode,
      deck: n?.deck, at: n && [+n.pos.x.toFixed(1), +n.pos.z.toFixed(1)], d: n && +(this.d ?? 0).toFixed(1), seen: this.seen, twin: n && lookalike(n), decoy: this.decoy?.n.id, leaving: this.leaving.length, count: this.count };
  }
}

