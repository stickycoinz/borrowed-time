// Borrowed Time · THE FAIR, STORIES THIRTEEN TO SIXTEEN. Each runs by itself and ends one of four ways, unless you do something about it.
//
//   cheese   Eleven Tons of Cheddar     There is a diamond in it. It is a matter of which side.
//   tuner    The Blind Tuner            Nobody minds what they do in front of a blind man.
//   builder  The Builder's Bill         He was never paid for the house, and he has the only drawing of it.
//   share    A Share for the Captain    A guard who looks the other way is cheap, and he has put the price up.
import { City, flat } from './FairCity.js?v=20261223-wheel1';
import { cheeseCrumbs } from './FairThings.js?v=20261223-wheel1';

// ---------------------------------------------------------------------------------------------------- ELEVEN TONS OF CHEDDAR
//   finds   it is where he said it was
//   out     they find it, and only one of them says so
//   wrong   it is in the other side
//   maker   the cheesemaker had it before the cheese was a week old
const DOORS = [5.0, 46.55, 0], FAR = [6.2, 52.45, Math.PI], SIDE = 'A foot down, on the side that looks at the doors. He told me so with his last breath.', WAX = 'A nice round lump of wax, just the size. He never did have good eyes.', STONE = 'It went to the bank, madam, in the first week. ... It is in my waistcoat, as it happens. I like to have it by me.';
class Cheddar extends City {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'cheese', { barney: ['Barney Flood', false], maud: ['Maud Flynn', true], cobb: ['Elias Cobb', false] }, [6, 27]); if (this.short) return; this.open(); const maker = this.tw === 'maker', at = this.tw === 'wrong' ? FAR : DOORS;
    this.things.push({ id: 'stone', title: 'The Toronto diamond', what: 'a diamond that smells of cheese', value: 1900, pays: 1.2, buyers: maker ? [] : ['cobb'], holder: maker ? 'cobb' : 'cheese', stage: 'kept', pick: 'Dig, with your hands · A foot down', spot: { deck: 'Fair', x: at[0] + 0.9, z: at[1] } });
  }
  get x() { return this.thing('stone'); }
  begin() { super.begin(); if (!this.E.shadow) { this.mess = this.prop(cheeseCrumbs(), DOORS[0] - 0.9, 0.28, 47.36, 0); this.mess.visible = false; } }
  /** You can only look for it once you know that there is something to look for. */
  tick(dt) { this.show(dt); if (this.x.holder === 'cheese' && this.dug) this.x.holder = 'hidden'; }
  show(dt) { super.show(dt); const x = this.x; if (this.mess) this.mess.visible = !!this.dug || !!x.had?.includes('hidden') && this.tw !== 'wrong'; }
  *play() {
    const tw = this.tw; this.need = ['barney', 'maud']; this.go('cobb', ['Fair', 11.4, 45.4, -0.9], 1.3); yield* this.quarrel('maud', 'barney', this.meet, this.shape.start); this.stage = 'asked';
    yield* this.talkOver(['maud', null, 'Eleven tons of cheese, Barney. And you want to go into it with a spoon.'], ['barney', null, SIDE], ['maud', null, tw === 'wrong' ? 'He said the far side. You were counting his money, and you were not listening.' : 'He also told you that he was the King of Belgium.']); this.note('there is a diamond in the big cheese');
    if (tw === 'out') { yield this.go('maud', [...this.meet[1], 0], 1.4); yield this.say('maud', null, WAX); }
    this.need = ['barney']; yield this.all(this.go('barney', ['Fair', ...DOORS], 1.5), this.go('maud', ['Fair', 2.9, 45.9, Math.PI], 1.5)); this.stage = 'dig'; yield* this.talkOver(['barney', null, 'Cough if anybody comes.'], ['maud', null, 'I have been coughing since Toronto.']); yield* this._dig();
  }
  /** His arm goes in up to the shoulder. True if there was something at the end of it. */
  /** Whoever has heard which side of it need not wait for the spoon. */
  reach(p) { const x = this.x; if (x.holder !== 'cheese' || !this.heard(SIDE) || p.currentDeck !== x.spot.deck || flat(p.position, x.spot.x, x.spot.z) > 1.9) return null; return { say: x.pick, go: () => this.E.step._gain(this, x, 0, 'You found ' + x.what) }; }
  *_spoon() { this.dug = true; for (let i = 0; i < 3; i++) { this.n('barney').gesture = 1.5; yield this.wait(1.9); } const x = this.x, got = this.tw !== 'wrong' && ['cheese', 'hidden'].includes(x.holder); if (got) { x.holder = 'barney'; this.note('Barney Flood has ' + x.what); } return got; }
  *_dig() {
    const tw = this.tw, got = yield* this._spoon(), maud = !this.gone('maud');
    if (tw === 'wrong') { yield this.say('barney', null, 'There is nothing in here but cheese.'); if (maud) yield* this.talkOver(['maud', null, 'The far side. I told you, the far side.'], ['barney', null, 'That is five tons away!']); yield* this._shout(['cobb', null, 'You there! What are you doing to my cheese?']); this.close('they were digging in the wrong side'); this.flee('barney', 2.2); this.flee('maud', 2.2); return; }
    if (tw === 'maker') { yield this.say('barney', null, 'There is nothing in here but cheese.'); yield* this._shout(['cobb', null, 'Nineteen. That is the nineteenth hole since May.'], ['barney', null, 'We were only tasting it.']); if (!this.gone('cobb')) { if (maud) this.face('cobb', 'maud'); yield this.say('cobb', null, this.has('stone', 'cobb') ? STONE : 'It went to the bank in the first week. ... No. No, I had it here a minute ago!'); } this.close('the cheesemaker has had it since the first week'); this.flee('barney', 1.5); return; }
    if (!got) { yield this.say('barney', null, 'There is a hole here already, Maud. Somebody has been in here before us!'); this.close('somebody has been at the cheese before them'); return; }
    yield this.say('barney', null, 'Hello, sweetheart. You smell terrible.');
    if (tw === 'out' && maud) {
      yield this.go('maud', ['Fair', 4.0, 46.2, 1.2], 1.5, false, 10); yield* this.talkOver(['maud', null, 'Show me.'], ['barney', null, 'When we are outside.'], ['maud', null, 'Show me, Barney.']);
      if (this.wise) { yield* this.talkOver(['barney', null, 'And have you hand me back a lump of wax? I have been told about your glove, Maud.'], ['maud', null, 'Who told you?']); this.close('Barney Flood does not let go of it'); this.flee('barney', 2.2); return; }
      yield* this.hand('barney', 'maud', 'stone'); this.n('maud').gesture = 1.2; yield* this.talkOver(['maud', null, 'This is wax. Look. You can put your thumb in it.'], ['barney', null, 'Wax. ... Eleven tons, and it is wax.']); this.close('Maud Flynn says that it is a lump of wax'); this.flee('barney', 1.4); this.flee('maud', 2); return;
    }
    this.close('a diamond comes out of a cheese'); this.flee('barney', 2); this.flee('maud', 2);
  }
  *_shout(...lines) { if (this.gone('cobb')) return; yield this.go('cobb', ['Fair', 7.4, 46.2, -1.4], 1.9, false, 12); if (!this.gone('cobb')) yield* this.talkOver(...lines); }
  /** Somebody has told the cheesemaker. */
  *_shoo() {
    this.need = ['cobb']; yield this.go('cobb', ['Fair', 7.2, 46.1, -1.5], 1.9, false, 40); if (!this.gone('barney') && flat(this.n('barney').pos, 5, 46.5) > 6) yield this.go('barney', ['Fair', ...DOORS], 1.5, false, 40); if (!this.gone('barney')) yield* this.talkOver(['cobb', null, 'Put the spoon down.'], ['barney', null, 'I can explain the spoon.']); this.flee('barney', 2.1); this.flee('maud', 2.1);
    const x = this.x; if (this.tw === 'maker') yield this.say('cobb', null, 'They will never learn. It is only cheese, I tell them. It is only cheese.'); else if (['cheese', 'hidden'].includes(x.holder)) { const [a, b, h] = this.tw === 'wrong' ? FAR : DOORS; yield this.go('cobb', ['Fair', a, b, h], 1.4, false, 25); this.dug = this.tw !== 'wrong' || this.dug; this.n('cobb').gesture = 2; yield this.wait(4); if (['cheese', 'hidden'].includes(x.holder)) { x.holder = 'cobb'; this.note('Elias Cobb has ' + x.what); yield this.say('cobb', null, 'So that is where Mrs Mackenzie’s ring went. Well, now. Finders are keepers, in a dairy.'); } }
    this.close('the cheesemaker puts a stop to it');
  }
  asks(p) {
    if (p.paid || !['asked', 'dig'].includes(this.stage)) return null;
    if (p.key === 'cobb' && this.heard(SIDE, 'Eleven tons of cheese, Barney. And you want to go into it with a spoon.')) return this.offer(p, 'Twenty-two thousand pounds, and every pound of it Canadian.', 'Two people are going to dig a hole in it tonight. With a spoon.', 'WARN HIM', 400, ['shoo', '_shoo', 'Elias Cobb is told about the spoon'], 'In my cheese? Again? Here, take this. I shall stand on it if I must.');
    if (p.key === 'barney' && this.tw === 'out' && this.heard(WAX)) return { open: 'Lovely cheese. I could look at it all night.', options: [['She has a lump of wax in her glove, the same size as the stone. Do not let her hold it.', '[WARN HIM · $450]', () => { p.paid = true; this.wise = true; this.pay(450, p.full); this.note('Barney Flood is warned about the wax'); return { say: 'Maud has? ... Eleven years, and she has never once offered to hold anything. Take this.' }; }]] };
    return null;
  }
  words(p) { const x = this.x; return x.holder === 'you' && p.key === 'cobb' && x.buyers.includes('cobb') ? this.sale(p, x, 'That came out of my cheese. I can smell it from here. ... How much?') : super.words(p); }
  get missed() { return 'It is only a cheese. Come away from it.'; }
  get tells() { const t = this.tw; return { barney: { before: 'A long spoon down one trouser leg', asked: 'A long spoon down one trouser leg', dig: 'Cheese to the elbow' }, maud: { before: t === 'out' ? 'Something round in her glove' : 'Has heard about this cheese before', asked: t === 'out' ? 'Something round in her glove' : t === 'wrong' ? 'Keeps looking at the far side of it' : 'Has heard about this cheese before', dig: 'Coughs, and has no cold' }, cobb: { before: t === 'maker' ? 'Pats his waistcoat, and smiles at his cheese' : 'Very proud, and a little deaf', asked: t === 'maker' ? 'Pats his waistcoat, and smiles at his cheese' : 'Very proud, and a little deaf', dig: t === 'maker' ? 'Pats his waistcoat, and smiles at his cheese' : 'Very proud, and a little deaf' } }; }
  get secrets() { const t = this.tw; return { ...(t === 'out' ? { maud: [[WAX, 'This is wax. Look. You can put your thumb in it.'], 'May I see the wax, Miss Flynn?', 900, 'You may see this instead. Barney need not know what it is worth.'] } : {}), ...(t === 'maker' ? { cobb: [[STONE], 'Whose diamond is it, Mr Cobb?', 700, 'A Mrs Mackenzie’s, of Perth, Ontario. She only leaned over to look. Take this, and do not write to her.'] } : {}) }; }
}

