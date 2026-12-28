// Borrowed Time · five stories about who somebody is: TWO MRS HARTLEYS, THE UNDERSTUDY, ICE WARNING, DEAD WEIGHT, THE STOWAWAY. No recordings yet: captions only.
import { Affair } from './Affair.js?v=20261223-wheel1';

//   Rupert Hartley is aboard with his wife. So is his wife.
//   both     they compare rings, and leave him with neither of them, or anything else
//   poison   Eleanor has been married to him the longest
//   hired    Grace is the only wife. Eleanor is paid to frighten her off
//   stranger neither of them knows who he is, and he is not Rupert Hartley
export class Hartleys extends Affair {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'hartley', { rupert: ['Rupert Hartley', false], grace: ['Grace Hartley', true], eleanor: ['Eleanor Hartley', true] });
    if (this.short) return; this.open(shape.place); this.prize('settle', 'The marriage settlement', 1600, 'rupert', ['grace', 'eleanor'], 1.4);
  }
  *play() {
    const tw = this.shape.twist; this.need = ['rupert', 'eleanor']; this.aside('grace');
    yield* this.quarrel('eleanor', 'rupert', this.meet, this.shape.start);
    yield* this.talkOver(['eleanor', null, 'I asked the purser for Mrs Hartley’s key. He said she had already collected it.'], tw === 'hired' ? ['rupert', null, 'Good. Say it to her exactly like that. You will have the rest when she goes.'] : ['rupert', null, 'There must be a great many Hartleys.']);
    this.need = ['grace', 'eleanor']; this.stage = 'tea'; this.aside('rupert'); yield this.gather(this.next2, 'grace', 'eleanor');
    yield* this.talkOver(['eleanor', null, 'How long have you been Mrs Hartley?'], ['grace', null, 'Four years in June.'], ['eleanor', null, 'Nine. Does he still do his buttons from the bottom?']);
    if (tw === 'hired') { yield this.say('grace', null, 'No. He never has. Who are you?'); yield* this._hired(); return; }
    this.need = ['rupert', 'eleanor']; this.stage = 'called'; yield this.gather(this.last2, 'eleanor', 'rupert', 'grace');
    if (tw === 'poison') {
      yield* this.talkOver(['eleanor', null, 'We are going to have a drink, all three of us. I poured it.'], ['rupert', null, 'Eleanor, you have always been so reasonable.']); yield this.wait(3);
      yield* this.murder('rupert', 'is poisoned by', 'eleanor'); yield this.say('eleanor', null, 'You may have the house, dear. I only wanted him to stop.'); this.close('There is one Mrs Hartley fewer than there was, and no Mr Hartley'); return;
    }
    if (tw === 'stranger') {
      yield* this.talkOver(['grace', null, 'Where is the scar?'], ['rupert', null, 'What scar?'], ['eleanor', null, 'Mine had a scar as well.'], ['rupert', null, 'He was a very lonely man, in the next bed to mine. He talked about his wife. I thought there was only the one.']);
      yield* this.hand('rupert', 'grace', 'settle'); this.close('He was never Rupert Hartley', 'rupert'); return;
    }
    yield* this._both();
  }
  *_both() { yield* this.talkOver(['grace', null, 'We have been talking, Rupert.'], ['eleanor', null, 'About you, for a change.']); yield* this.hand('rupert', 'eleanor', 'settle'); this.close('Both Mrs Hartleys leave together', 'rupert'); }
  *_hired() {
    this.prize('wage', 'Eleanor’s fee', 600, 'eleanor', [], 1, 'Eleanor’s fee');
    yield* this.talkOver(['eleanor', null, 'I am at the Alhambra, Tuesdays to Saturdays. I am so sorry.'], ['grace', null, 'Then you had better tell me what he is paying you to say.']); this.close('Grace Hartley knows what her husband paid for', 'rupert');
  }
  get tells() { return { rupert: { before: 'The mark of a second ring on the same finger', tea: 'Keeps looking for another staircase' }, grace: { before: 'Has ordered for two' }, eleanor: { before: this.shape.twist === 'hired' ? 'Mouthing something, like lines' : 'Has ordered for two', called: this.shape.twist === 'poison' ? 'Holding one of the three glasses apart' : '' } }; }
  get secrets() { return { rupert: [['There must be a great many Hartleys.', 'Good. Say it to her exactly like that. You will have the rest when she goes.', 'He was a very lonely man, in the next bed to mine. He talked about his wife. I thought there was only the one.'], 'I have met Mrs Hartley. Both of her.', 700], eleanor: [['We are going to have a drink, all three of us. I poured it.', 'You may have the house, dear. I only wanted him to stop.'], 'I know who poured.', 900, 'He would have been sixty in March. Here.'] }; }
  asks(p) {
    if (p.key === 'rupert' && this.shape.twist === 'poison' && ['tea', 'called'].includes(this.stage)) return { open: 'I am expecting my wife.', options: [['If either of them pours you a drink, leave it.', '[WARN HIM · $400]', () => { this.pay(400, 'Rupert Hartley'); this.turn('called', '_both', 'Rupert Hartley is warned'); return { say: { text: 'Either of them. Oh dear.' } }; }]] };
    if (p.key === 'grace' && this.stage === 'before' && this.heard('There must be a great many Hartleys.', 'Good. Say it to her exactly like that. You will have the rest when she goes.')) return { open: 'I am waiting for my husband.', options: [['So is somebody else. She has your name.', '[TELL HER · $300]', () => { this.pay(300, 'Grace Hartley'); this.turn('called', this.shape.twist === 'hired' ? '_hired' : '_confront', 'Grace Hartley is told'); return { say: { text: 'I wondered whose gloves those were.' } }; }]] };
    return null;
  }
  *_confront() { yield this.gather(this.next2, 'grace', 'rupert', 'eleanor'); yield* this._both(); }
}

