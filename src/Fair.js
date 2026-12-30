import { THREE as T, loadGLB } from './three.js?v=20261223-wheel1';
import { lampPool, welded } from './Kit.js?v=20261223-wheel1';
import { beamOf, spray, stirAir } from './FairAir.js?v=20261223-wheel1';
import { gate, lionAt, sultan } from './FairLion.js?v=20261223-wheel1';
import { mirrors } from './FairMirror.js?v=20261223-wheel1';
import { PLAIN, rides } from './FairRides.js?v=20261223-wheel1';
import { fairMaterial } from './FairLook.js?v=20261223-wheel1';
import { strongRoom } from './FairVault.js?v=20261223-wheel1';
import { SWAP, coatStand, ironLeaf, overcoat, stood } from './FairThings.js?v=20261223-wheel1';
import { furnished, inSight } from './FairShop.js?v=20261223-wheel1';
import { bench, piece } from './FairKit.js?v=20261223-wheel1';
import { modelled } from './FairRooms.js?v=20261223-wheel1';
import { floors, transoms } from './FairFabric.js?v=20261223-wheel1';
import { BEER, BEER_LAMPS, BEER_SOLID, beer, inBeer } from './FairBeer.js?v=20261223-wheel1';
import { VIENNA, VIENNA_LAMPS, VIENNA_SOLID, inVienna, vienna } from './FairVienna.js?v=20261223-wheel1';
import { CAFE, LAMPS, SOLID, cafe, inCafe } from './FairCafe.js?v=20261223-wheel1';

/**
 * The World's Fair, Chicago, 1893, and the hotel in Englewood: the same loader as the ship's, given other ground.
 * assets/fair/level.json has the ship's own shape (rooms, walls, doors, stairs, markers), so walking, crowds, doors and
 * maps all work from it. What the ship has none of is here: two districts, trains between them, a moving pavement.
 *
 * Two floors stand at the same height (the grounds and 63rd Street), so a height alone does not say where you are:
 * the loader is told which district it is in (enter), and only that district's floors are asked about.
 */
const DIR = './assets/fair/';
/** Where people like to be, against how big the place is. */
const CROWD = {
  'Fair.courtw': 3.6, 'Fair.courtn': 2.8, 'Fair.courts': 2.4, 'Fair.courte': 2, 'Fair.rotunda': 1.8, 'Fair.station': 1.6, 'Fair.platform': 0.8, 'Fair.manuf': 0.8, 'Fair.agri': 0.5, 'Fair.elec': 1.1,
  'Fair.midway': 3, 'Fair.vienna': 1.8, 'Fair.beerhall': 1.8, 'Fair.ferris': 1.2, 'Fair.hagenbeck': 1.2, 'Fair.walkpier': 0.35, 'Fair.pier': 0.8, 'Fair.balloon': 0.6, 'Fair.moorish': 0.5, 'Fair.walkn': 0.4, 'Fair.walks': 0.4,
  'Fair.northwalk': 0.8, 'Fair.midwayw': 0.6, 'Fair.midwaygate': 0.9, 'Englewood.street': 1.3, 'Englewood.wallace': 0.7,
};
/** Things that throw a shadow: what stands in a room, not what the room is made of. */
const STANDS = /furnish|table|bench|chair|stool|crate|sack|barrel|exhibit|stand|desk|counter|armoire|bed|post|pier|statue|column|piano|booth|stall|cart|awning|bin|furnace|animal|cage/i;

