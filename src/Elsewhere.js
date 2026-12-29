// Borrowed Time · Living Ship: the decks you are not on.
//
//   awayPass   Guests and crew on other decks keep to their walks. They used to stand still until you came back.
//              Nobody can see them, so no animation, no jostling and no doors: only the way round the furniture, which is
//              planned as it is for the people near you and then remembered, because they walk the same round all evening.
//   Errand     Somebody in a story goes from any deck to any other by the real stairs, whether or not you are watching.
import { THREE as T } from './three.js?v=20261223-wheel1';
import { walk, flight } from './Social.js?v=20261223-wheel1';

const DEPTH = { Lower: 0, F: 1, E: 2, D: 3, C: 4, B: 5, A: 6, Boat: 7, Fair: 0, Intramural: 1, CastleCellar: 0, Englewood: 1, Castle2: 2, Castle3: 3 };
const STATION = { fair: 'Fair.platform.board', englewood: 'Englewood.station.board' }, RIDE = 7;   // between the Fair and Englewood they take the train: seconds out of sight
const PLAN_EVERY = 2;          // at most one path search (3 ms or less) every so many frames, and only if nobody near you needs it
const WAYS = 3;                // ways remembered to each stop
const known = new WeakMap();   // stop -> [{ x, z, target, pts }]
const flat = (a, x, z) => Math.hypot(a.x - x, a.z - z);

/** Has a walk to keep to, and nothing else is moving them. */
export function strolls(M, n) {
  return !n.puppet && n.routine?.length >= 2 && !n.isStaticCrowd && !n.seated && !n.transit && !n.casinoGuest && !n.flight && !n.climbing && !n.stashed &&
    !n.hunting && !n.post && !n.muster && !n.hold && !n.stay && !n.errand && !(n.down > 0) && !n.ko && !n.dead && (!n.out || n.deck === 'Boat') && !M.pursuit?.holds(n);
}

export function awayPass(M, away, dt) {
  M._awayFrame = (M._awayFrame || 0) + 1;
  if (M._awayFrame % PLAN_EVERY) M._planBudget = 0;
  M.awayWalking = 0;
  for (const n of away) if (strolls(M, n)) step(M, n, dt);
}

function step(M, n, dt) {
  if (n.waitTimer > 0) { n.waitTimer -= dt; return; }
  const goal = n.routine[n.stopIdx], fresh = n._leg?.goal !== goal;
  if (fresh) {
    const way = known.get(goal)?.find((w) => flat(n.pos, w.x, w.z) < 0.7);
    if (way) n._leg = { goal, target: way.target, pts: way.pts.map((q) => [...q]), retried: false };
  }
  const wp = M._steer(n, goal), leg = n._leg;
  if (!leg.pts || !leg.pts.length && leg.via?.length) return;          // waiting for a turn to plan: never through a wall
  if (!leg.kept && !leg.via) {
    leg.kept = true;
    const ways = known.get(goal) || []; if (!known.has(goal)) known.set(goal, ways);
    if (!ways.some((w) => flat(n.pos, w.x, w.z) < 0.7)) { ways.push({ x: n.pos.x, z: n.pos.z, target: leg.target, pts: leg.pts.map((q) => [...q]) }); if (ways.length > WAYS) ways.shift(); }
  }
  const [x, z] = wp || leg.target, d = flat(n.pos, x, z), go = Math.min(d, n.speed * dt);
  if (d > 0.001) { n.facing = n.model.rotation.y = Math.atan2(x - n.pos.x, z - n.pos.z); n.pos.x += (x - n.pos.x) * go / d; n.pos.z += (z - n.pos.z) * go / d; }
  M.awayWalking++;
  if (flat(n.pos, leg.target[0], leg.target[1]) < 0.65) { n.waitTimer = goal.wait || 2.8; n.stopIdx = (n.stopIdx + 1) % n.routine.length; n.stuckTimer = 0; n._leg = null; }
}

const OPEN = { resolveCapsuleXZ: (x, y, z) => ({ x, z }) }, P = new T.Vector3();
let planAt = 0, seekAt = 0;

