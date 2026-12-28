// Borrowed Time · four stories about money: THE LONG GAME, THE RED ROOM LEDGER, THE FORGER'S TABLE, A SEAT FOR SALE. No recordings yet: captions only.
import { Affair } from './Affair.js?v=20261223-wheel1';

//   Rex Dalby and Constance Fell have been letting Edgar Pym win since Southampton.
//   fleeced  he loses the lot, and thanks them
//   watched  Pym is a detective, and has been letting them let him
//   double   Constance has a boat to catch, and Rex has a roll of newspaper
//   ruined   Pym does not take it well
export class LongGame extends Affair {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'long', { rex: ['Rex Dalby', false], connie: ['Constance Fell', true], pym: ['Edgar Pym', false] });
    if (this.short) return; this.open(shape.place); this.prize('roll', 'Edgar Pym’s bank roll', 1700, 'pym', [], 1, 'Edgar Pym’s bank roll');
  }
  *play() {
    const tw = this.shape.twist; this.need = ['rex', 'connie'];
    this.go('pym', [...this.next2, 0]);
    yield* this.quarrel('connie', 'rex', this.meet, this.shape.start);
    yield* this.talkOver(['connie', null, 'He has won eleven times. Nobody wins eleven times.'], ['rex', null, 'That is why he will put down everything on the twelfth.']);
    this.need = ['rex', 'pym']; this.stage = 'game'; this.aside('connie');
    yield this.gather(this.next2, 'rex', 'pym');
    yield* this.talkOver(['pym', null, 'I feel I am taking advantage of you, Mr Dalby.'], ['rex', null, 'One more hand. All of it, and then I shall go to bed.']);
    this.n('rex').gesture = this.n('pym').gesture = 1.6; yield this.wait(5);
    if (tw === 'watched') { yield* this._watched(); return; }
    yield* this.hand('pym', 'rex', 'roll');
    yield* this.talkOver(['pym', null, 'Well. That was my sister’s house.'], ['rex', null, 'You played it beautifully.']);
    if (tw === 'ruined') {
      yield this.wait(6); yield this.say('pym', null, 'That card was in the last hand. I had it in the last hand.');
      yield* this.murder('rex', 'is killed by', 'pym'); this.close('Edgar Pym leaves his money where it fell'); return;
    }
    this.rest('pym'); this.need = ['rex']; this.stage = 'share';
    yield this.gather(this.last2, 'connie', 'rex');
    if (tw === 'double') {
      yield* this.hand('rex', 'connie', 'roll'); yield* this.talkOver(['connie', null, 'Half for you. Do not count it here.'], ['rex', null, 'Connie. This is the shipping news.']);
      this.close('Constance Fell has the money, and Rex Dalby has a newspaper', 'rex'); return;
    }
    yield* this.talkOver(['connie', null, 'Did he thank you?'], ['rex', null, 'They always thank me.']); this.close('Edgar Pym never knows');
  }
  *_watched() {
    this.prize('bank', 'The sharps’ whole season', 1300, 'rex', [], 1, 'the sharps’ whole season');
    yield* this.talkOver(['pym', null, 'Two kings of clubs. I wondered when you would get to that.'], ['rex', null, 'You are no more a grocer than I am.'], ['pym', null, 'I am a detective, Mr Dalby. I shall have everything you took from the others.']);
    yield* this.hand('rex', 'pym', 'bank'); this.close('Edgar Pym was watching them all along', 'rex', 'connie');
  }
  get tells() { return { rex: { before: 'Never looks at the cards he is holding', game: 'One cuff is stiffer than the other' }, connie: { before: 'Has counted everybody in the room', game: 'Knows what is in his hand from there' }, pym: { before: this.shape.twist === 'watched' ? 'Loses like a man with a notebook' : 'Pleased with himself', game: this.shape.twist === 'ruined' ? 'Has stopped blinking' : '' } }; }
  get secrets() { return { rex: [['That is why he will put down everything on the twelfth.', 'They always thank me.'], 'I know how the twelfth hand was dealt.', 600, 'Everybody wants a cut. Here is yours.'], connie: [['Half for you. Do not count it here.'], 'I know what was in the half you gave him.', 650, 'Then you will understand why I am in a hurry.'] }; }
  asks(p) {
    if (p.key === 'pym' && ['before', 'game'].includes(this.stage) && this.heard('That is why he will put down everything on the twelfth.')) return { open: 'I am having the luck of my life.', options: [['They are letting you win. Get up from that table.', '[WARN HIM · $350]', () => { this.pay(350, 'Edgar Pym'); this.turn('spoiled', '_warned', 'Edgar Pym is warned'); return { say: { text: 'I thought it was my face. People have always told me I have a face for it.' } }; }]] };
    if (p.key === 'rex' && this.stage === 'game' && !p.cut && this.heard('He has won eleven times. Nobody wins eleven times.')) return { open: 'We are in the middle of a hand.', options: [['The twelfth. I would like to be paid not to cough.', '[$300 NOT TO WARN HIM]', () => { p.cut = p.paid = true; this.pay(300, 'Rex Dalby'); return { say: { text: 'Smoother than most. There.' } }; }]] };
    return null;
  }
  *_warned() { yield this.say('rex', null, 'Going so soon?'); this.close('Edgar Pym keeps his money'); }
}