// ---------------------------------------------------------------------------------------------------- THE BLIND TUNER
//   robbed   she thinks that he cannot see her do it
//   sees     he can see her do it
//   witness  he saw something else, and he has written it down
//   plays    the man he saw comes in, and would like to try the piano
const STOOL = ['Fair', -2.0, -66.4, -Math.PI / 2], STEP = 'There is no step, Miss Tarr. There has never been a step.', LINING = 'He cannot see what I take. It is hardly even stealing.', SAW = 'I was in the same room, madam. Nobody minds a blind man.', LOOKED = 'A blind man who looks up when a door opens. I ought to have thought of that.';
class BlindTuner extends City {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'tuner', { josie: ['Josie Tarr', true], caspar: ['Caspar Wynn', false], conrad: ['Conrad Vail', false], ...(shape.twist === 'witness' ? { lenore: ['Lenore Ashby', true] } : {}) }, [-4, -42]); if (this.short) return;
    this.open(); this.prize('paper', 'What the blind man saw, written down and signed', 1500, 'caspar', this.tw === 'witness' ? ['conrad', 'lenore'] : ['conrad'], 1.4, 'a paper, signed by a blind man'); if (this.tw === 'sees') this.prize('rings', 'Six rings and a watch, none of them hers', 1200, 'josie', [], 1, 'what Josie Tarr has collected today'); if (this.tw === 'witness') this.prize('fee', 'Fifteen hundred dollars, for a paper', 1500, 'lenore', [], 1, 'what Lenore Ashby brought');
  }
  *play() {
    const tw = this.tw; this.need = ['josie', 'caspar']; if (this.people.lenore) this.go('lenore', ['Fair', 0.8, -57.4, 0], 1.3); this.go('conrad', ['Fair', -5.2, -56.8, 0.6], 1.3); yield* this.quarrel('josie', 'caspar', this.meet, this.shape.start); this.stage = 'asked';
    yield* this.talkOver(['josie', null, 'Two more pianos, Mr Wynn, and then I want paying.'], ['caspar', null, 'When I have felt that it is the right money.'], ['josie', null, 'Mind the step.'], ['caspar', null, STEP]); this.note('the blind tuner has two more pianos to do');
    if (tw === 'robbed') { yield this.go('josie', [...this.meet[1], 0], 1.4); yield this.say('josie', null, LINING); } if (tw === 'plays') { yield this.go('conrad', [...this.meet[1], 0], 1.4); yield this.say('conrad', null, LOOKED); }
    this.need = ['caspar']; yield this.all(this.go('caspar', STOOL, 1.15), this.go('josie', ['Fair', -1.9, -64.6, Math.PI], 1.2)); this.stage = 'salon'; yield this.say('caspar', null, 'A, and a little flat. They bring them half round the world, and then they leave them in the damp.'); this.n('caspar').gesture = 1.4; yield this.wait(2);
    if (tw === 'witness') yield* this._sells(); else if (tw === 'plays') yield* this._plays(); else yield* this._dust();
  }
  *_dust() {
    if (this.gone('josie')) { this.close(''); return; } yield this.go('josie', ['Fair', -1.35, -66.1, -1.9], 1, false, 8); yield this.say('josie', null, 'Your coat is dusty, Mr Wynn. Let me.'); this.n('josie').gesture = 1.6; yield this.wait(1.4);
    if (this.tw === 'sees') { yield* this.talkOver(['caspar', null, 'Third button, Miss Tarr, and it is the left side that you want. You have caught your ring on the lining.'], ['josie', null, 'You can see!'], ['caspar', null, 'Since about eighteen seventy-one. I shall have the others now, please. The ones from this afternoon.']); yield* this.hand('josie', 'caspar', 'rings'); if (!this.gone('josie')) yield this.say('josie', null, 'All those people. All those people who told you things!'); this.close('Caspar Wynn can see perfectly well'); this.flee('josie', 2.1); return; }
    if (this.wary) { yield* this.talkOver(['caspar', null, 'It is not there, Miss Tarr. It is in the other pocket, with my hand on it.'], ['josie', null, 'I was only brushing.']); this.close('Josie Tarr was only brushing'); this.flee('josie', 2); return; }
    const x = this.thing('paper'), got = x.holder === 'caspar'; if (got) { x.holder = 'josie'; this.note('Josie Tarr has ' + x.what); } yield this.say('josie', null, 'There. All gone.'); yield this.go('josie', ['Fair', -2, -57.2, Math.PI], 1.7, false, 20); if (!this.gone('caspar')) yield this.say('caspar', null, 'Miss Tarr? ... That was not dust, Miss Tarr.');
    if (got && this.has('paper', 'josie')) yield this.say('josie', null, 'On the ninth of May I saw... Saw? The old devil. He saw!'); this.close('the tuner is robbed of what he was going to sell'); this.flee('josie', 2);
  }
  *_sells() {
    this.go('josie', ['Fair', -5.8, -62.4, 1.4], 1.2); this.need = ['caspar', 'lenore']; yield this.go('lenore', ['Fair', -1.6, -65, Math.PI], 1.3, false, 25); this.face('caspar', 'lenore'); yield* this.talkOver(['lenore', null, 'They told me that you were in the next room when my brother died.'], ['caspar', null, SAW], ['lenore', null, 'And you have written it down?'], ['caspar', null, 'And signed it. Fifteen hundred, as we said.']);
    yield* this.hand('lenore', 'caspar', 'fee'); if (!this.has('paper', 'caspar')) { yield* this.talkOver(['caspar', null, 'It was in this pocket. Madam, it was in this pocket!'], ['lenore', null, 'I see. Then you did not.']); this.close('the tuner has nothing to sell'); return; }
    yield* this.hand('caspar', 'lenore', 'paper'); this.n('lenore').gesture = 1.4; yield this.say('lenore', null, 'Conrad Vail. ... He helped to carry the coffin.'); this.close('Lenore Ashby knows who it was'); this.flee('lenore', 1.8);
  }
  *_plays() {
    this.stage = 'salon'; this.need = ['conrad']; if (this.gone('caspar')) { this.close(''); return; } if (!this.n('caspar').errand?.there) yield this.go('caspar', STOOL, 1.3, false, 40); if (!this.gone('josie')) { yield this.say('caspar', null, 'Miss Tarr, I have left my other fork on the last piano. Would you?'); this.go('josie', ['Fair', 8, -46, 0], 1.4); } yield this.go('conrad', ['Fair', -1.5, -65.3, -2.6], 1.2, false, 40); this.face('caspar', 'conrad');
    yield* this.talkOver(['conrad', null, 'They say that this is the best one in the building. May I?'], ['caspar', null, 'You may, sir.']); this.n('conrad').gesture = 2; yield this.wait(2.4); if (this.gone('caspar')) { this.close(''); return; } yield* this.talkOver(['caspar', null, 'You take the F sharp with your thumb. I have only ever heard one man do that.'], ['conrad', null, 'Where was that?'], ['caspar', null, 'I do not remember.'], ['conrad', null, 'I think that you do. I think that you looked up.']); if (this.gone('caspar')) { this.close(''); return; }
    yield* this.murder('caspar', 'is found at the last piano, after a visit from', 'conrad'); const x = this.thing('paper'), got = x.holder === 'caspar'; if (got) { x.holder = 'conrad'; this.note('Conrad Vail has ' + x.what); } if (!this.gone('conrad')) yield this.say('conrad', null, got ? 'It was a little flat.' : 'Where is it? He had written it down. Where is it?'); this.close('nobody tunes the last piano'); this.flee('conrad', 1.9);
  }
  *_leaves() { this.need = ['caspar']; if (!this.gone('conrad')) this.go('conrad', ['Fair', -1.5, -65.3, -2.6], 1.2); yield this.say('caspar', null, 'Miss Tarr, we shall not be doing the last piano.'); this.flee('caspar', 2.1); this.people.caspar.free = true; yield this.wait(14); if (!this.gone('conrad')) yield this.say('conrad', null, 'He walked straight out. He did not touch a single chair.'); this.close('Caspar Wynn does not stay to tune the last piano'); }
  asks(p) {
    if (p.paid || !['asked', 'salon'].includes(this.stage)) return null; const t = this.tw;
    if (p.key === 'caspar' && t === 'robbed' && this.heard(LINING)) return { open: 'Who is it? You will have to tell me who it is.', options: [['The young lady is going to brush your coat. Look to your pockets.', '[WARN HIM · $400]', () => { p.paid = true; this.wary = true; this.pay(400, p.full); this.note('Caspar Wynn is told to look to his pockets'); return { say: 'Look to them? I am a blind man, my friend. ... Take this. I shall feel for them very carefully.' }; }]] };
    if (p.key === 'caspar' && t === 'plays' && this.heard(LOOKED)) return this.offer(p, 'Who is it? You will have to tell me who it is.', 'There is a man asking about you. He says that you looked up when a door opened.', 'WARN HIM', 700, ['leaves', '_leaves', 'Caspar Wynn is told who is asking for him'], 'A tall man? With a ring? ... Yes. I can see him from here. Take this, and do not look round.');
    if (p.key === 'conrad' && t !== 'plays' && this.heard(STEP)) return this.offer(p, 'I play a little. I am waiting for him to finish.', 'That tuner is no more blind than you are. He sees every step.', 'TELL HIM', 600, ['salon', '_plays', 'Conrad Vail is told that the tuner can see'], 'Is that so. ... Then he saw. Thank you. I believe I shall go in and try the piano.');
    return null;
  }
  words(p) { const x = this.thing('paper'); if (x.holder === 'you' && x.buyers.includes(p.key)) return p.sour ? null : this.bid(p, x, p.key === 'conrad' ? 2200 : 1900, p.key === 'conrad' ? 'You have been reading something. I wonder whether I might buy it from you before you finish.' : 'Is that the blind man’s hand? Then it is my brother’s paper.'); return super.words(p); }
  get missed() { return 'He was only tuning a piano.'; }
  get tells() { const t = this.tw, c = 'Dark glasses, and very clean boots'; return { caspar: { before: c, asked: c, salon: 'Turned his head before you spoke' }, josie: { before: t === 'sees' ? 'Rings that are not all the same size' : 'Leads him by the elbow, and watches his pocket', asked: t === 'sees' ? 'Rings that are not all the same size' : 'Leads him by the elbow, and watches his pocket', salon: t === 'sees' ? 'Rings that are not all the same size' : 'Watches his pocket' }, conrad: { before: 'A pianist’s hands. Keeps them out of sight', asked: 'A pianist’s hands. Keeps them out of sight', salon: 'A pianist’s hands. Keeps them out of sight' }, lenore: { before: 'In black, and it is new', asked: 'In black, and it is new', salon: 'In black, and it is new' } }; }
  get secrets() { const t = this.tw; return { ...(this.gone('caspar') ? {} : { caspar: [[STEP, 'You can see!', SAW], 'How long have you been able to see, Mr Wynn?', 600, 'Lower your voice. People will stop telling me things. Here.'] }), conrad: [['You take the F sharp with your thumb. I have only ever heard one man do that.', 'I think that you do. I think that you looked up.', LOOKED, 'Conrad Vail. ... He helped to carry the coffin.'], 'I know who takes the F sharp with his thumb.', 1100, 'Do you play? No? Then let us both forget it.'], ...(t === 'robbed' ? { josie: [[LINING, 'On the ninth of May I saw... Saw? The old devil. He saw!'], 'It is stealing, you know. Even from him.', 400, 'He was going to do worse with it. Here, and leave me be.'] } : {}) }; }
}

