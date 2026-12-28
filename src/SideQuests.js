// Borrowed Time · SIDE QUESTS. Six a voyage out of eight: three people who want something, three dares.
//
//   letter   carry it to somebody on another deck, read or unread      locket   steal it back from the man who took it
//   ring     find it where she lost it. Keep it or return it           broker   he buys what you have overheard tonight
//   cards · detective · clean · quarrel    dares: nobody asks you, and they pay when they are done
//   They pay into the haul, so you still have to get off the ship with it.
//   Written as a Play, so everything StepIn.js can do to people in a story can be done to these. Seeded, like the rest of the evening.
import { Play, money } from './Play.js?v=20261223-wheel1';

const NEAR = 5, SHOW = 13, ASK_AGAIN = 25;      // metres: they speak to you, their marker shows · real seconds between asking
const PEOPLE = ['letter', 'locket', 'ring', 'broker'], EACH = 3;
export const DARES = {
  cards: { title: 'Win at the tables', pay: 250, say: 'Come away from a table with more than you sat down with', done: (L) => L.run.casinoNet > 0 },
  detective: { title: 'Name the detective', pay: 350, say: 'Find out which guest is the detective', done: (L) => (L.run.unmasked || 0) > 0 },
  clean: { title: 'Three without a sound', pay: 300, say: 'Three thefts in a row that nobody sees', done: (L) => L.style.book.streak >= 3 },
  quarrel: { title: 'Hear them out', pay: 250, say: 'Hear two people quarrel, then follow them and hear the rest', done: (L, E) => ['quarrel', 'nine', 'fare'].some((s) => E.words?.some((w) => E.heard.has(s + ':' + w)) && SECOND[s].some((k) => E.heard.has(k) )) || E.on.some((S) => S.secrets && E.words.some((w) => E.heard.has(S.id + ':' + w)) && [...E.heard].some((k) => (k.startsWith(S.id + ':') || k.startsWith(S.id + '|')) && !E.words.includes(k.slice(S.id.length + 1)))) },
};
// What is said at the second place, once they think they are alone.
const SECOND = {
  quarrel: ['Then tell your mother yourself. I will not write that letter again.', 'It was a hat, George. All this over a hat.', 'It was a horse, Walter. It was only ever a horse.', 'I have said I will pay. It was a game of cards.'].map((t) => 'quarrel:' + t),
  nine: ['nine:If anybody asks, you pushed me. Say it was the glass.', 'nine:And my papers?', 'nine:It is nothing. It was only the glass. Go and play.', 'nine:You are bleeding.'],
  fare: ['guest|follow.turn.0|diner|', 'guest|follow.turn.1|stranger|', 'guest|follow.turn.2|diner|'],
};
const TITLES = { letter: 'A letter for Peter Lang', locket: 'Clara Tennant’s locket', ring: 'Agnes Moir’s ring', broker: 'Silas Tully buys secrets' };
const CALLS = { coombes: 'You there. You look like somebody who can keep a letter closed.', boyd: 'Excuse me. A man on this ship has something of mine.', moir: 'You have not seen a ring, have you? I have been up and down these stairs.', crane: 'You have the look of a listener. I pay listeners.' };

export class SideQuests extends Play {
  constructor(E, roll, shape = {}) {
    super(E, roll, 'side'); this.shape = shape;
    const some = (a) => { a = [...a]; const out = []; while (out.length < EACH) out.push(a.splice(Math.floor(roll() * a.length), 1)[0]); return out; };
    const people = some(PEOPLE), dares = some(Object.keys(DARES)); this.q = {};
    for (const id of shape.pick || [...people, ...dares]) this._deal(id);
    this.begin(); this.ready = true;
    for (const p of Object.values(this.people)) p.free = true;      // they go up to the boats like everybody else
    this.pins = [];
  }

