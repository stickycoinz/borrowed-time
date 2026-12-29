// Borrowed Time · THE FAIR, STORIES FIVE TO EIGHT. Each runs by itself and ends one of four ways, unless you do something about it.
//
//   lamp     Bottled Lightning      A woman has put a night of electric light into a box, and two people want it.
//   maze     The Wrong Reflection   A man follows his wife into the mirrors.
//   clock    The Clock Ran Slow     A glass bell comes off a gold watch once an evening, to the minute.
//   balloon  The Balloon Goes Up    Somebody has paid the aeronaut to cut his rope.
import { City, flat } from './FairCity.js?v=20261223-wheel1';
import { DARK } from './FairPlay.js?v=20261223-wheel1';
import { watch } from './FairNight.js?v=20261223-wheel1';
import { lightBox, prizeWatch } from './FairThings.js?v=20261223-wheel1';

// ---------------------------------------------------------------------------------------------------- BOTTLED LIGHTNING
//   sells   the drawings go to Berlin
//   steals  her partner walks off with them while the lamp is out
//   fake    there is a wire, and it goes into the wall
//   dead    her partner touches the wrong end of it, and it is no accident
const TABLE = [-90, 1.1, -50], ROUND = { ada: [-91.5, -49], leon: [-88.5, -49.1], crosby: [-90.9, -47.7], helga: [-89.2, -47.6] };
class BottledLightning extends City {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'lamp', { ada: ['Ada Voss', true], leon: ['Leon Marsh', false], crosby: ['Warren Crosby', false], helga: ['Helga Brandt', true] }, [-82, -30]); if (this.short) return;
    this.open(); const fake = this.tw === 'fake'; this.lit = 0;
    this.prize('drawings', fake ? 'Drawings of a lamp that does not work' : 'Drawings of the storage lamp', fake ? 60 : 1300, 'ada', ['crosby', 'helga'], 1.6, 'the roll of drawings'); this.prize('price', 'Three thousand marks in an envelope', 800, 'helga', [], 1, 'the envelope from Berlin');
  }
  begin() { super.begin(); if (!this.E.shadow) this.box = this.prop(lightBox(), ...TABLE); }
  show(dt) { super.show(dt); const to = this.lit && !this.L.shipLoader.powerOff ? 1 : 0, was = this._glow || 0; if (this.box && was !== to) { this._glow = was + Math.sign(to - was) * Math.min(Math.abs(to - was), dt * 3); this.box.userData.lit(this._glow); } }
  _round(...keys) { const y = 0, M = this.L.npcManager; return this.all(...keys.map((k) => { const [x, z] = M._nearestFree(ROUND[k][0], y, ROUND[k][1]); return this.go(k, ['Fair', x, z, Math.atan2(TABLE[0] - x, TABLE[2] - z)], 1.45, false, 45); })); }
  *play() {
    const tw = this.tw; this.need = ['ada', 'leon']; this.go('crosby', [...this.last2, 0.5], 1.5); this.go('helga', ['Fair', -84.6, -46, -1.2], 1.4); yield* this.quarrel('ada', 'leon', this.meet, this.shape.start); this.stage = 'asked';
    yield* this.talkOver(['ada', null, 'Half of it is mine, Leon. All you ever did was carry the wire.'], ['leon', null, 'I carried it for six years, and I paid for it.'], ['ada', null, 'Then we sell it tonight, and we are quits. By the big dynamo, in the Electricity Building.']); this.note('Ada Voss means to sell her lamp tonight');
    if (tw === 'fake') yield* this.talkOver(['leon', null, 'And if one of them looks behind it?'], ['ada', null, 'Nobody ever looks behind it. Five cities, Leon.']);
    if (tw === 'steals') { this.go('ada', ['Fair', ...ROUND.ada, 0]); yield this.gather(this.meet[1], 'leon', 'crosby'); yield* this.talkOver(['leon', null, 'Let her talk. When the lamp goes out, the drawings will be under my coat.'], ['crosby', null, 'It would have been two thousand for her. For you, it is one.']); }
    if (tw === 'dead') { this.go('leon', ['Fair', ...ROUND.leon, 0]); yield this.gather(this.meet[1], 'ada', 'crosby'); yield* this.talkOver(['crosby', null, 'And your partner? His name is on the patent.'], ['ada', null, 'Accidents happen around electricity, Mr Crosby. It is so very new.']); }
    this.need = ['ada', 'leon', 'crosby', 'helga']; this.stage = 'show'; yield this._round('ada', 'leon', 'crosby', 'helga'); yield* this._show();
  }
  *_show() {
    const tw = this.tw, d = this.thing('drawings'); yield this.say('ada', null, 'No wire. No dynamo. Nothing up my sleeve but my arm.'); this.n('ada').gesture = 1.4; yield this.wait(1); this.lit = 1; this.note('the lamp burns by itself');
    yield* this.talkOver(['crosby', null, 'How long will it do that?'], ['ada', null, 'All night, and all tomorrow. It is Tuesday’s lightning, sir. I put it in a box.'], ['crosby', null, 'Two thousand dollars.'], ['helga', null, 'Berlin will say three.']);
    if (d.holder !== 'ada') { yield* this.talkOver(['ada', null, 'The drawings are in this case. They were in this case.'], ['helga', null, 'When you have found them, Miss Voss, so will I have found my purse.'], ['leon', null, 'Do not look at me, Ada!']); this.lit = 0; this.close('Ada Voss has nothing left to sell'); return; }
    if (tw === 'sells') { yield* this._berlin(); return; }
    if (tw === 'steals') {
      this.lit = 0; yield this.say('ada', null, 'It is only the switch. One moment. One moment, please!'); this.n('leon').gesture = 1.4; yield this.wait(1.2); if (d.holder === 'ada') { d.holder = 'leon'; this.note('Leon Marsh has the drawings under his coat'); } this.need = ['ada'];
      const off = this.go('leon', [...this.last2, 0], 1.7); yield this.wait(1.5); this.lit = 1; yield* this.talkOver(['ada', null, 'There. Now, the drawings. Leon, the drawings. Leon?'], ['helga', null, 'I think, Miss Voss, that you have been put in a box yourself.']); this.need = ['leon', 'crosby']; yield off; yield this.gather(this.last2, 'leon', 'crosby');
      if (d.holder === 'leon') { yield* this.hand('leon', 'crosby', 'drawings'); this.prize('lampfee', 'A thousand dollars, for his partner', 700, 'leon', [], 1, 'what Leon Marsh was paid'); yield* this.talkOver(['crosby', null, 'One thousand. Will you tell her yourself?'], ['leon', null, 'She will read it in the newspapers.']); } else yield* this.talkOver(['leon', null, 'I had them. I had them under my coat!'], ['crosby', null, 'Then so has somebody else.']);
      this.close(d.holder === 'crosby' ? 'Leon Marsh sells his partner’s lamp behind her back' : 'nobody has the drawings'); this.flee('leon', 1.9); return;
    }
    if (tw === 'fake') { yield this.go('helga', ['Fair', -92.2, -51.3, 1], 1.1, false, 8); yield this.say('helga', null, 'Then why is it warm, here, behind the table?'); yield* this._exposed(); return; }
    yield* this.talkOver(['ada', null, 'Leon, show the gentleman the terminals. The left one, dear.'], ['leon', null, 'You always do the left one.']); this.need = ['ada', 'crosby', 'helga']; this.n('leon').gesture = 1.3; yield this.wait(1.1); this.lit = 0; yield this.wait(0.25); this.lit = 1; yield this.wait(0.2); this.lit = 0;
    if (!this.gone('leon')) this.kill('leon', 'is struck down by the machine', 'ada'); this.box?.userData.lit(0); yield* this.talkOver(['helga', null, 'He only touched it. He only put out his hand!'], ['ada', null, 'Stand back, please. Do not touch him. It was an accident.']); yield this.gather(this.last2, 'ada', 'crosby');
    yield* this.talkOver(['crosby', null, 'Which wire did you move?'], ['ada', null, 'The one whose name he never troubled to learn.']); yield* this.hand('ada', 'crosby', 'drawings'); this.prize('lampfee', 'Two thousand dollars, and nobody to share it', 1500, 'ada', [], 1, 'what Ada Voss was paid'); this.close('Ada Voss has no partner any more');
  }
  *_berlin() { yield this.say('ada', null, 'Then it is Berlin. Do not let it get wet.'); yield* this.hand('ada', 'helga', 'drawings'); yield* this.hand('helga', 'ada', 'price'); yield this.say('crosby', null, 'Somebody will make a great deal of money out of that, and it will not be her.'); this.close('the drawings go to Berlin'); }
  *_exposed() { this.stage = 'show'; if (this.gone('ada') || this.gone('helga')) { this.close(''); return; } yield* this.talkOver(['helga', null, 'Lift it, please. Off the table.'], ['ada', null, 'It is a great deal heavier than it looks.'], ['helga', null, 'So is the wire that goes into the wall.'], ['crosby', null, 'Good night, madam. Good night, sir.']); this.lit = 0; this.known_ = true; this.flee('ada', 2); this.flee('leon', 2); this.close('it was never anything but a wire in the wall'); }
  *_careful() { yield this._round('ada', 'leon'); if (this.gone('ada')) { this.close(''); return; } yield* this.talkOver(['leon', null, 'You take the left one tonight, Ada.'], ['ada', null, 'I would rather not.'], ['leon', null, 'No. I thought that you would rather not.']); yield* this.hand('ada', 'leon', 'drawings'); yield this.say('leon', null, 'I shall keep these until a lawyer has read them.'); this.close('Leon Marsh keeps his hands in his pockets'); }
  *_watched() { this.need = ['ada']; yield this._round('ada', 'leon', 'helga', 'crosby'); if (!this.gone('leon')) { yield* this.talkOver(['ada', null, 'Unbutton your coat, Leon. And keep it unbuttoned.'], ['leon', null, 'Six years, Ada!'], ['ada', null, 'Six years, and I never once looked. Go and stand by the door.']); this.flee('leon', 1.8); } if (this.gone('helga') || !this.has('drawings', 'ada')) { this.close(''); return; } this.lit = 1; yield* this._berlin(); }
  asks(p) {
    const on = ['asked', 'show'].includes(this.stage) && !p.paid; if (!on) return null;
    if (p.key === 'ada' && this.tw === 'steals' && this.heard('Let her talk. When the lamp goes out, the drawings will be under my coat.') && this.has('drawings', 'ada')) return this.offer(p, 'Yes? I am about to begin.', 'When the lamp goes out, watch your partner’s coat.', 'WARN HER', 450, ['show', '_watched', 'Ada Voss is told about her partner'], 'Leon? He has carried my wire for six years. ... Thank you. Take this.');
    if (p.key === 'leon' && this.tw === 'dead' && this.heard('Accidents happen around electricity, Mr Crosby. It is so very new.')) return this.offer(p, 'It is quite safe, if you stand back.', 'Do not touch the left-hand one tonight.', 'WARN HIM', 500, ['show', '_careful', 'Leon Marsh is warned'], 'She always does the left one. She told me to do it tonight. ... Good God. Here. Thank you.');
    if (p.key === 'helga' && this.tw === 'fake' && this.heard('Nobody ever looks behind it. Five cities, Leon.')) return this.offer(p, 'You are also buying?', 'Ask her to lift it off the table.', 'TELL HER', 500, ['show', '_exposed', 'Helga Brandt is told to look behind it'], 'To lift it? Ach. Of course. Berlin thanks you, and so do I.');
    return null;
  }
  words(p) { const x = this.thing('drawings'); if (x.holder === 'you' && x.buyers.includes(p.key)) return p.sour || this.known_ ? null : this.bid(p, x, p.key === 'helga' ? 2200 : 1900, p.key === 'helga' ? 'Those are Miss Voss’s drawings. How much?' : 'I will not ask where you got that. What do you want for it?'); return super.words(p); }
  get missed() { return 'She had it in a box. It burned all by itself.'; }
  get tells() { const t = this.tw; return { ada: { before: 'Burnt fingertips, and proud of them', asked: t === 'dead' ? 'Rubber gloves. One pair' : 'Burnt fingertips, and proud of them', show: t === 'dead' ? 'Wearing rubber gloves' : t === 'fake' ? 'Always stands between you and the back of the table' : 'Keeps a flat case under one arm' }, leon: { asked: t === 'steals' ? 'His coat is a size too large' : 'Looks at her when she is not looking', show: t === 'steals' ? 'His coat is a size too large' : t === 'dead' ? 'No gloves' : 'Counting the people near the door' }, crosby: { before: 'New York shoes', show: 'New York shoes, and a chequebook' }, helga: { before: 'An envelope with a Berlin stamp', show: 'Looking at the wall, not the lamp' } }; }
  get secrets() { return { leon: [['She will read it in the newspapers.', 'Let her talk. When the lamp goes out, the drawings will be under my coat.'], 'Miss Voss would like to know what is under your coat.', 700, 'It is a thousand dollars. It is three hundred, now. Here.'], ada: this.tw === 'dead' ? [['The one whose name he never troubled to learn.', 'Accidents happen around electricity, Mr Crosby. It is so very new.'], 'Which wire was it, Miss Voss?', 1000, 'It was an accident. Take this. It was an accident.'] : [['Nobody ever looks behind it. Five cities, Leon.'], 'Which city is next?', 400, 'Whichever has not got you in it.'] }; }
}

