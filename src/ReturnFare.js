// Borrowed Time · THE RETURN FARE. A passenger who has paid for thirty years and never once had a meal.
//
//   He finds Paul Lyle, who has just buried his wife, and knows what she said. They go somewhere quiet. One of them comes back.
//   Then he counts the players, picks one who is on their own, and walks. He will not do it in front of people.
//   true    he is what he says                        kills Paul, then comes for one of you
//   other   he lets Paul go                           and comes for one of you at once
//   fraud   he reads other people's letters           leaves with Paul's money. Nobody is hunted
//   paul    it is Paul you should have watched        the stranger does not come back, and Paul has his watch
//   His lines remember, from one voyage to the next, what you took from him and how you died (Evening.js, memory).
import { Play } from './Play.js?v=20261223-wheel1';

const K = (k) => 'guest|' + k, NAME = 'The Return Passenger';
export const QUIET = [['Boat', -7, 6.2], ['A', 8.6, 27], ['C', 8.2, 13.1]];      // where they go
const CROWD = 2, NEAR = 7, HUNT = 40, BITE = 1.5, DWELL = 3;                      // people who stop him, how near; clock seconds he keeps it up; metres, real seconds

export class ReturnFare extends Play {
  constructor(E, roll, shape) {
    super(E, roll, 'fare'); this.shape = shape; this.stage = 'before'; this.mem = E.mem.fare ||= {}; this.was = { ...this.mem };
    this.cast('stranger', NAME, false, null); this.cast('paul', 'Paul Lyle', false, 'Lifeboat 1');
    if (!this.short) this.things.push({ id: 'watch', what: 'his silver watch', title: 'The silver watch', value: 1300, pays: 1.4, buyers: ['paul'], holder: 'stranger', stage: 'kept' });
    this.meet = E.pair(); this.begin();
  }
  get real() { return ['true', 'other'].includes(this.shape.twist); }
  immune(n) { if (!this.real || this.find(n)?.key !== 'stranger') return false; this.E.step.toast('He finishes the drink, and looks round for you'); this._hunt(); return true; }

  *play() {
    const q = this.shape.quiet, tw = this.shape.twist;
    this.need = ['stranger', 'paul'];
    yield* this.quarrel('paul', 'stranger', this.meet, this.shape.start);
    this.stage = 'table';
    yield* this.talkOver(['paul', K('follow.turn.0|diner|')], ['stranger', K('follow.turn.1|stranger|')], ['paul', K('follow.turn.2|diner|')]);
    this.things.push({ id: 'case', what: 'Paul Lyle’s case', title: 'Paul Lyle’s case', value: 900, holder: 'paul', stage: 'kept' });
    if (tw === 'other') { yield this.say('stranger', null, 'No. I do not think I am hungry for you. Go to bed, Paul.'); this.rest('paul'); yield* this._stalk(); return; }
    this.stage = 'walk'; this.note('Paul Lyle goes with ' + NAME);
    yield this.all(this.go('stranger', [q[0], q[1] + 0.6, q[2], -Math.PI / 2]), this.go('paul', [q[0], q[1] - 0.6, q[2], Math.PI / 2], 1.2));
    this.stage = 'quiet'; yield this.wait(9);
    if (tw === 'fraud') {
      yield* this.talkOver(['stranger', null, 'She said you were not to blame yourself. That will be the whole amount.'], ['paul', null, 'Take it. Take all of it.']);
      this.n('paul').gesture = this.n('stranger').gesture = 1.6; yield this.wait(1.7);
      const c = this.things.find((v) => v.id === 'case'); if (c.holder === 'paul') { c.holder = 'stranger'; c.buyers = ['paul']; c.pays = 1.5; }
      this.stage = 'done'; this.people.stranger.boat = 'Lifeboat 1'; this.note(NAME + ' leaves with Paul Lyle’s money'); this.rest('stranger', 'paul'); return;
    }
    if (tw === 'paul') {
      yield* this.talkOver(['stranger', null, 'She asked who had been measuring out her drops.'], ['paul', null, 'I know. That is why I came up here with you.']);
      this.need = []; this.stage = 'done'; this.kill('stranger', 'is poisoned by Paul Lyle', 'paul');
      yield this.wait(2.5); this.n('paul').gesture = 1.6; yield this.wait(1.6);
      const w = this.things.find((v) => v.id === 'watch'); if (w.holder === 'stranger') { w.holder = 'paul'; w.buyers = []; this.note('Paul Lyle has the silver watch'); }
      this.rest('paul'); return;
    }
    yield this.say('stranger', K('interrupt.turn.2|stranger|'));
    this.need = ['stranger']; this.kill('paul', 'is found with no blood in him', 'stranger'); yield this.wait(6);
    yield* this._stalk();
  }
  *lost(key) {
    this.stage = 'done'; this.note(this.people[key].full + ' is gone');
    if (key === 'paul' && this.real) yield* this._stalk(); else this.rest('paul', 'stranger');
  }

