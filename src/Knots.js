// Borrowed Time · COMPANY TO VANISH INTO: in a match, who looks like whom, and where they stand.
//
// Six players could blend in and be picked out every time: hardly anybody else wore their coat, and nearly every group aboard
// was on D Deck. Now each player has whole doubles, coat and face, dealt out over the decks. The guests of A, B and C stand and
// talk in groups from the start. When you blend in and none of your doubles is near, one of them strolls over.
import { spots } from './Holding.js?v=20261223-wheel1';
import { hash01 } from './Look.js?v=20261223-wheel1';
import { FAIR, FIRE } from './Place.js?v=20261223-wheel1';
import { strolls } from './Elsewhere.js?v=20261223-wheel1';

const SHARE = FAIR ? 0.95 : 0.72, MOST = FAIR ? 12 : 5;                                  // of the guests who could wear their clothes; doubles for any one player
const ORDER = ['D', 'C', 'B', 'A', 'Boat', 'E'];               // where players are, most of all
const PACE = 1.5, SPREAD = 0.25;                               // m/s: guests walk on a little in a match, and players a little less (CharacterController.pace)
export const PLAYER_PACE = 1.7;
const BELOW = 6;                                               // guests of the Boat Deck who spend a match on D instead: hardly anybody strolls there who could be a double
const COMES = FAIR ? 34 : 22, NEAR = 4.5, COMPANY = 2, SEATED = 3, TABLES = 7, STAYS = 25, AGAIN = 3000, ABOUT = 18;   // metres, metres, doubles beside you, seconds after you leave, ms
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Which player each guest is a whole double of: Map guest -> index into players. The same on every page. */
export function doubles(all, players) {
  all.filter((n) => n.id >= 13 && n.role === 'passenger' && n.base.guest && !n.base.locked && (n.first?.deck || n.deck) === 'Boat').sort((a, b) => a.base.female - b.base.female || a.id - b.id).forEach((n, i) => { n.below = players.some((p) => p.guest && p.female === n.base.female) && i % 2 === 0 && i < BELOW * 2; });
  const out = new Map(), rank = (n) => { if (FAIR && n.cabinGuest) return n.regular ? 1 : 0; const k = ORDER.indexOf(n.below ? 'D' : n.first?.deck || n.deck); return k < 0 ? 99 : k; };
  for (const female of [true, false]) {
    const ps = players.map((p, i) => [p, i]).filter(([p]) => p.guest && p.female === female); if (!ps.length) continue;
    const pool = all.filter((n) => n.id >= 13 && n.role === 'passenger' && n.base.guest && !n.base.locked && n.base.female === female).sort((a, b) => rank(a) - rank(b) || a.id - b.id);
    const many = Math.min(MOST, Math.max(1, Math.floor(pool.length * SHARE / ps.length))), has = new Map(ps.map(([, i]) => [i, 0])), decks = new Map();
    for (const n of pool) { const k = rank(n); if (!decks.has(k)) decks.set(k, []); decks.get(k).push(n); }
    for (const part of [[...decks].filter(([k]) => k < 4), [...decks].filter(([k]) => k >= 4)]) for (let round = 0; round < pool.length; round++) for (const [k, list] of part) {   // one from every deck in turn, a few more from the full ones
      for (let q = Math.ceil(list.length * 0.2); q > 0; q--) {   // to whoever has fewest on this deck
        const here = (i) => [...out].filter(([n, j]) => j === i && rank(n) === k).length, who = ps.map(([, i]) => i).filter((i) => has.get(i) < many).sort((a, b) => here(a) - here(b) || has.get(a) - has.get(b) || a - b)[0]; if (who == null) break;
        out.set(list.shift(), who); has.set(who, has.get(who) + 1);
      }
    }
  }
  return out;
}

