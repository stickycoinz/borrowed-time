// Borrowed Time · NINE MINUTES OF MUSIC. Behind a bolted door the ship's concert doctor is bleeding to death, and the waltz is played twice.
//
//   Nine of the ship's minutes, 54 on her clock, from the bolt to the end. A sister knocks. A wife keeps the doors shut. They all lie about it.
//   sister   Lydia Park put him through a glass cabinet      his ledger is on him
//   wife     Viola Dent did, and Lydia says it was her       Viola has the ledger
//   pip      Pip Marsh did, for the concert takings          Pip has the money
//   sham     nobody did. He is packing                       he walks out alive with everybody's money
//   Get in (pick the lock, or lift Inez Park's spare key) and bind the arm, or stand there. Kill him first and there is never a prize.
import { Play } from './Play.js?v=20261223-wheel1';

const K = (k) => 'clock|' + k, NINE = 54, HIP = 0.64;
// recital: where they wait to go back on. door: of his cabin. The reception on D Deck has the ship's piano.
export const HALLS = [
  { room: 'D.fore1port', deck: 'D', viola: [-6.6, -18.8], inez: [-5.2, -18.8], pip: [-3.2, -17.4], piano: true, cabin: 'D.fore2in01', cd: 'D', out: [-0.8, -22.8], bed: [2.7, -24.9], sit: [2.95, -25.52, 0] },
  { room: 'C.aft1port', deck: 'C', viola: [-5.2, 16.6], inez: [-3.9, 16.6], pip: [-3, 13], cabin: 'C.aft2in02', cd: 'C', out: [-0.8, 24.15], bed: [2.7, 21.9], sit: [2.95, 21.28, 0] },
  { room: 'A.lounge', deck: 'A', viola: [6.8, 1.1], inez: [6.7, -0.4], pip: [3.0, -0.4], cabin: 'B.fore1in01', cd: 'B', out: [-0.8, -13.8], bed: [2.7, -14.8], sit: [2.95, -15.42, 0] },
];

export class NineMinutes extends Play {
  constructor(E, roll, shape) {
    super(E, roll, 'nine'); this.shape = shape; this.H = HALLS.find((h) => h.room === shape.place); this.stage = 'before';
    this.cast('dent', 'Dr Dent', false, 'Lifeboat 1'); this.cast('viola', 'Viola Dent', true, 'Lifeboat 2'); this.cast('inez', 'Inez Park', true, 'Lifeboat 2');
    this.cast('lydia', 'Lydia Park', true, 'Lifeboat 2'); this.cast('pip', 'Pip Marsh', false, 'Lifeboat 1');
    this.meet = E.pair(this.H.cd); this.begin(); this.door = this.H.cabin + '.door'; this.doors.set(this.door, {});
    this.by = { sister: 'lydia', wife: 'viola', pip: 'pip', sham: 'lydia' }[shape.twist];
  }
  rooms() { return [this.H.cabin]; }

