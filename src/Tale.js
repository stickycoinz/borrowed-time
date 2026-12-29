// Borrowed Time · Living Ship: what is different about tonight.
//
//   Every voyage has its own mark (name, treasure, the person who plays him, where he walks), its own pair of
//   gossips and starting place, its own cabin prizes, and guests who have traded places. Every third voyage the
//   gossips give away a cabin job instead of the strongbox. The story goes by voyage number, so nothing comes
//   round again for eight voyages; people, loot and dial numbers are rolled.
//   The code still calls the mark "ashworth": he was the only one for a long time.
import { FAIR } from './Place.js?v=20261223-wheel1';
import { cabinName, prizeName } from './Jobs.js?v=20261223-wheel1';
import { clubGuest } from './Salon.js?v=20261223-wheel1';

// one: a single stone, for the piece he wore at dinner.
export const MARKS = [
  { owner: 'Lord Ashworth', short: 'Ashworth', wife: 'Lady Ashworth', gems: 'diamonds', one: 'diamond', piece: 'clasp', value: 2000 },
  { owner: 'Colonel Strickland', short: 'Strickland', wife: 'Mrs. Strickland', gems: 'rubies', one: 'ruby', piece: 'ring', value: 1700 },
  { owner: 'Count Orlov', short: 'Orlov', wife: 'Countess Orlov', gems: 'emeralds', one: 'emerald', piece: 'stickpin', value: 2400 },
  { owner: 'Mr. Vandermeer', short: 'Vandermeer', wife: 'Mrs. Vandermeer', gems: 'sapphires', one: 'sapphire', piece: 'ring', value: 1900 },
  { owner: 'Judge Whitlock', short: 'Whitlock', wife: 'Mrs. Whitlock', gems: 'opals', one: 'opal', piece: 'stickpin', value: 1600 },
  { owner: 'Sir Percival Crane', short: 'Crane', wife: 'Lady Crane', gems: 'rubies', one: 'ruby', piece: 'clasp', value: 2200 },
  { owner: 'Baron Falk', short: 'Falk', wife: 'Baroness Falk', gems: 'diamonds', one: 'diamond', piece: 'ring', value: 2600 },
  { owner: 'Senator Boyd', short: 'Boyd', wife: 'Mrs. Boyd', gems: 'emeralds', one: 'emerald', piece: 'clasp', value: 1800 },
];
const LADIES = ['Lady Evelyn', 'Mrs. Ramsay', 'Miss Cole', 'Lady Harcourt', 'Mrs. Dray'];
const GENTS = ['Mr. Sterling', 'Dr. Moss', 'Major Kemp', 'Mr. Byrne', 'Mr. Alder', 'Captain Shaw', 'Mr. Pryce'];

const F = 0, B = Math.PI, E = Math.PI / 2, W = -Math.PI / 2;     // facing +z, -z, +x, -x
// Where you come aboard and where the two gossips stand, 3 to 4 m ahead of you.
export const OPENINGS = [
  { spawn: [0.95, 4.2, B], a: [0.55, 0.35, F], b: [0.55, 1.45, B] },         // the gallery, looking forward
  { spawn: [0.2, -7.2, W], a: [-4.9, -7.0, E], b: [-3.8, -7.0, W] },         // towards Reception
  { spawn: [2.7, 0, E], a: [6.35, 0, E], b: [7.45, 0, W] },                  // in the saloon, between the tables
  { spawn: [0.6, -5.4, F], a: [0.5, -1.9, F], b: [0.5, -0.8, B] },           // the gallery, looking aft
  { spawn: [0.3, 5.6, W], a: [-4.8, 5.2, E], b: [-3.7, 5.2, W] },            // the aft end, by the stairs
];
// Where he strolls: there and back.
const WALKS = [
  [[3.45, 3.1], [3.45, -1.4]],
  [[-1.0, 13.0], [-1.0, 18.5]],
  [[-6.5, 6.4], [-1.5, 6.4]],
  [[8.5, 0.0], [5.0, -3.0]],
  [[-3.0, -9.0], [0.8, -8.6]],
  [[0.8, 7.6], [0.2, 2.6]],
  [[4.0, 3.0], [8.5, 3.0]],
];
const BEATS = [
  [[-0.6, -4.2], [-0.9, 1.0]], [[0.2, 7.4], [0.9, 5.0]], [[-1.0, -13.0], [-1.0, -18.0]],
  [[-5.5, 4.6], [-2.0, 6.8]], [[-8.6, -6.0], [-3.0, -8.0]], [[3.0, -5.8], [8.0, -5.8]], [[-1.2, 12.4], [-6.0, 12.0]],
];