function rooms(M, deck) {
  const area = (q) => Math.abs(q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
  const all = M.shipLoader.data.rooms.filter((r) => r.deck === deck && r.access === 'public' && r.kind !== 'cabins' && area(r.polygon) >= 12 && !/stair/i.test(r.id + ' ' + (r.name || ''))).sort((a, b) => area(b.polygon) - area(a.polygon)).map((r) => r.id);
  return [...all, ...all.slice(0, 2)];
}

/** As the match sets out, on every page alike: groups on every deck players work, and everybody at the same walk. */
export function gatherRound(M, busy) {
  for (const n of M.reserve) if (!M.npcs.includes(n)) M.npcs.push(n);   // the guests of B and C are out of their cabins already
  const free = (n) => n.role === 'passenger' && n.id >= 13 && n.remote == null && !busy(n) && !n.seated && !n.transit && !n.casinoGuest && !n.post && !n.hunting && !n.dead && (n.cabinGuest || !n.isStaticCrowd && n.routine?.length > 1);
  const asked = (n) => n.cabinGuest || n.below; M.knots = {};
  for (const n of M.npcs) if (n.below && n.deck === 'Boat' && free(n)) n.deck = 'D';
  for (const [deck, share] of [['C', 0.8], ['B', 0.8], ['A', 0.8], ['D', 0.4]]) {
    const all = M.npcs.filter((n) => n.deck === deck && free(n)).sort((a, b) => (asked(a) ? 0 : 1) - (asked(b) ? 0 : 1) || a.id - b.id);
    const want = Math.max(all.filter(asked).length, Math.round(all.length * share)); if (want < 3) continue;
    const groups = spots(M, deck, rooms(M, deck)).slice(0, Math.max(1, Math.round(want / 3.5))); if (!groups.length) continue;
    const y = M.shipLoader.getDeckFloor(deck), at = (g, j, wait, turn = 0) => { const [x, z, h] = g.ring[j % g.ring.length]; return { pos: [x, y, z], deck, heading: h + turn, wait }; };
    all.slice(0, want).sort((a, b) => (a.twinOf ?? 9) - (b.twinOf ?? 9) || a.id - b.id).forEach((n, i) => {   // the doubles of one player go to different groups
      const g = groups[i % groups.length], k = g.n++;
      n.routine = k % 4 === 3 && g.next !== g ? [at(g, k * 3, 16 + (n.id * 5) % 17), at(g.next, 1, 9 + (n.id * 3) % 9)] : [at(g, k * 3, 14 + (n.id * 5) % 13), at(g, k * 3, 5 + n.id % 5, 0.5)];
      n.stashed = false; n.stopIdx = 0; n._leg = null; n.pos.set(...n.routine[0].pos); n.root.position.copy(n.pos); n.facing = n.model.rotation.y = n.routine[0].heading; n.waitTimer = 3 + (n.id * 5) % 17;
    });
    M.knots[deck] = groups.map((g) => ({ x: +g.x.toFixed(1), z: +g.z.toFixed(1), room: g.room, n: g.n }));
  }
  evenPace(M);
}
export function evenPace(M) {
  for (const n of M.npcs) if (n.role === 'passenger' && n.remote == null) { n.speed0 ??= n.speed; n.speed = PACE + hash01(n.id, 91) * SPREAD; }
}
// The open ground, where players come in and cross. A name twice is two groups there.
const GROUNDS = ['courtw', 'courtn', 'courts', 'midway', 'station', 'walkn', 'walks', 'courte', 'ferris', 'midway', 'courtn', 'courts', 'courtw', 'midway'].map((r) => 'Fair.' + r), FAR = 48;
/** Every evening at the Fair, on every page alike: the guests the ship keeps in their cabins are out on the grounds. Two stand and talk in each group, the rest stroll from group to group. */
export function turnOut(M) {
  const all = M.reserve.filter((n) => n.cabinGuest && !n.regular).sort((a, b) => (a.twinOf ?? 9) - (b.twinOf ?? 9) || a.id - b.id), groups = spots(M, 'Fair', GROUNDS); if (!groups.length) return;
  const y = M.shipLoader.getDeckFloor('Fair'), at = (g, j, wait, turn = 0) => { const [x, z, h] = g.ring[j % g.ring.length]; return { pos: [x, y, z], deck: 'Fair', heading: h + turn, wait }; };
  all.forEach((n, i) => {
    const g = groups[i % groups.length], k = Math.floor(i / groups.length), near = groups.filter((q) => q !== g && flat(q, g) < FAR).sort((a, b) => flat(a, g) - flat(b, g)).slice(0, 2);
    n.routine = k < 2 || !near.length ? [at(g, k * 3, 14 + (n.id * 5) % 13), at(g, k * 3, 5 + n.id % 5, 0.5)] : [at(g, 6, 5 + n.id % 6), ...near.map((q, j) => at(q, 5 + j * 2, 5 + (n.id * 3) % 6))];
    Object.assign(n, { deck: 'Fair', stashed: false, seated: false, isStaticCrowd: false, stopIdx: 0, _leg: null, path: null, way: null, waitTimer: k < 2 ? 3 + (n.id * 5) % 17 : n.id % 7 });
    n.pos.set(...n.routine[0].pos); n.root.position.copy(n.pos); n.facing = n.model.rotation.y = n.routine[0].heading; if (!M.npcs.includes(n)) M.npcs.push(n);
  });
  M.knots = { Fair: groups.map((g) => ({ x: +g.x.toFixed(1), z: +g.z.toFixed(1), room: g.room, n: 3 })) };
}
/** The match is over: their own walk again. After NPCManager.resetVoyage has put the rest back. */
export function asBefore(M) { for (const n of new Set([...M.npcs, ...(M.reserve || [])])) if (n.speed0 != null) { if (n.mix?.chair) n.seated = n.isStaticCrowd = false; n.speed = n.speed0; n.speed0 = null; n.mix = null; if (n.first && !n.seated && !n.isStaticCrowd && !n.transit) { n.routine = n.first.routine; n.deck = n.first.deck; n.pos.copy(n.first.pos); n.root.position.copy(n.pos); n.stopIdx = 0; n.waitTimer = 0; n._leg = null; } } }

/** In a match: can any player see this place? Nobody may be put there, or taken away, while they can. */
const STEP = 3, AHEAD = [[0, 0], [STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]];   // somebody running round the corner sees it a moment from now
export function inView(m, deck, p) {
  if (!m?.on) return false; const y = p.y + 1.5, look = (d, q) => d === deck && flat(q, p) < 34 && AHEAD.some(([dx, dz]) => m.M.collisionWorld.sight(deck, { x: q.x + dx, y, z: q.z + dz }, { x: p.x, y, z: p.z }, 0.02) === 1);
  return look(m.L.player.currentDeck, m.L.player.position) || [...m.rivals.values()].some((r) => r.n && !r.left && look(r.n.deck, r.n.pos));
}

/** The page that runs the ship: this player has just blended in there. While they stay, two of their doubles stand with them. */
export class Mixer {
  constructor(match) { this.match = match; this.last = new Map(); this.out = new Set(); this.log = []; }
  /** The boats are loading, or the Fair is on fire: nobody comes to sit with you now, and those who did run with the rest. */
  _over() { return this.match.M.evacuating || FAIR && (this.match.L.run?.fairSec || 0) >= FIRE; }
  _seen(deck, p) {
    return inView(this.match, deck, p);
  }
  ask(seat, d) {
    const M = this.match.M, t = performance.now(), i = this.match.deal?.seats.findIndex((s) => s.seat === seat), y = M.shipLoader.getDeckFloor(d?.d);
    if (!(i >= 0) || this._over() || !Number.isFinite(d?.x) || !Number.isFinite(d?.z) || !Number.isFinite(y)) return;
    const at = { x: d.x, y, z: d.z }, all = M.npcs.filter((n) => n.twinOf === i && !n.down && !n.dead && !n.stashed), here = (n) => n.deck === d.d && Math.abs(n.pos.y - y) < 1.2;
    for (const n of all) if (n.mix?.seat === seat && here(n) && (flat(n.mix, at) < NEAR || flat(n.pos, at) < COMES)) {
      n.mix.till = t + STAYS * 1000; if (n.mix.chair) continue;
      if (d.s === 2) { if (flat(n.mix, at) < ABOUT) continue; const to = this._about(n, at, d.d); if (to) this._send(n, to, y, d.d); continue; }
      if (d.s) { const c = this._chair(n, at, d.d); if (c) { n.mix.chair = c.m; this._send(n, c.to, y, d.d); } continue; }
      if (flat(n.mix, at) < 2.6) continue;
      const to = this._place(n, at, d.d); if (to) this._send(n, to, y, d.d);   // you are walking with somebody: so are they
    }
    if (t - (this.last.get(seat) ?? -1e9) < AGAIN || all.filter((n) => d.s === 2 ? n.mix ? n.mix.seat === seat && flat(n.mix, at) < ABOUT : here(n) && !n.seated && flat(n.pos, at) < ABOUT : d.s ? n.mix ? n.mix.seat === seat && n.mix.chair && flat(n.mix, at) < TABLES + 1 : here(n) && n.seated && flat(n.pos, at) < TABLES : n.mix ? n.mix.seat === seat && here(n) && (flat(n.mix, at) < NEAR || flat(n.pos, at) < COMES) : here(n) && flat(n.pos, at) < NEAR).length >= (d.s === 1 ? SEATED : COMPANY)) return; this.last.set(seat, t);
    const idle = all.filter((n) => n.owner == null && !n.mix && !n.talking && !this.match._part(n)), free = idle.filter((n) => strolls(M, n)), by = free.filter((n) => here(n) && flat(n.pos, at) < COMES).sort((a, b) => flat(a.pos, at) - flat(b.pos, at));
    let n = by[0], moved = false;
    if (!n) {   // none of them on this deck: one comes round a corner that nobody has in view
      n = free.find((q) => !q.stays && !this._seen(q.deck, q.pos)) || FAIR && idle.find((q) => !q.stays && (q.seated || q.isStaticCrowd) && !q.casinoGuest && !q.transit && !this._seen(q.deck, q.pos)); if (!n) return;
      // somewhere guests walk to anyway: they can get here from there
      let p = null; const stops = M.npcs.flatMap((q) => q.deck === d.d && q.role === 'passenger' && !q.mix && !q.seated ? (q.routine || []).filter((r) => r.pos && Math.abs(r.pos[1] - y) < 0.5 && (!r.deck || r.deck === d.d)).map((r) => ({ x: r.pos[0], y, z: r.pos[2] })) : []).filter((q) => flat(q, at) > 5 && flat(q, at) < 30).sort((u, w) => flat(u, at) - flat(w, at)).slice(0, 40);
      for (let k = 0; k < stops.length && !p; k++) { const [x, z] = M._nearestFree(stops[k].x, y, stops[k].z), q = { x, y, z }; if (M._free(x, y, z) && !M.npcs.some((o) => o.deck === d.d && !o.stashed && flat(o.pos, q) < 0.8) && !this._seen(d.d, q)) p = q; }
      for (let k = 0, plans = 0; k < 40 && plans < 3 && !p; k++) {
        const a = Math.random() * 6.283, r = FAIR && k > 14 ? 35 + Math.random() * 9 : 6 + Math.random() * 14, q = { x: at.x + Math.sin(a) * r, y, z: at.z + Math.cos(a) * r };
        if (M._free(q.x, y, q.z) && !this._seen(d.d, q)) { plans++; if (M._clear(y, q.x, q.z, at.x, at.z) || M._plan(q, at.x, at.z)) p = q; }
      }
      if (!p) return; moved = true; n.deck = d.d; n.pos.set(p.x, y, p.z); n.root.position.copy(n.pos); n.path = null; if (n.seated || n.isStaticCrowd) { n.seated = n.isStaticCrowd = false; n.seatHipFixed = undefined; if (n.bt29) n.bt29.seatStyle = n.bt29.seatHip = null; }
    }
    const c = d.s === 1 && this._chair(n, at, d.d), to = c ? c.to : d.s === 2 ? this._about(n, at, d.d) : this._place(n, at, d.d) || (moved ? [at.x, at.z, 0] : null); if (!to) return;
    n.mix = { seat, chair: c ? c.m : null, routine: moved ? this._stay(n, d.d, y) : n.routine, stopIdx: moved ? 0 : n.stopIdx, till: t + STAYS * 1000 };
    this._send(n, to, y, d.d); this.out.add(n); this.log.push([seat, n.id, d.d, moved ? 'from elsewhere' : 'strolled']);
  }
  /** A free chair, at your table or the ones beside it, and where to stand to take it. */
  _chair(n, at, deck) {
    const m = this.match, M = m.M, taken = [at, m.L.player.position, ...[...m.rivals.values()].map((r) => r.n.pos), ...M.npcs.filter((q) => q !== n && q.deck === deck && !q.stashed && (q.seated || q.dead)).map((q) => q.pos)], held = new Set(M.npcs.map((q) => q.mix?.chair).filter(Boolean));
    const s = M.shipLoader.data.markers.filter((q) => q.kind === 'seat' && q.deck === deck && !held.has(q) && Math.abs(q.pos[1] - at.y) < 1.2).map((q) => [Math.hypot(q.pos[0] - at.x, q.pos[2] - at.z), q]).filter(([r, q]) => r < TABLES && !taken.some((p) => Math.hypot(p.x - q.pos[0], p.z - q.pos[2]) < 0.5)).sort((a, b) => a[0] - b[0])[0]?.[1]; if (!s) return null;
    const h = s.heading || 0, [x, z] = M._nearestFree(s.pos[0] + Math.sin(h) * 0.7, at.y, s.pos[2] + Math.cos(h) * 0.7); return { m: s, to: [x, z, h + Math.PI] };
  }
  /** There: down into the chair. */
  _sit(n, dt) {
    const x = n.mix, m = x.chair; if (n.seated || !m) return; if (!x.down && flat(n.pos, x) > 0.85) return;
    if (!x.down) { x.down = 0.001; x.from = [n.pos.x, n.pos.z]; n.isStaticCrowd = true; n.huntSpeed = 0; }
    x.down = Math.min(1, x.down + dt * 2); n.pos.x = x.from[0] + (m.pos[0] - x.from[0]) * x.down; n.pos.z = x.from[1] + (m.pos[2] - x.from[1]) * x.down; n.facing = n.model.rotation.y = (m.heading || 0) + Math.PI;
    if (x.down === 1) { n.pos.y = m.pos[1]; n.seated = true; if (n.bt29) n.bt29.seatStyle = n.bt29.seatHip = null; }
  }
  _rise(n) { const x = n.mix; if (!x?.down) return; n.seated = n.isStaticCrowd = false; n.pos.x = x.x; n.pos.z = x.z; }
  _place(n, at, deck) {
    const M = this.match.M, y = at.y, people = [...M.npcs.filter((q) => q !== n && q.deck === deck && !q.stashed).map((q) => q.mix || q.pos), at];
    for (let k = 0; k < 24; k++) {
      const a = Math.atan2(n.pos.x - at.x, n.pos.z - at.z) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.5, r = 1 + (k % 3) * 0.35, x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r;
      if (M._free(x, y, z) && !people.some((q) => Math.hypot(q.x - x, q.z - z) < 0.62)) return [x, z, a + Math.PI];
    }
    return null;
  }
  /** The Fair is wide and open: two of them stroll about near you all the time, so that they are at hand when you blend in. With a group if there is one. */
  _about(n, at, deck) {
    const M = this.match.M, g = (M.knots?.[deck] || []).filter((q) => flat(q, at) < ABOUT - 2 && !this._held(q, n)).sort((a, b) => flat(a, at) - flat(b, at))[0], to = g && this._place(n, { x: g.x, y: at.y, z: g.z }, deck); if (to) return to;
    for (let k = 0; k < 16; k++) { const a = Math.random() * 6.283, r = 5 + Math.random() * 7, x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r; if (M._free(x, at.y, z) && M._clear(at.y, at.x, at.z, x, z)) return [x, z, Math.random() * 6.283]; }
    return null;
  }
  /** Another double of the same player stands there already. */
  _held(g, n) { return [...this.out].some((q) => q !== n && q.mix && q.twinOf === n.twinOf && flat(q.mix, g) < 2.5); }
  _send(n, to, y, deck) {
    const stop = (turn) => ({ pos: [to[0], y, to[1]], deck, heading: to[2] + turn, wait: 9 });
    n.mix.x = to[0]; n.mix.z = to[1]; n.routine = [stop(0.25), stop(-0.3)]; n.stopIdx = 0; n.waitTimer = 0; n._leg = null;
  }
  /** Come from another deck: afterwards they join the groups of this one. */
  _stay(n, deck, y) {
    const gs = this.match.M.knots?.[deck]; if (!gs?.length) return [{ pos: [n.pos.x, y, n.pos.z], deck, heading: 0, wait: 12 }, { pos: [n.pos.x, y, n.pos.z], deck, heading: 1.5, wait: 9 }];
    return [0, 1].map((k) => { const g = (FAIR ? [...gs].sort((p, q) => flat(p, n.pos) - flat(q, n.pos)) : gs)[(FAIR ? k : n.id + k) % gs.length], a = n.id * 2.4, [x, z] = this.match.M._nearestFree(g.x + Math.sin(a) * 1.2, y, g.z + Math.cos(a) * 1.2); return { pos: [x, y, z], deck, heading: Math.atan2(g.x - x, g.z - z), wait: 15 + n.id % 9 }; });
  }
  after(dt = 0.016) { const t = performance.now(), gone = this._over(); for (const n of this.out) if (!n.mix) this.out.delete(n); else if (n.dead) { n.mix = null; this.out.delete(n); } else if (t > n.mix.till || gone) { this._rise(n); if (gone && !FAIR) n.leaveAt = (this.match.M.evacClock || 0) + 1; if (!gone) { n.routine = n.mix.routine; n.stopIdx = n.mix.stopIdx % n.routine.length; n._leg = null; n.waitTimer = 0; } n.mix = null; this.out.delete(n); } else this._sit(n, dt); }
}