//   Vivian Rook opens in New York in nine days. Nan Tolley knows every line.
//   swap    Vivian does not want to arrive. She pays Nan to be her
//   push    Nan has waited long enough
//   paste   the emeralds are glass. Basil Grieve has the real ones, and the insurance
//   sick    Vivian has lost her voice, and Nan is the only one who will say so
export class Understudy extends Affair {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'study', { vivian: ['Vivian Rook', true], nan: ['Nan Tolley', true], basil: ['Basil Grieve', false] });
    if (this.short) return; this.open(shape.place, shape.twist === 'push'); this.prize('emeralds', 'Vivian Rook’s emeralds', shape.twist === 'paste' ? 40 : 1700, 'vivian', ['nan', 'basil'], 1.5, 'Vivian Rook’s emeralds'); if (shape.twist === 'paste') this.prize('stones', 'The real emeralds', 1900, 'basil', ['vivian'], 1.3);
  }
  *play() {
    const tw = this.shape.twist; this.need = ['vivian', 'nan']; this.aside('basil');
    yield* this.quarrel('nan', 'vivian', this.meet, this.shape.start);
    yield this.say('nan', null, 'I have said your lines in the wings for three years. I say them in my sleep.'); this.stage = 'lines';
    if (tw === 'paste') {
      yield* this.talkOver(['vivian', null, 'Then say this one. Look at the clasp. That is glue.']);
      this.need = ['vivian', 'basil']; yield this.gather(this.last2, 'vivian', 'basil');
      yield* this.talkOver(['vivian', null, 'You told me they had been cleaned.'], ['basil', null, 'They have been insured, Vivian. It comes to the same thing, if something happens to you.']); this.close('Basil Grieve has the real emeralds'); return;
    }
    if (tw === 'push') {
      yield* this.talkOver(['vivian', null, 'And that is where people like to hear you, darling. In the wings.']); this.stage = 'rail'; yield this.gather(this.rail, 'nan', 'vivian');
      yield* this.talkOver(['nan', null, 'It goes better with a pause there.'], ['vivian', null, 'Where?']); yield* this.murder('vivian', 'is killed by', 'nan');
      const x = this.thing('emeralds'); if (x.holder === 'vivian' && !this.gone('nan')) { x.holder = 'nan'; x.buyers = ['basil']; this.note('Nan Tolley is wearing the emeralds'); } this.close('Nan Tolley will open in New York'); return;
    }
    if (tw === 'sick') {
      yield* this.talkOver(['vivian', null, 'I cannot do the second act. I open my mouth and there is nothing in it.']); this.need = ['nan', 'basil']; yield this.gather(this.last2, 'nan', 'basil');
      yield* this.talkOver(['nan', null, 'Miss Rook has no voice, Mr Grieve. She has not had one since Easter.'], ['basil', null, 'Then I have forty thousand dollars of posters with the wrong face on.']); this.close('Basil Grieve tears up a contract', 'vivian'); return;
    }
    yield* this.talkOver(['vivian', null, 'Good. Then walk off this ship and go on saying them. I would like to be nobody. I hear it is quiet.']);
    yield this.gather(this.next2, 'vivian', 'nan'); yield* this.hand('vivian', 'nan', 'emeralds'); yield* this.talkOver(['nan', null, 'What if they notice?'], ['vivian', null, 'They never noticed which one of us was tired.']); this.close('Nan Tolley is Vivian Rook now');
  }
  get tells() { return { vivian: { before: this.shape.twist === 'sick' ? 'Has written what she wants on a card' : 'Turned slightly, so that people can see her', lines: 'Out of the light, for once' }, nan: { before: 'Her lips move when the other one speaks', rail: 'Has stopped moving her lips' }, basil: { before: 'Has insured something, by the look of him' } }; }
  get secrets() { return { nan: [['It goes better with a pause there.', 'What if they notice?'], 'I know who you were at dinner.', 800, 'Who told you? No. Nobody told you. Take it.'], basil: [['They have been insured, Vivian. It comes to the same thing, if something happens to you.'], 'I know what is in your pocket, and what is round her neck.', 850], vivian: [['I cannot do the second act. I open my mouth and there is nothing in it.'], 'I will not tell New York about the second act.', 500] }; }
  asks(p) {
    if (p.key === 'vivian' && this.shape.twist === 'push' && ['lines', 'rail'].includes(this.stage)) return { open: 'No autographs, darling.', options: [['Do not stand near the rail with that girl.', '[WARN HER · $450]', () => { this.pay(450, 'Vivian Rook'); this.turn('spoiled', '_off', 'Vivian Rook is warned'); return { say: { text: 'I have been upstaged before. Never overboard.' } }; }]] };
    if (p.key === 'vivian' && this.shape.twist === 'paste' && this.thing('emeralds').holder === 'vivian' && this.stage === 'before' && p.studied) return { open: 'Everybody looks at them. You may look too.', options: [['I did. They are glass.', '[TELL HER · $250]', () => { this.pay(250, 'Vivian Rook'); this.turn('spoiled', '_off', 'Vivian Rook knows'); return { say: { text: 'He said they were being cleaned.' } }; }]] };
    return null;
  }
  *_off() { yield this.say('nan', null, 'I only ever wanted to be asked.'); this.close('Vivian Rook sends her understudy away'); }
}

