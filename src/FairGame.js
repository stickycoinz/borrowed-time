import { THREE as T } from './three.js?v=20261223-wheel1';
import { placeUrl } from './Place.js?v=20261223-wheel1';

/**
 * The game's own evening, played at the World's Fair. Walking, blending in, talking, lifting, fighting, hiding and the
 * law are the ship's code untouched. What belongs to the ship alone (her clock and her sinking, her strongbox, her sixteen
 * stories, her boats) is laid aside here, so that nothing of hers starts up in Chicago.
 */
const START = [-122, 0, 3, Math.PI / 2, 'Fair'];   // off the Englewood train, facing the grounds
export const FAIR_FROM = [START[0], START[2], START[3], START[4]];
const nothing = () => {}, still = (o, ...names) => { for (const n of names) if (o && typeof o[n] === 'function') o[n] = nothing; };

export function installFair({ living: L, shipLoader: s, lighting, npcManager: M, player, hud, scene }) {
  // ---- the ship's own business
  const fresh = L._freshRun.bind(L);
  L._freshRun = () => { const r = fresh(); Object.defineProperty(r, 'clockSec', { get: () => 0, set: nothing, enumerable: true }); r.fairSec = 0; return r; };
  L.run = L._freshRun();
  L._assignCast = () => { L.cast = { gossipA: null, gossipB: null, ashworth: null, holders: [] }; settle(M, s); };
  L.strongboxPos.set(9999, 0, 9999); L.gossipMidPos.set(9999, 0, 9999); for (const o of L.propGroup.children) o.visible = false;
  still(L.reception, 'newVoyage', 'update'); L.reception.block = () => '';
  still(L.oneGlass, 'newVoyage', 'update'); still(L.evening, 'newVoyage', 'update'); L.evening.rooms = () => [];
  still(L.goals, 'newVoyage', 'update'); still(L.hunter, 'update'); L.muster = { update: nothing, reset: nothing, handOver: nothing };
  still(L, '_updateOverhearing', '_waterNews', '_boatCover'); L.boats = [];

  // ---- what the screen says
  L._updateLiveHudText = () => {
    const d = L.dom, m = 20 * 60 + Math.floor((L.run.fairSec || 0) / 60), h = Math.floor(m / 60);
    d.clockVal.textContent = `${h > 12 ? h - 12 : h}:${String(m % 60).padStart(2, '0')} PM`; d.haulVal.textContent = '$' + Math.round(L.run.haul).toLocaleString('en-US');
    d.leadChip.classList.remove('danger'); d.leadChip.textContent = s.roomsById.get(player.currentRoom?.id)?.name || (s.district === 'englewood' ? 'Englewood' : 'The fairgrounds');
  };
  const tick = L.update.bind(L); L.update = (dt, step = dt) => { if (L.mode === 'live') L.run.fairSec += step; tick(dt, step); };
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
  lighting.outside = (deck, x, z) => s.outside(deck, x, z);
  lighting.ocean.visible = false; const c = (v) => new T.Color(v), R = lighting.rigs;
  // By lamplight a white city glows from below: pale stone and pale floors throw the light back up.
  Object.assign(R.out, { hemi: 0.95, sky: c(0x9aa0b4), ground: c(0xc79a66), keyI: 0.8, key: c(0xd6d3dc), fill: 0.7, fog: c(0x12131a), fogD: 0.003 });
  Object.assign(R.in, { hemi: 1.05, sky: c(0xffe2c0), ground: c(0xc9a57c), keyI: 2.1, fogD: 0.004, env: 0.5 });
}

// ---- the crowd ------------------------------------------------------------------------------------------------
/** Some of the visitors sit down, and some stand talking in pairs: the level marks the places. Everybody else keeps strolling. */
function settle(M, s) {
  // The ship's players of parts (its card tables, its stewards) are plain visitors here.
  for (const n of M.npcs) if (!n.down) { n.isStaticCrowd = n.seated = n.casinoGuest = false; n.party = null; }
  const taken = new Set(), y = (m) => m.pos[1], pull = ['Fair.vienna', 'Fair.beerhall', 'Fair.cafe', 'Englewood.restaurant'];
  const free = (deck) => M.npcs.find((n) => n.role === 'passenger' && n.deck === deck && !taken.has(n) && !n.down);
  const put = (m, seated, face) => {
    const n = free(m.deck); if (!n) return; taken.add(n);
    n.pos.set(m.pos[0], y(m), m.pos[2]); n.root.position.copy(n.pos); n.facing = n.model.rotation.y = face; n.seated = seated; n.isStaticCrowd = true; n._leg = null; n.seatHipFixed = undefined; n.stopIdx = 0;
  };
  const ms = s.data.markers, seats = ms.filter((m) => m.kind === 'seat' && pull.includes(m.room));
  seats.filter((_, i) => i % 5 !== 4).slice(0, 18).forEach((m) => put(m, true, m.heading || 0));
  const pairs = new Map(); for (const m of ms) if (m.kind === 'meet' && m.group) (pairs.get(m.group) || pairs.set(m.group, []).get(m.group)).push(m);
  for (const [a, b] of pairs.values()) if (a && b) { put(a, false, Math.atan2(b.pos[0] - a.pos[0], b.pos[2] - a.pos[2])); put(b, false, Math.atan2(a.pos[0] - b.pos[0], a.pos[2] - b.pos[2])); }
}

/** On the ship's front page: the way to the other place. */
export function placeLink(fair) {
  const row = document.getElementById('btnStepAboard')?.parentElement; if (!row) return;
  const b = Object.assign(document.createElement('button'), { id: 'btnPlace', type: 'button', textContent: fair ? 'Back to the Titanic' : 'World’s Fair · early look' });
  b.onclick = () => { location.href = placeUrl(!fair); }; row.append(b);
}
