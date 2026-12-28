import { THREE, loadGLB } from './three.js?v=20261223-wheel1';

const MANIFEST_URL = './assets/props/v1.0.0/manifest_v1.0.0.json';
const PROPS_BASE = './assets/props/v1.0.0/';

// Rooms with custom UnderworldRooms.js center layouts — place only subtle edge/corner props
const UNDERWORLD_IDS = new Set([
  'E.mess', 'F.fore1port', 'D.aft1port', 'F.dining', 'E.stores',
  'Lower.vault', 'Lower.aft1stbd', 'Lower.aft1port', 'Lower.aft3stbd',
]);

// Plain freight only for Lower.aft3stbd (strictly NO glow, NO shrine, NO ornate items)
const CARGO_HOLD_PLAIN = ['CARGO_CRATE', 'STEAMER_TRUNK', 'LUGGAGE_PILE', 'IRON_STRONGBOX'];

// Small tabletop items that look best on a dark-wood pedestal/side-table (0.72m high)
const TABLETOP_KEYS = new Set([
  'TABLE_LAMP', 'CHAMPAGNE', 'NECKLACE_BUST', 'JEWELRY_BOX', 'DIAMOND_TIARA',
  'POCKET_WATCH', 'FABERGE_EGG', 'CASH_AND_CHIPS', 'HOLLOW_BOOK', 'CHRONO_WATCH',
  'SAFECRACKER_RIG', 'LOCKPICK_ROLL', 'SPY_CAMERA', 'ALARM_JAMMER',
  'DISGUISE_PASS_KIT', 'DEADDROP_CAPSULE', 'GLASS_CUTTER_RIG', 'CASH_REGISTER',
]);

const WALL_MOUNT_Y = {
  WALL_SCONCE: 1.9,
  KEY_RACK: 1.45,
  FUSEBOX: 1.4,
  HIDDEN_WALL_SAFE: 1.45,
  DEPOSIT_BOX_WALL: 0.0,
};

