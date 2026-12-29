// Borrowed Time · THE FAIR'S FIRST FOUR STORIES. Each runs by itself and ends one of four ways, unless you do something about it.
//
//   wheel   Three Went Up            Three people get into a car of the Wheel.
//   parcel  Round and Round          Strangers on the moving pavement hand a parcel along.
//   coat    The Treasurer's Overcoat  Half the vault's combination is hanging on a coat stand in Old Vienna.
//   guest   The Doctor's Guest       A polite man in Englewood has a room to let, and a strong room to show.
import { strays } from './FairStray.js?v=20261223-wheel1';
import { FairErrands } from './FairErrands.js?v=20261223-wheel1';
import { FairPlay, FairQuarrel, DARK } from './FairPlay.js?v=20261223-wheel1';
import { POOL as POOL2, TALK as TALK2 } from './FairStories2.js?v=20261223-wheel1';
import { POOL as POOL3, TALK as TALK3 } from './FairStories3.js?v=20261223-wheel1';
import { POOL as POOL4, TALK as TALK4 } from './FairStories4.js?v=20261223-wheel1';

const flat = (a, x, z) => Math.hypot(a.x - x, a.z - z);
const GATE = [-180, -68.4], CAR = [1, 0, 2];      // which seat each of three takes

// ---------------------------------------------------------------------------------------------------- THREE WENT UP
//   two    two of them come down again                         he still has their money on him
//   paid   he is paid, and gives up the letters
//   bluff  there never were any letters
//   alive  he is not dead, and it is her own brother who thought of it
class ThreeWentUp extends FairPlay {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'wheel', { crane: ['Julian Crane', false], adele: ['Adele Hart', true], hugh: ['Hugh Hart', false] }, [-180, -50]); if (this.short) return;
    this.open(); const bluff = shape.twist === 'bluff';
    this.prize('letters', bluff ? 'A bundle of blank paper' : 'Adele Hart’s letters', bluff ? 30 : 1500, 'crane', bluff ? [] : ['adele', 'hugh'], 1.5); this.prize('purse', 'Eight hundred dollars in an envelope', 800, 'adele', [], 1, 'the envelope');
  }
  get W() { return this.L.wheel; }
  /** Nobody looks into a car until the engine men wonder why it never empties. */
  keeps(n) { return !!this.boxed && this.people.crane.n === n; }
  /** From the boards into the car, and down on the seat. */
  *_in(...keys) {
    const W = this.W; this.car = W.low;
    for (const [i, k] of keys.entries()) {
      if (this.gone(k)) continue; yield this.go(k, ['Fair', GATE[0], GATE[1], Math.PI], 1.3, false, 8); const n = this.n(k), z0 = n.pos.z, x0 = n.pos.x, seat = CAR[i]; let u = 0;
      yield (dt) => { u = Math.min(1, u + dt / 1.7); n.pos.x = x0 + (GATE[0] - x0) * u; n.pos.z = z0 + (-72.9 - z0) * u; n.pos.y = u > 0.6 ? 0.12 : 0; n.huntSpeed = 1.6; n.facing = n.model.rotation.y = Math.PI; W.held = Math.max(W.held, 4); return u === 1; };
      n.huntSpeed = 0; n.seated = true; n.seatHipFixed = 0.6; if (n.bt29) { n.bt29.seatStyle = 'SitRest'; n.bt29.seatHip = 0.6; } W.board(k, seat, this.car);
    }
  }
  *_out(...keys) {
    const W = this.W; yield () => W.halted && W.low === this.car; W.held = Math.max(W.held, 9);
    for (const k of keys) {
      if (this.gone(k)) { continue; } const n = this.n(k); W.leave(k); n.seated = false; n.seatHipFixed = undefined; if (n.bt29) n.bt29.seatStyle = n.bt29.seatHip = null; let u = 0; const x0 = n.pos.x, z0 = n.pos.z;
      yield (dt) => { u = Math.min(1, u + dt / 1.8); n.pos.x = x0 + (GATE[0] + 0.1 - x0) * Math.min(1, u * 2.2); n.pos.z = z0 + (-68.3 - z0) * u; n.pos.y = u > 0.55 ? 0 : 0.12; n.huntSpeed = 1.6; n.facing = n.model.rotation.y = 0; W.held = Math.max(W.held, 3); return u === 1; }; n.pos.y = 0; n.huntSpeed = 0;
      this.go(k, ['Fair', GATE[0] + 2.4 + keys.indexOf(k) * 1.1, -64.5, 0], 1.3);
    }
  }
  show(dt) {
    super.show(dt); const W = this.W; for (const k of Object.keys(this.people)) { if (!W.riders.has(k)) continue; const n = this.n(k), q = W.seat(k, this._q ??= {}), out = n.dead || n.down > 0; n.pos.set(out ? q.x * 0 + W.at(W.riders.get(k).car).x : q.x, q.y, out ? -73 : q.z); n.root.position.copy(n.pos); if (!out) { n.facing = n.model.rotation.y = q.h; n.huntSpeed = 0; } if (n.errand) { n.errand.there = true; n.errand.to.h = q.h; } if (this.slump === k && n.visible) this.nod(k, 0.55); }
  }
  tick(dt) { this.show(dt); if (this.car != null && this.stage === 'up' && this.W.players(this.car).length) this.along = true; }
  /** Until the car has gone that far round. */
  high(f) { return () => this.W.round(this.car) >= f && this.W.round(this.car) < 0.98; }
  *play() {
    const tw = this.shape.twist, purse = this.thing('purse'), letters = this.thing('letters'); this.need = ['crane', 'adele'];
    this.go('hugh', ['Fair', -184, -60.5, 0]); yield* this.quarrel('crane', 'adele', this.meet, this.shape.start); this.stage = 'asked';
    yield* this.talkOver(['crane', null, 'Eleven letters, Miss Hart. He kept every one of them.'], ['adele', null, 'I have your eight hundred. Not here.'], ['crane', null, 'Then the Wheel. Nobody listens at two hundred and fifty feet.']);
    this.need = ['crane', 'adele', 'hugh']; this.stage = 'queue';
    yield this.all(this.go('crane', ['Fair', -180, -66.4, Math.PI], 1.45), this.go('adele', ['Fair', -180.4, -64.9, Math.PI], 1.4), this.go('hugh', ['Fair', -179.2, -63.9, Math.PI]));
    yield* this.talkOver(['adele', null, 'My brother is coming up with me.'], ['crane', null, 'Then he can hold your hat.']);
    this.W.halt(9); yield () => { if (!this.W.halted) this.W.halt(9); return this.W.halted && !this.W.with(this.W.low).length; };
    yield* this._in('crane', 'adele', 'hugh'); this.stage = 'up'; this.note('three get into a car of the Wheel'); this.W.held = 5;   // long enough for one more
    yield () => !this.W.halted;
    if (this.along) { yield* this._quiet(); return; }
    yield this.high(0.2); const has = letters.holder === 'crane', pays = purse.holder === 'adele';
    yield this.say('crane', null, 'There. You can see the whole lake. Now, the envelope.');
    if (!has || !pays) {
      yield* this.talkOver(...(has ? [['adele', null, 'It was in my bag. Hugh, it was in my bag!'], ['crane', null, 'Then we have all bought a very dear view, Miss Hart.']] : [['adele', null, 'The letters first.'], ['crane', null, 'They were in this pocket. They were in this pocket five minutes ago!'], ['hugh', null, 'Then we are finished with you, sir.']]));
      yield* this._out('crane', 'adele', 'hugh'); this.close(has ? 'Adele Hart has nothing to pay with, and he keeps the letters' : 'Julian Crane has nothing left to sell'); return;
    }
    if (tw === 'paid' || tw === 'bluff') {
      yield* this.talkOver(['adele', null, 'Count it if you like. Then I never see you again.'], ['hugh', null, 'You will see to that, Crane, or I will.']); yield* this.hand('adele', 'crane', 'purse'); yield* this.hand('crane', 'adele', 'letters');
      yield* this._out('crane', 'adele', 'hugh');
      if (tw === 'paid') { yield* this.talkOver(['crane', null, 'A pleasure, Miss Hart. Do burn them.'], ['adele', null, 'I am going to read them first.']); this.close('Julian Crane is paid, and Adele Hart has her letters'); return; }
      this.flee('crane', 2); yield this.gather(this.last2, 'adele', 'hugh'); yield* this.talkOver(['adele', null, 'Hugh. It is blank. Every sheet of it is blank.'], ['hugh', null, 'Then he never had any letters.'], ['adele', null, 'No. And now he knows that I wrote some.']); this.close('there never were any letters'); return;
    }
    yield* this.talkOver(['adele', null, 'Take it. And the letters, please.'], ['crane', null, 'All in good time.']); yield* this.hand('adele', 'crane', 'purse');
    yield this.high(0.46); yield* this.talkOver(['hugh', null, 'Look down there, Mr Crane. Is that not your wife?'], ['crane', null, 'My wife? Where?']);
    this.need = ['adele', 'hugh']; this.n('hugh').gesture = 1.6; yield this.wait(1.6); yield* this.talkOver(['crane', null, 'What have you... what was in that...'], ['adele', null, 'Hugh! Hugh, what have you done?'], ['hugh', null, 'Sit still, Addie. He is only having a sleep. There are two of us in this car.']);
    if (tw === 'two') {
      this.kill('crane', 'is dead in a car of the Wheel', 'hugh'); if (letters.holder === 'crane') { letters.holder = 'adele'; this.note('Adele Hart has the letters'); }
      yield* this._out('hugh', 'adele'); this.stage = 'down'; yield* this.talkOver(['hugh', null, 'Our friend is going round again. He likes the view.'], ['adele', null, 'Walk, Hugh. Do not run. Walk.']);
      this.close('three went up and two came down'); this.boxed = true; yield () => (this.W.riders.get('crane')?.turns || 0) >= 3; this.boxed = false; this.W.leave('crane'); const n = this.n('crane'); n.stashed = true; n.root.visible = false; this.carriedOff(n); return;
    }
    this.slump = 'crane'; yield* this._out('hugh', 'adele'); this.stage = 'down';
    yield* this.talkOver(['hugh', null, 'Go to the station and do not look back. I shall see to everything.'], ['adele', null, 'You are a good brother. God forgive us both.']); this.rest('adele'); this.need = ['hugh', 'crane'];
    yield this.high(0.6); this.slump = null; yield* this._out('crane'); this.note('Julian Crane gets out of the Wheel alive'); yield this.gather(this.last2, 'crane', 'hugh');
    yield* this.talkOver(['crane', null, 'How was I?'], ['hugh', null, 'You died beautifully. She has given me the house to keep quiet about it.'], ['crane', null, 'Half of a house, then.']); this.close('Hugh Hart and Julian Crane did it together');
  }
  /** Somebody else is in the car. */
  *_quiet() {
    this.need = []; this.note('nobody does anything with you in the car'); yield this.high(0.16); yield* this.talkOver(['crane', null, 'We seem to have company.'], ['adele', null, 'What a great many lights.']); yield this.high(0.42); yield* this.talkOver(['hugh', null, 'Yes.'], ['crane', null, 'Another time, Miss Hart.']);
    yield* this._out('crane', 'adele', 'hugh'); this.stage = 'spared'; this.flee('crane', 1.9); this.rest('hugh'); yield this.go('adele', [...this.meet[1], 0]); this.need = []; yield this.wait(60); this.close('Julian Crane walks away with nothing');
  }
  *lost(key) { for (const k of Object.keys(this.people)) if (this.W.riders.has(k) && !this.gone(k)) { yield* this._out(...Object.keys(this.people).filter((q) => this.W.riders.has(q))); break; } yield* super.lost(key); }
  end() { for (const k of Object.keys(this.people)) { this.W.leave(k); this.n(k).seatHipFixed = undefined; } super.end(); }
  immune(n) { return [...this.W.riders.keys()].some((k) => this.people[k]?.n === n); }
  get missed() { return 'We were to meet at the Wheel. All of us.'; }
  get tells() { const two = ['two', 'alive'].includes(this.shape.twist); return { crane: { before: 'Pats his breast pocket every few steps', queue: 'Looks at her bag, and never at the brother' }, adele: { queue: 'Has not let go of her bag', down: 'Counting her steps' }, hugh: { before: two ? 'Something small in his glove' : 'Waiting for somebody', queue: two ? 'Something small in his glove' : 'Fists in his pockets' } }; }
  get secrets() { const tw = this.shape.twist; return tw === 'two' ? { adele: [['Our friend is going round again. He likes the view.', 'Sit still, Addie. He is only having a sleep. There are two of us in this car.'], 'Three of you went up.', 900, 'Here. All of it. You saw two people get out, and that is all.'], hugh: [['Our friend is going round again. He likes the view.', 'Sit still, Addie. He is only having a sleep. There are two of us in this car.'], 'Your friend did not enjoy the view.', 700, 'You have a good eye. Take this and shut it.'] }
    : tw === 'alive' ? { adele: [['How was I?', 'You died beautifully. She has given me the house to keep quiet about it.'], 'Mr Crane is alive. Your brother is having a drink with him.', 800, 'Hugh? No. Yes. Yes, of course it is Hugh. Take this. You have given me my house back.'], hugh: [['You died beautifully. She has given me the house to keep quiet about it.'], 'Your sister would like to know how well he died.', 700, 'She would not. Here. She would not.'] } : {}; }
  asks(p) {
    if (p.key === 'adele' && this.stage === 'spared' && !p.paid) return { open: 'You got into that car on purpose.', options: [['It looked like a car that needed a fourth.', '[SHE IS GRATEFUL · $500]', () => { p.paid = true; this.pay(500, 'Adele Hart'); return { say: 'Then this is for the fare. My brother had something in his glove. I did not ask him what.' }; }]] };
    if (p.key === 'adele' && ['asked', 'queue'].includes(this.stage) && !p.told) return { open: 'I am waiting for somebody. Forgive me.', options: [['Do not get into that car with him.', '[WARN HER]', () => { p.told = true; return { say: ['two', 'alive'].includes(this.shape.twist) ? 'You are kind. But I shall have my brother with me. He has promised me it will be all right.' : 'I have paid people like him before. One pays, and one goes home.' }; }]] };
    return null;
  }
}