// What the pair say, by phase: before the shudder, after it, and once the boats are loading. {N} first dial number.
const ABOUT_BOX = [
  [['“Ashworth’s diamonds?”', '“Reception box. He kept the key.”', '“First turn, {N}.”'],
   ['“He locked them up himself.”', '“Ashworth? At Reception?”', '“Yes. I saw the dial. {N} first.”'],
   ['“She wore no diamonds tonight.”', '“In the Reception box. Ashworth has the key.”', '“And it starts at {N}.”'],
   ['“Guess what’s in that strongbox.”', '“Ashworth’s diamonds. He told everyone!”', '“He even dialled aloud. {N}.”'],
   ['“Poor Ashworth. He pats that key all night.”', '“The Reception strongbox?”', '“I could open it myself. {N}, then two more.”']],
  [['“Feel that jolt?”', '“Ashworth’s key! His box at Reception!”', '“The dial starts at {N}.”'],
   ['“The glasses are still shaking.”', '“Ashworth went straight for his key.”', '“For the Reception box. {N} first.”']],
  [['“Forget the diamonds!”', '“Ashworth has the Reception key!”', '“{N} first. Now run!”'],
   ['“He’ll go back for them, you know.”', '“To Reception? For diamonds?”', '“{N} first, he kept saying. Come on!”']],
];
const ABOUT_CABIN = [
  ['“Have you watched {H} tonight?”', '“Never without that cabin key.”', '“{P}, in {C}. Imagine!”'],
  ['“{H} would not leave it with the purser.”', '“Leave what?”', '“{P}. Just lying there, in {C}!”'],
  ['“{C}. I saw it with my own eyes.”', '“Saw what?”', '“{P}! And {H} walks about with the key.”'],
];

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const cash = (n) => '$' + n.toLocaleString('en-US');

export function rollTale(k) {
  const m = MARKS[k % MARKS.length];
  return { ...m, k, opening: OPENINGS[k % OPENINGS.length], walk: WALKS[k % WALKS.length], beats: [BEATS[k % BEATS.length], BEATS[(k + 1 + k % 3) % BEATS.length]],
    lady: LADIES[k % LADIES.length], gent: GENTS[k % GENTS.length], about: k % 3 === 2 ? 'cabin' : 'box' };
}

/** The dialogue is written about Lord Ashworth and his diamonds. This makes it about tonight's mark. */
export function tell(s, t) {
  if (!t || !s || t.k % MARKS.length === 0) return s;
  return s.replace(/diamond clasp/g, t.one + ' ' + t.piece).replace(/Diamond clasp/g, cap(t.one) + ' ' + t.piece).replace(/\bclasp\b/g, t.piece)
    .replace(/Lady Ashworth/g, t.wife).replace(/Lord Ashworth/g, t.owner).replace(/Ashworth/g, t.short)
    .replace(/diamonds/g, t.gems).replace(/Diamonds/g, cap(t.gems));
}

/** The three lines the pair say. job: the cabin job they give away, when that is their subject. */
export function overheard(t, phase, number, job) {
  const pick = (list) => list[Math.floor(t.k / 2) % list.length];
  if (t.about === 'cabin' && job) return ABOUT_CABIN[Math.floor(t.k / 3) % ABOUT_CABIN.length].map((s) => s.replace('{H}', job.holderName).replace(/^(“?)\{C\}/, (_, q) => q + cap(cabinName(job.room))).replace('{C}', cabinName(job.room)).replace('{P}', cap(prizeName(job))));
  const lines = pick(ABOUT_BOX[phase]);
  return lines.map((s) => tell(s.replace(/(^“|[.!?] )\{N\}/, (_, q) => q + cap(number)).replace('{N}', number), t));
}

export const boxLine = (t) => cap(t.one) + ' ' + t.piece + ' · ' + cash(t.value - 200);

// ---------------------------------------------------------------- who plays whom
const KEEP = ['name', 'deck', 'routine', 'stopIdx', 'waitTimer', 'speed', 'isStaticCrowd', 'facing'];
const strolls = (n, L) => n.role === 'passenger' && !clubGuest(n) && !n.seated && !n.isStaticCrowd && !n.transit && !n.casinoGuest && (FAIR || !n.cabinGuest) && !n.post &&
  n !== L.raid?.quarry && n !== L.raid?.hunter && n.routine?.length > 1;
const roll = (a) => a[Math.floor(Math.random() * a.length)];

export class Casting {
  constructor(L) { this.L = L; this.played = new Set(); this.kept = new Map(); }