export async function openFair(s) {
  const d = s.data, districtOf = new Map(Object.entries(d.districts).flatMap(([k, v]) => v.levels.map((l) => [l, k])));
  s.crowdPull = Object.fromEntries(d.rooms.map((r) => [r.id, CROWD[r.id] ?? 0.4])); s.cabins = new Map(); s.cabinDoors = new Map(); s.origins = new Map(); s.floors = new Map(); s.practicals = []; s.furniture = new Map();
  s.kit = { doors: {}, geo: [], chunks: [], lights: [], mats: [], rooms: [] }; s.materials = []; s.shape = () => null; s.loadedChunks.clear();
  for (const f of d.decks) s.floors.set(f.id, d.chunks.filter((c) => c.district === districtOf.get(f.id)).map((c) => c.id));
  s.districtOf = (deck) => districtOf.get(deck);
  s.enter = (deck) => { const k = districtOf.get(deck); if (!k || k === s.district) return; s.district = k; s.here = d.decks.filter((f) => districtOf.get(f.id) === k); };
  s.enter('Fair');

  // Under the sky, or under a roof?
  const open = new Map(); s.outside = (deck, x, z) => { const r = s.getRoomAt(deck, x, z); if (!r) return true; if (!open.has(r.id)) open.set(r.id, r.kind === 'promenade'); return open.get(r.id); };

  const lamps = { fair: [], englewood: [] };
  lamps.fair.push(...LAMPS, ...VIENNA_LAMPS, ...BEER_LAMPS);
  lampPool(s, (pos, deck) => { const near = !s.powerOff && inCafe(deck, pos.x, pos.z, 5), tavern = !s.powerOff && inVienna(deck, pos.x, pos.z, 1.5), hall = !s.powerOff && inBeer(deck, pos.x, pos.z, 1.5); return (lamps[districtOf.get(deck)] || []).filter((l) => !l.out && (!l.cafe || near) && (!l.vienna || tavern) && (!l.beer || hall)); });
  s.fairLamps = lamps;

  // Doors. The level gives an opening and which way it faces; the leaf is hung here, and its wall closes the way.
  const cols = new Map(d.colliders.map((c) => [c.id, c]));
  for (const p of d.portals) {
    const along = Math.abs(Math.cos(p.facing)) > 0.5; p.dx = along ? 1 : 0; p.dz = 1 - p.dx;
    if (p.type !== 'door' && p.type !== 'secret') continue;
    p.leaf = 'Door ' + p.id; const [x, y, z] = p.pos;
    let c = cols.get('col.' + p.leaf); if (!c) { c = { id: 'col.' + p.leaf, type: 'dynamic', deck: p.deck, piece: p.piece, room: p.b }; d.colliders.push(c); cols.set(c.id, c); }
    c.type = 'dynamic'; c.center = [x, y + p.height / 2, z]; c.size = along ? [p.width, p.height, 0.09] : [0.09, p.height, p.width];
  }
  // The benches of the moving pavement ride it, so nothing solid stays where they were built.
  d.colliders = d.colliders.filter((c) => !/^col\.Moving bench/.test(c.id));

  for (const [id, x, z, w, q] of [['back', -214, -55.55, 3.3, 0.1], ['left', -215.6, -54, 0.12, 3.2], ['right', -212.4, -54, 0.12, 3.2], ['counter', -214, -52.6, 3.3, 0.55]]) d.colliders.push({ id: 'col.Stall ' + id, type: 'static', deck: 'Fair', piece: 'fore', room: 'Fair.midway', center: [x, 1.1, z], size: [w, 2.2, q] });
  d.colliders.push(...SOLID, ...VIENNA_SOLID, ...BEER_SOLID);
  d.colliders.push({ id: 'col.Gangway', type: 'static', deck: 'Fair', piece: 'fore', room: 'Fair.pier', center: [98.6, 1, 0], size: [2.6, 2, 1.6] });

  // A chunk: everything of one cloth welded into one mesh.
  s.queue = Promise.resolve();
  s.loadChunk = (id) => {
    if (s.loadedChunks.has(id)) return Promise.resolve(s.loadedChunks.get(id));
    if (s.loadingPromises.has(id)) return s.loadingPromises.get(id);
    const job = loadGLB(DIR + s.chunksById.get(id).glb).then(async (gltf) => {
      const meta = s.chunksById.get(id), g = new T.Group(), bins = new Map(), jets = {}, pegs = new Set(), swap = {}, made = new Map(), where = (x, z) => s.getRoomAt(meta.deck, x, z); g.name = id; g.visible = false; gltf.scene.updateMatrixWorld(true); const cut = floors(gltf.scene);
      gltf.scene.traverse((o) => {
        if (o.isLight) {
          const p = o.getWorldPosition(new T.Vector3()), u = o.userData, warm = Math.max(o.color.r, 0.01);
          lamps[meta.district].push(Object.assign([id, p.toArray(), [o.color.r / warm, o.color.g / warm, o.color.b / warm], o.intensity, Math.min(26, (u.bt_radius || 9) * 1.7)], { circuit: u.bt_circuit })); return;
        }
        if (!o.isMesh) return;
        let q = o, name = ''; const line = []; while (q && q !== gltf.scene) { name = q.name || name; line.unshift(q); q = q.parent; } name = name.replace(/_/g, ' ');
        if (/^Moving bench/.test(name) || id === 'Fair.scenery' && PLAIN.test(name)) return;
        if (line.some((n) => /^Partition.mirror/.test(n.name) || CAFE.test(n.name) || VIENNA.test(n.name) || BEER.test(n.name))) return;   // FairMirror.js, FairCafe.js, FairVienna.js
        // Things that are modelled here instead: the iron doors, the coat stands, and all that is in the vault.
        let own = o; while (own && !/^(Trim.vault.(door.leaf|dial|door.frame)|Vault.door.frame|Art.case|Coin.rack|Counting.table|Deposit.boxes|Jewel.trays|Trim.coin.sacks|Trim.gold.bars|Trim.furnishing.notice.Fair.?vault|Furnishing.coat.stand)/.test(own.name)) own = own.parent; if (own) { if (/coat/.test(own.name)) pegs.add(own); return; }
        own = o; let kind = null; while (own && !(kind = /^(?:Furnishing|Trim.office).(palm|desk.lamp)/.exec(own.name))) own = own.parent;
        if (kind) { const id2 = kind[1].replace(/[^a-z]/g, ' '), k = SWAP[id2]; if (k.all || o.material.name === k.only) { const m = own.matrixWorld.clone(), centred = k.all && (o.geometry.computeBoundingBox(), o.geometry.boundingBox.max.z > 0.05 && o.geometry.boundingBox.min.z > -0.95); (swap[id2] ??= new Map()).set(own, k.z && !centred ? m.multiply(new T.Matrix4().makeTranslation(0, 0, k.z)) : m); return; } }
        // The furniture the level drew as plain blocks is made in FairKit.js and FairRooms.js, to the same measure.
        if (line.some((n) => { if (!made.has(n)) made.set(n, modelled(n, where)); return made.get(n); })) return;
        const jet = /^Electric fountain (\d)/.exec(name); if (jet && /^glow/.test(o.material.name)) { const f = jets[jet[1]] ??= { box: new T.Box3(), color: o.material.color }; f.box.expandByObject(o); return; }
        if (o.material.name === 'iron' && (/^Rail.fence/.test(o.name) || /^Rail.fence/.test(o.parent.name))) { railing(bins, o); return; }
        if (o.material.name === 'beam') { g.add(beamOf(o)); return; }
        const mat = fairMaterial(o.material), stands = STANDS.test(name), key = mat.uuid + stands + !!o.geometry.index;
        if (!bins.has(key)) bins.set(key, { mat, stands, bits: [] });
        if (cut.has(o)) { bins.get(key).bits.push({ geo: cut.get(o), list: [new T.Matrix4()] }); return; }
        let geo = new T.BufferGeometry(); const cube = /glow/.test(o.material.name) && o.geometry.attributes.position.count === 24 && (o.geometry.computeBoundingBox(), o.geometry.boundingBox), size = cube && cube.getSize(new T.Vector3()); if (size && Math.max(size.x, size.y, size.z) < 0.6 && Math.min(size.x, size.y, size.z) > 0.13) { const c = cube.getCenter(new T.Vector3()); geo = new T.SphereGeometry(0.5, 20, 14); geo.deleteAttribute('uv'); geo.scale(size.x, size.y, size.z); geo.translate(c.x, c.y, c.z); } else { for (const n of ['position', 'normal']) geo.setAttribute(n, o.geometry.attributes[n]); geo.setIndex(o.geometry.index); }
        const list = [o.matrixWorld.clone()], c = list[0].elements; if (id === 'Castle2.hotel' && line.some((n) => /wainscot/.test(n.name)) && Math.abs(c[12] - 31) < 0.1 && c[14] > 610.5) { list.length = 0; for (const [at, k] of [[-1.35, 0.73], [4.35, 0.13]]) list.push(o.matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(at, 0, 0)).multiply(new T.Matrix4().makeScale(k, 1, 1))); }   // the hidden panel takes its own piece of it along
        bins.get(key).bits.push({ geo, list });
      });
      if (id === 'Fair.manuf') for (const k of transoms(d.portals.filter((p) => /^Fair\.manuf\.door/.test(p.id)))) bins.set('transom' + k.mat.name, k);
      for (const { mat, stands, bits } of bins.values()) { const m = new T.Mesh(welded(bits), mat); m.name = id + ' · ' + mat.name; m.matrixAutoUpdate = false; m.receiveShadow = !mat.transparent; m.castShadow = stands && !mat.transparent; g.add(m); }
      for (const f of Object.values(jets)) g.add(spray(f.box, f.color));
      const pieces = furnished([...made.values()].filter((k) => k?.parts.length), where); if (id === 'Fair.agri') pieces.push(...cafe(s)); if (id === 'Fair.midway') pieces.push(...vienna(s), ...beer(s)); s.furniture.set(id, pieces); if (pieces.length) g.add(...pieces);
      for (const o of pegs) hangers(s, g, o);
      for (const k in swap) g.add(...stood(k, [...swap[k].values()]));
      if (id === 'Fair.admin') { s.strong = strongRoom(s); g.add(s.strong.g); }
      if (id === 'Fair.midway') { s.gate = gate(); s.lion = await sultan(); g.add(s.gate, s.lion); }
      if (id === 'Fair.midway') g.add(s.glasses = mirrors([[-236, -40.06, -226, -40.05], [-220.06, -40, -220.05, -30], [-230, -36.06, -220, -36.05]], () => s.level?.() ?? 2));
      if (id === 'Fair.sidewalk') benches(s, g, gltf);
      if (id === 'Fair.scenery') g.add(...await rides(s));
      // The doors of a floor hang with the first chunk that has its walls.
      for (const p of d.portals) if (p.leaf && !s.doorVisuals.has(p.id) && meta.id === doorChunk(s, p)) hang(s, g, p);
      g.userData.deckPart = true; g.updateMatrixWorld(true); s.foreGroup.add(g); await s.warm?.(g); s.loadedChunks.set(id, g); return g;
    }).finally(() => s.loadingPromises.delete(id));
    s.loadingPromises.set(id, job); return job;
  };
  s.prepare = async (decks) => { const ids = new Set(); for (const k of decks) for (const id of s.floors.get(k) || []) ids.add(id); await Promise.all([...ids].map((id) => s.loadChunk(id))); };
  s.whole = () => (s.wholeJob ??= s.prepare(['Englewood']).then(() => s.warmPeople?.()).then(() => s.finish?.()).then(() => { s.keepUp?.(); }).catch((e) => console.warn('[Fair]', e)).then(() => { s.wholeAt = 1; }));
  s.behind = async (p) => { if (!s.doorVisuals.has(p.id)) throw Error('Unbound ' + p.id); };
  const sight = inSight(s);
  /** The lion, wherever the clock says he is. s.lionOut is when somebody lifted his gate. */
  const beast = (dt, p) => {
    if (!s.lion?.parent?.visible) return; const far = Math.hypot(p.position.x + 203, p.position.z + 32); s.lion.visible = far < 34; if (!s.lion.visible) return;
    const t = s.hour?.() ?? 0, out = s.lionOut ?? null, [x, y, z, h, slope] = lionAt(t, out), dx = p.position.x - x, dz = p.position.z - z, near = Math.hypot(dx, dz), to = Math.atan2(Math.sin(Math.atan2(dx, dz) - h), Math.cos(Math.atan2(dx, dz) - h));
    s.gate.userData.lift(out == null ? 0 : Math.min(1, Math.max(0, (t - out + 1) / 2))); s.lionLook = (s.lionLook || 0) + ((near < 6 && Math.abs(to) < 1.5 ? Math.max(-0.9, Math.min(0.9, to)) : 0) - (s.lionLook || 0)) * (1 - Math.exp(-dt * 2.5));
    s.lion.userData.near(near); s.lion.userData.pose(dt, x, y, z, h, slope, s.lionLook);
  };
  s.ground = { offers: (p, consider) => offers(s, p, consider), take: (q) => ride(s, q), update: (dt, p) => { stirAir(dt); pavement(s, dt, p); sight(dt, p); beast(dt, p); } };
}

