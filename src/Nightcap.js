// Borrowed Time · ONE GLASS without you. Celia Venn picks somebody, takes them upstairs, and finds out what she will do.
//
//   OneGlass.js is her evening with you. This is her evening with Arthur Pike, and it uses the same bar, suite, glasses and cage.
//   Whose night it is:   you      the bet is on you. Say no, or never come, and it is his.
//                        him      no card reaches you, or hers does all the same. Walk up to her before he does and you can still take his place.
//   How it ends:         kill     in the cage below, in her own chair, or up on the Boat Deck: poisoned
//                        switch   he knew. She drinks it, and he walks out with her diamond comb
//                        stops    she cannot do it. He leaves with a bank draft to keep quiet
//   You can warn him, take his place, let him out of the cage, or say nothing and be paid for it.
import { Play, LEAD } from './Play.js?v=20261223-wheel1';

const V = (k) => 'nightcap|' + k, DOOR = 'B.suite.entrance';
const BESIDE = ['A', 3.45, -8, 1.9], LAST_CALL = 132;
const CAGE_BY = 104;                      // later than this the hold is under water before she is done

export class Nightcap extends Play {
  constructor(E, roll, shape) {
    super(E, roll, 'nightcap'); this.shape = shape;
    const O = this.O = this.L.oneGlass;
    this.cast('celia', 'Celia Venn', true, null, O.celia || null);
    this.cast('pike', 'Arthur Pike', false, 'Lifeboat 1');
    if (O.frank) this.cast('frank', 'Frank Bell', false, null, O.frank);
    this.begin(); if (!this.ready) return;
    // Who she is, you learn from her. A card may come on a night that is his: get to her first and it is yours.
    O.bet = shape.twist === 'you'; O.told = false; O.carded = O.bet || roll() < 0.5; O.cardAt = 6 + roll() * 24;
    this.doors.set(DOOR, {}); this.stage = 'before';
  }

  /** She is free to be ours: nobody has her attention, or you turned her down, or you never came. */
  _free(t) {
    const s = this.O.stage;
    if (s === 'declined') return true;
    if (s === 'gone') return !this.O.has.has('met') && t >= (this.shape.twist === 'you' ? LAST_CALL : this.shape.start);
    return s === 'bar' && !this.O.talk && !this.O.has.has('met') && this.shape.twist !== 'you' && t >= this.shape.start;
  }

  *play() {
    const O = this.O;
    // He is about in the Palm Court before she ever looks at him.
    if (this.shape.twist !== 'you') { yield this.any(this.at(this.shape.start - LEAD), () => this._free(this.t)); this.go('pike', ['A', 3.2, -6, 2.8]); }
    yield () => this.gone('celia') && O.stage !== 'declined' || this._free(this.t) || ['going', 'suite', 'meet', 'asleep', 'black', 'cage', 'trapped', 'out', 'dead'].includes(O.stage) && O.stage !== 'meet';
    if (!this._free(this.t)) { this.note('Celia Venn’s evening is yours'); return; }
    const n = this.n('celia'), spoken = O.stage === 'declined';
    O.stage = 'theirs'; O.path = []; O.then = null; O.remark = -1; O.held4 = true; n.stashed = null; this.people.celia.boat = 'Lifeboat 2';
    this.end_ = this.shape.twist === 'you' ? 'kill' : this.shape.twist;
    this.place = this.shape.place === 'cage' && this.t > CAGE_BY ? 'suite' : this.shape.place;
    this.E.send(n, { deck: n.deck, x: n.pos.x, z: n.pos.z, h: -1.4 }, 1.3);
    if (spoken) yield this.wait(5);
    if (this.gone('pike')) { this.note('there is nobody for her tonight'); this.rest('celia'); return; }
    this.need = ['celia', 'pike']; this.stage = 'bar';
    yield this.all(this.go('celia', ['A', 4.3, -8.5, -1.2]), this.go('pike', BESIDE));
    yield* this.talkOver(['frank', V('flirt.turn.0|wine|')], ['celia', V('flirt.turn.1|host|')], ['frank', V('flirt.turn.2|wine|')], ['celia', V('flirt.turn.3|host|')],
      ['pike', null, 'Then let me win it back for you.'], ['celia', V('invite.turn.0|host|')], ['frank', V('invite.turn.1|wine|')], ['celia', V('invite.turn.2|host|')]);
    this.note('Celia Venn takes Arthur Pike upstairs'); this.stage = 'walk';
    if (this.place === 'cage' && this.E.heard.has(V('invite.turn.0|host|'))) { O.told = true; if (!O.talk) O.say([{ k: 'watchHost.turn.0|porter|' }], () => this.E.step.toast('Overheard · The hold is on the Lower Deck, at the foot of the cargo stairs, aft'), true); }
    yield this.all(this.go('celia', ['B', 1.1, 0.4, Math.PI / 2]), this.go('pike', ['B', 0.4, -0.6, Math.PI / 2], 1.2));
    yield* this.through(DOOR, ['celia', ['B', 5.6, -2.4, 0.6]], ['pike', ['B', 4.9, -1.5, 1.6]]);
    this.stage = 'suite'; this.face('celia', 'pike'); this.face('pike', 'celia');
    yield* this.talkOver(['celia', V('suite.turn.0|host|')], ['celia', V('suite.turn.1|host|')]);
    this.n('celia').gesture = this.n('pike').gesture = 1.6; yield this.wait(1.8);
    if (this.end_ === 'switch') { yield* this._switch(); return; }
    yield this.say('pike', null, 'To your five pounds.');
    if (O.yours) O.yours.userData.drink.visible = false;
    this.stage = 'drunk';
    yield* this.talkOver(['celia', V('confess.turn.0|host|')], ['celia', V('confess.turn.1|host|')]);
    if (this.end_ === 'stops') { yield* this._stops(); return; }
    this.things.push({ id: 'book', what: 'Arthur Pike’s pocketbook', title: 'Arthur Pike’s pocketbook', value: 650, holder: 'pike', stage: 'kept' });
    yield* this.talkOver(['pike', null, 'What did you put in that?'], ['celia', V('confess.turn.3|host|')]);
    if (this.place === 'cage') yield* this._cage();
    else if (this.place === 'boat') { yield* this._leave(1.05); yield this.all(this.go('celia', ['Boat', 6.4, 6, -Math.PI / 2]), this.go('pike', ['Boat', 5.2, 6, Math.PI / 2], 1.1)); }
    if (this.place !== 'cage') { yield* this.talkOver(['celia', V('black.turn.0|host|')], ['celia', V('black.turn.1|host|')]); }
    this.need = ['celia']; this.stage = 'done';
    this.kill('pike', 'is poisoned by Celia Venn', 'celia');
    yield this.wait(3); yield this.say('celia', null, 'There. I didn’t stop.');
    if (this.place === 'suite') yield* this._leave(1.3);
    this.rest('celia');
  }

