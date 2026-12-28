// Borrowed Time · swap the ship's mapped furniture cubes for the prop pack's models.
//
// ship.json "props" lists every piece of furniture mapped in the ship (185 of them), each with a centre,
// a size and, for most, its own solid collider ("col.<id>"). The kit draws them as plain boxes.
// Where the prop pack (assets/props/v1.0.0) has a matching model, the box is not drawn; the model is
// fitted inside the box instead, so it sits exactly where it was mapped and the existing collider
// still covers it. No box is drawn twice, and nothing is placed that the mapping did not ask for.
//
// A box keeps its cube when there's no sensible model (berths, wall shelves, partitions, lifeboats...),
// when the best fit would fill less than 40% of the mapped footprint, or when the kit animates it
// (the armoires Inspection.js opens as hiding closets: Kit.js never offers those).
import { THREE as T, loadGLB } from './three.js?v=20261223-wheel1';
import { aaaMetal, aaaSet } from './ShipTextures.js?v=20261223-wheel1';
import { CABIN_MODELS, FILL, paperMaterial, coverMaterial } from './CabinKit.js?v=20261223-wheel1';
import { cabinRoom } from './Saloon.js?v=20261223-wheel1';
import { DRESSING, planDressing } from './SetDressing.js?v=20261223-wheel1';

const BASE = './assets/props/v1.0.0/';
const MANIFEST = BASE + 'manifest_v1.0.0.json';
// v2 "AAA" packs (2026-12-24): keys are 'V2:<file id>'. index.json lists the files that actually exist.
const V2 = './assets/props/v2/';