// Themed pools covering all 60 v1.0.0 GLBs across room categories
const KIND_POOLS = {
  reception: [
    'FRONT_DESK', 'KEY_RACK', 'LUGGAGE_CART', 'POTTED_PALM', 'LOBBY_CLOCK',
    'LOBBY_SIGN', 'DISPLAY_CASE', 'STANCHION', 'WALL_SCONCE', 'LUGGAGE_PILE',
    'PHONE_BOOTH', 'DECO_FLOOR_LAMP_ASHTRAY', 'HALLWAY_CONSOLE',
  ],
  lift_lobby: [
    'POTTED_PALM', 'LOBBY_CLOCK', 'LOBBY_SIGN', 'STANCHION', 'WALL_SCONCE',
    'LUGGAGE_CART', 'HALLWAY_CONSOLE', 'DECO_FLOOR_LAMP_ASHTRAY', 'PHONE_BOOTH',
  ],
  promenade: [
    'POTTED_PALM', 'CLUB_CHAIR', 'DECO_FLOOR_LAMP_ASHTRAY', 'STANCHION',
    'LUGGAGE_CART', 'LOBBY_SIGN', 'WALL_SCONCE', 'STEAMER_TRUNK',
  ],
  hall: [
    'HALLWAY_CONSOLE', 'POTTED_PALM', 'WALL_SCONCE', 'LUGGAGE_CART',
    'LUGGAGE_PILE', 'LOBBY_SIGN', 'STANCHION', 'PHONE_BOOTH', 'LINEN_CART',
    'ROOM_SERVICE_CART', 'DECO_FLOOR_LAMP_ASHTRAY',
  ],
  lounge: [
    'CLUB_CHAIR', 'TABLE_LAMP', 'POTTED_PALM', 'UPRIGHT_PIANO',
    'COCKTAIL_TABLE_STOOLS', 'CHAMPAGNE', 'DECO_FLOOR_LAMP_ASHTRAY',
    'LOBBY_CLOCK', 'WALL_SCONCE', 'DISPLAY_CASE', 'FABERGE_EGG',
    'DIAMOND_TIARA', 'NECKLACE_BUST',
  ],
  smoking: [
    'CLUB_CHAIR', 'POKER_TABLE', 'COCKTAIL_TABLE_STOOLS', 'DECO_FLOOR_LAMP_ASHTRAY',
    'CHAMPAGNE', 'TABLE_LAMP', 'CASH_AND_CHIPS', 'WALL_SCONCE', 'POCKET_WATCH',
    'HOLLOW_BOOK',
  ],
  library: [
    'WRITING_DESK', 'CLUB_CHAIR', 'TABLE_LAMP', 'HOLLOW_BOOK', 'POCKET_WATCH',
    'LOBBY_CLOCK', 'WALL_SCONCE', 'FABERGE_EGG', 'DIPLOMAT_BRIEFCASE',
    'HIDDEN_WALL_SAFE',
  ],
  dining: [
    'COCKTAIL_TABLE_STOOLS', 'CHAMPAGNE', 'POTTED_PALM', 'UPRIGHT_PIANO',
    'STANCHION', 'WALL_SCONCE', 'TABLE_LAMP', 'ROOM_SERVICE_CART',
    'DECO_FLOOR_LAMP_ASHTRAY', 'CLUB_CHAIR',
  ],
  bar: [
    'BAR_COUNTER', 'BACK_BAR_SHELVES', 'COCKTAIL_TABLE_STOOLS', 'CHAMPAGNE',
    'CASH_REGISTER', 'JUKEBOX', 'SLOT_MACHINE', 'DECO_FLOOR_LAMP_ASHTRAY',
    'CLUB_CHAIR', 'WALL_SCONCE',
  ],
  club: [
    'POKER_TABLE', 'ROULETTE_TABLE', 'BLACKJACK_TABLE', 'SLOT_MACHINE',
    'JUKEBOX', 'BAR_COUNTER', 'BACK_BAR_SHELVES', 'COCKTAIL_TABLE_STOOLS',
    'CASH_AND_CHIPS', 'CHAMPAGNE', 'STANCHION', 'CLUB_CHAIR',
  ],
  mess: [
    'POKER_TABLE', 'BLACKJACK_TABLE', 'ROULETTE_TABLE', 'SLOT_MACHINE',
    'COCKTAIL_TABLE_STOOLS', 'JUKEBOX', 'CASH_AND_CHIPS', 'CHAMPAGNE',
    'CARGO_CRATE', 'DECO_FLOOR_LAMP_ASHTRAY',
  ],
  cabins: [
    'HOTEL_BED', 'WARDROBE', 'VANITY_DRESSER', 'WRITING_DESK', 'TABLE_LAMP',
    'STEAMER_TRUNK', 'LUGGAGE_PILE', 'JEWELRY_BOX', 'POCKET_WATCH',
    'DIAMOND_TIARA', 'NECKLACE_BUST', 'FABERGE_EGG', 'DIPLOMAT_BRIEFCASE',
    'HOLLOW_BOOK', 'DISGUISE_PASS_KIT', 'LOCKPICK_ROLL', 'SPY_CAMERA',
    'HIDDEN_WALL_SAFE', 'FLOOR_SAFE', 'WALL_SCONCE', 'CLUB_CHAIR',
  ],
  crew_bunks: [
    'STEAMER_TRUNK', 'LUGGAGE_PILE', 'WARDROBE', 'CARGO_CRATE', 'FUSEBOX',
    'LOCKPICK_ROLL', 'DISGUISE_PASS_KIT', 'ALARM_JAMMER', 'WALL_SCONCE',
  ],
  wardrobe: [
    'WARDROBE', 'VANITY_DRESSER', 'STEAMER_TRUNK', 'DISGUISE_PASS_KIT',
    'LUGGAGE_PILE', 'TABLE_LAMP', 'JEWELRY_BOX',
  ],
  service: [
    'MANAGER_DESK', 'FILING_CABINET', 'LINEN_CART', 'ROOM_SERVICE_CART',
    'CASH_REGISTER', 'KEY_RACK', 'FUSEBOX', 'SAFECRACKER_RIG', 'ALARM_JAMMER',
    'GLASS_CUTTER_RIG', 'DEADDROP_CAPSULE', 'CHRONO_WATCH', 'DIPLOMAT_BRIEFCASE',
    'PHONE_BOOTH', 'FLOOR_SAFE',
  ],
  kitchen: [
    'ROOM_SERVICE_CART', 'CARGO_CRATE', 'FUSEBOX', 'FILING_CABINET',
    'LINEN_CART', 'IRON_STRONGBOX',
  ],
  laundry: [
    'LINEN_CART', 'STEAMER_TRUNK', 'CARGO_CRATE', 'FUSEBOX', 'LUGGAGE_PILE',
  ],
  bridge: [
    'MANAGER_DESK', 'FILING_CABINET', 'LOBBY_CLOCK', 'FUSEBOX',
    'CHRONO_WATCH', 'SPY_CAMERA', 'DIPLOMAT_BRIEFCASE',
  ],
  bath: [
    'LINEN_CART', 'VANITY_DRESSER', 'WALL_SCONCE', 'POTTED_PALM',
  ],
  vault: [
    'VAULT_SAFE', 'VAULT_DOOR', 'DEPOSIT_BOX_WALL', 'FLOOR_SAFE',
    'HIDDEN_WALL_SAFE', 'GOLD_BULLION', 'IRON_STRONGBOX', 'CASH_AND_CHIPS',
    'NECKLACE_BUST', 'DIAMOND_TIARA', 'FABERGE_EGG', 'JEWELRY_BOX',
    'SAFECRACKER_RIG', 'GLASS_CUTTER_RIG', 'ALARM_JAMMER',
  ],
  stores: [
    'CARGO_CRATE', 'STEAMER_TRUNK', 'IRON_STRONGBOX', 'FLOOR_SAFE',
    'FILING_CABINET', 'FUSEBOX', 'LUGGAGE_PILE', 'SAFECRACKER_RIG',
    'ALARM_JAMMER', 'GLASS_CUTTER_RIG', 'DEADDROP_CAPSULE', 'LOCKPICK_ROLL',
    'CHRONO_WATCH', 'SPY_CAMERA', 'GOLD_BULLION', 'DISPLAY_CASE',
  ],
  cargo: [
    'CARGO_CRATE', 'STEAMER_TRUNK', 'LUGGAGE_PILE', 'IRON_STRONGBOX',
    'VAULT_SAFE', 'GOLD_BULLION', 'DEADDROP_CAPSULE', 'DIPLOMAT_BRIEFCASE',
    'FUSEBOX',
  ],
  machinery: [
    'FUSEBOX', 'CARGO_CRATE', 'IRON_STRONGBOX', 'ALARM_JAMMER',
    'GLASS_CUTTER_RIG', 'SAFECRACKER_RIG', 'DEADDROP_CAPSULE', 'CHRONO_WATCH',
  ],
};