  /** Last voyage's players get their own names and walks back. */
  release() {
    for (const [n, o] of this.kept) {
      const { pos, ...rest } = o;
      Object.assign(n, rest); n.pos.copy(pos); n.root.position.copy(pos); n.model.rotation.y = n.facing; n._leg = null;
      if (n.base) n.base.locked = false;
    }
    this.kept.clear();
  }

  /** Someone who has not had a part lately. Not one of your twins: a part must not be mistaken for the crowd. */
  take(woman, dice) {   // dice: an evening's own rolls (Evening.js), so the same seed picks alike
    const L = this.L, all = (L.npcManager?.npcs || []).filter((n) => n.bt29 && strolls(n, L) && !this.kept.has(n) && (woman == null || !!n.bt29.tpl.female === woman));
    const score = (n) => (!dice && this.played.has(n.id) ? 0 : 4) + (n.twinOf != null ? -9 : n.echo?.includes('cut') ? 0 : 2) + (n.deck === 'D' ? 0 : 1.5) + (dice || Math.random)() * 2;
    const n = all.map((o) => [score(o), o]).sort((a, b) => b[0] - a[0])[0]?.[1];
    if (!n) return null;
    this.kept.set(n, { pos: n.pos.clone(), ...Object.fromEntries(KEEP.map((f) => [f, n[f]])) });
    if (this.played.size > 25) this.played.clear();
    this.played.add(n.id);
    return n;
  }

  /** Guests on each deck trade walks, and everyone starts somewhere else along theirs. */
  shuffle(tale) {
    const L = this.L, M = L.npcManager; if (!M) return;
    const o = tale.opening, clear = [o.spawn, o.a, o.b], used = [];
    const decks = new Map();
    for (const n of M.npcs) if (strolls(n, L)) { if (!decks.has(n.deck)) decks.set(n.deck, []); decks.get(n.deck).push(n); }
    for (const list of decks.values()) {
      const walks = list.map((n) => n.routine);
      for (let i = walks.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [walks[i], walks[j]] = [walks[j], walks[i]]; }
      list.forEach((n, i) => { n.routine = walks[i]; n.stopIdx = 0; n._leg = null; });   // their old stop may not exist on the new walk
    }
    for (const n of M.npcs) {
      if (n.seated || n.isStaticCrowd || n.transit || n.casinoGuest || n.cabinGuest || n.post || n === L.raid?.quarry || n === L.raid?.hunter || !(n.routine?.length > 1)) continue;
      const free = (x, z) => !(n.deck === 'D' && clear.some((c) => Math.hypot(c[0] - x, c[1] - z) < 2.2)) && !used.some((u) => u[2] === n.deck && Math.hypot(u[0] - x, u[1] - z) < 1);
      for (let tries = 0; tries < 6; tries++) {
        const k = Math.floor(Math.random() * n.routine.length), s = n.routine[k];
        if (!s?.pos || (s.deck && s.deck !== n.deck)) continue;
        const [x, z] = M._nearestFree(s.pos[0], n.pos.y, s.pos[2]);
        if (!free(x, z)) continue;
        n.pos.set(x, n.pos.y, z); n.root.position.copy(n.pos); n.stopIdx = (k + 1) % n.routine.length; n.waitTimer = Math.random() * 3; n._leg = null;
        n.facing = n.model.rotation.y = s.heading ?? n.facing;
        used.push([x, z, n.deck]);
        break;
      }
    }
  }
}

// ---------------------------------------------------------------- loose loot
// Values move, and some of it is simply not there tonight. Never the club's C Deck cabins (its jobs point at them),
// a job's prize, or the vault stations.
const GONE = 0.28;
export function stockShip(L) {
  const i = L.interaction;
  for (const m of L.shipLoader.data.markers) {
    if (m.kind !== 'loot' || m.job || m.fixed || /^VAULT STATION/.test(m.label || '')) continue;
    if (m.usual === undefined) m.usual = m.value ?? null;
    const base = m.usual ?? 150, f = 0.6 + Math.random() * 0.9;
    m.value = Math.max(20, Math.round(base * f / 10) * 10);
    const second = m.jewel ? m.id.endsWith('.jewel1') : m.usual === null;
    if (second && !/^C\.cabin/.test(m.room) && Math.random() < GONE) { i.lootCollected.add(m.id); if (m.display) m.display.visible = false; }
  }
}
/** Usual prices back, before the next roll of jobs (a job's prize is found by having none). */
export function unstockShip(L) {
  for (const m of L.shipLoader.data.markers) if (m.usual !== undefined) { if (m.usual === null) delete m.value; else m.value = m.usual; }
}