//   Mortimer Gale runs the room with the password, and writes down who loses what. Dolly Keane has carried the book out under her apron.
//   sold    Sir Alfred Tarrant buys his own page, and has to buy the rest with it
//   copied  what she sold was the washing list. Gale still has the real one
//   caught  Gale finds her first
//   sea     Tarrant does not want to read it. He wants it over the side
//   Whoever holds the book has read the word that opens the door.
export class RoomLedger extends Affair {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'ledger', { gale: ['Mortimer Gale', false], dolly: ['Dolly Keane', true], tarrant: ['Sir Alfred Tarrant', false] });
    if (this.short) return; this.open(shape.place, shape.twist === 'sea'); this.prize('names', 'The Red Room’s ledger', 1500, shape.twist === 'copied' ? 'gale' : 'dolly', ['gale', 'tarrant'], 1.6, 'the Red Room’s ledger');
  }
  *play() {
    const tw = this.shape.twist; this.need = ['dolly', 'tarrant']; this.aside('gale');
    yield* this.quarrel('tarrant', 'dolly', this.meet, this.shape.start);
    yield* this.talkOver(['dolly', null, 'It has every name that ever came through that door. And what they lost.'], ['tarrant', null, 'Mine is on one page. I will pay you for one page.'], ['dolly', null, 'It does not come in pages.']);
    this.prize('purse', 'Sir Alfred’s purse', 900, 'tarrant', [], 1, 'Sir Alfred’s purse');
    if (tw === 'caught') {
      this.stage = 'hunted'; this.aside('tarrant'); this.need = ['dolly', 'gale'];
      yield this.gather(this.next2, 'dolly', 'gale'); yield* this.talkOver(['gale', null, 'You have something of mine under that apron.'], ['dolly', null, 'I only wanted enough to stop working for you.']);
      yield* this.murder('dolly', 'is killed by', 'gale'); const x = this.thing('names'); if (x.holder === 'dolly') { x.holder = 'gale'; x.buyers = ['tarrant']; }
      this.close('Mortimer Gale has his ledger back'); return;
    }
    this.stage = 'sale'; yield this.gather(this.next2, 'dolly', 'tarrant');
    yield* this.hand('tarrant', 'dolly', 'purse'); if (tw !== 'copied') yield* this.hand('dolly', 'tarrant', 'names');
    if (tw === 'copied') { yield* this.talkOver(['tarrant', null, 'This is a list of tablecloths.'], ['dolly', null, 'Then he has changed the books over. He knew.']); yield* this._told(); return; }
    if (tw === 'sea') {
      yield this.say('tarrant', null, 'Thirty-one judges. I should like to see it float.'); this.need = ['tarrant']; this.rest('dolly'); this.stage = 'rail'; yield this.go('tarrant', [...this.rail.slice(0, 3), -Math.PI / 2]); yield this.wait(6);
      const x = this.thing('names'); if (x.holder === 'tarrant' && !this.gone('tarrant')) { this.n('tarrant').gesture = 1.4; x.holder = 'sea'; x.stage = 'lost'; x.value = 0; this.note('the ledger goes over the side'); }
      yield this.say('tarrant', null, 'There goes the bench of England.'); this.close('Sir Alfred Tarrant is nobody’s customer'); return;
    }
    yield this.say('tarrant', null, 'My own brother is in here.'); this.close('Sir Alfred Tarrant has everybody’s page');
  }
  *_told() { this.rest('dolly', 'tarrant'); if (!this.gone('gale')) yield this.say('gale', null, 'I always keep two. One for the thieves.'); this.close('Mortimer Gale still has the ledger'); }
  taken(x) { const O = this.L.oneGlass; if (x.id === 'names' && O?.word && !O.knowsWord) O._learn('The ledger'); }
  get tells() { return { dolly: { before: 'Walking as though something might fall out', sale: 'Has the look of somebody who has already packed' }, tarrant: { before: 'Would rather not be recognised', sale: 'Has torn off his signet ring' }, gale: { before: 'Knows everybody, and greets nobody', hunted: 'Looking for somebody small' } }; }
  get secrets() { return { tarrant: [['Mine is on one page. I will pay you for one page.', 'My own brother is in here.', 'Thirty-one judges. I should like to see it float.'], 'I know which page you wanted.', 800, 'I had hoped to have finished paying for that.'], gale: [['I always keep two. One for the thieves.', 'You have something of mine under that apron.'], 'I know about your book.', 600] }; }
  asks(p) {
    if (p.key === 'gale' && !['done', 'spoiled'].includes(this.stage) && this.shape.twist !== 'copied' && this.heard('It has every name that ever came through that door. And what they lost.')) return { open: 'We are closed.', options: [['A girl is selling your book. She has it under her apron.', '[TELL HIM · $400 AND THE WORD]', () => { this.pay(400, 'Mortimer Gale'); const O = this.L.oneGlass; if (O?.word && !O.knowsWord) O._learn('Mortimer Gale'); this.turn('hunted', '_sent', 'Mortimer Gale is told'); return { say: { text: 'Then you had better come and see us. I will tell you what to say at the door.' } }; }]] };
    if (p.key === 'dolly' && ['before', 'sale'].includes(this.stage) && this.shape.twist === 'caught') return { open: 'I am not serving, sir.', options: [['Gale has missed the book. Get off this deck.', '[WARN HER · $200]', () => { this.pay(200, 'Dolly Keane'); this.turn('spoiled', '_away', 'Dolly Keane is warned'); return { say: { text: 'Oh, God. Which way did he go?' } }; }]] };
    return null;
  }
  *_sent() { yield this.go('gale', [this.n('dolly').deck, this.n('dolly').pos.x + 1, this.n('dolly').pos.z, null], 2); const x = this.thing('names'); if (x.holder === 'dolly' && !this.gone('dolly') && !this.gone('gale')) { yield this.say('gale', null, 'I will have that back, Dolly. And your apron.'); yield* this.hand('dolly', 'gale', 'names'); } this.close('Mortimer Gale has his ledger back', 'dolly'); }
  *_away() { yield this.say('dolly', null, 'I shall be in the first boat with room in it.'); this.close('Dolly Keane keeps the ledger'); }
}