// ---------------------------------------------------------------------------------------------------- ROUND AND ROUND
//   along     it goes the whole way round, and out on the steamer
//   keeps     the third of them keeps it
//   impostor  the last of them is not who she should be
//   warning   there is nothing in it but a stopped watch, and her name
const STOPS = [[84, -12.95], [112, -12.95], [141, -12.95], [112, -25.05], [84, -25.05]], CHAIN = ['tom', 'lottie', 'gus', 'vera'];
class RoundAndRound extends FairPlay {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'parcel', { tom: ['Tom Rudd', false], lottie: ['Lottie Bell', true], gus: ['Gus Adler', false], vera: ['Vera Stone', true] }, [70, -8]); if (this.short) return;
    this.late = 1 + Math.floor(roll() * 3); this.begin(); const w = shape.twist === 'warning'; this.prize('parcel', w ? 'A stopped watch in brown paper' : 'A parcel of cut stones', w ? 40 : 1600, 'tom', w ? [] : ['vera'], 1.5, 'the parcel');
    if (w) this.prize('savings', 'Vera Stone’s savings', 1300, 'vera', [], 1);
  }
  *play() {
    const tw = this.shape.twist, S = this.shape.start; yield this.at(S - 26);
    yield this.all(this.go('tom', ['Fair', ...STOPS[0], Math.PI]), ...[1, 2, 3].map((i) => this.go(CHAIN[i], this.late === i ? ['Fair', STOPS[i][0] + (i === 2 ? -16 : 14), STOPS[i][1], 0] : ['Fair', ...STOPS[i], Math.PI / 2]))); yield this.at(S);
    if (this.gone('tom')) { yield* this._lostIt('tom', 'lottie'); return; } this.stage = 'round'; this.carry('tom'); this.note('Tom Rudd steps on with a parcel');
    for (let i = 0; i < 3; i++) {
      const a = CHAIN[i], b = CHAIN[i + 1]; if (this.gone(a) || this.thing('parcel').holder !== a) { yield* this._lostIt(a, b); return; }
      if (tw === 'keeps' && i === 2) { yield* this._keeps(); return; }
      yield this.ride(a, STOPS[i + 1][0] + (i === 2 ? 0 : -1)); if (this.thing('parcel').holder !== a) { yield* this._lostIt(a, b); return; }
      if (this.late === i + 1 || this.gone(b)) {   // whoever should be here is not here yet
        this.stage = 'offering'; this.giver = a; this.note(this.people[a].full + ' is waiting for somebody'); const go = this.wait(15); yield (dt) => this.stage !== 'offering' || go(dt); if (this.stage !== 'offering') return; this.stage = 'round';
        if (this.gone(b)) { yield this.say(a, null, 'Nobody. There was supposed to be somebody.'); this.close('nobody comes for the parcel'); return; }
        yield this.go(b, ['Fair', STOPS[i + 1][0], STOPS[i + 1][1], 0], 1.7, false, 20);
      }
      this.face(a, b); this.face(b, a); yield* this.talkOver([a, null, ['Is this the slow side?', 'Is this the slow side?', 'Is this the slow side?'][i]], [b, null, 'It is, if you are in no hurry.']);
      yield* this.hand(a, b, 'parcel'); if (this.thing('parcel').holder !== b) { yield* this._lostIt(a, b); return; } this.carry(b); this.rest(a);
    }
    const x = this.thing('parcel');
    if (tw === 'impostor') { yield this.wait(3); if (!this.gone('gus')) { yield this.go('gus', ['Fair', STOPS[3][0] + 1.3, STOPS[3][1], -Math.PI / 2], 1.6, false, 10); yield* this.talkOver(['vera', null, 'Pinkerton’s, Mr Adler. The real one is a brunette.'], ['gus', null, 'I never saw that parcel in my life.']); this.flee('gus', 2.5); } this.stage = 'done'; this.note('Vera Stone is not Vera Stone, and has the parcel'); this.go('vera', ['Fair', -82.5, -6.8, 0], 1.35, true); this.people.vera.leave = 230; this.close(''); this.go('vera', ['Fair', -82.5, -2.8, 0]); return; }
    yield this.ride('vera', STOPS[4][0]);
    if (tw === 'warning') { this.n('vera').gesture = 2; yield this.wait(2); this.carry(null); yield* this.talkOver(['vera', null, 'It is a watch. It has stopped.'], ['vera', null, 'It has my name in it. Tonight, and my name.']); x.holder = 'hidden'; x.spot = { deck: 'Fair', x: this.n('vera').pos.x, z: this.n('vera').pos.z }; this.flee('vera', 2.6); this.close('the parcel was a warning, and Vera Stone runs with everything she has'); this.people.vera.leave = 0; return; }
    yield this.say('vera', null, 'All the way round, and nobody any the wiser.'); this.close('the parcel goes all the way round to Vera Stone'); this.people.vera.leave = DARK; if (x.holder === 'vera') this.carry('vera');
  }
  *_keeps() {
    this.stage = 'kept'; yield this.say('gus', null, 'No. I do not think I will.'); this.note('Gus Adler keeps the parcel'); this.carry(null); this.go('gus', [...this.E.book.place(this.E.open, [60, 25], 0), 0], 1.7); this.people.gus.boat = 'x'; this.flee('gus', 1.8);
    yield this.go('vera', ['Fair', STOPS[2][0], STOPS[2][1], -Math.PI / 2], 1.5, false, 30); if (!this.gone('vera')) yield this.say('vera', null, 'He has not come round. Then it is Gus.'); this.close('');
  }
  *_lostIt(a, b) { this.carry(null); this.stage = 'spoiled'; const k = this.gone(a) ? b : a; if (!this.gone(k)) yield this.say(k, null, k === a ? 'It was in my hand. It was in my hand!' : 'There was supposed to be somebody with a parcel.'); this.note('the parcel never gets round'); this.close(''); }
  /** You are standing where somebody else should be. */
  reach(p) {
    if (this.stage !== 'offering' || this.gone(this.giver)) return null; const n = this.n(this.giver); if (p.currentDeck !== 'Fair' || flat(p.position, n.pos.x, n.pos.z) > 2.1) return null;
    return { say: '“Is this the slow side?” · Hold out your hand', go: () => { const x = this.thing('parcel'); this.stage = 'yours'; this.carry(null); n.gesture = 1.4; this.L._updateLiveHudText?.(); this.E.step._gain(this, x, 0, 'You have the parcel · Somebody else was meant to'); this.cut('_yours', this.giver); } };
  }
  *_yours(a) {
    const b = CHAIN[CHAIN.indexOf(a) + 1]; this.stage = 'yours'; this.need = []; yield this.say(a, null, 'About time. Do not open it, and do not stop.'); this.note('somebody else is given the parcel'); this.rest(a);
    if (this.gone(b)) return; yield this.go(b, ['Fair', this.n(a).pos.x - 1, this.n(a).pos.z, 0], 1.7, false, 20); yield* this.talkOver([b, null, 'Is this the slow side?'], [b, null, 'Hello? Is this the slow side?']); this.close(''); if (b !== 'vera') this.people.vera.leave = 200;
  }
  taken(x) { if (x.id === 'parcel') this.carry(null); }
  get missed() { return 'Round and round, and nobody with it.'; }
  get tells() { return { tom: { before: 'Watching the pavement, not the lake', round: 'Holding a parcel as if it were hot' }, lottie: { before: 'Has let three empty benches go by', round: 'Listening for one particular question' }, gus: { round: this.shape.twist === 'keeps' ? 'Has a steamer ticket in his hatband' : 'Listening for one particular question' }, vera: { before: this.shape.twist === 'impostor' ? 'Policeman’s boots, under a good dress' : 'Has let three empty benches go by', round: this.shape.twist === 'impostor' ? 'Policeman’s boots, under a good dress' : 'Keeps touching her bag' } }; }
  get secrets() { return this.shape.twist === 'keeps' ? { gus: [['No. I do not think I will.'], 'They are looking for you at the pavement, Gus.', 600, 'Then you have not seen me. Here.'] } : this.shape.twist === 'impostor' ? { gus: [['Pinkerton’s, Mr Adler. The real one is a brunette.'], 'She let you run. She will want you later.', 450, 'I know it. Take this, and point the other way.'] } : {}; }
  asks(p) { if (p.key === 'vera' && this.shape.twist === 'keeps' && this.heard('No. I do not think I will.') && !p.paid) return { open: 'Have you seen a man with a parcel?', options: [['He walked off with it. He has a steamer ticket in his hat.', '[SELL HIM · $500]', () => { p.paid = true; this.pay(500, 'Vera Stone'); this.note('Vera Stone is told about Gus Adler'); return { say: 'Has he. Then I shall see him off.' }; }]] }; return null; }
}

