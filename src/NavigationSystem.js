import { FAIR } from './Place.js?v=20261223-wheel1';
/**
 * Marker-based NavigationSystem over ship.json v11 rooms, markers, portals, and stairs.
 * Builds per-deck routines & cross-deck stair waypoint chains for NPCs.
 */
const SPAWN_X = 0.95, SPAWN_Z = 6.40, SPAWN_CLEAR_R = 3.8;
const nearSpawnD = (m) => m && m.deck === 'D' && Math.hypot(m.pos[0] - SPAWN_X, m.pos[2] - SPAWN_Z) < SPAWN_CLEAR_R;

// Which rooms each role mingles in (room loops). Officers and sailors keep their patrol loops.
const ROOM_KINDS = {
  passenger: ['promenade', 'hall', 'lounge', 'bar', 'smoking', 'library', 'dining', 'club', 'reception', ...(FAIR ? ['exhibit', 'shop'] : [])],
  waiter: ['dining', 'bar', 'lounge', 'club', 'smoking'],
  steward: ['hall', 'service', 'reception'],
  cook: ['kitchen'],
};
function polyArea(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s / 2); }
function inPoly(p, x, z) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
function edgeDist(p, x, z) { let d = Infinity; for (let i = 0; i < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length]; const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)); d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz)); } return d; }
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export class NavigationSystem {
  constructor(shipLoader) {
    this.shipLoader = shipLoader;
    this.markersByDeck = new Map();
    this.patrolLoops = new Map(); // group -> sorted markers[]
    this.meetPairs = new Map();   // group -> [a, b]
    this.roleSpots = new Map();   // role -> markers[]
    this.publicSpotsByDeck = new Map();
    this._index();
  }

  _index() {
    const markers = this.shipLoader.data.markers || [];
    for (const m of markers) {
      if (!this.markersByDeck.has(m.deck)) this.markersByDeck.set(m.deck, []);
      this.markersByDeck.get(m.deck).push(m);

      if (m.kind === 'patrol' && m.group) {
        if (!this.patrolLoops.has(m.group)) this.patrolLoops.set(m.group, []);
        this.patrolLoops.get(m.group).push(m);
      }
      if (m.kind === 'meet' && m.group) {
        if (!this.meetPairs.has(m.group)) this.meetPairs.set(m.group, []);
        this.meetPairs.get(m.group).push(m);
      }
      if (m.roles && m.roles.length) {
        for (const r of m.roles) {
          if (!this.roleSpots.has(r)) this.roleSpots.set(r, []);
          this.roleSpots.get(r).push(m);
        }
      }
      if (m.kind === 'stand' || m.kind === 'seat' || m.kind === 'serve' || m.kind === 'waypoint' || m.kind === 'landing') {
        if (!this.publicSpotsByDeck.has(m.deck)) this.publicSpotsByDeck.set(m.deck, []);
        this.publicSpotsByDeck.get(m.deck).push(m);
      }
    }
    for (const arr of this.patrolLoops.values()) {
      arr.sort((a, b) => (a.order || 0) - (b.order || 0));
    }
  }

  /**
   * Generates a multi-stop schedule for an NPC of a given role & home deck.
   * Uses real authored patrol loops, meet pairs, work/serve spots, and deck waypoints.
   */
  buildRoutine(role, preferredDeck, seedIndex) {
    // Guards & Officers prefer real patrol loops
    if (role === 'guard' || role === 'officer') {
      const loops = [...this.patrolLoops.values()].filter(arr => arr.length >= 2 && arr[0].deck === preferredDeck);
      if (loops.length) {
        const chosen = loops[seedIndex % loops.length];
        let startOffset = 0;
        if (preferredDeck === 'D') {
          const farIdx = chosen.findIndex(m => !nearSpawnD(m));
          if (farIdx > 0) startOffset = farIdx;
        }
        return chosen.map((_, k) => {
          const m = chosen[(k + startOffset) % chosen.length];
          return { pos: m.pos, deck: m.deck, wait: 1.8, heading: m.heading || 0, marker: m };
        });
      }
    }

    // Build a 3-to-5 stop loop on the preferred deck from role spots + public spots
    const deckSpots = (this.publicSpotsByDeck.get(preferredDeck) || []);
    const roleMatches = (this.roleSpots.get(role) || []).filter(m => m.deck === preferredDeck);
    let pool = roleMatches.length >= 2 ? [...roleMatches, ...deckSpots.slice(0, 8)] : deckSpots;
    if (preferredDeck === 'D') {
      const clearPool = pool.filter(m => !nearSpawnD(m));
      if (clearPool.length >= 2) pool = clearPool;
    }
    if (!pool.length) {
      const floor = this.shipLoader.getDeckFloor(preferredDeck);
      return [
        { pos: [0, floor, 4], deck: preferredDeck, wait: 3, heading: 0 },
        { pos: [0, floor, -4], deck: preferredDeck, wait: 3, heading: Math.PI },
      ];
    }

    const stops = [];
    const count = Math.min(4, Math.max(2, pool.length));
    for (let i = 0; i < count; i++) {
      const m = pool[(seedIndex * 3 + i * 5) % pool.length];
      stops.push({
        pos: m.pos,
        deck: m.deck,
        wait: m.kind === 'seat' || m.kind === 'meet' ? 5.5 : 2.5,
        heading: m.heading || 0,
        marker: m,
      });
    }
    return stops;
  }

  // ---- Room loops: people who mingle inside one room ------------------------------------------
  // Deck-wide stop pools make people walk straight lines between far-apart spots, into walls. A room
  // loop keeps all stops inside one room, and every leg is checked to stay inside the room polygon and
  // clear of furniture colliders, so straight-line walking works. Rooms fill by area (see ROOM_KINDS).
  resetRoomFill() { this._roomFill = new Map(); }

  buildRoomRoutine(role, deck, seed) {
    const kinds = ROOM_KINDS[role];
    if (!kinds) return null;
    const data = this.shipLoader.data;
    const rooms = (data.rooms || []).filter(r => r.deck === deck && kinds.includes(r.kind) &&
      (role === 'cook' || role === 'steward' ? true : r.access === 'public') && polyArea(r.polygon) >= 12 &&
      !/stair/i.test(r.id + ' ' + (r.name || '')));   // nobody loiters on the stairs the player runs
    if (!rooms.length) return null;
    this._roomFill ??= new Map();
    // Fill the room that is emptiest for its size (area^0.7: big halls get more, not all). If a room has
    // no clear loop (furniture, stairs, narrow), try the next one.
    const ranked = rooms.map(r => [((this._roomFill.get(r.id) || 0) + 1) / Math.pow(polyArea(r.polygon), 0.7) / (this.shipLoader.crowdPull?.[r.id] ?? 1), r]).sort((a, b) => a[0] - b[0]);
    for (const [, r] of ranked) {
      const loop = this._roomLoop(r, deck, seed, data);
      if (loop) { this._roomFill.set(r.id, (this._roomFill.get(r.id) || 0) + 1); return loop; }
    }
    return null;
  }

  _roomLoop(best, deck, seed, data) {
    const rand = mulberry(seed * 7919 + 17);
    const xs = best.polygon.map(q => q[0]), zs = best.polygon.map(q => q[1]);
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    // Furniture, walls, rails and doors that overlap body height (0.3-1.5 m up). Floor slabs don't count, nor does anything too far
    // from this room to touch it: the alarm asks this about a hundred times in one step.
    const cols = this.asking?.get(best) || (data.colliders || []).filter(c => c.deck === deck && c.type !== 'floor' &&
      c.center[1] - c.size[1] / 2 < best.floor + 1.5 && c.center[1] + c.size[1] / 2 > best.floor + 0.3 &&
      c.center[0] + c.size[0] / 2 + 0.5 > x0 && c.center[0] - c.size[0] / 2 - 0.5 < x1 && c.center[2] + c.size[2] / 2 + 0.5 > z0 && c.center[2] - c.size[2] / 2 - 0.5 < z1); this.asking?.set(best, cols);   // kept while one question is being asked (Holding.js)
    // In halls a stop keeps 0.9 m from the walls, so a person standing there still leaves room to pass.
    const wall = best.kind === 'hall' ? 0.9 : 0.55;
    // Staircases can stand inside a hall (the grand staircase does): keep 1 m clear of every flight here.
    const flights = (data.stairs || []).filter(s => s.from_deck === deck || s.to_deck === deck);
    const onStair = (x, z) => flights.some(s => {
      const [ax, , az] = s.bottom, [bx, , bz] = s.top, dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      return Math.hypot(x - ax - u * dx, z - az - u * dz) < (s.width || 2) / 2 + 1.0;
    });
    const free = (x, z) => inPoly(best.polygon, x, z) && edgeDist(best.polygon, x, z) > wall && !onStair(x, z) &&
      !cols.some(c => Math.abs(x - c.center[0]) < c.size[0] / 2 + 0.4 && Math.abs(z - c.center[2]) < c.size[2] / 2 + 0.4);
    const clearLeg = (a, b) => { for (let k = 1; k < 12; k++) { const t = k / 12; if (!free(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t)) return false; } return true; };
    const stops = [];
    for (let tries = 0; tries < 160 && stops.length < 4; tries++) {
      const p = [x0 + rand() * (x1 - x0), best.floor, z0 + rand() * (z1 - z0)];
      if (!free(p[0], p[2])) continue;
      const prev = stops[stops.length - 1]?.pos;
      if (prev && (Math.hypot(p[0] - prev[0], p[2] - prev[2]) < 1.5 || !clearLeg(prev, p))) continue;
      if (stops.length === 3 && !clearLeg(p, stops[0].pos)) continue;
      stops.push({ pos: p, deck, wait: 2.5 + rand() * 5, heading: rand() * Math.PI * 2 });
    }
    if (stops.length < 2) return null;
    if (stops.length > 2 && !clearLeg(stops[stops.length - 1].pos, stops[0].pos)) stops.length = 2;
    stops.room = best.id;
    return stops;
  }

  /**
   * Computes a gentle local separation force so NPCs don't stack on top of each other or the player.
   */
  computeSeparation(npc, allNpcs, playerPos) {
    let sx = 0;
    let sz = 0;
    const minDist = 1.20;
    const minDistSq = minDist * minDist;

    for (const other of allNpcs) {
      if (other === npc || !other.visible || other.deck !== npc.deck) continue;
      const dx = npc.pos.x - other.pos.x;
      const dz = npc.pos.z - other.pos.z;
      const dSq = dx * dx + dz * dz;
      if (dSq > 0.0001 && dSq < minDistSq) {
        const d = Math.sqrt(dSq);
        const push = (minDist - d) / minDist;
        sx += (dx / d) * push;
        sz += (dz / d) * push;
      }
    }

    if (playerPos) {
      const dx = npc.pos.x - playerPos.x;
      const dz = npc.pos.z - playerPos.z;
      const dSq = dx * dx + dz * dz;
      if (dSq > 0.0001 && dSq < 1.10 * 1.10) {
        const d = Math.sqrt(dSq);
        const push = (1.10 - d) / 1.10;
        sx += (dx / d) * push * 1.4;
        sz += (dz / d) * push * 1.4;
      }
    }
    return { x: sx, z: sz };
  }
}