function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pointInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    const intersect = ((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const len2 = dx * dx + dz * dz;
  if (len2 < 1e-8) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

function minEdgeDist(x, z, poly) {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const d = distToSeg(x, z, a[0], a[1], b[0], b[1]);
    if (d < best) best = d;
  }
  return best;
}

function polyStats(poly) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  let area2 = 0, cx = 0, cz = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, z0] = poly[i];
    const [x1, z1] = poly[(i + 1) % poly.length];
    if (x0 < minX) minX = x0;
    if (x0 > maxX) maxX = x0;
    if (z0 < minZ) minZ = z0;
    if (z0 > maxZ) maxZ = z0;
    const cross = x0 * z1 - x1 * z0;
    area2 += cross;
    cx += (x0 + x1) * cross;
    cz += (z0 + z1) * cross;
  }
  const area = Math.abs(area2) * 0.5;
  if (Math.abs(area2) > 1e-6) {
    cx /= (3 * area2);
    cz /= (3 * area2);
  } else {
    cx = (minX + maxX) * 0.5;
    cz = (minZ + maxZ) * 0.5;
  }
  return { minX, maxX, minZ, maxZ, width: maxX - minX, depth: maxZ - minZ, area, cx, cz };
}

// Shared pedestal geometry/material for small tabletop props (ZERO PointLights)
let _plinthGeoTop = null;
let _plinthGeoCol = null;
let _plinthGeoBase = null;
let _plinthMatWood = null;
let _plinthMatBrass = null;

