// Borrowed Time · SIDE QUESTS AT THE FAIR. Six an evening: three people out of four who want something, and three dares out of four.
//
//   letter   carry it to Englewood on the train, read or unread      ride    go up the Wheel with somebody who will not go alone
//   keys     lift them off a man of the Guard for an exhibitor        press   she buys what you have overheard tonight
//   They work the way the ship's do (SideQuests.js) and pay into the haul, so you still have to get out with it.
import { FairPlay } from './FairPlay.js?v=20261223-wheel1';
import { SideQuests } from './SideQuests.js?v=20261223-wheel1';
import { money } from './Play.js?v=20261223-wheel1';
import { lightBox, prizeWatch, jewelCase } from './FairThings.js?v=20261223-wheel1';
import { CAGE } from './FairLion.js?v=20261223-wheel1';
const IRON = 'Castle3.vault.door';

const NEAR = 5, SHOW = 13, ASK_AGAIN = 25, PEOPLE = ['letter', 'ride', 'keys', 'press'], GATE = [-180, -68.4];
const second = (E) => E.on.some((S) => S.id !== 'side' && E.words?.some((w) => E.heard.has(S.id + ':' + w)) && [...E.heard].some((k) => k.startsWith(S.id + ':') && !E.words.includes(k.slice(S.id.length + 1))));
export const FAIR_DARES = {
  stall: { title: 'A steady hand', pay: 250, say: 'Win at the shooting stall on the Midway', done: (L) => !!L.run.stall?.won },
  clean: { title: 'Three without a sound', pay: 300, say: 'Three thefts in a row that nobody sees', done: (L) => L.style.book.streak >= 3 },
  quarrel: { title: 'Hear them out', pay: 250, say: 'Hear two people quarrel, then follow them and hear the rest', done: (L, E) => second(E) },
  guard: { title: 'Out of uniform', pay: 300, say: 'Get into the pocket of a man of the Guard', done: (L) => [...L.run.pickpocketedIds].some((id) => { const n = L.npcManager.npcs.find((q) => q.id === id); return n && ['guard', 'officer'].includes(n.role); }) || !!L.run.guardKeys },
};
const TITLES = { letter: 'A letter to Englewood', ride: 'Somebody to go up with', keys: 'A Guard’s keys', press: 'The Evening Post buys secrets' };
const WANTS = { ida: 'letter', may: 'ride', crosby: 'keys', adair: 'press' };
const CALLS = { ida: 'Excuse me. Are you going anywhere near Englewood tonight?', may: 'It is very high, is it not? I have been standing here an hour.', crosby: 'You there. You look like somebody who is good with his hands. Or hers.', adair: 'I write for the Evening Post. I pay for what I cannot print.' };

