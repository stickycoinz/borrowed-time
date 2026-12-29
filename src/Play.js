// Borrowed Time · A PLAY: a story written as a script, running by itself on the ship's clock.
//
//   *play() yields what it is waiting for: a function of dt that says true when it is over. go(), say(), wait(), at() and all()
//   make them. When somebody a scene needs is dead or gone, *lost(key) takes over from wherever the script was.
//   Everything StepIn.js asks of a story has a plain answer here; a story overrides what it wants to be different.
//   Nothing here may use Math.random, or ask where the player is, except to decide what is heard, seen or interrupted.
import { THREE as T } from './three.js?v=20261223-wheel1';
const TILT = new T.Quaternion();
export const ALARM = 150;
export const BOATS = {          // when each is last lowered, and where a story's people wait beside it (TwelfthShare.js has the nearer places)
  'Lifeboat 2': { at: 312, spots: [[7.1, -2.4], [7.0, -4.0], [8.2, -6.4], [6.0, -3.2], [7.6, -5.6], [5.8, -4.8], [5.0, -2.4], [5.0, -4.0]] },
  'Lifeboat 1': { at: 348, spots: [[7.1, 3.2], [6.9, 4.6], [6.0, 3.8], [5.8, 5.2], [5.0, 3.2], [5.0, 4.6], [4.2, 5.4], [4.0, 3.8], [4.2, 6.8], [5.0, 6.6], [6.0, 6.8], [3.0, 4.6]] },
};
// Where people of a finished scene stand about: the open promenade, clear of the benches. [deck, x, z, h]
const REST = [['A', -8.4, 12.6, 0], ['A', -5.4, 12.6, 0], ['A', -2.4, 12.6, 0], ['A', 0.6, 12.6, 0], ['A', 3.6, 12.6, 0], ['A', -8.4, 17.6, 0], ['A', -5.4, 17.9, 0], ['A', -1.2, 17.6, 0], ['A', 1.8, 17.6, 0],
  ['Boat', -7.8, 6, 0], ['Boat', -4.8, 6, 0], ['Boat', -1.8, 6, 0]];
export const LEAD = 30;         // they may be anywhere aboard: clock seconds allowed for walking to where a scene starts
const flat = (a, x, z) => Math.hypot(a.x - x, a.z - z);
export const money = (n) => '$' + Math.round(n).toLocaleString('en-US');

export class Play {
  constructor(E, roll, id) {
    Object.assign(this, { E, L: E.L, roll, id, people: {}, things: [], t: 0, ready: false, over: false, need: [], doors: new Map(), until: null, it: null });
  }

  // ---------------------------------------------------------------- casting
  cast(key, full, woman, boat, n = this.E.take(woman)) {
    if (!n) { this.short = true; return; }
    n.part = true; this.E.cast.add(n);
    this.people[key] = { key, full, n, boat, leave: ALARM + 10 + this.roll() * 50 };
  }
  begin() { if (this.short) return; this.ready = true; this.no = 0; this.track = ['play']; this.steps = 0; this.it = this.play(); }
  end() { for (const p of Object.values(this.people)) if (p.stood) { p.n.seated = false; p.n.seatHipFixed = undefined; if (p.n.bt29) p.n.bt29.seatStyle = p.n.bt29.seatHip = null; } }
  note(s) { if (!this.E.shadow) this.E.note(this.id, s); }
  n(key) { return this.people[key].n; }
  gone(key) { return this.E.gone(this.people[key]?.n); }
  pick(a) { return a[Math.floor(this.roll() * a.length)]; }

