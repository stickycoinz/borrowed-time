// Borrowed Time · three stories with recorded voices: A KINDNESS TO THE FAMILY, THE BLACK REGISTER, THE SECOND SITTING.
import { Affair } from './Affair.js?v=20261223-wheel1';
const W = (k) => 'wax|' + k, R = (k) => 'register|' + k, S = (k) => 'soup|' + k;

//   Edwin Hales sells a family their dead daughter's voice, and keeps another woman behind a door to make the next one.
//   sells   he is paid twice and gets away. May Finch is still behind the door
//   ada     the sister asks what Nell said at the end, and does not like the answer
//   mother  she knew all along. She has the key out of his pocket
//   tom     May's boy follows him to the door
export class Kindness extends Affair {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'wax', { hales: ['Edwin Hales', false], mother: ['Mrs Reed', true], ada: ['Ada Reed', true], may: ['May Finch', true], tom: ['Tom Finch', false] });
    if (this.short) return; this.cabin(); if (this.short) return; this.put('may', this.inside); this.open(this.out[0]);
    this.prize('voice', 'Nell Reed’s voice, on wax', 900, 'hales', ['mother', 'ada'], 1.7, 'the wax recording');
    this.prize('key', 'A cabin key', 0, 'hales');
  }
  *play() {
    const tw = this.shape.twist; this.need = ['hales', tw === 'ada' ? 'ada' : 'mother'];
    yield* this.quarrel('ada', 'hales', this.meet, this.shape.start);
    this.go('mother', [this.next2[0], this.next2[1], this.next2[2] + 0.4, 0]);
    yield* this.talkOver(['ada', W('wax.turn.2|clerk|')], ['hales', null, 'And your mother has not cried since. You are welcome.']);
    this.stage = 'sale'; this.prize('savings', 'The Reeds’ savings', 1100, 'mother', [], 1, 'the Reeds’ savings');
    yield this.gather(this.next2, 'hales', 'mother', 'ada');
    yield* this.talkOver(['hales', W('wax.turn.0|voice|')], ['mother', W('wax.turn.1|mother|')], ['hales', W('wax.turn.3|seller|')]);
    if (tw === 'ada') { yield* this._sting(); return; }
    if (tw === 'mother') { yield* this._knew(); return; }
    yield* this.hand('mother', 'hales', 'savings'); yield this.say('mother', W('pie.turn.2|mother|'));
    this.need = ['hales', 'may']; this.stage = 'door';
    yield this.go('hales', this.out);
    if (tw === 'tom') this.go('tom', [this.out[0], this.out[1], this.out[2] + 2.2, 0], 1.3);
    yield* this.through(this.door, ['hales', this.by]);
    yield this.say('may', W('door.turn.0|victim|')); yield this.say('hales', null, 'Once more. As though you mean it.');
    yield* this.talkOver(['may', W('door.turn.1|victim|')], ['may', W('door.turn.2|victim|')]);
    if (tw === 'tom' && !this.gone('tom')) { yield this.say('tom', null, 'That is my mother’s voice.'); this._unlock(); this.note('Tom Finch finds the door'); yield* this._found(); return; }
    yield* this.through(this.door, ['hales', this.out]);
    this.need = ['hales']; this.stage = 'boy'; this.prize('fare', 'Tom Finch’s wages', 500, 'tom', [], 1, 'Tom Finch’s wages');
    yield this.gather(this.last2, 'hales', 'tom');
    yield* this.talkOver(['hales', null, 'She forgives you, Tom. She says so twice. The next letter will be dearer.'], ['tom', null, 'Is she warm enough, where she is?']);
    yield* this.hand('tom', 'hales', 'fare');
    this.close('Edwin Hales is paid twice, and May Finch is still behind the door');
  }
  *_sting() {
    this.aside('mother'); yield this.wait(4);
    yield* this.talkOver(['ada', W('sting.turn.0|clerk|')], ['hales', W('sting.turn.1|seller|')], ['ada', W('sting.turn.2|clerk|')], ['hales', W('sting.turn.3|seller|')]);
    yield* this.murder('hales', 'is killed by', 'ada'); yield this.say('ada', W('revenge.turn.0|clerk|')); this.close('Ada Reed has done it');
  }
  *_knew() {
    yield* this.talkOver(['mother', W('motherKnows.turn.0|mother|')], ['ada', W('motherKnows.turn.1|clerk|')], ['mother', W('motherKnows.turn.2|mother|')]);
    yield* this.hand('hales', 'mother', 'key'); this.people.hales.boat = null; this.rest('hales'); this.need = ['mother', 'may']; this.stage = 'door';
    yield this.say('mother', W('truth.turn.0|mother|')); yield this.all(this.go('mother', this.out), this.go('ada', [this.out[0], this.out[1], this.out[2] + 1.6, 0]));
    this._unlock(); yield* this.through(this.door, ['mother', this.by]); yield* this._found();
  }
  /** Out of the door, and her boy with her if he is there to be found. */
  *_found() {
    this.stage = 'free'; this.need = ['may']; this._unlock(); yield this.say('may', W('save.turn.0|victim|')); yield* this.through(this.door, ['may', this.out]);
    if (!this.gone('tom')) {
      yield this.gather(this.last2, 'may', 'tom');
      yield* this.talkOver(['tom', W('table.turn.1|tom|')], ['may', W('table.turn.2|victim|')], ['tom', W('coat.turn.0|tom|')], ['may', W('coat.turn.1|victim|')]);
    }
    this.close('May Finch is out, and has her boy', ...(this.shape.twist === 'tom' ? ['hales'] : []));
  }
  taken(x) { if (x.id === 'key') { this.L.interaction.keysHeld.add(this.room); this.E.step.toast('A cabin key · ' + this.where()); } }
  reach(p) { return !['free', 'done'].includes(this.stage) && this.n('may').deck === this.inside[0] && !this.freed && this.beside('may', p) ? { say: 'Get her out', hold: 2, go: () => this._get() } : this.stage === 'done' && !this.freed && this.shape.twist === 'sells' && this.beside('may', p) && !this.people.may.free ? { say: 'Get her out', hold: 2, go: () => this._get() } : null; }
  _get() { this.freed = true; this.know('may'); this.pay(700, 'May Finch'); this._unlock(); this.E.step.toast('May Finch is walking out of there'); this.turn('free', '_found', 'you let May Finch out'); }
  close(note, ...stay) { const shut = this.stage !== 'free' && !this.gone('may'); super.close(note, ...stay); if (shut) { this.people.may.free = false; this.people.may.boat = null; this.go('may', this.inside); } }
  get tells() { return { hales: { sale: 'A bunch of keys, and one of them is new', door: 'Rehearsing something under his breath' }, tom: { before: 'Has written the same letter many times', boy: 'Counting coins into an envelope' }, ada: { sale: this.shape.twist === 'ada' ? 'Has something up one sleeve' : 'Watching him, and not the box' }, mother: { sale: this.shape.twist === 'mother' ? 'Has not once looked at the box' : '' } }; }
  get secrets() { return { hales: [[W('door.turn.0|victim|'), W('door.turn.2|victim|'), W('sting.turn.1|seller|')], 'I have heard your next recording being made.', 700, 'You have a very good ear. Do rest it.'], ada: [[W('revenge.turn.0|clerk|')], 'I heard what you made him say.', 500, 'Then you heard why.'] }; }
  asks(p) {
    if (p.key === 'tom' && !['free', 'done'].includes(this.stage) && this.heard(W('door.turn.0|victim|'), W('door.turn.1|victim|'), W('door.turn.2|victim|'))) return { open: 'I am waiting for a letter.', options: [['Your mother is on this ship, behind a door.', '[TELL HIM · $400]', () => { this.pay(400, 'Tom Finch'); this.turn('door', '_told', 'Tom Finch is told'); return { say: { text: 'Which door?' } }; }]] };
    if (p.key === 'mother' && this.stage === 'sale' && this.shape.twist === 'sells') return { open: 'I am waiting for Mr Hales, dear.', options: [['He cut that up out of an old one. Keep your money.', '[WARN HER · $250]', () => { this.pay(250, 'Mrs Reed'); this.turn('spoiled', '_warned', 'Mrs Reed keeps her money'); return { say: { text: 'I know. Let me hear it once more, and then I shall stop.' } }; }]] };
    return null;
  }
  *_told() { yield this.go('tom', this.out, 2.2); this._unlock(); yield* this.through(this.door, ['tom', this.by]); yield* this._found(); }
  *_warned() { yield this.say('hales', W('wrong.turn.0|seller|')); this.close('Edwin Hales is not paid'); }
}