function makeTabletopPlinth() {
  if (!_plinthGeoTop) {
    _plinthGeoTop = new THREE.CylinderGeometry(0.28, 0.28, 0.04, 14);
    _plinthGeoCol = new THREE.CylinderGeometry(0.055, 0.075, 0.66, 10);
    _plinthGeoBase = new THREE.CylinderGeometry(0.19, 0.21, 0.04, 14);
    _plinthMatWood = new THREE.MeshStandardMaterial({ color: 0x382014, roughness: 0.48, metalness: 0.08 });
    _plinthMatBrass = new THREE.MeshStandardMaterial({ color: 0xb89242, roughness: 0.34, metalness: 0.78 });
  }
  const g = new THREE.Group();
  const base = new THREE.Mesh(_plinthGeoBase, _plinthMatBrass);
  base.position.y = 0.02;
  const col = new THREE.Mesh(_plinthGeoCol, _plinthMatWood);
  col.position.y = 0.35;
  const top = new THREE.Mesh(_plinthGeoTop, _plinthMatWood);
  top.position.y = 0.70;
  g.add(base, col, top);
  return g;
}

export class PropPlacer {
  constructor(shipLoader) {
    this.shipLoader = shipLoader;
    this.root = new THREE.Group();
    this.root.name = 'ProceduralBlenderProps';
    this.deckGroups = new Map();
    this.planByDeck = new Map();
    this.loadedDecks = new Set();
    this.loadingDecks = new Map();
    this.templateCache = new Map();
    this.catalog = new Map(); // key -> manifest entry
    this.activeDeck = null;
    this.ready = false;
    this.mountedCounts = new Map();
    this._initPromise = null;
  }

  async init() {
    if (this._initPromise) return this._initPromise;
    this._initPromise = this._doInit();
    return this._initPromise;
  }

  async _doInit() {
    const res = await fetch(MANIFEST_URL);
    if (!res.ok) throw new Error('Failed to load v1.0.0 prop manifest: HTTP ' + res.status);
    const manifest = await res.json();
    for (const [folder, items] of Object.entries(manifest.folders || {})) {
      for (const item of items) {
        this.catalog.set(item.key, {
          ...item,
          url: PROPS_BASE + folder + '/' + item.file,
        });
      }
    }

    if (this.shipLoader?.shipRoot) {
      this.shipLoader.shipRoot.add(this.root);
    }

    this._buildPlacementPlan();
    this.ready = true;
    if (this.activeDeck) {
      this.setActiveDeck(this.activeDeck);
    }
    return this.getStats();
  }

  _collectExclusions(deckId) {
    const data = this.shipLoader?.data;
    const discs = [];
    if (!data) return discs;

    // 1. Portals / doorways
    for (const p of data.portals || []) {
      if (p.deck !== deckId || !Array.isArray(p.pos)) continue;
      const w = Number(p.width) || 1.6;
      const r = Math.max(1.85, Math.min(w * 0.45 + 1.0, 2.85));
      discs.push({ x: p.pos[0], z: p.pos[2], r });
    }

    // 2. Stairs touching this deck
    for (const s of data.stairs || []) {
      if (s.from_deck === deckId && Array.isArray(s.bottom)) {
        discs.push({ x: s.bottom[0], z: s.bottom[2], r: 2.35 });
      }
      if (s.to_deck === deckId && Array.isArray(s.top)) {
        discs.push({ x: s.top[0], z: s.top[2], r: 2.35 });
      }
    }

    // 3. Lifts
    for (const l of data.lifts || []) {
      const hasStop = (l.stops || []).some((st) => st.deck === deckId);
      if (!hasStop) continue;
      if (Array.isArray(l.shaft_polygon) && l.shaft_polygon.length) {
        const st = polyStats(l.shaft_polygon);
        discs.push({ x: st.cx, z: st.cz, r: Math.max(st.width, st.depth) * 0.6 + 1.8 });
      }
    }

    // 4. Markers (NPC spawns, loot, safes, work stations)
    for (const m of data.markers || []) {
      if (m.deck !== deckId || !Array.isArray(m.pos)) continue;
      discs.push({ x: m.pos[0], z: m.pos[2], r: 1.35 });
    }

    // 5. D-Deck hero spawn & strongbox clearance
    if (deckId === 'D') {
      discs.push({ x: 0, z: 0, r: 2.8 });
      discs.push({ x: -8.35, z: -8.0, r: 2.5 });
      discs.push({ x: 0, z: -6.0, r: 2.2 });
    }

    // 6. Lower.aft3stbd hidden coffin corner & existing freight crates
    if (deckId === 'Lower') {
      discs.push({ x: 6.5, z: 36.8, r: 2.4 });
      discs.push({ x: 4.05, z: 34.4, r: 1.3 });
      discs.push({ x: 6.85, z: 34.4, r: 1.3 });
      discs.push({ x: 4.05, z: 37.1, r: 1.3 });
      discs.push({ x: 6.85, z: 37.1, r: 1.3 });
    }

    return discs;
  }