// ---------------------------------------------------------------------------------------------------- THE BUILDER'S BILL
//   sells   somebody else would like to know what is in that house
//   burns   if he is not to be paid for it, nobody shall have it
//   walled  there is a draught behind a panel, and would he see to it
//   wayin   he built himself a way in
const C2 = 'Castle2', C3 = 'Castle3', PANEL = 'Castle2.secret.panel', BOARD = [C3, 29.6, 605.4, Math.PI], CLOSET = [C2, 34.2, 613, Math.PI], STAIR = 'There is a stair in that house that is on one drawing only. I have the drawing.', CUPBOARD = 'It is a small cupboard, and he is a large man. But then, he built it himself.', SOONER = 'I would sooner burn it than see that house finished.';
class BuildersBill extends City {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'builder', { gideon: ['Gideon Stroud', false], enoch: ['Enoch Fairley', false], ...(shape.twist === 'sells' ? { harriet: ['Harriet Lowe', true] } : {}) }, [-112, 0]); if (this.short) return; this.open(); this.doors.set(PANEL, {});
    this.prize('plans', 'The only drawing of the hotel', 1500, 'gideon', this.tw === 'sells' ? ['harriet', 'enoch'] : ['enoch'], 1.3, 'the drawing of the hotel'); if (this.tw === 'sells') this.prize('fee', 'Sixteen hundred dollars, from an insurance company', 1600, 'harriet', [], 1, 'what Harriet Lowe brought'); if (this.tw === 'burns') this.prize('wages', 'The builder’s wages, eleven weeks late', 1600, 'enoch', [], 1, 'the money that was for the builder');
    if (this.tw === 'wayin') this.things.push({ id: 'rent', title: 'The Doctor’s rent money', what: 'the rent money', value: 1900, pays: 1, buyers: [], holder: 'wall', stage: 'kept', pick: 'A loose board · There is money behind it', spot: { deck: C3, x: 31, z: 614.6 } });
  }
  go(key, to, speed, crew, patience) { return super.go(key, to, speed, true, patience); }      // the one built the house and the other keeps it
  /** Whoever has seen the drawing knows where the panel is, and how it opens. */
  taken(x) { if (x.id === 'plans') this._shown('The drawing shows a stair behind a panel · Hotel, second floor'); }
  _shown(say) { if (this.E.shadow || this.L.run.hotelStair) return; this.L.run.hotelStair = true; const q = this.L.shipLoader.portalsById.get(PANEL); if (q) q.locked = false; this.E.step.toast(say); this.note('you know about the stair behind the panel'); }
  *play() {
    const tw = this.tw; this.need = ['gideon', 'enoch']; if (this.people.harriet) this.go('harriet', [C3, 28.2, 606, 1], 1.4, true, 120); yield* this.quarrel('gideon', 'enoch', this.meet, this.shape.start); this.stage = 'asked';
    yield* this.talkOver(['gideon', null, 'Eleven weeks, Mr Fairley. And four gangs of men, who were never told what the other three were building.'], ['enoch', null, 'The Doctor will pay when it is finished.'], ['gideon', null, 'It will never be finished. I begin to think that is the point of it.'], ['gideon', null, STAIR]); this.note('the builder of the hotel has not been paid');
    if (tw === 'walled') { yield this.go('enoch', [...this.meet[1], 0], 1.4); yield this.say('enoch', null, CUPBOARD); } if (tw === 'burns') { yield this.go('gideon', [...this.meet[1], 0], 1.4); yield this.say('gideon', null, SOONER); }
    this.stage = 'away'; if (tw === 'sells') yield* this._sells(); else if (tw === 'burns') yield* this._burns(); else if (tw === 'walled') yield* this._walled(); else yield* this._wayin();
  }
  *_sells() {
    this.need = ['gideon', 'harriet']; this.go('enoch', [...this.last2, 0], 1.3); yield this.all(this.go('gideon', BOARD, 1.7, true, 100), this.go('harriet', [C3, 28.2, 605.6, 1.6], 1.7, true, 100)); this.stage = 'board'; yield* this.talkOver(['harriet', null, 'I write insurance, Mr Stroud. I should like to know what it is that I have insured.'], ['gideon', null, 'Fifty-one doors that open on to brick. Two stairs that go nowhere. And one that goes somewhere, and is on nobody’s list.']); yield* this.hand('gideon', 'harriet', 'plans'); yield* this.hand('harriet', 'gideon', 'fee');
    if (this.has('plans', 'harriet')) yield* this.talkOver(['harriet', null, 'Why would anybody want a room with no window, and a lock on the outside?'], ['gideon', null, 'I asked him that. It was the last time that I was paid.']); else yield* this.talkOver(['harriet', null, 'And where is it?'], ['gideon', null, 'It was rolled up under my arm. It was under my arm!']); this.close(this.has('plans', 'harriet') ? 'the insurance company has the drawing' : 'the drawing of the hotel is lost'); this.flee('harriet', 1.8); this.flee('gideon', 1.8);
  }
  *_burns() {
    this.need = ['gideon']; yield this.go('gideon', BOARD, 1.7, true, 100); this.stage = 'board'; this.go('enoch', [C3, 26, 606.6, 1.8], 1.8, true, 60); yield* this.talkOver(['gideon', null, 'Eleven weeks. Four gangs. And one stair that I am ashamed of.']); this.n('gideon').gesture = 2; yield this.wait(3); const x = this.thing('plans'), got = x.holder === 'gideon'; if (got) { x.holder = 'ash'; x.stage = 'lost'; x.value = 0; this.note('the drawing of the hotel goes into the lamp'); }
    if (!this.gone('enoch')) { yield this.go('enoch', [C3, 27.6, 606, 1.8], 1.9, true, 30); yield* this.talkOver(['enoch', null, 'What is that you are burning?'], ['gideon', null, got ? 'Your hotel, Mr Fairley. He will have to remember where everything is.' : 'Yesterday’s newspaper. Somebody has had the drawing off me.'], ['enoch', null, 'I had the money here. I was going to give you the money!'], ['gideon', null, 'No. You were not.']); } this.close(got ? 'the only drawing of the hotel is ashes' : 'the builder has nothing to burn'); this.flee('gideon', 1.7);
  }
  *_walled() {
    yield* this.talkOver(['enoch', null, 'One thing, before you are paid. There is a draught behind the panel on the second floor.'], ['gideon', null, 'There cannot be. I hung that panel myself.']); yield this.all(this.go('gideon', [C2, 34.4, 609.9, 0], 1.7, true, 100), this.go('enoch', [C2, 32.8, 609.6, 0.8], 1.65, true, 100)); this.stage = 'panel';
    if (this.wise) { yield* this.talkOver(['enoch', null, 'After you, Mr Stroud.'], ['gideon', null, 'No, Mr Fairley. After you. I have been told that it is a small cupboard.'], ['enoch', null, 'I... The money is in my other coat.']); this.close('the builder does not look for the draught'); this.flee('enoch', 2.2); this.flee('gideon', 1.7); return; }
    if (this.has('plans', 'gideon')) { yield this.say('enoch', null, 'Give me the drawing to hold. You will want both your hands.'); yield* this.hand('gideon', 'enoch', 'plans'); } yield* this.through(PANEL, ['gideon', CLOSET]); this.n('enoch').gesture = 1.4; this.need = []; this.stage = 'walled'; this.note('Gideon Stroud is shut in behind his own panel'); yield* this.talkOver(['gideon', null, 'There is no draught in here. ... Mr Fairley? Mr Fairley!'], ['enoch', null, 'There. Now it is finished.']); this.people.enoch.free = true; this.flee('enoch', 1.6);
    yield this.at(Math.max(this.t + 30, 166)); if (this.gone('gideon')) { this.close(''); return; } this.stage = 'out'; yield this.say('gideon', null, 'I built it, Mr Fairley. Did you think that I would build it without a way out?'); yield* this.through(PANEL, ['gideon', [C2, 33.2, 609.8, 0]]); this.close('Gideon Stroud finds his own way out'); this.flee('gideon', 2.2);
  }
  *_wayin() {
    this.need = ['gideon']; this.go('enoch', [...this.last2, 0], 1.3); yield this.say('gideon', null, 'Then I shall let myself in, and see to it.'); yield this.go('gideon', [C2, 34.4, 609.9, 0], 1.75, true, 100); this.stage = 'panel'; yield this.say('gideon', null, 'Press on the third flower from the left. ... There she goes.'); yield* this.through(PANEL, ['gideon', CLOSET]); this.stage = 'inside'; yield this.go('gideon', [C3, 31.2, 613.8, 0.2], 1.4, true, 40); this.n('gideon').gesture = 1.8; yield this.wait(1.8);
    const x = this.thing('rent'), got = x.holder === 'hidden'; if (got) { x.holder = 'gideon'; this.note('Gideon Stroud has ' + x.what); } yield this.say('gideon', null, got ? 'Eleven weeks, at forty dollars. And interest. And the rest is for the stair.' : 'Empty. ... Somebody else knows about my stair.'); yield this.go('gideon', CLOSET, 1.5, true, 40); yield* this.through(PANEL, ['gideon', [C2, 33.2, 609.8, 0]]); this.close(got ? 'the builder has paid himself' : 'somebody has paid themselves before him'); this.flee('gideon', 2);
  }
  *_seized() { this.need = ['enoch']; yield this.go('enoch', this.n('gideon').deck === C3 ? [C3, 28.6, 606.4, 1.8] : [this.n('gideon').deck, this.n('gideon').pos.x + 1.1, this.n('gideon').pos.z, 0], 2, true, 60); if (!this.gone('gideon')) { yield* this.talkOver(['enoch', null, 'I will have the drawing, Mr Stroud. The Doctor owns what he has paid for.'], ['gideon', null, 'He has not paid for it!'], ['enoch', null, 'Then you will not want to discuss it with a judge.']); yield* this.hand('gideon', 'enoch', 'plans'); } this.close('the Doctor’s man has the drawing back'); this.flee('enoch', 1.8); }
  /** Nothing to find until there is somebody to have hidden it. */
  tick(dt) { super.tick(dt); const x = this.thing('rent'); if (x?.holder === 'wall' && this.stage !== 'before') x.holder = 'hidden'; }
  reach(p) {
    if (this.stage !== 'walled' || p.currentDeck !== C2 || flat(p.position, 34, 610.6) > 1.9 || this.gone('gideon')) return null;
    return { say: 'Feel for the catch · Somebody is behind the panel', hold: 5, go: () => { this.saved = true; this.need = []; this.know('gideon'); this.pay(900, 'Gideon Stroud'); this._shown('He shows you the stair behind the panel'); this.stage = 'out'; this.note('Gideon Stroud is let out'); this.cut('_freed'); } };
  }
  *_freed() { yield* this.through(PANEL, ['gideon', [C2, 33.2, 609.8, 0]], 1.8); yield this.say('gideon', null, 'I built that panel to keep people out. Take this. The stair goes up to his office, and you never heard it from me.'); this.close('Gideon Stroud is let out of his own cupboard'); this.flee('gideon', 2.3); }
  show(dt) { super.show(dt); const L = this.L, p = L.player; if (this.stage !== 'walled' || L.mode !== 'live' || p.currentDeck !== C2 || (this._knock = (this._knock || 0) - dt) > 0 || flat(p.position, 34, 611) > 14) return; this._knock = 10; this.E._caption(flat(p.position, 34, 611) < 4 ? 'Behind the wall' : 'Somewhere on this floor', flat(p.position, 34, 611) < 4 ? 'There is a catch. Third flower from the left. Can you hear me?' : 'Somebody is tapping, very patiently, on wood.', 4); }
  end() { super.end(); const q = this.L.shipLoader.portalsById.get(PANEL); if (q) q.locked = true; }
  asks(p) {
    if (p.paid || !['asked', 'away', 'board', 'panel'].includes(this.stage)) return null; const t = this.tw, knows = this.heard(STAIR);
    if (p.key === 'enoch' && t === 'sells' && knows) return this.offer(p, 'We have no rooms tonight. We have no rooms at all.', 'Your builder is showing the drawing to the insurance company.', 'TELL HIM', 600, ['seized', '_seized', 'Enoch Fairley is told about the insurance company'], 'To the... Where? Where is he? Take this. The Doctor will be very obliged to you.');
    if (p.key === 'gideon' && t === 'walled' && this.heard(CUPBOARD)) return { open: 'I build things. Ask me what. I could not tell you.', options: [['There is no draught. He means to shut you in behind your own panel.', '[WARN HIM · $500]', () => { p.paid = true; this.wise = true; this.pay(500, p.full); this.note('Gideon Stroud is warned about the draught'); return { say: 'Behind my... I wondered why he wanted the lock on that side. Take this. It is all that I have been paid.' }; }]] };
    if (p.key === 'gideon' && t === 'burns' && this.heard(SOONER) && this.has('plans', 'gideon')) return { open: 'I build things. Ask me what. I could not tell you.', options: [['Do not burn it. Somebody ought to know what is in that house.', '[ASK HIM FOR IT]', () => { p.paid = true; this.know('gideon'); const x = this.thing('plans'); this.take(x); this.L._awardHaul(x.value, '+$1,500 · ' + x.title); return { say: 'Somebody ought. ... Here. The stair is behind the panel, on the second floor. Do not go up it by yourself.' }; }]] };
    return null;
  }
  words(p) { const x = this.thing('plans'); if (x?.holder === 'you' && x.buyers.includes(p.key)) return p.sour ? null : x.buyers.length > 1 ? this.bid(p, x, p.key === 'harriet' ? 2000 : 1800, p.key === 'harriet' ? 'I write insurance. I believe that you have something I should have read a year ago.' : 'That belongs to the Doctor. I am sure that we can be sensible about it.') : this.sale(p, x, 'That belongs to the Doctor. I am sure that we can be sensible about it.'); return super.words(p); }
  get missed() { return 'It will never be finished now.'; }
  get tells() { const t = this.tw, g = { sells: 'A long roll under his arm, and a clean collar', burns: 'A long roll under his arm, and a box of matches', walled: 'A long roll under his arm, and a bad temper', wayin: 'Plaster on his sleeves, and a very small smile' }[t], e = { sells: 'Keys, and a list of excuses', burns: 'A fat envelope he has not mentioned', walled: 'Has counted the steps to the panel', wayin: 'Keys, and a list of excuses' }[t]; return { gideon: { before: g, asked: g, away: g, board: g, panel: g }, enoch: { before: e, asked: e, away: e, board: e, panel: e }, harriet: { before: 'Ink on one finger. Counts the doors', asked: 'Ink on one finger. Counts the doors', away: 'Ink on one finger. Counts the doors', board: 'Ink on one finger. Counts the doors' } }; }
  get secrets() { const t = this.tw; return { ...(t === 'walled' ? { enoch: [[CUPBOARD, 'There. Now it is finished.', 'There is no draught in here. ... Mr Fairley? Mr Fairley!'], 'I heard somebody tapping, Mr Fairley.', 1000, 'It is an old house. ... It is a new house. Take this.'] } : {}), ...(t === 'wayin' ? { gideon: [['Press on the third flower from the left. ... There she goes.', 'Eleven weeks, at forty dollars. And interest. And the rest is for the stair.'], 'The third flower from the left, I think?', 700, 'You have good eyes. Here is your share of the interest.'] } : {}), ...(t === 'burns' ? { enoch: [['I had the money here. I was going to give you the money!'], 'You had his wages in your pocket all the time.', 500, 'The Doctor told me to see whether he would forget. Here. Forget it for him.'] } : {}) }; }
}