//   A message about ice came in, was written down, and was not sent up.
//   hushed  Mr Hollis has it, and it was never received
//   printed Dora Whitcombe has it, and it will be in every paper in New York
//   priced  Jack Merriam sells it to whoever pays
//   silence Mr Hollis does not think a piece of paper is the difficulty
export class IceWarning extends Affair {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'ice', { jack: ['Jack Merriam', false], hollis: ['Gordon Hollis', false], dora: ['Dora Whitcombe', true] });
    if (this.short) return; this.open(shape.place, shape.twist === 'silence'); this.prize('wire', 'A message, not delivered', 1100, 'jack', ['hollis', 'dora'], 1.8);
  }
  *play() {
    const tw = this.shape.twist; this.need = ['jack', 'hollis']; this.aside('dora');
    yield* this.quarrel('hollis', 'jack', this.meet, this.shape.start);
    yield* this.talkOver(['jack', null, 'Six of them. I wrote down six, and the times. I sent up four.'], ['hollis', null, 'Then there were four.']);
    if (tw === 'silence') { this.stage = 'rail'; yield this.gather(this.rail, 'hollis', 'jack'); yield* this.talkOver(['jack', null, 'You can have the paper. I know them by heart.'], ['hollis', null, 'Yes. I had thought of that.']); yield* this.murder('jack', 'is killed by', 'hollis'); const x = this.thing('wire'); if (x.holder === 'jack' && !this.gone('hollis')) { x.holder = 'hollis'; x.buyers = ['dora']; } this.close('Nobody else knows how many there were'); return; }
    if (tw === 'hushed') { this.stage = 'asked'; yield this.gather(this.next2, 'hollis', 'jack'); yield* this.talkOver(['hollis', null, 'You have a mother in Hull, and a pension that is a letter from me.'], ['jack', null, 'I was very tired. It may have been four.']); yield* this.hand('jack', 'hollis', 'wire'); this.close('Gordon Hollis has the message', 'jack'); return; }
    this.need = ['jack', 'dora']; this.stage = 'press'; if (tw === 'priced') this.prize('cheque', 'A newspaper’s cheque', 800, 'dora', [], 1, 'a newspaper’s cheque');
    yield this.gather(this.last2, 'jack', 'dora');
    if (tw === 'priced') { yield* this.talkOver(['jack', null, 'He offered me a pension.'], ['dora', null, 'I can offer you a cheque.']); yield* this.hand('dora', 'jack', 'cheque'); yield* this.hand('jack', 'dora', 'wire'); this.close('Jack Merriam has been paid by both of them'); return; }
    yield* this._printed();
  }
  *_printed() { yield* this.talkOver(['jack', null, 'I do not want anything for it. I want somebody else to have it.'], ['dora', null, 'I shall need to know how you spell your name.'], ['jack', null, 'I would rather you spelled his.']); yield* this.hand('jack', 'dora', 'wire'); this.close('Dora Whitcombe has the message', 'hollis'); }
  taken(x) { if (x.id === 'wire') this.E.step.toast('ICE · FIELD AND LARGE BERGS · RIGHT ACROSS YOUR COURSE · in pencil: do not send up'); }
  get tells() { return { jack: { before: 'Tapping on the rail, in no kind of time', press: 'Has made up his mind about something' }, hollis: { before: 'Has asked twice what speed they are making', rail: 'Looking to see who is about' }, dora: { before: 'Spells names out loud' } }; }
  get secrets() { return { hollis: [['Then there were four.', 'You have a mother in Hull, and a pension that is a letter from me.', 'Yes. I had thought of that.'], 'There were six. You said four.', 900, 'The company has a fund for this. I do not suppose you want a receipt.'], jack: [['He offered me a pension.', 'I was very tired. It may have been four.'], 'You wrote down six.', 450] }; }
  asks(p) {
    if (['done', 'spoiled'].includes(this.stage)) return null;
    if (p.key === 'jack' && ['hushed', 'silence'].includes(this.shape.twist) && this.heard('Six of them. I wrote down six, and the times. I sent up four.')) return { open: 'I am off watch.', options: [['There is a newspaperwoman aboard. Give it to her, and do it in company.', '[SAVE HIM FROM MR HOLLIS · $300]', () => { this.pay(300, 'Jack Merriam'); this.turn('press', '_sent', 'Jack Merriam is sent to the papers'); return { say: { text: 'I keep hearing it. Six, six, six. All right. Where is she?' } }; }]] };
    if (p.key === 'hollis' && ['printed', 'priced'].includes(this.shape.twist) && this.stage === 'press') return { open: 'Enjoying the crossing?', options: [['Your wireless man is talking to the press.', '[TELL HIM · $500]', () => { this.pay(500, 'Gordon Hollis'); this.turn('spoiled', '_stopped', 'Gordon Hollis is told'); return { say: { text: 'How very tiring. Thank you.' } }; }]] };
    return null;
  }
  *_sent() { yield this.gather(this.last2, 'jack', 'dora'); yield* this._printed(); }
  *_stopped() { yield this.gather(this.last2, 'hollis', 'jack'); yield this.say('hollis', null, 'I will take that, Merriam. Good night, madam.'); yield* this.hand('jack', 'hollis', 'wire'); this.close('Gordon Hollis has the message', 'jack'); }
}

