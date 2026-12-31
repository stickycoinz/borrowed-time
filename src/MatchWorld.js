// Borrowed Time · WHAT EVERYBODY SHARES in a match: the clock, the stories, the bodies, the loot, the doors, the boats.
//
//   The host runs the stories (Evening.js, Play.js). It tells the others how each one stands, as plain fields, whenever that changes.
//   A player who steps in does it on their own page, at once, by the same code as alone. What it changed in a story is then sent to the
//   host as a list of "this was so, now it is so", with where they stood. If somebody else was quicker, the host says no: the page takes
//   the story as it really is, and gives back what it had been paid.
//   Each page also keeps its own copy of every script, a step behind the host's and with its mouth shut. If the host goes, the next one
//   carries on from the line it had reached.
import { CLOCK_RATE } from './LivingSlice.js?v=20261223-wheel1';
import { LAUNCH } from './Sinking.js?v=20261223-wheel1';
import { now } from './Net.js?v=20261223-wheel1';
import { Errand } from './Elsewhere.js?v=20261223-wheel1';
import { FAIR } from './Place.js?v=20261223-wheel1';
import { FairShare } from './FairMatch.js?v=20261223-wheel1';

const SNAP_MS = 220, WORLD_MS = 700, AGAIN_MS = 4000, HOLD_MS = 600, REACH = 6;
const CLOCK = FAIR ? 'fairSec' : 'clockSec', LAST = FAIR ? 1080 : 360, PACE = FAIR ? 1 : CLOCK_RATE, HOP = FAIR ? 12 : 4, SLIP = FAIR ? 0.9 : 0.3;
const NOT = new Set(['E', 'L', 'O', 'H', 'roll', 'it', 'until', 'people', 'things', 'shape', 'id', 'who', 'ready', 'short', 'words', 't', 'nooks', 'q', 'pins', 'next', 'dressed', 'mem', 'was', 'spoken', 'asked', 'last', 'doors', 'track', 'steps', 'no', 'broken', 'hushed', 'wasLocked', 'props', 'held', 'box', 'stand', 'mess']);
const NOT_WHO = new Set(['n', 'key', 'full', 'known', 'studied', 'quiet', 'head', 'nodQ', 'at']), TICKING = new Set(['hold', 't', 'foundT', 'pack']);
const plain = (v) => { const p = Object.getPrototypeOf(v); return p === Object.prototype || p === null; };
const J = JSON.stringify;

export class World {
  constructor(M) {
    Object.assign(this, { M, L: M.L, base: new Map(), wait: new Map(), said: new Map(), calls: [], known: new Set(), mineTaken: new Map(), won: 0, act: 0, tSnap: 0, tWorld: 0, tHold: 0, doors: new Map(), wantDoor: new Map(), refused: 0, applied: 0, off: 0, seatsSold: 0, glassSeat: null, fair: null }); if (FAIR) this.fair = new FairShare(this);
  }
  get E() { return this.L.evening; }
  get net() { return this.M.net; }
  get me() { return this.M.me; }
  npc(id) { return (this.byId ||= new Map([...this.M.M.npcs, ...this.M.M.reserve].filter((n) => n.remote == null).map((n) => [n.id, n]))).get(id); }

  begin(late) {
    this.byId = null; this.known = new Set(this.takenNow()); this.won = 0; this.time0 = this.time; this.late = late; this.fair?.begin();
    for (const S of this.stories()) this.base.set(S.k, this.flat(S.get()));
    if (late) this.mineBack();
  }

  // ---------------------------------------------------------------- the clock
  get time() { return this.L.run?.[CLOCK] ?? 0; }
  clock(v, t, off) {
    const r = this.L.run; if (!r) return; const due = Math.min(LAST, v + (now() - t - off) / 1000 * PACE), d = due - r[CLOCK];
    this.drift = d; if (Math.abs(d) > HOP) r[CLOCK] = due; else if (Math.abs(d) > SLIP) r[CLOCK] += d * 0.15;
  }

  // ---------------------------------------------------------------- who is about
  players() {
    const L = this.L, p = L.player, out = [];
    if (!this.M.pvp.finished && !this.M.pvp.dying) out.push({ id: this.me, deck: p.currentDeck, x: p.position.x, y: p.position.y, z: p.position.z, hidden: !!p.isHiding, live: L.mode === 'live' && !L.takedown?.brig?.inside, busy: !!(L.oneGlass?.busy || p.inLift || p.activeStair || L.isModalOpen()) });
    for (const r of this.M.rivals.values()) if (r.live && !r.dead && !r.done && r.n.buf.length) out.push({ id: r.seat, deck: r.n.deck, x: r.n.pos.x, y: r.n.pos.y, z: r.n.pos.z, hidden: !!(r.flags & 1), live: true, busy: !!(r.flags & (8 | 32)) });
    return out;
  }
  anyoneNear(n, r) { return this.players().some((p) => p.deck === n.deck && Math.hypot(p.x - n.pos.x, p.z - n.pos.z) < r); }

