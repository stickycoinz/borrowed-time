// Borrowed Time · A chase that carries on up and down the stairs (used by Heat.js).
//
//   Whoever is chasing you remembers which stairs you took and climbs them after you, flight by flight.
//   Run close by and they can hear you, so they arrive knowing where you went. Get 8 m ahead, or walk or sneak
//   off the landing, and all they have is the top of the stairs.
//   Far behind (FAR for GONE seconds, or AWAY_MAX in all) they give up. The lift still shakes them off at once.
//   He climbs slower than you run and has to look about him at the top.
//   A crewman on your new deck who watches you run for a moment takes the chase over.
//   Afterwards they walk back to where they came from (or are simply back there, once you can't see them).
import { THREE as T } from './three.js?v=20261223-wheel1';
import { walk, flight } from './Social.js?v=20261223-wheel1';

const AWAY_MAX = 11, HEARS = 8, FAR = 12, GONE = 5, CLIMB = 2.5, REACH = 1.0;
const LANDING = 1.6;        // seconds he stands at the top, looking which way you went, unless you are right in front of him
const RELAY_AFTER = 1.2;    // seconds another of the crew has to watch you run before he takes it up
const FLOODS_FIRST = ['Lower', 'F', 'E'];
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const joins = (s, a, b) => s && ((s.from_deck === a && s.to_deck === b) || (s.from_deck === b && s.to_deck === a));
const foot = (s, up) => {   // where someone steps on, matching the lane flight() uses
  const lane = (up ? 1 : -1) * Math.min(0.38, s.halfW * 0.38), e = up ? s.bottom : s.top;
  return new T.Vector3(e[0] + lane, e[1], e[2] + (up ? 0.46 : -0.46));
};

export class Pursuit {
  constructor(heat) { this.H = heat; this.back = []; }

  // Remember where he belongs. Called when a chase starts.
  take(n) {
    const k = this.back.findIndex(h => h.n === n);
    if (k >= 0) return this.back.splice(k, 1)[0];   // he was still on his way back from the last one
    const home = { n, deck: n.deck, pos: n.pos.clone(), isStaticCrowd: n.isStaticCrowd, transit: n.transit };
    n.transit = null;
    return home;
  }

  // Which stairs you took, in order.
  watch(c) {
    const p = this.H.L.player, d = p.currentDeck;
    if (p.activeStair) c.stair = p.activeStair;
    c.trail ??= []; c.deck ??= d;
    if (d !== c.deck) {
      // Where he will end up with the stairs he already means to take.
      const last = c.trail[c.trail.length - 1], due = last?.to ?? c.n.flight?.to ?? c.n.deck;
      if (due !== d) {
        const s = joins(c.stair, due, d) ? c.stair : null;
        if (!s) { c.trail.length = 0; c.lift = true; }
        else if (last?.s === s) c.trail.pop();   // you turned round before he set off
        else c.trail.push({ s, up: s.from_deck === due, to: d });
      }
      c.deck = d; c.off = false;
      c.last.copy(p.position);
    }
    // He is on your deck but you are standing part-way up a flight.
    const n = c.n;
    if (!n.flight && !c.trail.length && !c.lift && p.activeStair && n.deck === d && Math.abs(n.pos.y - p.position.y) > 1.25 && [p.activeStair.from_deck, p.activeStair.to_deck].includes(n.deck)) {
      const up = p.activeStair.from_deck === n.deck;
      c.trail.push({ s: p.activeStair, up, to: up ? p.activeStair.to_deck : p.activeStair.from_deck });
    } else if (!n.flight && !c.trail.length && !c.lift && n.deck !== d && joins(c.stair, n.deck, d)) c.trail.push({ s: c.stair, up: c.stair.from_deck === n.deck, to: d });
    if (n.deck === d) c.lift = false;
  }

  /** Drives him along the stairs. True while he is not on your deck yet. */
  follow(c, dt) {
    const H = this.H, L = H.L, raid = L.raid, p = L.player, n = c.n, b = p.position;
    this.watch(c);
    if (c.searching) { if (!n.flight) { c.trail.length = 0; return false; } }   // only looking: he does not leave his deck
    if (!n.flight && !c.trail.length) {
      c.away = 0;
      if (!(c.pause > 0) || p.isHiding || n.deck !== p.currentDeck || n.pos.distanceTo(b) < 2.5) { c.pause = 0; return false; }
      c.pause -= dt; c.lost += dt; c.seen += dt; c.grab = 0; n.huntSpeed = 0; n.facing = n.model.rotation.y = n.facing + dt * 2;
      return true;
    }
    c.away = (c.away || 0) + dt; c.lost = n.pos.distanceTo(b) > FAR ? c.lost + dt : 0; c.repath = 0;
    if ((p.isRunning && p.speed > 2 && n.pos.distanceTo(b) < HEARS) || (!p.activeStair && !c.off)) c.last.copy(b);        // he hears you; walking, he only knows the landing
    if (!p.activeStair) c.off = true;
    const speed = CLIMB * (L.phase?.chase || 1);
    const close = Math.hypot(b.x - n.pos.x, b.y - n.pos.y, b.z - n.pos.z) < REACH && p.activeStair;
    c.grab = close ? c.grab + dt : Math.max(0, c.grab - dt * 2);
    if (close) {
      n.huntSpeed = 0;
      n.facing = n.model.rotation.y = Math.atan2(b.x - n.pos.x, b.z - n.pos.z);
      if (c.grab >= 1) this._haul(c);
      return true;
    }
    if (n.flight) {
      const end = n.flight.end;
      walk(raid, n, end, dt, speed);
      if (!n.flight && !c.trail.length) { c.seen = 2; c.t = 0; c.pause = LANDING; }
    } else {
      const k = c.trail[0], at = foot(k.s, k.up);
      if ((c.hop = (c.hop || 0) - dt) <= 0) { c.route = raid.path(n.pos, at, n.deck); c.hop = 0.5; }
      while (c.route.length && flat(c.route[0], n.pos) < 0.3) c.route.shift();
      walk(raid, n, flat(at, n.pos) < 0.8 ? at : c.route[0] || at, dt, 3.3 * (L.phase?.chase || 1));
      L.interaction?.npcTouchNearbyDoors?.(n.deck, n.pos.x, n.pos.z);
      if (flat(at, n.pos) < 0.12) { flight(n, k.s, k.up); n.pos.set(n.flight.start.x, n.pos.y, n.flight.start.z); c.trail.shift(); c.route = []; c.hop = 0; }
    }
    if (c.away > AWAY_MAX || c.lost > GONE) H._escape(`${n.name} gave up on the stairs.`);
    return true;
  }