// ---------------------------------------------------------------------------------------------------- A SHARE FOR THE CAPTAIN
//   collects  he collects it
//   sergeant  his sergeant has been doing sums
//   honest    there is one honest man in the Guard, and he can write
//   enough    forty stallholders have had enough
const DESK = ['Fair', -83.5, -10.9, 0], CHEAP = 'Fires are expensive, Mrs Oakes. A guard who looks the other way is cheap.', DATES = 'It is all written down. With the dates.', SUMS = 'Ten dollars a stall, and two hundred stalls. I was never any good at sums, until this week.';
class CaptainsShare extends City {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'share', { minnie: ['Minnie Oakes', true], meeks: ['Captain Roland Meeks', false], dill: ['Sergeant Ira Dill', false], ...(shape.twist === 'honest' ? { toby: ['Toby Rusk', false] } : {}) }, [-74, 6]); if (this.short) return;
    this.open(); this.prize('cut', 'Two hundred stalls, at ten dollars', 1800, 'minnie', [], 1, 'the captain’s cut'); this.prize('book', 'The captain’s little book', 300, 'meeks', ['minnie'], 3, 'a little black book');
  }
  go(key, to, speed, crew, patience) { return super.go(key, to, speed, true, patience); }      // they are the Guard, and she has been sent for
  get boss() { return this.has('cut', 'dill') || this.risen ? 'dill' : 'meeks'; }
  *play() {
    const tw = this.tw; this.need = ['minnie', 'meeks']; this.go('dill', ['Fair', -81.4, -9.4, -1.4], 1.3); yield* this.quarrel('minnie', 'meeks', this.meet, this.shape.start); this.stage = 'asked';
    yield* this.talkOver(['minnie', null, 'It was five dollars in May, Captain. Now it is ten.'], ['meeks', null, CHEAP], ['minnie', null, 'And if somebody cannot pay?'], ['meeks', null, 'Then I am afraid that he will have a fire. Bring it to headquarters, Mrs Oakes. All of it.']); this.note('the stallholders pay a captain of the Guard');
    if (tw === 'sergeant') { yield this.go('dill', [...this.meet[1], 0], 1.4); yield this.say('dill', null, SUMS); } if (tw === 'honest') { yield this.go('toby', [...this.meet[1], 0], 1.4); yield this.say('toby', null, DATES); }
    this.need = ['minnie', 'meeks']; if (this.people.toby) this.go('toby', ['Fair', -85.4, -7.2, 1.7], 1.5); this.go('dill', ['Fair', -81.4, -9.4, -1.4], 1.5); yield this.all(this.go('meeks', DESK, 1.5), this.go('minnie', ['Fair', -83.5, -7.1, Math.PI], 1.4)); this.stage = 'count'; yield* this._count();
  }
  *_count() {
    const tw = this.tw; if (tw === 'enough') { yield* this._enough(); return; }
    yield* this.talkOver(['meeks', null, 'On the table, if you please.']); const had = this.has('cut', 'minnie'); if (!had) { yield* this.talkOver(['minnie', null, 'It is gone. I had it under my shawl. It is gone!'], ['meeks', null, 'Then I am afraid that somebody will have a fire.']); this.close('there is nothing for the captain'); return; }
    yield* this.hand('minnie', 'meeks', 'cut'); if (tw === 'honest') { yield* this._honest(); return; } yield this.say('minnie', null, 'I hope that it chokes you.'); this.people.minnie.free = true; this.rest('minnie');
    if (tw === 'sergeant' && !this.gone('dill')) {
      this.need = ['meeks', 'dill']; yield this.go('dill', ['Fair', -82, -11, -1.5], 1, false, 8); yield* this.talkOver(['dill', null, 'That is a great deal for one man to carry, Captain.'], ['meeks', null, 'Are you threatening me, Ira?'], ['dill', null, 'I am relieving you, sir. The Commandant has your letter of resignation. I thought that it was very well written.']); yield* this.hand('meeks', 'dill', 'cut'); yield* this.hand('meeks', 'dill', 'book'); this.risen = true; yield this.say('dill', null, 'Tell them it will be twelve dollars, from Monday.'); this.close('the sergeant collects for himself now'); this.flee('meeks', 1.6); return;
    }
    yield* this.talkOver(['meeks', null, 'Two hundred. To the dollar. What honest people they are.']); this.close('Captain Meeks has his share');
  }
  *_enough() { yield* this.talkOver(['meeks', null, 'On the table, if you please.'], ['minnie', null, 'There are forty of us outside that door, Captain. Go and count them.'], ['meeks', null, 'Where is my money?'], ['minnie', null, 'It is their money. And I will have the little book as well.']); yield* this.hand('meeks', 'minnie', 'book'); if (!this.gone('dill')) yield this.say('dill', null, 'I never saw her come in, sir. I was looking the other way.'); this.close('the stallholders have had enough'); this.flee('meeks', 2); }
  *_honest() {
    this.need = ['meeks']; const who = this.people.toby && !this.gone('toby') ? 'toby' : 'dill'; if (this.gone(who)) { this.close(''); return; } yield this.go(who, ['Fair', -85.2, -10.6, 1.6], 1.3, false, 10); if (who === 'toby') yield* this.talkOver(['toby', null, 'I have written it all down, sir. With the dates.'], ['meeks', null, 'And who have you given it to?'], ['toby', null, 'To the Commandant, sir. This morning. They are outside.']); else yield* this.talkOver(['dill', null, 'I am sorry, sir. Somebody has been to the Commandant. They are outside.'], ['meeks', null, 'Who has?'], ['dill', null, 'They did not leave a name.']);
    const x = this.thing('cut'); if (x.holder === 'meeks') this.seized(x, 'it is evidence'); yield* this.hand('meeks', who, 'book'); if (!this.gone('meeks')) yield this.say('meeks', null, 'Ten dollars. It was only ever ten dollars.'); this.close('Captain Meeks is relieved of his command'); this.people.meeks.leave = 250;
  }
  *_ready() { this.need = ['meeks']; if (this.has('cut', 'minnie') && !this.gone('minnie')) { yield this.all(this.go('meeks', [...this.meet[1], 0], 1.5, false, 30), this.go('minnie', [this.meet[1][0], this.meet[1][1] + 1.1, this.meet[1][2], -1.5], 1.5, false, 30)); yield* this.talkOver(['meeks', null, 'We shall do it out here tonight, Mrs Oakes. In the fresh air.']); yield* this.hand('minnie', 'meeks', 'cut'); } this.close('Captain Meeks does not go near headquarters'); this.flee('meeks', 1.7); }
  /** From here on the Guard has other things to look at (Heat.js). */
  _square(p) { this.L.run.squared = true; if (this.L.heat?.chase?.n?.role === 'guard') this.L.heat._release(); this.L.heat.forget(); this.note(p.full + ' tells the Guard to look the other way'); this.L.hud?.showToast?.('The Columbian Guard will look the other way tonight · Officers and other people still have eyes'); }
  asks(p) {
    const book = this.thing('book'); if (['meeks', 'dill'].includes(p.key) && p.key === this.boss && book.holder === 'you') return { open: 'Headquarters is closed to the public. ... Where did you get that?', options: [['It makes good reading. I should like your guards to look the other way tonight.', '[GIVE IT BACK · THE GUARD LOOKS AWAY]', () => { this.know(p.key); this.L._awardHaul(-book.value, 'The little book goes back'); book.holder = p.key; book.stage = 'kept'; p.guard = Infinity; this._square(p); return { say: 'Do you know, I believe that they have all got something in their eyes. Good evening.' }; }]] };
    if (p.paid || !['asked', 'count'].includes(this.stage)) return null;
    if (p.key === 'meeks' && this.tw === 'honest' && this.stage === 'asked' && this.heard(DATES)) return { open: 'The Guard is here to protect you. Move along.', options: [['One of your men has written it all down. They will be waiting for you at headquarters.', '[WARN HIM · THE GUARD LOOKS AWAY]', () => { p.paid = true; this._square(p); this.turn('asked', '_ready', 'Captain Meeks is warned about an honest man'); return { say: 'Rusk. It would be Rusk. ... I shall not forget this. None of my men will so much as look at you tonight.' }; }]] };
    if (p.key === 'dill' && ['collects', 'sergeant'].includes(this.tw) && this.heard(CHEAP)) return { open: 'Move along, please.', options: [['Somebody ought to tell the Commandant what your captain does on Saturdays.', '[TALK TO HIM · $350]', () => { p.paid = true; this.pay(350, p.full); this.tw = 'honest'; this.note('Sergeant Dill is asked to tell the Commandant'); return { say: 'Somebody ought. ... And then there would be a vacancy. Here. I shall go and see him now.' }; }]] };
    return null;
  }
  words(p) { const b = this.thing('book'); if (p.key === this.boss && b.holder === 'you') { const a = this.asks(p); return { who: p.full, open: { text: a.open }, options: a.options.map(([text, tag, go]) => ({ text, tag, go })) }; } if (p.key === 'minnie' && b.holder === 'you') return this.sale(p, b, 'Is that his book? With all our names in it? The forty of us would pay for that.'); return super.words(p); }
  get missed() { return 'Somebody will have to tell the stalls.'; }
  get tells() { const t = this.tw, m = 'Guard’s boots, and a gentleman’s coat'; return { minnie: { before: t === 'enough' ? 'Not afraid of him at all' : 'Something heavy under her shawl', asked: t === 'enough' ? 'Not afraid of him at all' : 'Something heavy under her shawl', count: t === 'enough' ? 'Not afraid of him at all' : 'Something heavy under her shawl' }, meeks: { before: m, asked: m, count: 'A little black book in his breast pocket' }, dill: { before: t === 'sergeant' ? 'Counting on his fingers' : 'Looks at the floor', asked: t === 'sergeant' ? 'Counting on his fingers' : 'Looks at the floor', count: t === 'sergeant' ? 'Counting on his fingers' : 'Looks at the floor' }, toby: { before: 'A pencil behind his ear', asked: 'A pencil behind his ear', count: 'A pencil behind his ear' } }; }
  get secrets() { const t = this.tw; return { ...(t === 'collects' ? { meeks: [[CHEAP, 'Then I am afraid that he will have a fire. Bring it to headquarters, Mrs Oakes. All of it.', 'Two hundred. To the dollar. What honest people they are.'], 'Ten dollars a stall, I believe, Captain?', 1000, 'And one for you. You see how easy it is? Good evening.'] } : {}), ...(t === 'sergeant' ? { dill: [[SUMS, 'Tell them it will be twelve dollars, from Monday.'], 'Who wrote the captain’s resignation, Sergeant?', 900, 'I have always had a neat hand. Here.'] } : {}) }; }
}