  // ---------------------------------------------------------------- what a script can wait for
  at(t) { return () => this.t >= t; }
  wait(sec) { let left = sec; return (dt) => (left -= dt) <= 0; }
  all(...c) { const done = c.map(() => false); return (dt) => { c.forEach((f, i) => { done[i] ||= !!f(dt); }); return done.every(Boolean); }; }
  any(...c) { return (dt) => c.map((f) => f(dt)).some(Boolean); }
  /** Walk there by the real stairs. crew: may use the crew's. Nobody is waited for longer than `patience` of the ship's clock. */
  go(key, [deck, x, z, h = null], speed = 1.35, crew = false, patience = 60) {
    const p = this.people[key], late = this.t + patience;
    if (this.gone(key) || !p) return () => true;
    this.E.send(p.n, { deck, x, z, h, crew: crew || p.n.deck === 'Lower' }, speed);   // only the crew's stairs go all the way down
    const e = p.n.errand, to = e.to;
    return () => this.gone(key) || e.to !== to || e.there || this.t > late;
  }
  face(key, other) { const p = this.people[key], o = this.people[other]?.n || other, e = p.n.errand; if (e?.there && o) e.to.h = Math.atan2(o.pos.x - p.n.pos.x, o.pos.z - p.n.pos.z); }
  /** k: a recording's key. text: something with no recording. Whoever is near enough learns who is speaking. */
  say(key, k, text) {
    const p = this.people[key]; if (!p || this.gone(key) || this.E.shadow) return () => true;
    this.L.match?.world.say({ i: this.E.on.indexOf(this), p: key, k, x: text, h: this.hushed ? 1 : 0 }); const alone = this.E.alone; this.E.alone = true;
    let left; const near = this.E._near(p.n);
    if (text) { left = (this.E.spoken(p.full, text)?.seconds ?? 1.05 + text.length * 0.055) + 0.35; this.E.say(p.n, this.hushed && !p.known ? p.n.name : p.full, text, left, p.full); if (near) this.E.heard.add(this.id + ':' + text); } else left = this.E.speak(p.n, k) + 0.35;
    this.E.alone = alone; if (near && !this.hushed) this.know(key);
    return (dt) => (left -= dt) <= 0;
  }
  *talkOver(...lines) { for (const [key, k, text] of lines) yield this.say(key, k, text); }
  /** Two people who should not be seen together. Every story that opens with a quarrel uses these same words, and so do quarrels that are
   *  not stories. Nobody is named. Then they walk off and finish it somewhere else: only whoever follows finds out what it was. */
  *quarrel(a, b, [first, second], start) {
    const meet = ([deck, x, z], speed) => this.all(this.go(a, [deck, x - 0.6, z, Math.PI / 2], speed), this.go(b, [deck, x + 0.6, z, -Math.PI / 2], speed)), deck = first[0];
    yield this.at(start - LEAD); yield meet(first); yield this.at(start);
    this.hushed = true;
    for (const [i, text] of this.E.words.entries()) { if (this.gone(a) || this.gone(b)) break; yield this.say(i % 2 ? b : a, null, text); }
    this.hushed = false; if (this.gone(a) || this.gone(b)) return;
    yield meet(second, 1.3); yield this.wait(1.5);
    this.note(this.people[a].full + ' and ' + this.people[b].full + ' quarrel on ' + deck);
  }

  // ---------------------------------------------------------------- every frame
  update(dt, t) {
    this.t = t;
    for (const p of Object.values(this.people)) if (p.n.gesture > 0) p.n.gesture -= dt;
    this._doors(dt);
    this.tick?.(dt);
    if (!Object.values(this.people).some((p) => p.n.talking)) this._script(dt);
    this._boats();
  }
  /** On a page that only watches (MatchWorld.js). */
  follow(dt, t) { this.t = t; this.show?.(dt); }
  _script(dt) {
    const missing = this.need.find((k) => this.gone(k));
    if (missing) { this.need = []; this._go('lost', missing); }
    for (let i = 0; i < 20 && this.it && (!this.until || this.until(dt)); i++) { const r = this.it.next(); this.steps++; this.until = r.value || null; if (r.done) { this.it = null; this.over = true; } }
  }
  /** Leave the script where it is and go on with another, by name: in a match every page has to know which one it is. */
  cut(name, ...args) { this.E.L.match?.world.call(this, 'cut', [name, ...args]); this._go(name, ...args); this.over = false; }
  _go(name, ...args) { this.hushed = false; this.no++; this.track = [name, ...args]; this.steps = 0; this.it = this[name](...args); this.until = null; }
  *lost() {}

  /** Through a locked door that is theirs to open: up to it, in or out, and it shuts behind them. who: [key, place] each. */
  *through(id, ...who) {
    const speed = typeof who.at(-1) === 'number' ? who.pop() : 1.3, q = this.L.shipLoader.portalsById.get(id), d = this.doors.get(id);
    who = who.filter(([k]) => !this.gone(k)); if (!who.length || !q) return;
    const sx = Math.sin(q.facing), sz = Math.cos(q.facing), n = this.n(who[0][0]).pos, side = Math.sign((n.x - q.pos[0]) * sx + (n.z - q.pos[2]) * sz) || 1;
    yield this.all(...who.map(([k], i) => this.go(k, [q.deck, q.pos[0] + sx * side * (0.85 + i * 0.75), q.pos[2] + sz * side * (0.85 + i * 0.75), null], speed)));
    d.open = true; let left = 6; yield (dt) => this.L.interaction.doorStates.get(id) && (left -= dt) < 5.2 || (left -= dt) <= 0;
    for (const [k] of who) { yield this.go(k, [q.deck, q.pos[0] - sx * side * 0.95, q.pos[2] - sz * side * 0.95, null], speed, false, 15); if (k !== who.at(-1)[0]) this.go(k, who.find((w) => w[0] === k)[1], speed); }
    const last = who.map(([k, to]) => this.go(k, to, speed, false, 30)); yield this.all(...last); d.open = false;
  }
  /** Only the doors through() opens. */
  _doors(dt) {
    const I = this.L.interaction, S = this.L.shipLoader;
    for (const [id, d] of this.doors) {
      const q = S.portalsById.get(id); if (!q) continue;
      if (d.open) { d.shut = 0; if (!I.doorStates.get(id)) { I.setDoorOpen(id, true, true); d.ours = true; } }
      else if (d.ours && (d.shut = (d.shut || 0) + dt) > 1.2 && I.doorStates.get(id)) { if (I.setDoorOpen(id, false, true)) d.ours = false; }
    }
  }

