import { THREE as T } from './three.js?v=20261223-wheel1';
import { installNight } from './FairNight.js?v=20261223-wheel1';
import { fairBook } from './FairStories.js?v=20261223-wheel1';
import { inVienna } from './FairVienna.js?v=20261223-wheel1';
import { inBeer } from './FairBeer.js?v=20261223-wheel1';
import { inCafe, power } from './FairCafe.js?v=20261223-wheel1';
import { installVault } from './FairVault.js?v=20261223-wheel1';
import { installRide } from './FairWheel.js?v=20261223-wheel1';
import { stall, installStall } from './FairStall.js?v=20261223-wheel1';
import { turnOut } from './Knots.js?v=20261223-wheel1';
import { company, smallTables } from './FairGuests.js?v=20261223-wheel1';
import { placeUrl } from './Place.js?v=20261223-wheel1';

/**
 * The game's own evening, played at the World's Fair. Walking, blending in, talking, lifting, fighting, hiding and the
 * law are the ship's code untouched. What belongs to the ship alone (her clock and her sinking, her strongbox, her sixteen
 * stories, her boats) is laid aside here, so that nothing of hers starts up in Chicago.
 */
const START = [-122, 0, 3, Math.PI / 2, 'Fair'];   // off the Englewood train, facing the grounds
export const FAIR_FROM = [START[0], START[2], START[3], START[4]];
const nothing = () => {}, still = (o, ...names) => { for (const n of names) if (o && typeof o[n] === 'function') o[n] = nothing; };

export function installFair({ living: L, shipLoader: s, lighting, npcManager: M, player, hud, scene, fx }) {
  lighting.place = (deck, x, z) => { power(!!s.powerOff); return s.powerOff ? null : inCafe(deck, x, z) ? 'cafe' : inVienna(deck, x, z) ? 'vienna' : inBeer(deck, x, z) ? 'beer' : null; };
  smallTables(s); s.level = () => fx.quality; s.hour = () => (L.run.fairSec || 0) / 3;
  // ---- the ship's own business
  const fresh = L._freshRun.bind(L);
  L._freshRun = () => { const r = fresh(); Object.defineProperty(r, 'clockSec', { get: () => 0, set: nothing, enumerable: true }); r.fairSec = 0; return r; };
  L.run = L._freshRun();
  L._assignCast = () => { L.cast = { gossipA: null, gossipB: null, ashworth: null, holders: [] }; L.casting.release(); wheel.reset(); booth.reset(); night.begin(); settle(M, s); turnOut(M); company(M, s); vault.begin(); };
  L.strongboxPos.set(9999, 0, 9999); L.gossipMidPos.set(9999, 0, 9999); for (const o of L.propGroup.children) o.visible = false;
  still(L.reception, 'newVoyage', 'update'); L.reception.block = () => '';
  still(L.oneGlass, 'newVoyage'); L.oneGlass.update = (dt) => talk(L, dt);   // of Celia Venn's evening only the talk panel is wanted
  // The Fair's own stories, on the Fair's own clock. Parts go to people who are near where a story starts.
  M.sees = (a, b) => L.raid?.clear(a, b) !== false;   // stone walls are stone walls
  L.evening.move(fairBook(L)); const cast = L.casting.take.bind(L.casting); L.casting.take = (woman, dice) => { const near = L.casting.near, all = M.npcs; if (!near) return cast(woman, dice); const by = all.filter((n) => n.deck === 'Fair' && !n.part).map((n) => [Math.hypot(n.pos.x - near[0], n.pos.z - near[1]) + (n.twinOf != null ? 90 : 0) + (n.regular ? 200 : 0), n]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); for (let k = 24; k <= by.length + 24; k += 24) { M.npcs = by.slice(0, k); let n = null; try { n = cast(woman, dice); } finally { M.npcs = all; } if (n) return n; } return null; };
  const hears = L.evening._near.bind(L.evening); L.evening._near = (n) => { const W = L.wheel, me = W.riders.get('you'); if (!me) return hears(n); const r = [...W.riders].find(([k]) => L.evening.on.some((q) => q.people?.[k]?.n === n))?.[1], d = r ? Math.abs(r.car - me.car) % 36 : 9; return L.mode === 'live' && Math.min(d, 36 - d) < 2; };
  L._afterwards = (dt, real) => L.evening.update(dt, real); L._finishVoyage = () => night.finish(null);   // the others play on
  still(L.hunter, 'update'); L.muster = { update: nothing, reset: nothing, handOver: nothing };
  still(L, '_updateOverhearing', '_waterNews', '_boatCover'); L.boats = [];

  // ---- what the screen says
  const tick = L.update.bind(L); L.update = (dt, step = dt) => { if (L.mode === 'live') { night.step(step); wheel.step(Math.min(step, 0.25)); vault.step(step); booth.step(step); } else if (L.mode === 'payout' && L.match?.on) { night.world(step); L.wheel.step(Math.min(step, 0.25)); vault.guard(); } else if (L.mode === 'staging') L.wheel.step(dt); if (L.mode !== 'staging') vault.hang(); L.wheel.group.visible = shed.visible = s.district === 'fair' && !night.indoors; tick(dt, step); night.after(step); };
  const page = L.dom.stage, when = page.querySelector('.ls-when'); if (when) when.textContent = 'World’s Fair, Chicago · 1893';
  const aboard = document.getElementById('btnStepAboard'); if (aboard) aboard.textContent = 'Enter the fair';
  document.getElementById('btnClassicContract')?.remove(); document.getElementById('btAgain')?.remove();
  document.title = 'Borrowed Time · The World’s Fair';

  // ---- trains
  s.travel = async ({ x, y, z, h, deck, type, to }) => {
    const c = L.hideout.curtain; c.className = 'down'; await new Promise((r) => setTimeout(r, 520));
    await L.takedown.teleport(x, y, z, h, deck); L.tpCam.snapTo(player.position, h - Math.PI);
    await new Promise((r) => setTimeout(r, type === 'chute' ? 200 : 700)); c.className = 'up';
    hud.showToast(type === 'chute' ? 'You land in the laundry bin · There is no way back up it' : 'You have come to ' + to);
  };

  // ---- the night over Chicago
  lighting.outside = (deck, x, z) => !!L.night?.away || s.outside(deck, x, z);
  lighting.ocean.visible = false; const c = (v) => new T.Color(v), R = lighting.rigs;
  // By lamplight a white city glows from below: pale stone and pale floors throw the light back up.
  Object.assign(R.out, { hemi: 0.95, sky: c(0x9aa0b4), ground: c(0xc79a66), keyI: 0.8, key: c(0xd6d3dc), fill: 0.7, fog: c(0x12131a), fogD: 0.003 });
  Object.assign(R.in, { hemi: 1.05, sky: c(0xffe2c0), ground: c(0xc9a57c), keyI: 2.1, fogD: 0.004, env: 0.5 });
  const wheel = installRide({ living: L, shipLoader: s, player, hud }); scene.add(L.wheel.group); s.walkers = () => M.npcs;
  const night = installNight({ living: L, shipLoader: s, lighting, npcManager: M, player, hud, scene }); L.night = night;
  const vault = L.vault = installVault({ living: L, shipLoader: s, npcManager: M, player, hud }); L.evening.step.extra.push(vault);
  const shed = stall(); scene.add(shed); const booth = L.stall = installStall({ living: L, shipLoader: s, player, hud });
}