  // ---------------------------------------------------------------- the hunter
  /** People up and about near a place. He does not count himself. */
  _around(deck, x, z) { return this.L.npcManager.npcs.filter((n) => n !== this.n('stranger') && n.deck === deck && !this.E.gone(n) && Math.hypot(n.pos.x - x, n.pos.z - z) < NEAR).length; }
  /** Whoever is most alone. Every player aboard is counted, one or six. */
  _prey() {
    const s = this.n('stranger');
    return this.E.players().filter((p) => p.live && !p.hidden).map((p) => ({ p, crowd: this._around(p.deck, p.x, p.z), far: p.deck === s.deck ? Math.hypot(p.x - s.pos.x, p.z - s.pos.z) : 40 })).filter((o) => o.crowd < CROWD).sort((a, b) => a.crowd * 12 + a.far - b.crowd * 12 - b.far)[0]?.p || null;
  }
  *_stalk(only) {
    const s = this.people.stranger; this.stage = 'hunting'; this.need = ['stranger'];
    const until = this.t + HUNT, warned = new Set(); let dwell = 0, last = null;
    this.note(NAME + ' counts ' + this.E.players().length + ' of you');
    while (this.t < until && this.stage === 'hunting' && !this.gone('stranger')) {
      const p = this._prey(only); let again = 1;
      if (!p) { dwell = 0; if (last) { this.note(NAME + ' loses interest: there are people about'); last = null; } yield this.wait(1.5); continue; }
      last = p; this.E.send(s.n, { deck: p.deck, x: p.x, z: p.z, h: null, crew: true }, 1.7);
      yield (dt) => {
        const q = this.E.players().find((o) => o.id === p.id), d = q && q.deck === s.n.deck ? Math.hypot(q.x - s.n.pos.x, q.z - s.n.pos.z) : 99;
        if (d < 10 && !warned.has(p.id)) { warned.add(p.id); this.say('stranger', K('hunt.turn.0|stranger|pursuit:' + (this.gone('paul') && this.n('paul').dead ? 0 : 1))); this.E.tell(p.id, 'He is walking towards you · He will not touch you in front of people, or behind a hiding place'); }
        dwell = d < BITE && !q.hidden && !q.busy && this._around(q.deck, q.x, q.z) < CROWD ? dwell + dt : 0;
        if (dwell > DWELL) { this._bite(q); return true; }
        return (again -= dt) <= 0;
      };
    }
    if (this.stage === 'bitten' || this.gone('stranger')) return;
    this.stage = 'done'; yield this.say('stranger', K('crowd.turn.0|stranger|')); this.rest('stranger');
  }
  _bite(q) { this.stage = 'bitten'; this.mem.death = 2; this.E.save(); this.note(NAME + ' has one of you'); this.E.caught(q.id, NAME, { eyebrow: 'KILLED', title: 'You were alone with ' + NAME }); }
  _hunt() { if (['hunting', 'bitten'].includes(this.stage) || !this.real) return; if (!this.gone('paul')) this.rest('paul'); this.need = ['stranger']; this.cut('_stalk'); }