  *play() {
    const H = this.H, tw = this.shape.twist, at = (k) => [H.deck, ...H[k]];
    this.need = ['dent', this.by];
    yield* this.quarrel('dent', this.by, this.meet, this.shape.start);
    if (tw === 'sham') yield* this.talkOver(['dent', null, 'If anybody asks, you pushed me. Say it was the glass.'], ['lydia', null, 'And my papers?'], ['dent', null, 'When I am off the ship.']);
    else {
      this.n(this.by).gesture = 1.4; yield this.wait(1.4);
      yield* this.talkOver(['dent', null, 'It is nothing. It was only the glass. Go and play.'], [this.by, null, 'You are bleeding.']);
      this.things.push(tw === 'pip' ? { id: 'takings', what: 'the concert takings', title: 'The concert takings', value: 1400, pays: 1.3, buyers: ['viola'], holder: 'pip', stage: 'kept' }
        : { id: 'ledger', what: 'the doctor’s ledger', title: 'The doctor’s ledger', value: 1500, pays: 1.7, buyers: ['lydia', 'viola'], holder: tw === 'wife' ? 'viola' : 'dent', stage: 'kept' });
    }
    if (tw === 'sham') this.things.push({ id: 'case', what: 'the doctor’s money', title: 'The doctor’s money', value: 2000, holder: 'dent', stage: 'kept' });
    this.things.push({ id: 'key', what: 'the spare key to the doctor’s cabin', title: 'A spare key', value: 0, holder: 'inez', stage: 'kept' });
    this.need = ['dent']; this.stage = 'walking';
    const seats = this.all(this.go('viola', [...at('viola'), Math.PI / 2]), this.go('inez', [...at('inez'), -Math.PI / 2]), this.go('pip', [...at('pip'), 0]));
    yield this.go('dent', [H.cd, ...H.out, Math.PI / 2], 1.25);
    yield* this.through(this.door, ['dent', [H.cd, ...H.bed, 0]]);
    if (tw !== 'sham') this.sit('dent', H.sit, HIP);
    this.stage = 'bleeding'; this.end_ = this.t + NINE; this.note('Dr Dent bolts his door on ' + H.cd + ' Deck' + (tw === 'sham' ? ', and starts packing' : '')); 
    yield seats;
    yield* this.talkOver(['viola', K('clock.turn.0|val|')], ['inez', K('clock.turn.1|lock|')], ['viola', K('clock.turn.2|val|')]);
    if (!this.gone('lydia')) { yield this.go('lydia', [H.cd, ...H.out, Math.PI / 2], 2); yield this.say('lydia', null, tw === 'sham' ? 'Are you finished in there?' : 'Open the door. You cannot tie that yourself.'); }
    if (tw !== 'sham') {
      yield this.any(this.at(this.end_ - 24), this.go('lydia', [H.deck, H.pip[0] + 0.3, H.pip[1] + 1.1, Math.PI], 2));
      yield* this.talkOver(['lydia', K('below.turn.0|sister|')], ['viola', K('surgeonCall.turn.0|val|')]);
      yield this.at(this.end_ - 10);
    }
    yield* this.talkOver(['pip', K('full.turn.0|pip|')], ['viola', K('full.turn.1|val|')]);
    yield this.at(this.end_ + (tw === 'sham' ? 0 : 9));   // tick() is his clock, whoever is talking or running for a key
    if (tw === 'sham') yield* this._sham();
  }
  tick(dt) {
    if (this.stage === 'bleeding' && !this.gone('dent')) {
      const n = this.n('dent'), left = Math.max(0, this.end_ - this.t);
      if (this.shape.twist === 'sham') { if ((this.pack = (this.pack || 0) - dt) < 0) { this.pack = 4.5; n.gesture = 2; } }
      else if (n.seated) this.nod('dent', 0.12 + 0.5 * (1 - left / NINE));
      if (!this.seen && this.seesYou('dent', 3)) { this.seen = true; this.say('dent', null, this.shape.twist === 'sham' ? 'This cabin is taken.' : 'Shut that door. It is only the sleeve. I can hear her playing.'); }
    }
    if (this.stage !== 'bleeding' || this.shape.twist === 'sham' || this.t < this.end_ || this.gone('dent')) return;
    this.need = []; this.stage = 'dead'; this.stand('dent'); this.kill('dent', 'bleeds to death behind his own door'); this.cut('_after');
  }

  *_sham() {
    this.stage = 'away'; this.note('Dr Dent walks out with everybody’s money'); this.people.dent.leave = 0;
    yield* this.through(this.door, ['dent', [this.H.cd, ...this.H.out]]);
    this.rest('dent'); yield* this.talkOver(['viola', K('wifeClock.turn.2|val|')], ['pip', K('cover.turn.0|pip|')]);
    this.rest('viola', 'inez', 'pip', 'lydia');
  }

  /** The witnesses. Each of them says something true, and not the same thing. */
  *_after() {
    const H = this.H, tw = this.shape.twist;
    yield* this.talkOver(['viola', K('wifeClock.turn.2|val|')], ['viola', K('repeat.turn.0|val|')], ['viola', K('repeat.turn.1|val|')], ['pip', tw === 'pip' ? null : K('below.turn.1|pip|'), tw === 'pip' && 'I heard him call out. I let the board go, so nobody else would.']);
    if (!this.gone('inez')) {
      yield this.go('inez', [H.cd, ...H.out, Math.PI / 2]);
      if (this.things.find((x) => x.id === 'key').holder === 'inez') { yield* this.through(this.door, ['inez', [H.cd, 1.1, H.out[1], 0.8]]); this._unlock(); }
      yield this.say('inez', K('trail.turn.0|lock|'));
      if (!this.gone('lydia')) {
        const q = this.E.place([H.cd]);
        yield this.all(this.go('lydia', [q[0], q[1] - 0.6, q[2], Math.PI / 2]), this.go('inez', [q[0], q[1] + 0.6, q[2], -Math.PI / 2]));
        if (tw === 'sister') yield* this.talkOver(['lydia', K('account.turn.0|sister|')], ['lydia', K('account.turn.1|sister|')], ['inez', K('account.turn.2|lock|')], ['lydia', K('account.turn.3|sister|')]);
        else yield* this.talkOver(['lydia', null, tw === 'wife' ? 'It was his wife. She said she would see to my papers if I said it was me.' : 'It was the boy, for the takings. He told me nobody would believe a nurse.'], ['inez', null, 'And you let them think it?'], ['lydia', K('account.turn.3|sister|')]);
      }
    }
    this.stage = 'told'; this.rest('viola', 'pip', 'inez', 'lydia');
  }
  _unlock() { const q = this.L.shipLoader.portalsById.get(this.door); if (q) { this.wasLocked = true; q.locked = false; } }
  end() { super.end(); const q = this.wasLocked && this.L.shipLoader.portalsById.get(this.door); if (q) q.locked = true; }

  *lost(key) {
    this.stage = 'spoiled'; this.note(this.people[key].full + ' is gone before the waltz is over'); yield this.wait(6);
    this.rest(...Object.keys(this.people));
  }