//   A coffin has gone aboard four pounds heavier than the man in it.
//   plates  Abel Crouch opens it, and there is a bank's silver in there
//   sold    Josiah Fenn opened it at Cherbourg
//   widow   Harriet Sloane was never married, and she would like it now, please
//   shovel  there is room in it for one more
const HOLD = ['F', -4.4, 33];
export class DeadWeight extends Affair {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'weight', { crouch: ['Abel Crouch', false], fenn: ['Josiah Fenn', false], harriet: ['Harriet Sloane', true] });
    if (this.short) return; this.open(shape.place); this.down = shape.start < 100 ? HOLD : this.next2; this.prize('screw', 'A coffin key', 0, 'fenn');
    if (shape.twist === 'sold') this.prize('notes', 'What the silver fetched', 1500, 'fenn', ['crouch', 'harriet'], 1.2, 'what the silver fetched');
  }
  _open() { this.prize('silver', 'A bank’s silver plate', 1900, 'crouch', ['fenn', 'harriet'], 1.3); this.note('Abel Crouch opens the coffin'); }
  *play() {
    const tw = this.shape.twist; this.need = ['crouch', 'fenn']; this.aside('harriet');
    yield* this.quarrel('crouch', 'fenn', this.meet, this.shape.start);
    yield* this.talkOver(['crouch', null, 'I carried the front end. That man was never eleven stone in his life.'], ['fenn', null, 'Grief is heavy. Leave it alone until we are ashore.']);
    this.stage = 'hold'; this.need = tw === 'shovel' ? ['crouch', 'fenn'] : ['crouch'];
    if (tw === 'shovel') this.go('fenn', [this.down[0], this.down[1] + 1.2, this.down[2] + 0.6, null], 1.3, true); else this.aside('fenn');
    yield this.go('crouch', [...this.down, 0], 1.5, true, 80); yield this.wait(8);
    if (tw === 'shovel') { yield* this.talkOver(['fenn', null, 'I did ask you to leave it alone.'], ['crouch', null, 'Half. I only want half.'], ['fenn', null, 'You carried the front end. You may have the front end.']); yield* this.murder('crouch', 'is killed by', 'fenn'); if (!this.gone('fenn')) { this._open(); const x = this.thing('silver'); if (x.holder === 'crouch') x.holder = 'fenn'; } this.close('Josiah Fenn has room for one more'); return; }
    if (tw === 'sold') { yield this.say('crouch', null, 'Sand. It is nothing but sand and a very surprised looking man.'); this.need = ['crouch', 'fenn']; this.stage = 'angry'; yield this.gather(this.last2, 'crouch', 'fenn'); yield* this.talkOver(['crouch', null, 'Where is it?'], ['fenn', null, 'Cherbourg. You were at lunch.']); this.close('Josiah Fenn sold it at Cherbourg', 'crouch'); return; }
    this._open(); yield this.say('crouch', null, 'Hello, my lovely.'); this.stage = 'away';
    if (tw === 'widow') {
      this.need = ['crouch', 'harriet']; yield this.gather(this.last2, 'crouch', 'harriet');
      yield* this.talkOver(['harriet', null, 'You have been at my husband.'], ['crouch', null, 'I am sorry for your loss, ma’am.'], ['harriet', null, 'I never met the man. I will have the plate, please. I can scream very loudly.']); yield* this.hand('crouch', 'harriet', 'silver'); this.close('Harriet Sloane stops wearing black', 'crouch'); return;
    }
    yield this.wait(6); this.close('Abel Crouch walks out with a bank’s silver');
  }
  get tells() { return { crouch: { before: 'Rubbing one shoulder', hold: 'Has a screwdriver up his sleeve', away: 'Clinks when he walks' }, fenn: { before: 'Dressed for a funeral, and enjoying it', hold: this.shape.twist === 'shovel' ? 'Following somebody downstairs' : '' }, harriet: { before: this.shape.twist === 'widow' ? 'Her veil still has the price on' : 'In mourning' } }; }
  get secrets() { return { fenn: [['Grief is heavy. Leave it alone until we are ashore.', 'Cherbourg. You were at lunch.', 'I did ask you to leave it alone.'], 'I know what you have been burying.', 750], harriet: [['I never met the man. I will have the plate, please. I can scream very loudly.'], 'My condolences on the silver.', 600] }; }
  asks(p) {
    if (p.key === 'harriet' && ['before', 'hold'].includes(this.stage) && this.shape.twist !== 'widow' && this.heard('I carried the front end. That man was never eleven stone in his life.')) return { open: 'Please. I am in mourning.', options: [['A porter is going to open your husband’s coffin.', '[TELL HER · $350]', () => { this.pay(350, 'Harriet Sloane'); this.turn('away', '_shame', 'Harriet Sloane is told'); return { say: { text: 'He is going to do what?' } }; }]] };
    if (p.key === 'crouch' && this.shape.twist === 'shovel' && this.stage === 'hold') return { open: 'Crew only down here.', options: [['The undertaker is behind you, and he has not come to pray.', '[WARN HIM · $400]', () => { this.pay(400, 'Abel Crouch'); this.turn('away', '_ran', 'Abel Crouch is warned'); return { say: { text: 'He measured me, on Tuesday. I thought it was a joke.' } }; }]] };
    return null;
  }
  *_shame() { yield this.gather(this.last2, 'harriet', 'crouch'); yield* this.talkOver(['harriet', null, 'Take your hands off my husband.'], ['crouch', null, 'I never touched him, ma’am.']); this.close('Nobody opens the coffin'); }
  *_ran() { this._open(); yield this.go('crouch', [...this.last2, 0], 2.1); this.close('Abel Crouch gets out with the silver', 'fenn'); }
}