// ---------------------------------------------------------------------------------------------------- THE WRONG REFLECTION
//   loses    he follows her in and loses her, which is what the maze is for
//   never    it was never his wife
//   double   she has hired somebody to be her for an hour
//   waiting  somebody is waiting for him in the last corner
const IN = ['Fair', -225, -42.4, 0], LAST = ['Fair', -232.6, -32.4, 2.4], BLIND = ['Fair', -217, -33.4, Math.PI], WANDER = [[-224, -38.2], [-231.8, -37.8], [-227.5, -33]];
class WrongReflection extends City {
  constructor(E, roll, shape) {
    super(E, roll, shape, 'maze', { edwin: ['Edwin Lacey', false], rose: ['Rosalind Lacey', true], nell: ['Nell Pike', true], ...(shape.twist === 'never' ? {} : { silas: ['Silas Crowe', false] }) }, [-212, -50]); if (this.short) return;
    this.twin('nell', 'rose'); this.open(); if (this.tw === 'never') this.prize('gift', 'A silver cigarette case, engraved', 350, 'rose', [], 1, 'a small wrapped box'); else this.prize('bonds', 'Edwin Lacey’s bearer bonds', 1400, 'rose', ['edwin'], 1.4, 'the packet of bonds in her sleeve');
  }
  cast(key, full, woman, boat, n) { if (key === 'nell' && !this.short) { const M = this.L.npcManager, body = this.people.rose?.n.bt29?.tpl.name, all = M.npcs; M.npcs = all.filter((o) => o.bt29?.tpl.name === body); try { n = this.E.take(woman); } finally { M.npcs = all; } } super.cast(key, full, woman, boat, n); }
  *play() {
    const tw = this.tw, S = this.shape.start; this.need = ['edwin', 'rose']; this.go('nell', ['Fair', -222.6, -47.4, 1.2], 1.5); if (this.people.silas) this.go('silas', ['Fair', -229.4, -47.2, -1.2], 1.5); yield* this.quarrel('edwin', 'rose', this.meet, S); this.stage = 'asked';
    yield* this.talkOver(['edwin', null, 'Three times tonight you have been out of my sight, Rosalind.'], ['rose', null, 'Then look harder. I am going to see the mirrors.']); this.note('Rosalind Lacey goes to see the mirrors'); this.stage = 'away'; this.need = ['edwin'];
    const door = ['Fair', -226, -46.6];
    if (tw === 'double') { yield this.gather(door, 'rose', 'nell'); yield* this.talkOver(['rose', null, 'An hour. Walk as I walk, and never let him catch you.'], ['nell', null, 'For five dollars, miss, I would do it on my hands.']); yield* this.hand('rose', 'nell', 'nothing'); }
    if (tw === 'waiting') { yield this.gather(door, 'rose', 'silas'); yield* this.talkOver(['silas', null, 'The last corner on the left. Nobody looks there. They are all looking at themselves.'], ['rose', null, 'He will be the tall one, shouting my name.']); this.go('silas', LAST, 1.7); }
    const who = tw === 'never' || tw === 'double' ? 'nell' : 'rose'; if (who === 'nell') this.go('rose', [...this.last2, 0], 1.5); const ahead = this.go(who, tw === 'loses' ? BLIND : tw === 'waiting' ? IN : LAST, 1.6);
    yield this.go('edwin', ['Fair', -224.4, -45.6, Math.PI], 1.5); yield this.any(ahead, this.wait(5)); yield this.go('edwin', IN, 1.3); this.stage = 'maze'; this.note('Edwin Lacey follows ' + (who === 'rose' ? 'his wife' : 'somebody') + ' into the mirrors');
    yield this.say('edwin', null, 'Rosalind? I can see you. I can see nine of you.'); for (const [i, [x, z]] of WANDER.entries()) { yield this.go('edwin', ['Fair', x, z, null], 1.15, false, 14); if (i === 1) yield this.say('edwin', null, 'That one is me. And that one.'); }
    if (tw === 'loses') yield* this._loses(); else if (tw === 'waiting') yield* this._waiting(); else yield* this._found(tw);
  }
  *_loses() {
    if (!this.gone('rose')) { const out = this.go('rose', [...this.last2, 0], 1.7); yield this.go('edwin', LAST, 1.2, false, 14); yield this.say('edwin', null, 'Rosalind! This is not amusing!'); yield out; yield this.gather(this.last2, 'rose', 'silas'); }
    const x = this.thing('bonds'); if (x.holder === 'rose' && !this.gone('rose')) { yield* this.talkOver(['rose', null, 'He is in there now, shouting at himself.'], ['silas', null, 'And the bonds?'], ['rose', null, 'In my sleeve. Fourteen hundred dollars of him.']); this.close('Rosalind Lacey leaves her husband in the mirrors'); } else { yield* this.talkOver(['silas', null, 'And the bonds?'], ['rose', null, 'In my sleeve. They were in my sleeve!']); this.close('Rosalind Lacey has nothing to run away with'); }
    this.flee('rose', 1.7); this.flee('silas', 1.7); yield this.go('edwin', ['Fair', -225, -46.4, 0], 1.3); yield this.say('edwin', null, 'She went in. I saw her go in.');
  }
  *_waiting() {
    this.need = ['silas']; this.go('rose', [...this.last2, 0], 1.6); if (this.gone('silas')) { this.close(''); return; } yield this.say('silas', null, 'This way, Mr Lacey. She is only round the corner.'); yield this.go('edwin', ['Fair', -231.4, -32.8, -1.2], 1.2, false, 14); yield this.say('edwin', null, 'Who is that? Which one of you is real?'); yield* this.murder('edwin', 'is left among the mirrors by', 'silas');
    this.need = ['silas', 'rose']; this.prize('widow', 'What a widow pays', 900, 'rose', [], 1, 'a roll of notes'); yield this.gather(this.last2, 'silas', 'rose'); yield* this.talkOver(['rose', null, 'Did he say anything?'], ['silas', null, 'He asked which one of me was real.']); yield* this.hand('rose', 'silas', 'widow'); this.close('Rosalind Lacey is a widow'); this.flee('silas', 1.8);
  }
  *_found(tw) {
    this.need = ['nell', 'edwin']; this.go('nell', LAST, 2); yield this.wait(2.5); yield this.go('nell', LAST, 1.7, false, 8); yield this.go('edwin', ['Fair', -231.3, -32.8, -1.2], 1.4, false, 14); this.face('nell', 'edwin');
    if (tw === 'never') {
      yield* this.talkOver(['edwin', null, 'There. Now I have you.'], ['nell', null, 'Have you, sir? And who might you be?'], ['edwin', null, 'You are not my wife.'], ['nell', null, 'I should hope not! It is an eleven-dollar dress from Field’s. Half of Chicago has it.']); this.rest('nell'); this.need = ['edwin', 'rose']; yield this.gather(this.last2, 'edwin', 'rose');
      yield* this.talkOver(['rose', null, 'Where have you been? I have been carrying this about since six. It is ten years tonight, Edwin.'], ['edwin', null, 'I was... looking at the mirrors.']); yield* this.hand('rose', 'edwin', 'gift'); this.close('it was never his wife'); return;
    }
    yield* this.talkOver(['nell', null, 'You took your time. She said you would be quicker.'], ['edwin', null, 'Who said?'], ['nell', null, 'The lady who is paying me to be her.']); this.rest('nell'); this.need = ['rose', 'silas']; this.go('edwin', ['Fair', -225, -46.4, 0], 2); yield this.gather(this.last2, 'rose', 'silas');
    yield* this.talkOver(...(this.has('bonds', 'rose') ? [['silas', null, 'How long have we got?'], ['rose', null, 'An hour of me, at five dollars. And his bonds for the rest of my life.']] : [['silas', null, 'You have the bonds?'], ['rose', null, 'I had. Silas, I had them in my sleeve!']])); this.close('Rosalind Lacey has bought herself an hour'); this.flee('rose', 1.9); this.flee('silas', 1.9);
  }
  *_spared() { yield this.go('edwin', ['Fair', -222, -47, 0], 1.7, false, 20); yield this.say('edwin', null, 'Guard! There is a man in the mirrors. There are nine of him!'); if (this.people.silas) this.flee('silas', 2.3); yield this.wait(4); if (!this.gone('rose')) { yield this.gather(this.last2, 'edwin', 'rose'); yield* this.talkOver(['edwin', null, 'You look surprised to see me, Rosalind.'], ['rose', null, 'I am always surprised to see you, Edwin.']); } this.close('Edwin Lacey does not go into the last corner'); }
  *_caughtHer() { this.need = ['edwin', 'rose']; yield this.go('rose', [...this.last2, 0], 1.5); yield this.gather(this.last2, 'edwin', 'rose'); yield* this.talkOver(['edwin', null, 'You are in two places at once, Rosalind. It is a very good dress.'], ['rose', null, 'Edwin. I can explain the dress.'], ['edwin', null, 'Explain the bonds.']); yield* this.hand('rose', 'edwin', 'bonds'); this.close('Edwin Lacey has his bonds, and nobody to spend them on'); this.flee('rose', 2); }
  asks(p) {
    if (p.key !== 'edwin' || p.paid || !['away', 'maze'].includes(this.stage)) return null;
    if (this.tw === 'waiting' && this.heard('The last corner on the left. Nobody looks there. They are all looking at themselves.')) return this.offer(p, 'Have you seen my wife? A tall woman, walking quickly.', 'She is not in the last corner on the left. Somebody else is.', 'WARN HIM', 600, ['spared', '_spared', 'Edwin Lacey is warned'], 'Somebody waiting? For me? ... She said mirrors. She never liked mirrors. Take this.');
    if (this.tw === 'double' && this.heard('An hour. Walk as I walk, and never let him catch you.')) return this.offer(p, 'Have you seen my wife? She was here a moment ago.', 'That is not your wife you are following. She is paying for it.', 'TELL HIM', 500, ['told', '_caughtHer', 'Edwin Lacey is told about the other one'], 'Paying for it? With what? ... With my bonds. Oh, she is good. Here.');
    return null;
  }
  get missed() { return 'There were nine of them, and not one of them was the right one.'; }
  get tells() { const t = this.tw; return { edwin: { before: 'Counting to ten, and not for the first time', away: 'Never takes his eyes off her', maze: 'Never takes his eyes off her' }, rose: { before: t === 'never' ? 'Hiding a small wrapped box behind her back' : 'Something stiff in one sleeve', asked: t === 'never' ? 'Hiding a small wrapped box behind her back' : 'Something stiff in one sleeve', away: t === 'never' ? 'Looking for somebody, and smiling' : 'Something stiff in one sleeve' }, nell: { before: t === 'double' ? 'Practising somebody else’s walk' : 'Pleased with a new dress', away: t === 'double' ? 'Practising somebody else’s walk' : 'Pleased with a new dress' }, silas: { before: 'Has bought two train tickets' , away: t === 'waiting' ? 'One glove on' : 'Has bought two train tickets' } }; }
  get secrets() { const t = this.tw; return { edwin: t === 'never' ? [['I should hope not! It is an eleven-dollar dress from Field’s. Half of Chicago has it.'], 'Does Mrs Lacey know who you follow into dark corners?', 500, 'It was the dress. It was only the dress! Here, for heaven’s sake.'] : null, rose: t === 'waiting' ? [['He will be the tall one, shouting my name.', 'Did he say anything?'], 'My condolences, Mrs Lacey. The last corner on the left, was it?', 1100, 'You have a good memory. I shall pay you to have a bad one.'] : [['In my sleeve. Fourteen hundred dollars of him.', 'An hour of me, at five dollars. And his bonds for the rest of my life.'], 'Your husband is still in there, Mrs Lacey.', 700, 'Is he? How long can you keep it so? Here.'], silas: t === 'waiting' ? [['He asked which one of me was real.'], 'I know which one was real.', 700, 'Do you. Then you will know when to stop talking.'] : null }; }
}

