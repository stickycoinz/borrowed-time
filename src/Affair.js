// Borrowed Time · AN AFFAIR: what the later stories have in common (Kindness.js, Tables.js, Papers.js).
//
//   Two people quarrel in the words anybody might use, walk off and finish it. Whoever follows finds out what it is. Then it goes on
//   without you, and ends one of four ways. What you can always do: take what somebody is carrying, sell it to who wants it, say what you
//   heard for money, warn somebody, or kill somebody. When one of them is gone the rest go home and the prize that was coming never does.
//   Everything about a story that never changes is a getter or a method, so that a match does not send it round.
import { Play, money } from './Play.js?v=20261223-wheel1';

export class Affair extends Play {
  /** who: { key: [name, woman, boat?] }. boat null: they never get off. */
  constructor(E, roll, shape, id, who) {
    super(E, roll, id); this.shape = shape; this.stage = 'before';
    for (const [key, [full, woman, boat]] of Object.entries(who)) this.cast(key, full, woman, boat === undefined ? woman ? 'Lifeboat 2' : 'Lifeboat 1' : boat);
  }
  /** Where they meet, and where it goes on. All of it chosen now, so that every page of a match has the same. */
  open(near, rail) { if (rail) this.rail = this.E.spot(RAIL); this.meet = this.E.pair(near); this.next2 = this.E.place([this.meet[1][0]]); this.last2 = this.E.place(); this.begin(); }

  // ---------------------------------------------------------------- what the scripts are made of
  prize(id, title, value, holder, buyers = [], pays = 1.5, what = title[0].toLowerCase() + title.slice(1)) { if (!this.thing(id)) this.things.push({ id, title, what, value, holder, buyers, pays, stage: 'kept' }); }
  thing(id) { return this.things.find((x) => x.id === id); }
  /** Everybody to one place, turned to each other. */
  gather([deck, x, z], ...keys) {
    const M = this.L.npcManager, y = this.L.shipLoader.getDeckFloor(deck), at = [[-0.6, 0], [0.6, 0], [0, 1], [0, -1]];
    return this.all(...keys.map((k, i) => { let px = x + at[i][0], pz = z + at[i][1]; if (i > 1) [px, pz] = M._nearestFree(px, y, pz); return this.go(k, [deck, px, pz, Math.atan2(x - px, z - pz)], i ? 1.3 : 1.4, false, 40); }));
  }
  /** Out of the way until they are wanted: where the last of it will happen, and nobody on anybody else's toes. */
  aside(key) { const [deck, x, z] = this.last2, i = Object.keys(this.people).indexOf(key), a = 2.1 * i, [px, pz] = this.L.npcManager._nearestFree(x + Math.sin(a) * 1.5, this.L.shipLoader.getDeckFloor(deck), z + Math.cos(a) * 1.5); return this.go(key, [deck, px, pz, a]); }
  /** From one hand to another, if it is still there to give. */
  *hand(from, to, id) {
    const x = this.thing(id); if (!x || x.holder !== from || this.gone(from) || this.gone(to)) return;
    this.face(from, to); this.face(to, from); this.n(from).gesture = this.n(to).gesture = 1.6; yield this.wait(1.7);
    if (x.holder === from) { x.holder = to; this.note(this.people[to].full + ' has ' + x.what); }
  }
  *murder(key, how, by) {
    this.need = this.need.filter((k) => k !== key); this.face(by, key); this.n(by).gesture = 1.4; yield this.wait(1.2);
    if (!this.gone(key)) this.kill(key, how + ' ' + this.people[by].full, by);
    yield this.wait(1.5);
  }
  close(note, ...stay) { this.stage = 'done'; this.need = []; if (note) this.note(note); for (const k of stay) this.people[k].boat = null; this.rest(...Object.keys(this.people)); }
  *lost(key) {
    this.stage = 'spoiled'; this.note(this.people[key].full + ' is gone'); yield this.wait(4);
    const k = Object.keys(this.people).find((q) => !this.gone(q)); if (k) yield this.say(k, null, this.missed || 'They were only just here.');
    this.close('');
  }
  /** Straight there, before anybody is aboard to see it. */
  put(key, [deck, x, z, h = 0]) { const p = this.people[key], n = p?.n; if (!n) return; n.deck = deck; n.pos.set(x, this.L.shipLoader.getDeckFloor(deck), z); n.root.position.copy(n.pos); n.facing = n.model.rotation.y = h; this.E.send(n, { deck, x, z, h }, 1.3); }