//   Elsie Vale works the lift and forgets her wife every night. Ruth Vale keeps what she forgets in a black register.
//   forgets  Ruth gets her as far as the rail. Then she asks if they are going down
//   first    Elsie remembers the woman who came before Ruth
//   auditor  Harold Crewe takes the register back for the company
//   free     breakfast, somewhere she can see out
const LIFT = { B: ['B', -3.1, 6], C: ['C', -0.7, -5.2], D: ['D', -3.9, -5.2] };
export class Register extends Affair {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'register', { elsie: ['Elsie Vale', true], ruth: ['Ruth Vale', true], crewe: ['Harold Crewe', false] });
    if (this.short) return; this.lift = E.place([shape.place]) || LIFT[shape.place]; this.open(shape.place, shape.twist === 'forgets');
    this.prize('register', 'The black register', 1700, 'ruth', ['crewe', 'elsie'], 1.5);
  }
  *play() {
    const tw = this.shape.twist; this.need = ['ruth', tw === 'auditor' ? 'crewe' : 'elsie']; this.go('elsie', [...this.lift, 0]);
    yield* this.quarrel('crewe', 'ruth', this.meet, this.shape.start);
    this.stage = 'asked';
    yield* this.talkOver(['crewe', null, 'The register belongs to the company. Every page, and everybody on it.'], ['ruth', R('pay.turn.0|keeper|')], ['crewe', null, 'You have until the boats.']);
    if (tw === 'auditor') {
      yield* this.talkOver(['ruth', R('call.turn.1|keeper|')], ['crewe', null, 'Off shift, I should think.']); yield* this.hand('ruth', 'crewe', 'register'); this.need = ['elsie', 'ruth'];
      this.rest('crewe'); this.stage = 'lift'; yield this.gather(this.lift, 'ruth', 'elsie'); yield* this.talkOver(['ruth', null, 'Elsie. It is me.'], ['elsie', R('greed.turn.0|wife|')]);
      this.close('Harold Crewe has the register, and Elsie Vale has nobody', 'elsie', 'ruth'); return;
    }
    this.need = ['ruth', 'elsie']; this.rest('crewe'); this.stage = 'lift';
    yield this.gather(this.lift, 'ruth', 'elsie');
    yield* this.talkOver(['elsie', R('register.turn.0|wife|')], ['elsie', R('empty.turn.1|wife|')]);
    if (tw === 'first') {
      yield* this.talkOver(['elsie', R('blank.turn.0|wife|')], ['ruth', R('blank.turn.1|keeper|')], ['elsie', R('blank.turn.2|wife|')], ['ruth', R('debt.turn.0|keeper|')], ['ruth', R('debt.turn.1|keeper|')], ['elsie', R('breakfast.turn.1|wife|')]);
      this.close('Elsie Vale remembers the first one, and leaves by herself', 'ruth'); return;
    }
    yield* this.talkOver(['ruth', R('cash.turn.0|keeper|')], ['ruth', R('cash.turn.1|keeper|')], ['ruth', R('cash.turn.2|keeper|')]);
    if (tw === 'free') { yield* this._free(); return; }
    this.stage = 'rail'; yield this.gather(this.rail, 'ruth', 'elsie');
    yield* this.talkOver(['ruth', R('vault.turn.0|keeper|')], ['elsie', R('register.turn.1|wife|')], ['ruth', R('vault.turn.1|keeper|')]);
    this.close('Elsie Vale asks if they are going down', 'elsie', 'ruth'); this.go('elsie', [...this.lift, 0]);
  }
  *_free() {
    this.stage = 'free'; this.need = [];
    yield* this.talkOver(['ruth', R('breakfast.turn.0|keeper|')], ['elsie', R('breakfast.turn.1|wife|')], ['ruth', R('breakfast.turn.2|keeper|')], ['elsie', R('breakfast.turn.3|wife|')]);
    this.close('Elsie and Ruth Vale go up together');
  }
  get missed() { return 'There was somebody with me. I am nearly sure of it.'; }
  get tells() { return { elsie: { before: 'Does not seem to know what day it is', lift: 'A little burn on her wrist' }, ruth: { asked: 'Counting under her breath. She is past four hundred', rail: 'Watching one person, and nobody else' }, crewe: { before: 'Company buttons, and a list of names' } }; }
  get secrets() { return { ruth: [[R('debt.turn.0|keeper|'), R('vault.turn.0|keeper|'), R('vault.turn.1|keeper|')], 'You keep what she forgets. All of it.', 600, 'Somebody has to. Take this, and let me go on with it.'], crewe: [['The register belongs to the company. Every page, and everybody on it.'], 'The passengers might like to hear about that list.', 450] }; }
  asks(p) {
    if (p.key === 'elsie' && ['before', 'asked', 'lift', 'rail'].includes(this.stage) && (this.thing('register').holder === 'you' || this.heard(R('cash.turn.0|keeper|')))) return { open: 'What floor, please?', options: [['You burned your wrist on a pan. Ruth was there.', '[REMIND HER · $500]', () => { this.pay(500, 'Ruth Vale'); this.turn('free', '_free', 'Elsie Vale is reminded'); return { say: { k: R('empty.turn.1|wife|') } }; }]] };
    return null;
  }
}