  // ---------------------------------------------------------------- a story as plain fields
  enc(v, S, deep = 0) {
    if (v == null || typeof v === 'boolean') return v ?? null;
    if (typeof v === 'number') return v === Infinity ? { $i: 1 } : Number.isFinite(v) ? Math.round(v * 100) / 100 : null;
    if (typeof v === 'string') return v === 'you' ? 'p' + this.me : v;
    if (typeof v !== 'object' || deep > 5) return undefined;
    if (v.bt29 && v.id != null) return { $n: v.id };
    if (S && deep > 0) { const i = S.things?.indexOf(v); if (i >= 0) return { $t: v.id }; if (v.key && S.people?.[v.key] === v) return { $p: v.key }; }
    if (Array.isArray(v)) return v.map((x) => this.enc(x, S, deep + 1) ?? null);
    if (v instanceof Set) return { $s: [...v].map((x) => this.enc(x, S, deep + 1)) };
    if (!plain(v)) return undefined;
    const o = {}; for (const [k, x] of Object.entries(v)) { const e = this.enc(x, S, deep + 1); if (e !== undefined) o[k] = e; } return o;
  }
  dec(v, S) {
    if (v == null) return v;
    if (typeof v === 'string') return v === 'p' + this.me ? 'you' : v;
    if (typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map((x) => this.dec(x, S));
    if (v.$i) return Infinity; if (v.$n != null) return this.npc(v.$n); if (v.$t) return S?.things.find((x) => x.id === v.$t) || null; if (v.$p) return S?.people[v.$p] || null; if (v.$s) return new Set(v.$s.map((x) => this.dec(x, S)));
    const o = {}; for (const [k, x] of Object.entries(v)) o[k] = this.dec(x, S); return o;
  }
  flat(o) { const m = new Map(); for (const [a, g] of Object.entries(o)) for (const [b, v] of Object.entries(g)) { if (a === 'f') { m.set('f|' + b, J(v)); continue; } for (const [c, x] of Object.entries(v || {})) if (!TICKING.has(c)) m.set(a + '|' + b + '|' + c, J(x)); } return m; }

  /** Everything shared, one codec each: { k, get(), put(path, value), take(whole) } */
  stories() {
    const on = this.E.on; if (this._for === on && this._codecs) return this._codecs;
    this._for = on; return this._codecs = [...on.map((S, i) => this._story(S, i)), this._step()];
  }
  _story(S, i) {
    const W = this;
    return { k: 's' + i, S, get() {
      const f = {}, t = {}, p = {};
      for (const [k, v] of Object.entries(S)) if (!NOT.has(k) && k[0] !== '_') { const e = W.enc(v, S, 1); if (e !== undefined) f[k] = e; }
      for (const x of S.things) { const o = t[x.id] = {}; for (const [k, v] of Object.entries(x)) if (k !== 'legs' && k !== 'meet') { const e = W.enc(v, S, 1); if (e !== undefined) o[k] = e; } }
      for (const q of Object.values(S.people)) { const o = p[q.key] = {}; for (const [k, v] of Object.entries(q)) if (!NOT_WHO.has(k)) { const e = W.enc(v, S, 1); if (e !== undefined) o[k] = e; } }
      return { f, t, p };
    }, put([a, b, c], v) {
      if (a === 'f') S[b] = W.dec(v, S); else if (a === 't') { let x = S.things.find((y) => y.id === b); if (!x) S.things.push(x = { id: b }); x[c] = W.dec(v, S); } else if (a === 'p' && S.people[b]) S.people[b][c] = W.dec(v, S);
    }, extra() {
      const e = {}; for (const q of Object.values(S.people)) { const r = q.n?.errand; if (r?.to) e[q.key] = [r.to.deck, r.to.x, r.to.z, r.to.h ?? null, r.to.crew ? 1 : 0, r.speed, r.there ? 1 : 0].map((v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v); }
      return { e, g: S.track ? [S.no, S.track, S.steps] : null };
    }, take(d) {
      for (const k of S.ahead || []) if (k in d.f) S[k] = W.dec(d.f[k], S);
      if (d.g && S.track) W.shadow(S, d.g);
      for (const x of [...S.things]) if (!d.t[x.id]) S.things.splice(S.things.indexOf(x), 1);
      for (const [k, v] of Object.entries(d.f)) S[k] = W.dec(v, S);
      for (const id of Object.keys(d.t)) if (!S.things.some((x) => x.id === id)) S.things.push({ id });
      for (const [id, o] of Object.entries(d.t)) { const x = S.things.find((y) => y.id === id); for (const [k, v] of Object.entries(o)) x[k] = W.dec(v, S); }
      for (const [key, o] of Object.entries(d.p)) { const q = S.people[key]; if (q) for (const [k, v] of Object.entries(o)) q[k] = W.dec(v, S); }
      for (const [key, [deck, x, z, h, crew, speed, there]] of Object.entries(d.e || {})) {
        const n = S.people[key]?.n; if (!n) continue; let r = n.errand;
        if (!r) r = new Errand(W.M.M, n, { deck, x, z, h, crew: !!crew }, speed);
        else if (r.to.deck !== deck || Math.abs(r.to.x - x) > 0.02 || Math.abs(r.to.z - z) > 0.02) r.go({ deck, x, z, h, crew: !!crew }); else r.to.h = h;
        r.speed = speed; r.there = !!there;
      }
    } };
  }
  _step() {
    const W = this, st = () => W.E.step;
    return { k: 'step', get() {
      const d = {}, b = {}, me = W.me;
      for (const x of st().dosed) d[x.n.id] = { t: Math.round(x.t), done: !!x.done, who: x.who ?? me };
      for (const x of st().bodies) b[x.n.id] = { t: Math.round(x.t), who: x.mine ? me : x.who ?? -1, by: x.by?.id ?? null, found: !!x.found, foundT: Math.round(x.foundT || 0), w: x.w ?? null, searched: !!x.searched, gone: !!x.gone };
      return { d, b };
    }, put([a, id, c], v) {
      const n = W.npc(+id); if (!n) return;
      if (a === 'd') { let x = st().dosed.find((y) => y.n === n); if (!x) st().dosed.push(x = { n, t: 14 }); x[c] = v; }
      else { const x = st().bodies.find((y) => y.n === n); if (!x) return; if (c === 'w' || c === 'by') { x[c] = c === 'by' ? W.npc(v) : v; return; } if (c === 'found' && v && !x.found) { x.found = true; x.foundT = 0; queueMicrotask(() => st()._found(x, W.npc(x.w))); return; } if (c !== 'who') x[c] = v; }
    }, extra: () => ({}), take(d) {
      for (const [id, o] of Object.entries(d.d)) { const n = W.npc(+id); let x = st().dosed.find((y) => y.n === n); if (!x) st().dosed.push(x = { n }); Object.assign(x, o); }
      for (const [id, o] of Object.entries(d.b)) {
        const n = W.npc(+id); let x = st().bodies.find((y) => y.n === n);
        if (!x) { st().bodies.push(x = { n, at: n.pos.clone(), was: {}, found: false }); if (st().with === n) st()._endTalk(); }
        const fresh = o.found && !x.found; Object.assign(x, o, { mine: o.who === W.me, by: W.npc(o.by) }); if (fresh) st()._found(x, W.npc(o.w));
        if (x.gone) n.stashed = true;
      }
    } };
  }

  /** The script here goes to where the host's is, without a word. */
  shadow(S, [no, track, steps]) {
    const E = this.E; E.shadow = true;
    try {
      if (S.no !== no) { S.no = no; S.track = track; S.steps = 0; S.it = S[track[0]](...track.slice(1)); S.broken = false; }
      for (let i = 0; i < 200 && S.steps < steps && S.it && !S.broken; i++) { const r = S.it.next(); S.until = r.value || null; S.steps++; if (r.done) S.it = null; }
    } catch (e) { S.broken = true; console.warn('[Match] lost the thread of', S.id, e.message); } finally { E.shadow = false; }
  }

  // ---------------------------------------------------------------- the host tells
  tell(force) {
    const t = now();
    for (const C of this.stories()) {
      const d = C.get(), x = C.extra(), key = J([[...this.flat(d)], x.g, x.e]), was = this.said.get(C.k);
      if (!force && was && was[0] === key && t - was[1] < AGAIN_MS) continue;
      this.said.set(C.k, [key, t]); this.net.snap(C.k, { ...d, ...x });
    }
  }
  tellWorld(force) {
    const m = this.L.muster, O = this.L.oneGlass, d = { known: [...this.known], doors: [...this.doors], seats: this.seatsSold, owners: this.M.M.npcs.filter((n) => n.owner != null).map((n) => [n.id, n.owner]), pvp: this.M.pvp.share(), deals: this.M.pvp.deals.share(), st: this.M.pvp.contest.share(),
      boats: (m?.boats || []).map((b) => [b.name, b.state, Math.round(b.t * 10) / 10, b.next, b.aboard.map((n) => [n.id, n.aboard.k, n.seated ? 1 : 0])]), crews: (m?.crews || []).map((c) => [c.n.id, c.b.name, c.lead ? 1 : 0, c.x, c.z, c.gone ? 1 : 0]), glass: this.glassOut(O) };
    const key = J(d), t = now(); if (!force && this.wKey === key && t - (this.wAt || 0) < AGAIN_MS) return; this.wKey = key; this.wAt = t; this.net.snap('w', d);
  }
  say(d) { if (this.M.isHost && !this.E.shadow) this.net.ev('say', d); }

  // ---------------------------------------------------------------- everybody else hears
  snap(m) {
    if (this.M.isHost || !this.M.on) return;
    if (m.k === 'w') return this.takeWorld(m.d); if (m.k === 'f') return this.fair?.take(m.d);
    if (this.wait.has(m.k)) return;                       // I have just changed this one, and nobody has said yes or no yet
    this.flush(); if (this.wait.has(m.k)) return;
    const C = this.stories().find((c) => c.k === m.k); if (!C) return;
    const who = C.S && Object.values(C.S.people).some((p) => p.n.talking);
    C.take(m.d); this.base.set(C.k, this.flat(C.get())); this.got = (this.got || 0) + 1; if (who) this.L._updateLiveHudText?.();
  }
  takeWorld(d) {
    for (const k of d.known) if (!this.known.has(k)) { this.known.add(k); this.emptied(k); }
    for (const [id, open] of d.doors) if (this.doors.get(id) !== open) { this.doors.set(id, open); this.wantDoor.set(id, [open, now() + 4000]); }
    this.seatsSold = d.seats; const own = new Map(d.owners);
    for (const n of this.M.M.npcs) if (n.remote == null && n.owner !== this.me && (n.owner ?? null) !== (own.get(n.id) ?? null) && own.get(n.id) !== this.me) { n.owner = own.get(n.id) ?? null; n.puppet = true; }
    this.boats = d; this.M.pvp.told(d.pvp); this.M.pvp.deals.told(d.deals); this.M.pvp.contest.told(d.st); this.glassIn(d.glass);
  }
  heard({ from, k, d }) {
    if (!this.M.on) return; const host = from === this.net.host, mine = from === this.me;
    if (k === 'p.own') return this.M.own(from, d);
    if (k === 'p.look') { if (!mine) this.M.redress(from, d); return; }
    if (k === 'p.take') return this.took(from, d);
    if (k === 'p.door') { if (!mine) { this.doors.set(d.i, !!d.o); this.wantDoor.set(d.i, [!!d.o, now() + 4000]); } else this.doors.set(d.i, !!d.o); return; }
    if (k.startsWith('f.')) return this.fair?.heard(from, k, d);
    if (k === 'p.seat') { this.seatsSold++; if (!mine) this.L.hud?.showToast?.('Somebody has paid for a seat · The price has gone up'); return; }
    if (k === 'say' && host && !mine) return this.hear(d);
    if (k === 'act' && this.M.isHost) return this.judge(from, d);
    if (k === 'ack' && host) return this.answer(d);
    if (k === 'hold' && this.M.isHost) return this.held(from, d);
    if (k === 'mix') { if (this.M.isHost) this.M.mixer.ask(from, d); return; }   // somebody has blended in (Knots.js)
    if (k === 'tell' && host) return this.E.step.toast(d.x);
    if (k === 'caught' && host) return this.L._caught(d.by, d.o);
    if (k.startsWith('glass')) return this.glass(k, from, d);
    if (k === 'v.take' || k === 'v.no' || k === 'p.pair' || k === 'p.free') { const m = k === 'p.free' && d.s === from && [...(this.L.force?.takes || [])].some((t) => t.d.s === d.s && t.d.by === d.by && t.d.f && t.broke == null); this.L.force?.heard(from, k, d); if (m) this.M.pvp.deals.stopped(d.by, d.s); return; }
    if (/^(p\.(aim|shot|hit)|v\.(shot|miss))$/.test(k)) return this.L.gun?.heard(from, k, d);
    if (k === 'v.fist' || k === 'p.fist') return this.L.fists?.heard(from, k, d);
    if (k === 'v.pick' || k === 'p.pick' || k === 'p.drop') return this.L.fists?.moves.heard(from, k, d);
    if (k === 'p.lock') { if (!mine) this.L.takedown?.shut(d.i, !!d.on); return; }
    if (/^p\.(smoke|copy|unlike|decoy)$/.test(k)) return this.L.tools?.powers.heard(from, k, d);
    if (k === 'p.slam') return this.L.slams?.heard(from, d);
    this.M.pvp.heard(from, k, d);
  }
  hear(d) {
    const S = d.i != null ? this.E.on[d.i] : null;
    if (S?.say) { const h = S.hushed; S.hushed = !!d.h; S.say(d.p, d.k, d.x); S.hushed = h; return; }
    const n = this.npc(d.n); if (!n) return;
    if (d.k) { this.E.speak(n, d.k); for (const T of this.E.on) if (T._learn && T.things) for (const x of T.things) if (x.legs && !T._done(x)) T._learn(x, ...T._pair(x)); } else this.E.say(n, d.w, d.x, d.s);
  }

  // ---------------------------------------------------------------- stepping in, from a page that does not run the ship
  /** Something a story did on this page because of this player, that the host has to do as well. */
  call(S, m, a) { if (this.M.guest && !this.E.shadow) this.calls.push([S ? this.E.on.indexOf(S) : -1, m, a]); }
  flush() {
    if (!this.M.guest) return; const s = [];
    for (const C of this.stories()) {
      if (this.wait.has(C.k)) continue; const is = this.flat(C.get()), was = this.base.get(C.k), ch = [];
      for (const [p, v] of is) if (was?.get(p) !== v) ch.push([p, was?.get(p) ?? null, v]);
      if (ch.length) { s.push([C.k, ch]); this.base.set(C.k, is); }
    }
    if (!s.length && !this.calls.length) return;
    const id = ++this.act, p = this.L.player; for (const [k] of s) this.wait.set(k, id);
    this.pending ||= new Map(); this.pending.set(id, { id, s, c: this.calls, won: this.won, at: now() }); this.calls = []; this.won = 0;
    this.net.ev('act', { id, s, c: this.pending.get(id).c, at: [p.currentDeck, Math.round(p.position.x * 100) / 100, Math.round(p.position.z * 100) / 100] }, -1);
  }
  /** Is it still as they saw it? */
  judge(from, d) {
    const no = (why) => { this.refused++; this.net.ev('ack', { id: d.id, no: why }, from); this.said.clear(); this.tell(); };
    if (!Array.isArray(d.s) || !Array.isArray(d.c) || d.c.length > 40) return no('shape');
    const codecs = this.stories(), r = this.M.rivals.get(from); if (!r || r.dead || r.done) return no('gone');
    for (const [k, ch] of d.s) {
      const C = codecs.find((c) => c.k === k); if (!C) return no('story'); const is = this.flat(C.get()), touched = new Set();
      for (const [p, was] of ch) {
        const w = p.split('|'); if ((w[2] === 'holder' || w[1] === 'stage' && w[0] === 'f' || w[2] === 'searched' || w[2] === 'paid') && (is.get(p) ?? null) !== was) return no(p);
        if (w[2] === 'holder' && ch.find((c) => c[0] === p)[2] !== J('p' + from) && was !== J('p' + from)) return no('not theirs: ' + p);
        if (k === 'step') touched.add(this.npc(+w[1])); else if (w[0] === 't' && w[2] === 'holder') { const h = JSON.parse(was || 'null'), x = C.S.things.find((y) => y.id === w[1]), n = C.S.people[h]?.n; if (n) touched.add(n); else if (h === 'hidden' && x?.spot) touched.add({ deck: x.spot.deck, pos: x.spot }); }
      }
      for (const n of touched) if (n && !this.near(r, n)) return no('out of reach');
    }
    for (const [k, ch] of d.s) { const C = codecs.find((c) => c.k === k); for (const [p, , v] of ch) C.put(p.split('|'), JSON.parse(v)); }
    for (const [i, m, a] of d.c) {
      if (m === 'send') { const n = this.npc(a[0]); if (n?.part && n.owner == null) this.E.send(n, a[1], a[2]); }
      else if (m === 'cut') { const S = this.E.on[i]; if (S && /^_[a-zA-Z]+$/.test(a[0]) && typeof S[a[0]] === 'function') S.cut(...a); }
    }
    this.applied++; this.net.ev('ack', { id: d.id }, from); this.tell();
  }
  near(r, n) { const b = r.n.buf.at(-1) || { deck: r.n.deck, ...r.n.pos }; return b.deck === n.deck && Math.hypot(b.x - n.pos?.x || 0, b.z - n.pos?.z || 0) < REACH || (n.buf?.length && n.buf.some((q) => q.deck === b.deck && Math.hypot(q.x - b.x, q.z - b.z) < REACH)); }
  /** Something I did has not been agreed to yet, or was turned down a moment ago. */
  get unsettled() { return this.M.guest && !!(this.wait.size || this.pending?.size || now() - (this.noAt || -1e9) < 5000 || this.stories().some((C) => { const was = this.base.get(C.k); return was && [...this.flat(C.get())].some(([p, v]) => was.get(p) !== v); })); }
  answer(d) {
    const p = this.pending?.get(d.id); if (!p) return; this.pending.delete(d.id);
    for (const [k, id] of [...this.wait]) if (id === d.id) this.wait.delete(k);
    if (!d.no) return;
    this.lastNo = d.no; this.noAt = now(); if (p.won) this.back(p.won); this.L.hud?.showToast?.('Too late · Somebody was there before you'); this.L.audio?.playLocked?.(); if (p.s.some(([k, ch]) => k === 'step' && ch.some((c) => c[0].startsWith('d|')))) this.E.step.doses++;
  }
  back(sum) { const r = this.L.run; r.haul = Math.max(0, r.haul - sum); if (this.L.dom?.haulVal) this.L.dom.haulVal.textContent = '$' + Math.round(r.haul).toLocaleString('en-US'); }
  lost(m) { if (m.k === 'act') { for (const p of this.pending?.values() || []) if (now() - p.at > 1000) this.resend(p); } }
  unsent(o) { if (['ev'].includes(o.t) && o.k !== 'hold') (this.later ||= []).push(o); }
  resend(p) { this.net.ev('act', { id: p.id, s: p.s, c: p.c, at: null }, -1); }

  // ---------------------------------------------------------------- pockets, jewels, the strongbox
  takenNow() {
    const r = this.L.run, out = []; for (const id of this.M.I.lootCollected) out.push('loot:' + id); for (const id of r.pickpocketedIds) out.push('pick:' + id);
    if (r.hasAshworthKey && this.L.cast.ashworth) out.push('pick:' + this.L.cast.ashworth.id); if (r.safeCracked) out.push('box'); const w = this.L.oneGlass?.has; const q = this.E.on.find((S) => S.q?.letter)?.q.letter; if (q && ['on', 'done'].includes(q.stage)) out.push('letter'); if (w && this.L.oneGlass.vacant) for (const k of ['comb', 'bill', 'bag']) if (w.has(k)) out.push('glass:' + k); return out;
  }
  takes() {
    let won = this.won, sent = false;
    for (const k of this.takenNow()) if (!this.known.has(k)) { this.known.add(k); this.mineTaken.set(k, won); won = 0; sent = true; this.net.ev('p.take', { k }); }
    if (sent) this.won = 0;
  }
  took(from, { k }) {
    if (typeof k !== 'string') return;
    if (from === this.me) { this.mineTaken.delete(k); return; }
    if (this.mineTaken.has(k)) { const won = this.mineTaken.get(k); this.mineTaken.delete(k); if (won) this.back(won); this.L.hud?.showToast?.('Too late · Somebody had it first'); if (k === 'box') this.L.run.safeCracked = false; }
    this.known.add(k); this.emptied(k, from);
  }
  emptied(k) {
    const L = this.L, r = L.run, id = k.slice(k.indexOf(':') + 1);
    if (k.startsWith('loot:')) { this.M.I.lootCollected.add(id); const m = L.shipLoader.data.markers.find((x) => x.id === id); if (m?.display) m.display.visible = false; if (m?.job && m.job.stage !== 'done') m.job.stage = 'lost'; }
    else if (k.startsWith('pick:')) { (r.emptied ||= new Set()).add(+id); const n = this.npc(+id), j = n && L.jobFor?.(n); if (j && j.stage !== 'key' && j.stage !== 'done') j.keyGone = true; }
    else if (k === 'box') { r.boxEmpty = true; if (L.strongboxLid) L.strongboxLid.rotation.x = -1.15; if (L.safe.open) { L._closeSafe(); L.hud?.showToast?.('The box is empty · Somebody was quicker'); } }
    else if (k === 'letter') { const q = this.E.on.find((S) => S.q?.letter)?.q.letter; if (q && q.stage !== 'done') q.stage = 'gone'; }
    else if (k.startsWith('glass:')) { const O = L.oneGlass; (O.lost ||= new Set()).add(id); for (const o of [O[id], id === 'bag' ? O.purse : null]) if (o) o.visible = false; }
    L._updateLiveHudText?.();
  }

  // ---------------------------------------------------------------- doors
  door(id, open) { if (this.M.on && !this.M.hush && !this.E.shadow && this.doors.get(id) !== open) { this.doors.set(id, open); this.net.ev('p.door', { i: id, o: open ? 1 : 0 }); } }
  _doors() { const I = this.M.I, t = now(); for (const [id, [open, until]] of this.wantDoor) { if (!!I.doorStates.get(id) === open || t > until) { this.wantDoor.delete(id); continue; } this.M.quietly(() => I.setDoorOpen(id, open, true)); } }

  // ---------------------------------------------------------------- people you are talking to, or have a hand on, stay where they are
  _holds(t) {
    if (t - this.tHold < HOLD_MS) return; this.tHold = t; const L = this.L;
    const talk = L.social.open ? L.social.target : this.E.step.with, n = talk || (L.pickpocket.open ? L.pickpocket.target : null) || (L.lens?.open ? L.lens.n : null);
    if (!n || n.remote != null) return; const d = { n: n.id, f: talk ? 1 : 0 }; if (this.M.isHost) this.held(this.me, d); else if (n.owner == null) this.net.ev('hold', d, -1);
  }
  held(from, d) { const n = this.npc(d.n); if (!n || n.owner != null) return; n.heldBy = from; n.heldTill = now() + HOLD_MS * 2.2; n.heldFace = !!d.f; (this.holding ||= new Set()).add(n); }
  _keepHeld(t) {
    for (const n of this.holding || []) {
      if (n.heldTill < t || n.dead) { this.holding.delete(n); n.holdFace = null; if (n.heldTalk) { n.heldTalk = false; if (this.E.step.with !== n) n.talking = false; } continue; }
      const p = this.players().find((q) => q.id === n.heldBy); if (!p) continue;
      n.waitTimer = Math.max(n.waitTimer || 0, 0.6); if (n.errand) { n.talking = n.heldTalk = true; }
      if (n.heldFace && !n.seated) { const h = Math.atan2(p.x - n.pos.x, p.z - n.pos.z), q = Math.atan2(Math.sin(h - n.facing), Math.cos(h - n.facing)); n.facing += q * 0.12; n.model.rotation.y = n.facing; n.holdFace = h; } else n.holdFace = n.facing;
    }
  }

  // ---------------------------------------------------------------- One Glass: one of you at a time
  glassOut(O) { return { by: this.glassSeat, stage: O.stage, over: !!this.glassOver, pike: O.pike?.id ?? null, out: !!O.pikeOut, vacant: !!O.vacant, door: O.doorTo || 0, gate: O.gate ? !!O.gate.active : true, held4: !!O.held4, told: !!O.told }; }
  glassIn(d) {
    const O = this.L.oneGlass; if (!d || !O?.celia) return; const was = this.glassSeat; this.glassSeat = d.by;
    if (d.by === this.me) return;
    O.stage = d.stage === 'going' || d.by != null ? 'going' : d.stage; O.vacant = d.vacant; O.held4 = d.held4; const p = d.pike != null ? this.npc(d.pike) : null;
    if (p && O.pike !== p) { O.pike = p; O.told = d.told; if (O.has.has('met') || d.told) O.say([{ k: 'watchHost.turn.0|porter|' }], () => this.E.step.toast('Overheard · The hold is on the Lower Deck, at the foot of the cargo stairs, aft'), true); }
    O.pikeOut = d.out; O.doorTo = d.door; if (O.gate) O.gate.active = d.gate; if (was != null && was !== d.by) O.near = 0;
  }
  /** Somebody has stood beside her long enough. */
  glassAsk() { if (this.glassSeat != null || now() - (this.askedGlass || 0) < 1500) return; this.askedGlass = now(); if (this.M.isHost) this.glass('glass.ask', this.me, {}); else this.net.ev('glass.ask', {}, -1); }
  glass(k, from, d) {
    const O = this.L.oneGlass;
    if (k === 'glass.ask') { if (!this.M.isHost || this.glassSeat != null || O.stage !== 'bar' || O.held4) return; this.glassSeat = from; this.net.ev('glass.yours', { s: from }); return; }
    if (k === 'glass.yours') { if (from !== this.net.host) return; this.glassSeat = d.s; if (d.s === this.me) { O.stage = 'bar'; O._bar(); } else { O.stage = 'going'; O.near = 0; } return; }
    if (k === 'glass.no') { if (!this.M.isHost || from !== this.glassSeat) return; this.glassSeat = null; O.celia.owner = null; O.celia.puppet = false; O.has.delete('met'); O._declined(true); this.tellWorld(true); return; }
    if (k === 'glass.left') { if (this.M.isHost && from === this.glassSeat) { this.goneSeat(from); this.tellWorld(true); } return; }
    if (k === 'glass.st') { if (this.M.isHost && from === this.glassSeat) { O.doorTo = d.door; if (O.gate) O.gate.active = d.gate; } return; }
    if (k === 'glass.pike') { if (this.M.isHost) { O.pikeOut = true; O._open(); O.helper = O.pike; O.helperGo = [[-4.6, 36.6], [-7.2, 38.6], [-7.2, 38.6]]; O.helperSpeed = 2.2; this.tellWorld(true); } }
  }
  get herGlass() { return !this.M.on || this.glassSeat === this.me; }
  wants(add) { const O = this.L.oneGlass; if (this.M.on && this.glassSeat === this.me && O?.celia) { add(O.celia); if (O.helper && O.helper !== O.pike) add(O.helper); } }

  // ---------------------------------------------------------------- every frame, after the ship has moved
  after(dt) {
    const t = now(); this.fair?.after(dt); this.takes(); this._doors(); this._holds(t);
    if (this.M.isHost) {
      this._keepHeld(t); this.won = 0; this.calls.length = 0;
      if (t - this.tSnap > SNAP_MS) { this.tSnap = t; this.tell(); }
      if (t - this.tWorld > WORLD_MS) { this.tWorld = t; this.tellWorld(); }
      this.fair?.tell(); if (this.time >= LAST && !this.ended) { this.ended = true; setTimeout(() => this.net.text({ t: 'over' }), 1500); }
    } else {
      this.flush(); if (!this.wait.size) this.won = 0;
      if (this.glassSeat === this.me && t - (this.tGlass || 0) > 400) { this.tGlass = t; const O = this.L.oneGlass, s = J([O.doorTo || 0, !!O.gate?.active]); if (s !== this.gKey) { this.gKey = s; this.net.ev('glass.st', { door: O.doorTo || 0, gate: !!O.gate?.active }, -1); } }
      for (const p of this.pending?.values() || []) if (t - p.at > 4000 && !p.twice) { p.twice = true; this.resend(p); }
    }
    if (this.later?.length && this.net.up) { for (const o of this.later.splice(0, 20)) this.net.text(o); }
    if (t - (this.tKeep || 0) > 2000) { this.tKeep = t; this.keepMine(); }
  }

  // ---------------------------------------------------------------- the ship changes hands
  takeOver() {
    this.said.clear(); this.wait.clear(); const redo = [...(this.pending?.values() || [])]; this.pending?.clear();
    this.L.hud?.showToast?.(''); this.took4 = now();
    for (const S of this.E.on) if (S.track && (S.broken || !S.it && !S.over)) { S.it = null; S.until = null; if (!S.over) { S.over = true; S.need = []; try { S.rest(...Object.keys(S.people)); } catch { /* they stay where they are */ } } }
    const m = this.L.muster, d = this.boats; if (m?.on && d) this._boats(m, d);
    for (const p of redo) for (const [i, k, a] of p.c) { if (k === 'cut') this.E.on[i]?.cut(...a); else if (k === 'send') this.E.send(this.npc(a[0]), a[1], a[2]); }
    this.tell(true); this.tellWorld(true); this.fair?.takeOver();
  }
  _boats(m, d) {
    m.crews = d.crews.map(([id, name, lead, x, z, gone]) => { const n = this.npc(id), b = m.boats.find((q) => q.name === name), c = { n, b, x, z, lead: !!lead, gone: !!gone }; if (n && !gone) { n.post = c; m._stand(n, [x, b.pos.y, z], -Math.PI / 2); } return c; }).filter((c) => c.n);
    for (const [name, state, t, next, aboard] of d.boats) {
      const b = m.boats.find((q) => q.name === name); if (!b) continue; b.next = next; b.line = []; if (state !== 'away') { b.state = state; b.t = t; }
      b.aboard = aboard.map(([id, k, sat]) => { const n = this.npc(id); if (!n) return null; const to = m._seatPos(b, k); Object.assign(n, { muster: b, isStaticCrowd: true, routine: [], leaveAt: undefined, aboard: { k, t: 9, from: n.pos.clone(), to }, seated: !!sat, seatHipFixed: 0.51 }); return n; }).filter(Boolean);
    }
  }
  newHost() { this.wait.clear(); this.base.clear(); for (const C of this.stories()) this.base.set(C.k, this.flat(C.get())); for (const p of this.pending?.values() || []) this.resend(p); }
  leaveGlass() { if (this.glassSeat !== this.me) return; if (this.M.isHost) this.goneSeat(this.me); else { this.net.ev('glass.left', {}, -1); this.glassSeat = null; } }
  /** A boat as the page that runs the ship has it (Muster.js). */
  boat(m, b, dt) {
    const d = this.boats?.boats.find((q) => q[0] === b.name); if (!d) return;
    b.next = d[3]; b.aboard = d[4].map(([id, k]) => { const n = this.npc(id); if (n) { n.aboard ||= { k }; n.muster = b; if (n.seated && n.bt29) { n.seatHipFixed = 0.51; n.bt29.seatStyle = 'SitRest'; n.bt29.seatHip = 0.51; } } return n; }).filter(Boolean);
    if (d[1] === 'load') return; if (b.state === 'load') { b.state = 'lower'; b.t = d[2]; } if (d[1] === 'away') b.t = Math.max(b.t, 40); m._lower(b, dt);
  }
  goneSeat(seat) { if (this.glassSeat === seat) { this.glassSeat = null; const O = this.L.oneGlass; if (this.M.isHost && O) { O.stage = 'gone'; O.has.add('met'); } } }
  caughtUp() { if (!this.M.isHost) for (const C of this.stories()) this.base.set(C.k, this.flat(C.get())); }

  // ---------------------------------------------------------------- this page's own evening, in case it is reloaded
  keepMine() {
    if (!this.M.on || this.M.pvp.finished || this.L.mode !== 'live') return; const L = this.L, r = L.run, p = L.player;
    const own = { round: this.M.deal.round, code: this.net.code, at: L.wheel?.riders.has('you') ? [-180, 0, -66, 0, 'Fair'] : [p.position.x, p.position.y, p.position.z, p.facing, p.currentDeck], fair: FAIR ? { v: r.vault, half: !!r.fairHalf, keys: !!r.guardKeys, stall: r.stall, stair: !!r.hotelStair, sq: !!r.squared } : null, haul: r.haul, picked: [...r.pickpocketedIds], keys: [...this.M.I.keysHeld], ash: !!r.hasAshworthKey, lead: !!r.leadTriggered, box: !!r.safeCracked, jobs: r.jobs.map((j) => j.stage), doses: this.E.step.doses, heard: [...this.E.heard], heat: L.heat.value, known: this.E.on.map((S) => Object.values(S.people).filter((q) => q.known).map((q) => q.key)), pvp: this.M.pvp.mine() };
    try { sessionStorage.setItem('bt.match.mine', J(own)); } catch { /* private window */ }
  }
  async mineBack() {
    let o; try { o = JSON.parse(sessionStorage.getItem('bt.match.mine') || 'null'); } catch { return; } if (!o || o.round !== this.M.deal.round || o.code !== this.net.code) return; const L = this.L, r = L.run;
    Object.assign(r, { haul: o.haul, pickpocketedIds: new Set(o.picked), hasAshworthKey: o.ash, leadTriggered: o.lead, safeCracked: o.box }); for (const k of o.keys) this.M.I.keysHeld.add(k); o.jobs.forEach((s, i) => { if (r.jobs[i]) r.jobs[i].stage = s; });
    if (o.fair) { Object.assign(r.vault, o.fair.v); Object.assign(r, { fairHalf: o.fair.half, guardKeys: o.fair.keys, hotelStair: o.fair.stair, squared: o.fair.sq }); if (o.fair.stall) Object.assign(r.stall ||= {}, o.fair.stall); if (r.vault.open) { r.vault.open = null; L.vault.others(); r.vault.open = o.fair.v.open; } }
    this.E.step.doses = o.doses; for (const k of o.heard) this.E.heard.add(k); L.heat.value = o.heat; o.known.forEach((ks, i) => ks.forEach((k) => this.E.on[i]?.people[k] && this.E.on[i].know(k))); this.M.pvp.back(o.pvp);
    for (const k of this.takenNow()) this.known.add(k);
    const [x, y, z, h, deck] = o.at; try { await L.takedown?.teleport?.(x, y, z, h, deck); } catch (e) { console.warn('[Match] back to your place', e); } L.tpCam.snapTo(L.player.position, h - Math.PI); L.dom.haulVal.textContent = '$' + Math.round(r.haul).toLocaleString('en-US'); L._updateLiveHudText?.();
  }
  refuse(n) { const L = this.L; if (L.heat?.chase?.n === n) L.heat._release?.(); if (L.hunter?.n === n) L.hunter._release?.(4); }

  state() { return { clock: +this.time.toFixed(2), drift: +(this.drift || 0).toFixed(2), known: this.known.size, applied: this.applied, refused: this.refused, lastNo: this.lastNo || null, waiting: this.wait.size, snaps: this.got || 0, broken: this.E.on.filter((S) => S.broken).map((S) => S.id), glass: this.glassSeat, seats: this.seatsSold }; }
}
export const lowered = (name, clock) => clock >= (LAUNCH[name] ?? 999);
