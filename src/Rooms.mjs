// The rooms for a match: up to six people on one ship. They pass messages between the players' pages, keep what a returning
// player needs, and stop anybody sending too much. They know nothing about the game: one player's page (the host) decides
// what happens on the ship. Used by match-server.mjs over sockets, and by Link.js inside the page of whoever starts a match.
export const SEATS = 6;
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';        // no 0/O, 1/I/L
const HOLD = 120000, QUIET = 6000, STILL = 3000, LOAD_CAP = 120000, ROOM_IDLE = 10 * 60000;
const MAX_FRAME = 200000, MAX_ROOMS = 200, LOG_MAX = 30000, LOG_BYTES = 12e6;
const FOULS = 8, WRONG_CODES = 10, LOCK = 60000;
// kind: [most bytes, a second, burst]. Anything else is a foul.
const TEXT = {
  hello: [1200, 1, 3], look: [600, 4, 10], ready: [60, 4, 10], start: [4000, 1, 3], loaded: [80, 1, 5], leave: [40, 1, 2], hb: [40, 4, 12],
  ev: [6000, 60, 240], snap: [180000, 40, 90], over: [600, 1, 3], again: [40, 1, 3], out: [300, 1, 3], rematch: [80, 3, 9], here: [40, 1, 4],
};
const BIN = { 1: [64, 30, 60], 2: [6000, 40, 120] };   // a player's own body; people on the ship
const now = () => Date.now();
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>&"'`]/g, '').trim().slice(0, n);
const small = (o, n) => { try { return o && JSON.stringify(o).length <= n ? o : null; } catch { return null; } };

const dec = new TextDecoder(), rand = globalThis.crypto || (await import('node:crypto')).webcrypto;
const pickInt = (a, b) => { if (b == null) { b = a; a = 0; } return a + Math.floor(rand.getRandomValues(new Uint32Array(1))[0] / 2 ** 32 * (b - a)); };
const newToken = () => Array.from(rand.getRandomValues(new Uint8Array(18)), (x) => x.toString(16).padStart(2, '0')).join('');
/** What everybody may know a seat by, and nobody else can sit down with. */
export const idOf = (token) => { let a = 0x811c9dc5, b = 0x9e3779b9; for (const c of String(token)) { a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0; b = Math.imul(b ^ c.charCodeAt(0), 2654435761) >>> 0; b = (b << 13 | b >>> 19) >>> 0; } return a.toString(36) + b.toString(36); };
// Three matches make a set, at the two places by turns, and where the third is goes by votes. Two wins take it; otherwise the most wins, then
// the most money got out with over the whole set. The set belongs to the room, by seat id, so it outlives anybody's page.
const BEST = 3, NEED = 2, NEXT_CAP = 75000, ALONE = 45000, HURRY = 20000, BLINK = 15000, PLACES = ['ship', 'fair'], other = (p) => PLACES[1 - PLACES.indexOf(p)] || 'ship';
export function standing(set) {
  if (!set?.games.length) return null; const wins = {}, got = {};
  for (const g of set.games) { for (const id of g.win) wins[id] = (wins[id] || 0) + 1; for (const [id, n] of Object.entries(g.got)) got[id] = (got[id] || 0) + n; }
  const ids = Object.keys(set.names), top = Math.max(0, ...Object.values(wins)), done = top >= NEED || set.games.length >= BEST; let won = done && top ? ids.filter((i) => wins[i] === top) : [];
  if (won.length > 1) { const m = Math.max(...won.map((i) => got[i] || 0)); won = won.filter((i) => (got[i] || 0) === m); }
  return { wins, got, done, won };
}
export const makeCode = () => { let c = ''; for (let i = 0; i < 6; i++) c += ABC[pickInt(ABC.length)]; return c; };