export class FairErrands extends FairPlay {
  constructor(E, roll, shape = {}) {
    super(E, roll, shape || {}, 'side', {}, null); const some = (a, k) => { a = [...a]; const out = []; while (out.length < k && a.length) out.push(a.splice(Math.floor(roll() * a.length), 1)[0]); return out; };
    this.q = {}; for (const id of shape?.pick || [...some(PEOPLE, 3), ...some(Object.keys(FAIR_DARES), 3)]) this._deal(id);
    if (!shape?.pick) for (const id of Object.keys(FAIR_DARES)) if (!this.q[id] && Object.keys(this.q).length < 6) this._deal(id);   // too few people about tonight to ask you
    this.begin(); this.ready = true; for (const p of Object.values(this.people)) { p.free = true; p.leave = 0; } if (this.people.man) this.people.man.boat = null; this.pins = [];
  }
  _deal(id) {
    const E = this.E, M = this.L.npcManager, q = { id, title: TITLES[id] || FAIR_DARES[id].title, stage: 'open' };
    const put = (key, full, woman, near, n) => { E.L.casting.near = near; this.cast(key, full, woman, undefined, n); E.L.casting.near = null; const p = this.people[key]; if (p) p.at = E.book.place(E.open, near, 0); return !!p?.at; };
    const some = (list) => list[Math.floor(this.roll() * list.length)]; let ok = true;
    if (id === 'letter') {
      const home = M.npcs.filter((n) => n.deck === 'Englewood' && n.role === 'passenger' && !n.part && !n.down && !n.bt29?.tpl?.female), n = some(home); ok = !!n && put('ida', 'Ida Novak', true, [[-118, -20], [-60, 10], [-110, 20]][Math.floor(this.roll() * 3)]);
      if (ok) { this.cast('josef', 'Josef Novak', false, undefined, n); this.people.josef.at = ['Englewood', ...M._nearestFree([6, 18, 44][Math.floor(this.roll() * 3)], 0, 596.4)]; }
    } else if (id === 'ride') ok = put('may', 'May Ellery', true, [-176, -52]);
    else if (id === 'keys') { const law = M.npcs.filter((n) => n.role === 'guard' && n.deck === 'Fair' && !n.part && !n.down && n.routine.some((r) => Math.abs(r.pos[0]) < 70)), n = some(law); ok = !!n && put('crosby', 'Walter Crosby', false, [-40, -26]); if (ok) { this.cast('man', n.name, false, null, n); this.things.push({ id: 'keys', what: 'a ring of keys', title: 'The Guard’s keys', value: 60, buyers: ['crosby'], holder: 'man', stage: 'kept' }); } }
    else if (id === 'press') ok = put('adair', 'Rose Adair', true, [-60, 0]);
    this.short = false; if (ok) this.q[id] = q;
  }
  *play() { for (const [k, p] of Object.entries(this.people)) if (p.at) this.go(k, [...p.at, this.roll() * 6.28]); yield () => false; }

  where([deck, x, z]) { const r = this.L.shipLoader.getRoomAt(deck, x, z)?.name; return deck === 'Englewood' ? 'Englewood, ' + (r || '63rd Street') : r || 'The fairgrounds'; }
  _place(key) { const n = this.n(key); return this.people[key].way ? 'On the way out' : this.where([n.deck, n.pos.x, n.pos.z]); }

