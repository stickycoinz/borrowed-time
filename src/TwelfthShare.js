// Borrowed Time · THE TWELFTH SHARE, running by itself.
//
//   Three things change hands twice each, among six people who look and are labelled like ordinary guests:
//     the stone        Oscar Byrne  -> Hugh Archer  -> Anna Ward     away in Lifeboat 2
//     the wages        Anna Ward    -> Philip Wood  -> Hugh Archer   away in Lifeboat 1
//     the photograph   Sybil Palmer -> Lillian Vale -> Philip Wood   away in Lifeboat 1
//   Ward, Wood and Archer are each in two of them, so one missing person can spoil more than one.
//   Who plays them, where they meet, when, and why Byrne is giving up the stone change with the evening's seed.
//   A name is only heard when somebody says something. If one of a pair is not there, the other waits, gives up, and
//   whoever has the thing keeps it.
//   StepIn.js is how you interfere. The rules for it are in the second half of this file: take, lie, sell, died.
//   A thing's holder is one of the six, or 'you', 'hidden' or 'purser'.
// Meeting places: ten of Evening.js's list, which every story shares.
const WHY = ['hand', 'auction', 'claim', 'peace'];   // which of Byrne's reasons: the recordings differ
// Ship's clock: each of its seconds is three real ones.
const FIRST = [8, 60];           // when each thing first sets off
const LINGER = [15, 55];         // how long it is carried before it moves on
const PATIENT = 27;              // how long the first to arrive waits
const ALARM = 150, LATE = ALARM + 80, GIVE_UP = ALARM + 110;   // no new meeting after LATE; none goes on past GIVE_UP
const BOATS = {                  // the last lowering, and where they wait beside it
  'Lifeboat 2': { at: 312, spots: [[9.0, -2.6], [8.1, -3.4], [9.8, -3.7]] },
  'Lifeboat 1': { at: 348, spots: [[8.0, 3.6], [8.9, 4.4], [8.0, 5.2]] },
};
const CAST = {                   // name, woman, boat
  byrne: ['Byrne', false, 'Lifeboat 1'], archer: ['Archer', false, 'Lifeboat 1'], wood: ['Wood', false, 'Lifeboat 1'],
  ward: ['Ward', true, 'Lifeboat 2'], palmer: ['Palmer', true, 'Lifeboat 2'], vale: ['Vale', true, 'Lifeboat 2'],
};
const THINGS = [                 // [giver, taker, recorded line]
  { id: 'stone', what: 'the stone', title: 'The stone', value: 1800, pays: 1.6, legs: [['byrne', 'archer', 'transfer.J.0|target|'], ['archer', 'ward', 'transfer.J.1|bookie|']] },
  { id: 'wages', what: 'the wages', title: 'The wages', value: 1200, pays: 1.6, legs: [['ward', 'wood', 'transfer.F.0|fixer|'], ['wood', 'archer', 'transfer.F.1|porter|']] },
  { id: 'photo', what: 'the photograph', title: 'The photograph', value: 700, pays: 2.4, legs: [['palmer', 'vale', 'transfer.B.0|seller|'], ['vale', 'wood', 'transfer.B.1|collector|']] },
];
// Where somebody puts a thing you have frightened them into hiding.
const NOOKS = [['A', 2.6, 3.95, 'behind the folding screen in the A Deck smoking room'], ['A', 0, 26.55, 'in the lee of the aft deckhouse, A Deck'], ['Boat', -4.55, -29, 'behind the forward funnel casing, Boat Deck']];
const FULL = { byrne: 'Oscar Byrne', archer: 'Hugh Archer', wood: 'Philip Wood', ward: 'Anna Ward', palmer: 'Sybil Palmer', vale: 'Lillian Vale' };
const NEXT_PAYS = 1.3;           // the next in line pays this much of its worth; the last one pays x.pays
// Recorded lines. open: what they say when you come up. hide: you frighten them, they answer. claim: you say it is for you.
const SAY = {
  'byrne stone': { open: 'target.held.line|target|', hide: ['target.held.choice.3|player|', 'target.held.reply.3|target|'] },
  'archer stone': { open: 'bookie.risk.line|bookie|', hide: ['bookie.risk.choice.1|player|', 'bookie.risk.reply.1|bookie|'] },
  'ward stone': { open: 'fixer.stone.line|fixer|', hide: ['fixer.stone.choice.1|player|', 'fixer.stone.reply.1|fixer|'] },
  'ward wages': { open: 'fixer.early.line|fixer|', claim: ['fixer.early.choice.1|player|', 'fixer.early.reply.1|fixer|'] },
  'wood wages': { open: 'porter.paper.line|porter|', hide: ['porter.paper.choice.2|player|', 'porter.paper.reply.2|porter|'] },
  'archer wages': { open: 'bookie.free.line|bookie|' },
  'palmer photo': { open: 'seller.before.line|seller|', hide: ['seller.before.choice.2|player|', 'seller.before.reply.2|seller|'] },
  'vale photo': { open: 'collector.hold.line|collector|', hide: ['collector.hold.choice.2|player|', 'collector.hold.reply.2|collector|'] },
  'wood photo': { open: 'porter.packet.line|porter|', hide: ['porter.packet.choice.1|player|', 'porter.packet.reply.1|porter|'] },
};
const ROLE = { byrne: 'target', archer: 'bookie', wood: 'porter', ward: 'fixer', palmer: 'seller', vale: 'collector' };
const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const at = ([deck, x, z], side, h) => ({ deck, x: x + side * 0.55, z, h });