// The long way round. NPCManager._plan gives up after 3 ms; this one goes on next frame, so nobody in a story has to cut through a wall.
class Seek {
  constructor(M, p, to) {
    Object.assign(this, { M, to, x: p.x, y: p.y, z: p.z, seen: new Map([['0,0', null]]), cost: new Map([['0,0', 0]]), open: [], n: 0 });
    this.gi = (to[0] - p.x) / 0.35; this.gj = (to[1] - p.z) / 0.35;
    this.push({ i: 0, j: 0, g: 0, f: 0 });
  }
  push(u) { const h = this.open; let k = h.push(u) - 1; while (k) { const p = (k - 1) >> 1; if (h[p].f <= u.f) break; h[k] = h[p]; k = p; } h[k] = u; }
  pop() {
    const h = this.open, top = h[0], u = h.pop(); if (!h.length) return top;
    let k = 0; for (;;) { let c = 2 * k + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1].f < h[c].f) c++; if (h[c].f >= u.f) break; h[k] = h[c]; k = c; }
    h[k] = u; return top;
  }
  /** undefined: still looking · null: there is no way · otherwise the corners to walk by. */
  run() {
    const now = performance.now(); if (now - seekAt < 8) return undefined;
    const { M, x, y, z, gi, gj } = this; let out;
    while (out === undefined) {
      if ((++this.n & 15) === 0 && performance.now() - now > 1.5) break;
      if (!this.open.length || this.n > 15000) { out = null; break; }
      const u = this.pop(); if (u.g > this.cost.get(u.i + ',' + u.j)) continue;
      if (Math.hypot(gi - u.i, gj - u.j) <= 1.5) { out = this.corners(u); break; }
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        if (!a && !b) continue;
        const i = u.i + a, j = u.j + b, k = i + ',' + j, g = u.g + (a && b ? 1.41 : 1);
        if (g >= (this.cost.get(k) ?? Infinity)) continue;
        if (!M._free(x + i * 0.35, y, z + j * 0.35)) { this.cost.set(k, -1); continue; }
        this.cost.set(k, g); this.seen.set(k, u); this.push({ i, j, g, f: g + Math.hypot(gi - i, gj - j) });
      }
    }
    seekAt = performance.now();
    return out;
  }
  corners(u) {
    const cells = []; for (let c = u; c; c = this.seen.get(c.i + ',' + c.j)) cells.unshift([this.x + c.i * 0.35, this.z + c.j * 0.35]);
    const out = []; let from = cells[0], k = 0;
    while (k < cells.length - 1) {
      let far = k + 1; while (far + 1 < cells.length && this.M._clear(this.y, from[0], from[1], cells[far + 1][0], cells[far + 1][1])) far++;
      out.push(from = cells[far]); k = far;
    }
    return out;
  }
}

export class Errand {
  /** to: { deck, x, z, h } · the person stays yours until free(). */
  constructor(M, n, to, speed = 1.35) {
    Object.assign(this, { M, n, speed });
    n.errand = this; n.climbing = n.held = false; n.leaveAt = undefined; n.hold = n.stay = n.transit = n.flight = null; n.isStaticCrowd = true; n.seated = false; n.waitTimer = 0; n._leg = null; n.huntSpeed = 0;
    this.go(to);
  }

  go(to) { this.to = to; this.there = false; this._drop(); }
  _drop() { this.path = null; this.via = null; this.find = null; this.st = null; this.stuck = 0; this.tries = 0; }
  free() { if (this.n.errand === this) this.n.errand = null; this.n.flight = null; this.n.huntSpeed = 0; }

  step(dt) {
    const { M, n, to } = this;
    if (this.rail) { this._rail(dt); return; }
    if (n.down > 0 || n.ko || n.dead || n.stashed || n.stagger > 0 || n.talking) { n.huntSpeed = 0; return; }
    const R = { c: n.visible ? M.collisionWorld : OPEN };
    if (n.flight) {
      const last = n.flight;
      walk(R, n, last.end, dt, this.speed * 0.8);
      if (n.flight && n.huntSpeed < 0.08 && (this.stuck += dt) > 4) { n.pos.copy(last.end); n.deck = last.to; n.flight = null; }
      if (!n.flight) { n.pos.y = M.shipLoader.getDeckFloor(n.deck); this._drop(); }
      return;
    }
    if (this.there) {
      n.huntSpeed = 0;
      if (to.h != null) { const d = Math.atan2(Math.sin(to.h - n.facing), Math.cos(to.h - n.facing)); n.facing += d * Math.min(1, dt * 4.5); n.model.rotation.y = n.facing; }
      return;
    }
    if (!this.path) { n.huntSpeed = 0; this._plan(); return; }
    if (!this.path.length) {
      if (this.find || this.via?.length) { n.huntSpeed = 0; this._plan(); return; }
      if (this.st) { flight(n, this.st, this.up); this.stuck = 0; return; }
      if (this.train) { this.rail = { t: 0, from: n.pos.clone(), to: this.train }; this.train = null; n.huntSpeed = 0; return; }
      this.there = true; n.huntSpeed = 0; return;
    }
    const q = this.path[0];
    P.set(q[0], n.pos.y, q[1]);
    if (n.visible) M.doorman?.npcTouchNearbyDoors?.(n.deck, n.pos.x, n.pos.z, 0.9);
    walk(R, n, P, dt, this.speed);
    if (flat(n.pos, q[0], q[1]) < 0.14) { this.path.shift(); this.stuck = 0; }
    else if (n.huntSpeed < 0.1 && (this.stuck += dt) > 2) { this.stuck = 0; if (++this.tries > 3) this.path.shift(); else { this.path = null; this.via = null; this.find = null; } }
  }