  _deal(id) {
    const q = { id, title: TITLES[id] || DARES[id].title, stage: 'open' }, put = (key, full, woman) => { this.cast(key, full, woman, woman ? 'Lifeboat 2' : 'Lifeboat 1'); const p = this.people[key]; if (p) p.at = this.E.place(); return !!p?.at; };
    let ok = true;
    if (id === 'letter') ok = put('coombes', 'Ruth Coombes', true) && put('lang', 'Peter Lang', false);
    else if (id === 'locket') { ok = put('boyd', 'Clara Tennant', true) && put('strand', 'Victor Strand', false); if (ok) this.things.push({ id: 'locket', what: 'the locket', title: 'Clara Tennant’s locket', value: 350, buyers: ['boyd'], holder: 'strand', stage: 'kept' }); }
    else if (id === 'ring') { ok = put('moir', 'Agnes Moir', true); const s = ok && this.E.place(); if (s) this.things.push({ id: 'ring', what: 'the ring', title: 'Agnes Moir’s ring', pick: 'Pick up a ring', value: 450, buyers: ['moir'], holder: 'hidden', stage: 'hidden', spot: { deck: s[0], x: s[1], z: s[2] } }); }
    else if (id === 'broker') ok = put('crane', 'Silas Tully', false);
    this.short = false;
    if (ok) this.q[id] = q;
  }

  *play() { for (const [k, p] of Object.entries(this.people)) if (p.at) this.go(k, [...p.at, this.roll() * 6.28]); yield () => false; }

  where([deck, x, z]) { return deck + ' Deck, ' + (this.L.shipLoader.getRoomAt(deck, x, z)?.name || 'by the stairs').replace(/^[A-G][- ]deck |,? [A-G][- ]deck$/gi, ''); }
  _place(key) { const n = this.n(key); return this.people[key].boarding ? 'on the Boat Deck' : n.errand?.there === false ? this.where(this.people[key].at) : this.where([n.deck, n.pos.x, n.pos.z]); }
  open(id) { return this.q[id]?.stage === 'open'; }

  _finish(id, pay, say) {
    const q = this.q[id]; if (!q || q.stage === 'done') return;
    q.stage = 'done'; if (pay) this.L._awardHaul(pay, '+' + money(pay) + ' · ' + q.title);
    this.L.audio?.playLeadTriggered?.(); this.E.step.toast('Side quest done · ' + q.title + (say ? ' · ' + say : '')); this.note('side quest: ' + id); this.L._updateLiveHudText?.();
  }