  taken(x) { if (x.id === 'key') { this.L.interaction.keysHeld.add(this.H.cabin); this.E.step.toast('The doctor’s cabin · ' + this.where()); } }
  where() { const r = this.L.shipLoader.roomsById.get(this.H.cabin); return (r?.cabinNo ? 'cabin ' + r.cabinNo + ', ' : '') + this.H.cd + ' Deck ' + (this.H.out[1] < 0 ? 'forward' : 'aft'); }

  reach(p) {
    if (this.stage !== 'bleeding' || this.shape.twist === 'sham' || this.gone('dent') || p.currentDeck !== this.H.cd) return null;
    const n = this.n('dent'); if (Math.hypot(n.pos.x - p.position.x, n.pos.z - p.position.z) > 1.6 || !this.L.raid.clear(p.position, n.pos)) return null;
    return { say: 'Bind his arm', hold: 5, go: () => this._bound() };
  }
  _bound(by = 'you') {
    this.stage = 'saved'; this.need = []; this.note('Dr Dent is saved'); if (by === 'you') { this.know('dent'); this.L._awardHaul(700, '+$700 · Dr Dent'); this.E.step.toast('Dr Dent will live, and knows it was ' + this.people[this.by].full); }
    this.cut('_thanks');
  }
  *_thanks() {
      this.stand('dent');
      yield this.say('dent', null, 'You can stop. It has stopped. Take that, and tell them I fell.');
      yield* this.through(this.door, ['dent', [this.H.cd, ...this.H.out]]);
      yield this.say(this.by, null, 'He is on his feet.'); this.rest(...Object.keys(this.people));
  }

  hint(p) {
    if (p.key === 'dent') return this.stage === 'walking' ? 'One sleeve is wet through' : this.stage === 'away' ? 'Not a mark on him' : '';
    if (this.holding(p.n)) return 'Keeps one hand on a pocket';
    return ['bleeding', 'dead'].includes(this.stage) && p.key !== 'inez' ? 'Listening for something' : '';
  }

  words(p) {
    const x = this.things.find((q) => q.holder === 'you' && q.buyers?.includes(p.key)); if (x) return this.sale(p, x, 'Where did you get that?');
    if (!p.known) return null;
    const who = p.full, heard = (k) => this.E.heard.has(k);
    if (p.key === 'dent') return this.shape.twist === 'sham' && ['bleeding', 'away'].includes(this.stage) && !p.paid ? { who, open: { text: 'I am not to be disturbed.' }, options: [{ text: 'You are not bleeding, Doctor.', tag: '[$600 TO KEEP QUIET]', go: () => { p.paid = true; this.L._awardHaul(600, '+$600 · Dr Dent'); return { say: { text: 'No. And you never saw me not bleeding.' } }; } }] } : null;
    if (['bleeding'].includes(this.stage) && this.shape.twist !== 'sham' && ['pip', 'inez'].includes(p.key) && p.key !== this.by) return { who, open: p.key === 'pip' ? { k: K(this.H.piano ? 'bench.turn.0|pip|' : 'below.turn.1|pip|') } : { k: K('bolt.turn.1|lock|') }, options: [{ text: 'The doctor is bleeding to death behind his door. Take the key.', tag: '[SEND HELP]', go: () => { this._help(); return { say: { text: 'Lydia said it was the boy from the kitchens.' }, toast: 'They are running for ' + this.where() }; } }] };
    const dirt = p.key === 'viola' && heard(K('repeat.turn.0|val|')) ? ['You had the doors kept shut.', 500] : p.key === 'lydia' && heard(K('account.turn.0|sister|')) ? ['I heard what you told your sister.', 450] : p.key === 'pip' && this.by === 'pip' && this.stage === 'told' && heard(K('account.turn.3|sister|')) ? ['Lydia knows it was you.', 450] : null;
    return dirt && !p.paid && this.n('dent').dead ? { who, open: { text: 'I have already said everything I am going to say.' }, options: [{ text: dirt[0], tag: '[$' + dirt[1] + ' TO KEEP QUIET]', go: () => { p.paid = true; this.L._awardHaul(dirt[1], '+$' + dirt[1] + ' · ' + who); this.note(who + ' pays for your silence'); return { say: { text: 'Then take it, and do not ever sit near me.' } }; } }] } : null;
  }
  /** Somebody goes for him because you told them to. The key may be in your pocket: then they cannot get in. */
  _help() {
    const key = this.things.find((x) => x.id === 'key').holder === 'inez', H = this.H; this.note('Inez Park is sent for the doctor');
    if (this.gone('inez')) return;
    this.cut('_fetch', key);
  }
  *_fetch(key) {
      const H = this.H;
      yield this.go('inez', [H.cd, ...H.out, Math.PI / 2], 2.6);
      if (!key || this.gone('inez')) { yield this.say('inez', null, 'He has bolted it. I cannot get in.'); yield this.at(this.end_ + 9); return; }
      yield* this.through(this.door, ['inez', [H.cd, 1.2, H.out[1], 0.8]]); this._unlock(); this.n('inez').gesture = 3; yield this.wait(3);
      this._bound('inez');
  }
}
