// Borrowed Time · What the Fair's later stories have in common (FairStories2.js, 3 and 4), beyond FairPlay.js.
import { FairPlay } from './FairPlay.js?v=20261223-wheel1';
import { money } from './Play.js?v=20261223-wheel1';

export const flat = (a, x, z) => Math.hypot(a.x - x, a.z - z);
const LOOK = ['tint', 'skin', 'hair'];

export class City extends FairPlay {
  constructor(...a) { super(...a); this.tw = this.shape.twist; this.props = []; }
  // ---------------------------------------------------------------- things that stand there while a story is on
  prop(o, x, y, z, h = 0) { if (this.E.shadow) return o; o.position.set(x, y, z); o.rotation.y = h; this.L.wheel.group.parent.add(o); this.props.push(o); return o; }
  end() { super.end(); for (const o of this.props) o.removeFromParent(); this.props = []; this._undress(); }

  // ---------------------------------------------------------------- two people who look alike
  /** The one is dressed as the other: the same dress, the same hair. They get their own clothes back afterwards. */
  twin(key, of) {
    if (this.short || this.E.shadow) return; const a = this.n(key).bt29, b = this.n(of).bt29; if (!a || !b || a.tpl.name !== b.tpl.name) return;
    this.was = { a, ...Object.fromEntries(LOOK.map((k) => [k, a[k]])) }; a.setTint(b.tint); a.setSkin(b.skin); if (b.hair) a.setHair({ ...b.hair });
  }
  _undress() { const w = this.was; if (!w) return; this.was = null; w.a.setTint(w.tint); w.a.setSkin(w.skin); if (w.hair) w.a.setHair(w.hair); }

  // ---------------------------------------------------------------- what you can say
  /** One thing said to somebody that sends the story another way. */
  offer(p, open, text, tag, pay, [stage, name, note], reply) {
    return { open, options: [[text, '[' + tag + (pay ? ' · ' + money(pay) : '') + ']', () => { p.paid = true; if (pay) this.pay(pay, p.full); this.turn(stage, name, note); return { say: reply }; }]] };
  }
  /** Two people want it. Each time you name the other, the price goes up, until it does not. */
  bid(p, x, base, open) {
    const o = this.bids ??= { n: 0, base, limit: 1 + (this.no + x.title.length + this.shape.start * 7 | 0) % 3 }, other = this.buyers(x).find((k) => k !== p.key), price = o.base + 300 * o.n;
    const sell = { text: money(price) + ', and I never saw you.', tag: '[SELL ' + x.what.toUpperCase() + ']', go: () => { this.know(p.key); this.L._awardHaul(price - x.value, '+' + money(price - x.value) + ' · ' + x.title + ' sold for ' + money(price)); x.holder = p.key; x.stage = 'kept'; p.guard = Infinity; this.note('you sell ' + x.what + ' to ' + p.full); this.sold?.(x, p); return { say: 'Done. Now walk away.' }; } };
    const more = other && { text: 'Somebody else has offered me more than that.', tag: '[ASK FOR MORE]', go: () => { if (o.n >= o.limit) { p.sour = true; return { say: 'Then sell it to somebody else, and I wish them joy of it.' }; } o.n++; return { say: ['Have they. Then I shall have to be generous.', 'You are a robber.', 'That is the last of it. There is no more.'][o.n - 1], next: this.bid(p, x, base, 'Well?') }; } };
    return { who: p.known ? p.full : p.n.name, open: { text: open }, options: more ? [sell, more] : [sell] };
  }
  /** They are holding it, and it is worth something. */
  has(id, key) { const x = this.thing(id); return x?.holder === key; }
}