//   Ambrose Lindt makes paper that is better than the real thing. Irene Castle has ordered bonds. Noel Burrage wants to know who is making them.
//   sold    she gets away with them
//   real    these ones are genuine. He has forged them back into copies, and kept the originals
//   police  it is Irene who has the warrant card
//   ink     Lindt would rather Burrage did not finish his report
export class ForgersTable extends Affair {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'forger', { lindt: ['Ambrose Lindt', false], irene: ['Irene Castle', true], burrage: ['Noel Burrage', false] });
    if (this.short) return; this.open(shape.place); this.prize('bonds', 'A case of railway bonds', 1600, 'lindt', ['irene', 'burrage'], 1.4);
  }
  *play() {
    const tw = this.shape.twist; this.need = ['lindt', 'irene']; this.aside('burrage');
    yield* this.quarrel('irene', 'lindt', this.meet, this.shape.start);
    yield* this.talkOver(['lindt', null, 'They need another hour. The ink has to look as though it has been worried about.'], ['irene', null, 'There is a man aboard asking who made the last ones.']);
    if (tw === 'ink') {
      this.need = ['lindt', 'burrage']; this.stage = 'asked'; this.aside('irene'); yield this.gather(this.next2, 'burrage', 'lindt');
      yield* this.talkOver(['burrage', null, 'You sign your sevens, Mr Lindt. All of them. I have the whole set.'], ['lindt', null, 'Nobody has ever noticed that. I am almost sorry.']);
      yield* this.murder('burrage', 'is killed by', 'lindt'); this.close('Noel Burrage does not finish his report'); return;
    }
    this.stage = 'drying'; this.go('irene', [...this.next2, 0]); yield this.aside('lindt'); yield this.wait(12);
    this.stage = 'sale'; this.prize('fee', 'The forger’s fee', 700, 'irene', [], 1, 'the forger’s fee');
    yield this.gather(this.next2, 'lindt', 'irene');
    if (tw === 'police') {
      yield* this.talkOver(['irene', null, 'Hold them up to the light for me. Thank you. That is what I shall say in court.'], ['lindt', null, 'You have been very convincing.'], ['irene', null, 'So have you.']);
      yield* this.hand('lindt', 'irene', 'bonds'); this.close('Irene Castle was a detective', 'lindt'); return;
    }
    yield* this.hand('irene', 'lindt', 'fee');
    if (tw === 'real') {
      yield* this.talkOver(['irene', null, 'These are the best you have done.'], ['lindt', null, 'They ought to be. I had the real ones to copy from.']);
      this.close('Ambrose Lindt keeps the genuine ones'); return;
    }
    yield* this.hand('lindt', 'irene', 'bonds'); yield this.say('irene', null, 'Nobody will look twice at these.'); this.close('Irene Castle has the bonds');
  }
  get tells() { return { lindt: { before: 'Ink under one thumbnail', drying: 'Keeps blowing on his fingers' }, irene: { before: this.shape.twist === 'police' ? 'Writes things down when nobody is looking' : 'Travelling with a great deal of luggage' }, burrage: { before: 'Holds his banknotes up to the light' } }; }
  get secrets() { return { lindt: [['They need another hour. The ink has to look as though it has been worried about.', 'They ought to be. I had the real ones to copy from.', 'Nobody has ever noticed that. I am almost sorry.'], 'I have seen your handwriting. All of it.', 700], irene: [['Nobody will look twice at these.'], 'I looked twice.', 600] }; }
  asks(p) {
    if (['done', 'spoiled'].includes(this.stage)) return null;
    if (p.key === 'lindt' && !p.made && !this.L.run.halfSeat && this.heard('They need another hour. The ink has to look as though it has been worried about.')) return { open: 'I am a stamp collector.', options: [['Then collect me a seat in a boat. Something an officer would believe.', '[A SEAT AT HALF PRICE]', () => { p.made = true; this.L.run.halfSeat = true; return { say: { text: 'Give me your name. No. Give me a better one.' }, toast: 'A seat in the lifeboats will cost you half' }; }]] };
    if (p.key === 'burrage' && this.shape.twist !== 'ink' && this.heard('There is a man aboard asking who made the last ones.')) return { open: 'I buy curiosities. Paper, mostly.', options: [['The man you want has ink under his thumbnail.', '[TELL HIM · $450]', () => { this.pay(450, 'Noel Burrage'); this.turn('asked', '_told', 'Noel Burrage is told'); return { say: { text: 'Has he. After nine years, a thumbnail.' } }; }]] };
    return null;
  }
  *_told() { yield this.gather(this.next2, 'lindt', 'burrage'); yield this.say('burrage', null, 'Mr Lindt. I am a great admirer of your work.'); yield* this.hand('lindt', 'burrage', 'bonds'); this.close('Noel Burrage has his forger', 'lindt'); }
}

