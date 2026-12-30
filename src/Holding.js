// Borrowed Time · Living Ship: the crowd that waits on B and C Deck.
//
// Everyone used to go straight up at the 12:05 alarm, so from 12:17 C Deck had no guests at all, B Deck a handful,
// and nobody was left to blend in with while you worked the cabins. Now the stewards hold people on B and C
// until their boats are called: guests who live there, guests on their way up from below, and some who come back
// down from A and Boat Deck for their things. They stand and talk in groups, and move between them.
// People who copy the player's look (NPCManager.applyCrowdLook) are taken first and dealt out one to a group.
// From 12:26 they are called up a few at a time and climb the stairs like everyone else.
// Another 16 guests stay in their cabins until the alarm (NPCManager CABIN_GUESTS). Half of them are the player's double.
const HOLD = { C: 18, B: 18 };                         // guests wanted on each deck, in groups of up to four
const CALLED = { C: [276, 298], B: [284, 310] };       // clock seconds (276 = 12:26): the first and last to go
const ROOMS = { C: ['C.hall', 'C.stairfore', 'C.stairaft', 'C.hall', 'C.aft1port', 'C.aft1stbd'],
  B: ['B.hall', 'B.stairfore', 'B.stairaft', 'B.hall', 'B.aft1port', 'B.aft1stbd'] };
const BOAT_KEEPS = 9;                                  // the boats need people too (Muster.js)
const DEPTH = { Lower: 0, F: 1, E: 2, D: 3, C: 4, B: 5, A: 6, Boat: 7 };

export const lookalike = (n) => (n.echo?.includes('cut') ? 4 : 0) + (n.echo?.includes('hair') ? 2 : 0) + (n.echo?.includes('skin') ? 1 : 0);

// Where each group stands: clear floor, off the stairs and away from the walls, groups at least 4 m apart.
export function spots(M, deck, list = ROOMS[deck]) {
  const data = M.shipLoader.data, out = []; M.navSystem.asking = new Map();
  for (const id of list) {
    const room = data.rooms.find(r => r.id === id); if (!room) continue;
    let best = null;
    for (let seed = 1; seed <= 6; seed++) for (const s of M.navSystem._roomLoop(room, deck, seed * 31 + out.length, data) || []) {
      const [x, y, z] = s.pos;
      if (out.some(g => Math.hypot(g.x - x, g.z - z) < 4)) continue;
      const ring = [];
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, px = x + Math.sin(a) * .85, pz = z + Math.cos(a) * .85; if (M._free(px, y, pz)) ring.push([px, pz, a + Math.PI]); }
      if (!best || ring.length > best.ring.length) best = { x, y, z, room: id, ring, n: 0 };
      if (ring.length === 8) break;
    }
    if (best && best.ring.length >= 4) out.push(best);
  }
  M.navSystem.asking = null;
  // each group's neighbour: somewhere to stroll to
  for (const g of out) g.next = out.filter(o => o !== g && Math.hypot(o.x - g.x, o.z - g.z) < 13).sort((a, b) => Math.hypot(a.x - g.x, a.z - g.z) - Math.hypot(b.x - g.x, b.z - g.z))[0] || g;
  return out;
}

/** At the alarm: choose who waits where. free(n) says who may be asked. Returns the ids chosen. */
export function plan(M, free) {
  const held = new Set(), all = M.npcs.filter(n => n.role === 'passenger' && free(n));
  const first = (a, b) => lookalike(b) - lookalike(a) || (a.id * 7) % 13 - (b.id * 7) % 13;
  const lady = n => !!n.bt29?.tpl?.female;
  for (const deck of ['C', 'B']) {
    const groups = spots(M, deck); if (!groups.length) continue;
    const chosen = [], take = (list, max = 99) => { for (const n of list.sort(first)) { if (chosen.length >= HOLD[deck] || max-- <= 0) break; if (!held.has(n)) { held.add(n); chosen.push(n); } } };
    const home = all.filter(n => n.deck === deck && !n.cabinGuest).sort(first);
    // the last three who live here go straight up, so the stairs stay busy
    take(home.slice(0, Math.max(0, home.length - 3)));
    take(all.filter(n => n.cabinGuest && n.deck === deck));
    take(all.filter(n => DEPTH[n.deck] < DEPTH.C), 3);
    take(all.filter(n => n.deck === 'A' && !lady(n)), 3);
    take(all.filter(n => n.deck === 'Boat' && !lady(n)), Math.max(0, all.filter(n => n.deck === 'Boat' && !held.has(n)).length - BOAT_KEEPS));
    chosen.sort(first).forEach((n, i) => {
      const g = groups[i % groups.length], k = g.n++, [from, to] = CALLED[deck];
      n.hold = { deck, g, k, call: from + (to - from) * ((i * 7) % chosen.length) / chosen.length };
      n.leaveAt = n.deck === deck ? 2 + (i * 5) % 26 : 4 + (i * 3.7) % 34;
      n.down2 = DEPTH[n.deck] > DEPTH[deck];
    });
  }
  return held;
}