  words(p) {
    const who = p.known ? p.full : p.n.name, q = this.q, keys = this.thing('keys'), go = (f) => () => { this.know(p.key); return f(); };
    if (p.key === 'ida') {
      if (q.letter.stage === 'open') return { who, open: 'My brother is building a house for a doctor, in Englewood. He writes every week. He has not written for five. Will you give him this? I cannot get away.', options: [{ text: 'I will take it to him.', tag: '[TAKE THE LETTER]', go: go(() => { q.letter.stage = 'on'; this.know('josef'); return { say: 'Josef Novak. He will be in the street there, he does not like it indoors. Thank you.', toast: 'A letter for Josef Novak · Take the train to Englewood' }; }) }] };
      return { who, open: q.letter.stage === 'gone' ? 'Somebody has taken it for me already. You are kind.' : q.letter.stage === 'done' ? 'He is alive? He is well? Oh, thank you.' : 'It is one stop on the train. Please.', options: [] };
    }
    if (p.key === 'josef') {
      if (q.letter.stage !== 'on') return null;
      return { who, open: 'I do not know you. What is it?', options: [
        { text: 'It is from Ida. I have not opened it.', tag: '[$450]', go: () => { this._finish('letter', 450); return { say: 'Ida! You came all this way for that? Take this. And do not stay on this street after dark.' }; } },
        { text: 'It is from Ida. She wants to know why you stopped writing.', tag: '[$650 · YOU READ IT]', go: () => { this.E.heard.add('side:novak'); this._finish('letter', 650); return { say: 'Because I built him a room with no handle on the inside. Take the money. Tell her that I am well. Tell her that.', heat: 15 }; } }] };
    }
    if (p.key === 'may') {
      if (q.ride.stage === 'open') return { who, open: 'I have the money for it. I have had it in my hand since six o’clock. I cannot make myself get in alone.', options: [{ text: 'Then come up with me.', tag: '[TAKE HER UP THE WHEEL]', go: go(() => { q.ride.stage = 'on'; this.go('may', ['Fair', GATE[0] + 1, GATE[1] + 3.4, Math.PI], 1.4); return { say: 'Would you? I shall wait by the gate. Get in first, and I will follow you.', toast: 'May Ellery is waiting at the Wheel · Get into a car and she will follow' }; }) }] };
      return { who, open: ['done', 'gone'].includes(q.ride.stage) ? 'I could see the whole of it. I could see my own street.' : 'After you. I shall be right behind you.', options: [] };
    }
    if (p.key === 'crosby') {
      if (keys.holder === 'you') return { who, open: 'You have them. I can hear them.', options: [{ text: 'These are the ones, I think.', tag: '[HAND THEM OVER · $550]', go: go(() => { keys.holder = 'crosby'; keys.stage = 'kept'; this._finish('keys', 550 - keys.value); return { say: 'Those are the ones. Here, out of the first drawer I open. You never saw me, and I never saw a padlock.' }; }) }] };
      if (q.keys.stage === 'done' || keys.holder !== 'man') return { who, open: 'Then I shall have to ask them for it. They will enjoy that.', options: [] };
      return { who, open: 'The Guard has put a padlock on my stand, over a matter of rent. Tonight’s takings are behind it. One of them has the key on his belt.', options: q.keys.stage === 'open' ? [{ text: 'Which one of them?', tag: '[LIFT A GUARD’S KEYS]', go: go(() => { q.keys.stage = 'on'; return { say: 'He walks up and down by the water as if he had dug it himself. From behind, I should think. He never looks round.', toast: 'A man of the Guard has the keys · ' + this._place('man') }; }) }] : [] };
    }
    if (p.key === 'adair') {
      const have = this.L.goals?.forSale() || [];
      if (!have.length) return { who, open: 'I buy what people wish they had not said. Stand behind somebody who is quarrelling, and then come and find me.', options: q.press.stage === 'open' ? [{ text: 'I shall see what I hear.', tag: '[SHE PAYS FOR SECRETS]', go: go(() => { q.press.stage = 'on'; return { say: 'Do. Names, if you can get them.' }; }) }] : [] };
      return { who, open: 'You have a face like a full notebook. Well?', options: have.slice(0, 3).map((d) => ({ text: d.who + ' ' + d.what + '.', tag: '[SELL · ' + money(d.sells) + ' · YOU GIVE IT UP]', go: go(() => { this.L.goals.sell(d); this.L._awardHaul(d.sells, '+' + money(d.sells) + ' · A secret sold'); this._finish('press', 0); return { say: 'And with that face. Thank you. I shall say I had it from a waiter.' }; }) })) };
    }
    return null;
  }
  hint(p) { return p.key === 'man' && this.holding(p.n) ? 'A ring of keys on his belt' : CALLS[p.key] && this._wants(p) ? 'Would like a word with somebody' : ''; }
  _wants(p) { return !!WANTS[p.key] && this.open(WANTS[p.key]); }
  taken(x) { if (x.id === 'keys') this.L.run.guardKeys = true; }