// ---------------------------------------------------------------------------------------------------- THE TREASURER'S OVERCOAT
//   waiter  the waiter sells what is in the pocket
//   self    the treasurer is robbing his own vault
//   bait    it is a policeman's trap
//   clerk   his clerk empties the vault first
const PEG = [-156.75, -41.85], VAULT = 'Fair.vault.door', CARD = 'the card in the treasurer’s overcoat';
class Overcoat extends FairPlay {
  constructor(E, roll, shape) {
    const tw = shape.twist; super(E, roll, shape, 'coat', { pell: ['Osgood Pell', false], emil: ['Emil Brandt', false], ...(tw === 'bait' ? { rourke: ['Sergeant Rourke', false] } : tw === 'clerk' ? { finch: ['Arthur Finch', false] } : { cole: ['Delia Cole', true] }) }, [-150, -48]); if (this.short) return;
    this.open(); this.doors.set(VAULT, {}); const bait = tw === 'bait';
    this.things.push({ id: 'card', title: bait ? 'A card with nothing on it' : 'Half the vault’s combination', what: CARD, value: bait ? 0 : 900, pays: 1.6, buyers: bait ? [] : ['cole', 'finch'], holder: 'pell', stage: 'kept', pick: 'Go through the treasurer’s overcoat', spot: { deck: 'Fair', x: PEG[0], z: PEG[1] } });
    if (bait) this.prize('real', 'Half the vault’s combination', 900, 'pell', [], 1, 'the card in his waistcoat');   // the one in the coat is for thieves
  }
  *play() {
    const tw = this.shape.twist, S = this.shape.start, card = this.thing('card'), seat = this._seat(); yield this.at(S - 24); if (this.people.rourke) this.go('rourke', ['Fair', -154.2, -38.6, -2.2]); if (this.people.finch) this.go('finch', ['Fair', -150, -41.8, 0]);
    this.go('emil', ['Fair', -146.5, -38.4, 0]); yield this.go('pell', ['Fair', PEG[0] + 0.5, PEG[1], -Math.PI / 2], 1.4, false, 50); yield this.at(S); this.need = ['pell']; this.n('pell').gesture = 1.6; yield this.wait(1.3); this._coat(true);
    if (card.holder === 'pell') card.holder = 'hidden'; this.stage = 'hung'; this.note('the treasurer hangs up his coat');
    yield this.go('pell', ['Fair', ...seat, null], 1.2, false, 10); this.go('emil', ['Fair', seat[0] + 1.2, seat[1] - 0.6, -1.2]);
    yield* this.talkOver(['pell', null, 'Coffee. And stand where I can see that coat.'], ['emil', null, 'Of course, Mr Pell. A busy night at the treasury?'], ['pell', null, 'I carry half of it about with me. Four numbers. The other four never leave my office.']);
    if (tw === 'clerk') { this.go('finch', ['Fair', seat[0] - 1.1, seat[1] - 1, 0.8]); yield this.wait(3); yield* this.talkOver(['finch', null, 'You will be here until nine, sir?'], ['pell', null, 'Until nine, Finch. Lock the front.'], ['finch', null, 'I will see to everything, sir.']); }
    yield this.wait(12); yield* this.talkOver(['emil', null, 'There is a gentleman outside for you, Mr Pell. He would not give a name.'], ['pell', null, 'They never do.']); this.stage = 'alone'; this.note('the treasurer steps outside');
    const out = this.go('pell', ['Fair', -146, -49.5, 0.6], 1.2, false, 12);
    if (tw === 'waiter' || tw === 'bait') {
      yield this.wait(7); yield this.go('emil', ['Fair', PEG[0] + 0.6, PEG[1], -Math.PI / 2], 1.3, false, 12); if (!this.gone('emil')) { this.n('emil').gesture = 1.8; yield this.wait(1.8); }
      if (card.holder === 'hidden' && !this.gone('emil')) { card.holder = 'emil'; this.note('Emil Brandt has been through the treasurer’s pocket'); if (tw === 'bait') { yield* this._trap(); return; } } else if (!this.gone('emil')) yield this.say('emil', null, 'Empty. Somebody has been quicker than I was.');
      yield out; this._back(); if (card.holder === 'emil') { yield this.gather(this.last2, 'emil', 'cole'); yield* this.talkOver(['cole', null, 'It is only half a number.'], ['emil', null, 'It is half of the only number that matters.']); yield* this.hand('emil', 'cole', 'card'); yield this.say('cole', null, 'Four figures. I know a man who can guess the rest.'); }
      this.close(card.holder === 'cole' ? 'Delia Cole buys half a combination' : ''); return;
    }
    yield out; yield this.wait(9); this._back(); yield this.go('pell', ['Fair', PEG[0] + 0.5, PEG[1], -Math.PI / 2], 1.3, false, 14); this.n('pell').gesture = 1.4; yield this.wait(1.4);
    if (card.holder === 'hidden') card.holder = 'pell'; else yield this.say('pell', null, 'Somebody has been in this coat.');
    this._coat(false); this.stage = 'gone'; if (tw === 'self') yield* this._self(); else yield* this._clerk();
  }
  /** A chair in Old Vienna is always taken. He stands at the counter end of the nearest table. */
  _seat() { const [x, z] = this.L.npcManager._nearestFree(-154.6, 0, -39.4); return [x, z]; }
  _back() { if (this.gone('pell')) return; this.go('pell', ['Fair', ...this._seat(), null], 1.3); }
  _coat(on) { this.up = on; }
  show(dt) { super.show(dt); const c = this.L.shipLoader.hisCoat; if (c && this.up !== undefined && c.visible !== this.up) c.visible = this.up; }
  *_trap() {
    this.need = []; this.go('rourke', ['Fair', PEG[0] + 1.6, PEG[1] + 0.2, -Math.PI / 2], 2.2); yield this.wait(1.2); yield* this.talkOver(['rourke', null, 'Leave your hand where it is, son. Columbian Guard.'], ['emil', null, 'I was brushing it! I was only brushing it!'], ['rourke', null, 'It is a blank card. It has been a blank card all week.']);
    this.stage = 'done'; this.note('Emil Brandt is caught with his hand in the pocket'); this.thing('card').holder = 'rourke'; yield this.all(this.go('emil', ['Fair', -83.4, -2.6, Math.PI], 1.5), this.go('rourke', ['Fair', -82, -2.4, Math.PI], 1.5)); this.close(''); this.people.emil.leave = 220; this.people.rourke.leave = 260;
  }
  /** Into the vault and out again, with a bag. */
  get ahead() { return ['beaten']; }
  *_empty(key) {
    this.need = [key]; yield this.go(key, ['Fair', -88.4, 11.75, Math.PI / 2], 1.6, false, 60); yield this.at(DARK + 3); yield this.go(key, ['Fair', -81.2, 12, Math.PI], 1.5, false, 25); if (this.gone(key)) return; yield* this.through(VAULT, [key, ['Fair', -81, 7.6, Math.PI]]);
    this.n(key).gesture = 3; yield this.wait(5); if (!this.E.shadow) this.beaten = !!this.L.vault && !this.L.vault.empty(); if (this.beaten) { this.note('somebody has been to the vault before ' + this.people[key].full); yield this.say(key, null, 'It has been done. Somebody has already done it.'); yield* this.through(VAULT, [key, ['Fair', -79.6, 12.1, 0]]); this.stage = 'robbed'; yield this.go(key, ['Fair', -88.4, 11.75, -Math.PI / 2], 2, false, 20); return true; }
    this.prize('bag', 'The gate receipts', 2800, key, [], 1, 'a heavy bag'); this.note(this.people[key].full + ' has emptied the vault'); yield* this.through(VAULT, [key, ['Fair', -79.6, 12.1, 0]]); this.stage = 'robbed'; yield this.go(key, ['Fair', -88.4, 11.75, -Math.PI / 2], 2, false, 20);
  }
  *_self() {
    if (!this.gone('cole')) { yield this.gather(this.last2, 'pell', 'cole'); yield* this.talkOver(['pell', null, 'When the lights go, I shall be standing at my own door.'], ['cole', null, 'And if the lights do not go?'], ['pell', null, 'They will go at eleven minutes past. I have paid for it.']); this.go('cole', ['Fair', 88, 2.5, Math.PI / 2]); this.people.cole.leave = 200; }
    this.stage = 'waiting'; const late = yield* this._empty('pell'); if (this.gone('pell')) return; this.people.pell.run = 1.9; this.people.pell.leave = 0; this.close(late ? 'the treasurer is too late to rob his own vault' : 'the treasurer has robbed his own vault'); this.people.pell.way = null;
  }
  *_clerk() {
    this.stage = 'waiting'; const late = yield* this._empty('finch'); if (this.gone('finch')) return; yield this.say('finch', null, 'Nine o’clock, he said. It is not even half past eight.'); this.flee('finch', 2.1); this.need = [];
    if (!this.gone('pell')) { yield this.go('pell', ['Fair', -81.2, 12, Math.PI], 2.2, false, 30); yield* this.talkOver(['pell', null, 'It is open. It is open, and it is empty.'], ['pell', null, 'Finch! Where is Finch?']); } this.close(late ? 'Arthur Finch is too late' : 'Arthur Finch has emptied the vault first');
  }
  taken(x, from) {
    if (x.id === 'real') this.L.run.fairHalf = true; if (x.id !== 'card') return; const L = this.L; if (from === 'hidden' && this.shape.twist === 'bait' && this.people.rourke && !this.gone('rourke') && this.stage !== 'done') { L.hud?.showSubtitle?.('Sergeant Rourke', 'Leave your hand where it is. Columbian Guard.', 4); L.heat.add(60); this.E.step.toast('A blank card. It was bait, and the real one is still on him · Run'); this.know('rourke'); return; }
    if (x.value) { L.run.fairHalf = true; const p = this.people.pell; if (from === 'hidden' && this.stage === 'hung' && this.seesYou('pell', 7)) { L.hud?.showSubtitle?.('Osgood Pell', 'That is my coat! Guard! That is my coat!', 4); L.heat.add(55); p.guard = Infinity; } }
  }
  *lost(key) { this._coat(true); yield* super.lost(key); }
  end() { super.end(); if (this.L.shipLoader.hisCoat) this.L.shipLoader.hisCoat.visible = true; }
  get missed() { return 'He left his coat. He never leaves that coat.'; }
  get tells() { const tw = this.shape.twist; return { pell: { before: 'Ink on his cuffs, and a very good coat', done: tw === 'bait' ? 'Keeps touching his waistcoat pocket' : 'Ink on his cuffs', hung: tw === 'bait' ? 'Does not look at the coat at all. Keeps touching his waistcoat' : tw === 'self' ? 'A steamer ticket for two, used as a bookmark' : 'Looks at the coat stand every half minute', waiting: 'Looks at his watch, and then at the lamps' }, emil: { hung: tw === 'waiter' || tw === 'bait' ? 'Has polished the same glass for ten minutes' : 'Tired feet and honest hands' }, rourke: { before: 'Policeman’s boots', hung: 'Policeman’s boots, and he has not touched his coffee', alone: 'Policeman’s boots, and he has not touched his coffee' }, finch: { hung: 'A big empty bag, folded small', waiting: 'Looks at his watch, and then at the lamps' }, cole: { hung: 'Waiting for somebody who is late' } }; }
  get secrets() { return { emil: [['It is half of the only number that matters.'], 'I saw whose pocket that card came out of.', 400, 'I have a family. Take it. Take it!'], cole: [['Four figures. I know a man who can guess the rest.', 'They will go at eleven minutes past. I have paid for it.'], 'The Guard would like to hear about your friend and his numbers.', 700, 'The Guard has a fire to look at. Here.'], finch: [['Nine o’clock, he said. It is not even half past eight.'], 'Mr Pell is shouting for you.', 800, 'Let him shout. Here, and you never saw which way I went.'] }; }
  asks(p) {
    if (p.key === 'emil' && this.shape.twist === 'bait' && ['hung', 'alone'].includes(this.stage) && this.people.rourke && !p.paid) return { open: 'Sir? A table?', options: [['The man by the wall is a policeman. Leave the coat alone.', '[WARN HIM · $300]', () => { p.paid = true; this.pay(300, 'Emil Brandt'); this.turn('done', '_warned', 'Emil Brandt is warned'); return { say: 'He has been stirring an empty cup. I thought he was sad. Take this, please.' }; }]] };
    if (p.key === 'pell' && this.shape.twist === 'clerk' && this.heard('I will see to everything, sir.') && ['hung', 'alone', 'gone', 'waiting'].includes(this.stage) && !p.paid) return { open: 'Yes? I am at my supper.', options: [['Your clerk has a very big bag for a man who is staying in.', '[WARN HIM · $600]', () => { p.paid = true; this.pay(600, 'Osgood Pell'); this.turn('done', '_caughtClerk', 'Osgood Pell is told about his clerk'); return { say: 'Finch? He has been with me nine years. He has... excuse me. Take this. Excuse me.' }; }]] };
    return null;
  }
  *_warned() { yield this.go('emil', ['Fair', -144, -39.5, 0]); yield this.wait(20); this._coat(false); this.close('nobody touches the coat'); }
  *_caughtClerk() { this._coat(false); if (!this.gone('finch')) { yield this.all(this.go('pell', ['Fair', this.n('finch').pos.x - 1, this.n('finch').pos.z, 1.57], 2), this.wait(3)); yield* this.talkOver(['pell', null, 'Turn out that bag, Finch.'], ['finch', null, 'There is nothing in it, sir.'], ['pell', null, 'No. Not yet.']); this.flee('finch', 2.5); } this.close('the vault stays shut'); }
}