export class TwelfthShare {
  constructor(E, roll, shape = {}) {
    this.E = E; this.id = 'share';
    const between = ([a, b]) => a + roll() * (b - a), spots = Array.from({ length: 10 }, () => [...E.place()]);
    const place = () => spots.splice(Math.floor(roll() * spots.length), 1)[0];
    this.why = WHY[Math.floor(roll() * WHY.length)];
    // leg: 0 or 1, the handover it is waiting for or in the middle of. stage: waiting, meeting, passing, kept, broken, away, lost.
    this.things = THINGS.map((d) => ({ ...d, meet: [place(), place()], leg: 0, stage: 'waiting', holder: d.legs[0][0], had: [d.legs[0][0]], next: between(FIRST) + (shape.later || 0), linger: between(LINGER), since: null, hold: 0 }));
    this.people = {};
    for (const [key, [, woman]] of Object.entries(CAST)) this.people[key] = { key, n: E.take(woman), leave: ALARM + 6 + roll() * 60, busy: null, boarding: false };
    const n = NOOKS.map((q) => [...q]); this.nooks = NOOKS.map(() => n.splice(Math.floor(roll() * n.length), 1)[0]);
    this.quiet = spots.pop();    // where a lie sends somebody: nobody else goes there
    this.rest = spots;           // the places nobody meets at: where people stand about in between
    this.ready = Object.values(this.people).every((p) => p.n);
  }

  end() {}

  _taken(thing) { return thing.holder === 'you' || /^p\d$/.test(thing.holder); }   // by whoever is playing
  _name(key) { if (/^p\d$/.test(key)) return 'One of the thieves'; return CAST[key]?.[0] || { you: 'You', hidden: 'Nobody', purser: 'The purser' }[key]; }
  _note(thing, what) { this.E.note(thing.id, what); }
  _done(thing) { return !['waiting', 'meeting', 'passing', 'robbed', 'hiding'].includes(thing.stage); }
  _pair(thing) { const [a, b] = thing.legs[thing.leg]; return [this.people[a], this.people[b]]; }

  _start(thing) {
    const [a, b] = this._pair(thing), spot = thing.meet[thing.leg];
    a.busy = b.busy = thing; thing.stage = 'meeting'; thing.since = null;
    this.E.send(a.n, thing.sent ? at(this.quiet, 0, Math.PI) : at(spot, -1, Math.PI / 2), 1.35);
    if (thing.off) b.busy = null; else this.E.send(b.n, at(spot, 1, -Math.PI / 2), 1.35);
    this._note(thing, this._name(a.key) + ' and ' + this._name(b.key) + ' set off for ' + spot[0]);
  }

  /** Both there: true. One of them is not coming: 'never'. */
  _met(thing, t) {
    const E = this.E, [a, b] = this._pair(thing), there = (p) => !E.gone(p.n) && p.n.errand?.there;
    if (!thing.sent && !thing.off && there(a) && there(b)) return true;
    if (E.gone(a.n) && E.gone(b.n) || t > GIVE_UP) return 'never';
    if (there(a) || there(b)) { thing.since ??= t; if (t - thing.since > PATIENT) return 'never'; }
    return false;
  }