  // ---------------------------------------------------------------- you
  taken(x) { if (x.id === 'watch') { this.mem.loot = 1; this.E.save(); this._hunt(); } }
  hint(p) {
    if (p.key === 'stranger') return this.real ? 'His breath does not show on the glass' : this.shape.twist === 'fraud' ? 'A bundle of somebody else’s letters in his coat' : 'Keeps one hand on a pocket';
    return this.shape.twist === 'paul' && ['table', 'walk'].includes(this.stage) ? 'Does not look like a man in mourning' : this.holding(p.n) ? 'Will not put that case down' : '';
  }
  words(p) {
    const x = this.things.find((q) => q.holder === 'you' && q.buyers?.includes(p.key)); if (x && this.stage === 'done') return this.sale(p, x, 'That is his. How did you come by it?');
    if (!p.known) return null;
    const who = p.full;
    if (p.key === 'paul') return ['table', 'walk', 'quiet'].includes(this.stage) ? { who, open: { k: K('follow.turn.0|diner|') }, options: [
      { k: K('follow.choice.0.0|player|'), go: () => { this._saved(); return { say: this.real ? [{ k: K('interrupt.turn.0|stranger|') }, { k: K('interrupt.turn.1|diner|') }, { k: K('interrupt.turn.2|stranger|') }] : { who: NAME, text: 'I would rather not say, in company.' }, toast: 'Paul Lyle is not going anywhere with him' }; } }] } : null;
    this.mem.met ??= 0;
    const alone = Math.min(23, this.E.players().length - 1), met = this.mem.met, open = this.spoken ? { text: 'You again. Sit, or run. I do not mind which.' } : [{ k: K('supper.turn.0|stranger|recognition:' + (met ? 1 : 0)) }, { k: K('supper.turn.1|stranger|crewLine:' + alone) }, { k: K('supper.turn.2|stranger|memory:' + Math.min(24, met)) }];
    if (!this.spoken) { this.spoken = true; this.mem.met = met + 1; this.E.save(); }
    const give = Math.min(this.L.run.haul, Math.max(200, Math.round(this.L.run.haul * 0.25 / 10) * 10));
    return { who, open, options: [
      !this.asked && { k: K('supper.choice.1.0|player|'), go: () => { this.asked = true; const g = this.was; delete this.mem.paul; this.E.save(); return { say: [{ k: K('ledgerV.turn.0|stranger|lootLine:' + (g.loot || 0)) }, { k: K('ledgerV.turn.1|stranger|crimeLine:0') }, { k: K('ledgerV.turn.2|stranger|deathLine:' + (g.death || 0)) }, ...(g.paul ? [{ k: K('reckoning.turn.0|stranger|relationLine:5') }] : [])] }; } },
      this.stage === 'hunting' && give >= 200 && { text: 'Take this instead of me.', tag: '[GIVE HIM $' + give + ' OF SILVER]', go: () => { this.L._awardHaul(-give, '−$' + give + ' · Silver, for him'); this.stage = 'fed'; this.note(NAME + ' takes silver instead'); this.cut('_leaveOff'); return { say: { k: K('fed.turn.0|stranger|') } }; } },
      this.shape.twist === 'fraud' && p.studied && !p.paid && { text: 'Those are her letters in your coat.', tag: '[$550 TO KEEP QUIET]', go: () => { p.paid = true; this.L._awardHaul(550, '+$550 · ' + NAME); return { say: { text: 'You have good eyes. Do keep them to yourself.' } }; } },
    ].filter(Boolean) };
  }
  _saved() {
    this.mem.paul = 1; this.E.save(); this.note('Paul Lyle is talked out of it'); this.need = []; this.rest('paul');
    this.cut(this.real ? '_stalk' : '_leaveOff');
  }
  *_leaveOff() { this.stage = 'done'; yield this.wait(1); this.rest('stranger'); }
}