// ---------------------------------------------------------------------------------------------------- THE DOCTOR'S GUEST
//   shut    he shows her the strong room, and shuts the door
//   robs    she came to rob him, and it is she who shuts it
//   sister  she is looking for her sister, who took a room here in the spring
//   quill   he is only a swindler. It is his caretaker you should be afraid of
const OFFICE = 'Castle3.office.door', IRON = 'Castle3.vault.door', AIR = 52, C3 = 'Castle3', INSIDE = [C3, 27.2, 618.3, Math.PI];
class DoctorsGuest extends FairPlay {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'guest', { thorne: ['Dr Marcus Thorne', false], clara: ['Clara Dunning', true], ...(shape.twist === 'quill' ? { quill: ['Amos Quill', false] } : {}) }, [-112, 0]); if (this.short) return;
    this.open(); for (const d of [OFFICE, IRON]) this.doors.set(d, {}); const q = this.L.shipLoader.portalsById.get(IRON); if (q) q.strong = true;
  }
  get by() { return this.shape.twist === 'quill' ? 'quill' : 'thorne'; }
  get victim() { return this.shape.twist === 'robs' ? 'thorne' : 'clara'; }
  *play() {
    const tw = this.shape.twist; this.need = ['thorne', 'clara']; if (this.people.quill) this.go('quill', [C3, 38.4, 612.4, 0], 1.4);
    yield* this.quarrel('thorne', 'clara', this.meet, this.shape.start); this.stage = 'asked';
    yield* this.talkOver(['thorne', null, 'The room is paid until Sunday. The policy wants only your name, Miss Dunning.'], ['clara', null, tw === 'sister' ? 'You must have a great many young ladies under your roof.' : tw === 'robs' ? 'And you keep the money in the building?' : 'And the drugstore goes with it?'], ['thorne', null, tw === 'sister' ? 'They come and they go. I never can remember the names.' : tw === 'robs' ? 'In a strong room. You shall see it. Everybody asks to see it.' : 'Everything I have will be as good as yours.']);
    this.stage = 'away'; this.note('Dr Thorne takes Clara Dunning to Englewood');
    yield this.all(this.go('thorne', [C3, 26.6, 608.9, 0], 1.65, false, 90), this.go('clara', [C3, 28.2, 608.9, 0], 1.6, false, 90)); yield* this._hotel();
  }
  *_hotel() {
    const tw = this.shape.twist; yield* this.through(OFFICE, ['thorne', [C3, 27.6, 614.4, 0]], ['clara', [C3, 29, 613.8, -1.2]]); this.stage = 'office';
    if (tw === 'quill') {
      yield* this.talkOver(['thorne', null, 'Sign there, and there. Four hundred dollars, and you are a woman of property.'], ['clara', null, 'It is everything I have saved.']); this.prize('fee', 'Clara Dunning’s savings', 900, 'thorne', ['clara'], 0.6); yield* this.talkOver(['thorne', null, 'Mr Quill will show you to your room.']);
      this.need = ['clara', 'quill']; this.note('Dr Thorne has her savings, and goes'); yield* this.through(OFFICE, ['quill', [C3, 28.8, 612.4, 0]]); yield* this.through(OFFICE, ['thorne', [C3, 28.5, 609, 0]]); this.people.thorne.leave = 0; this.rest('thorne'); this.go('thorne', ['Fair', -112, -40, 0], 1.5);
      yield* this.talkOver(['quill', null, 'Doctor tells them there is a room. There is no room, miss. There is only this one.']);
    } else if (tw === 'sister') yield* this.talkOver(['clara', null, 'Her name was Edith. Edith Dunning. She wrote to me from this address.'], ['thorne', null, 'Ah. Then you will want to see where she left her trunk.']);
    else yield* this.talkOver(['thorne', null, 'This is the strong room. It is the quietest place in Chicago.'], ['clara', null, tw === 'robs' ? 'After you, Doctor. I should like to see how the door works.' : 'How thick the door is!']);
    const w = this.victim; yield* this.through(IRON, [w, INSIDE]); this.n(this.by === 'quill' ? 'quill' : tw === 'robs' ? 'clara' : 'thorne').gesture = 1.5; yield this.wait(0.6); this._bolt();
    this.need = []; this.stage = 'shut'; this.end_ = this.t + AIR; this.note(this.people[w].full + ' is shut in the strong room');
    if (tw === 'robs') { yield* this.talkOver(['clara', null, 'Good night, Doctor. Edith Carrow sends you her love.'], ['clara', null, 'She got out of a window. You never wrote that down, did you?']); this.prize('money', 'The insurance money', 2400, 'clara', [], 1); yield* this.through(OFFICE, ['clara', [C3, 28.5, 609, 0]]); this.flee('clara', 2); }
    else if (tw === 'quill') { yield this.say('quill', null, 'It is no use knocking. He had it packed with ashes, so that he would not have to listen.'); yield this.wait(6); yield* this.through(OFFICE, ['quill', [C3, 38.4, 612.4, 0]]); }
    else { yield* this.talkOver(['thorne', null, 'You may knock. The walls are a yard thick.']); this.prize('money', 'The insurance money', 2400, 'thorne', [], 1); this.n('thorne').gesture = 3; yield this.wait(9); yield* this.through(OFFICE, ['thorne', [C3, 28.5, 609, 0]]); this.go('thorne', ['Englewood', 40.5, 602.6, 0], 1.3); }
    yield this.at(this.end_ + 6); this.close('');
  }
  tick(dt) {
    const L = this.L; if (this.bolted && L.interaction.doorStates.get(IRON)) L.interaction.setDoorOpen(IRON, false, true);   // it was still swinging, or somebody stood in it
    if (this.stage === 'shut') {
      if (this.t >= this.end_ && !this.gone(this.victim)) { this.stage = 'late'; this.kill(this.victim, 'has stopped knocking', this.by); }
      else if (this.gone(this.victim)) this.stage = 'late';
    }
    this.show(dt);
  }
  show(dt) {
    super.show(dt); const L = this.L, p = L.player, live = L.mode === 'live' && !L.match?.pvp.dying, here = live && p.currentDeck === C3;
    // The bolt is thrown, or drawn: on every page.
    if (this.bolted !== this._bolted) { this._bolted = this.bolted; const q = L.shipLoader.portalsById.get(IRON), d = this.doors.get(IRON); if (this.bolted) { d.open = d.ours = false; L.interaction.keysHeld.delete(q.key || q.id); q.locked = true; } else { q.locked = false; this._trap = null; } }
    if (this._late !== (this.stage === 'late')) { this._late = this.stage === 'late'; if (this._late && here) L.hud?.showToast?.('The knocking has stopped'); }
    if (this.stage === 'shut') {
      if (here && (this._knock = (this._knock || 0) - dt) < 0 && p.position.x > 21 && !this.gone(this.victim)) { this._knock = 9; const near = flat(p.position, 26, 616.5) < 6, k = Math.floor((this.end_ - this.t) / 9) % 3; this.E._caption(near ? 'Behind the iron door' : 'Somewhere on this floor', near ? ['Please. Please, is somebody there?', 'There is no air. Turn the wheel!', 'I can hear you walking. Please.'][k] : 'Somebody is knocking on something heavy.', 4); }
    }
    // The strong room has room for two.
    if (this._trap) {
      this._trap.left -= dt; if (!here || p.position.z < 616.6) this._trap = null; else if (this._trap.left <= 0) { this._trap = null; L._caught('the strong room', { eyebrow: 'Shut in', title: 'Nobody heard you', killed: 'smoke' }); }
    } else if (live && !this.gone(this.by) && !this.trapped && this.victim === 'clara' && this.stage !== 'shut' && p.currentDeck === C3 && p.position.x > 24.3 && p.position.x < 28.4 && p.position.z > 617.7 && this.n(this.by).deck === C3 && flat(this.n(this.by).pos, 26, 616) < 5) {
      this.trapped = true; this._bolt(); this._trap = { left: 46 }; L.hud?.showSubtitle?.(this.people[this.by].full, 'There. The quietest place in Chicago.', 4); L.hud?.showToast?.('He has shut you in · Force the bolt from this side');
    }
  }
  /** The dial, from the office; the bolt, from inside. */
  reach(p) {
    if (p.currentDeck !== C3) return null; const at = p.position, S = this.L.shipLoader, q = S.portalsById.get(IRON), open = this.L.interaction.doorStates.get(IRON);
    if (this._trap && at.z > 617) return { say: 'Force the bolt · ' + Math.ceil(this._trap.left) + ' seconds of air', hold: 9, go: () => { this._trap = null; this._swing(); this.E.step.toast('The bolt gives · Get out of here'); this.L.heat.value = Math.min(49, this.L.heat.value + 10); } };
    if (open || !q || flat(at, 26, 616.4) > 1.7 || at.z > 617 || !['shut', 'late', 'done', 'spoiled', 'before', 'asked', 'you'].includes(this.stage) || this.stage === 'you' && !this.gone('thorne')) return null;
    return { say: this.stage === 'shut' ? 'Work the dial · Somebody is in there' : 'Work the strong-room dial', hold: this.stage === 'shut' ? 6 : 9, go: () => { this._swing(); if (this.stage === 'shut') this._freed(); else this.E.step.toast('The strong room is open'); } };
  }
  _bolt() { const d = this.doors.get(IRON), q = this.L.shipLoader.portalsById.get(IRON); d.open = d.ours = false; this.bolted = true; this.L.interaction.keysHeld.delete(q.key || q.id); q.locked = true; if (this.L.interaction.doorStates.get(IRON)) this.L.interaction.setDoorOpen(IRON, false, true); }
  _swing() { const q = this.L.shipLoader.portalsById.get(IRON); this.bolted = false; q.locked = false; this.L.interaction.setDoorOpen(IRON, true, true); }
  _freed() {
    const w = this.victim, p = this.people[w]; this.need = []; this.know(w); this.note(p.full + ' is let out'); this.saved = true; const robbed = w === 'thorne'; this.pay(robbed ? 400 : 900, p.full); this.stage = 'freed'; const by = this.people[this.by === 'thorne' && robbed ? 'clara' : this.by], p2 = this.L.player.position;
    if (by && !this.gone(by.key) && by.n.deck === C3 && flat(by.n.pos, p2.x, p2.z) < 10) { by.n.facing = by.n.model.rotation.y = Math.atan2(p2.x - by.n.pos.x, p2.z - by.n.pos.z); by.n.gesture = 1.6; this.L.hud?.showSubtitle?.(by.full, by.key === 'quill' ? 'That one was mine.' : 'That is a private door. Porter! Porter!', 4); this.L.heat.add(35); this.flee(by.key, 2.4); }
    this.cut('_run', w);
  }
  *_run(w) {
    yield this.wait(1.2); yield this.go(w, [C3, 27.3, 614.6, null], 1.6, false, 6); yield this.say(w, null, w === 'thorne' ? 'You will find me a grateful man. I never forget a face. Never.' : this.shape.twist === 'sister' ? 'Her comb is in there. It was on the floor. Take this, I do not want anything from this house.' : 'Take it. Take all of it. Which way is down?');
    if (this.L.interaction.doorStates.get(OFFICE)) yield this.go(w, [C3, 38.4, 609.5, 0], 2.2, false, 8); else yield* this.through(OFFICE, [w, [C3, 28.5, 609, 0]], 2.2); this.close(w === 'thorne' ? '' : 'Clara Dunning gets out of the hotel'); this.flee(w, 2.2);
  }
  asks(p) {
    if (p.key === 'clara' && ['asked', 'away'].includes(this.stage) && this.victim === 'clara' && !p.told) return { open: 'Have we met? I am in rather a hurry.', options: [['There is a strong room up there that locks from the outside. Do not go.', '[WARN HER · $300]', () => { p.told = true; this.pay(300, 'Clara Dunning'); this.turn('warned', '_warned', 'Clara Dunning is warned'); return { say: this.shape.twist === 'sister' ? 'So that is where she is. Thank you. I shall take the police with me, then, and not him.' : 'He did ask me twice whether anybody knew where I was. Take this. Thank you.' }; }]] };
    if (p.key === 'thorne' && this.stage === 'warned') return { open: 'You are travelling alone? I let rooms. Very quiet ones.', options: [['I might like to see one.', '[GO WITH HIM]', () => { this.turn('you', '_you', 'Dr Thorne has found another guest'); return { say: 'Then come along. It is one stop on the train. I keep everything of value in the strong room, you will be quite safe.', toast: 'Dr Thorne is going to the Englewood train · Follow him, if you dare' }; }], ['I heard about your last guest.', '[$600 TO KEEP QUIET]', () => { p.paid = true; this.pay(600, 'Dr Marcus Thorne'); this.close('Dr Thorne buys your silence'); return { say: 'People will say anything about a landlord. Here. For your discretion.' }; }]] };
    return null;
  }
  *_warned() { this.rest('clara'); yield this.go('thorne', [...this.meet[1], 0]); yield this.wait(150); this.close('Dr Thorne goes home alone'); }
  *_you() { this.need = ['thorne']; yield this.go('thorne', [C3, 27, 608.9, 0], 1.5, false, 90); yield* this.through(OFFICE, ['thorne', [C3, 28.6, 614.4, -1]]); this.doors.get(OFFICE).open = true; yield this.wait(2); this.doors.get(IRON).open = true; this.stage = 'you'; yield* this.talkOver(['thorne', null, 'There it is. Do step in. Everybody likes to see the money.']); yield this.any(this.wait(100), () => this.trapped); this.doors.get(OFFICE).open = false; if (!this.trapped) { this.doors.get(IRON).open = false; this.close('nobody steps into the strong room'); return; } yield this.wait(12); yield* this.through(OFFICE, ['thorne', [C3, 38.4, 609.5, 0]]); this.close('Dr Thorne has another guest'); }
  end() { super.end(); const q = this.L.shipLoader.portalsById.get(IRON); if (q) { q.locked = true; } this._trap = null; }
  get missed() { return 'There was a room taken. There was somebody.'; }
  get tells() { const tw = this.shape.twist; return { thorne: { before: 'Very clean hands', asked: tw === 'quill' ? 'Counting money he has not got yet' : 'Very clean hands, and a ring with too many keys', warned: 'Looking at people who are by themselves', shut: 'Humming' }, clara: { before: tw === 'robs' ? 'Memorising the way back' : tw === 'sister' ? 'A photograph, folded in her glove' : 'Everything she owns is in that bag', asked: tw === 'robs' ? 'Memorising the way back' : tw === 'sister' ? 'A photograph, folded in her glove' : 'Everything she owns is in that bag' }, quill: { before: 'Ash on his boots', away: 'Ash on his boots', shut: 'Listening to the wall' } }; }
  get secrets() { const h = ['You may knock. The walls are a yard thick.', 'This is the strong room. It is the quietest place in Chicago.', 'Ah. Then you will want to see where she left her trunk.']; return { ...(this.victim === 'clara' && this.by === 'thorne' ? { thorne: [h, 'I heard somebody knocking, Doctor.', 1000, 'Old pipes. Take this for them, and do not come back to Englewood.'] } : {}), quill: [['It is no use knocking. He had it packed with ashes, so that he would not have to listen.'], 'I heard what you said to the door.', 500, 'Then you know there is room in there.'], ...(this.shape.twist === 'robs' ? { clara: [['Good night, Doctor. Edith Carrow sends you her love.'], 'He is still knocking, you know.', 800, 'Is he? Good. Here. Let him.'] } : {}) }; }
}