  _part(thing) {                 // they go their own ways
    for (const p of this._pair(thing)) {
      if (p.busy && p.busy !== thing || p === thing.stays) continue;
      p.busy = null;
      const i = Object.keys(CAST).indexOf(p.key);
      if (this.rest.length && !this.E.gone(p.n)) this.E.send(p.n, at(this.rest[i % this.rest.length], i < 3 ? -1 : 1, i < 3 ? -Math.PI / 2 : Math.PI / 2), 1.35);   // back to back
    }
  }

  _broken(thing, why) {
    this._part(thing);
    if (!this.people[thing.holder]) { thing.stage = this._taken(thing) ? 'taken' : 'seized'; this._note(thing, why); return; }
    thing.stage = 'broken'; this._note(thing, 'broken: ' + why + '. ' + this._name(thing.holder) + ' keeps ' + thing.what); }

  /** The meeting they came for, and an empty pocket. */
  _robbed(thing, t) {
    const [a, b] = this._pair(thing);
    this.E.say(a.n, FULL[a.key], 'It was in my pocket. It was here. Somebody has had it.', 4);
    thing.hold = 4.5; thing.stage = 'robbed'; thing.stays = b; b.waits = t + 30;   // the buyer stands about a while: you could still sell
    this._note(thing, this._name(a.key) + ' finds ' + thing.what + ' gone');
  }

  _thing(thing, dt, t) {
    const E = this.E, [a, b] = this._pair(thing);
    if (thing.stage === 'waiting') {
      if (t < thing.next && t <= LATE) return;
      if (t > LATE || a.boarding || b.boarding) { thing.stage = this.people[thing.holder] ? 'kept' : 'taken'; this._note(thing, 'too late: ' + this._name(thing.holder) + ' keeps ' + thing.what); }
      else if (!a.busy && !b.busy) this._start(thing);
    } else if (thing.stage === 'meeting') {
      const ok = this._met(thing, t);
      if (ok === 'never') this._broken(thing, this._name(a.key) + ' or ' + this._name(b.key) + ' never came');
      else if (ok && thing.holder !== a.key) this._robbed(thing, t);
      else if (ok) { thing.hold = E.speak(a.n, thing.legs[thing.leg][2] + (thing.id === 'stone' ? this.why : '')) + 0.8; thing.stage = 'passing'; this._learn(thing, a, b); }
    } else if (thing.stage === 'robbed') {
      if ((thing.hold -= dt) > 0) return;
      this._part(thing); a.busy = b.busy = null; thing.stage = this._taken(thing) ? 'taken' : 'broken';
    } else if (thing.stage === 'hiding') this._hiding(thing, dt);
    else if (thing.stage === 'passing') {
      if (E.gone(a.n) || E.gone(b.n)) return this._broken(thing, 'interrupted at the handover');
      if (thing.holder !== a.key) { this._part(thing); thing.stage = 'taken'; return; }
      if ((thing.hold -= dt) < 1.7 && !thing.reached) { thing.reached = true; a.n.gesture = 1.7; b.n.gesture = 1.5; }   // the hand goes out (NPCManager._actFor)
      if (thing.hold > 0) return;
      thing.reached = false; thing.sent = thing.off = false; thing.holder = b.key; thing.had.push(b.key); this._note(thing, thing.what + (thing.id === 'wages' ? ' pass to ' : ' passes to ') + this._name(b.key));
      this._part(thing);
      if (thing.leg) thing.stage = 'kept'; else { thing.leg = 1; thing.stage = 'waiting'; thing.next = t + thing.linger; }
    }
  }