  _buildPlacementPlan() {
    const data = this.shipLoader?.data;
    if (!data?.rooms) return;

    const allKeys = Array.from(this.catalog.keys());
    const usedKeyCount = new Map();
    for (const k of allKeys) usedKeyCount.set(k, 0);

    // Group rooms by deck
    const roomsByDeck = new Map();
    for (const r of data.rooms) {
      if (!Array.isArray(r.polygon) || r.polygon.length < 3) continue;
      if (!roomsByDeck.has(r.deck)) roomsByDeck.set(r.deck, []);
      roomsByDeck.get(r.deck).push(r);
    }

    for (const [deckId, rooms] of roomsByDeck.entries()) {
      const grp = new THREE.Group();
      grp.name = 'Props_' + deckId;
      grp.visible = false;
      this.root.add(grp);
      this.deckGroups.set(deckId, grp);

      const exclusions = this._collectExclusions(deckId);
      const deckPlan = [];
      // Cap per-deck prop count so draw calls stay snappy while every deck feels rich
      const maxDeckProps = (deckId === 'D' || deckId === 'E' || deckId === 'F' || deckId === 'Lower') ? 54 : 42;

      // Sort rooms deterministically: bigger/hero rooms first, then cabins/halls
      const sortedRooms = [...rooms].sort((a, b) => {
        const sa = polyStats(a.polygon).area;
        const sb = polyStats(b.polygon).area;
        return sb - sa || a.id.localeCompare(b.id);
      });

      for (const room of sortedRooms) {
        if (deckPlan.length >= maxDeckProps) break;
        const st = polyStats(room.polygon);
        if (st.area < 4.5 || st.width < 1.9 || st.depth < 1.9) continue;

        const isCargoHold = room.id === 'Lower.aft3stbd';
        const isUnderworld = UNDERWORLD_IDS.has(room.id);
        const rng = mulberry32(hashStr(room.id + ':v1props'));

        let pool;
        if (isCargoHold) {
          pool = CARGO_HOLD_PLAIN;
        } else {
          const kind = room.kind || 'hall';
          pool = KIND_POOLS[kind] || KIND_POOLS.hall;
        }
        pool = pool.filter((k) => this.catalog.has(k));
        if (!pool.length) continue;

        // How many props to attempt in this room
        let targetCount = st.area > 60 ? 5 : st.area > 25 ? 3 : st.area > 10 ? 2 : 1;
        if (isUnderworld) targetCount = Math.min(targetCount, 2);
        if (room.kind === 'hall' || room.kind === 'promenade') targetCount = Math.min(targetCount, 3);
        if (room.kind === 'cabins') targetCount = Math.min(targetCount, 2);

        const roomPlaced = [];

        for (let attemptIdx = 0; attemptIdx < targetCount; attemptIdx++) {
          if (deckPlan.length >= maxDeckProps) break;

          // Bias toward less-used keys in the pool so all 60 props appear across the ship
          let chosenKey = pool[Math.floor(rng() * pool.length)];
          let bestCount = usedKeyCount.get(chosenKey) ?? 0;
          for (let s = 0; s < 4; s++) {
            const cand = pool[Math.floor(rng() * pool.length)];
            const c = usedKeyCount.get(cand) ?? 0;
            if (c < bestCount) {
              chosenKey = cand;
              bestCount = c;
            }
          }
          const item = this.catalog.get(chosenKey);
          if (!item) continue;

          if (item.pivot === 'WALL') {
            const spot = this._findWallSpot(room, exclusions, roomPlaced, rng);
            if (!spot) continue;
            roomPlaced.push(spot);
            deckPlan.push({
              key: chosenKey,
              url: item.url,
              pivot: 'WALL',
              roomId: room.id,
              x: spot.x,
              y: room.floor + (WALL_MOUNT_Y[chosenKey] ?? 1.45),
              z: spot.z,
              rotY: spot.rotY,
              tabletop: false,
            });
            usedKeyCount.set(chosenKey, (usedKeyCount.get(chosenKey) || 0) + 1);
          } else {
            const spot = this._findFloorSpot(room, st, exclusions, roomPlaced, rng, isUnderworld);
            if (!spot) continue;
            roomPlaced.push(spot);
            const tabletop = !isCargoHold && TABLETOP_KEYS.has(chosenKey);
            deckPlan.push({
              key: chosenKey,
              url: item.url,
              pivot: 'FLOOR',
              roomId: room.id,
              x: spot.x,
              y: room.floor,
              z: spot.z,
              rotY: spot.rotY,
              tabletop,
            });
            usedKeyCount.set(chosenKey, (usedKeyCount.get(chosenKey) || 0) + 1);
          }
        }
      }

      this.planByDeck.set(deckId, deckPlan);
    }
  }