// ---------------------------------------------------------------------------------------------------- THE CLOCK RAN SLOW
//   thief   a tray of glass goes over, and the watch goes with it
//   maker   the watchmaker took it this morning, and that is a brass one
//   slow    the clock on the wall is two minutes slow, and the guard's is not
//   rival   somebody else can tell the time as well
const CASE = [-4.75, 1.1, -38], BY = [-4.75, -39.5], OPENS = 7;      // of the story's clock: about twenty seconds
class ClockRanSlow extends City {
  constructor(E, roll, shape) {
    const t = shape.twist; super(E, roll, shape, 'clock', { abel: ['Abel Fournier', false], tess: ['Tess Malloy', true], lou: ['Lou Dace', false], ...(t === 'slow' ? { reed: ['Constable Reed', false] } : t === 'rival' ? { dutch: ['Dutch Henry', false] } : {}) }, [-2, -30]); if (this.short) return;
    this.M = Math.ceil((shape.start + 27) / 6) * 6; const at = (m) => watch(m * 3).replace(' PM', ''); this.when = at(this.M); this.late = at(this.M + 12); this.open();
    const spot = { deck: 'Fair', x: BY[0], z: BY[1] }, pick = 'Take the watch from under the bell'; if (t === 'maker') this.prize('watch', 'The Geneva prize watch', 1700, 'abel', [], 1, 'the watch in his waistcoat');
    this.things.push({ id: t === 'maker' ? 'copy' : 'watch', title: t === 'maker' ? 'A brass watch with a gold face' : 'The Geneva prize watch', what: t === 'maker' ? 'a brass watch' : 'the prize watch', value: t === 'maker' ? 25 : 1700, pays: 1, buyers: [], holder: 'case', stage: 'kept', pick, spot });
  }
  get x() { return this.thing('copy') || this.thing('watch'); }
  begin() { super.begin(); if (!this.E.shadow) this.stand = this.prop(prizeWatch(), ...CASE, Math.PI); }
  tick(dt) {
    const x = this.x, on = this.off_ = this.t >= this.M && this.t < this.M + (this.drawn ? 14 : OPENS) && !this.locked && !this.gone('abel'); if (on && x.holder === 'case') { x.holder = 'hidden'; if (!this.told_) { this.told_ = true; this.note('the bell comes off the prize watch at ' + this.when); } } if (!on && x.holder === 'hidden') x.holder = 'case'; this.show(dt);
  }
  show(dt) {
    super.show(dt); const x = this.x, u = this.stand?.userData; if (u) { u.open(!!this.off_ || !!this.off); u.watch.visible = x.holder === 'case' || x.holder === 'hidden'; }
  }
  *play() {
    const tw = this.tw; this.need = ['tess', 'lou']; this.go('abel', ['Fair', -6.7, -40.3, 0.6], 1.3); yield* this.quarrel('tess', 'lou', this.meet, this.shape.start); this.stage = 'asked';
    yield* this.talkOver(['tess', null, `The Geneva men, in Manufactures. The bell comes off at ${this.when}. He winds it, and then it goes back on.`], ['lou', null, 'And he stands over it?'], ['tess', null, tw === 'slow' ? 'He goes to the door to look at the sky. Twenty seconds, every night.' : 'Unless somebody falls over a tray of his glass. You are going to fall over a tray of his glass.']);
    if (tw === 'slow') yield this.say('lou', null, 'I set mine by the clock on their wall. We have all the time in the world.'); this.stage = 'waiting'; this.note('Tess Malloy knows when the bell comes off'); yield* this._watch();
  }
  *_watch() {
    const M = this.M, slow = this.tw === 'slow'; if (!slow) { this.go('tess', ['Fair', -2.6, -41.2, -0.6], 1.6); this.go('lou', ['Fair', 0.6, -45, 0.4], 1.6); if (this.people.dutch) this.go('dutch', ['Fair', -6.9, -42.4, 0.5], 1.5); }
    this.need = ['abel']; yield this.at(M - 5); yield this.go('abel', ['Fair', BY[0] - 1, BY[1], 0.5], 1.1, false, 5); yield this.at(M - 0.3); this.n('abel').gesture = 2; yield this.say('abel', null, `${this.when}. To the minute.`); this.stage = 'open'; const x = this.x;
    if (slow) {
      yield this.go('abel', ['Fair', -2, -46.6, Math.PI], 1.3, false, 4); yield this.wait(8); yield this.go('abel', ['Fair', BY[0] - 1, BY[1], 0.5], 1.2, false, 5); yield this.at(M + OPENS); if (x.holder !== 'case') { yield* this._gonealready(); return; }
      this.stage = 'shut'; this.need = ['tess', 'lou']; this.go('reed', ['Fair', 1.4, -43.4, -1.2], 1.3); yield this.all(this.go('tess', ['Fair', -3.4, -40.6, -0.5], 1.5), this.go('lou', ['Fair', -1.7, -41.4, -0.9], 1.5)); yield this.at(M + 12);
      yield* this.talkOver(['tess', null, `${this.when}, by their clock. Why is the bell on?`], ['reed', null, `Because it is ${this.late}, miss. That clock has been slow since Monday. We rather hoped that somebody would set a watch by it.`], ['tess', null, 'Lou. Which clock did you look at?'], ['lou', null, 'Theirs.']);
      this.note('Constable Reed has been waiting for them'); yield this.all(this.go('tess', ['Fair', -83.4, -2.6, Math.PI], 1.6), this.go('lou', ['Fair', -82.4, -2.2, Math.PI], 1.6), this.go('reed', ['Fair', -81.4, -2.6, Math.PI], 1.6)); this.close('two people are caught by a slow clock'); this.people.tess.leave = 230; this.people.lou.leave = 235; return;
    }
    yield this.wait(0.6); const k = this.tw === 'rival' && !this.gone('dutch') ? 'dutch' : 'tess'; if (!this.gone('lou')) { this.n('lou').gesture = 2; this.drawn = true; if (k === 'dutch') this.go(k, ['Fair', BY[0] - 1.5, BY[1] - 1.2, 0.5], 1.4); yield* this.talkOver(['lou', null, 'Oh! Oh, sir, your beautiful glass!'], ['abel', null, 'Do not touch it. Do not touch anything!']); } yield this.go('abel', ['Fair', 0, -44, 0.8], 2, false, 4);
    if (this.gone(k)) { yield* this._gonealready(); return; }
    yield this.go(k, ['Fair', BY[0], BY[1], 0], 1.7, false, 4); this.n(k).gesture = 1.3; yield this.wait(1); const got = x.holder === 'hidden'; if (got) { x.holder = k; this.note(this.people[k].full + ' has ' + x.what); }
    if (k === 'dutch') { this.flee('dutch', 1.8); this.n('dutch') && (this.n('dutch').gesture = 1); yield this.go('tess', ['Fair', BY[0] + 0.4, BY[1], 0], 1.6, false, 5); yield this.say('tess', null, got ? '“With the compliments of Dutch Henry.” He has left me his card!' : 'Gone. And Henry looks as sick as I am.'); }
    else { if (got) this.go('tess', [...this.last2, 0], 1.7); else yield this.say('tess', null, 'It is not there. Lou, it is not there!'); }
    this.off = true; yield this.go('abel', ['Fair', BY[0] - 1, BY[1], 0.5], 1.6, false, 6); this.drawn = false; this.off = false; if (this.tw === 'maker') { yield this.say('abel', null, 'Stolen! The prize watch! Oh, somebody, help!'); yield* this._maker(got); return; } if (!this.gone('abel')) yield this.say('abel', null, 'The watch. Where is my watch? It was thirty seconds!');
    if (k === 'tess') { yield this.gather(this.last2, 'tess', 'lou'); if (this.has('watch', 'tess')) yield* this.talkOver(['lou', null, 'Does it go?'], ['tess', null, 'It goes beautifully. So do we.']); } this.close(k === 'dutch' && got ? 'Dutch Henry gets there first' : 'the prize watch is gone'); if (k === 'tess') { this.flee('tess', 1.8); this.flee('lou', 1.8); }
  }
  *_maker(got) { this.need = ['abel']; yield this.gather(this.last2, 'tess', 'lou'); if (got) yield* this.talkOver(['tess', null, 'It is brass. Lou, he has a brass one under that bell.'], ['lou', null, 'Then where is the gold one?']); yield this.go('abel', [...this.meet[0], 0], 1.4); yield this.say('abel', null, 'Thirty years I have wound it for other people. Now they will all be looking for a thief.'); this.close('the watchmaker has robbed himself'); this.people.abel.leave = 0; this.people.abel.run = 1.5; }
  *_gonealready() { this.stage = 'gone'; if (!this.gone('abel')) { yield this.go('abel', ['Fair', BY[0] - 1, BY[1], 0.5], 1.6, false, 8); yield this.say('abel', null, 'The watch. Somebody has had the watch!'); } this.close('somebody else has the prize watch'); }
  *_shut() { this.locked = true; yield this.go('abel', ['Fair', BY[0], BY[1], 0], 1.5, false, 10); this.n('abel').gesture = 2; yield this.say('abel', null, 'Tonight it can run down. Tonight nobody touches it, and not I either.'); yield this.at(this.M + 4); if (!this.gone('tess')) yield this.say('tess', null, 'He has not taken it off. He always takes it off!'); this.close('the bell stays on'); }
  taken(x, from) { if (from === 'hidden' && this.seesYou('abel', 5) && flat(this.n('abel').pos, ...BY) < 2.6) { this.L.hud?.showSubtitle?.('Abel Fournier', 'Thief! My watch! Thief!', 4); this.L.heat.add(55); } if (from === 'hidden') this.off = false; if (this.x === x && from === 'hidden' && this.stage === 'open' && this.tw === 'slow') this.know('abel'); }
  asks(p) {
    if (p.paid || !['asked', 'waiting'].includes(this.stage) || this.t > this.M - 2) return null; const knows = this.E.heard.size && [...this.E.heard].some((s) => s.startsWith('clock:The Geneva men'));
    if (p.key === 'abel' && this.tw !== 'maker' && knows) return this.offer(p, 'Please do not lean on the glass.', `There is somebody waiting for ${this.when}, and it is not to buy a watch.`, 'WARN HIM', 500, ['warned', '_shut', 'Abel Fournier is warned'], 'So. They have been counting my minutes. Then there will be none tonight. Thank you.');
    if (p.key === 'tess' && this.tw === 'slow' && p.studied | this.people.lou.studied) return this.offer(p, 'I am waiting for somebody.', `That clock is slow. If you want ${this.when}, it is now.`, 'TELL HER', 400, ['waiting', '_early', 'Tess Malloy is told that the clock is slow'], 'Slow? Lou set his by that. Lou, you fool. Here. You never spoke to me.');
    return null;
  }
  *_early() { this.tw = 'thief'; yield* this._watch(); }
  get missed() { return this.when + '. It was to have been at ' + this.when + '.'; }
  get tells() { const t = this.tw; return { abel: { before: t === 'maker' ? 'Something heavy ticks in his waistcoat' : `Has “${this.when}” written on his cuff`, asked: t === 'maker' ? 'Something heavy ticks in his waistcoat' : `Has “${this.when}” written on his cuff`, waiting: t === 'maker' ? 'Something heavy ticks in his waistcoat' : `Has “${this.when}” written on his cuff`, done: t === 'maker' ? 'Ticks' : '' }, tess: { before: 'Looks at every clock she passes', waiting: 'Looks at every clock she passes' }, lou: { waiting: t === 'slow' ? 'His watch is two minutes behind everybody else’s' : 'Clumsy, and practising it', asked: t === 'slow' ? 'His watch is two minutes behind everybody else’s' : 'Clumsy, and practising it' }, reed: { before: 'Policeman’s boots', waiting: 'Policeman’s boots, and very patient' }, dutch: { before: 'Has a stack of visiting cards', waiting: 'Has a visiting card ready in his hand' } }; }
  get secrets() { return { abel: this.tw === 'maker' ? [['Thirty years I have wound it for other people. Now they will all be looking for a thief.'], 'Your waistcoat is ticking, Mr Fournier.', 900, 'All waistcoats tick, in my trade. ... How much? Here.'] : null, tess: [['It goes beautifully. So do we.'], 'What time do you make it?', 600, 'Time you were somewhere else. Take that.'] }; }
}