// The corridor side of a cabin door.
function doorstep(M, d) {
  const at = s => [d.pos[0] + Math.sin(d.facing) * s, d.pos[2] + Math.cos(d.facing) * s], hall = M.shipLoader.data.rooms.find(r => (r.id === d.a || r.id === d.b) && r.access === 'public');
  const inside = ([x, z]) => { const X = hall.polygon.map(q => q[0]), Z = hall.polygon.map(q => q[1]); return x > Math.min(...X) && x < Math.max(...X) && z > Math.min(...Z) && z < Math.max(...Z); };
  return hall && !inside(at(.75)) ? at(-.75) : at(.75);
}

/** A cabin guest steps out: by a cabin door the player cannot see, or straight into the group if the player is elsewhere. */
export function comeOut(M, n) {
  const p = M.watcher;
  if (!p || p.deck !== n.deck) { n.stashed = false; return gather(M, n, false); }
  M._cabinDoors ||= M.shipLoader.data.portals.filter(d => d.leaf && d.locked && (d.roles || []).includes('occupant'));
  const y = M.shipLoader.getDeckFloor(n.deck), g = n.hold.g;
  const door = M._cabinDoors.filter(d => Math.abs(d.pos[1] - y) < 1).map(d => {
    const [hx, hz] = doorstep(M, d); return { hx, hz, far: Math.hypot(hx - g.x, hz - g.z) };
  }).sort((a, b) => a.far - b.far).find(q => Math.hypot(q.hx - p.x, q.hz - p.z) > 4 && M.collisionWorld.sight(n.deck, { x: p.x, y: y + 1.5, z: p.z }, { x: q.hx, y: y + 1.5, z: q.hz }, .02) !== 1);
  if (!door) { n.leaveAt += 3; return; }   // every door is in view: try again shortly
  n.stashed = false; n.pos.set(door.hx, y, door.hz);
  gather(M, n, true);
}

/** Arrived on the deck where they wait: join the group. walked = the player may be watching, so no jump. */
export function gather(M, n, walked) {
  const { deck, g, k } = n.hold, y = M.shipLoader.getDeckFloor(deck);
  const at = (o, j, wait, turn = 0) => { const [x, z, h] = o.ring[j % o.ring.length], heading = h + turn; return { pos: [x, y, z], deck, heading, wait }; };
  n.held = true; n.climbing = false; n.out = false; n.down2 = false; n.st = null; n.path = null; n.flight = null; n.hopAt = null; n._leg = null; n.huntSpeed = 0;
  n.speed = n._pre?.speed || 1.2;               // nobody runs here: they were told to wait
  // One in three strolls over to the next group and back; the others stay, so a group is never fewer than two.
  n.routine = k % 3 === 2 && g.next !== g ? [at(g, k * 3, 14 + (n.id * 5) % 17), at(g.next, 1, 7 + (n.id * 3) % 9)]
    : [at(g, k * 3, 9 + (n.id * 5) % 11), at(g, k * 3, 4 + n.id % 5, .7)];
  n.stopIdx = 0; n.waitTimer = 0; n.leaveAt = 0;               // held: hold.call decides (_evacStep)
  if (!walked) { n.pos.set(...n.routine[0].pos); n.facing = n.model.rotation.y = n.routine[0].heading; n.waitTimer = 2 + (n.id * 5) % 17; }
}