// Mapped name -> prop pack key. First match wins.
const MAP = [
  [/^(Armoire|Suite wardrobe|Larder press|Steward linen press|Pantry dresser|Linen shelves|Waiters' locker|Bar locker)/, 'WARDROBE'],
  [/^Crates/, 'CARGO_CRATE'],
  [/^Bar counter/, 'BAR_COUNTER'],
  [/^(Cloak counter|Deposit counter)/, 'FRONT_DESK'],
  [/^(Desk officer|Purser desk|Desk chart table|Appraisal table)/, 'MANAGER_DESK'],
  [/^(Lounge writing table|Suite writing desk|Desk storekeeper|Steward desk)/, 'WRITING_DESK'],
  [/^Purser safe/, 'VAULT_SAFE'],
  [/^(Gem tray table|Cigar cabinet)/, 'DISPLAY_CASE'],
  [/valise$/, 'DIPLOMAT_BRIEFCASE'],
  [/^(Steamer trunk|Stores silver chest)/, 'STEAMER_TRUNK'],
  [/^Dispatch box/, 'IRON_STRONGBOX'],
  [/^Jewel case/, 'JEWELRY_BOX'],
  [/^Laundry lost property bin/, 'LINEN_CART'],
  [/^Bar till/, 'CASH_REGISTER'],
  [/^Service shelf/, 'V2:aaa_pantry_shelving_rack'],
  [/^Laundry sorting table/, 'V2:aaa_butcher_block_table'],
  [/^D\.table/, 'V2:aaa_banquet_table_draped'],
];
// Models that stand on the floor whatever height the mapped box is at (the saloon's tabletops float at 0.8 m).
const FLOOR = new Set(['V2:aaa_banquet_table_draped']);

// Furniture cubes the kit draws that ship.json never names (about 630). Matched by material, room type
// and size (metres, x/z either way round). Groups with no fitting model in the pack stay cubes:
// bunks (linen 2.0x0.6x0.9), galley ranges (steel), dining tables (oak 1.0x0.75x2.0), deck benches (teak).
const KIT_RULES = [
  { mat: 'oak', kinds: ['cabins'], size: [0.6, 1.9, 1.1], key: 'WARDROBE' },
  { mat: 'oak', kinds: ['cabins'], size: [1.2, 0.8, 0.6], key: 'WRITING_DESK' },
  { mat: 'oak', kinds: ['stores'], size: [1.2, 1.3, 1.2], key: 'CARGO_CRATE' },
  { mat: 'oak', kinds: ['stores'], size: [4.0, 1.3, 1.5], key: 'BAR_COUNTER' },   // the Red Room's bar
  { mat: 'oak', kinds: ['cargo'], size: [1.6, 1.8, 1.6], key: 'CARGO_CRATE' },
  { mat: 'oak', kinds: ['hall'], size: [0.8, 0.9, 0.8], key: 'LUGGAGE_PILE' },
  { mat: 'oak', kinds: ['bar'], size: [0.8, 0.75, 0.8], key: 'COCKTAIL_TABLE_STOOLS' },
  { mat: 'bt_carpet_red', size: [0.8, 0.9, 0.8], key: 'V2:aaa_chesterfield_chair', alt: 'CLUB_CHAIR' },
  { mat: 'bt_carpet_red', size: [0.6, 0.9, 0.6], key: 'V2:aaa_dining_chair_velvet', alt: 'CLUB_CHAIR' },
  { mat: 'bt_carpet_green', size: [0.8, 0.9, 0.8], key: 'V2:aaa_chesterfield_chair', alt: 'CLUB_CHAIR' },
  // Suite B1 (Celia Venn's, OneGlass.js) and the Palm Court tables: were plain boxes.
  { mat: 'velvet', kinds: ['lounge'], size: [0.7, 0.9, 0.7], key: 'V2:aaa_chesterfield_chair', alt: 'V2:aaa_dining_chair_velvet' },
  { mat: 'velvet', kinds: ['lounge'], size: [0.8, 0.85, 2.4], key: 'V2:aaa_velvet_chaise_lounge' },
  { mat: 'oak', kinds: ['lounge'], size: [0.7, 0.45, 0.9], key: 'BT:tea_table' },
  { mat: 'white', kinds: ['bar'], size: [0.9, 0.74, 0.9], key: 'BT:cafe_table' },
  { mat: 'bt_baize', kinds: ['smoking'], size: [0.9, 0.74, 0.9], key: 'BT:card_table' },   // the same table with a cloth top
  { mat: 'bt_wicker', size: [0.5, 0.9, 0.5], key: 'V2:aaa_dining_chair_velvet', alt: 'CLUB_CHAIR' },
  { mat: 'bt_leather', size: [0.5, 0.9, 0.5], key: 'V2:aaa_dining_chair_velvet', alt: 'CLUB_CHAIR' },
  // v2: galley steel work counters -> butcher-block tables; engine-room machinery -> boiler furnaces.
  { mat: 'oak', kinds: ['mess'], size: [1.0, 0.75, 3.0], key: 'V2:aaa_butcher_block_table', tile: true },   // mess tables (were plain blocks)
  { mat: 'steel', kinds: ['kitchen'], size: [1.0, 0.9, 1.6], key: 'V2:aaa_butcher_block_table' },
  { mat: 'steel', kinds: ['machinery'], size: [2.4, 2.6, 3.0], key: 'V2:aaa_boiler_furnace' },
];
// Seats turn to face their group (see _faceGroups).
const SEATS = new Set(['CLUB_CHAIR', 'V2:aaa_chesterfield_chair', 'V2:aaa_dining_chair_velvet']);
// Long pieces repeated along their length instead of stretched (a 7.9 m service shelf is four racks).
const TILE = new Set(['V2:aaa_pantry_shelving_rack']);
// Room pieces on the kit's partition walls (0.12 m slabs, 3.10 m high). Each side of a wall takes the piece
// for the room on that side; a side with no rule keeps the old slab. The pieces are one-sided, so each side
// is its own copy, flattened to stay within 8 cm of the wall's collider (the player can't clip into it).
const WALL_FINE = new Set(['hall', 'lounge', 'reception', 'smoking', 'library', 'dining', 'bar', 'lift_lobby', 'club']);
const WALL_RULES = [
  { mat: 'bt_panel_cream', key: 'V2:aaa_hotel_wall_wainscot_4m',
    room: r => WALL_FINE.has(r.kind) && /^[ABCD]$/.test(r.deck) || (r.kind === 'cabins' && !cabinRoom(r.id) && (r.fineCabin || r.cabinClass === 2)) },
  { mat: 'bt_crew_enamel', key: 'V2:aaa_ship_engine_bulkhead_4m', room: r => r.kind === 'machinery' },
];
const WALL_KEYS = WALL_RULES.map(r => r.key);
// Beds. The kit draws every bed as a linen box 2.0 x 0.55 x 0.9 (first-class staterooms too), an upper berth
// as a floating 0.15 m mattress at 1.53 m, and the upper berth's corner posts as 2 cm linen sticks. Models
// built for exactly those boxes (tools/blender/build_berths.py, with the add-on's AAA materials): the upper
// model brings its own posts from the floor, so the sticks are hidden.
const BEDS = { double: 'V2:aaa_stateroom_bed_double', fine: 'V2:aaa_stateroom_bed_single', lower: 'V2:aaa_berth_lower', upper: 'V2:aaa_berth_upper' };
const isFirstClass = r => r?.kind === 'cabins' && !!r.fineCabin;
const WALL_MIN = 1.6;
const near = (a, b) => Math.abs(a - b) < 0.08;
// One corridor drawn as several rooms with the same name (the side corridors on B-F) gets a wall across it
// wherever two segments meet without a portal: a dead end in the middle of a corridor. Those seams are
// opened: their wall slabs aren't drawn, their colliders are switched off, and an open portal joins the two
// rooms so anything that walks the room graph can use it.
function findSeams(data) {
  const seams = [], portals = data.portals || (data.portals = []);
  const linked = new Set(portals.map(p => [p.a, p.b].sort().join('|')));
  const rooms = (data.rooms || []).filter(r => r.polygon && /corridor|passage/i.test(r.name || ''));
  const edges = r => r.polygon.map((p, i) => [p, r.polygon[(i + 1) % r.polygon.length]]);
  for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) {
    const a = rooms[i], b = rooms[j];
    if (a.deck !== b.deck || a.name !== b.name || linked.has([a.id, b.id].sort().join('|'))) continue;
    for (const [p, q] of edges(a)) for (const [u, v] of edges(b)) {
      for (const ax of [0, 1]) {          // ax 0: edge runs along z at fixed x; ax 1: along x at fixed z
        const o = 1 - ax;
        if (Math.abs(p[ax === 0 ? 0 : 1] - q[ax === 0 ? 0 : 1]) > 1e-3 || Math.abs(u[ax === 0 ? 0 : 1] - v[ax === 0 ? 0 : 1]) > 1e-3) continue;
        const fixed = ax === 0 ? 0 : 1, run = ax === 0 ? 1 : 0;
        if (Math.abs(p[fixed] - u[fixed]) > 0.02) continue;
        const lo = Math.max(Math.min(p[run], q[run]), Math.min(u[run], v[run])), hi = Math.min(Math.max(p[run], q[run]), Math.max(u[run], v[run]));
        if (hi - lo < 0.8) continue;
        const at = p[fixed];
        seams.push({ rooms: [a.id, b.id], fixed, at, lo, hi });
        const mid = (lo + hi) / 2, pos = fixed === 0 ? [at, a.floor ?? 0, mid] : [mid, a.floor ?? 0, at];
        portals.push({ id: a.id + '.' + b.id + '.seam', a: a.id, b: b.id, deck: a.deck, type: 'open', pos,
          facing: fixed === 0 ? -Math.PI / 2 : 0, width: hi - lo, height: 2.3, default_state: 'open', locked: false, key: null,
          roles: ['any'], leaf: null, pivot: null, note: 'seam', pickable: false, leaf2: null, pivot2: null, piece: a.piece });
        void o;
      }
    }
  }
  return seams;
}
function onSeam(seams, room, c) {
  for (const s of seams) {
    if (!s.rooms.includes(room)) continue;
    const f = s.fixed === 0 ? c.x : c.z, r = s.fixed === 0 ? c.z : c.x;
    if (Math.abs(f - s.at) < 0.13 && r > s.lo - 0.05 && r < s.hi + 0.05) return true;
  }
  return false;
}

function kitRule(mat, kind, z) {
  return KIT_RULES.find(r => r.mat === mat && (!r.kinds || r.kinds.includes(kind)) && near(z.y, r.size[1]) &&
    ((near(z.x, r.size[0]) && near(z.z, r.size[2])) || (near(z.x, r.size[2]) && near(z.z, r.size[0]))));
}

const MIN_FILL = 0.4;
// Models keep close to real-world size: shrinking a chair or table to fit a small box makes doll furniture.
// Height picks a scale in this range; a model that would need less stays a cube.
const SCALE = { CARGO_CRATE: [0.6, 2.0], default: [0.8, 1.25] };
const STRETCH = [0.7, 1.5];
// How far length and depth may differ in stretch. Long pieces read fine stretched along their length.
const SKEW = { BAR_COUNTER: 2.2, FRONT_DESK: 2.2, BACK_BAR_SHELVES: 2.2, WARDROBE: 1.7, default: 1.45 };
const WALL_GAP = 0.35;   // a box face this close to the room's wall is its back

export class PropSwap {
  constructor(shipLoader) {
    this.s = shipLoader;
    this.byRoom = new Map();     // room -> [{prop, key}]
    this.models = new Map();     // key -> {scene, box}
    this.pending = new Map();    // chunk group -> [{prop, key, minY}]
    this.kitByKey = {};
    this.stats = { kitSwapped: 0, mapped: 0, swapped: 0, keptNoModel: 0, keptFit: 0, keptAnimated: 0, swappedIds: [], keptIds: [] };
  }

  async init() {
    const data = this.s.data;
    const res = await fetch(MANIFEST);
    if (!res.ok) throw new Error('prop pack manifest missing (' + res.status + ')');
    const man = await res.json();
    const files = new Map();
    for (const [folder, items] of Object.entries(man.folders || {})) for (const i of items) files.set(i.key, BASE + folder + '/' + i.file);
    try {
      const v2 = await (await fetch(V2 + 'index.json')).json();
      for (const [id, file] of Object.entries(v2.files || {})) files.set('V2:' + id, V2 + file);
    } catch (e) { console.warn('[PropSwap] v2 index missing', e); }
    for (const k of ['tea_table', 'cafe_table']) files.set('BT:' + k, './assets/story/oneglass/' + k + '.glb');
    files.set('BT:card_table', './assets/story/oneglass/cafe_table.glb');

    const want = new Set();
    for (const r of KIT_RULES) { if (files.has(r.key)) want.add(r.key); if (r.alt && files.has(r.alt)) want.add(r.alt); }
    for (const r of DRESSING) if (files.has(r.key)) want.add(r.key);
    for (const k of CABIN_MODELS) if (files.has(k)) want.add(k);
    for (const k of WALL_KEYS) if (files.has(k)) want.add(k);
    for (const k of Object.values(BEDS)) if (files.has(k)) want.add(k);
    for (const prop of data.props || []) {
      this.stats.mapped++;
      const key = MAP.find(([re]) => re.test(prop.id))?.[1];
      if (!key || !files.has(key)) { this.stats.keptNoModel++; this.stats.keptIds.push(prop.id + ' (no model)'); continue; }
      if (!this.byRoom.has(prop.room)) this.byRoom.set(prop.room, []);
      this.byRoom.get(prop.room).push({ prop, key });
      want.add(key);
    }
    await Promise.all([...want].map(async key => {
      try {
        const gltf = await loadGLB(files.get(key));
        const scene = key === 'BT:card_table' ? gltf.scene.clone() : gltf.scene;   // shares its file with the cafe table: keep the marble there
        const drop = [];
        scene.traverse(o => { if (o.isLight || o.isCamera) drop.push(o); if (o.isMesh) { o.castShadow = !/wall|ceiling|chandelier|sconce|column|lamp_post|door|window|panel/i.test(key); o.receiveShadow = true; for (const m of [].concat(o.material)) if (/walnut/i.test(m.name) && !m.userData.btLift) { m.userData.btLift = true; m.color.multiplyScalar(2.1); } else if (aaaMetal(m)) this.stats.metals = (this.stats.metals || 0) + 1; } });
        drop.forEach(o => o.parent?.remove(o));
        if (key === 'BT:card_table') scene.traverse(o => { if (o.isMesh && /marble/.test(o.material.name)) { const t = aaaSet('velvet_crimson', { normal: true }); o.material = Object.assign(o.material.clone(), { name: 'BT card cloth', map: null, normalMap: t.nrm, roughnessMap: null, roughness: 0.96, metalness: 0 }); o.material.color.set(0x1f4a2e); } });
        if (key.startsWith('BT:')) scene.traverse(o => {   // our own tables take the ship's shared wood and marble
          const lib = o.isMesh && (/wood/.test(o.material.name) ? 'mahogany_wood' : /marble/.test(o.material.name) ? 'marble_calacatta' : null);
          if (lib) { const t = aaaSet(lib, { normal: true }); Object.assign(o.material, { map: t.map, roughnessMap: t.rough, normalMap: t.nrm, roughness: 1 }); o.material.color.set(0xffffff); }
        });
        scene.updateMatrixWorld(true);
        this.models.set(key, { scene, box: new T.Box3().setFromObject(scene) });
      } catch (e) { console.warn('[PropSwap] model failed', key, e); }
    }));
    this.rooms = new Map((data.rooms || []).map(r => [r.id, r]));
    this.seams = findSeams(data);
    this._openSeams();
    // Free-standing v2 pieces where nothing is mapped (SetDressing.js), with colliders.
    // Swapped surfaces whose model is lower than the mapped box: thin kit pieces on the box (chart sheets,
    // blotters) and set-dressing on top go down to the model's real top instead of floating.
    this.tops = new Map();
    for (const list of this.byRoom.values()) for (const { prop, key } of list) {
      const m = this.models.get(key), fit = m && this._fit(prop, key);
      if (!fit || fit.tiles) continue;
      const boxTop = prop.center[1] + prop.size[1] / 2;
      const modelTop = (fit.floorY ?? prop.center[1] - prop.size[1] / 2) + this._surface(key) * fit.sy;
      if (modelTop < boxTop - 0.03 && modelTop > boxTop - 0.5) this.tops.set(prop.id, { prop, boxTop, modelTop });
    }
    this.dress = planDressing(data, key => this.models.get(key)?.box.getSize(new T.Vector3()) || null, id => this.tops.get(id)?.modelTop ?? null);
    this.dressByRoom = new Map();
    this.stats.dressed = {};
    for (const d of this.dress) {
      if (!this.dressByRoom.has(d.room)) this.dressByRoom.set(d.room, []);
      this.dressByRoom.get(d.room).push(d);
      this.stats.dressed[d.key] = (this.stats.dressed[d.key] || 0) + 1;
    }
    return this.stats;
  }

  // Called for every kit part as a chunk is built. True means "don't draw this box, a model replaces it".
  claim(group, room, shape, geo, matrix) {
    if (!geo.boundingBox) geo.computeBoundingBox();
    const box = (this._b ??= new T.Box3()).copy(geo.boundingBox).applyMatrix4(matrix);
    if (box.max.y - box.min.y < 0.04 && this.tops?.size) for (const t of this.tops.values()) {
      const p = t.prop;
      if (p.room !== room || Math.abs(box.min.y - t.boxTop) > 0.03) continue;
      const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
      if (Math.abs(cx - p.center[0]) > p.size[0] / 2 || Math.abs(cz - p.center[2]) > p.size[2] / 2) continue;
      const dy = t.modelTop - t.boxTop;
      matrix.elements[13] += dy; box.min.y += dy; box.max.y += dy;
      this.stats.lowered = (this.stats.lowered || 0) + 1;
      break;
    }
    const c = box.getCenter(this._c ??= new T.Vector3()), z = box.getSize(this._z ??= new T.Vector3());
    if (this.seams.length && z.y > 2.5 && Math.min(z.x, z.z) < 0.2 && onSeam(this.seams, room, c)) { this.stats.seamWalls = (this.stats.seamWalls || 0) + 1; return true; }
    const list = this.byRoom.get(room) || [];
    const i = list.findIndex(({ prop: p }) =>
      Math.abs(c.x - p.center[0]) < 0.04 && Math.abs(c.y - p.center[1]) < 0.04 && Math.abs(c.z - p.center[2]) < 0.04 &&
      Math.abs(z.x - p.size[0]) < 0.04 && Math.abs(z.y - p.size[1]) < 0.04 && Math.abs(z.z - p.size[2]) < 0.04);
    if (i < 0) return this._claimKit(group, room, shape, box, c, z, matrix);
    const { prop, key } = list[i];
    list.splice(i, 1);   // one box per mapped prop
    const fit = this._fit(prop, key);
    if (!fit) { this.stats.keptFit++; this.stats.keptIds.push(prop.id + ' (poor fit)'); return false; }
    if (!this.pending.has(group)) this.pending.set(group, []);
    this.pending.get(group).push({ prop, key, fit, minY: fit.floorY ?? box.min.y });
    return true;
  }

  // An unnamed furniture cube: swap it if a KIT_RULES entry matches and the model fits.
  _claimKit(group, room, shape, box, c, z, matrix) {
    if (geoVerts(this.s, shape) !== 24) return false;
    const kind = this.rooms.get(room)?.kind;
    const mat = this.s.kit.mats[this.s.kit.geo[shape].mat]?.name;
    const wall = this._claimWall(group, room, mat, box, c, z, matrix);
    if (wall !== null) return wall;
    if (mat === 'linen') { const bed = this._claimBed(group, room, box, c, z); if (bed !== null) return bed; }
    let rule = kitRule(mat, kind, z);
    if (rule && !this.models.has(rule.key) && rule.alt && this.models.has(rule.alt)) rule = { ...rule, key: rule.alt };
    if (room === 'Lower.guardroom' && rule?.tile && c.z > 7.6) return true;   // the brig end of the guard room has a bunk instead (SetDressing.js)
    if (!rule || !this.models.has(rule.key)) {
      // Tally of furniture cubes still drawn as boxes (debug: __BT_DEBUG__.propSwap().cubes).
      const k = mat + '|' + kind + '|' + [z.x, z.y, z.z].map(v => v.toFixed(2)).join('x');
      const t = (this.stats.cubes ??= {}); t[k] = (t[k] || 0) + 1;
      return false;
    }
    if (rule.key === 'WRITING_DESK' && FILL.test(room)) return true;   // Cabins.js furnishes these desks itself
    const prop = { id: 'kit ' + room + ' ' + mat, room, center: [c.x, c.y, c.z], size: [z.x, z.y, z.z], tile: rule.tile };
    let key = rule.key, fit = this._fit(prop, key);
    if (!fit && rule.alt && this.models.has(rule.alt)) fit = this._fit(prop, key = rule.alt);   // v2 model doesn't fit this box: the v1 one
    if (!fit) return false;
    if (!this.pending.has(group)) this.pending.set(group, []);
    this.pending.get(group).push({ prop, key, fit, minY: box.min.y, kit: true });
    return true;
  }

  attach(collision) { this.collision = collision; this._openSeams(); const t = collision.collidersById?.get('col.Table Lower.guardroom 1'); if (t) t.active = false; }
  // Switch off the colliders of corridor seam walls (see findSeams). Runs once both the collision world
  // and the seams exist, whichever comes last.
  _openSeams() {
    if (!this.collision || !this.seams?.length || this._seamsOpen) return;
    this._seamsOpen = true;
    for (const c of this.collision.allColliders) {
      if (c.type === 'wall' && onSeam(this.seams, c.room, { x: c.center[0], z: c.center[2] })) { c.active = false; this.stats.seamColliders = (this.stats.seamColliders || 0) + 1; }
    }
  }
  // Height of a model's main flat top (desk surface, counter), above its base: the median first hit of
  // rays dropped on the middle of its footprint. Ignores a lamp or clock that pokes above the surface.
  _surface(key) {
    const m = this.models.get(key);
    if (m.surface !== undefined) return m.surface;
    const rc = new T.Raycaster(), b = m.box, hs = [];
    for (let i = 1; i <= 5; i++) for (let j = 1; j <= 3; j++) {
      const x = b.min.x + (b.max.x - b.min.x) * (0.2 + 0.6 * (i - 1) / 4), z = b.min.z + (b.max.z - b.min.z) * (0.2 + 0.6 * (j - 1) / 2);
      rc.set(new T.Vector3(x, b.max.y + 1, z), new T.Vector3(0, -1, 0));
      const hit = rc.intersectObject(m.scene, true)[0];
      if (hit) hs.push(hit.point.y - b.min.y);
    }
    hs.sort((a, c) => a - c);
    return (m.surface = hs.length ? hs[hs.length >> 1] : b.max.y - b.min.y);
  }
  // A dressing piece's collider goes in with its model (never a collider without something drawn).
  _dressCollider(d) {
    if (d.solid) return;
    if (d.collide && this.collision?.addSolid) d.solid = this.collision.addSolid({
      id: 'col.dress.' + d.key + '.' + d.room, type: 'solid', room: d.room, deck: d.deck,
      center: [(d.box.x0 + d.box.x1) / 2, d.y + d.h / 2, (d.box.z0 + d.box.z1) / 2],
      size: [d.box.x1 - d.box.x0, d.h, d.box.z1 - d.box.z0] });
  }

  /** Every deck's, now. A match is dealt by where people can stand, so that must not depend on which decks a page has drawn so far. */
  solids() { for (const d of this.dress || []) if (this.models.has(d.key)) this._dressCollider(d); }

  // Add the fitted models to a chunk once its boxes have been built; rooms = the chunk's rooms (for set dressing).
  mount(group, rooms = []) {
    const list = this.pending.get(group) || [];
    this.pending.delete(group);
    this._faceGroups(list);
    this._hideBakedBeds(list);
    // Instanced: every copy of a model in this chunk is one draw per model part, not one per copy.
    const batches = new Map();   // key -> [Matrix4 holder transform]
    const q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    for (const { prop, key, fit, minY, kit, look } of list) {
      // A cabin's wallpaper or blanket is its own colour: that one part is drawn apart from the shared rest.
      const keys = look != null ? [key + '#rest', key + '#' + look] : [key];
      for (const k of keys) if (!batches.has(k)) batches.set(k, []);
      for (const [ox, oz] of fit.tiles || [[0, 0]]) {
        q.setFromAxisAngle(up, fit.yaw);
        for (const k of keys) batches.get(k).push(new T.Matrix4().compose(
          new T.Vector3(prop.center[0] + ox, minY, prop.center[2] + oz), q, new T.Vector3(fit.sx, fit.sy, fit.sz)));
      }
      if (kit) { this.stats.kitSwapped++; this.kitByKey[key] = (this.kitByKey[key] || 0) + 1; continue; }
      this.stats.swapped++;
      this.stats.swappedIds.push(prop.id + ' -> ' + key);
    }
    this.dressMounted ??= new Set();
    for (const room of new Set(rooms)) for (const d of (this.dressMounted.has(room) ? [] : (this.dressMounted.add(room), this.dressByRoom?.get(room) || []))) {
      if (!this.models.has(d.key)) continue;
      this._dressCollider(d);
      if (!batches.has(d.key)) batches.set(d.key, []);
      q.setFromAxisAngle(up, d.yaw);
      batches.get(d.key).push(new T.Matrix4().compose(new T.Vector3(d.x, d.y, d.z), q, new T.Vector3(d.s, d.s, d.s)));
    }
    const tmp = new T.Matrix4();
    for (const [key, mats] of batches) {
      for (const part of this._parts(key)) {
        const im = new T.InstancedMesh(part.geometry, part.material, mats.length);
        im.name = 'Props ' + key;
        im.castShadow = part.castShadow; im.receiveShadow = part.receiveShadow;
        mats.forEach((h, i) => im.setMatrixAt(i, tmp.multiplyMatrices(h, part.matrix)));
        im.instanceMatrix.needsUpdate = true;
        im.computeBoundingSphere();
        im.userData = { propKey: key, copies: mats.length };
        group.add(im);
        im.updateMatrixWorld(true);
        im.matrixAutoUpdate = false;
      }
    }
  }

  // A model's meshes with their transforms from the model root, floor-centred (as the old per-copy clone was).
  _parts(key) {
    const hash = key.indexOf('#');
    if (hash > 0) {
      this._looks ??= new Map();
      if (this._looks.has(key)) return this._looks.get(key);
      const look = key.slice(hash + 1), own = m => /damask|velvet_(burgundy|charcoal)/.test(m.name);
      let parts = this._parts(key.slice(0, hash));
      if (look === 'rest') parts = parts.filter(p => !own(p.material));
      else {
        const [cls, i] = look.split('.').map(Number);
        parts = parts.filter(p => own(p.material)).map(p => ({ ...p, material: /damask/.test(p.material.name) ? paperMaterial(p.material, cls, i) : coverMaterial(p.material, cls === 1, i) }));
      }
      this._looks.set(key, parts);
      return parts;
    }
    const m = this.models.get(key);
    if (m.parts) return m.parts;
    const mc = m.box.getCenter(new T.Vector3());
    const base = new T.Matrix4().makeTranslation(-mc.x, -m.box.min.y, -mc.z);
    m.scene.updateMatrixWorld(true);
    const inv = m.scene.matrixWorld.clone().invert();
    m.parts = [];
    m.scene.traverse(o => {
      if (!o.isMesh) return;
      m.parts.push({ geometry: o.geometry, material: o.material, castShadow: o.castShadow, receiveShadow: o.receiveShadow,
        matrix: base.clone().multiply(inv.clone().multiply(o.matrixWorld)) });
    });
    return m.parts;
  }

  // Free-standing seats face the middle of the seats around them (within 2.2 m), else the room centre.
  _faceGroups(list) {
    for (const it of list) {
      if (!SEATS.has(it.key) || it.fit.wall) continue;
      const [x, , z] = it.prop.center;
      const mates = list.filter(o => o !== it && SEATS.has(o.key) && o.prop.room === it.prop.room &&
        Math.hypot(o.prop.center[0] - x, o.prop.center[2] - z) < 2.2);
      let tx, tz;
      if (mates.length) {
        tx = mates.reduce((s, o) => s + o.prop.center[0], x) / (mates.length + 1);
        tz = mates.reduce((s, o) => s + o.prop.center[2], z) / (mates.length + 1);
      } else {
        const poly = this.rooms.get(it.prop.room)?.polygon;
        if (!poly) continue;
        tx = poly.reduce((s, q) => s + q[0], 0) / poly.length;
        tz = poly.reduce((s, q) => s + q[1], 0) / poly.length;
      }
      if (Math.hypot(tx - x, tz - z) > 0.05) it.fit.yaw = Math.atan2(tx - x, tz - z);
    }
  }

  // Best yaw and scale for the model inside the mapped box, or null if nothing fits it.
  // Height sets the base scale (kept near real size); length and depth may then stretch 0.7-1.5x
  // to meet the mapped footprint, which counters, desks and shelves take without looking wrong.
  _fit(prop, key) {
    const m = this.models.get(key);
    if (!m) return null;
    if (TILE.has(key) || prop.tile) return this._fitTiled(prop, key, m);
    if (FLOOR.has(key)) {
      const ms = m.box.getSize(new T.Vector3());
      const k = Math.min(prop.size[0] / ms.x, prop.size[2] / ms.z) * 1.02;
      if (k < 0.75 || k > 1.3) return null;
      return { yaw: 0, sx: k, sy: k, sz: k, fill: 1, floorY: this.rooms?.get(prop.room)?.floor };
    }
    const ms = m.box.getSize(new T.Vector3());
    const [sx, sy, sz] = prop.size;
    const back = this._backSide(prop);
    const [lo, hi] = SCALE[key] || SCALE.default;
    const base = Math.min(hi, Math.max(lo, sy / ms.y));
    if (ms.y * base > sy * 1.15) return null;   // too tall for its box
    // Model front is +Z (glTF convention); yaw turns its back (-Z) toward the named side.
    const yawFor = { '-z': 0, '+z': Math.PI, '-x': Math.PI / 2, '+x': -Math.PI / 2 };
    let best = null;
    for (const [side, yaw] of Object.entries(yawFor)) {
      const turned = Math.abs(Math.sin(yaw)) > 0.5;
      const bx = turned ? sz : sx, bz = turned ? sx : sz;   // box extent along the model's own x and z
      const kx = Math.min(STRETCH[1], Math.max(STRETCH[0], bx / (ms.x * base)));
      const kz = Math.min(STRETCH[1], Math.max(STRETCH[0], bz / (ms.z * base)));
      const wx = ms.x * base * kx, wz = ms.z * base * kz;
      if (wx > bx * 1.15 || wz > bz * 1.15) continue;     // would poke out of its collider
      if (Math.max(kx, kz) / Math.min(kx, kz) > (SKEW[key] || SKEW.default)) continue;   // visibly distorted
      const fill = (wx * wz) / (bx * bz);
      const score = fill + (side === back ? 0.3 : 0) - Math.abs(kx - kz) * 0.2;
      if (!best || score > best.score) best = { yaw, sx: base * kx, sy: base, sz: base * kz, fill, score, wall: !!back };
    }
    return best && best.fill >= MIN_FILL ? best : null;
  }

  // Some cabins also had bed parts baked into the deck model (a coverlet slab, a headboard board) over the
  // kit's bed box. Where a bed model now stands, those deck meshes are hidden so the two don't overlap.
  _hideBakedBeds(list) {
    const beds = list.filter(e => e.prop.id.startsWith('bed ') && e.key !== BEDS.upper);
    const root = this.s.shipRoot;
    if (!beds.length || !root) return;
    const b = new T.Box3();
    root.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || o.userData.propKey) return;
      b.setFromObject(o);
      for (const { prop, minY } of beds) {
        const [cx, , cz] = prop.center, [sx, , sz] = prop.size;
        if (b.min.x < cx - sx / 2 - 0.2 || b.max.x > cx + sx / 2 + 0.2 || b.min.z < cz - sz / 2 - 0.2 || b.max.z > cz + sz / 2 + 0.2) continue;
        if (b.min.y < minY - 0.05 || b.max.y > minY + 1.45) continue;
        o.visible = false;
        this.stats.bakedBedParts = (this.stats.bakedBedParts || 0) + 1;
        break;
      }
    });
  }

  // A bed box (see BEDS). Returns true when swapped or hidden, null when the box isn't a bed.
  _claimBed(group, room, box, c, z) {
    const r = this.rooms.get(room), floor = r?.floor ?? box.min.y;
    const alongX = z.x >= z.z, Lb = alongX ? z.x : z.z, Wb = alongX ? z.z : z.x;
    if (z.y > 1.6 && z.y < 1.9 && Lb < 0.05 && (r?.kind === 'cabins' || r?.kind === 'crew_bunks') && !isFirstClass(r)) {
      this.stats.bedPosts = (this.stats.bedPosts || 0) + 1;
      return true;
    }
    // A berth bench (5.2 m) is several berths end to end: split it into equal lengths near 2 m.
    const wide = Wb >= 1.5 && Wb <= 2.0 && Lb >= 1.8 && Lb <= 2.2;
    if (!wide && (Wb < 0.8 || Wb > 1.0 || Lb < 1.65 || Lb > 6.5)) return null;
    const n = wide ? 1 : Math.max(1, Math.round(Lb / 2.0)), each = Lb / n;
    if (each < 1.65 || each > 2.15) return null;
    let key, base;
    if (Math.abs(z.y - 0.56) < 0.06 && box.min.y - floor < 0.1) { key = wide ? BEDS.double : isFirstClass(r) ? BEDS.fine : BEDS.lower; base = box.min.y; }
    else if (!wide && Math.abs(z.y - 0.15) < 0.03 && box.min.y - floor > 1.0) { key = BEDS.upper; base = box.min.y - 1.455; }
    else return null;
    const m = this.models.get(key);
    if (!m) return null;
    const ms = m.box.getSize(new T.Vector3());
    const prop = { id: 'bed ' + room, room, center: [c.x, c.y, c.z], size: [z.x, z.y, z.z] };
    // Model length is its X with the headboard and pillow at -X: turn the head to whichever end of the bed
    // is nearer a wall (the original baked beds stand that way).
    const poly = r?.polygon || [];
    const wallDist = (px, pz) => { let d = 1e9; for (let i = 0; i < poly.length; i++) { const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length]; const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)); d = Math.min(d, Math.hypot(px - ax - t * dx, pz - az - t * dz)); } return d; };
    const yaw = alongX
      ? (wallDist(c.x + Lb / 2, c.z) < wallDist(c.x - Lb / 2, c.z) ? Math.PI : 0)
      : (wallDist(c.x, c.z + Lb / 2) < wallDist(c.x, c.z - Lb / 2) ? Math.PI / 2 : -Math.PI / 2);
    const tiles = [];
    for (let i = 0; i < n; i++) { const o = -Lb / 2 + each * (i + 0.5); tiles.push(alongX ? [o, 0] : [0, o]); }
    const fit = { yaw, sx: each / ms.x, sy: 1, sz: Wb / ms.z, fill: 1, tiles };
    if (!this.pending.has(group)) this.pending.set(group, []);
    this.pending.get(group).push({ prop, key, fit, minY: base, kit: true, look: key === BEDS.fine || key === BEDS.lower || key === BEDS.upper ? this._look(r, 1) : null });
    this.stats.beds = (this.stats.beds || 0) + n;
    return true;
  }

  // A partition slab: per side, the room piece for the room on that side. Returns true (slab hidden) when
  // both sides are covered, false when one is (slab kept behind it), null when it isn't a wall we dress.
  _claimWall(group, room, mat, box, c, z, matrix) {
    if (Math.abs(z.y - 3.1) > 0.05) return null;
    const alongX = z.x > z.z, L = alongX ? z.x : z.z, T0 = alongX ? z.z : z.x;
    if (Math.abs(T0 - 0.12) > 0.03 || L < WALL_MIN) return null;
    const rules = WALL_RULES.filter(r => r.mat === mat && this.models.has(r.key));
    if (!rules.length) return null;
    const deck = this.rooms.get(room)?.deck;
    const sides = alongX ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]];
    const got = [];
    for (const [nx, nz] of sides) {
      const at = this._roomAt(deck, c.x + nx * 0.5, c.z + nz * 0.5);
      const rule = at && rules.find(r => r.room(at));
      if (rule) got.push({ nx, nz, key: rule.key, look: this._look(at) });
    }
    const okLen = key => { const w = this.models.get(key).box.getSize(new T.Vector3()).x, k = L / Math.max(1, Math.round(L / w)) / w; return k >= 0.4 && k <= 1.4; };
    const use = got.filter(g => okLen(g.key));
    if (!use.length) return false;
    const both = use.length === 2;
    for (const { nx, nz, key, look } of use) {
      const m = this.models.get(key), ms = m.box.getSize(new T.Vector3());
      const n = Math.max(1, Math.round(L / ms.x)), kx = L / n / ms.x;
      // The panel fills this side's half of the wall's own thickness: its face is exactly where the old
      // slab face was, so furniture, portraits and sconces placed flush to the wall keep their relation to
      // it, and nothing sticks out past the collider or past the wall's ends.
      const d = T0 / 2, kz = d / ms.z, off = d / 2;
      const yaw = Math.atan2(nx, nz);                       // model front (+Z) faces this side's room
      const tiles = [];
      for (let i = 0; i < n; i++) {
        const o = -L / 2 + L / n * (i + 0.5);
        tiles.push(alongX ? [o + nx * off, nz * off] : [nx * off, o + nz * off]);
      }
      const prop = { id: 'wall ' + room + ' ' + mat, room, center: [c.x, c.y, c.z], size: [z.x, z.y, z.z] };
      if (!this.pending.has(group)) this.pending.set(group, []);
      this.pending.get(group).push({ prop, key, fit: { yaw, sx: kx, sy: z.y / ms.y, sz: kz, tiles }, minY: box.min.y, kit: true, look });
      this.stats.wallSides = (this.stats.wallSides || 0) + 1;
    }
    if (!both && matrix) {
      // One side dressed: the slab keeps only its uncovered half, so it never shares a face with the panel.
      const [{ nx, nz }] = use;
      const W = new T.Matrix4().makeTranslation(c.x - nx * T0 / 4, 0, c.z - nz * T0 / 4)
        .multiply(new T.Matrix4().makeScale(alongX ? 1 : 0.5, 1, alongX ? 0.5 : 1))
        .multiply(new T.Matrix4().makeTranslation(-c.x, 0, -c.z));
      matrix.premultiply(W);
    }
    return both;
  }

  _look(room, shift = 0) {
    const c = this.s.cabins?.get(room?.id);
    return c?.paper != null ? c.cls + '.' + (c.paper + shift) % 5 : null;
  }

  _roomAt(deck, x, z) {
    this._deckRooms ??= new Map();
    if (!this._deckRooms.has(deck)) this._deckRooms.set(deck, [...this.rooms.values()].filter(r => r.deck === deck && r.polygon?.length >= 3));
    for (const r of this._deckRooms.get(deck)) {
      const poly = r.polygon; let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, zi] = poly[i], [xj, zj] = poly[j];
        if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
      }
      if (inside) return r;
    }
    return null;
  }

  // Repeat the model along the box's long side, back to the wall. Each copy is stretched at most 0.75-1.35x.
  _fitTiled(prop, key, m) {
    const ms = m.box.getSize(new T.Vector3());
    const [sx, sy, sz] = prop.size;
    const base = Math.min(1.25, Math.max(0.8, sy / ms.y));
    if (ms.y * base > sy * 1.15) return null;
    const alongX = sx >= sz, L = alongX ? sx : sz, D = alongX ? sz : sx;
    const n = Math.max(1, Math.round(L / (ms.x * base)));
    const kx = L / n / (ms.x * base), kz = Math.min(1.3, Math.max(0.7, D / (ms.z * base)));
    if (kx < 0.75 || kx > 1.35 || ms.z * base * kz > D * 1.2) return null;
    const back = this._backSide(prop);
    // Back (-Z) toward the wall: along X the back faces -z or +z; along Z it faces -x or +x.
    const yaw = alongX ? (back === '+z' ? Math.PI : 0) : (back === '-x' ? Math.PI / 2 : -Math.PI / 2);
    const tiles = [];
    for (let i = 0; i < n; i++) { const o = -L / 2 + L / n * (i + 0.5); tiles.push(alongX ? [o, 0] : [0, o]); }
    return { yaw, sx: base * kx, sy: base, sz: base * kz, fill: 1, wall: true, tiles };
  }

  // Which side of the box is against the room's wall ('-x' '+x' '-z' '+z'), or null if free-standing.
  _backSide(prop) {
    const poly = this.rooms.get(prop.room)?.polygon;
    if (!poly) return null;
    const [cx, , cz] = prop.center, [sx, , sz] = prop.size;
    const faces = { '-x': [cx - sx / 2, cz], '+x': [cx + sx / 2, cz], '-z': [cx, cz - sz / 2], '+z': [cx, cz + sz / 2] };
    let best = null, bestD = WALL_GAP;
    for (const [side, [px, pz]] of Object.entries(faces)) {
      for (let i = 0; i < poly.length; i++) {
        const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
        const d = Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
        if (d < bestD) { bestD = d; best = side; }
      }
    }
    return best;
  }
}

function geoVerts(s, shape) { return s.kit.geo[shape].p[1] / 3; }