  // ---- up the Wheel with her
  *_up(by) {
    const W = this.L.wheel, n = this.n('may'), me = W.riders.get(W.whose(by)); if (!me) { this.riding = false; yield () => false; return; } const car = me.car, x0 = n.pos.x, z0 = n.pos.z, far = Math.hypot(x0 - GATE[0], z0 + 68.4) / 1.9; let u = 0; n.errand?.free();
    yield (dt) => { W.held = Math.max(W.held, 2); u = Math.min(1, u + dt / Math.max(0.3, far)); n.pos.x = x0 + (GATE[0] - x0) * u; n.pos.z = z0 + (-68.4 - z0) * u; n.huntSpeed = 1.8; n.facing = n.model.rotation.y = Math.atan2(GATE[0] - x0, -68.4 - z0); return u === 1; };
    u = 0; yield (dt) => { W.held = Math.max(W.held, 2); u = Math.min(1, u + dt / 1.9); n.pos.x = GATE[0]; n.pos.z = -68.4 - 4.5 * u; n.pos.y = u > 0.6 ? 0.12 : 0; n.huntSpeed = 1.6; n.facing = n.model.rotation.y = Math.PI; return u === 1; };
    n.huntSpeed = 0; n.seated = true; n.seatHipFixed = 0.6; if (n.bt29) { n.bt29.seatStyle = 'SitRest'; n.bt29.seatHip = 0.6; } const full = W.with(car).map((k) => W.riders.get(k).seat); W.board('may', [1, 2, 0, 3].find((k) => !full.includes(k)) ?? 1, car);
    yield () => W.round(car) > 0.12; yield* this.talkOver(['may', null, 'Oh. Oh, we are moving. Say something. Say anything at all.']); yield () => W.round(car) > 0.4;
    yield* this.talkOver(['may', null, 'Look at it. All of that, and it is only plaster.'], ['may', null, 'Look, there. The two men outside the treasury are changing over. They do it at eight, and nobody minds the door.']); this.high = true;
    yield () => W.halted && W.low === car && W.round(car) < 0.03; W.held = Math.max(W.held, 7); this._down(n); u = 0; yield (dt) => { u = Math.min(1, u + dt / 2.2); W.held = Math.max(W.held, 2); n.pos.x = GATE[0] + 0.7 * u; n.pos.z = -72.9 + 5 * u; n.pos.y = u < 0.5 ? 0.12 : 0; n.huntSpeed = 1.7; n.facing = n.model.rotation.y = 0; return u === 1; };
    n.huntSpeed = 0; n.pos.y = 0; this.riding = false; this.landed = true; yield this.say('may', null, 'I did it. Take this, I was going to spend it on being frightened.'); this.rest('may'); yield () => false;
  }
  _down(n) { const W = this.L.wheel; W.leave('may'); n.seated = false; n.seatHipFixed = undefined; if (n.bt29) n.bt29.seatStyle = n.bt29.seatHip = null; }
  _wheel() {
    const W = this.L.wheel, p = this.people.may; if (!p || !W) return; const n = p.n;
    if (W.riders.has('may')) { const q = W.seat('may', this._q ??= {}); n.pos.set(q.x, q.y, q.z); n.root.position.copy(n.pos); n.facing = n.model.rotation.y = q.h; n.huntSpeed = 0; return; }
    const q = this.q.ride, mine = this.with_ === (W.me?.() || 'you'); if (mine && this.high && !this._told) { this._told = true; this.L.vault?.told(); }
    if (this.landed && q && ['on', 'open'].includes(q.stage)) { if (mine) this._finish('ride', 400, 'She went up'); else q.stage = 'gone'; }
    if (this.q.ride?.stage === 'on' && !this.riding && !this.landed && W.riders.has('you') && W.halted && W.low === W.riders.get('you').car && !this.gone('may') && !n.talking && Math.hypot(n.pos.x - GATE[0], n.pos.z - GATE[1]) < 9) { this.riding = true; this.with_ = W.me?.() || 'you'; this.cut('_up', this.with_); }
  }
  immune(n) { return this.people.may?.n === n && this.riding; }

