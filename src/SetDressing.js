// Set dressing: places the v2 prop pack's free-standing pieces (piano, palms, clocks, stoves, turbines...)
// in rooms of the right kind, where nothing is mapped. Pure data: works on ship.json, returns placements.
// A spot is used only if the piece fits inside the room, touches no collider, keeps 0.8 m clear in front,
// and stays away from doors, stairs, lift doors and every marker (NPC posts, seats, loot, hiding spots).
// Each floor piece gets a solid collider (PropSwap adds it to the CollisionWorld).

const K = id => 'V2:aaa_' + id;
const kind = (...k) => r => k.includes(r.kind);
const ids = (...k) => r => k.includes(r.id);
// Numbered cabins are furnished by CabinKit.js, which keeps the wardrobe, bed and door clear.
const firstClass = r => r.kind === 'cabins' && !!r.fineCabin && !r.cabinNo;

// mode: wall (back to a wall), corner (back to a wall, in a corner), free (open floor, clear all round), top (on a surface).
// max: per room. cap: across the ship. need: model must not be scaled below this to fit the ceiling.
export const DRESSING = [
  // Public rooms
  { key: K('grand_piano'), mode: 'free', wallOk: true, rooms: r => ['lounge', 'reception', 'bar', 'dining'].includes(r.kind), max: 1, cap: 2 },
  { key: K('potted_kentia_palm'), mode: 'corner', rooms: kind('lounge', 'bar', 'reception', 'smoking', 'dining', 'library', 'lift_lobby', 'club'), max: 2 },
  { key: K('grandfather_clock'), mode: 'wall', rooms: kind('reception', 'lounge', 'library', 'lift_lobby', 'dining'), max: 1 },
  { key: K('marble_statue_pedestal'), mode: 'wall', rooms: kind('reception', 'lift_lobby', 'lounge'), max: 1 },
  { key: K('phone_booth_mahogany'), mode: 'wall', rooms: kind('reception', 'lift_lobby'), max: 1, cap: 4 },
  { key: K('vintage_gramophone'), mode: 'wall', rooms: kind('lounge', 'smoking', 'club'), max: 1 },
  { key: K('velvet_chaise_lounge'), mode: 'wall', rooms: r => ['lounge', 'library'].includes(r.kind) || firstClass(r), max: 1, cap: 24 },
  { key: K('framed_oil_paintings'), mode: 'wall', rooms: kind('lounge', 'library', 'club'), max: 1 },
  { key: K('wall_safe_painting'), mode: 'wall', rooms: firstClass, max: 1, cap: 10 },
  { key: K('marble_fireplace'), mode: 'wall', rooms: kind('smoking', 'library', 'lounge'), max: 1 },
  { key: K('billiards_table'), mode: 'free', rooms: kind('smoking', 'club'), max: 1 },
  { key: K('library_bookshelf_ladder'), mode: 'wall', rooms: kind('library'), max: 2 },
  { key: K('mirrored_backbar'), mode: 'wall', rooms: ids('A.barback', 'B.aft1stbd', 'A.palm'), max: 1 },
  { key: K('champagne_bucket_service'), mode: 'wall', rooms: kind('dining', 'bar', 'club'), max: 2 },
  { key: K('museum_glass_vitrine'), mode: 'wall', rooms: r => r.kind === 'vault' || r.kind === 'reception', max: 1 },
  { key: K('vault_safe_aaa'), mode: 'wall', rooms: kind('vault'), max: 1 },
  { key: K('stanchion_v2'), mode: 'wall', rooms: kind('reception'), max: 2 },
  // Working rooms
  { key: K('commercial_stove_range'), mode: 'wall', rooms: kind('kitchen'), max: 2 },
  { key: K('copper_pot_rack'), mode: 'wall', rooms: kind('kitchen'), max: 1 },
  { key: K('dumbwaiter_shaft'), mode: 'wall', rooms: kind('kitchen'), max: 1 },
  { key: K('silver_serving_trolley'), mode: 'wall', rooms: r => r.kind === 'kitchen' || /pantry/i.test(r.id + r.name), max: 1 },
  { key: K('cargo_crates_trunks'), mode: 'wall', rooms: kind('cargo', 'stores'), max: 1, cap: 30 },
  { key: K('steam_turbine_manifold'), mode: 'wall', rooms: kind('machinery'), max: 1 },
  { key: K('ship_brass_telegraph'), mode: 'wall', rooms: kind('bridge'), max: 2 },
  // The guard room, half mess and half brig: each thing where somebody would have put it. at: [room, x, z, yaw, height above the floor]
  { key: K('berth_lower'), mode: 'fixed', at: ['Lower.guardroom', 3.72, 10.36, Math.PI] },
  { key: 'STEAMER_TRUNK', mode: 'fixed', at: ['Lower.guardroom', 4.42, 8.75, -Math.PI / 2] },
  { key: 'LUGGAGE_PILE', mode: 'fixed', at: ['Lower.guardroom', 4.5, 7.5, -Math.PI / 2] },
  { key: 'CARGO_CRATE', mode: 'fixed', at: ['Lower.guardroom', 0.62, 10.4, 0.1] },
  { key: 'VAULT_SAFE', mode: 'fixed', at: ['Lower.guardroom', 4.45, 3.1, -Math.PI / 2] },
  { key: 'TABLE_LAMP', mode: 'fixed', at: ['Lower.guardroom', 2.9, 5.9, 0, 0.76] },
  // On surfaces (no collider: the surface already has one)
  { key: K('antique_cash_register'), mode: 'top', on: /^Bar counter|^Deposit counter|^Cloak counter/ },
  { key: K('vintage_typewriter_desk'), mode: 'top', on: /^Purser desk|^Desk storekeeper|^Steward desk/ },
  { key: K('brass_rotary_phone_desk'), mode: 'top', on: /^Purser desk|^Desk officer|^Desk chart table/ },
  { key: K('tabletop_clutter_library'), mode: 'top', on: /^Lounge writing table|^Suite writing desk|^Desk officer/ },
  { key: K('cigar_humidor_poker_set'), mode: 'top', on: /^Lounge writing table/ },
  { key: K('crystal_decanter_tray'), mode: 'top', on: /^Suite writing desk|^Lounge writing table/ },
  { key: K('jewelry_bust_suite'), mode: 'top', on: /^Gem tray table|^Appraisal table/ },
  { key: K('faberge_egg_stand'), mode: 'top', on: /^Gem tray table|^Appraisal table/ },
];