//   There is one seat more in the boats than anybody has been told, and Mr Stroud has written it on a card.
//   rich    Cornelius Webb buys it
//   widow   Mrs Lorne has nothing to buy it with, and gets it
//   fake    there is no seat. There is only a card
//   fight   Webb is not used to being refused
//   Whoever holds the card pays an officer half.
export class SeatForSale extends Affair {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'seat', { stroud: ['Leonard Stroud', false], webb: ['Cornelius Webb', false], lorne: ['Agatha Lorne', true] });
    if (this.short) return; this.open(shape.place); this.prize('card', 'A boat card, signed', 1000, 'stroud', ['webb', 'lorne'], 1.7); if (shape.twist !== 'widow') this.prize('gold', 'Cornelius Webb’s gold', 1500, 'webb', [], 1, 'Cornelius Webb’s gold');
  }
  *play() {
    const tw = this.shape.twist, rich = tw !== 'widow'; this.need = ['stroud', rich ? 'webb' : 'lorne']; this.aside(rich ? 'lorne' : 'webb');
    yield* this.quarrel(rich ? 'webb' : 'lorne', 'stroud', this.meet, this.shape.start);
    this.stage = 'price';
    if (!rich) {
      yield* this.talkOver(['stroud', null, 'One place. There is a man who will give me fifteen hundred for it.'], ['lorne', null, 'I have eleven dollars, and a very good umbrella.']);
      yield this.gather(this.next2, 'stroud', 'lorne'); yield this.wait(4); yield* this._given(); return;
    }
    yield* this.talkOver(['stroud', null, 'One place, on a card, with my name on it. They will not turn it away.'], ['webb', null, 'I have never in my life paid for one of anything.'], ['stroud', null, 'Then think it over. There is a widow as well.']);
    yield this.gather(this.next2, 'stroud', 'webb');
    if (tw === 'fight') {
      yield* this.talkOver(['stroud', null, 'I have changed my mind. My sister is aboard.'], ['webb', null, 'I do not care who is aboard.']); yield* this.murder('stroud', 'is killed by', 'webb');
      const x = this.thing('card'); if (x.holder === 'stroud' && !this.gone('webb')) { x.holder = 'webb'; this.note('Cornelius Webb has the boat card'); } this.close('Cornelius Webb takes his seat'); return;
    }
    yield* this.hand('webb', 'stroud', 'gold'); yield* this.hand('stroud', 'webb', 'card');
    if (tw === 'fake') { const x = this.thing('card'); x.value = Math.min(x.value, 100); yield* this.talkOver(['webb', null, 'Which boat?'], ['stroud', null, 'Any of them. Show it to anybody. They will laugh for a week.']); this.close('Leonard Stroud is rich, and Cornelius Webb has a card', 'webb'); return; }
    yield* this.talkOver(['webb', null, 'And the widow?'], ['stroud', null, 'She has a very good umbrella.']); this.close('Cornelius Webb has bought his seat', 'lorne');
  }
  *_given() { yield* this.hand('stroud', 'lorne', 'card'); yield* this.talkOver(['stroud', null, 'Take it before I turn back into myself.'], ['lorne', null, 'You had better have the umbrella.']); this.close('Agatha Lorne is given her seat', 'webb'); }
  taken(x) { if (x.id === 'card' && this.shape.twist !== 'fake' && !this.L.run.halfSeat) { this.L.run.halfSeat = true; this.E.step.toast('A signed boat card · A seat in the lifeboats will cost you half'); } }
  sold(x) { if (x.id === 'card' && this.shape.twist !== 'fake') this.L.run.halfSeat = false; }
  get tells() { return { stroud: { before: 'Has written the same thing on six cards', price: this.shape.twist === 'fake' ? 'Those buttons are not from this line' : 'Counting the boats, and then the people' }, webb: { before: 'Heavier on one side than the other', price: this.shape.twist === 'fight' ? 'Has not unclenched his hand' : '' }, lorne: { before: 'Carrying an umbrella, indoors' } }; }
  get secrets() { return { stroud: [['One place, on a card, with my name on it. They will not turn it away.', 'One place. There is a man who will give me fifteen hundred for it.', 'Any of them. Show it to anybody. They will laugh for a week.'], 'I heard what you are selling, and to whom.', 650], webb: [['And the widow?', 'I do not care who is aboard.'], 'I heard about the widow.', 700, 'I should have bought two.'] }; }
  asks(p) {
    if (p.key === 'stroud' && this.stage === 'price' && this.shape.twist !== 'fake') return { open: 'If it is about a boat, there are drills on Sunday.', options: [['Give it to the widow. I will see that nobody hears you were selling.', this.shape.twist === 'widow' ? '[TALK HIM ROUND]' : '[SPOIL THE SALE]', () => { this.turn('given', '_widow', 'Leonard Stroud is talked round'); return { say: { text: 'You have a way of putting things that makes a man feel watched.' } }; }]] };
    if (p.key === 'webb' && this.stage === 'price' && this.shape.twist === 'fake' && this.people.stroud.studied) return { open: 'I am waiting for a man about a boat.', options: [['He is no officer. Look at his buttons.', '[WARN HIM · $450]', () => { this.pay(450, 'Cornelius Webb'); this.turn('spoiled', '_seen', 'Cornelius Webb is warned'); return { say: { text: 'I own the company that makes those buttons.' } }; }]] };
    return null;
  }
  *_widow() { yield this.gather(this.last2, 'stroud', 'lorne'); yield* this._given(); }
  *_seen() { yield this.say('stroud', null, 'Then I shall wish you good evening, sir.'); this.close('Cornelius Webb keeps his gold'); }
}