/** A stand with a coat or two on it, where the level has one. */
const WOOL = [0x3b3228, 0x23262e, 0x4a3324, 0x2f3a33, 0x54483c];
function hangers(s, g, o) {
  const p = o.getWorldPosition(new T.Vector3()), n = Math.abs(Math.round(p.x * 7 + p.z * 13)), k = coatStand(); k.position.copy(p); g.add(k); s.coats ??= [];
  const his = Math.hypot(p.x + 157.88, p.z + 41.85) < 0.5; for (let i = 0; i < (his ? 1 : n % 3); i++) { const c = overcoat(his ? 0x5a4a34 : WOOL[(n + i) % 5]), a = his ? Math.PI / 2 : n + i * 2.6; c.position.set(p.x + Math.sin(a) * 0.13, p.y + 0.02, p.z + Math.cos(a) * 0.13); c.rotation.y = a; g.add(c); if (his) s.hisCoat = c; }
}
/** Iron railings along the line of a fence: posts, two rails and a bar every hand's breadth. */
const bar = new T.BoxGeometry(1, 1, 1).toNonIndexed(); bar.deleteAttribute('uv');
function railing(bins, o) {
  const b = new T.Box3().setFromObject(o), x = b.min.x + b.max.x, z = b.min.z + b.max.z, long = b.max.x - b.min.x > b.max.z - b.min.z, l = long ? b.max.x - b.min.x : b.max.z - b.min.z, h = b.max.y - b.min.y, gate = Math.abs(z / 2 + 69.96) < 0.1 && Math.abs(x / 2 + 180) < 0.1 ? 1.5 : 0, mat = fairMaterial(o.material), key = 'railing' + mat.uuid, list = [];
  const put = (at, y0, y1, w, d) => list.push(M4(x / 2 + (long ? at : 0), b.min.y + (y0 + y1) / 2, z / 2 + (long ? 0 : at), long ? w : d, y1 - y0, long ? d : w));
  for (const [at, w] of gate ? [[-(l / 2 + gate) / 2, l / 2 - gate], [(l / 2 + gate) / 2, l / 2 - gate]] : [[0, l]]) { put(at, h - 0.05, h, w, 0.06); put(at, 0.12, 0.155, w, 0.035); } const n = Math.max(1, Math.round(l / 2)), k = Math.max(1, Math.round(l / 0.15)); for (let i = 0; i <= n; i++) if (Math.abs(l * (i / n - 0.5)) > gate) put(l * (i / n - 0.5), 0, h + 0.09, 0.07, 0.07); for (let i = 1; i < k; i++) if (Math.abs(l * (i / k - 0.5)) > gate) put(l * (i / k - 0.5), 0.14, h - 0.04, 0.016, 0.016);
  if (!bins.has(key)) bins.set(key, { mat, stands: true, bits: [] }); bins.get(key).bits.push({ geo: bar, list });
}
const doorChunk = (s, p) => ({ Fair: 'Fair.admin', Englewood: 'Englewood.castle', Castle2: 'Castle2.hotel', Castle3: 'Castle3.hotel', CastleCellar: 'CastleCellar.cellar', Intramural: 'Intramural.rail' })[p.deck];