const CEIL = 3.0;          // clear height under the deck above (decks are 3.6 m floor to floor, 3.1 m walls)
const FRONT = 0.8;         // walkway kept in front of a wall piece
const AROUND = 0.7;        // walkway kept round a free piece

function inside(poly, x, z) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

export function planDressing(data, sizeOf, topOf = () => null) {
  const byDeck = new Map();
  const solids = (data.colliders || []).filter(c => c.type !== 'floor');
  for (const c of solids) {
    const d = c.deck || 'D';
    if (!byDeck.has(d)) byDeck.set(d, []);
    byDeck.get(d).push({ x0: c.center[0] - c.size[0] / 2, x1: c.center[0] + c.size[0] / 2, y0: c.center[1] - c.size[1] / 2, y1: c.center[1] + c.size[1] / 2, z0: c.center[2] - c.size[2] / 2, z1: c.center[2] + c.size[2] / 2 });
  }
  const keepOff = new Map();   // deck -> [{x,z,r}]
  const add = (deck, x, z, r) => { if (!keepOff.has(deck)) keepOff.set(deck, []); keepOff.get(deck).push({ x, z, r }); };
  for (const m of data.markers || []) add(m.deck, m.pos[0], m.pos[2], m.kind === 'seat' || m.kind === 'loot' ? 0.6 : 0.9);
  for (const p of data.portals || []) if ((p.width || 1) <= 4) add(p.deck, p.pos[0], p.pos[2], (p.width || 1) / 2 + 1.0);
  for (const s of data.stairs || []) { add(s.from_deck, s.bottom[0], s.bottom[2], 2.2); add(s.to_deck, s.top[0], s.top[2], 2.2); }
  for (const l of data.lifts || []) for (const st of l.stops || l.landings || []) if (st.pos) add(st.deck, st.pos[0], st.pos[2], 2.0);

  const placed = new Map();    // deck -> boxes placed so far
  const hits = (deck, b, y0, y1) => {
    for (const c of byDeck.get(deck) || []) if (c.x0 < b.x1 && c.x1 > b.x0 && c.z0 < b.z1 && c.z1 > b.z0 && c.y0 < y1 && c.y1 > y0) return true;
    for (const c of placed.get(deck) || []) if (c.x0 < b.x1 && c.x1 > b.x0 && c.z0 < b.z1 && c.z1 > b.z0) return true;
    return false;
  };
  const near = (deck, b) => (keepOff.get(deck) || []).some(k =>
    Math.max(b.x0 - k.x, 0, k.x - b.x1) ** 2 + Math.max(b.z0 - k.z, 0, k.z - b.z1) ** 2 < k.r * k.r);

  const out = [];   // {room, deck, key, x, y, z, yaw, s, box, collide}
  const counts = new Map();
  const rooms = (data.rooms || []).filter(r => r.polygon?.length >= 3 && r.kind !== 'promenade' && r.kind !== 'hall');
  for (const rule of DRESSING) {
    if (rule.mode === 'top') continue;
    const size = sizeOf(rule.key);
    if (!size) continue;
    if (rule.mode === 'fixed') {
      const [id, x, z, yaw, up] = rule.at, r = rooms.find(q => q.id === id); if (!r) continue;
      const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), hx = (size.x * c + size.z * s) / 2, hz = (size.x * s + size.z * c) / 2;
      out.push({ room: id, deck: r.deck, key: rule.key, x, y: r.floor + (up || 0), z, yaw, s: 1, h: size.y, box: { x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz }, collide: !up }); continue;
    }
    for (const room of rooms) {
      if (!rule.rooms(room)) continue;
      let n = 0;
      for (let tries = 0; tries < (rule.max || 1); tries++) {
        if ((counts.get(rule.key) || 0) >= (rule.cap || 1e9)) break;
        const spot = rule.mode === 'free' ? (freeSpot(room, size) || (rule.wallOk ? wallSpot(room, size, false) : null)) : wallSpot(room, size, rule.mode === 'corner');
        if (!spot) break;
        const r = { room: room.id, deck: room.deck, key: rule.key, ...spot, collide: true };
        out.push(r);
        if (!placed.has(room.deck)) placed.set(room.deck, []);
        placed.get(room.deck).push(spot.box);
        counts.set(rule.key, (counts.get(rule.key) || 0) + 1);
        n++;
      }
    }
  }

  function scaleFor(size) { return Math.min(1, CEIL / size.y); }

  // Back to a wall: walk each polygon edge, model's back (-Z) against it, front (+Z) facing into the room.
  function wallSpot(room, size, corner) {
    const poly = room.polygon, s = scaleFor(size), w = size.x * s, d = size.z * s, h = size.y * s;
    const cx = poly.reduce((a, q) => a + q[0], 0) / poly.length, cz = poly.reduce((a, q) => a + q[1], 0) / poly.length;
    const cands = [];
    for (let i = 0; i < poly.length; i++) {
      const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < w + 0.3) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L;
      let nx = -uz, nz = ux;                                   // inward normal: toward the centre
      if ((cx - ax) * nx + (cz - az) * nz < 0) { nx = -nx; nz = -nz; }
      const ts = [];
      for (let t = w / 2 + 0.12; t <= L - w / 2 - 0.12; t += 0.25) ts.push(t);
      if (corner) ts.splice(1, ts.length - 2 > 0 ? ts.length - 2 : 0);   // just the two ends
      for (const t of ts) {
        const x = ax + ux * t + nx * (d / 2 + 0.15), z = az + uz * t + nz * (d / 2 + 0.15);
        const hx = Math.abs(ux) * w / 2 + Math.abs(nx) * d / 2, hz = Math.abs(uz) * w / 2 + Math.abs(nz) * d / 2;
        const box = { x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz };
        // front walkway
        const fx = x + nx * (d / 2 + FRONT / 2), fz = z + nz * (d / 2 + FRONT / 2);
        const fhx = Math.abs(ux) * w / 2 + Math.abs(nx) * FRONT / 2, fhz = Math.abs(uz) * w / 2 + Math.abs(nz) * FRONT / 2;
        const front = { x0: fx - fhx, x1: fx + fhx, z0: fz - fhz, z1: fz + fhz };
        cands.push({ x, z, yaw: Math.atan2(nx, nz), box, front, edgeT: Math.min(t, L - t) });
      }
    }
    if (!corner) cands.sort((a, b) => b.edgeT - a.edgeT);      // middle of the longest clear wall first
    for (const c of cands) {
      if (!corners(room.polygon, c.box) || !corners(room.polygon, c.front)) continue;
      if (hits(room.deck, c.box, room.floor + 0.05, room.floor + h) || hits(room.deck, c.front, room.floor + 0.05, room.floor + 1.6)) continue;
      if (near(room.deck, c.box) || near(room.deck, c.front)) continue;
      return { x: c.x, y: room.floor, z: c.z, yaw: c.yaw, s, box: c.box, h };
    }
    return null;
  }

  // Open floor: clear all round, nearest the room's centre; faces the room's long axis.
  function freeSpot(room, size) {
    const poly = room.polygon, s = scaleFor(size), h = size.y * s;
    const xs = poly.map(q => q[0]), zs = poly.map(q => q[1]);
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const cands = [];
    for (let x = x0; x <= x1; x += 0.5) for (let z = z0; z <= z1; z += 0.5) cands.push([x, z]);
    cands.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cz) - Math.hypot(b[0] - cx, b[1] - cz));
    for (const yaw of [0, Math.PI / 2]) {
      const hx = (yaw ? size.z : size.x) * s / 2, hz = (yaw ? size.x : size.z) * s / 2;
      for (const [x, z] of cands) {
        const box = { x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz };
        const ring = { x0: box.x0 - AROUND, x1: box.x1 + AROUND, z0: box.z0 - AROUND, z1: box.z1 + AROUND };
        if (!corners(poly, ring)) continue;
        if (hits(room.deck, ring, room.floor + 0.05, room.floor + 1.6) || near(room.deck, box)) continue;
        return { x, y: room.floor, z, yaw, s, box, h };
      }
    }
    return null;
  }

  // On named surfaces: desks, counters, gem tables. Spread along the surface's long side.
  const onTop = new Map();
  for (const rule of DRESSING) {
    if (rule.mode !== 'top') continue;
    const size = sizeOf(rule.key);
    if (!size) continue;
    for (const p of data.props || []) {
      if (!rule.on.test(p.id)) continue;
      const room = (data.rooms || []).find(r => r.id === p.room);
      if (!room) continue;
      const used = onTop.get(p.id) || 0;
      const long = p.size[0] >= p.size[2] ? 0 : 2, L = p.size[long], D = p.size[2 - long];
      const s = Math.min(1, (L * 0.8) / size.x, (D * 0.9) / size.z);
      if (s < 0.5) continue;
      const slots = Math.max(1, Math.floor(L / (size.x * s + 0.15)));
      if (used >= Math.min(slots, 3)) continue;
      const off = (used - (Math.min(slots, 3) - 1) / 2) * (size.x * s + 0.15);
      const x = p.center[0] + (long === 0 ? off : 0), z = p.center[2] + (long === 2 ? off : 0);
      const cx = room._center?.[0] ?? x, cz = room._center?.[1] ?? z;
      // face the room centre along the short axis
      const yaw = long === 0 ? (cz > p.center[2] ? 0 : Math.PI) : (cx > p.center[0] ? Math.PI / 2 : -Math.PI / 2);
      out.push({ room: p.room, deck: room.deck, key: rule.key, x, y: topOf(p.id) ?? (p.center[1] + p.size[1] / 2), z, yaw, s, collide: false });
      onTop.set(p.id, used + 1);
    }
  }
  return out;
}

function corners(poly, b) {
  return inside(poly, b.x0, b.z0) && inside(poly, b.x1, b.z0) && inside(poly, b.x0, b.z1) && inside(poly, b.x1, b.z1);
}