  *_leave(speed) {
    yield* this.through(DOOR, ...['celia', 'pike'].filter((k) => !this.gone(k)).map((k, i) => [k, ['B', 0.9, i ? -1 : 0.7]]), speed);
    this.O.vacant = true;
  }

  *_cage() {
    const O = this.O;
    yield* this._leave(1.2); this.stage = 'stairs';
    yield this.all(this.go('celia', ['Lower', -6.6, 37.6, 2.4], 1.5, true, 80), this.go('pike', ['Lower', -5.9, 38.6, Math.PI], 1.35, true, 80));
    O.gate.active = false; O.doorTo = 1.9; yield this.wait(1);
    yield this.go('pike', ['Lower', -5, 35.1, 0], 1.1);
    O.gate.active = true; O.doorTo = 0; O.pike = this.n('pike'); O.pikeOut = false; this.stage = 'cage'; this.note('Arthur Pike is locked in the cage');
    yield this.go('celia', ['F', -4.4, 33, 0], 1.5, true); yield this.wait(16);      // she goes up for something. This is your chance
    yield this.go('celia', ['Lower', -5, 36.7, Math.PI], 1.4, true);
    yield* this.talkOver(['celia', V('black.turn.0|host|')], ['celia', V('black.turn.1|host|')], ['celia', V('black.turn.2|host|')], ['celia', V('confess.turn.1|host|')]);
  }

  *_switch() {
    const O = this.O;
    yield* this.talkOver(['pike', null, 'No. You have that one. I insist.'], ['celia', null, 'You’ve been talking to Frank.']);
    yield this.go('celia', ['B', 6.6, -2.3, -1.6], 1); yield this.wait(2); this.note('Celia Venn drinks her own glass');
    this.need = ['pike']; this.people.celia.boat = null; this.n('celia').errand?.free(); O._asleep(true); this.stage = 'done';
    yield this.go('pike', ['B', 6.6, -4.6, 1.4]); this.n('pike').gesture = 1.6; yield this.wait(1.6);
    if (!O.has.has('comb')) { O.has.add('comb'); if (O.comb) O.comb.visible = false; this.things.push({ id: 'comb', what: 'the diamond comb', title: 'The diamond comb', value: O.worth, holder: 'pike', stage: 'kept' }); this.note('Arthur Pike has the diamond comb'); }
    yield* this.through(DOOR, ['pike', ['B', 0.9, 0.7]]);
    this.rest('pike');
  }