  _findWallSpot(room, exclusions, roomPlaced, rng) {
    const poly = room.polygon;
    const n = poly.length;
    const startEdge = Math.floor(rng() * n);
    for (let offset = 0; offset < n; offset++) {
      const idx = (startEdge + offset) % n;
      const a = poly[idx];
      const b = poly[(idx + 1) % n];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const len = Math.hypot(dx, dz);
      if (len < 1.8) continue;

      const t = 0.25 + rng() * 0.5;
      const wx = a[0] + dx * t;
      const wz = a[1] + dz * t;

      // Determine inward normal by testing both perpendicular directions
      let nx = -dz / len;
      let nz = dx / len;
      if (!pointInPoly(wx + nx * 0.2, wz + nz * 0.2, poly)) {
        nx = -nx;
        nz = -nz;
        if (!pointInPoly(wx + nx * 0.2, wz + nz * 0.2, poly)) continue;
      }

      const px = wx + nx * 0.08;
      const pz = wz + nz * 0.08;

      if (this._isBlocked(px, pz, exclusions, roomPlaced, 1.35)) continue;
      const rotY = Math.atan2(nx, nz);
      return { x: px, z: pz, rotY };
    }
    return null;
  }

  _findFloorSpot(room, st, exclusions, roomPlaced, rng, edgePrefer) {
    const poly = room.polygon;
    const wallInset = 0.72;

    for (let tries = 0; tries < 28; tries++) {
      let x, z;
      if (edgePrefer && tries < 18) {
        // Pick near a polygon edge so underworld center tables stay completely clear
        const idx = Math.floor(rng() * poly.length);
        const a = poly[idx];
        const b = poly[(idx + 1) % poly.length];
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const len = Math.hypot(dx, dz);
        if (len < 1.5) continue;
        const t = 0.2 + rng() * 0.6;
        let nx = -dz / len, nz = dx / len;
        if (!pointInPoly(a[0] + dx * t + nx * 0.3, a[1] + dz * t + nz * 0.3, poly)) {
          nx = -nx;
          nz = -nz;
        }
        const inset = 0.85 + rng() * 0.5;
        x = a[0] + dx * t + nx * inset;
        z = a[1] + dz * t + nz * inset;
      } else {
        x = st.minX + wallInset + rng() * Math.max(0.1, st.width - wallInset * 2);
        z = st.minZ + wallInset + rng() * Math.max(0.1, st.depth - wallInset * 2);
      }

      if (!pointInPoly(x, z, poly)) continue;
      if (minEdgeDist(x, z, poly) < wallInset) continue;
      if (this._isBlocked(x, z, exclusions, roomPlaced, 1.45)) continue;

      // Face roughly toward room center (snapped to clean 45-deg increments)
      const angleToCenter = Math.atan2(st.cx - x, st.cz - z);
      const rotY = Math.round(angleToCenter / (Math.PI * 0.25)) * (Math.PI * 0.25);
      return { x, z, rotY };
    }
    return null;
  }