  // Caught on the steps: he pulls you to whichever landing is nearer, and the struggle happens there.
  _haul(c) {
    const H = this.H, L = H.L, p = L.player, n = c.n, s = p.activeStair;
    const up = p.position.y > (s.by + s.ty) / 2, e = up ? s.top : s.bottom, deck = up ? s.to_deck : s.from_deck, z = up ? -1 : 1;
    p.position.set(e[0], e[1], e[2] + z * 0.9);
    n.pos.set(e[0], e[1], e[2] + z * 1.6);
    n.deck = deck; n.flight = null; c.trail.length = 0; c.deck = deck;
    p.velocity?.set?.(0, 0, 0);
    H._release();
    L.takedown ? L.takedown.grabbed(n) : L._caught(n.name);
  }

  // Someone on this deck sees you running from the man on the stairs.
  relay(c, dt) {
    if (c.searching || c.passed || (c.look = (c.look || 0) - dt) > 0) return false;
    c.look = 0.4;
    const H = this.H, p = H.L.player;
    if (!p.isRunning || p.speed < 2 || p.activeStair) { c.eyed = 0; return false; }
    const w = H.witnesses(6).filter(n => n !== c.n && H._able(n)).sort((a, b) => flat(a.pos, p.position) - flat(b.pos, p.position))[0];
    if (!w) { c.eyed = 0; return false; }
    if ((c.eyed = (c.eyed || 0) + 0.4) < RELAY_AFTER) return false;
    H._release();
    H._start(w);
    if (H.chase) H.chase.passed = true;   // one hand-over a chase: nobody is passed from man to man for ever
    H._say(w, ['Stop that one!', 'You! Stay where you are!', 'I have them! Stop!']);
    H.L.hud?.showToast?.(`${w.name} saw you running and takes up the chase`);
    return true;
  }

  // The chase is over: he goes back to his own deck.
  dismiss(home) {
    const n = home.n;
    if (n.flight || n.deck !== home.deck) { n.isStaticCrowd = true; this.back.push(home); }
    else this._settle(home, false);
  }

  _settle(h, move = true) {
    const n = h.n;
    if (move) { n.pos.copy(h.pos); n.deck = h.deck; }
    n.flight = null; n.huntSpeed = 0; n._leg = null; n.waitTimer = 1.5;
    n.isStaticCrowd = h.isStaticCrowd; n.transit = h.transit;
    if (n._pre?.isStaticCrowd && !h.isStaticCrowd) Object.assign(n._pre, { isStaticCrowd: false, deck: h.deck, pos: h.pos.clone() });   // the alarm went off mid-chase
    // His deck is going under: he leaves with everyone else (NPCManager._evacStep).
    const npcs = this.H.L.npcManager;
    if (npcs?.evacuating && FLOODS_FIRST.includes(n.deck) && !h.isStaticCrowd && n.leaveAt === undefined) n.leaveAt = npcs.evacClock + 2;
  }

  holds(n) { return this.H.chase?.n === n || this.back.some(h => h.n === n); }

  update(dt) {
    const L = this.H.L, raid = L.raid;
    for (let i = this.back.length - 1; i >= 0; i--) {
      const h = this.back[i], n = h.n;
      if (n.down || n.dead || n.stashed || n.stagger || n.grappling || n === L.takedown?.brig?.guard) continue;
      n.isStaticCrowd = true;
      if (L.takedown?.struggle && !n.flight && n.visible && n.pos.distanceTo(L.player.position) < 4) continue;   // helping to hold you
      if (n.visible && n.flight) { walk(raid, n, n.flight.end, dt, 1.5); continue; }
      if (!n.visible || n.deck === h.deck) { this.back.splice(i, 1); this._settle(h, !n.visible); continue; }
      const up = L.shipLoader.getDeckFloor(h.deck) > n.pos.y;
      const s = raid.c.stairs.filter(q => (up ? q.from_deck : q.to_deck) === n.deck).sort((a, b) => flat(foot(a, up), n.pos) - flat(foot(b, up), n.pos))[0];
      if (!s) { this.back.splice(i, 1); this._settle(h); continue; }
      const at = foot(s, up);
      if ((h.hop = (h.hop || 0) - dt) <= 0) { h.route = raid.path(n.pos, at, n.deck); h.hop = 0.7; }
      while (h.route.length && flat(h.route[0], n.pos) < 0.3) h.route.shift();
      walk(raid, n, flat(at, n.pos) < 0.8 ? at : h.route[0] || at, dt, 1.45);
      L.interaction?.npcTouchNearbyDoors?.(n.deck, n.pos.x, n.pos.z);
      if (flat(at, n.pos) < 0.12) { flight(n, s, up); n.pos.set(n.flight.start.x, n.pos.y, n.flight.start.z); h.hop = 0; }
    }
  }

  reset() { for (const h of this.back.splice(0)) this._settle(h); }
}