  *_stops() {
    yield* this.talkOver(['celia', null, 'Go. Go on. Before I find out.'], ['pike', null, 'You will want to write me something first.']);
    this.n('celia').gesture = this.n('pike').gesture = 1.6; yield this.wait(1.8);
    this.things.push({ id: 'draft', what: 'Celia Venn’s bank draft', title: 'Celia Venn’s bank draft', value: 1100, pays: 1.9, buyers: ['celia'], holder: 'pike', stage: 'kept' });
    this.note('Celia Venn stops, and pays Arthur Pike'); this.stage = 'done'; this.need = ['pike'];
    yield* this.through(DOOR, ['pike', ['B', 0.9, 0.7]]);
    this.rest('pike');
    yield this.wait(8);
    if (!this.gone('celia')) { yield* this.through(DOOR, ['celia', ['B', 0.9, 0.7]]); this.O.vacant = true; this.rest('celia'); }
  }

  *lost(key) {
    this.stage = 'done'; this.note(this.people[key].full + ' is gone');
    this._shutCage();
    if (key === 'celia') { if (!this.gone('pike')) { yield this.say('pike', null, 'She was only just talking to me.'); yield* this._out('pike'); } }
    else { yield this.say('celia', null, 'And I hadn’t even started.'); yield* this._out('celia'); }
  }
  /** Out of the suite, if that is where they are, and back among people. */
  *_out(key) {
    if (!this.gone(key) && this.n(key).deck === 'B' && this.n(key).pos.x > 2) yield* this.through(DOOR, [key, ['B', 0.9, 0.7]]);
    this.rest(key);
  }
  _shutCage() { if (this.O.pike && !this.O.pikeOut) { this.O.gate.active = false; this.O.doorTo = 1.9; } }

  tick() { this.show(); this._bolt(); }
  show() {
    const O = this.O;
    if (!this.dressed && ['walk', 'suite', 'drunk'].includes(this.stage) && this.L.player.currentDeck === 'B' && O.yours) { this.dressed = true; O._dressSuite(true); if (this.stage === 'drunk') O.yours.userData.drink.visible = false; }
  }
  _bolt() {
    const O = this.O;
    if (this.stage === 'cage' && O.pikeOut) {        // you drew the bolt (OneGlass._freePike)
      this.stage = 'freed'; this.need = []; this.note('Arthur Pike is let out'); this.n('pike').errand?.free(); this.things = this.things.filter((x) => x.id !== 'book');
      this.cut('_opened');
    }
  }
  *_opened() { yield this.say('celia', null, 'Who opened that?'); this.rest('celia'); }

  hint(p) {
    if (p.key === 'pike') return ['bar', 'walk', 'suite'].includes(this.stage) ? 'Has not been told what is in the glass' : this.holding(p.n) ? 'Keeps one hand on a pocket' : this.stage === 'stairs' ? 'Can hardly keep his feet' : '';
    return p.key === 'celia' && ['walk', 'suite', 'stairs'].includes(this.stage) ? 'Looking for somewhere quiet' : '';
  }
  card(n) { if (this.find(n)?.key !== 'pike' || this.stage !== 'done') return ''; this.O._learn('Arthur Pike'); return 'Her card, with a word written on the back'; }

  words(p) {
    const O = this.O, who = p.full;
    if (p.key === 'pike' && p.known && ['bar', 'walk', 'suite'].includes(this.stage)) return { who, open: { text: 'Do you mind? The lady and I were talking.' }, options: [{ text: 'Whatever she pours you, do not drink it.', tag: '[WARN HIM]', go: () => { this._warned(); return { say: { text: 'I thought there was only the one glass. Here. For your trouble.' }, toast: 'Arthur Pike will live · She will not like it' }; } }] };
    if (p.key !== 'celia') return null;
    const draft = this.things.find((x) => x.id === 'draft' && x.holder === 'you'); if (draft) return this.sale(p, draft, 'I believe that is mine.');
    const saw = [V('confess.turn.1|host|'), V('black.turn.1|host|')].some((k) => this.E.heard.has(k));
    if (this.stage === 'done' && saw && !p.paid && this.n('pike').dead) return { who, open: { text: 'You have been looking at me all evening.' }, options: [{ text: 'I know what you did to Arthur Pike.', tag: '[$900 TO KEEP QUIET]', go: () => { p.paid = true; this.L._awardHaul(900, '+$900 · Celia Venn'); this.note('Celia Venn pays for your silence'); return { say: { text: 'How like the others. You stop as soon as you are paid.' } }; } }] };
    return null;
  }
  _warned() {
    const O = this.O; this.L._awardHaul(300, '+$300 · Arthur Pike'); this.note('Arthur Pike is warned'); this.need = []; const at = this.stage; this.stage = 'done';
    this.cut('_other', at);
  }
  *_other(at) {
      const O = this.O;
      yield* this._out('pike');
      if (at === 'bar' && this.t < LAST_CALL - 12 && !this.gone('celia')) { O.held4 = false; O.bet = true; this.people.celia.boat = null; this.n('celia').errand?.free(); O.stage = 'bar'; yield this.wait(1); return; }   // you will do instead
      yield this.say('celia', V('decline.turn.0|host|')); yield* this._out('celia');
  }
}
