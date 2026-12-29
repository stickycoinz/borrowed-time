// Borrowed Time · THE FIRST JOB, and what the card in the corner tells you to do.
//
//   A newcomer, alone, is shown one thing at a time on a real job: listen, blend in, take the key, open the box, get away. The card says the
//   next step and moves on when it has been done, however it was done. Your gun and your tools stay out of sight until they are any use.
//   It is over when the job is done, when the boats open, or when you skip it (Esc). "How to play" starts it again.
//   In a match the card says what your contract wants of you now. It knows no more than the ring does.
import { FAIR } from './Place.js?v=20261223-wheel1';
import { keyFor } from './Keys.js?v=20261223-wheel1';
import { cabinName, prizeName } from './Jobs.js?v=20261223-wheel1';
const STORE = 'bt.first', BLEND = 2, LAST = 14, FIRE = 480;
const read = () => { try { return localStorage.getItem(STORE); } catch { return null; } }, write = (v) => { try { localStorage.setItem(STORE, v); } catch { /* private window */ } };
// "Hold E" and "press Space" are written with the usual keys: Keys.js puts yours in. Anything else asks keyFor.
const over = (j) => j.stage === 'done' || j.stage === 'lost', cap = (s) => s.replace(/^./, (c) => c.toUpperCase());
const LIFT = () => 'Get behind them and hold E, then choose Lift. Press Space when the needle is in the gold.';

/** A crewman other than the steward with an eye on you, when you are standing at the box. */
const watched = (L) => (L._canInteractSafe() ? L.reception.watchers().find((n) => n !== L.reception.clerk) : null);
const blend = { id: 'blend', done: (F) => F.blended >= BLEND, say: () => ['Blend in', 'Hold Space beside two or more people. While you are one of a group, nobody takes any notice of you.'] };
const SHIP = [
  { id: 'listen', done: (F, L) => L._heardPair() || L._gossipGone(), say: () => ['Listen to the two guests ahead', 'Walk with ' + ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(keyFor).join(' ') + ' and look with the mouse. Stand to one side of them, where they cannot see you.'] },
  blend,
  { id: 'lift', done: (F, L, r, j) => (j ? j.stage !== 'known' : r.hasAshworthKey || r.safeCracked || r.boxEmpty || L.boxDrowned), say: (L, r, j) => ['Take the key from ' + (j ? j.holderName : r.tale.owner), LIFT()] },
  { id: 'open', done: (F, L, r, j) => (j ? over(j) : r.safeCracked || r.boxEmpty || L.boxDrowned), say: (L, r, j) => (j ? ['Open ' + cabinName(j.room), 'Follow the gold marker. Press E at the door, then take ' + prizeName(j) + '.']
    : ['Open the Reception box', watched(L) ? watched(L).name + ' can see you. Wait until nobody of the crew is looking.' : L.reception.atDesk ? 'The steward is watching it. Wait for him to walk off, or throw coins with ' + keyFor('Digit1') + ' to turn his head.' : 'Nobody is at the desk. Follow the gold marker and press E.']) },
  { id: 'away', done: (F) => F.shown >= LAST, say: (L, r) => [r.haul > 0 ? 'Now get it off the ship' : 'Now find something else to steal', 'The lifeboats open at 12:05, up on the Boat Deck. Until then, steal whatever you like. ' + keyFor('KeyJ') + ' shows your notes.'] },
];
const THERE = [
  { id: 'lift', done: (F, L, r) => r.haul > 0, say: () => ['Pick somebody’s pocket', 'Walk with ' + ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(keyFor).join(' ') + '. ' + LIFT()] },
  blend,
  { id: 'away', done: (F) => F.shown >= LAST, say: () => ['Now fill your pockets', 'The rides out start at 8:11 PM. Miss them all and you lose the lot. ' + keyFor('KeyJ') + ' shows your notes.'] },
];

export class FirstJob {
  constructor(living) { this.L = living; this.steps = null; this.at = 0; }
  get on() { return !!this.steps; }
  get step() { return this.steps?.[this.at].id || ''; }
  /** Your gun and tools are no use yet. */
  get bare() { return this.on && !['open', 'away'].includes(this.step); }
  begin(match) {
    const v = read(), yes = !match && (v === 'again' || !v && !this.L.profile.runs);
    this.steps = yes ? FAIR ? THERE : SHIP : null; this.at = 0; this.blended = this.shown = 0; this.ended = this.moved = false;
  }
  again() { write('again'); }
  skip() { if (!this.on) return; this.steps = null; this.ended = true; write('done'); }
  update(dt) {
    if (!this.on) return; const L = this.L, r = L.run;
    if (FAIR ? (r.fairSec || 0) >= FIRE : r.icebergHit) return this.skip();
    if (L.mingle?.mode) this.blended += dt; if (this.step === 'away') this.shown += dt;
    const j = FAIR ? null : L._gossipJob();
    while (this.on && this.steps[this.at].done(this, L, r, j)) if (++this.at >= this.steps.length) { this.at--; this.skip(); }
  }
  /** What the card says instead of the usual line, or null. */
  card() {
    const L = this.L, r = L.run; if (!r || L.dom.leadChip.classList.contains('danger') || L.takedown?.brig?.inside) return null;
    if (this.on) { const [head, how] = this.steps[this.at].say(L, r, FAIR ? null : L._gossipJob()); return { at: 'First job · ' + (this.at + 1) + ' of ' + this.steps.length, head: cap(head), how }; }
    const M = L.match; if (!M?.on || M.pvp.finished || (FAIR ? (r.fairSec || 0) >= FIRE : r.icebergHit)) return null;
    const D = M.pvp.deals, say = D.what.textContent, out = (head, how) => ({ at: 'Your contract', head, how });
    if (M.pvp.dying || M.deal?.seats.length < 2) return null;
    if (D.target == null || !say) return !D.given ? out('Act like a guest', 'Walk, do not run. In a moment you will be told who to kill, and somebody will be told to kill you.')
      : r.leadTriggered || r.jobs?.some((j) => ['known', 'key'].includes(j.stage)) ? null : out('Your next target is on the way', 'Until then, steal something, or hold Space in a group to blend in.');
    const far = /^(.*?), (above|below)$/.exec(say);
    if (far) return out('Go to ' + far[1].replace(/^Lower/, 'the Lower').replace(/^Boat/, 'the Boat'), 'Your target is ' + far[2] + ' you. The stairs are on the plan, and ' + keyFor('KeyM') + ' opens it.');
    if (say === 'Very close') return out('Your target is one of these people', 'Match the picture. Get behind them and hold E for the knife. Kill a passer-by and you lose the contract.');
    return /^(Close|Not far|A long way off)$/.test(say) ? out('Follow the ring to your target', 'Walk like everybody else. Somebody is looking for you too.') : out('Go to ' + say.replace(/^The /, 'the '), 'That is where your target is.');
  }
}