  update(dt, t) {
    const E = this.E; this.t = t;
    for (const p of Object.values(this.people)) if (p.n.gesture > 0) p.n.gesture -= dt;
    for (const thing of [...this.things].sort((a, b) => a.next - b.next)) if (!this._done(thing)) this._thing(thing, dt, t);

    // The alarm: they go up like everyone else, at a hurry, but not before a handover they are still needed for.
    const people = Object.values(this.people);
    people.forEach((p) => {
      if (t < p.leave || p.boarding || E.gone(p.n)) return;
      if (this.things.some((x) => !this._done(x) && x.legs.slice(x.leg).some((l) => l[0] === p.key || l[1] === p.key))) return;
      const hid = this.things.find((x) => x.holder === 'hidden' && x.owner === p.key);
      if (hid && !E.gone(p.n)) {   // back for what they hid
        if (!hid.fetching) { hid.fetching = true; E.send(p.n, { ...hid.spot, h: null }, 2.3); }
        if (!p.n.errand?.there) return;
        hid.holder = p.key; hid.stage = 'kept'; this._note(hid, this._name(p.key) + ' takes ' + hid.what + ' out of hiding');
      }
      if (p.waits > t) return;
      p.boarding = true;
      const boat = CAST[p.key][2], [x, z] = BOATS[boat].spots[people.filter((q) => CAST[q.key][2] === boat).indexOf(p)];
      E.send(p.n, { deck: 'Boat', x, z, h: Math.PI / 2 }, 2.3);
    });
    for (const [boat, { at: time }] of Object.entries(BOATS)) {
      if (t < time || this[boat]) continue;
      this[boat] = true;
      for (const p of people) {
        if (CAST[p.key][2] !== boat) continue;
        const off = !E.gone(p.n) && p.n.deck === 'Boat' && p.n.errand?.there && p.boarding;
        for (const x of this.things) if (x.holder === p.key) { x.stage = off ? 'away' : 'lost'; this._note(x, x.what + (off ? (x.id === 'wages' ? ' leave in ' : ' leaves in ') + boat + ' with ' + this._name(p.key) : (x.id === 'wages' ? ' are' : ' is') + ' still aboard')); }
        if (off) { p.n.stashed = true; p.n.root.visible = false; }
      }
    }
  }

  // ================================================================ stepping in (StepIn.js)
  find(n) { return Object.values(this.people).find((p) => p.n === n) || null; }
  holding(n) { const p = this.find(n); return p && this.things.find((x) => x.holder === p.key) || null; }
  /** Who it was still meant for. */
  buyers(x) { return x.legs.slice(x.leg).map((l) => l[1]).filter((k) => !x.had.includes(k) && !this.E.gone(this.people[k].n)); }
  names(x) { const k = this.buyers(x).filter((q) => this.people[q].known); return k.length ? k.map((q) => FULL[q]).join(' or ') : 'Somebody aboard'; }
  price(x, key) { return Math.round(x.value * (key === x.legs[1][1] ? x.pays : NEXT_PAYS) / 10) * 10; }
  guarded(n) { const p = this.find(n); return !!p && p.guard > this.t; }

  know(key) { const p = this.people[key]; if (p.known) return; p.known = true; p.n.name = FULL[key]; this.E.L._updateLiveHudText?.(); }
  _learn(thing, a, b) { if (this.E.heard.has(thing.legs[thing.leg][2] + (thing.id === 'stone' ? this.why : ''))) { this.know(a.key); this.know(b.key); this.last = thing; this.E.L._updateLiveHudText?.(); } }

  /** What you see when you study somebody. It also lets you speak to them. */
  study(n) {
    const p = this.find(n); if (!p) return '';
    if (this.holding(n)) { p.studied = true; return '  /  Keeps one hand on a pocket'; }
    if (this.things.some((x) => !this._done(x) && x.legs.slice(x.leg).some((l) => l[1] === p.key)) || p.waits > this.t) { p.studied = true; return '  /  Watching for somebody'; }
    return '';
  }

  /** It is yours. The two who were to meet do not know yet, unless they saw. */
  take(x) {
    const from = x.holder; x.holder = 'you'; x.fetching = false; this.last = x;
    if (!['waiting', 'meeting', 'passing'].includes(x.stage)) { if (x.stage === 'hiding') this._free(x); x.stage = 'taken'; }
    this._note(x, 'taken from ' + (from === 'hidden' ? 'where it was hidden' : this._name(from)));
  }
  _free(x) { for (const p of Object.values(this.people)) if (p.busy === x) p.busy = null; }
  snatched(x) { this._pair(x).forEach((p) => { this.know(p.key); p.guard = this.t + 40; }); this._part(x); x.stage = 'taken'; }
  alarm(n) { const p = this.find(n); if (p) p.guard = this.t + 27; }
  seized(x, why) { x.holder = 'purser'; if (this._done(x)) x.stage = 'seized'; this._note(x, 'the purser has ' + x.what + ': ' + why); }

  died(n) { const p = this.find(n); if (p) this.E.note('share', this._name(p.key) + ' dies on ' + n.deck + ' Deck'); }
  carriedOff(n) { const p = this.find(n); if (p) for (const x of this.things) if (x.holder === p.key) this.seized(x, this._name(p.key) + ' is carried off'); }