export const POOL = [
  { id: 'cheese', S: Cheddar, timed: true, late: [88, 98], twist: ['finds', 'out', 'wrong', 'maker'] },
  { id: 'tuner', S: BlindTuner, timed: true, late: [84, 94], twist: ['robbed', 'sees', 'witness', 'plays'] },
  { id: 'builder', S: BuildersBill, timed: true, late: [76, 86], twist: ['sells', 'burns', 'walled', 'wayin'] },
  { id: 'share', S: CaptainsShare, timed: true, late: [86, 96], twist: ['collects', 'sergeant', 'honest', 'enough'] },
];
export const TALK = {
  cheese: { when: ['asked', 'dig'], row: ['Have you seen the cheese? It weighs eleven tons, and people keep putting their hands in it.', ['Whatever for?', 'I took it for hunger. But they put their hands in, and they do not eat what comes out.'], ['Who looks after it?', 'A Mr Cobb. He counts the holes every evening.'], ['What does it smell of?', 'Money, a man told me. I thought that was an odd thing to say about a cheese.']] },
  tuner: { when: ['asked', 'salon'], row: ['There is a blind man tuning the pianos in the Manufactures Building. He is a marvel.', ['How does he find his way?', 'A young woman leads him. Though I did see him walk round a bucket.'], ['Is he any good?', 'They say he hears everything. People say anything at all in front of him.'], ['Who is the young woman?', 'I do not know. She has a great many rings.']] },
  builder: { when: ['asked', 'away'], row: ['There is a man by the railway telling everybody that he has not been paid for a hotel.', ['Which hotel?', 'The one across the street, in Englewood. He says that he could not find his way round it himself.'], ['What does he want?', 'Forty dollars a week. And somebody to ask him what he built.'], ['Is it a good hotel?', 'I stayed one night. I counted my door three times.']] },
  share: { when: ['asked', 'count'], row: ['The woman at the popcorn stall was in tears. She says that she has to pay for fires.', ['To put them out?', 'To not have them.'], ['Pay whom?', 'She looked at a guard, and then she said that she had not said anything.'], ['How much?', 'Ten dollars. It was five in May.']] },
};