  // ---------------------------------------------------------------- behind a locked door
  /** A cabin nobody else has tonight. in: where somebody stands inside. */
  cabin() {
    const S = this.L.shipLoader, M = this.L.npcManager, used = new Set([...this.E.rooms(), ...KEPT]);
    const all = S.data.portals.filter((q) => q.locked && q.key && q.key === q.b && /^[BCD]\.(fore|aft)/.test(q.b) && !used.has(q.b)).sort((a, b) => a.id < b.id ? -1 : 1), q = this.pick(all); if (!q) { this.short = true; return; }
    const room = S.roomsById.get(q.b), c = room.polygon.reduce((m, p) => [m[0] + p[0] / room.polygon.length, m[1] + p[1] / room.polygon.length], [0, 0]), sx = Math.sin(q.facing), sz = Math.cos(q.facing), s = Math.sign((c[0] - q.pos[0]) * sx + (c[1] - q.pos[2]) * sz) || 1, y = S.getDeckFloor(q.deck);
    const spot = (d) => M._nearestFree(q.pos[0] + sx * s * d, y, q.pos[2] + sz * s * d), h = Math.atan2(-sx * s, -sz * s);
    this.room = q.b; this.door = q.id; this.doors.set(q.id, {}); this.inside = [q.deck, ...spot(1.9), h]; this.by = [q.deck, ...spot(1.15), h + Math.PI]; this.out = [q.deck, q.pos[0] - sx * s * 1.3, q.pos[2] - sz * s * 1.3, h + Math.PI];
  }
  rooms() { return this.room ? [this.room] : []; }
  _unlock() { const q = this.L.shipLoader.portalsById.get(this.door); if (q?.locked) { this.wasLocked = true; q.locked = false; } }
  end() { super.end(); const q = this.wasLocked && this.L.shipLoader.portalsById.get(this.door); if (q) q.locked = true; }
  where() { const r = this.L.shipLoader.roomsById.get(this.room); return (r?.cabinNo ? 'cabin ' + r.cabinNo + ', ' : '') + this.door[0] + ' Deck ' + (this.out[2] < 0 ? 'forward' : 'aft'); }
  /** Standing beside somebody who is shut in. */
  beside(key, p) { const n = this.n(key); return !this.gone(key) && p.currentDeck === n.deck && Math.hypot(n.pos.x - p.position.x, n.pos.z - p.position.z) < 1.7 && this.L.raid.clear(p.position, n.pos); }

  // ---------------------------------------------------------------- you
  heard(...lines) { return lines.some((t) => this.E.heard.has(t.includes('|') ? t : this.id + ':' + t)); }
  pay(n, who) { this.L._awardHaul(n, '+' + money(n) + ' · ' + who); }
  /** asks(p): { open, options: [[what you say, [TAG], what happens]] } while something can still be changed. secrets: { key: [lines that give it away, what you say, what they pay, what they answer] } */
  asks() { return null; }
  get secrets() { return {}; }
  get tells() { return {}; }
  hint(p) { return this.tells[p.key]?.[this.stage] || (this.holding(p.n)?.value ? 'Keeps one hand on a pocket' : ''); }
  words(p) {
    const x = this.things.find((q) => q.holder === 'you' && q.value && q.buyers?.includes(p.key)); if (x) return this.sale(p, x, 'Where did you get that?');
    if (!p.known) return null;
    const who = p.full, a = this.asks(p); if (a) return { who, open: { text: a.open }, options: a.options.map(([text, tag, go]) => ({ text, tag, go })) };
    const s = this.secrets[p.key]; if (!s || p.paid || !['done', 'spoiled'].includes(this.stage) || !this.heard(...s[0])) return null;
    return { who, open: { text: 'Yes? Do I know you?' }, options: [{ text: s[1], tag: '[' + money(s[2]) + ' TO KEEP QUIET]', go: () => { p.paid = true; this.pay(s[2], who); this.note(who + ' pays for your silence'); return { say: { text: s[3] || 'Take it. And forget my face.' } }; } }] };
  }
  /** You said something, and it goes another way from here. */
  turn(stage, name, note) { this.need = []; this.stage = stage; this.note(note); this.cut(name); }
}
const RAIL = [['Boat', -4.8, 6, 0], ['Boat', -7.8, 6, 0], ['Boat', -1.8, 6, 0]];      // the same places people of a finished scene use (Play.js), so only one of them gets each
const KEPT = ['D.fore2in01', 'C.aft2in02', 'B.fore1in01'];      // Nine Minutes of Music may want these