// ---- doors ----------------------------------------------------------------------------------------------------
const M4 = (x, y, z, sx, sy, sz) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion(), new T.Vector3(sx, sy, sz));
const stock = (name, color) => fairMaterial(Object.assign(new T.MeshStandardMaterial({ color, roughness: 0.6 }), { name }));
/** A panelled leaf, hinge at x = 0: stiles and rails, three sunk panels with a moulding round each. */
const leaves = new Map();
function leafOf(w, h) {
  const key = w.toFixed(2) + h.toFixed(2); if (leaves.has(key)) return leaves.get(key);
  const box = new T.BoxGeometry(1, 1, 1).toNonIndexed(), t = 0.046, st = Math.min(0.12, w * 0.17), rails = [[0, 0.22], [0.86, 0.13], [1.5, 0.1], [h - 0.12, 0.12]], list = [];
  box.deleteAttribute('uv');
  const add = (x0, x1, y0, y1, d) => list.push(M4((x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, d));
  add(0.008, st, 0.01, h, t); add(w - st, w - 0.008, 0.01, h, t); for (const [y, k] of rails) add(st, w - st, Math.max(0.01, y), y + k, t);
  for (let i = 0; i < 3; i++) {
    const y0 = rails[i][0] + rails[i][1], y1 = rails[i + 1][0], a = st, b = w - st, m = 0.018;
    add(a, b, y0, y1, 0.02); add(a, a + m, y0, y1, 0.034); add(b - m, b, y0, y1, 0.034); add(a, b, y0, y0 + m, 0.034); add(a, b, y1 - m, y1, 0.034); add(a + 0.07, b - 0.07, y0 + 0.07, y1 - 0.07, 0.028);
  }
  const wood = welded([{ geo: box, list }]), knob = new T.SphereGeometry(0.031, 14, 10), rose = new T.CylinderGeometry(0.034, 0.038, 0.008, 18); rose.rotateX(Math.PI / 2); knob.deleteAttribute('uv'); rose.deleteAttribute('uv');
  const brass = welded([{ geo: knob, list: [M4(w - 0.062, 1.02, 0.062, 1, 1, 0.8), M4(w - 0.062, 1.02, -0.062, 1, 1, 0.8)] }, { geo: rose, list: [M4(w - 0.062, 1.02, 0.027, 1, 1, 1), M4(w - 0.062, 1.02, -0.027, 1, 1, 1), M4(w - 0.062, 1.02, 0.045, 0.3, 0.3, 4), M4(w - 0.062, 1.02, -0.045, 0.3, 0.3, 4)] }]);
  const out = [wood, brass]; leaves.set(key, out); return out;
}
function hang(s, g, p) {
  const v = { portal: p, leaves: [], angle: 0, target: 0 }, pair = p.width > 1.25, half = p.width / 2, [x, y, z] = p.pos, far = s.roomsById.get(p.b)?._center || [x, z];
  const side = Math.sign((far[0] - x) * p.dz + (far[1] - z) * p.dx) || 1, hidden = p.type === 'secret';
  for (const sign of pair ? [1, -1] : [1]) {
    const pivot = new T.Group(), face = new T.Group(); pivot.position.set(x - sign * half * p.dx, y, z - sign * half * p.dz); pivot.rotation.y = Math.atan2(-p.dz * sign, p.dx * sign); pivot.add(face); g.add(pivot);
    const [wood, brass] = leafOf(pair ? half : p.width, p.height - 0.02);
    if (/vault\.door$/.test(p.id)) face.add(ironLeaf(pair ? half : p.width, p.height - 0.02));
    else if (hidden) { const b = new T.Mesh(new T.BoxGeometry(1, 1, 1), stock('plaster', 0xffffff)), w = pair ? half : p.width; const H = 2.6; b.scale.set(w, H, 0.06); b.position.set(w / 2, H / 2, 0); b.receiveShadow = true; face.add(b); const out = -Math.sign(Math.sin(pivot.rotation.y) * p.dz + Math.cos(pivot.rotation.y) * p.dx) * side; for (const [y0, y1, d] of [[0, 1, 0.085], [1, 1.06, 0.12]]) { const m = new T.Mesh(new T.BoxGeometry(1, 1, 1), stock('dark_wood', 0x40261a)); m.scale.set(w, y1 - y0, d - 0.03); m.position.set(w / 2, (y0 + y1) / 2, out * (d + 0.03) / 2); m.receiveShadow = true; face.add(m); } }   // from the corridor it is wall
    else for (const [geo, mat] of [[wood, stock('dark_wood', 0x40261a)], [brass, stock('brass', 0xb88c40)]]) { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; face.add(m); }
    const zx = Math.sin(pivot.rotation.y), zz = Math.cos(pivot.rotation.y); v.leaves.push({ face, sign, turn: -Math.sign(zx * p.dz + zz * p.dx) * side * 1.5 });
  }
  s.doorVisuals.set(p.id, v);
}

// ---- the moving pavement --------------------------------------------------------------------------------------
/** Out along the south side and back along the north, round a railed island: how fast, and which way, at a point. */
function lane(q, x, z, out) {
  const [[ax, , az], [bx]] = q.geometry.centres, cx = Math.max(ax, Math.min(bx, x)), rx = x - cx, rz = z - az, r = Math.hypot(rx, rz);
  const l = q.lanes.find((k) => r >= k.inner && r < k.outer); if (!l) return null;
  out.x = rz / r * l.speed; out.z = -rx / r * l.speed; return out;
}
function along(path, at, out) {
  let n = path.length, i = Math.floor(at) % n, f = at - Math.floor(at), a = path[i], b = path[(i + 1) % n];
  out.x = a[0] + (b[0] - a[0]) * f; out.z = a[2] + (b[2] - a[2]) * f; out.h = Math.atan2(b[0] - a[0], b[2] - a[2]); return out;
}
function benches(s, g, gltf) {
  const q = s.data.conveyors[0], fast = q.lanes.find((l) => l.id === 'fast'), nodes = gltf.scene.children.filter((o) => /^Moving.bench/.test(o.name)); if (!nodes.length) return;
  const ims = piece('moving bench', (y) => y.stand(0, 0.03, -0.25, Math.PI, () => bench(y, 1.6, 0.47, 0.92))).map(({ mat, geo }) => { const im = new T.InstancedMesh(geo, mat, nodes.length); im.name = 'Moving benches'; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); return im; });
  s.belt = { q, fast, ims, s: nodes.map((o) => (o.userData.bt_s || 0) / fast.length * fast.path.length), step: fast.speed / fast.length * fast.path.length, h0: along(fast.path, 0, {}).h };
  roll(s.belt, 0);
}
const at = {}, turn = new T.Quaternion(), up = new T.Vector3(0, 1, 0), where = new T.Vector3(), one = new T.Vector3(1, 1, 1), M = new T.Matrix4();
function roll(b, dt) {
  b.s.forEach((v, i) => { b.s[i] = (v + b.step * dt) % b.fast.path.length; along(b.fast.path, b.s[i], at); M.compose(where.set(at.x, 0, at.z), turn.setFromAxisAngle(up, at.h - b.h0), one); for (const im of b.ims) im.setMatrixAt(i, M); }); for (const im of b.ims) im.instanceMatrix.needsUpdate = true;
}
const push = {};
function pavement(s, dt, p) {
  const b = s.belt; if (!b || s.district !== 'fair' || s.powerOff) return;
  const near = p.position.x > 30; if (near) roll(b, dt);
  if (near && s.walkers) for (const n of s.walkers()) { const v = n.deck === 'Fair' && n.pos.x > 72 && !n.down && !n.seated && !n.errand && !n.puppet && lane(b.q, n.pos.x, n.pos.z, push); if (v) { const r = p.collisionWorld.resolveCapsuleXZ(n.pos.x + v.x * dt, n.pos.y, n.pos.z + v.z * dt, 0.265, 1.7, null, true); n.pos.x = r.x; n.pos.z = r.z; } }
  if (!near || p.currentDeck !== 'Fair' || p.isHiding || !lane(b.q, p.position.x, p.position.z, push)) return;
  const r = p.collisionWorld.resolveCapsuleXZ(p.position.x + push.x * dt, p.position.y, p.position.z + push.z * dt, p.capsuleRadius, p.height, null, true); p.position.x = r.x; p.position.z = r.z;
}
export const beltAt = (s, x, z) => s.belt && lane(s.belt.q, x, z, {});

