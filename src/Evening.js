// Borrowed Time · Living Ship: the evening. Stories that happen whether or not anybody is there.
//
//   One clock (run.clockSec, the ship's) and one seed. The same seed gives the same places and times, so that
//   later several players can share an evening (who plays whom still depends on the crowd aboard). Nothing here may use Math.random or ask where the player is, except to
//   decide what the player can hear.
//   A story has ready, update(dt, t), state() and end(). It never announces itself.
//
//   THE DRAW. Four stories from the pool. Which twist each has, where it is, and whether it comes early, in the middle or after the
//   iceberg are dealt by the seed, leaving out whatever that story did last time (memory, kept between voyages). Several of them open with
//   the same few words between two people in a corridor, and so does a quarrel that nothing comes of.
import { Errand } from './Elsewhere.js?v=20261223-wheel1';
import { StepIn } from './StepIn.js?v=20261223-wheel1';
import { TwelfthShare } from './TwelfthShare.js?v=20261223-wheel1';
import { Quarrel } from './Play.js?v=20261223-wheel1';
import { Nightcap } from './Nightcap.js?v=20261223-wheel1';
import { NineMinutes, HALLS } from './NineMinutes.js?v=20261223-wheel1';
import { SideQuests } from './SideQuests.js?v=20261223-wheel1';
import { Kindness, Register, SecondSitting } from './Kindness.js?v=20261223-wheel1';
import { LongGame, RoomLedger, ForgersTable, SeatForSale } from './Tables.js?v=20261223-wheel1';
import { Hartleys, Understudy, IceWarning, DeadWeight, Stowaway } from './Papers.js?v=20261223-wheel1';
import { ReturnFare, QUIET } from './ReturnFare.js?v=20261223-wheel1';