  /** Across the edge of the platform into the carriage, away, and out at the other end. */
  _rail(dt) {
    const { M, n, rail: r } = this, S = M.shipLoader, fair = r.to === 'englewood', walkIn = 1.6; r.t += dt;
    if (r.t < walkIn) { const v = fair ? [-1, 0] : [0, -1]; n.pos.x += v[0] * 1.5 * dt; n.pos.z += v[1] * 1.5 * dt; n.facing = n.model.rotation.y = Math.atan2(v[0], v[1]); n.huntSpeed = 1.5; return; }
    n.huntSpeed = 0; if (r.t < walkIn + RIDE) { n.deck = 'Rail'; return; }
    const m = S.markersById.get(STATION[r.to]); n.deck = m.deck; n.pos.set(m.pos[0] + (n.id % 5 - 2) * 0.7, S.getDeckFloor(m.deck), m.pos[2] + (n.id % 3) * 0.5); [n.pos.x, n.pos.z] = M._nearestFree(n.pos.x, n.pos.y, n.pos.z); n.root.position.copy(n.pos); this.rail = null; this._drop();
  }

  _plan() {
    const { M, n } = this, S = M.shipLoader, home = S.districtOf?.(n.deck), there = S.districtOf?.(this.to.deck), far = home !== there, stop = far && S.markersById.get(STATION[home]), to = far ? { deck: stop.deck, x: stop.pos[0], z: stop.pos[2], crew: this.to.crew } : this.to, now = performance.now();
    if (this.find) {
      const way = this.find.run(); if (way === undefined) return;
      this.path = [...(way || []), this.find.to]; this.find = null; return;
    }
    if (now - planAt < 60) return;                       // one search at a time, whoever asks
    planAt = now;
    if (!this.via) {
      let aim;
      this.train = far && n.deck === to.deck ? there : null;
      if (n.deck === to.deck) { this.st = null; aim = M._nearestFree(to.x, n.pos.y, to.z); }
      else {
        this.up = DEPTH[to.deck] > DEPTH[n.deck];
        const near = (s) => this.up ? flat(n.pos, s.bx, s.bz) : flat(n.pos, s.tx, s.tz), then = (s) => this.up ? Math.hypot(s.tx - to.x, s.tz - to.z) : Math.hypot(s.bx - to.x, s.bz - to.z);
        this.st = M.collisionWorld.stairs.filter((s) => (this.up ? s.from_deck : s.to_deck) === n.deck && ((s.roles || []).includes('any') || to.crew)).sort((a, b) => near(a) + then(a) - near(b) - then(b))[0];
        if (!this.st) { this.there = true; this.lost = true; return; }
        const s = this.st, lane = (this.up ? 1 : -1) * Math.min(0.38, s.halfW * 0.38);   // where flight() starts
        aim = M._nearestFree((this.up ? s.bx : s.tx) + lane, n.pos.y, this.up ? s.bz + 0.46 : s.tz - 0.46);
      }
      this.aim = aim;
      const way = M._plan(n.pos, aim[0], aim[1]);
      if (way) { this.path = [...way, aim]; this.via = []; return; }
      this.via = [...M._viaDoors(n.deck, n.pos.x, n.pos.z, aim[0], aim[1], to.crew), aim]; this.path = [];
      return;
    }
    const q = this.via.shift();
    const way = M._plan(n.pos, q[0], q[1]);
    if (!way && flat(n.pos, q[0], q[1]) > 2) { this.find = new Seek(M, n.pos, q); return; }   // under 2 m it is a closed door, and doors are walked through
    this.path = [...(way || []), q];
  }
}