  /** A card in a dead man's pocket: who they were to meet, and where. */
  card(n) {
    const p = this.find(n); if (!p) return '';
    this.know(p.key);
    const x = this.things.find((q) => !this._done(q) && q.legs[q.leg].slice(0, 2).includes(p.key)); if (!x) return '';
    const other = x.legs[x.leg][0] === p.key ? x.legs[x.leg][1] : x.legs[x.leg][0], [deck, X, Z] = x.meet[x.leg];
    this.know(other); this.last = x;
    return 'A card: “' + FULL[other] + ', ' + this._where(deck, X, Z) + '”';
  }
  _where(deck, x, z) { return deck + ' Deck, ' + (this.E.L.shipLoader.getRoomAt(deck, x, z)?.name || 'by the stairs').replace(/^[A-G][- ]deck |,? [A-G][- ]deck$/gi, ''); }

  // ---------------------------------------------------------------- lies
  /** What E opens on this person: { who, open, options: [{ k | text, tag, go() -> { say, toast, heat } }] }, or null for small talk. */
  talk(n) {
    const p = this.find(n); if (!p) return null;
    const mine = this.things.find((x) => x.holder === 'you' && this.buyers(x).includes(p.key) && !['passing'].includes(x.stage));
    if (!mine && (!p.known && !p.studied || p.boarding && !this.holding(n))) return null;
    if (this.things.some((x) => x.stage === 'passing' && this._pair(x).includes(p))) return null;
    const x = this.holding(n), who = p.known ? FULL[p.key] : n.name;
    if (mine) return this._sale(p, mine, who);
    if (p.lied && (x || p.busy)) return { who, open: { k: 'shared.face.line|' + ROLE[p.key] + '|' }, options: [] };
    if (x && !['hiding', 'robbed'].includes(x.stage)) return this._asHolder(p, x, who);
    const w = this.things.find((q) => ['waiting', 'meeting'].includes(q.stage) && q.legs[q.leg][1] === p.key && !q.off);
    return w ? this._asTaker(p, w, who) : null;
  }

  _asHolder(p, x, who) {
    this.last = x;
    const says = SAY[p.key + ' ' + x.id] || {}, on = ['waiting', 'meeting'].includes(x.stage), leg = x.legs[x.leg];
    const other = on ? leg[1] : (x.legs.find((l) => l[1] === p.key) || leg)[0];   // the name that proves you belong to this
    const options = [];
    options.push({ ...(says.hide ? { k: says.hide[0] } : { text: 'You are being watched. Put it out of sight.' }), go: () => { this._lie(p); this._hide(p, x); return { say: says.hide ? { k: says.hide[1] } : 'Then I shall find somewhere for it.', toast: 'They are going to hide it · Follow them' }; } });
    if (on && !x.sent && !(p.n.deck === this.quiet[0] && Math.hypot(p.n.pos.x - this.quiet[1], p.n.pos.z - this.quiet[2]) < 20)) options.push({ text: 'The meeting has moved. ' + this._where(...this.quiet) + '.', go: () => { this._lie(p); this._send(p, x); return { say: 'Again? Very well.', toast: 'They will wait alone · ' + this._where(...this.quiet) }; } });
    const knows = this.people[other].known, claim = says.claim;
    options.push({ ...(claim && knows ? { k: claim[0] } : { text: knows ? FULL[other] + ' sent me. I am to take it from here.' : 'I was sent for it. I am to take it from here.' }), go: () => {
      this._lie(p);
      if (!knows) { p.guard = this.t + 27; return { say: 'Sent by whom? You had better go.', toast: 'You needed a name they trust · Listen to a handover first', heat: 20 }; }
      this.E.step._gain(this, x, 0, 'They gave you ' + x.what);
      if (x.stage === 'waiting' || x.stage === 'meeting') { this._part(x); x.stage = 'taken'; x.stays = null; this.people[other].waits = this.t + 30; }
      return { say: claim ? { k: claim[1] } : 'Then take it, and tell them I was never here.', toast: '' };
    } });
    return { who, open: says.open ? { k: says.open } : 'Yes?', options };
  }

  _asTaker(p, x, who) {
    return { who, open: 'I am waiting for somebody. You are not them.', options: [
      { text: 'They are not coming. A steward has them.', go: () => { this._lie(p); this._callOff(p, x); return { say: 'Then I was never here.', toast: 'They are leaving · Whoever comes will wait alone' }; } },
      { text: 'Who are you waiting for?', go: () => { const g = x.legs[x.leg][0]; if (this.people[g].known) return { say: 'You know that already, or you would not be asking.' }; p.guard = this.t + 27; return { say: 'That is a strange thing to ask a stranger.', heat: 8 }; } },
    ] };
  }