/** quiet: how long somebody may say nothing before the line counts as dead. */
export function makeRooms({ log = console.log, lan = null, quiet = QUIET, code: nextCode = makeCode, keeper = null } = {}) {
  const rooms = new Map(), wrong = new Map(), stats = { drops: {}, fouls: {}, closed: 0 };
  const note = (r, s, ...m) => log(`[match ${r?.code || '------'}${s ? ' seat ' + s.seat : ''}]`, ...m);
  const newCode = () => { for (;;) { const c = nextCode(); if (!rooms.has(c)) return c; } };

  class Room {
    constructor() { this.code = newCode(); this.seats = Array(SEATS).fill(null); this.phase = 'lobby'; this.host = -1; this.deal = null; this.log = []; this.bytes = 0; this.snaps = new Map(); this.seq = 0; this.round = 0; this.set = null; this.next = null; this.at = now(); rooms.set(this.code, this); }
    get here() { return this.seats.filter((s) => s?.line?.open); }
    list() { return this.seats.filter(Boolean).map((s) => ({ seat: s.seat, name: s.name, look: s.look, ready: s.ready, on: !!s.line?.open, state: s.state, res: s.res || null, id: s.id, ...(this.phase === 'over' || this.phase === 'next' ? { re: s.re || 0, vote: s.vote || null, here: !!s.here } : {}) })); }
    all(o, but = -1) { const t = JSON.stringify(o); for (const s of this.here) if (s.seat !== but && !s.catching) s.line.text(t); }
    roster() { this.all({ t: 'room', code: this.code, phase: this.phase, host: this.host, seats: this.list(), ...this.between() }); if (this.phase === 'over' || this.phase === 'next') this.all({ t: 'heir', will: this.will() }); }
    between() { return this.phase === 'over' || this.phase === 'next' ? { set: this.set, place: this.nextPlace(), pick: this.votes(), next: this.next } : {}; }
    /** Enough for somebody else's page to carry on with, if the one that keeps this room is closed between two matches (Link.mjs). */
    will() { return { code: this.code, by: keeper?.() ?? null, phase: this.phase, set: this.set, next: this.next, round: this.round, deal: this.deal && { ...this.deal, set: null }, seats: this.seats.filter(Boolean).map((s) => ({ seat: s.seat, id: s.id, name: s.name, look: s.look, state: s.state, res: s.res || null, re: s.re || 0, vote: s.vote || null })) }; }
    /** Who may run the ship: still playing first, then anybody who is looking on; the lowest seat of them. */
    pick(but = -1) {
      const can = this.here.filter((s) => s.seat !== but && (this.phase !== 'play' || s.loaded));
      return (can.find((s) => s.state === 'live' && !s.still) || can.find((s) => s.state === 'live') || can.find((s) => !s.still) || can[0])?.seat ?? -1;
    }
    migrate(why, but = -1) {
      const h = this.pick(but), was = this.host; if (h === was) return; this.host = h; if (this.seats[was]) this.seats[was].hostTill = now();
      if (h >= 0) { const s = this.seats[h]; s.worldAt = now() + 2000; note(this, s, 'runs the ship now ·', why); }
      this.all({ t: 'host', host: h, was, why }); this.roster();
    }
    start(from, m) {
      const inn = this.here.filter((s) => s.ready || s.seat === this.host);
      if (this.phase !== 'lobby' || from.seat !== this.host || !inn.length) return; clearTimeout(this.castT);
      this.phase = 'loading'; this.round++; this.log = []; this.bytes = 0; this.snaps.clear(); this.seq = 0; this.loadAt = now();
      for (const s of this.seats) if (s) { s.loaded = false; s.res = null; s.re = 0; s.vote = null; s.here = false; s.state = inn.includes(s) ? 'live' : 'watch'; }
      this.deal = { seed: pickInt(1, 2 ** 31), round: this.round, tale: Number.isFinite(m.tale) ? m.tale | 0 : pickInt(1000), set: small(m.set, 3000), place: this.host >= 0 && this.seats[this.host].look?.p === 'fair' ? 'fair' : 'ship', no: (this.set?.games.length || 0) + 1, seats: inn.map((s) => ({ seat: s.seat, name: s.name, look: s.look })) };
      this.all({ t: 'deal', deal: this.deal, host: this.host }); this.roster(); note(this, null, 'sets out with', inn.length);
    }
    loadedYet(cap) {
      if (this.phase !== 'loading') return;
      const need = this.here.filter((s) => s.state === 'live'), got = need.filter((s) => s.loaded);
      if (!need.length) { this.phase = 'lobby'; this.roster(); return; }
      this.all({ t: 'loading', got: got.length, of: need.length });
      if (got.length < need.length && !cap || !got.length) return;
      this.phase = 'play'; this.playAt = now(); if (!got.some((s) => s.seat === this.host)) this.migrate('host still loading');
      if (this.host >= 0) this.seats[this.host].worldAt = now() + 9000;
      this.all({ t: 'go', in: 3000 }); this.roster();
    }
    overYet() { if (this.phase === 'play' && !this.seats.some((s) => s?.state === 'live')) this.over(); }
    over() { if (this.phase !== 'play') return; this.phase = 'over'; this.overAt = now(); this.score(); this.all({ t: 'over', seats: this.list(), ...this.between() }); note(this, null, 'is over'); this.roster(); }
    /** One more match in the set. Whoever got out with the most money has won it; a draw is a win for each. */
    score() {
      const got = {}, set = this.set ||= { games: [], names: {} }; if (!this.deal || this.deal.seats.length < 2) return;
      for (const { seat } of this.deal.seats) { const s = this.seats[seat]; if (!s) continue; set.names[s.id] = s.name; got[s.id] = s.res?.how === 'escaped' ? Math.max(0, Math.min(1e7, Math.round(+s.res.haul || 0))) : 0; }
      const top = Math.max(0, ...Object.values(got)); set.games.push({ place: this.deal.place, win: top ? Object.keys(got).filter((i) => got[i] === top) : [], got });
    }
    /** The set's last match goes where most of them want it. */
    votes() { return !!this.set && this.set.games.length === BEST - 1 && !standing(this.set).done; }
    nextPlace() {
      const last = this.set?.games.at(-1)?.place || this.deal?.place || 'ship'; if (!this.votes()) return other(last);
      const n = { ship: 0, fair: 0 }; for (const s of this.seats) if (s?.re === 1 && n[s.vote] != null) n[s.vote]++; return n.ship === n.fair ? other(last) : n.ship > n.fair ? 'ship' : 'fair';
    }
    /** Everybody who is still here has said yes, or gone back to the lobby. */
    settle(hurry) {
      if (this.phase !== 'over') return; const here = this.seats.filter((s) => s && (s.line?.open || now() - s.goneAt < BLINK)), yes = here.filter((s) => s.re === 1), off = here.filter((s) => s.re === 2);
      if (yes.length + off.length < here.length && !hurry) return; if (yes.length < 2) { if (!hurry) this.again(); return; }
      const place = this.nextPlace(); if (!this.set || standing(this.set)?.done) this.set = { games: [], names: {} };
      this.phase = 'next'; this.next = { place, of: yes.length }; this.nextAt = now(); for (const s of this.seats) if (s) { s.here = false; s.loaded = false; if (s.re === 1) s.state = 'next'; }
      for (const s of [...this.seats]) if (s && s.re !== 1) { const l = s.line; this.seats[s.seat] = null; l?.text({ t: 'no', why: 'sailed', say: 'The others have gone on to the next match.' }); l?.close(1000, 'the others went on'); }
      if (!this.seats[this.host]) this.host = this.pick(); this.roster(); note(this, null, 'goes on at the', place);
    }
    /** They are all at the other place: off again, without anybody pressing anything. */
    met(cap) {
      if (this.phase !== 'next') return; const all = this.seats.filter(Boolean), here = this.here.filter((s) => s.here); if (here.length < all.length && !cap || !here.length) return;
      for (const s of all) if (!here.includes(s)) { this.seats[s.seat] = null; s.line?.close(1000, 'did not come along'); } this.phase = 'lobby'; this.deal = null; this.next = null; this.log = []; this.bytes = 0; this.snaps.clear();
      for (const s of here) Object.assign(s, { ready: here.length > 1, state: 'lobby', re: 0, vote: null, here: false, res: null, still: false }); if (!here.some((s) => s.seat === this.host)) this.host = this.pick(); this.roster(); if (here.length < 2) return;
      const cast = () => { const s = this.seats[this.host]; s?.line?.text({ t: 'cast' }); }; cast(); this.castT = setTimeout(() => { if (this.phase === 'lobby' && this.seats[this.host]) this.start(this.seats[this.host], {}); }, 6000); this.castT.unref?.();
    }
    again() { if (this.phase !== 'over') return; this.phase = 'lobby'; this.deal = null; this.set = null; this.log = []; this.bytes = 0; this.snaps.clear(); for (let i = 0; i < SEATS; i++) { const s = this.seats[i]; if (s && !s.line?.open) this.seats[i] = null; else if (s) Object.assign(s, { ready: false, loaded: false, state: 'lobby', res: null, still: false, re: 0, vote: null }); } if (!this.seats[this.host]) this.host = this.pick(); this.roster(); }
    keep(m) { this.log.push(m); this.bytes += m.length; if (this.log.length > LOG_MAX || this.bytes > LOG_BYTES) { this.bytes -= this.log.shift().length; if (!this.cut) { this.cut = true; note(this, null, 'the log is full: its beginning is being dropped'); } } }
    leave(seat, why) { const s = this.seats[seat]; if (!s) return; this.seats[seat] = null; s.line?.close(1000, why); this.all({ t: 'gone', seat, why }); if (this.host === seat) this.migrate(why, seat); else this.roster(); this.loadedYet(); this.overYet(); this.settle(); this.met(); if (!this.here.length && !this.seats.some(Boolean)) rooms.delete(this.code); }
  }

  const foul = (s, r, kind, why) => {
    s.fouls = (s.fouls || 0) + 1; stats.fouls[kind] = (stats.fouls[kind] || 0) + 1; note(r, s, 'foul:', kind, why, s.fouls + '/' + FOULS);
    if (s.fouls >= FOULS) { stats.closed++; s.line.close(1008, 'too many bad messages'); }
  };
  const spend = (s, kind, [, rate, burst]) => {
    const b = (s.pay ||= {})[kind] ||= { n: burst, t: now() }, t = now(); b.n = Math.min(burst, b.n + (t - b.t) / 1000 * rate); b.t = t;
    if (b.n < 1) return false; b.n--; return true;
  };

  function hello(line, m, ip) {
    if (m.v !== 1) return line.text({ t: 'no', why: 'version', say: 'This page is a different version of the game. Reload it.' });
    const w = wrong.get(ip); if (w && w.n >= WRONG_CODES && now() - w.t < LOCK) return line.text({ t: 'no', why: 'locked', say: 'Too many wrong codes. Wait a minute.' });
    let r, s;
    if (m.create) {
      if (rooms.size >= MAX_ROOMS) return line.text({ t: 'no', why: 'busy', say: 'There is no room for another match just now.' });
      r = new Room();
    } else {
      r = rooms.get(String(m.code || '').toUpperCase());
      if (!r) { const q = w && now() - w.t < LOCK ? w : { n: 0 }; q.n++; q.t = now(); wrong.set(ip, q); return line.text({ t: 'no', why: 'code', say: 'There is no match with that code.' }); }
    }
    if (m.token) { const id = idOf(m.token); s = r.seats.find((x) => x && (x.token === m.token || !x.token && x.id === id)); if (s) s.token = m.token; }
    if (s) { if (s.line?.open) { const old = s.line; s.line = null; old.onclose = null; old.close(1000, 'opened somewhere else'); } }
    else {
      const i = r.seats.indexOf(null);
      if (i < 0) return line.text({ t: 'no', why: 'full', say: 'All six places are taken.' });
      if (r.phase !== 'lobby') return line.text({ t: 'no', why: 'sailed', say: 'That match has already set out. Ask them for the next one.' });
      s = r.seats[i] = { seat: i, token: newToken(), state: 'lobby', ready: false }; s.id = idOf(s.token);
    }
    s.line = line; s.goneAt = 0; s.name = clean(m.name, 18) || s.name || 'Guest ' + (s.seat + 1); if (small(m.look, 400)) s.look = m.look; s.fouls = 0; s.pay = {};
    s.loaded = false; s.still = false; s.worldAt = now();
    if (r.host < 0 || !r.seats[r.host]?.line?.open) r.host = r.pick() < 0 ? s.seat : r.pick();
    line.text({ t: 'welcome', v: 1, code: r.code, seat: s.seat, token: s.token, host: r.host, phase: r.phase, deal: r.deal, seats: r.list(), state: s.state, ...r.between(), ...(lan ? { lan } : {}) });
    r.roster(); note(r, s, m.token ? 'is back' : 'sits down', `(${r.here.length})`);
    return [r, s];
  }

  /** Everything a returning page missed, in order, then it is live again. */
  function catchUp(r, s) {
    s.line.text({ t: 'past', n: r.log.length });
    for (const m of r.log) s.line.text(m);
    for (const m of r.snaps.values()) s.line.text(m);
    s.line.text({ t: 'caught', seq: r.seq });
  }

  function message(r, s, d, bin) {
    if (r.seats[s.seat] !== s) return;
    if (s.state === 'watch' && (bin || !/"t":"(hb|leave|look|ready|again|rematch|here)"/.test(dec.decode(d.subarray(0, 60))))) return;   // left behind: nothing they send reaches the ship
    if (bin) {
      const k = d[0], lim = BIN[k];
      if (!lim) return foul(s, r, 'bin' + k, 'unknown'); if (d.length > lim[0]) return foul(s, r, 'bin' + k, d.length + ' bytes');
      if (!spend(s, 'bin' + k, lim)) { const q = 'bin' + k; stats.drops[q] = (stats.drops[q] || 0) + 1; if (stats.drops[q] % 50 === 1) note(r, s, 'dropped', q, 'over rate, so far', stats.drops[q]); if (stats.drops[q] % 200 === 0) foul(s, r, q, 'over rate'); return; }
      if (r.phase !== 'play') return;
      s.worldAt = now(); if (s.still) { s.still = false; }
      const o = new Uint8Array(d.length + 1); o[0] = s.seat; o.set(d, 1); for (const q of r.here) if (q !== s && q.loaded) q.line.bin(o); return;
    }
    let m; try { m = JSON.parse(dec.decode(d)); } catch { return foul(s, r, 'text', 'not JSON'); }
    const lim = Object.hasOwn(TEXT, m?.t) ? TEXT[m.t] : null;
    if (!lim) return foul(s, r, 'text', 'unknown kind ' + clean(m?.t, 20));
    if (d.length > lim[0]) return foul(s, r, m.t, d.length + ' bytes');
    if (!spend(s, m.t, lim)) { stats.drops[m.t] = (stats.drops[m.t] || 0) + 1; note(r, s, 'dropped', m.t, 'over rate, so far', stats.drops[m.t]); return foul(s, r, m.t, 'over rate'); }
    if (m.t === 'hb') return;
    if (m.t === 'look' && r.phase === 'lobby') { if (m.name != null) s.name = clean(m.name, 18) || s.name; if (small(m.look, 400)) s.look = m.look; return r.roster(); }
    if (m.t === 'ready' && r.phase === 'lobby') { s.ready = !!m.on; return r.roster(); }
    if (m.t === 'start') return r.start(s, m);
    if (m.t === 'loaded') { if (!r.deal || m.round !== r.round) return; if (r.phase === 'play' || r.phase === 'over') { catchUp(r, s); s.loaded = true; s.worldAt = now(); if (r.host < 0) r.migrate('nobody was running it'); s.line.text({ t: 'host', host: r.host, was: r.host }); return r.roster(); } s.loaded = true; return r.loadedYet(); }
    if (m.t === 'leave') return r.leave(s.seat, 'left');
    if (m.t === 'again') { if (r.phase === 'over' && s.re !== 2) { s.re = 2; r.roster(); r.settle(); } return; }
    if (m.t === 'rematch') {   // yes or no to another; `go`: without whoever has not said yet
      if (r.phase !== 'over') return; if (m.go) { if (s.re === 1 && now() - r.overAt > HURRY) r.settle(true); return; }
      s.re = m.on ? 1 : 0; s.vote = PLACES.includes(m.vote) ? m.vote : null; r.roster(); return r.settle();
    }
    if (m.t === 'here') { if (r.phase === 'next') { s.here = true; r.roster(); r.met(); } return; }
    if (r.phase !== 'play') return;
    if (m.t === 'out') { if (s.state === 'live') { s.state = 'out'; s.res = small(m.res, 260); r.roster(); r.overYet(); } return; }
    if (m.t === 'over') { if (s.seat === r.host) r.over(); return; }
    if (m.t === 'snap') {
      if (s.seat !== r.host) { if (s.hostTill) { stats.drops.late = (stats.drops.late || 0) + 1; return; } return foul(s, r, 'snap', 'not the host'); }   // on its way when the ship changed hands
      const o = JSON.stringify({ t: 'snap', k: clean(m.k, 20), d: m.d, seq: r.seq }); r.snaps.set(m.k, o); if (r.snaps.size > 40) r.snaps.delete(r.snaps.keys().next().value);
      if (!m.quiet) for (const q of r.here) if (q !== s && q.loaded) q.line.text(o); return;
    }
    if (m.t === 'ev') {
      const e = { t: 'ev', from: s.seat, k: clean(m.k, 24), d: m.d };
      if (Number.isInteger(m.to)) { const q = m.to === -1 ? r.seats[r.host] : r.seats[m.to]; if (q?.line?.open && q.loaded) q.line.text(e); else s.line.text({ t: 'lost', k: e.k, to: m.to }); return; }
      if (s.seat === r.host || m.k?.startsWith('p.')) { e.q = ++r.seq; const o = JSON.stringify(e); if (m.log) r.keep(o); for (const q of r.here) if (q.loaded) q.line.text(o); return; }   // the sender hears it too, in its place in the order
      return foul(s, r, 'ev', 'only the host tells everybody: ' + e.k);
    }
  }

  /** Somebody has come in. line: { open, text(o), bin(bytes), close(code, why) }; we set onmessage(bytes, isBinary) and onclose(code). */
  function accept(line, ip) {
    let r = null, s = null, tries = 0;
    const wait = setTimeout(() => { if (!s) line.close(1008, 'said nothing'); }, 10000); wait.unref?.();
    line.onmessage = (d, bin) => {
      if (s) { s.heard = now(); if (s.line === line) message(r, s, d, bin); return; }
      let m; try { m = JSON.parse(dec.decode(d)); } catch { m = null; }
      if (bin || m?.t !== 'hello' || d.length > TEXT.hello[0] || ++tries > 12) return line.close(1008, 'say hello first');
      const got = hello(line, m, ip); if (got) { [r, s] = got; s.heard = now(); clearTimeout(wait); }
    };
    line.onclose = (code) => {
      clearTimeout(wait); if (!s || s.line !== line) return;
      s.line = null; s.goneAt = now(); s.loaded = false; note(r, s, 'line closed', code);
      if (r.phase === 'lobby') { r.seats[s.seat] = null; if (!r.here.length) { rooms.delete(r.code); return; } if (r.host === s.seat) r.migrate('left', s.seat); else r.roster(); return; }
      if (r.host === s.seat) r.migrate('line closed', s.seat); else r.roster(); r.loadedYet();
    };
  }

  let beatAt = now();
  const beat = setInterval(() => {
    const t = now(), slept = t - beatAt > 2500; beatAt = t;
    if (slept) for (const r of rooms.values()) for (const s of r.seats) if (s) { s.heard = s.worldAt = t; }   // it was us who stood still, not they
    for (const [c, r] of rooms) {
      for (const s of r.seats) {
        if (!s) continue;
        if (s.line?.open && t - (s.heard || t) > quiet) { note(r, s, 'has gone quiet'); s.line.close(1001, 'quiet'); }
        else if (!s.line && s.goneAt && t - s.goneAt > HOLD) r.leave(s.seat, 'did not come back');
      }
      if (r.phase === 'loading' && t - r.loadAt > LOAD_CAP) r.loadedYet(true);
      if (r.phase === 'next' && t - r.nextAt > NEXT_CAP) r.met(true);
      if (r.phase === 'over' && r.seats.some((s) => s?.re)) r.settle();
      if (r.phase === 'over' && t - r.overAt > ALONE && r.here.some((s) => s.re === 2) && !r.here.some((s) => s.re === 1)) r.again();   // somebody is waiting in the lobby, and nobody else has said a word
      const h = r.seats[r.host];
      if (r.phase === 'play' && h?.line?.open && t - h.worldAt > (t - r.playAt < 25000 ? 9000 : STILL)) { h.still = true; const n = r.pick(h.seat); if (n >= 0 && !r.seats[n].still) r.migrate('its ship stood still', h.seat); }
      if (r.here.length) r.at = t; else if (t - r.at > (r.phase === 'lobby' ? 1000 : Math.min(ROOM_IDLE, HOLD + 5000))) rooms.delete(c);
    }
    for (const [ip, w] of wrong) if (t - w.t > LOCK) wrong.delete(ip);
  }, 500);
  beat.unref?.();
  /** A room somebody else was keeping until their page was closed: the same code, the same seats, the same set. */
  function adopt(w, but) {
    if (rooms.has(w.code)) return rooms.get(w.code); const was = nextCode; nextCode = () => w.code; let r; try { r = new Room(); } finally { nextCode = was; }
    Object.assign(r, { phase: w.phase, set: w.set, next: w.next, round: w.round, deal: w.deal, overAt: now(), nextAt: now() });
    for (const s of w.seats) if (s.id !== but && s.seat >= 0 && s.seat < SEATS) r.seats[s.seat] = { ...s, token: null, line: null, goneAt: now(), ready: false, loaded: false, here: false };
    note(r, null, 'is kept here now'); return r;
  }
  return { rooms, stats, SEATS, accept, adopt, stop: () => clearInterval(beat) };
}