// ---------------------------------------------------------------------------------------------------- THE EVENING'S BOOK
/** What a stranger has noticed, while it is going on. Never more than where to look. */
const TALK = {
  wheel: { when: ['asked', 'queue', 'up'], row: ['There is a lady at the Wheel with two gentlemen, and not one of them is looking at the lights.', ['Perhaps they are cold.', 'Perhaps. He kept patting his pocket and she kept watching him do it.'], ['Three is an odd number for the Wheel.', 'That is what my husband said. He thinks it will be two, coming down.'], ['Which pocket does he keep patting?', 'I did not say it to be useful to you.']] },
  parcel: { when: ['round', 'offering'], row: ['Do they give out parcels on the moving pavement? I have seen the same one go by with two different people.', ['Perhaps it is lost property.', 'Then why did they both ask whether it was the slow side?'], ['Out on the long pier?', 'That is the one. I stood in somebody’s place and got such a look.'], ['What was in it?', 'I am not that sort of person. Are you?']] },
  coat: { when: ['hung', 'alone'], row: ['The treasurer takes his coffee in Old Vienna. He sat us further off so that he could see his own coat.', ['It must be a good coat.', 'It is a brown one. I have seen better on a scarecrow.'], ['The treasurer of the whole Fair?', 'So the waiter says. The waiter says a great deal.'], ['Is he there now?', 'You ask that very quickly.']] },
  ...TALK2,
  ...TALK3,
  ...TALK4,
  guest: { when: ['asked', 'away', 'warned'], row: ['A doctor asked my niece whether she was travelling alone. So polite. He lets rooms in Englewood.', ['I hope she said no.', 'I said it for her. He only bowed, and went on to the next girl.'], ['Where in Englewood?', 'Over a drugstore, he told her. One stop on the train, and very quiet.'], ['Is your niece alone now?', 'She is not, and you may go away.']] },
};
function rumour(E, id) { const live = E.on.filter((s) => TALK[s.id]?.when.includes(s.stage)); return id % 3 || !live.length ? null : TALK[live[Math.floor(id / 3) % live.length].id].row; }