  // ---------------------------------------------------------------- afterwards
  /** Sat down where they have just walked to, and up again. */
  sit(key, [x, z, h], hip) { if (this.E.shadow) return; const n = this.n(key), e = n.errand; this.people[key].stood = [n.pos.x, n.pos.z]; n.pos.x = x; n.pos.z = z; n.root.position.copy(n.pos); n.facing = n.model.rotation.y = h; if (e) e.to.h = h; n.seated = true; n.huntSpeed = 0; n.seatHipFixed = hip; if (n.bt29) { n.bt29.seatStyle = 'SitRest'; n.bt29.seatHip = hip; } }
  stand(key) { if (this.E.shadow) return; const p = this.people[key], n = p.n; if (!n.seated || !p.stood) return; n.seated = false; n.seatHipFixed = undefined; if (n.bt29) n.bt29.seatStyle = n.bt29.seatHip = null; [n.pos.x, n.pos.z] = p.stood; n.root.position.copy(n.pos); }
  /** The head goes down. Added on top of whatever the clip did this frame. */
  nod(key, by) {
    const p = this.people[key], b = p.head ||= this.O?._head(p.n) || this.L.oneGlass._head(p.n); if (!b || !p.n.visible) return;
    if (p.nodQ && p.nodQ.angleTo(b.quaternion) < 1e-5) return;
    b.quaternion.multiply(TILT.setFromEuler(new T.Euler(by, 0, by * 0.3))); (p.nodQ ||= new T.Quaternion()).copy(b.quaternion);
  }

  rest(...keys) { for (const key of keys) if (!this.gone(key) && !this.people[key].boarding) { const p = this.people[key], full = REST.every((s) => this.E.used.has('' + s)) && this.E.open?.length; p.free = true; this.go(key, full ? [...this.E.place(), 0] : this.E.spot(REST)); } }
  _boats() {
    for (const p of Object.values(this.people)) {
      if (!p.boat || this.gone(p.key)) continue;
      const B = BOATS[p.boat];
      if ((p.free || this.over) && !p.boarding && this.t >= p.leave && this.t < B.at) { p.boarding = true; this.go(p.key, ['Boat', ...this.E.spot(B.spots, p.boat), Math.PI / 2], 2.2); }
      if (this.t < B.at || p.settled) continue;
      if (p.boat === 'Lifeboat 2' && !(p.boarding && p.n.deck === 'Boat' && p.n.errand?.there)) { p.boat = 'Lifeboat 1'; p.boarding = false; continue; }   // missed it: there is one more
      p.settled = true; this.need = this.need.filter((k) => k !== p.key);
      const off = p.boarding && p.n.deck === 'Boat' && p.n.errand?.there;
      this.note(p.full + (off ? ' leaves in ' + p.boat : ' is still aboard'));
      for (const x of this.things) if (x.holder === p.key) { x.stage = off ? 'away' : 'lost'; if (x.value) this.note(x.what + (off ? ' leaves in ' + p.boat : ' is still aboard')); }
      if (off) { p.n.stashed = true; p.n.root.visible = false; }
    }
  }
  /** Dead, by the story's own hand. The body can be searched like any other. */
  kill(key, how, by) { if (this.E.shadow) return; const p = this.people[key]; this.note(p.full + ' ' + how); p.n.errand?.free(); this.E.step.lay(p.n, this.people[by]?.n); }

