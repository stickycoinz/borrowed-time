// Borrowed Time · THE FAIR, SHARED: what six players at the World's Fair have in common besides the crowd and the stories (MatchWorld.js).
//
//   The Wheel   Whoever runs the match works the engine. Everybody else's Wheel turns by itself and is put right once a second. To get in,
//               get out or have a car stopped they ask.
//   The vault   What you know of its number is yours. The door is everybody's.
import { HEAT } from './FairFire.js?v=20261223-wheel1';
import { now } from './Net.js?v=20261223-wheel1';
import { SEATS } from './FairWheel.js?v=20261223-wheel1';

/** Where players start, and where they come back: open ground, well apart. */
export const START = [['Fair', -122, 3], ['Fair', -56, 14], ['Fair', 24, -24], ['Fair', -196, -52], ['Fair', 64, 12], ['Fair', -148, -48], ['Fair', -18, 24], ['Fair', -112, -20], ['Fair', -228, -50], ['Fair', 84, -8]];
/** On fire by then, or about to be. */
export const burnt = (x, z, t) => HEAT.some(([hx, hz, r, born]) => t > born - 60 && Math.hypot(hx - x, hz - z) < r + 9);

export class FairShare {
  constructor(W) { Object.assign(this, { W, M: W.M, L: W.L, t: 0, key: '' }); }
  get wheel() { return this.L.wheel; }
  mine(k) { return k === 'p' + this.W.me ? 'you' : k; }
  begin() {
    const W = this.wheel; W.quiet = () => this.L.evening.shadow; W.me = () => 'p' + this.W.me;
    W.ask = (k, d) => { if (this.M.guest) this.M.net.ev(k, d, -1); }; this.empty = new Map();
  }
  out() {
    const W = this.wheel, v = this.L.run.vault || {}, r = [...W.riders].map(([k, q]) => [k === 'you' ? 'p' + this.W.me : k, q.car, q.seat, q.far ? 1 : 0, q.home ? 1 : 0, q.turns || 0]);
    return { at: now(), a: W.a, s: W.speed, stop: W.stop, w: W.wanted, h: W.held, on: W.halted ? 1 : 0, r, v: v.open ? 1 : 0 };
  }
  tell(force) {
    const W = this.wheel, t = now(), key = JSON.stringify([W.halted, !!W.wanted, [...W.riders].map(([k, q]) => [k, q.car, q.seat]), !!this.L.run.vault?.open]);
    if (!force && key === this.key && t - this.t < 1000) return; this.key = key; this.t = t; this.M.net.snap('f', this.out());
  }
  take(d) {
    const off = this.M.offs.get('c' + this.M.net.host)?.off ?? 0; this.wheel.take(d, Math.max(0, Math.min(2, (now() - d.at - off) / 1000)), (k) => this.mine(k)); if (d.v) this.L.vault.others();
  }
  heard(from, k, d) {
    const W = this.wheel, key = 'p' + from;
    if (k === 'f.vault') { if (from !== this.W.me) this.L.vault.others(); return; }
    if (k === 'f.full') { if (from === this.M.net.host) this.L.wheel.turnedOut?.(d.s); return; }
    if (!this.M.isHost) return;
    if (k === 'f.halt') W.halt(Math.min(9, +d.s || 6));
    if (k === 'f.leave') W.leave(key);
    if (k === 'f.board') {
      const car = Math.max(0, Math.min(35, d.car | 0)), taken = W.with(car).filter((q) => q !== key).map((q) => W.riders.get(q).seat), seat = taken.includes(d.seat) ? SEATS.findIndex((_, i) => !taken.includes(i)) : d.seat | 0;
      if (seat !== d.seat) this.M.net.ev('f.full', { s: seat }, from); if (seat < 0) return; W.board(key, seat, car); W.held = Math.min(W.held, 2.4);
    }
  }
  /** Somebody whose page has gone, or who has been put down somewhere else, is not up there any more. */
  after(dt) {
    if (!this.M.isHost) return;
    for (const k of this.wheel.riders.keys()) { if (!/^p\d$/.test(k)) continue; const r = this.M.rivals.get(+k[1]), up = r && r.live && !r.left && !r.dead && !r.done && r.flags & 2, t = up ? 0 : (this.empty.get(k) || 0) + dt; this.empty.set(k, t); if (t > 3) { this.wheel.leave(k); this.empty.delete(k); } }
  }
  /** This page runs it from now on: whoever ran it was 'you' to itself. */
  takeOver() { this.tell(true); }
}
