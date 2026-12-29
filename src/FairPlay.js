// Borrowed Time · A PLAY AT THE FAIR: what the Fair's stories have that the ship's do not (Play.js, Affair.js).
//
//   The clock is the ship's: 360 to an evening, so three seconds of yours to one of its. The current fails at 160 and the last way out shuts at 360.
//   When a story is over, everybody in it walks to a way out like the rest of the crowd, and what they carry leaves with them.
import { Affair } from './Affair.js?v=20261223-wheel1';
import { WAYS, FIRE } from './FairNight.js?v=20261223-wheel1';
import { parcel } from './FairThings.js?v=20261223-wheel1';
import { beltAt } from './Fair.js?v=20261223-wheel1';

export const RATE = 1 / 3, DARK = FIRE * RATE;
const flat = (a, x, z) => Math.hypot(a.x - x, a.z - z);
const REST = [[-60, 12], [-60, -12], [-66, 22], [-66, -24], [-20, -26], [20, -26], [-20, 25], [20, 25], [-118, -46], [-118, -40], [-110, -24], [-110, 22], [-170, -48], [-196, -52], [-214, -50], [-228, -50]];

export class FairPlay extends Affair {
  /** near: where it begins. The people in it are found round about there, so nobody has to cross the whole Fair first. */
  constructor(E, roll, shape, id, who, near) { E.L.casting.near = near; super(E, roll, shape, id, who); E.L.casting.near = null; this.near = near; }
  /** Two places to meet, one after the other, and one for the end of it. */
  open() { const E = this.E, a = E.book.place(E.open, this.near, 0), b = E.book.place(E.open, a.slice(1), 14); this.meet = [a, b]; this.last2 = E.book.place(E.open, b.slice(1), 14); this.begin(); }
  at3(x, z, h = null, deck = 'Fair') { return [deck, x, z, h]; }
  names(x) { const k = this.buyers(x).filter((q) => this.people[q].known); return k.length ? k.map((q) => this.people[q].full).join(' or ') : 'Somebody here'; }
  seized(x, why) { x.holder = 'purser'; x.stage = 'seized'; this.note('the Guard has ' + x.what + ': ' + why); }
  died(n) { const p = this.find(n); if (p) this.note(p.full + ' dies'); }
  rest(...keys) { for (const key of keys) { const p = this.people[key]; if (!p || this.gone(key) || p.way) continue; p.free = true; const [x, z] = this.E.spot(REST); this.go(key, ['Fair', x, z, this.roll() * 6]); } }
  /** Off to a way out now, and not later. */
  flee(key, speed = 2.3) { const p = this.people[key]; if (!p || this.gone(key)) return; p.free = true; p.leave = 0; p.run = speed; }
  _boats() {
    for (const p of Object.values(this.people)) {
      if (this.gone(p.key)) continue; const n = p.n;
      if (!p.way) {
        if (!(p.free || this.over) || p.boat === null || this.t < Math.max(p.leave, p.leave ? 0 : DARK * (p.run ? 0 : 1))) continue;
        const far = (w) => n.deck === 'Fair' ? flat(n.pos, w.pos[0], w.pos[2]) : 240, all = WAYS.filter((w) => w.shut * RATE > this.t + far(w) / 2 * RATE + 6).sort((a, b) => far(a) - far(b)), w = p.way = all[0] || WAYS[2];
        const x = w.wait[0] + this.roll() * (w.wait[2] - w.wait[0]), z = w.wait[1] + this.roll() * (w.wait[3] - w.wait[1]), [a, b] = this.L.npcManager._nearestFree(x, 0, z); this.go(p.key, ['Fair', a, b, Math.atan2(w.pos[0] - a, w.pos[2] - b)], p.run || 2.1);
      }
      const w = p.way, shut = this.t >= w.shut * RATE, there = n.errand?.there; if (there && this.t >= DARK) p.stood ??= this.t; else p.stood = null;
      if (!shut && !(p.stood != null && this.t - p.stood > 8 && !this.you('Fair', n.pos.x, n.pos.z, 14))) continue;
      this.note(p.full + (there ? ' leaves by the ' + w.on : ' does not get out')); this.need = this.need.filter((k) => k !== p.key);
      for (const x of this.things) if (x.holder === p.key) { x.stage = there ? 'away' : 'lost'; if (x.value) this.note(x.what + (there ? ' leaves by the ' + w.on : ' is lost')); }
      if (there) { n.stashed = true; n.root.visible = false; } else p.boat = null; p.way = there ? w : null;
    }
  }
  /** The pavement carries them from where they stand to x, and sets them down again on the side they came from. */
  ride(key, to) {
    let step = 0, k = 0, from = null; const n = this.n(key), side = Math.sign(n.pos.z + 19), S = this.L.shipLoader;
    return (dt) => {
      if (this.gone(key)) return true; n.huntSpeed = 0;
      if (step === 0) { from ??= n.pos.z; k = Math.min(1, k + dt / 0.9); n.pos.z = from + (-19 + side * 4.2 - from) * k; n.huntSpeed = 1.1; if (k === 1) { step = 1; k = 0; } return false; }
      if (step === 1) {
        const v = S.powerOff ? null : beltAt(S, n.pos.x, n.pos.z), way = Math.sign(to - n.pos.x) || 1, fast = v || { x: way * 1.3, z: 0 }; if (!v) n.huntSpeed = 1.3;
        n.pos.x += fast.x * dt; n.pos.z += fast.z * dt; if (n.errand) n.errand.to.h = Math.atan2(fast.x, fast.z); if (Math.abs(n.pos.x - to) < 0.6 || (n.pos.x - to) * way > 0) { step = 2; from = n.pos.z; k = 0; } return false;
      }
      k = Math.min(1, k + dt / 0.9); const out = -19 + Math.sign(n.pos.z + 19) * 6; n.pos.z = from + (out - from) * k; n.huntSpeed = 1.1; if (k < 1) return false; n.huntSpeed = 0; if (n.errand) { n.errand.to = { deck: 'Fair', x: n.pos.x, z: n.pos.z, h: 0 }; } return true;
    };
  }
  /** What there is to look at. On every page, whoever runs the story. */
  tick(dt) { this.show(dt); }
  show() { if (this._held !== (this.carrier ?? null)) this._hold(); }
  /** Something small, in somebody's hand for all to see. */
  carry(key) { this.carrier = key || null; if (!this.E.shadow) this._hold(); }
  _hold() {
    const key = this._held = this.carrier ?? null; if (!this.held && !key) return; this.held ??= parcel(); this.held.removeFromParent(); this.held.visible = !!key; if (!key) return;
    let hand = null; this.n(key).root.traverse((o) => { if (!hand && o.isBone && /(Hand[._]?R|R[._]?Hand|RightHand|hand_r)$/i.test(o.name)) hand = o; }); if (!hand) { this.held.visible = false; return; }
    hand.updateWorldMatrix(true, false); const k = hand.matrixWorld.getMaxScaleOnAxis() || 1; this.held.scale.setScalar(1 / k); this.held.position.set(0, 0.09 / k, 0.03 / k); hand.add(this.held);
  }
  end() { super.end(); this.held?.removeFromParent(); }
}

const IDLE = [
  { a: ['Fred Tully', false], b: ['Ivy Tully', true], end: ['Then go up in your balloon. I will watch from down here and hold the hat.', 'It was one glass, Ivy. It was one very large glass.'] },
  { a: ['Otis Marsh', false], b: ['Ben Coyle', false], end: ['It is a pickle, Otis. Nobody stole your idea of a pickle.', 'I said I would pay you back, and I will. When my horse comes in.'] },
];
/** A quarrel that nothing comes of, in the same words as those that something does. */
export class FairQuarrel extends FairPlay {
  constructor(E, roll, shape) { const w = IDLE[shape.pair || 0]; super(E, roll, shape, 'quarrel', { a: w.a, b: w.b }, [[-60, 0], [-190, -50], [0, -25], [40, 20]][Math.floor(roll() * 4)]); this.last = this.pick(w.end); if (!this.short) this.open(); }
  *play() { yield* this.quarrel('a', 'b', this.meet, this.shape.start); if (!this.gone('b')) yield this.say('b', null, this.last); this.close(''); }
}