const POOL = [
  { id: 'wheel', S: ThreeWentUp, timed: true, twist: ['two', 'paid', 'bluff', 'alive'] },
  { id: 'parcel', S: RoundAndRound, timed: true, late: [94, 100], twist: ['along', 'keeps', 'impostor', 'warning'] },
  { id: 'coat', S: Overcoat, timed: true, late: [92, 104], twist: ['waiter', 'self', 'bait', 'clerk'] },
  { id: 'guest', S: DoctorsGuest, timed: true, early: [34, 42], middle: [58, 74], late: [84, 96], twist: ['shut', 'robs', 'sister', 'quill'] },
  ...POOL2,
  ...POOL3,
  ...POOL4,
];
const WHEN = { early: [34, 44], middle: [62, 80], late: [98, 114] };
const WORDS = [
  ['You told me it would be finished tonight.', 'And you told me nobody else knew.', 'Not here. People are listening.'],
  ['I was told you would have it with you.', 'I was told you would be alone.', 'Then we have both been lied to.'],
  ['How long have you known?', 'Since the summer. Lower your voice.', 'I will lower it when you tell me the truth.'],
];
/** Clear ground out of doors where two people can stand: found on the map once, so nobody is ever sent into a bench. */
function ground(L) {
  const M = L.npcManager, S = L.shipLoader, out = []; for (const id of ['Fair.courtw', 'Fair.courtn', 'Fair.courts', 'Fair.courte', 'Fair.midway', 'Fair.ferris', 'Fair.midwaygate', 'Fair.walkn', 'Fair.walks', 'Fair.stationplaza', 'Fair.northwalk']) {
    const r = S.roomsById.get(id); if (!r) continue; const xs = r.polygon.map((p) => p[0]), zs = r.polygon.map((p) => p[1]);
    for (let x = Math.min(...xs) + 4; x < Math.max(...xs) - 3; x += 9) for (let z = Math.min(...zs) + 3.5; z < Math.max(...zs) - 2.5; z += 6) if ([[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9], [1.6, 0], [-1.6, 0]].every(([a, b]) => M._free(x + a, 0, z + b)) && !S.data.portals.some((q) => q.deck === 'Fair' && Math.hypot(q.pos[0] - x, q.pos[2] - z) < 3)) out.push(['Fair', x, z]);
  } return out;
}
export function fairBook(L) {
  /** One of the places left: near somewhere, but not too near. */
  const place = (open, near, least = 14) => { if (!open.length) return ['Fair', -60, 12]; if (!near) return open.shift(); const [x, z] = near.length > 2 ? near.slice(1) : near, d = (p) => { const k = Math.hypot(p[1] - x, p[2] - z); return k < least ? 900 - k : k; }; const best = open.map((p, i) => [d(p) + (i % 7) * 1.7, i]).sort((a, b) => a[0] - b[0])[0][1]; return open.splice(best, 1)[0]; };
  return { side: FairErrands, pool: POOL, words: WORDS, open: ground(L), when: WHEN, memory: 'bt.evening.fair.v1', idle: [WHEN.early, WHEN.middle, WHEN.late], quarrel: FairQuarrel, rumour, clock: () => (L.run.fairSec || 0) / 3, place, stray: strays(L.evening, L.npcManager) };
}