// ---------------------------------------------------------------------------------------------------- THE BALLOON GOES UP
//   away    the rope is cut, and the payroll goes out over the lake
//   sold    the aeronaut has had a better offer
//   wrong   the man with the parcel in a hurry is not that man
//   paper   he has got clean away with a newspaper
const CAR = [-148, -66], WINCH = [-152.2, -66], FLOOR = 0.12, UP = 17.6;
class BalloonGoesUp extends City {
  constructor(E, roll, shape) {
    const t = shape.twist; super(E, roll, shape, 'balloon', { sayle: ['Frank Sayle', false], doyle: ['Captain Ames Doyle', false], ...(t === 'sold' ? { rourke: ['Sergeant Hale', false] } : t === 'wrong' ? { penny: ['Herbert Penny', false] } : t === 'paper' ? { kate: ['Kate Sayle', true] } : {}) }, [-150, -50]); if (this.short) return;
    this.sky = { h: UP, to: UP, dx: 0, dz: 0, v: 0, free: false }; this.open();
  }
  get B() { return this.L.shipLoader.rides?.balloon?.userData; }
  end() { super.end(); if (!this.E.shadow) this.B?.place(this.B.top); }
  tick(dt) {
    const s = this.sky; if (s.free) { s.v = Math.min(3.4, s.v + dt * 0.9); s.h = Math.min(400, s.h + s.v * dt); const k = Math.min(1, s.h / 30); s.dx += 2.1 * k * dt; s.dz -= 1.1 * k * dt; } else if (s.h !== s.to) s.h += Math.sign(s.to - s.h) * Math.min(Math.abs(s.to - s.h), dt * 1.15);
    this.show(dt);
    if (this.aloft && !this.gone(this.aloft)) { const n = this.n(this.aloft); if (n.errand) { n.errand.there = true; n.errand.to.h = 0.4; } if (s.h > 110) { n.stashed = true; n.root.visible = false; this.note(this.people[this.aloft].full + ' goes out over the lake'); for (const x of this.things) if (x.holder === this.aloft) { x.stage = 'away'; if (x.value > 100) this.note(x.what + ' goes out over the lake'); } } }
  }
  show(dt) {
    super.show(dt); let s = this.sky; const B = this.B; if (this.L.match?.guest) { const o = this._sky ??= { ...s }, k = Math.min(1, dt * 5); for (const f of ['h', 'dx', 'dz']) o[f] += (s[f] - o[f]) * k; if (Math.abs(s.h - o.h) < 0.004) o.h = s.h; o.free = s.free; s = o; }   // told five times a second: smoothly from one to the next
    if (B && (this._shown !== s.h || B.h !== s.h)) { this._shown = s.h; B.place(s.h, s.dx, s.dz, s.free); }
    if (this.aloft && !this.gone(this.aloft)) { const n = this.n(this.aloft); n.pos.set(CAR[0] + s.dx, s.h + 0.09, CAR[1] + s.dz); n.root.position.copy(n.pos); n.huntSpeed = 0; }
    // Nobody stands inside the basket while it is down.
    const p = this.L.player, d = flat(p.position, ...CAR); if (this.L.mode === 'live' && s.h < 2 && p.currentDeck === 'Fair' && d < 1.32 && d > 0.01) { p.position.x = CAR[0] + (p.position.x - CAR[0]) / d * 1.32; p.position.z = CAR[1] + (p.position.z - CAR[1]) / d * 1.32; }
  }
  /** Up the steps, over the rim and in. */
  *_aboard(key) {
    yield this.go(key, ['Fair', CAR[0], CAR[1] + 2.75, Math.PI], 2, false, 25); if (this.gone(key)) return; const n = this.n(key), P = [[2.75, 0], [2.0, 0.27], [1.73, 0.54], [1.42, 0.81], [0.8, 1.02], [0.1, FLOOR + 0.09]], x0 = n.pos.x, z0 = n.pos.z; let u = 0;
    yield (dt) => { u = Math.min(1, u + dt / 2.3); const i = Math.min(4, Math.floor(u * 5)), k = u * 5 - i, [a, b] = [P[i], P[i + 1]]; n.pos.x = x0 + (CAR[0] - x0) * Math.min(1, u * 3); n.pos.z = i || k > 0.4 ? CAR[1] + a[0] + (b[0] - a[0]) * k : z0 + (CAR[1] + a[0] + (b[0] - a[0]) * k - z0) * k * 2.5; n.pos.y = a[1] + (b[1] - a[1]) * k; n.root.position.copy(n.pos); n.huntSpeed = 1; n.facing = n.model.rotation.y = Math.PI; return u === 1 || this.gone(key); }; if (!this.gone(key)) this.aloft = key;
  }
  *_cut() { if (!this.gone('doyle')) { yield this.go('doyle', ['Fair', WINCH[0] + 1.6, WINCH[1] + 1.2, 2.6], 1.8, false, 6); this.n('doyle').gesture = 1.4; yield this.wait(1.1); } this.sky.free = true; this.stage = 'loose'; this.note('the rope is cut'); }
  *play() {
    const tw = this.tw; this.need = ['sayle', 'doyle']; for (const [k, x, z, h] of [['rourke', -156, -57.6, 2.5], ['penny', -141, -57.4, 3.6], ['kate', -140.6, -59, 3.6]]) if (this.people[k]) this.go(k, ['Fair', x, z, h], 1.5); yield* this.quarrel('sayle', 'doyle', this.meet, this.shape.start); this.stage = 'asked';
    yield* this.talkOver(['sayle', null, 'I shall have a parcel under my arm, and I shall be in a hurry.'], ['doyle', null, 'Men in a hurry pay extra. Two hundred, and I keep my knife sharp.'], ['sayle', null, 'When I say cut, you cut. Have her down on the ground.']); this.prize('fare', 'Two hundred dollars, for a rope', 200, 'doyle', [], 1, 'what the aeronaut was paid'); this.note('Captain Doyle is paid to cut his own rope');
    if (tw === 'sold') { yield this.gather(['Fair', -154.6, -58.6], 'doyle', 'rourke'); yield* this.talkOver(['doyle', null, 'He will come with a parcel under his arm. What does the Fair pay for a parcel like that?'], ['rourke', null, 'Five hundred, and nobody asks about you.']); }
    this.stage = 'down'; this.need = ['sayle']; const wind = this.go('doyle', ['Fair', WINCH[0] + 1.5, WINCH[1] + 1.4, 2.4], 1.6); yield this.go('sayle', ['Fair', -205, -50, -1.5], 1.9, false, 45); yield wind; this.sky.to = FLOOR; if (this.people.kate) yield this.go('kate', ['Fair', -203.6, -50.4, 1.4], 1.6, false, 30); yield this.at(this.shape.start + 24);
    this.prize('payroll', 'The Midway payroll', 1900, tw === 'paper' ? 'kate' : 'sayle', [], 1, 'the payroll, in brown paper'); this.stage = 'robbed'; this.note('the Midway payroll is stolen'); this.carry('sayle');
    if (tw === 'paper') { this.prize('news', 'Yesterday’s newspaper, in brown paper', 5, 'sayle', [], 1, 'a brown paper parcel'); yield* this.talkOver(['kate', null, 'Here it is, Frank. Do not open it until you are over the lake.'], ['sayle', null, 'You are a good girl, Kate.']); this.go('kate', ['Fair', -144.2, -61.6, -2.2], 1.7); } else yield this.say('sayle', null, 'That is all of it. Now count to a hundred, and count slowly.');
    if (tw === 'wrong') { yield () => this.sky.h < 0.2; yield this.go('penny', ['Fair', CAR[0], CAR[1] + 3.2, Math.PI], 1.7, false, 25); if (!this.gone('penny') && !this.gone('doyle')) { yield* this.talkOver(['penny', null, 'I am so sorry, I am in rather a hurry. My wife thinks I am at the pickles.'], ['doyle', null, 'With a parcel. Up you get, sir. Quick as you like.']); yield* this._aboard('penny'); yield* this._cut(); yield* this.talkOver(['penny', null, 'I say! I say, is it meant to do that?']); } }
    yield this.go('sayle', ['Fair', CAR[0] + 1.6, CAR[1] + 3, -2.6], 2.3, false, 40); const bag = this.has(tw === 'paper' ? 'news' : 'payroll', 'sayle');
    if (tw === 'wrong') { yield* this.talkOver(['sayle', null, 'That is my balloon.'], ['doyle', null, 'You said a parcel. You said a hurry!'], ['sayle', null, 'That was his sandwiches!']); this.close('Herbert Penny goes up in the wrong man’s balloon'); this.flee('sayle', 2.2); return; }
    if (tw === 'sold') {
      if (!this.gone('rourke')) yield this.go('rourke', ['Fair', CAR[0] + 0.4, CAR[1] + 4, 1.8], 2.2, false, 15); if (this.gone('rourke')) { yield* this._up(); return; } yield* this.talkOver(['doyle', null, 'I am sorry, Frank. They pay better.'], ['rourke', null, 'Columbian Guard. Put it on the ground.'], ['sayle', null, 'You will never sleep again, Ames. I will see to it.']);
      if (bag) { this.thing('payroll').holder = 'rourke'; this.carry('rourke'); this.note('Sergeant Hale has the payroll'); } this.prize('reward', 'The Fair’s reward', 500, 'doyle', [], 1, 'the reward'); this.flee('sayle', 2.6); yield this.go('rourke', ['Fair', -84.6, -2.6, Math.PI], 1.45, false, 60); this.close('the aeronaut has sold him'); this.people.rourke.leave = 250; return;
    }
    yield* this._up();
  }
  *_up() {
    const tw = this.tw; yield this.say('sayle', null, 'Cut. Cut it now!'); yield* this._aboard('sayle'); yield* this._cut(); yield this.wait(2.5); yield this.say('sayle', null, 'Tell them that I have gone up in the world!');
    if (tw === 'paper' && !this.gone('kate')) { yield* this.talkOver(['doyle', null, 'Clean away, miss. And the whole payroll with him.'], ['kate', null, 'He has yesterday’s newspaper. Good night, Captain.']); this.close('Frank Sayle gets clean away with a newspaper'); this.flee('kate', 1.6); return; }
    this.close(this.has('payroll', 'sayle') ? 'the payroll goes up in the world' : 'Frank Sayle gets clean away with nothing');
  }
  /** Somebody else has cut it. */
  *_loose(robbed) {
    if (!this.gone('doyle')) yield this.say('doyle', null, 'My balloon! That is my balloon!'); if (this.gone('sayle')) { this.close(''); return; }
    if (!robbed) { yield this.say('sayle', null, 'No balloon, no parcel. Another night.'); this.close('there is no balloon, and so there is no robbery'); return; } yield this.go('sayle', ['Fair', CAR[0] + 1.6, CAR[1] + 4, -2.6], 2.3, false, 40); yield this.say('sayle', null, 'Where is it? Where is my balloon?'); this.close('Frank Sayle has the payroll and nowhere to go'); this.flee('sayle', 2);
  }
  *_afoot() { yield this.say('sayle', null, 'Then I will walk, like an honest man.'); this.close('Frank Sayle does not go near the balloon'); this.flee('sayle', 1.9); }
  taken(x) { if (x.id === 'payroll' || x.id === 'news') this.carry(null); }
  reach(p) {
    if (!['down', 'robbed'].includes(this.stage) || this.sky.free || this.aloft || p.currentDeck !== 'Fair' || flat(p.position, ...WINCH) > 2.1) return null;
    return { say: 'Cut the balloon’s rope', hold: 2.5, go: () => { const robbed = this.stage === 'robbed'; this.sky.free = true; this.note('somebody else cuts the rope'); if (this.seesYou('doyle', 9)) { this.L.heat.add(30); } this.L.audio?.playPickpocket?.(true); this.E.step.toast(robbed ? 'There goes his way out · He will have to walk' : 'There goes the balloon'); this.stage = 'loose'; this.need = []; this.cut('_loose', robbed); } };
  }
  asks(p) { if (p.key === 'sayle' && this.tw === 'sold' && this.stage === 'robbed' && !p.paid && this.heard('He will come with a parcel under his arm. What does the Fair pay for a parcel like that?')) return this.offer(p, 'I am in a hurry.', 'There is a sergeant under your balloon.', 'WARN HIM', 500, ['afoot', '_afoot', 'Frank Sayle is warned'], 'Ames. I knew it when he shook my hand. That is for you, and this never happened.'); return null; }
  get missed() { return 'It was to go up tonight. It was all paid for.'; }
  get tells() { const t = this.tw; return { sayle: { before: 'Looks up more than he looks round', asked: 'Looks up more than he looks round', robbed: t === 'paper' ? 'Has not looked inside his parcel' : 'Holding that parcel as if it were a child' }, doyle: { before: 'A very sharp knife', down: t === 'sold' ? 'Looking at the fence, and not at the balloon' : 'A very sharp knife', robbed: t === 'sold' ? 'Looking at the fence, and not at the balloon' : 'A very sharp knife' }, rourke: { before: 'Policeman’s boots', down: 'Policeman’s boots, behind a newspaper', robbed: 'Policeman’s boots, behind a newspaper' }, penny: { before: 'Sandwiches, in brown paper' }, kate: { down: 'Two parcels, exactly alike', before: 'Two parcels, exactly alike', robbed: 'Walks like somebody who has won' } }; }
  get secrets() { return { doyle: [['Men in a hurry pay extra. Two hundred, and I keep my knife sharp.'], 'That rope did not break, Captain.', 500, 'Ropes do all sorts of things. Here. So do people.'], kate: [['He has yesterday’s newspaper. Good night, Captain.'], 'When he opens it, he will come back.', 700, 'Not until the wind changes. Have some of it. Go on.'] }; }
}