  _sale(p, x, who) {
    const pay = this.price(x, p.key);
    return { who, open: x.id === 'photo' ? 'That envelope. Where did you get it?' : x.id === 'wages' ? 'I know that seal. That bundle was meant for me.' : 'I know what is in that handkerchief. It was promised to me.', options: [
      { text: money(pay) + ', and I never saw you.', tag: '[SELL ' + x.what.toUpperCase() + ']', go: () => { this._sell(p, x, pay); return { say: 'Done. Now walk away.' }; } },
    ] };
  }

  _lie(p) { p.lied = true; }
  _sell(p, x, pay) {
    this.know(p.key);
    if (['meeting', 'robbed'].includes(x.stage)) { x.stays = null; this._part(x); }
    this.E.L._awardHaul(pay - x.value, '+' + money(pay - x.value) + ' · ' + x.title + ' sold for ' + money(pay));
    x.holder = p.key; x.had.push(p.key); p.guard = Infinity; p.waits = 0;
    if (p.key === x.legs[0][1]) { x.leg = 1; x.stage = 'waiting'; x.next = this.t + x.linger; x.sent = x.off = false; } else x.stage = 'kept';
    this._note(x, 'you sell ' + x.what + ' to ' + this._name(p.key));
  }
  /** Sent to the wrong place: they wait there while the other waits here. */
  _send(p, x) { x.sent = true; this._note(x, 'you send ' + this._name(p.key) + ' to the wrong place'); if (x.stage === 'meeting') { x.since = null; this.E.send(p.n, at(this.quiet, 0, Math.PI), 1.35); } else x.next = this.t; }
  _callOff(p, x) { x.off = true; this._note(x, 'you tell ' + this._name(p.key) + ' it is off'); if (x.stage === 'meeting') { p.busy = null; x.since = null; this.E.send(p.n, at(this.rest[0], 1, Math.PI / 2), 1.35); } else x.next = this.t; }
  _hide(p, x) {
    if (x.stage === 'meeting') { this._part(x); }
    const [deck, X, Z, say] = this.nooks[this.things.indexOf(x)];
    x.stage = 'hiding'; x.spot = { deck, x: X, z: Z, say }; x.owner = p.key; x.hold = 2.2; p.busy = x;
    this.E.send(p.n, { deck, x: X, z: Z, h: null }, 1.6); this._note(x, 'you frighten ' + this._name(p.key) + ' into hiding ' + x.what);
  }
  _hiding(x, dt) {
    const p = this.people[x.owner];
    if (this.E.gone(p.n)) { p.busy = null; x.stage = 'broken'; return; }
    if (!p.n.errand?.there) return;
    if (!x.reached) { x.reached = true; p.n.gesture = 2; }
    if ((x.hold -= dt) > 0) return;
    x.reached = false; x.holder = 'hidden'; x.stage = 'hidden'; p.busy = null;
    this._note(x, this._name(p.key) + ' hides ' + x.what + ' ' + x.spot.say);
    const i = Object.keys(CAST).indexOf(p.key); this.E.send(p.n, at(this.rest[i % this.rest.length], i < 3 ? -1 : 1, i < 3 ? -Math.PI / 2 : Math.PI / 2), 1.35);
  }

  /** For the list of things to do. Only what you know. */
  rows() {
    const out = [];
    for (const x of this.things) {
      if (x.holder === 'you') out.push([false, x.title + ' · ' + money(x.value) + ' in 2074' + (this.buyers(x).length ? ' · ' + this.names(x) + ' would pay more' : '')]);
      else if (x === this.last && this.people[x.holder]?.known && !['away', 'lost'].includes(x.stage)) out.push([false, FULL[x.holder] + ' has ' + x.what + ' · Follow, rob or lie to them']);
    }
    return out.slice(0, 2);
  }

  state() {
    const who = ({ n }) => n && [n.id, n.name, n.deck, +n.pos.x.toFixed(1), +n.pos.z.toFixed(1), !!n.errand?.there, !!n.flight, !!n.errand?.lost];
    return { why: this.why, things: this.things.map((x) => ({ id: x.id, stage: x.stage, leg: x.leg, holder: this._name(x.holder), meet: x.meet })), people: Object.fromEntries(Object.values(this.people).map((p) => [p.key, who(p)])) };
  }
}