/** Lines and answers run on the game's clock, and nobody grows more suspicious of you while you stand and talk (OneGlass.js). */
function talk(L, dt) {
  const O = L.oneGlass, k = O.talk; if (O.busy) { if (O.calm == null) O.calm = L.heat.value; else if (L.heat.value > O.calm) L.heat.value = O.calm; } else O.calm = null;
  if (k && !k.opts && (k.left -= dt) <= 0) O._next();
}

// ---- the crowd ------------------------------------------------------------------------------------------------
/** Some of the visitors sit down, and some stand talking in pairs: the level marks the places. Everybody else keeps strolling. */
function settle(M, s) {
  // The ship's players of parts (its card tables, its stewards) are plain visitors here.
  for (const n of M.npcs) if (!n.down) { n.isStaticCrowd = n.seated = n.casinoGuest = false; n.party = null; }
  // Two of the Guard on one beat walk side by side, not one inside the other.
  const beats = new Map(); for (const n of M.npcs) {
    if (!['guard', 'officer'].includes(n.role) || !n.routine?.length || n.beside) continue; const k = n.deck + n.routine.map((r) => r.pos.join()).join('|'); const i = beats.get(k) || 0; beats.set(k, i + 1); if (!i) continue;
    const a = n.routine[0].pos, b = (n.routine[1] || n.routine[0]).pos, d = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, w = 0.95 * Math.ceil(i / 2) * (i % 2 ? 1 : -1), still = b[0] === a[0] && b[2] === a[2], sx = still ? w : w * (b[2] - a[2]) / d, sz = still ? 0 : -w * (b[0] - a[0]) / d; n.beside = true;
    n.routine = n.routine.map((r) => { const [x, z] = M._nearestFree(r.pos[0] + sx, r.pos[1], r.pos[2] + sz) || [r.pos[0], r.pos[2]]; return { ...r, pos: [x, r.pos[1], z] }; }); n.pos.x = n.routine[n.stopIdx % n.routine.length].pos[0]; n.pos.z = n.routine[n.stopIdx % n.routine.length].pos[2]; n.root.position.copy(n.pos); n._leg = null; n.first = { routine: n.routine, pos: n.pos.clone(), deck: n.deck };
  }
  const taken = new Set(), y = (m) => m.pos[1], pull = ['Fair.vienna', 'Fair.beerhall', 'Fair.cafe', 'Englewood.restaurant'];
  const free = (deck) => M.npcs.find((n) => n.role === 'passenger' && n.deck === deck && !taken.has(n) && !n.down);
  const put = (m, seated, face) => {
    const n = free(m.deck); if (!n) return; taken.add(n);
    n.pos.set(m.pos[0], y(m), m.pos[2]); n.root.position.copy(n.pos); n.facing = n.model.rotation.y = face; n.seated = seated; n.isStaticCrowd = true; n._leg = null; n.seatHipFixed = undefined; n.stopIdx = 0;
  };
  const ms = s.data.markers, seats = ms.filter((m) => m.kind === 'seat' && pull.includes(m.room));
  seats.filter((_, i) => i % 5 !== 4).slice(0, 18).forEach((m) => put(m, true, (m.heading || 0) + Math.PI));   // the level's heading is the chair's back
  const pairs = new Map(); for (const m of ms) if (m.kind === 'meet' && m.group) (pairs.get(m.group) || pairs.set(m.group, []).get(m.group)).push(m);
  for (const [a, b] of pairs.values()) if (a && b) { put(a, false, Math.atan2(b.pos[0] - a.pos[0], b.pos[2] - a.pos[2])); put(b, false, Math.atan2(a.pos[0] - b.pos[0], a.pos[2] - b.pos[2])); }
}

/** On the ship's front page: the way to the other place. */
export function placeLink(fair) {
  const row = document.getElementById('btnStepAboard')?.parentElement; if (!row) return;
  const b = Object.assign(document.createElement('button'), { id: 'btnPlace', type: 'button', textContent: fair ? 'Back to the Titanic' : 'World’s Fair' });
  b.onclick = () => { location.href = placeUrl(!fair); }; row.append(b);
}