//   Somebody is living in a cabin that is down as empty. Martha Pell feeds him, and Sergeant Dowd is counting the plates.
//   away    she gets him to a boat
//   taken   Dowd finds the door
//   heir    he is not hiding because he is poor
//   knife   she ought to have asked what he was hiding from
export class Stowaway extends Affair {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'stow', { tam: ['Tam Byers', false], pell: ['Martha Pell', true], dowd: ['Sergeant Dowd', false] });
    if (this.short) return; this.cabin(); if (this.short) return; this.put('tam', this.inside); this.open(this.out[0]);
    this.prize('spare', 'A cabin key', 0, 'pell'); if (shape.twist === 'heir') this.prize('signet', 'An earl’s signet ring', 1900, 'tam', ['dowd'], 1.2); if (shape.twist === 'knife') this.prize('pay', 'A dead man’s wages', 1200, 'tam', ['dowd'], 1.3);
    if (shape.twist === 'taken' || shape.twist === 'away') this.prize('bounty', 'The Sergeant’s reward money', 900, 'dowd', [], 1, 'the Sergeant’s reward money');
  }
  *play() {
    const tw = this.shape.twist; this.need = ['pell', 'dowd', 'tam'];
    yield* this.quarrel('dowd', 'pell', this.meet, this.shape.start);
    yield* this.talkOver(['dowd', null, 'Somebody has been eating for two, Mrs Pell. It is not you.'], ['pell', null, 'I have a large appetite, and nobody to impress.']);
    this.need = ['pell', 'tam']; this.stage = 'supper'; this.go('dowd', tw === 'taken' ? [this.out[0], this.out[1], this.out[2] + 3, 0] : [...this.last2, 0]);
    yield this.go('pell', this.out); yield* this.through(this.door, ['pell', this.by]);
    if (tw === 'knife') { yield* this.talkOver(['pell', null, 'They say it was a purser, in Liverpool. They say it was a boy your age.'], ['tam', null, 'You should have left the tray outside.']); yield* this.murder('pell', 'is killed by', 'tam'); this.need = ['tam']; yield* this.through(this.door, ['tam', this.out]); this.close('Tam Byers is out, and nobody is bringing his supper'); return; }
    yield this.say('pell', null, 'Eat it while it is hot. It is the captain’s.');
    if (tw === 'taken') {
      yield* this.through(this.door, ['pell', this.out]);
      if (!this.gone('dowd')) { this.need = ['tam', 'dowd']; yield this.go('dowd', this.out); this._unlock(); yield* this.through(this.door, ['dowd', this.by]); yield* this.talkOver(['dowd', null, 'On your feet, son. There is a reward for you, God knows why.'], ['tam', null, 'Can I finish this?']); this.close('Sergeant Dowd has his stowaway', 'tam'); if (!this.gone('tam')) { this.people.tam.free = false; this.go('tam', this.inside); } } else this.close('');
      return;
    }
    if (tw === 'heir') { yield* this.talkOver(['tam', null, 'You are very kind. My father would have had you dismissed.'], ['pell', null, 'And who is your father, when he is at home?'], ['tam', null, 'He is never at home. He has four of them.']); }
    yield* this._out();
  }
  *_out() {
    this.stage = 'free'; this.need = ['tam']; this._unlock(); yield* this.through(this.door, ['tam', this.out]); if (!this.gone('pell') && this.n('pell').errand) this.go('pell', this.out);
    yield this.say('tam', null, 'Which way is up?'); this.close('Tam Byers walks out like anybody else');
  }
  taken(x) { if (x.id === 'spare') { this.L.interaction.keysHeld.add(this.room); this.E.step.toast('A cabin key · ' + this.where()); } }
  reach(p) { return ['before', 'supper'].includes(this.stage) && this.beside('tam', p) ? { say: 'Get him out', hold: 2, go: () => { this.know('tam'); this.pay(this.shape.twist === 'heir' ? 900 : 300, 'Tam Byers'); this.turn('free', '_out', 'you let Tam Byers out'); } } : null; }
  close(note, ...stay) { super.close(note, ...stay); this._unlock(); }
  get tells() { return { pell: { before: 'Has two suppers on one tray' }, dowd: { before: 'Counting plates', supper: 'Listening at doors' }, tam: { supper: this.shape.twist === 'heir' ? 'Very good shoes, very badly worn' : this.shape.twist === 'knife' ? 'Has kept the knife from every supper' : 'Has not been outside for days' } }; }
  get secrets() { return { pell: [['I have a large appetite, and nobody to impress.', 'Eat it while it is hot. It is the captain’s.'], 'I know who has been eating the captain’s supper.', 400], tam: [['You should have left the tray outside.', 'He is never at home. He has four of them.'], 'I know who you are.', 800, 'Then you know I can pay.'] }; }
  asks(p) {
    if (p.key === 'dowd' && ['before', 'supper'].includes(this.stage) && this.heard('Eat it while it is hot. It is the captain’s.', 'I have a large appetite, and nobody to impress.')) return { open: 'Evening. Seen anybody who does not belong?', options: [['Try ' + this.where() + '.', '[TURN HIM IN · $500]', () => { this.pay(500, 'Sergeant Dowd'); this.turn('found', '_found', 'you turn in Tam Byers'); return { say: { text: 'That is down as empty. Well, well.' } }; }]] };
    return null;
  }
  *_found() { yield this.go('dowd', this.out, 1.9); this._unlock(); yield* this.through(this.door, ['dowd', this.by]); yield* this.talkOver(['dowd', null, 'On your feet, son. There is a reward for you, God knows why.'], ['tam', null, 'I had nearly got used to the ceiling.']); this.close('Sergeant Dowd has his stowaway', 'tam'); }
}