  // ---------------------------------------------------------------- what they say
  words(p) {
    const who = p.known ? p.full : p.n.name, q = this.q, thing = (id) => this.things.find((x) => x.id === id), go = (f) => () => { this.know(p.key); return f(); };
    if (p.key === 'coombes') {
      if (q.letter.stage === 'open') return { who, open: 'Mr Lang is ' + this._where2('lang') + '. Put it in his hand. Not my husband’s. Do not read it.', options: [{ text: 'I will see that he gets it.', tag: '[TAKE THE LETTER]', go: go(() => { q.letter.stage = 'on'; this.know('lang'); return { say: 'Thank you. You never met me.', toast: 'A letter for Peter Lang · ' + this._place('lang') }; }) }] };
      return { who, open: q.letter.stage === 'done' ? 'Then it is done. Thank you.' : 'Have you found him?', options: [] };
    }
    if (p.key === 'lang') {
      if (q.letter.stage !== 'on') return null;
      return { who, open: 'Yes? What is it?', options: [
        { text: 'This is for you. It has not been opened.', tag: '[$300]', go: () => { this._finish('letter', 300); return { say: 'Then you are the only honest person on this ship.' }; } },
        { text: 'This is for you. She writes very well.', tag: '[$480 · YOU READ IT]', go: () => { this.E.heard.add('side:letter'); this._finish('letter', 480); return { say: 'What do you want? Take it. Take that and forget her name.', heat: 15 }; } },
      ] };
    }
    if (p.key === 'boyd') {
      const x = thing('locket');
      if (x.holder === 'you') return { who, open: 'You have it. I can see the chain.', options: [{ text: 'It is yours.', tag: '[RETURN IT · $700]', go: go(() => { x.holder = 'boyd'; x.stage = 'kept'; this._finish('locket', 700 - x.value); return { say: 'It was my mother’s. Here. It is all I brought.' }; }) }] };
      if (q.locket.stage === 'done' || x.holder !== 'strand') return { who, open: 'Leave me be, please.', options: [] };
      return { who, open: 'Victor Strand. He is ' + this._where2('strand') + '. He took a locket off my neck on the stairs and it is in his pocket now.', options: q.locket.stage === 'open' ? [{ text: 'I will get it back.', tag: '[LIFT IT FROM HIM]', go: go(() => { q.locket.stage = 'on'; this.know('strand'); return { say: 'Do not let him see you coming.', toast: 'Victor Strand has the locket · ' + this._place('strand') }; }) }] : [] };
    }
    if (p.key === 'moir') {
      const x = thing('ring'); if (!x) return null;
      if (x.holder === 'you') return { who, open: 'You have found something. Please say you have.', options: [{ text: 'Is this it?', tag: '[RETURN IT · $800]', go: go(() => { x.holder = 'moir'; x.stage = 'kept'; this._finish('ring', 800 - x.value); return { say: 'Oh. Oh, you dear thing. My husband need never know.' }; }) }] };
      if (q.ring.stage === 'done' || x.holder !== 'hidden') return { who, open: 'I shall have to tell him in the morning.', options: [] };
      return { who, open: 'I had it on ' + this.where([x.spot.deck, x.spot.x, x.spot.z]) + '. I took off my gloves. After that I do not know.', options: q.ring.stage === 'open' ? [{ text: 'I will look for it.', tag: '[FIND THE RING]', go: go(() => { q.ring.stage = 'on'; return { say: 'It is not worth much to anybody but me.', toast: 'A ring, on the floor · ' + this.where([x.spot.deck, x.spot.x, x.spot.z]) }; }) }] : [] };
    }
    if (p.key === 'crane') {
      const have = this.L.goals?.forSale() || [];
      if (!have.length) return { who, open: 'I buy what people wish they had not said. Go and listen to somebody, then come back.', options: q.broker.stage === 'open' ? [{ text: 'I shall see what I hear.', tag: '[HE PAYS FOR SECRETS]', go: go(() => { q.broker.stage = 'on'; return { say: 'Do. They talk more after midnight.' }; }) }] : [] };
      return { who, open: 'Well? Who have you been standing behind?', options: have.slice(0, 3).map((d) => ({ text: d.who + ' ' + d.what + '.', tag: '[SELL · ' + money(d.sells) + ' · YOU GIVE IT UP]', go: go(() => { this.L.goals.sell(d); this.L._awardHaul(d.sells, '+' + money(d.sells) + ' · A secret sold'); this._finish('broker', 0); return { say: 'I should not have guessed it. Thank you.' }; }) })) };
    }
    return p.key === 'strand' && p.known ? { who, open: 'Do I know you?', options: [] } : null;
  }
  _where2(key) { return 'on ' + this._place(key).replace(/^on (the )?/, ''); }
  hint(p) { return p.key === 'strand' && this.holding(p.n) ? 'Keeps one hand on a pocket' : CALLS[p.key] && this._wants(p) ? 'Would like a word with somebody' : ''; }
  _wants(p) { const id = { coombes: 'letter', boyd: 'locket', moir: 'ring', crane: 'broker' }[p.key]; return id && this.q[id]?.stage === 'open'; }