  prop(o, x, y, z, h = 0) { o.position.set(x, y, z); o.rotation.y = h; this.L.wheel.group.parent.add(o); (this._stood ??= []).push(o); return o; }
  /** What stands about the Fair stands there every evening, whether or not anything is going to happen to it. */
  _furnish() {
    if (this._set) return; this._set = true; const off = (id) => !this.E.on.some((s) => s.id === id), q = this.L.shipLoader.portalsById.get(IRON); if (q) q.strong = true;
    if (off('lamp')) this.prop(lightBox(), -90, 1.1, -50).userData.lit(0); if (off('clock')) this.prop(prizeWatch(), -4.75, 1.1, -38, Math.PI).userData.open(false); if (off('lion')) this.prop(jewelCase(), -207.35, CAGE.floor, -26.45, 0.4);
  }
  /** The strong room at the hotel opens to patience, also on an evening when nobody is ever shown it (DoctorsGuest has its own way with it). */
  reach(p) {
    const I = this.L.interaction, q = this.L.shipLoader.portalsById.get(IRON); if (p.currentDeck !== 'Castle3' || !q?.locked || I.doorStates.get(IRON) || p.position.z > 617 || Math.hypot(p.position.x - 26, p.position.z - 616.4) > 1.7 || this.E.on.some((s) => s.id === 'guest')) return null;
    return { say: 'Work the strong-room dial', hold: 9, go: () => { q.locked = false; I.setDoorOpen(IRON, true, true); this.E.step.toast('The strong room is open'); } };
  }
  _mine(dt) {
    const L = this.L; this._furnish(); this._wheel(); if (L.mode !== 'live') return this._pins([]);
    if ((this.next = (this.next || 0) - dt) <= 0) {
      this.next = 0.5; for (const [id, d] of Object.entries(FAIR_DARES)) if (this.q[id]?.stage === 'open' && d.done(L, this.E)) this._finish(id, d.pay);
      for (const p of Object.values(this.people)) { if ((p.quiet = (p.quiet || 0) - 0.5) > 0 || !CALLS[p.key] || !this._wants(p) || this.gone(p.key) || p.n.talking || this.E.quietIn > 0 || !p.n.errand?.there) continue; if (this.E._away(p.n) < NEAR && this.E._near(p.n) && !L.isModalOpen() && !L.heat.chase && !L.wheel?.riders.has('you')) { p.quiet = ASK_AGAIN; this.E.say(p.n, p.n.name, CALLS[p.key], 4); } }
    }
    const show = []; for (const p of Object.values(this.people)) {
      if (this.gone(p.key) || p.n.deck !== L.player.currentDeck || this.E._away(p.n) > (p.key === 'josef' || p.key === 'may' ? 26 : SHOW) || L.isModalOpen() || L.oneGlass.busy || this.riding && p.key === 'may' || L.stall?.on()) continue;
      const x = this.things.find((q) => q.holder === 'you' && q.buyers.includes(p.key)), s = x ? p.full + ' · Hand over ' + x.what : p.key === 'josef' && this.q.letter.stage === 'on' ? 'Josef Novak · Give him the letter' : p.key === 'may' && this.q.ride.stage === 'on' ? 'May Ellery · Get into a car' : p.key === 'man' && this.q.keys.stage === 'on' && this.holding(p.n) ? 'He has the keys' : this._wants(p) ? 'Wants a word' : ''; if (s) show.push([p.n.pos, s, p.n.deck]);
    }
    this._pins(show);
  }
  end() { const n = this.people.may?.n; if (n && this.L.wheel?.riders.has('may')) this._down(n); super.end(); for (const e of this.pins || []) e.remove(); this.pins = []; for (const o of this._stood || []) o.removeFromParent(); this._stood = null; }

  rows() {
    const out = [], q = this.q, x = this.thing('keys'); if (q.letter?.stage === 'on') out.push([false, 'Letter for Josef Novak · ' + this._place('josef')]); if (q.ride?.stage === 'on') out.push([false, 'Take May Ellery up the Wheel']);
    if (q.keys?.stage === 'on') { if (x.holder === 'man') out.push([false, 'Lift the Guard’s keys · ' + this._place('man')]); else if (x.holder === 'you') out.push([false, 'Take the keys to Walter Crosby · ' + this._place('crosby')]); } return out.slice(0, 3);
  }
  notes() { return Object.values(this.q).map((q) => [q.stage === 'done', FAIR_DARES[q.id] ? q.title + ' · ' + FAIR_DARES[q.id].say + ' · ' + money(FAIR_DARES[q.id].pay) : q.stage === 'open' ? 'Somebody at the Fair wants a favour' : q.title]); }
}
for (const k of ['open', '_finish', '_pins', 'tick', 'follow', 'count', 'state']) FairErrands.prototype[k] = SideQuests.prototype[k];