  // ---------------------------------------------------------------- what StepIn.js asks
  find(n) { return Object.values(this.people).find((p) => p.n === n) || null; }
  know(key) { const p = this.people[key]; if (p.known) return; p.known = true; p.n.name = p.full; this.L._updateLiveHudText?.(); }
  holding(n) { const p = this.find(n); return p && this.things.find((x) => x.holder === p.key) || null; }
  guarded(n) { const p = this.find(n); return !!p && p.guard > this.t; }
  alarm(n) { const p = this.find(n); if (p) p.guard = this.t + 27; this.caught?.(p); }
  buyers(x) { return (x.buyers || []).filter((k) => k !== x.holder && !x.had?.includes(k) && this.people[k] && !this.gone(k)); }
  names(x) { const k = this.buyers(x).filter((q) => this.people[q].known); return k.length ? k.map((q) => this.people[q].full).join(' or ') : 'Somebody aboard'; }
  take(x) { const from = x.holder; (x.had ||= []).push(from); x.holder = 'you'; x.stage = 'taken'; this.note(x.what + ' taken from ' + (this.people[from]?.full || 'the room')); this.taken?.(x, from); }
  seized(x, why) { x.holder = 'purser'; x.stage = 'seized'; this.note('the purser has ' + x.what + ': ' + why); }
  died(n) { const p = this.find(n); if (p) this.note(p.full + ' dies on ' + n.deck + ' Deck'); }
  carriedOff(n) { const p = this.find(n); if (p) for (const x of this.things) if (x.holder === p.key) this.seized(x, p.full + ' is carried off'); }
  study(n) { const p = this.find(n), s = p && this.hint?.(p); if (!s) return ''; p.studied = true; return '  /  ' + s; }
  card() { return ''; }
  talk(n) { const p = this.find(n); return p ? this.words?.(p) || null : null; }
  /** For words(): you have what they want. */
  sale(p, x, open, pay = Math.round(x.value * (x.pays || 1.5) / 10) * 10) {
    return { who: p.known ? p.full : p.n.name, open: { text: open }, options: [{ text: money(pay) + ', and I never saw you.', tag: '[SELL ' + x.what.toUpperCase() + ']', go: () => {
      this.know(p.key); this.L._awardHaul(pay - x.value, '+' + money(pay - x.value) + ' · ' + x.title + ' sold for ' + money(pay));
      x.holder = p.key; x.stage = 'kept'; p.guard = Infinity; this.note('you sell ' + x.what + ' to ' + p.full); this.sold?.(x, p); return { say: 'Done. Now walk away.' };
    } }] };
  }
  owned() { return this.things.filter((x) => x.holder === 'you' && x.value).map((x) => [false, x.title + ' · ' + money(x.value) + ' in 2074' + (this.buyers(x).length ? ' · ' + this.names(x) + ' would pay more' : '')]); }
  rows() { return this.owned(); }

  // ---------------------------------------------------------------- where you are, for interruptions only
  you(deck, x, z, r) { if (this.L.match?.on) return this.E.players().some((q) => q.live && !q.hidden && q.deck === deck && Math.hypot(q.x - x, q.z - z) < r); const p = this.L.player; return this.L.mode === 'live' && p.currentDeck === deck && !p.isHiding && Math.hypot(p.position.x - x, p.position.z - z) < r; }
  seesYou(key, r) { const n = this.n(key), p = this.L.player; if (this.L.match?.on) return !this.gone(key) && this.E.players().some((q) => q.live && !q.hidden && q.deck === n.deck && Math.hypot(q.x - n.pos.x, q.z - n.pos.z) < r && this.L.raid.clear(q, n.pos)); return !this.gone(key) && this.you(n.deck, n.pos.x, n.pos.z, r) && this.L.raid.clear(p.position, n.pos); }

  state() { return { id: this.id, over: this.over, t: this.t, people: Object.fromEntries(Object.entries(this.people).map(([k, p]) => [k, [p.n.id, p.n.deck, +p.n.pos.x.toFixed(1), +p.n.pos.z.toFixed(1), !!p.known, this.gone(k)]])), things: this.things.map((x) => ({ id: x.id, holder: x.holder, stage: x.stage })) }; }
}

/** A quarrel that nothing comes of. */
const IDLE = [
  { a: ['George Amory', false], b: ['Nora Amory', true], end: ['Then tell your mother yourself. I will not write that letter again.', 'It was a hat, George. All this over a hat.'] },
  { a: ['Walter Finch', false], b: ['Edwin Shaw', false], end: ['It was a horse, Walter. It was only ever a horse.', 'I have said I will pay. It was a game of cards.'] },
];
export class Quarrel extends Play {
  constructor(E, roll, shape) {
    super(E, roll, 'quarrel'); this.shape = shape; const who = this.who = IDLE[shape.pair || 0], boat = (w) => w ? 'Lifeboat 2' : 'Lifeboat 1';
    this.cast('a', ...who.a, boat(who.a[1])); this.cast('b', ...who.b, boat(who.b[1])); this.meet = E.pair(); this.last = this.pick(who.end);
    this.begin();
  }
  *play() {
    yield* this.quarrel('a', 'b', this.meet, this.shape.start);
    if (!this.gone('b')) yield this.say('b', null, this.last);
    this.rest('a', 'b');
  }
}