//   Will Orr has been dead for years and has come to dinner. Kit Ward's brother is being buried under his name.
//   home   she lets him carry the boots
//   sorry  she was glad, for a minute
//   kit    he wants his brother's name back, and the money
//   jacob  the man who came to dinner is the other one
export class SecondSitting extends Affair {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'soup', { mabel: ['Mabel Orr', true], will: ['Will Orr', false], kit: ['Kit Ward', false] });
    if (this.short) return; this.open(); this.prize('policy', 'The insurance money', 1500, 'mabel', ['kit'], 1.3); this.prize('papers', 'Jacob Ward’s papers', 700, 'will', ['kit', 'mabel'], 1.7, 'Jacob Ward’s papers');
  }
  *play() {
    const tw = this.shape.twist; this.need = ['mabel', 'will'];
    this.go('mabel', [...this.next2, 0]);
    yield* this.quarrel('kit', 'will', this.meet, this.shape.start);
    yield* this.talkOver(['kit', S('exchange.turn.0|kit|')], ['will', null, 'After dinner. Let me have the dinner.']);
    this.stage = 'dinner'; yield this.gather(this.next2, 'mabel', 'will');
    yield* this.talkOver(['will', S('soup.turn.1|will|')], ['mabel', S('soup.turn.2|rose|')], ['mabel', S('bread.turn.0|rose|')], ['will', S('bread.turn.1|will|')], ['mabel', S('bread.turn.2|rose|')], ['will', S('bread.turn.3|will|')]);
    if (tw === 'jacob') {
      yield* this.talkOver(['mabel', null, 'Will. Which hand did you break, the winter we were married?'], ['will', null, 'The left.'], ['mabel', null, 'It was his foot. You are the other one. You are Jacob Ward.'], ['will', null, 'He talked about you for eleven days, down there. I thought I should come and see.']);
      yield* this.hand('mabel', 'will', 'policy'); this.close('Jacob Ward leaves with the money for a dead man', 'mabel'); return;
    }
    yield* this.talkOver(['will', S('gate.turn.0|will|')], ['mabel', S('gate.turn.1|rose|')], ['will', S('gate.turn.2|will|')]);
    if (tw === 'sorry') { yield this.say('mabel', S('quietMeal.turn.0|rose|')); this.close('Mabel Orr goes up without him', 'will'); return; }
    if (tw === 'kit' && !this.gone('kit')) {
      yield this.go('kit', [this.next2[0], this.next2[1], this.next2[2] + 1, Math.PI]); yield* this.talkOver(['kit', null, 'They have put his name on my brother. I will have the money, or I will have the name.'], ['mabel', null, 'Then have the money.']);
      yield* this.hand('mabel', 'kit', 'policy'); yield* this.talkOver(['kit', S('burial.turn.0|kit|')], ['mabel', S('burial.turn.1|rose|')]); this.close('Kit Ward has the insurance money'); return;
    }
    yield* this._home();
  }
  *_home() { this.stage = 'home'; yield* this.talkOver(['will', S('why.turn.0|will|')], ['mabel', S('why.turn.1|rose|')], ['will', S('why.turn.2|will|')], ['mabel', S('why.turn.3|rose|')], ['will', S('toast.turn.0|will|')], ['mabel', S('toast.turn.1|rose|')]); this.close('Will Orr goes home'); }
  get tells() { return { mabel: { before: 'Has set two places', dinner: 'Has not touched her soup' }, will: { before: 'Wearing another man’s collar', dinner: this.shape.twist === 'jacob' ? 'Writes with his left hand' : 'Has brought his razor to dinner' }, kit: { before: 'A black band on one arm' } }; }
  get secrets() { return { mabel: [[S('soup.turn.2|rose|'), S('why.turn.1|rose|')], 'They paid you for him, and here he is.', 600, 'It was a very small house. Take it.'], will: [['He talked about you for eleven days, down there. I thought I should come and see.', 'It was his foot. You are the other one. You are Jacob Ward.', S('why.turn.0|will|')], 'There is a man in the infirmary with your name on.', 650] }; }
  asks(p) {
    if (p.key === 'mabel' && ['before', 'dinner'].includes(this.stage) && this.heard(S('exchange.turn.0|kit|'))) return { open: 'I am expecting somebody.', options: [['He has creditors, and one of them is outside. Hide that money.', '[WARN HER · $300]', () => { this.pay(300, 'Mabel Orr'); this.turn('home', this.shape.twist === 'jacob' ? '_shown' : '_home', 'Mabel Orr is warned'); return { say: { text: 'I had it in the teapot for six years. It can go back in the teapot.' } }; }]] };
    return null;
  }
  *_shown() { yield this.say('mabel', null, 'You are not him. I knew from the way you held the door.'); this.close('Mabel Orr keeps the money', 'will'); }
}