export const POOL = [
  { id: 'lamp', S: BottledLightning, timed: true, late: [82, 92], twist: ['sells', 'steals', 'fake', 'dead'] },
  { id: 'maze', S: WrongReflection, timed: true, late: [92, 104], twist: ['loses', 'never', 'double', 'waiting'] },
  { id: 'clock', S: ClockRanSlow, timed: true, late: [90, 102], twist: ['thief', 'maker', 'slow', 'rival'] },
  { id: 'balloon', S: BalloonGoesUp, timed: true, late: [88, 98], twist: ['away', 'sold', 'wrong', 'paper'] },
];
export const TALK = {
  lamp: { when: ['asked', 'show'], row: ['They say there is a woman in the Electricity Building with a lamp that is not joined to anything.', ['Everything there is joined to something.', 'That is what the gentleman from Berlin said, and he went round the back to look.'], ['Is she selling it?', 'Two people are buying it. I do not think that is quite the same thing.'], ['Where do they keep the drawings?', 'What an odd thing to want to know.']] },
  maze: { when: ['asked', 'away', 'maze'], row: ['There is a man at the Moorish Palace asking everybody whether they have seen his wife.', ['Has anybody?', 'I had seen her twice, and I told him so. He did not like it.'], ['Is it easy to get lost in there?', 'It is easy to be lost. It is hard to be the only one of you.'], ['What was she wearing?', 'What everybody is wearing. I nearly said yes to the wrong one.']] },
  clock: { when: ['asked', 'waiting'], row: ['The Geneva people have a gold watch under a bell. He takes the bell off once a night to wind it.', ['At what time?', 'To the minute, he told me. He would not tell me which minute.'], ['Is it worth seeing?', 'It is worth more than my house. My husband looked at it and went quiet.'], ['Does anybody watch it?', 'He does. Unless you make him look at something else, I suppose.']] },
  balloon: { when: ['asked', 'down', 'robbed'], row: ['They have the balloon down on the ground at the Midway. I thought it was finished for the season.', ['Perhaps it is being mended.', 'He was not mending it. He was sharpening a knife and looking at his watch.'], ['Can one go up?', 'He told my nephew it was taken. There was nobody in it.'], ['Who took it?', 'Somebody who has paid for a very short ride, or a very long one.']] },
};