  _isBlocked(x, z, exclusions, roomPlaced, minPropDist) {
    for (const d of exclusions) {
      if (Math.hypot(x - d.x, z - d.z) < d.r) return true;
    }
    for (const p of roomPlaced) {
      if (Math.hypot(x - p.x, z - p.z) < minPropDist) return true;
    }
    return false;
  }

  async _getTemplate(url) {
    if (this.templateCache.has(url)) return this.templateCache.get(url);
    const p = (async () => {
      const gltf = await loadGLB(url);
      const src = gltf.scene;
      // Defense-in-depth: strip any embedded lights or cameras
      const toRemove = [];
      src.traverse((obj) => {
        if (obj.isLight || obj.isCamera) toRemove.push(obj);
        if (obj.isMesh) {
          obj.castShadow = false;
          obj.receiveShadow = false;
        }
      });
      for (const n of toRemove) n.parent?.remove(n);

      src.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(src);
      return { scene: src, box };
    })();
    this.templateCache.set(url, p);
    return p;
  }

  setActiveDeck(deckId) {
    if (!deckId) return;
    this.activeDeck = deckId;
    if (!this.ready) return;

    for (const [d, grp] of this.deckGroups.entries()) {
      grp.visible = (d === deckId);
    }

    if (!this.loadedDecks.has(deckId) && !this.loadingDecks.has(deckId)) {
      const p = this._mountDeck(deckId);
      this.loadingDecks.set(deckId, p);
    }
  }

  async ensureDeckLoaded(deckId) {
    if (!this.ready) await this.init();
    this.setActiveDeck(deckId);
    const pending = this.loadingDecks.get(deckId);
    if (pending) await pending;
    return this.mountedCounts.get(deckId) || 0;
  }

  async _mountDeck(deckId) {
    const plan = this.planByDeck.get(deckId) || [];
    const grp = this.deckGroups.get(deckId);
    if (!grp) return 0;

    let mounted = 0;
    // Load unique URLs for this deck in small batches so we don't spike network/CPU
    const uniqueUrls = [...new Set(plan.map((item) => item.url))];
    const BATCH = 6;
    for (let i = 0; i < uniqueUrls.length; i += BATCH) {
      await Promise.all(uniqueUrls.slice(i, i + BATCH).map((u) => this._getTemplate(u).catch((err) => {
        console.warn('[PropPlacer] Failed loading', u, err);
        return null;
      })));
    }

    for (const entry of plan) {
      const tpl = await this.templateCache.get(entry.url)?.catch(() => null);
      if (!tpl) continue;
      const clone = tpl.scene.clone(true);

      if (entry.tabletop) {
        const holder = new THREE.Group();
        holder.position.set(entry.x, entry.y, entry.z);
        holder.rotation.y = entry.rotY;
        holder.add(makeTabletopPlinth());
        clone.position.set(0, 0.72 - tpl.box.min.y, 0);
        holder.add(clone);
        holder.userData = { propKey: entry.key, roomId: entry.roomId };
        grp.add(holder);
      } else {
        const yOffset = entry.pivot === 'FLOOR' ? -tpl.box.min.y : 0;
        clone.position.set(entry.x, entry.y + yOffset, entry.z);
        clone.rotation.y = entry.rotY;
        clone.userData = { propKey: entry.key, roomId: entry.roomId };
        grp.add(clone);
      }
      mounted++;
    }

    this.loadedDecks.add(deckId);
    this.loadingDecks.delete(deckId);
    this.mountedCounts.set(deckId, mounted);
    return mounted;
  }

  getStats() {
    const byDeck = {};
    const uniqueKeys = new Set();
    let plannedTotal = 0;
    for (const [d, plan] of this.planByDeck.entries()) {
      byDeck[d] = { planned: plan.length, mounted: this.mountedCounts.get(d) || 0, visible: !!this.deckGroups.get(d)?.visible };
      plannedTotal += plan.length;
      for (const p of plan) uniqueKeys.add(p.key);
    }
    return {
      ready: this.ready,
      activeDeck: this.activeDeck,
      catalogCount: this.catalog.size,
      plannedTotal,
      uniqueKeysPlanned: uniqueKeys.size,
      loadedTemplates: this.templateCache.size,
      byDeck,
    };
  }
}