  // ---------------------------------------------------------------- every frame
  follow(dt, t) { this.t = t; this.tick(dt); }      // who asks you, and what you have promised, is your own affair
  tick(dt) { const was = this.E.alone; this.E.alone = true; try { this._mine(dt); } finally { this.E.alone = was; } }
  _mine(dt) {
    const L = this.L; if (L.mode !== 'live') return this._pins([]);
    if ((this.next = (this.next || 0) - dt) <= 0) {
      this.next = 0.5;
      for (const [id, d] of Object.entries(DARES)) if (this.q[id]?.stage === 'open' && d.done(L, this.E)) this._finish(id, d.pay);
      for (const p of Object.values(this.people)) {
        if ((p.quiet = (p.quiet || 0) - 0.5) > 0 || !CALLS[p.key] || !this._wants(p) || this.gone(p.key) || p.n.talking || this.E.quietIn > 0 || !p.n.errand?.there && !p.boarding) continue;
        if (this.E._away(p.n) < NEAR && this.E._near(p.n) && !L.isModalOpen() && !L.heat.chase) { p.quiet = ASK_AGAIN; this.E.say(p.n, p.n.name, CALLS[p.key], 4); }
      }
    }
    const show = [];
    for (const p of Object.values(this.people)) {
      if (this.gone(p.key) || p.n.deck !== L.player.currentDeck || this.E._away(p.n) > SHOW || L.isModalOpen() || L.oneGlass.busy) continue;
      const x = this.things.find((q) => q.holder === 'you' && q.buyers.includes(p.key));
      const s = x ? p.full + ' · Return ' + x.what : p.key === 'lang' && this.q.letter.stage === 'on' ? 'Peter Lang · Give him the letter' : p.key === 'strand' && this.q.locket.stage === 'on' && this.holding(p.n) ? 'Victor Strand · Has the locket' : this._wants(p) ? 'Wants a word' : '';
      if (s) show.push([p.n.pos, s, p.n.deck]);
    }
    const r = this.things.find((x) => x.holder === 'hidden'); if (r && r.spot.deck === L.player.currentDeck && Math.hypot(r.spot.x - L.player.position.x, r.spot.z - L.player.position.z) < (this.q.ring?.stage === 'on' ? SHOW : 3) && !L.isModalOpen()) show.push([{ x: r.spot.x, y: L.player.position.y - 1.6, z: r.spot.z }, 'Something on the floor', r.spot.deck]);
    this._pins(show);
  }
  _pins(show) {
    const from = this.L.dom.pinAshworth;
    while (this.pins.length < show.length) { const e = from.cloneNode(true); e.removeAttribute('id'); e.querySelectorAll('[id]').forEach((c) => c.removeAttribute('id')); from.after(e); this.pins.push(e); }
    this.pins.forEach((e, i) => { if (!show[i]) { e.hidden = true; return; } const [pos, s, deck] = show[i], l = e.querySelector('.ls-pin-label'); if (l.textContent !== s) l.textContent = s; this.L._placePin(e, pos, 2.05, true, deck); });
  }
  end() { super.end(); for (const e of this.pins || []) e.remove(); this.pins = []; }

  rows() {
    const out = this.owned(), q = this.q;
    if (q.letter?.stage === 'on') out.push([false, 'Letter for Peter Lang · ' + this._place('lang')]);
    if (q.locket?.stage === 'on' && this.things.find((x) => x.id === 'locket')?.holder === 'strand') out.push([false, 'Lift Clara Tennant’s locket from Victor Strand · ' + this._place('strand')]);
    const r = this.things.find((x) => x.id === 'ring'); if (q.ring?.stage === 'on' && r.holder === 'hidden') out.push([false, 'Find Agnes Moir’s ring · ' + this.where([r.spot.deck, r.spot.x, r.spot.z])]);
    return out.slice(0, 3);
  }
  /** For the notes: what is known of each. */
  notes() { return Object.values(this.q).map((q) => [q.stage === 'done', DARES[q.id] ? q.title + ' · ' + DARES[q.id].say + ' · ' + money(DARES[q.id].pay) : q.stage === 'open' ? 'Somebody aboard wants a favour' : q.title]); }
  count() { const all = Object.values(this.q); return [all.filter((q) => q.stage === 'done').length, all.length]; }
  state() { return { ...super.state(), quests: Object.fromEntries(Object.values(this.q).map((q) => [q.id, q.stage])) }; }
}