// ---- trains ---------------------------------------------------------------------------------------------------
const NAME = { 'Fair.platform.board': 'the fair', 'Englewood.station.board': 'Englewood', 'Intramural.midway.board': 'the Midway', 'Intramural.manuf.board': 'Manufactures', 'Intramural.peristyle.board': 'the Peristyle' };
/** Every place you can board something, and where each takes you. */
function offers(s, p, consider) {
  s.boards ??= s.data.transits.flatMap((t) => t.type === 'ride' ? [] : t.stops.flatMap((id, i) => {
    const m = s.markersById.get(id), ways = t.type === 'chute' ? (i ? [] : [1]) : [-1, 1].filter((k) => t.stops[i + k]);
    return ways.map((k) => { const to = t.stops[i + k], split = ways.length > 1 ? 3 * k : 0; return { deck: m.deck, pos: [m.pos[0] + split, m.pos[1] + 1.2, m.pos[2]], to, type: t.type, label: t.type === 'chute' ? 'Slide down the laundry chute' : 'Take the train to ' + NAME[to] }; });
  }));
  for (const b of s.boards) { if (b.deck !== p.currentDeck) continue; const d = Math.hypot(b.pos[0] - p.position.x, b.pos[2] - p.position.z); if (d < 2.6) consider({ kind: 'ride', ride: b, label: b.label }, d, b.pos); }
}
function ride(s, b) {
  if (s.riding) return { ok: false }; s.riding = true;
  const m = s.markersById.get(b.to), h = (m.heading || 0), go = s.travel || (async () => {});
  go({ x: m.pos[0] + Math.sin(h) * 0.6, y: m.pos[1], z: m.pos[2] + Math.cos(h) * 0.6, h, deck: m.deck, type: b.type, to: NAME[b.to] }).finally(() => { s.riding = false; });
  return { ok: true };
}