const HEAR = 7.5, DRAWN = 4, KEEP = 3, MEMORY = 'bt.evening.v1';
const WHEN = { early: [32, 44], middle: [72, 104], late: [154, 168] };      // clock seconds; the iceberg is 150
const DECKS = ['Boat', 'A', 'B', 'C', 'D'];
// Where two people can meet: clear floor, away from doors and stairs. One list for every story, for the handovers of The Twelfth Share and
// for the quarrels nothing comes of, so that a place never says which story it belongs to. [deck, x, z]
const OPEN = [
  ['A', 5, 0.5], ['A', -7.4, 7.6], ['A', -7.9, -10], ['A', -4.7, -6.8], ['A', -0.7, -4.4], ['A', -1.5, 5.2], ['A', 5.7, 12.8], ['A', 8.9, 16],
  ['B', -7.4, 7.6], ['B', -1.2, -8.6], ['B', -5.4, -8.6], ['B', -0.7, -3.6], ['B', -3.1, 6], ['B', 6.9, 12], ['B', 2.1, 12], ['B', -7.3, 19.5], ['B', -6.5, 24.3], ['B', -6.5, -25.4],
  ['C', -1.2, 8.4], ['C', -0.7, -5.2], ['C', -0.7, -0.4], ['C', -7.3, 19.5], ['C', -7.3, 24.3], ['C', -7.3, -25.4], ['C', -4.9, -21.4],
  ['D', -1.1, -8.8], ['D', -4.6, 7], ['D', -7.9, -10], ['D', -3.9, -5.2], ['D', -0.7, -2], ['D', 0.1, 7.6], ['D', -7.3, 19.5], ['D', -7.3, -25.4],
];
// Everything that can differ, story by story. The first of each is not special.
const POOL = [
  { id: 'share', S: TwelfthShare, later: [0, 15, 32] },
  { id: 'nightcap', S: Nightcap, timed: true, early: [38, 48], twist: ['you', 'kill', 'switch', 'stops'], place: ['cage', 'suite', 'boat'] },
  { id: 'nine', S: NineMinutes, timed: true, twist: ['sister', 'wife', 'pip', 'sham'], place: HALLS.map((h) => h.room) },
  { id: 'fare', S: ReturnFare, timed: true, twist: ['true', 'other', 'fraud', 'paul'], quiet: QUIET },
  { id: 'wax', S: Kindness, timed: true, twist: ['sells', 'ada', 'mother', 'tom'] },
  { id: 'register', S: Register, timed: true, twist: ['forgets', 'first', 'auditor', 'free'], place: ['B', 'C', 'D'] },
  { id: 'soup', S: SecondSitting, timed: true, twist: ['home', 'sorry', 'kit', 'jacob'] },
  { id: 'long', S: LongGame, timed: true, twist: ['fleeced', 'watched', 'double', 'ruined'], place: ['A', 'B', 'C', 'D'] },
  { id: 'ledger', S: RoomLedger, timed: true, twist: ['sold', 'copied', 'caught', 'sea'], place: ['A', 'B', 'C', 'D'] },
  { id: 'forger', S: ForgersTable, timed: true, twist: ['sold', 'real', 'police', 'ink'], place: ['A', 'B', 'C', 'D'] },
  { id: 'seat', S: SeatForSale, timed: true, twist: ['rich', 'widow', 'fake', 'fight'], place: ['A', 'B', 'C', 'D'] },
  { id: 'hartley', S: Hartleys, timed: true, twist: ['both', 'poison', 'hired', 'stranger'], place: ['A', 'B', 'C', 'D'] },
  { id: 'study', S: Understudy, timed: true, twist: ['swap', 'push', 'paste', 'sick'], place: ['A', 'B', 'C', 'D'] },
  { id: 'ice', S: IceWarning, timed: true, twist: ['hushed', 'printed', 'priced', 'silence'], place: ['A', 'B', 'C', 'D'] },
  { id: 'weight', S: DeadWeight, timed: true, twist: ['plates', 'sold', 'widow', 'shovel'], place: ['A', 'B', 'C', 'D'] },
  { id: 'stow', S: Stowaway, timed: true, twist: ['away', 'taken', 'heir', 'knife'] },
];
const WORDS = [
  ['You told me it would be finished tonight.', 'And you told me nobody else knew.', 'Not here. People are listening.'],
  ['I was told you would have it with you.', 'I was told you would be alone.', 'Then we have both been lied to.'],
  ['How long have you known?', 'Since before we sailed. Lower your voice.', 'I will lower it when you tell me the truth.'],
];
/** Everything about an evening that belongs to one place. The Fair has its own (FairStories.js). */
const SHIP = { pool: POOL, words: WORDS, open: OPEN, when: WHEN, memory: MEMORY, idle: [WHEN.early, WHEN.middle, WHEN.late] };
const dice = (seed) => { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

export class Evening {
  constructor(L) {
    this.L = L; this.book = SHIP; this.on = []; this.log = []; this.heard = new Set(); this.cast = new Set(); this.seed = 0; this.used = new Set();
    try { this.mem = JSON.parse(localStorage.getItem(MEMORY)) || {}; } catch { this.mem = {}; }
    const css = document.createElement('style');
    css.textContent = '#evHeard{position:fixed;left:50%;bottom:138px;transform:translateX(-50%);width:max-content;max-width:min(520px,50vw);box-sizing:border-box;padding:8px 16px;border-radius:8px;background:rgba(9,14,18,.8);z-index:30;pointer-events:none;text-align:center;text-wrap:balance;color:#fff4dc;font:500 16px/1.4 "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;opacity:0;transition:opacity .35s}body:has(.ar-subtitle:not([hidden])) #evHeard{bottom:192px}@media(max-height:560px){#evHeard{bottom:112px;font-size:14px}}';
    this.dom = document.createElement('div'); this.dom.id = 'evHeard'; this.dom.setAttribute('aria-live', 'polite');
    document.head.append(css); document.body.append(this.dom);
    this.step = new StepIn(this);
    fetch('./assets/story/voice-by-key.json').then((r) => r.json()).then((v) => { this.voices = v; }).catch((e) => console.warn('[Evening] voices', e));
    fetch('./assets/story/voice-lines.json').then((r) => r.json()).then((v) => { this.lines = v; }).catch((e) => console.warn('[Evening] lines', e));
  }

  /** Another place's stories: what SHIP has, for there. */
  move(book) { this.book = book; try { this.mem = JSON.parse(localStorage.getItem(book.memory)) || {}; } catch { this.mem = {}; } }
  /** The stories' clock: the ship's, or whatever keeps time here, in the same seconds. */
  get now() { return this.book.clock ? this.book.clock() : this.L.run.clockSec; }

  /** Before anyone is given back their own walk. */
  reset() {
    this.step.reset();
    for (const s of this.on) s.end?.();
    for (const n of this.cast) { n.errand?.free(); n.stashed = n.part = n.talking = false; n.gesture = 0; }
    this.used.clear(); this.on = []; this.log = []; this.heard.clear(); this.cast.clear(); this._hush();
  }

  /** only: { story id: shape } for a test. Anything left out is dealt. */
  newVoyage(seed = Math.floor(Math.random() * 1e9), only = null) {
    this.seed = seed;
    const roll = this.roll = dice(seed), B = this.book;
    const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const match = this.L.match?.dealt; if (match) this.mem = {};   // everybody's evening is dealt alike, whatever each of you has seen before
    const past = this.mem.past ||= [], key = (v) => Array.isArray(v) ? v.join() : v;
    const deal = (id, what, list) => { const old = past[0]?.[id]?.[what], fresh = list.filter((v) => key(v) !== old), a = fresh.length ? fresh : list; return a[Math.floor(roll() * a.length)]; };
    // Of the pool, those not seen lately come first.
    const seen = (id) => past.slice(0, KEEP).filter((e) => e[id]).length;
    const drawn = only ? B.pool.filter((d) => only[d.id]) : shuffle(B.pool).sort((a, b) => seen(a.id) - seen(b.id)).slice(0, DRAWN), times = shuffle(Object.keys(B.when)), rec = {};
    this.words = B.words[Math.floor(roll() * B.words.length)]; this.open = shuffle(B.open);
    for (const d of drawn) {
      const shape = { later: d.later && deal(d.id, 'later', d.later), twist: d.twist && deal(d.id, 'twist', d.twist), place: d.place && deal(d.id, 'place', d.place), quiet: d.quiet && deal(d.id, 'quiet', d.quiet) };
      if (d.timed) { shape.when = times.pop() || 'middle'; const [a, b] = d[shape.when] || B.when[shape.when]; shape.start = a + roll() * (b - a); }
      rec[d.id] = Object.fromEntries(Object.entries(shape).filter(([k, v]) => v != null && k !== 'start').map(([k, v]) => [k, key(v)]));
      if (only && !only[d.id]) continue;
      Object.assign(shape, only?.[d.id]);
      const s = new d.S(this, roll, shape); if (s.ready) { s.shape = shape; this.on.push(s); } else console.warn('[Evening] nobody to play', d.id);
    }
    // None, one or two quarrels that are only quarrels, at the hours when a real one could be.
    const idle = roll(), pairs = shuffle([0, 1]).slice(0, idle < 0.15 ? 0 : idle < 0.6 ? 1 : 2);
    for (const pair of pairs) {
      const [a, b] = B.idle[Math.floor(roll() * B.idle.length)], shape = { pair, start: a + roll() * (b - a) };
      if (only) continue;
      const s = new (B.quarrel || Quarrel)(this, roll, shape); if (s.ready) this.on.push(s);
    }
    if (!only || only.side) this.on.push(new (B.side || SideQuests)(this, roll, only?.side));
    if (!only) { past.unshift(rec); past.length = Math.min(past.length, KEEP); this.save(); }
  }
  save() { if (this.L.match?.dealt || this.L.match?.on) return; try { localStorage.setItem(this.book.memory, JSON.stringify(this.mem)); } catch { /* private window */ } }
  /** Cabins a story needs. The strongbox jobs keep out of them. */
  rooms() { return this.on.flatMap((s) => s.rooms?.() || []); }
  /** Somewhere to meet that nobody else has tonight, on one of these decks if there is one left. */
  place(decks, far) { if (this.book.place) return this.book.place(this.open, far); let i = decks ? this.open.findIndex((p) => decks.includes(p[0]) && (!far || Math.hypot(p[1] - far[1], p[2] - far[2]) > 9)) : 0; if (i < 0) i = this.open.findIndex((p) => decks.includes(p[0])); return this.open.splice(Math.max(0, i), 1)[0]; }
  /** Where a quarrel starts, and where they go when they notice you. near: a deck they must not be far from. */
  pair(near) { const i = DECKS.indexOf(near), a = this.place(near && DECKS.filter((_, j) => Math.abs(i - j) < 2)); return [a, this.place([a[0]], a)]; }
  /** A place nobody else has been given tonight. */
  spot(list, tag = '') { const at = Math.floor(this.roll() * list.length), all = list.map((_, i) => list[(at + i) % list.length]), q = all.find((s) => !this.used.has(tag + s)) || all[0]; this.used.add(tag + q); return q; }

  /** Everybody playing. One today; written for six. */
  players() { if (this.L.match?.on) return this.L.match.world.players(); const L = this.L, p = L.player; return [{ id: 0, deck: p.currentDeck, x: p.position.x, z: p.position.z, hidden: !!p.isHiding, live: L.mode === 'live' && !L.takedown?.brig?.inside, busy: !!(L.oneGlass?.busy || p.inLift || p.activeStair || L.isModalOpen()) }]; }
  tell(id, text) { const m = this.L.match; if (m?.on && id !== m.me) m.net.ev('tell', { x: text }, id); else this.step.toast(text); }
  caught(id, by, opts) { const m = this.L.match; if (m?.on && id !== m.me) m.net.ev('caught', { by, o: opts }, id); else this.L._caught(by, opts); }

  /** Give someone a part. n.part: nobody else may use them (Hunter.js, Muster.js). */
  take(woman) { const n = this.L.casting.take(woman, this.roll); if (n) { this.cast.add(n); n.part = true; } return n; }
  send(n, to, speed) { this.L.match?.world.call(null, 'send', [n.id, to, speed]); if (n.errand) { n.errand.speed = speed || n.errand.speed; n.errand.go(to); return n.errand; } return new Errand(this.L.npcManager, n, to, speed); }
  gone(n) { return !n || n.down > 0 || n.ko || n.dead || n.stashed; }
  note(story, what) { if (!this.shadow) this.log.push([+this.now.toFixed(1), story, what]); }

  /** real: seconds since the last frame. Below 20 frames a second the ship's walking slows but her clock does not: stories keep to the clock. */
  update(dt, real = dt) {
    if (real > 0.05) dt = Math.min(real, 1.5);
    const t = this.now;
    const guest = this.L.match?.guest;      // the ship is run on somebody else's page
    for (const s of this.on) guest ? s.follow?.(dt, t) : s.update(dt, t);
    if (!guest) for (let left = dt; left > 0.0001; left -= 0.1) for (const n of this.cast) n.errand?.step(Math.min(left, 0.1));
    this.step.update(dt);
    if (this.quietIn > 0 && (this.quietIn -= dt) <= 0) this.dom.style.opacity = 0;
  }

  /** Something said aloud. You hear it only if you are near enough. Returns how long it takes. */
  speak(n, key) {
    const v = this.voices?.['The-Twelfth-Share|' + key] || this.voices?.[key];
    if (!v) return 2.5; if (this.shadow) return v.seconds;
    if (!this.alone) this.L.match?.world.say({ n: n.id, k: key });
    if (this._near(n)) { this.heard.add(key); this._caption(v.speaker, v.text, v.seconds); this._play(v, 0.9 * (1 - this._away(n) / HEAR) ** 0.6); }
    return v.seconds;
  }

  /** The recording of these words in this person's mouth, if there is one (assets/story/voice-lines.json). */
  spoken(who, text) { return this.lines?.[who + '|' + text] || null; }
  /** Something said that has no key, and perhaps a recording. */
  say(n, who, text, seconds, mouth = who) { if (this.shadow) return; if (!this.alone) this.L.match?.world.say({ n: n.id, w: who, x: text, s: seconds }); if (this._near(n)) { this._caption(who, text, seconds); const v = this.spoken(mouth, text); if (v) this._play(v, 0.9 * (1 - this._away(n) / HEAR) ** 0.6); } }
  _caption(who, text, seconds) { this.dom.textContent = who + ': “' + text + '”'; this.dom.style.opacity = 1; this.quietIn = seconds + 1; }
  _away(n) { const p = this.L.player; return n.deck === p.currentDeck ? Math.hypot(n.pos.x - p.position.x, n.pos.z - p.position.z) : 99; }
  _near(n) {
    const L = this.L, p = L.player;
    return L.mode === 'live' && this._away(n) < HEAR && Math.abs(n.pos.y - p.position.y) < 2 && L.raid?.c?.sight(n.deck, { x: n.pos.x, y: n.pos.y + 1.4, z: n.pos.z }, { x: p.position.x, y: p.position.y + 1.4, z: p.position.z }, 0.02) === 1;
  }

  _hush() { this.no = (this.no || 0) + 1; try { this.src?.stop(); } catch { /* already over */ } this.src = null; this.dom.style.opacity = 0; this.quietIn = 0; }

  async _play(v, level) {
    const a = this.L.audio, no = this.no = (this.no || 0) + 1;
    if (!a?.ctx || a.muted) return;
    try {
      const r = await fetch('./assets/story/audio/' + v.path.split('/').pop().replace('.wav', '.ogg')); if (!r.ok) return;
      const buf = await a.ctx.decodeAudioData(await r.arrayBuffer()); if (no !== this.no) return;
      const src = this.src = a.ctx.createBufferSource(), g = a.ctx.createGain();
      src.buffer = buf; g.gain.value = level; src.connect(g); g.connect(a.compressor); src.start();
    } catch (e) { console.warn('[Evening] voice', e); }
  }

  state() { return { seed: this.seed, t: this.now, log: this.log, heard: [...this.heard], stories: this.on.map((s) => s.state()), step: this.step.state() }; }
}
