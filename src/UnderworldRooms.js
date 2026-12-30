import { treasure, isTreasure } from './Treasure.js?v=20261223-wheel1';
import { dressRedRoom, redLoot } from './RedRoom.js?v=20261223-wheel1';
import { THREE as T, loadGLB } from './three.js?v=20261223-wheel1';

const vec = (...a) => new T.Vector3(...a);
const models = {};
let modelsLoaded = false;

const MODEL_KEYS = [
  'loungeChair', 'sideTableDrawers', 'cabinetBedDrawerTable',
  'coatRackStanding', 'bookcaseOpenLow', 'rugRectangle', 'rugRound',
  'lampRoundTable', 'lampSquareTable', 'books', 'plantSmall1', 'plantSmall3', 'radio'
];

// Shared materials (ZERO PointLights — mood comes from rich vertex colors + emissive accents)
const MAT_OPAQUE = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0.14, side: T.DoubleSide });
const MAT_GLOW = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
const MAT_MIST = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide });
const MAT_LOOT = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.26, metalness: 0.32 });
const MAT_LOOT_GLOW = new T.MeshBasicMaterial({ vertexColors: true });

class GeoBatch {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
  }
  addGeo(geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const col = new T.Color(hex);
    for (let i = 0; i < pos.count; i++) {
      this.p.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      if (norm) this.n.push(norm.getX(i), norm.getY(i), norm.getZ(i));
      else this.n.push(0, 1, 0);
      this.c.push(col.r, col.g, col.b);
    }
    g.dispose();
  }
  box(hex, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    this.addGeo(g, hex, x, y, z, rx, ry, rz);
    g.dispose();
  }
  cyl(hex, rt, rb, h, segs, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    this.addGeo(g, hex, x, y, z, rx, ry, rz);
    g.dispose();
  }
  torus(hex, r, t, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = new T.TorusGeometry(r, t, 7, 22);
    this.addGeo(g, hex, x, y, z, rx, ry, rz);
    g.dispose();
  }
  sphere(hex, r, x, y, z, sx = 1, sy = 1, sz = 1) {
    const g = new T.SphereGeometry(r, 9, 7);
    if (sx !== 1 || sy !== 1 || sz !== 1) g.scale(sx, sy, sz);
    this.addGeo(g, hex, x, y, z);
    g.dispose();
  }
  model(name, px, py, pz, w, h, d, angle = 0, palette = {}) {
    const m = models[name];
    if (!m) return;
    const matrix = new T.Matrix4()
      .makeTranslation(px, py, pz)
      .multiply(new T.Matrix4().makeRotationY(angle))
      .multiply(new T.Matrix4().makeScale(w / m.size.x, h / m.size.y, d / m.size.z))
      .multiply(new T.Matrix4().makeTranslation(-m.mid.x, -m.bottom, -m.mid.z));
    m.scene.traverse((o) => {
      if (!o.isMesh) return;
      const mat = o.material;
      const code = mat?.name || '';
      const hex = palette[code] ?? palette._default ?? mat?.color ?? 0x886655;
      const col = new T.Color(hex);
      const world = matrix.clone().multiply(o.matrixWorld);
      const normalMat = new T.Matrix3().getNormalMatrix(world);
      const g = o.geometry;
      const posAttr = g.attributes.position;
      const normAttr = g.attributes.normal;
      const pt = vec(), nm = vec();
      const count = g.index ? g.index.count : posAttr.count;
      for (let j = 0; j < count; j++) {
        const k = g.index ? g.index.getX(j) : j;
        pt.fromBufferAttribute(posAttr, k).applyMatrix4(world);
        if (normAttr) nm.fromBufferAttribute(normAttr, k).applyNormalMatrix(normalMat);
        else nm.set(0, 1, 0);
        this.p.push(pt.x, pt.y, pt.z);
        this.n.push(nm.x, nm.y, nm.z);
        this.c.push(col.r, col.g, col.b);
      }
    });
  }
  build(material) {
    if (!this.p.length) return null;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    return new T.Mesh(geo, material);
  }
}

// Helper: draped catenary chain between two 3D points
function addChain(batch, x1, y1, z1, x2, y2, z2, sag = 0.25, links = 11, hex = 0x3b3f47) {
  for (let i = 0; i <= links; i++) {
    const t = i / links;
    const x = x1 + (x2 - x1) * t;
    const z = z1 + (z2 - z1) * t;
    const y = y1 + (y2 - y1) * t - Math.sin(t * Math.PI) * sag;
    batch.torus(hex, 0.042, 0.013, x, y, z, (i % 2) ? Math.PI / 2 : 0, Math.atan2(x2 - x1, z2 - z1), 0);
  }
}

// Helper: brass velvet-rope stanchion pair
function addStanchionPair(batch, x1, y, z1, x2, z2, ropeHex = 0x9b1830) {
  for (const [sx, sz] of [[x1, z1], [x2, z2]]) {
    batch.cyl(0xd9a84e, 0.14, 0.16, 0.05, 10, sx, y + 0.025, sz);
    batch.cyl(0xd9a84e, 0.026, 0.026, 0.92, 8, sx, y + 0.48, sz);
    batch.sphere(0xf2c86b, 0.05, sx, y + 0.96, sz);
  }
  addChain(batch, x1, y + 0.86, z1, x2, y + 0.86, z2, 0.16, 9, ropeHex);
}

// Helper: poker chip tower on a table
function addChipStack(batch, x, y, z, count, hex) {
  const h = count * 0.016;
  batch.cyl(hex, 0.032, 0.032, h, 10, x, y + h / 2, z);
  batch.cyl(0xfff5dc, 0.033, 0.033, 0.005, 10, x, y + h - 0.003, z);
}

// Helper: hanging emissive pendant lamp (ZERO PointLights!)
function addPendantLamp(solid, glow, x, floorY, z, shadeHex = 0x176b43, bulbHex = 0xffe296, ceilingH = 3.0) {
  const lampY = floorY + ceilingH - 0.82;
  solid.cyl(0xc89a45, 0.016, 0.016, 0.82, 6, x, floorY + ceilingH - 0.41, z);
  solid.cyl(0xc89a45, 0.07, 0.04, 0.08, 8, x, lampY + 0.12, z);
  solid.cyl(shadeHex, 0.10, 0.34, 0.22, 12, x, lampY, z);
  glow.cyl(bulbHex, 0.29, 0.32, 0.03, 12, x, lampY - 0.09, z);
  glow.sphere(bulbHex, 0.075, x, lampY - 0.06, z);
}

// Helper: stylized CanvasTexture placard/sign
function makePlacard(title, subtitle, bgHex = '#1a0c12', borderHex = '#d8a547', textHex = '#f7e4b6', w = 1.45, h = 0.62) {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 220;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 220);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 200);
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, 468, 176);
  ctx.fillStyle = textHex;
  ctx.textAlign = 'center';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText(title, 256, 94, 444);
  ctx.fillStyle = borderHex;
  ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
  ctx.fillText(subtitle, 256, 152, 444);
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide });
  return new T.Mesh(new T.PlaneGeometry(w, h), mat);
}

// ---------------------------------------------------------------------------
// Stylized 3D Loot Prop Factory (cached per style)
// ---------------------------------------------------------------------------
const lootCache = new Map();
export function createLootProp(style) {
  if (lootCache.has(style)) return lootCache.get(style).clone();
  const root = new T.Group();
  const s = new GeoBatch();
  const g = new GeoBatch();

  switch (style) {
    case 'chips': {
      s.box(0x4b2217, 0.44, 0.05, 0.28, 0, 0.025, 0);
      s.box(0xd8a84e, 0.46, 0.015, 0.30, 0, 0.05, 0);
      const colors = [0xd92b3a, 0x2068c8, 0xf2c144, 0x1e9b5c, 0xf5efe0];
      for (let i = 0; i < 5; i++) {
        addChipStack(s, -0.15 + i * 0.075, 0.055, -0.05, 6 + (i % 3) * 2, colors[i]);
        addChipStack(s, -0.15 + i * 0.075, 0.055, 0.06, 5 + ((i + 1) % 3) * 2, colors[(i + 2) % 5]);
      }
      g.box(0xffdf7a, 0.38, 0.008, 0.02, 0, 0.06, 0.14);
      break;
    }
    case 'cash': {
      for (let i = 0; i < 3; i++) {
        const yy = 0.032 + i * 0.064;
        const rot = (i - 1) * 0.18;
        s.box(0x2c7d48, 0.30, 0.058, 0.15, 0, yy, 0, 0, rot, 0);
        s.box(0xf3d072, 0.07, 0.062, 0.156, 0, yy, 0, 0, rot, 0);
      }
      g.box(0x69e28d, 0.26, 0.008, 0.11, 0, 0.195, 0, 0, 0.18, 0);
      break;
    }
    case 'lockbox': {
      s.box(0x28323e, 0.42, 0.24, 0.28, 0, 0.12, 0);
      s.box(0xd8a84e, 0.43, 0.025, 0.29, 0, 0.18, 0);
      s.box(0xd8a84e, 0.08, 0.09, 0.03, 0, 0.15, 0.145);
      s.torus(0xd8a84e, 0.055, 0.012, 0, 0.26, 0, 0, 0, 0);
      g.box(0xffd76e, 0.04, 0.04, 0.015, 0, 0.15, 0.16);
      break;
    }
    case 'ledger': {
      s.box(0x7d1428, 0.36, 0.08, 0.44, 0, 0.04, 0, 0, 0.14, 0);
      s.box(0xf5e8c8, 0.33, 0.062, 0.41, 0.01, 0.04, 0, 0, 0.14, 0);
      s.box(0xe2b554, 0.06, 0.09, 0.09, 0.16, 0.045, 0, 0, 0.14, 0);
      g.box(0xffdd78, 0.16, 0.012, 0.08, -0.02, 0.085, 0, 0, 0.14, 0);
      break;
    }
    case 'till': {
      s.box(0x522619, 0.44, 0.14, 0.34, 0, 0.07, 0);
      s.box(0xd8a547, 0.40, 0.22, 0.26, 0, 0.23, -0.02);
      s.box(0xf4d27c, 0.34, 0.05, 0.10, 0, 0.17, 0.13, 0.35, 0, 0);
      g.box(0xffe99c, 0.24, 0.07, 0.03, 0, 0.36, 0.02);
      break;
    }
    case 'absinthe': {
      s.box(0x4c2b1a, 0.42, 0.16, 0.26, 0, 0.08, 0);
      for (const bx of [-0.11, 0, 0.11]) {
        s.cyl(0x165e39, 0.042, 0.044, 0.26, 10, bx, 0.19, 0);
        s.cyl(0xd8a84e, 0.02, 0.024, 0.08, 8, bx, 0.34, 0);
        g.cyl(0x4bff9c, 0.036, 0.038, 0.12, 10, bx, 0.18, 0);
      }
      break;
    }
    case 'bullion': {
      for (const [bx, by, bz] of [[-0.10, 0.04, 0], [0.10, 0.04, 0], [0, 0.12, 0]]) {
        s.cyl(0xf2be38, 0.065, 0.09, 0.28, 4, bx, by, bz, Math.PI / 2, Math.PI / 4, 0);
      }
      g.box(0xffe780, 0.14, 0.02, 0.22, 0, 0.165, 0);
      break;
    }
    case 'bonds': {
      s.box(0xf4e8cb, 0.36, 0.07, 0.26, 0, 0.035, 0, 0, -0.1, 0);
      s.box(0x9c1b2e, 0.05, 0.078, 0.27, 0, 0.038, 0, 0, -0.1, 0);
      s.cyl(0xd4263d, 0.045, 0.045, 0.018, 12, 0.06, 0.076, 0.02);
      g.cyl(0xffd76e, 0.025, 0.025, 0.02, 10, 0.06, 0.08, 0.02);
      break;
    }
    case 'coins': {
      s.box(0x52311b, 0.40, 0.18, 0.30, 0, 0.09, 0);
      s.box(0x2d1a0d, 0.34, 0.14, 0.24, 0, 0.12, 0);
      for (let i = 0; i < 9; i++) {
        const cx = -0.11 + (i % 3) * 0.11;
        const cz = -0.07 + Math.floor(i / 3) * 0.07;
        s.cyl(0xf2bf38, 0.045, 0.045, 0.05 + (i % 2) * 0.03, 10, cx, 0.19, cz);
      }
      g.box(0xffe67a, 0.28, 0.015, 0.18, 0, 0.22, 0);
      break;
    }
    case 'chalice': {
      s.cyl(0xcfd8e3, 0.09, 0.11, 0.04, 12, 0, 0.02, 0);
      s.cyl(0xdde6f0, 0.025, 0.032, 0.16, 10, 0, 0.12, 0);
      s.cyl(0xe6edf5, 0.11, 0.055, 0.16, 14, 0, 0.26, 0);
      g.sphere(0xff2e58, 0.032, 0, 0.26, 0.095);
      g.cyl(0xff426a, 0.09, 0.09, 0.015, 12, 0, 0.33, 0);
      break;
    }
    case 'vial': {
      s.cyl(0xc5ced9, 0.065, 0.075, 0.035, 10, 0, 0.018, 0);
      s.cyl(0x881024, 0.052, 0.058, 0.22, 12, 0, 0.14, 0);
      s.cyl(0xd8a84e, 0.026, 0.035, 0.07, 10, 0, 0.28, 0);
      g.cyl(0xff2856, 0.044, 0.048, 0.16, 10, 0, 0.14, 0);
      break;
    }
    case 'ring': {
      s.box(0x450d1e, 0.26, 0.07, 0.26, 0, 0.035, 0);
      s.torus(0xefc04c, 0.055, 0.015, 0, 0.125, 0, 0.25, 0, 0);
      g.sphere(0x9b4dff, 0.035, 0, 0.175, 0.015);
      break;
    }
    case 'grimoire': {
      s.box(0x1b1524, 0.36, 0.11, 0.46, 0, 0.055, 0, 0, 0.1, 0);
      s.box(0xcfd6e2, 0.37, 0.025, 0.05, 0, 0.105, -0.20, 0, 0.1, 0);
      s.box(0xcfd6e2, 0.37, 0.025, 0.05, 0, 0.105, 0.20, 0, 0.1, 0);
      g.torus(0x46ffae, 0.085, 0.012, 0, 0.115, 0, Math.PI / 2, 0, 0);
      g.sphere(0xc35cff, 0.032, 0, 0.12, 0);
      break;
    }
    default: {
      s.box(0xf2be38, 0.28, 0.14, 0.20, 0, 0.07, 0);
      g.box(0xffe780, 0.20, 0.02, 0.14, 0, 0.145, 0);
    }
  }

  const m1 = s.build(MAT_LOOT);
  const m2 = g.build(MAT_LOOT_GLOW);
  if (m1) root.add(m1);
  if (m2) root.add(m2);
  lootCache.set(style, root);
  return root.clone();
}

// ---------------------------------------------------------------------------
// Underworld Room Definitions (placed cleanly in verified open floor zones)
// ---------------------------------------------------------------------------
export const UNDERWORLD_ROOMS = [
  // 1. UNDERGROUND GAMBLING RINGS
  {
    id: 'E.mess',
    deck: 'E',
    name: 'Underground Gambling Ring',
    theme: 'gambling',
    center: [5.5, -3.6, 7.5],
    loot: [
      { id: 'uw.Emess.chips', label: 'High-Roller Chip Tray', value: 450, style: 'chips', pos: [4.6, -2.85, 6.2] },
      { id: 'uw.Emess.cash', label: 'Marked Cash Stack', value: 650, style: 'cash', pos: [7.6, -2.85, 9.0] },
      { id: 'uw.Emess.lockbox', label: 'Pit Boss Lockbox', value: 900, style: 'lockbox', pos: [1.85, -2.76, 9.55] },
    ],
  },
  {
    id: 'F.fore1port',
    deck: 'F',
    name: 'The Lucky Bilge · Gambling Den',
    theme: 'gambling_f',
    center: [-6.5, -7.2, -15.5],
    loot: [
      { id: 'uw.Ffore1p.chips', label: 'High-Roller Chip Tray', value: 450, style: 'chips', pos: [-3.3, -6.36, -13.6] },
      { id: 'uw.Ffore1p.cash', label: 'Marked Cash Stack', value: 650, style: 'cash', pos: [-3.3, -6.36, -17.3] },
      { id: 'uw.Ffore1p.lockbox', label: 'Pit Boss Lockbox', value: 900, style: 'lockbox', pos: [-6.5, -6.36, -15.5] },
    ],
  },
  {
    id: 'D.aft1port',
    deck: 'D',
    name: 'Aft Parlor · Backroom Poker Ring',
    theme: 'gambling_d',
    center: [-6.5, 0.0, 14.8],
    loot: [
      { id: 'uw.Daft1p.chips', label: 'High-Roller Chip Tray', value: 450, style: 'chips', pos: [-4.9, 0.76, 13.9] },
      { id: 'uw.Daft1p.cash', label: 'Marked Cash Stack', value: 650, style: 'cash', pos: [-7.3, 0.76, 17.1] },
    ],
  },

  // 2. NIGHTCLUBS & STYLIZED VELVET RED-ROOM / S&M CLUBS
  {
    id: 'F.dining',
    deck: 'F',
    name: 'The Crimson Velvet · Nightclub',
    theme: 'nightclub',
    center: [5.5, -7.2, 3.5],
    loot: [
      { id: 'uw.Fdining.ledger', label: 'VIP Champagne Ledger', value: 500, style: 'ledger', pos: [1.55, -6.18, -2.4] },
      { id: 'uw.Fdining.till', label: 'Velvet Club Till', value: 750, style: 'till', pos: [1.55, -6.18, -1.2] },
      { id: 'uw.Fdining.absinthe', label: 'Rare 1898 Absinthe Case', value: 600, style: 'absinthe', pos: [5.3, -6.44, 3.2] },
      { id: 'uw.Fdining.cashbox', label: 'Backstage Cash Box', value: 850, style: 'lockbox', pos: [9.5, -6.36, -2.8] },
    ],
  },
  {
    id: 'E.stores',
    deck: 'E',
    name: 'The Red Room · Velvet Lounge',
    theme: 'redroom',
    center: [5.5, -3.6, -7.5],
    loot: [
      { id: 'uw.Estores.till', label: 'Velvet Club Till', value: 750, style: 'till', pos: [7.35, -2.3, -7.7] },
      { id: 'uw.Estores.absinthe', label: 'Rare 1898 Absinthe Case', value: 600, style: 'absinthe', pos: [8.8, -2.855, -6.4] },
      { id: 'uw.Estores.ledger', label: 'VIP Champagne Ledger', value: 500, style: 'ledger', pos: [2.2, -2.855, -8.75] },
    ],
  },

  // 3. VAULTS & STRONGROOMS (Lower Deck)
  {
    id: 'Lower.vault',
    deck: 'Lower',
    name: 'Bullion Vault · Treasury Strongroom',
    theme: 'vault_main',
    center: [8.0, -10.8, 0.0],
    loot: [
      { id: 'uw.Lvault.bullion', label: 'Gold Bullion Bar', value: 1200, style: 'bullion', pos: [7.8, -9.90, 0.35] },
      { id: 'uw.Lvault.bonds', label: 'Imperial Bearer Bonds', value: 1100, style: 'bonds', pos: [7.6, -9.90, -4.6] },
      { id: 'uw.Lvault.coins', label: 'Sovereign Coin Crate', value: 950, style: 'coins', pos: [7.6, -9.90, 4.6] },
      { id: 'uw.Lvault.reserve', label: "Purser's Reserve Case", value: 1400, style: 'lockbox', pos: [7.8, -9.90, -0.55] },
    ],
  },
  {
    id: 'Lower.aft1stbd',
    deck: 'Lower',
    name: 'Strongroom Annex · Starboard Vault',
    theme: 'vault_annex',
    center: [5.5, -10.8, 13.5],
    loot: [
      { id: 'uw.Laft1s.bullion', label: 'Gold Bullion Bar', value: 1200, style: 'bullion', pos: [5.5, -9.88, 13.1] },
      { id: 'uw.Laft1s.bonds', label: 'Imperial Bearer Bonds', value: 1100, style: 'bonds', pos: [2.8, -9.90, 12.1] },
      { id: 'uw.Laft1s.coins', label: 'Sovereign Coin Crate', value: 950, style: 'coins', pos: [8.5, -9.90, 12.1] },
    ],
  },
  {
    id: 'Lower.aft1port',
    deck: 'Lower',
    name: 'Iron Reserve · Port Strongroom',
    theme: 'vault_port',
    center: [-6.5, -10.8, 13.5],
    loot: [
      { id: 'uw.Laft1p.reserve', label: "Purser's Reserve Case", value: 1400, style: 'lockbox', pos: [-6.2, -9.88, 13.1] },
      { id: 'uw.Laft1p.coins', label: 'Sovereign Coin Crate', value: 950, style: 'coins', pos: [-8.6, -9.90, 12.1] },
    ],
  },

  // 4. SECRET VAMPIRE TRANSPORT CARGO HOLD (Lower Deck)
  {
    id: 'Lower.aft3stbd',
    deck: 'Lower',
    name: 'Cargo Hold · Unmarked Freight',
    theme: 'vampire_cargo',
    center: [5.45, -10.8, 35.6],
    loot: [
      { id: 'uw.vamp.chalice', label: 'Sealed Silverware Crate', value: 850, style: 'lockbox', pos: [4.05, -9.92, 34.4] },
      { id: 'uw.vamp.vial', label: 'Smuggled Brandy Case', value: 1150, style: 'absinthe', pos: [6.85, -9.92, 34.4] },
      { id: 'uw.vamp.ring', label: "Purser's Coin Satchel", value: 750, style: 'coins', pos: [4.05, -9.92, 37.1] },
      { id: 'uw.vamp.grimoire', label: 'Undeclared Bearer Bonds', value: 1300, style: 'bonds', pos: [6.85, -9.92, 37.1] },
    ],
  },
];

// ---------------------------------------------------------------------------
// Room Builders
// ---------------------------------------------------------------------------
function buildGamblingTable(solid, glow, x, floorY, z, w, d, topY = null) {
  const ty = topY ?? (floorY + 0.80);
  if (topY === null) {
    solid.box(0x3a1a12, w - 0.16, 0.74, d - 0.16, x, floorY + 0.37, z);
  }
  // Mahogany padded bumper frame + emerald felt top
  solid.box(0x4f2116, w + 0.14, 0.09, d + 0.14, x, ty + 0.045, z);
  solid.box(0x0f7041, w - 0.06, 0.025, d - 0.06, x, ty + 0.095, z);
  // Gold felt inner trim ring
  glow.box(0xe2b955, w - 0.22, 0.012, 0.022, x, ty + 0.11, z - d / 2 + 0.16);
  glow.box(0xe2b955, w - 0.22, 0.012, 0.022, x, ty + 0.11, z + d / 2 - 0.16);
  // Playing cards & colorful chip towers
  const chips = [0xd92b3a, 0x2068c8, 0xf2c144, 0xf5efe0];
  for (let i = 0; i < 4; i++) {
    const cx = x - w * 0.32 + i * (w * 0.21);
    addChipStack(solid, cx, ty + 0.11, z - d * 0.22, 5 + (i % 3) * 2, chips[i]);
    addChipStack(solid, cx + 0.08, ty + 0.11, z + d * 0.20, 4 + ((i + 1) % 3) * 2, chips[(i + 1) % 4]);
    solid.box(0xfff9ec, 0.08, 0.008, 0.11, cx + 0.02, ty + 0.114, z, 0, 0.25 * i, 0);
  }
}

function buildRouletteTable(solid, glow, x, floorY, z) {
  // Mahogany pedestal & green layout
  solid.cyl(0x3c1810, 0.32, 0.44, 0.78, 12, x, floorY + 0.39, z);
  solid.box(0x4f2116, 1.35, 0.10, 1.05, x, floorY + 0.82, z);
  solid.box(0x0f7041, 1.18, 0.025, 0.88, x, floorY + 0.88, z);
  // Roulette wheel bowl
  solid.cyl(0x5c2718, 0.34, 0.30, 0.12, 18, x - 0.26, floorY + 0.94, z);
  solid.cyl(0x141418, 0.27, 0.27, 0.05, 18, x - 0.26, floorY + 0.98, z);
  solid.torus(0xc92232, 0.22, 0.028, x - 0.26, floorY + 1.005, z, Math.PI / 2, 0, 0);
  solid.cyl(0xe6b94c, 0.04, 0.08, 0.14, 10, x - 0.26, floorY + 1.03, z);
  // Brass rotor spokes
  for (let a = 0; a < 4; a++) {
    solid.box(0xf0c95e, 0.28, 0.018, 0.018, x - 0.26, floorY + 1.05, z, 0, (a * Math.PI) / 4, 0);
  }
  // Glowing ivory ball + chip stacks on layout
  glow.sphere(0xfffbe6, 0.024, x - 0.08, floorY + 1.02, z + 0.12);
  addChipStack(solid, x + 0.28, floorY + 0.90, z - 0.18, 7, 0xd92b3a);
  addChipStack(solid, x + 0.38, floorY + 0.90, z + 0.12, 6, 0xf2c144);
  addChipStack(solid, x + 0.22, floorY + 0.90, z + 0.18, 5, 0x2068c8);
}

function buildRoomGeometry(def) {
  const group = new T.Group();
  const solid = new GeoBatch();
  const glow = new GeoBatch();
  const mist = new GeoBatch();
  const f = def.center[1];
  const animated = [];

  if (def.theme === 'gambling') {
    // E.mess: x[0,11] z[4,11], existing long tables at x=6.25 z=9.0 & z=6.2 (top y=-2.85)
    const pal = { wood: 0x4d2015, metal: 0xdca74c, carpet: 0x82182b, carpetDarker: 0x165e3b, lamp: 0xffdf8c };
    solid.model('rugRectangle', 1.9, f + 0.018, 7.5, 2.5, 0.02, 5.2, 0, pal);
    solid.model('rugRectangle', 6.25, f + 0.018, 7.6, 6.8, 0.02, 4.6, 0, { carpet: 0x134a31, carpetDarker: 0x8c1d30 });

    // Dress BOTH long mess tables into lush green-felt high-stakes poker tables!
    buildGamblingTable(solid, glow, 6.25, f, 9.0, 6.5, 0.88, f + 0.75);
    buildGamblingTable(solid, glow, 6.25, f, 6.2, 6.5, 0.88, f + 0.75);

    // Hero Roulette Wheel Table in open entrance bay
    buildRouletteTable(solid, glow, 1.85, f, 5.35);

    // Pit Boss side table for lockbox + velvet lounge chairs
    solid.model('sideTableDrawers', 1.85, f, 9.55, 1.15, 0.84, 0.62, 0, pal);
    solid.model('loungeChair', 1.3, f, 7.3, 0.92, 0.88, 0.92, Math.PI * 0.45, { ...pal, _default: 0x7d1729 });
    solid.model('loungeChair', 10.1, f, 7.6, 0.92, 0.88, 0.92, -Math.PI * 0.5, { ...pal, _default: 0x16543a });
    solid.model('coatRackStanding', 0.75, f, 10.2, 0.55, 1.85, 0.55, 0, pal);

    // Brass velvet-rope stanchions framing the gambling floor
    addStanchionPair(solid, 2.85, f, 4.45, 2.85, 6.45, 0x9b1830);
    addStanchionPair(solid, 2.85, f, 8.55, 2.85, 10.45, 0x9b1830);

    // Overhanging emerald & brass banker pendant lamps (ZERO PointLights!)
    for (const [lx, lz] of [[1.85, 5.35], [4.6, 6.2], [7.9, 6.2], [4.6, 9.0], [7.9, 9.0]]) {
      addPendantLamp(solid, glow, lx, f, lz, 0x167847, 0xffe49c);
    }

    // Glowing gold wall sconce strips
    glow.box(0xffd670, 0.05, 0.95, 0.08, 10.88, f + 2.15, 6.25);
    glow.box(0xffd670, 0.05, 0.95, 0.08, 10.88, f + 2.15, 8.75);
    const sign = makePlacard('UNDERGROUND GAMBLING RING', 'HIGH STAKES · POKER & ROULETTE · HOUSE RULES', '#0d291c', '#e6b84c', '#fff0c2', 1.75, 0.65);
    sign.position.set(10.86, f + 2.15, 7.5);
    sign.rotation.y = -Math.PI / 2;
    group.add(sign);
  }

  else if (def.theme === 'gambling_f') {
    // F.fore1port: x[-11,-2] z[-20,-11], doorway at (-2.1, -15.5)
    const pal = { wood: 0x4a1f15, metal: 0xdca74c, carpet: 0x7d182b, carpetDarker: 0x185c3a };
    solid.model('rugRectangle', -3.3, f + 0.018, -15.5, 2.2, 0.02, 7.2, 0, pal);
    buildGamblingTable(solid, glow, -3.3, f, -13.6, 1.5, 1.05);
    buildGamblingTable(solid, glow, -3.3, f, -17.3, 1.5, 1.05);
    buildRouletteTable(solid, glow, -6.5, f, -15.5);
    solid.model('loungeChair', -3.3, f, -11.9, 0.9, 0.85, 0.9, 0, { ...pal, _default: 0x7d1729 });
    solid.model('loungeChair', -3.3, f, -19.0, 0.9, 0.85, 0.9, Math.PI, { ...pal, _default: 0x14573b });
    addStanchionPair(solid, -4.6, f, -14.2, -4.6, -16.8, 0xa81b35);
    for (const [lx, lz] of [[-3.3, -13.6], [-3.3, -17.3], [-6.5, -15.5]]) {
      addPendantLamp(solid, glow, lx, f, lz, 0x167847, 0xffe49c);
    }
    const sign = makePlacard('THE LUCKY BILGE', 'F-DECK GAMBLING DEN · NO CREDIT', '#0e281b', '#e6b84c', '#fff0c2', 1.6, 0.62);
    sign.position.set(-10.88, f + 2.2, -15.5);
    sign.rotation.y = Math.PI / 2;
    group.add(sign);
  }

  else if (def.theme === 'gambling_d') {
    // D.aft1port: x[-11,-2] z[11,18.5], existing tables at (-4.9/-7.3/-9.7, z=13.9 & 17.1, top y=0.75)
    solid.model('rugRectangle', -6.5, f + 0.018, 15.5, 6.8, 0.02, 5.6, 0, { carpet: 0x145034, carpetDarker: 0x8a1c30 });
    for (const [tx, tz] of [[-4.9, 13.9], [-4.9, 17.1], [-7.3, 13.9], [-7.3, 17.1]]) {
      buildGamblingTable(solid, glow, tx, f, tz, 1.04, 2.02, f + 0.75);
      addPendantLamp(solid, glow, tx, f, tz, 0x167847, 0xffe49c);
    }
    addStanchionPair(solid, -3.3, f, 12.6, -3.3, 16.8, 0x9b1830);
  }

  else if (def.theme === 'nightclub') {
    // F.dining: x[0,11] z[-4,11] -> HUGE 165m2 Velvet Nightclub & Burlesque Stage!
    // Forward open strip z[-3.9, -1.2], x[0.5, 10.5] is 100% clear of the dining tables!
    const clubPal = { wood: 0x33101a, metal: 0xe3b154, carpet: 0x730e24, carpetDarker: 0x260912 };

    // 1. Checkered Onyx & Ruby Dance Floor in front of stage
    for (let ix = 0; ix < 6; ix++) {
      for (let iz = 0; iz < 3; iz++) {
        const tileHex = (ix + iz) % 2 === 0 ? 0x16101a : 0x8c122e;
        solid.box(tileHex, 0.85, 0.022, 0.85, 3.6 + ix * 0.86, f + 0.011, -1.55 + iz * 0.86);
      }
    }

    // 2. Raised Velvet Cabaret Stage along forward wall (x[3.5, 8.8], z[-3.85, -2.05])
    solid.box(0x2d0d17, 5.4, 0.34, 1.85, 6.15, f + 0.17, -2.95);
    solid.box(0x9a112e, 5.2, 0.03, 1.68, 6.15, f + 0.355, -2.95);
    glow.box(0xff3377, 5.3, 0.05, 0.05, 6.15, f + 0.34, -2.02); // glowing ruby footlight strip!
    // Crimson velvet stage proscenium drapes & brass arch
    for (const sx of [3.55, 8.75]) {
      solid.cyl(0x8c0f29, 0.28, 0.36, 2.75, 10, sx, f + 1.55, -2.15);
      solid.cyl(0xe6b550, 0.04, 0.04, 2.75, 8, sx + (sx < 6 ? 0.28 : -0.28), f + 1.55, -2.10);
    }
    solid.box(0x8c0f29, 5.6, 0.42, 0.28, 6.15, f + 2.86, -2.12);
    glow.box(0xff5299, 5.1, 0.06, 0.06, 6.15, f + 2.66, -1.98);
    // Vintage Brass Microphone Stand on stage
    solid.cyl(0xe6b850, 0.18, 0.20, 0.04, 12, 6.15, f + 0.38, -2.65);
    solid.cyl(0xe6b850, 0.018, 0.018, 1.38, 8, 6.15, f + 1.08, -2.65);
    solid.sphere(0xf4e3b8, 0.065, 6.15, f + 1.80, -2.65, 0.85, 1.3, 0.85);
    // Angled translucent magenta/ruby stage spotlight beams (NO PointLights!)
    mist.cyl(0xff3878, 0.14, 1.35, 2.7, 14, 5.15, f + 1.65, -2.55, 0.18, 0, -0.25);
    mist.cyl(0xd938ff, 0.14, 1.35, 2.7, 14, 7.15, f + 1.65, -2.55, 0.18, 0, 0.25);

    // 3. Mahogany Cocktail Bar Counter (port-forward: x[0.6, 2.5], z[-3.4, -0.6])
    solid.box(0x3a121b, 0.72, 1.02, 2.9, 1.55, f + 0.51, -1.95);
    solid.box(0x5c1d2a, 0.84, 0.08, 3.04, 1.55, f + 1.04, -1.95);
    solid.cyl(0xe6b550, 0.022, 0.022, 2.9, 8, 1.98, f + 0.24, -1.95, Math.PI / 2, 0, 0);
    // Backlit glowing bottle shelves against west wall
    solid.box(0x280d14, 0.34, 2.1, 2.6, 0.24, f + 1.05, -1.95);
    glow.box(0xff2c66, 0.04, 1.5, 2.3, 0.39, f + 1.25, -1.95);
    for (let b = 0; b < 7; b++) {
      const bz = -3.0 + b * 0.35;
      glow.cyl(b % 2 ? 0xffb84d : 0x52ffaa, 0.035, 0.038, 0.26, 8, 0.36, f + 1.28, bz);
      glow.cyl(b % 2 ? 0xff4288 : 0xffdf70, 0.035, 0.038, 0.24, 8, 0.36, f + 1.75, bz);
    }

    // 4. Backstage velvet plinth / side table for cashbox (x=9.5, z=-2.8)
    solid.model('sideTableDrawers', 9.5, f, -2.8, 1.1, 0.84, 0.65, 0, clubPal);
    solid.model('loungeChair', 9.6, f, -1.3, 0.95, 0.90, 0.95, -Math.PI * 0.7, { ...clubPal, _default: 0x87102a });
    solid.model('loungeChair', 1.2, f, 1.2, 0.95, 0.90, 0.95, Math.PI * 0.35, { ...clubPal, _default: 0x5c1138 });

    // 5. Dress existing dining tables into crimson velvet VIP club booths + champagne buckets + glowing sconces
    for (const tx of [2.9, 5.3, 7.7]) {
      for (const tz of [0.0, 3.2, 6.4]) {
        solid.box(0x820f28, 1.08, 0.05, 2.08, tx, f + 0.77, tz);
        // Silver champagne bucket + emissive ruby table candle
        solid.cyl(0xdde4ee, 0.11, 0.08, 0.22, 10, tx, f + 0.90, tz - 0.55);
        glow.cyl(0xff4c88, 0.06, 0.07, 0.18, 10, tx, f + 0.89, tz + 0.55);
      }
    }

    // 6. Stylized velvet red-room draped iron chains & crimson wall banners + ruby/magenta neon sconces
    addChain(solid, 2.4, f + 2.85, -1.6, 9.6, f + 2.85, -1.6, 0.42, 15, 0x2f333b);
    addChain(solid, 2.4, f + 2.85, 2.0, 9.6, f + 2.85, 2.0, 0.42, 15, 0x2f333b);
    addStanchionPair(solid, 2.6, f, -1.9, 2.6, 0.1, 0xb81438);
    for (const sz of [-1.5, 2.5, 6.5]) {
      glow.box(0xff2a6e, 0.05, 1.15, 0.10, 10.86, f + 1.85, sz);
      glow.box(0xd936ff, 0.05, 1.15, 0.10, 0.14, f + 1.85, sz + 2.0);
    }

    const sign = makePlacard('THE CRIMSON VELVET', 'UNDERGROUND NIGHTCLUB & CABARET · MEMBERS ONLY', '#240710', '#ff3b7c', '#ffd6e5', 2.0, 0.72);
    sign.position.set(6.15, f + 2.28, -3.86);
    group.add(sign);
  }

  else if (def.theme === 'redroom') {
    // E.stores: x[0,11] z[-11,-4]. Velvet, seats and masks: RedRoom.js
    dressRedRoom(group, f).catch((e) => console.warn('[RedRoom]', e));
    const sign = makePlacard('THE RED ROOM', 'PRIVATE · NO NAMES · NO QUESTIONS', '#1c070b', '#c9983f', '#f1dcae', 1.8, 0.65);
    sign.position.set(6.02, f + 1.95, -4.24);
    sign.rotation.y = Math.PI;
    group.add(sign);
  }

  else if (def.theme === 'vault_main' || def.theme === 'vault_annex' || def.theme === 'vault_port') {
    const isMain = def.theme === 'vault_main';
    const isPort = def.theme === 'vault_port';
    const cx = def.center[0];
    const cz = def.center[2];

    if (isMain) {
      // Lower.vault: enhance appraisal table, bullion racks, add glowing security panels & gold pyramids
      solid.model('rugRectangle', 7.8, f + 0.018, 0.0, 2.6, 0.02, 11.5, 0, { carpet: 0x6e1422, carpetDarker: 0x2a1d12 });
      // Shimmering stacked gold bullion pyramids on shelves/floor corners
      for (const bz of [-7.6, 7.6]) {
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 3 - row; col++) {
            solid.box(0xf4c23b, 0.36, 0.14, 0.22, 6.8 + col * 0.42 + row * 0.21, f + 0.07 + row * 0.14, bz);
          }
        }
      }
      // Glowing amber security panels
      glow.box(0xffb830, 0.06, 0.45, 0.85, 5.18, f + 1.65, -1.5);
      glow.box(0x38ff9c, 0.06, 0.14, 0.14, 5.19, f + 1.85, -1.25);
      addStanchionPair(solid, 6.6, f, -1.5, 6.6, 1.5, 0x9b1830);
    } else {
      // Lower.aft1stbd (x[0,10.9] z[11,18.5]) or Lower.aft1port (x[-10.9,-2] z[11,18.5]): open north bay z[11.2..14.6]!
      const signX = isPort ? -1 : 1;
      const baseX = isPort ? -6.2 : 5.5;
      solid.model('rugRectangle', baseX, f + 0.018, 13.0, 6.4, 0.02, 2.8, 0, { carpet: 0x691422, carpetDarker: 0x232a36 });

      // Heavy bolted open-front steel-and-brass vault shelving along north wall (z=11.45)
      for (const ox of [-2.7, 0, 2.7]) {
        const sx = baseX + ox;
        // Back steel plate + side uprights + brass shelves
        solid.box(0x1f2833, 2.14, 2.18, 0.08, sx, f + 1.09, 11.18);
        solid.box(0x2d3847, 0.10, 2.18, 0.58, sx - 1.02, f + 1.09, 11.45);
        solid.box(0x2d3847, 0.10, 2.18, 0.58, sx + 1.02, f + 1.09, 11.45);
        for (const sy of [0.12, 0.78, 1.48, 2.14]) {
          solid.box(0xd9a84a, 2.14, 0.06, 0.60, sx, f + sy, 11.45);
        }
        // Stacked shimmering gold bullion bars clearly visible on open shelves!
        for (let b = -2; b <= 2; b++) {
          solid.box(0xf7c948, 0.28, 0.14, 0.26, sx + b * 0.36, f + 0.88, 11.50);
          solid.box(0xf7c948, 0.28, 0.14, 0.26, sx + b * 0.36, f + 1.58, 11.50);
          glow.box(0xffe680, 0.22, 0.02, 0.18, sx + b * 0.36, f + 0.96, 11.50);
          glow.box(0xffe680, 0.22, 0.02, 0.18, sx + b * 0.36, f + 1.66, 11.50);
        }
      }

      // Crimson velvet display plinth in center + loot pedestals
      solid.box(0x262e38, 1.35, 0.86, 0.95, baseX, f + 0.43, 13.1);
      solid.box(0x8c1229, 1.24, 0.08, 0.84, baseX, f + 0.88, 13.1);
      solid.box(0x262e38, 1.05, 0.88, 0.72, baseX - 2.6 * signX, f + 0.44, 12.1);
      if (!isPort) solid.box(0x262e38, 1.05, 0.88, 0.72, baseX + 3.0, f + 0.44, 12.1);

      // Glowing amber vault security console & overhead amber bar
      solid.box(0x1f2833, 0.95, 1.35, 0.45, baseX + 3.6 * signX, f + 0.68, 13.2);
      glow.box(0xffb830, 0.75, 0.36, 0.05, baseX + 3.6 * signX, f + 1.05, 13.44);
      glow.box(0xffc952, 5.2, 0.08, 0.14, baseX, f + 2.75, 12.9);

      addStanchionPair(solid, baseX - 1.2, f, 13.8, baseX + 1.2, 13.8, 0x9b1830);
      const sign = makePlacard(isPort ? 'IRON RESERVE VAULT' : 'STRONGROOM ANNEX', 'BULLION & BEARER BONDS · AUTHORIZED ONLY', '#141a24', '#f0bc42', '#fff1c4', 1.85, 0.64);
      sign.position.set(baseX, f + 2.55, 11.24);
      group.add(sign);
    }
  }

  else if (def.theme === 'vampire_cargo') {
    // Lower.aft3stbd: x[0,10.9] z[27.5,40.0]. Ordinary dusty lower-deck cargo & baggage hold.
    // The vampire's coffin is disguised as plain unmarked freight, tucked in the back corner
    // behind regular crates. No glow, no mist, no candles, no signage.
    const crate = (x, yb, z, w, h, d, hex = 0x8a6238, ry = 0) => {
      solid.box(hex, w, h, d, x, yb + h / 2, z, 0, ry, 0);
      solid.box(0x2e3138, w + 0.03, 0.06, d + 0.03, x, yb + 0.10, z, 0, ry, 0);
      solid.box(0x2e3138, w + 0.03, 0.06, d + 0.03, x, yb + h - 0.10, z, 0, ry, 0);
      solid.box(0x9c7244, w * 0.08, h * 0.8, 0.02, x - w * 0.25, yb + h / 2, z + d / 2 + 0.005, 0, ry, 0);
      solid.box(0x9c7244, w * 0.08, h * 0.8, 0.02, x + w * 0.25, yb + h / 2, z + d / 2 + 0.005, 0, ry, 0);
    };
    const barrel = (x, z, r = 0.34, h = 0.86) => {
      solid.cyl(0x6b4728, r * 0.92, r * 0.92, h, 14, x, f + h / 2, z);
      solid.cyl(0x7a5230, r, r, h * 0.62, 14, x, f + h / 2, z);
      for (const yy of [0.16, 0.5, 0.84]) solid.cyl(0x33363d, r + 0.012, r + 0.012, 0.045, 14, x, f + h * yy, z);
      solid.cyl(0x5a3a20, r * 0.9, r * 0.9, 0.02, 14, x, f + h + 0.005, z);
    };
    const sack = (x, z, ry = 0, sc = 1) => {
      solid.sphere(0xb39b72, 0.34 * sc, x, f + 0.22 * sc, z, 1.15, 0.68, 0.85);
      solid.cyl(0x8f7a56, 0.05 * sc, 0.09 * sc, 0.12 * sc, 8, x, f + 0.47 * sc, z);
    };
    const trunk = (x, z, w = 1.0, d = 0.58, h = 0.52, hex = 0x4a3122, ry = 0) => {
      solid.box(hex, w, h, d, x, f + h / 2, z, 0, ry, 0);
      solid.box(0x5a3d2a, w + 0.02, 0.10, d + 0.02, x, f + h - 0.02, z, 0, ry, 0);
      for (const sx of [-w * 0.32, w * 0.32]) solid.box(0x2b2722, 0.07, h + 0.03, d + 0.04, x + sx, f + h / 2, z, 0, ry, 0);
      solid.box(0xb08a45, 0.08, 0.09, 0.03, x, f + h * 0.62, z + d / 2 + 0.01, 0, ry, 0);
    };

    // --- Central stacks that carry the four loot items (plain freight crates) ---
    crate(4.05, f, 34.4, 0.88, 0.88, 0.88, 0x8a6238);
    crate(6.85, f, 34.4, 0.88, 0.88, 0.88, 0x7c5832);
    crate(4.05, f, 37.1, 0.88, 0.88, 0.88, 0x7c5832);
    crate(6.85, f, 37.1, 0.88, 0.88, 0.88, 0x8a6238);
    

    // --- Ordinary freight filling the hold ---
    crate(3.95, f, 38.75, 0.95, 0.92, 0.95, 0x815a33);
    crate(3.95, f + 0.92, 38.75, 0.78, 0.62, 0.76, 0x8f663a, 0.12);
    barrel(5.05, 38.95, 0.33, 0.84);
    sack(3.55, 37.95, 0.5); sack(3.95, 37.9, -0.3, 0.9);
    barrel(3.75, 35.75, 0.36, 0.9); barrel(3.78, 36.5, 0.34, 0.86);
    sack(4.55, 35.75, 0.2); sack(4.6, 36.2, 0.9, 0.85);
    trunk(4.55, 38.3, 0.95, 0.56, 0.5, 0x46301f, 0.05);
    barrel(7.35, 35.7, 0.35, 0.88);
    trunk(7.3, 36.55, 0.9, 0.56, 0.5, 0x513626, -0.08);
    sack(7.3, 38.2, 0.3); sack(6.9, 38.45, -0.6, 0.9);
    trunk(5.45, 33.55, 1.05, 0.6, 0.5, 0x4a3122);
    sack(6.25, 33.5, 0.4, 0.9);

    // --- The coffin, disguised as a plain long shipping crate, in the back-right corner ---
    // Screened by the starboard freight stack and an extra crate in front of it.
    const kx = 8.55, kz = 39.25;
    for (const sx of [-0.85, 0, 0.85]) solid.box(0x6a4a2c, 0.16, 0.09, 0.78, kx + sx, f + 0.045, kz);
    solid.box(0x3b2a1f, 2.25, 0.62, 0.74, kx, f + 0.09 + 0.31, kz);
    solid.box(0x44301f, 2.31, 0.09, 0.79, kx, f + 0.755, kz);
    for (const sx of [-0.78, 0.0, 0.78]) {
      solid.box(0x2a2c31, 0.08, 0.64, 0.765, kx + sx, f + 0.40, kz);
      solid.box(0x2a2c31, 0.08, 0.02, 0.81, kx + sx, f + 0.805, kz);
    }
    solid.box(0x2a2c31, 2.27, 0.06, 0.765, kx, f + 0.14, kz);
    solid.box(0x8d7a5a, 0.34, 0.20, 0.006, kx + 0.35, f + 0.42, kz - 0.372);
    crate(7.55, f, 39.05, 0.8, 1.05, 0.8, 0x86603a, 0.04);
    barrel(9.95, 39.3, 0.32, 0.82);
    sack(7.7, 38.35, 0.2, 0.95);
  }

  const mSolid = solid.build(MAT_OPAQUE);
  const mGlow = glow.build(MAT_GLOW);
  const mMist = mist.build(MAT_MIST);
  if (mSolid) group.add(mSolid);
  if (mGlow) group.add(mGlow);
  if (mMist) group.add(mMist);

  return { group, animated };
}

// ---------------------------------------------------------------------------
// Public Setup & Per-Frame Update
// ---------------------------------------------------------------------------
export async function setupUnderworld(shipLoader) {
  if (!modelsLoaded) {
    await Promise.all(MODEL_KEYS.map(async (key) => {
      try {
        const { scene } = await loadGLB('./assets/parlor/' + key + '.glb');
        scene.updateMatrixWorld(true);
        const b = new T.Box3().setFromObject(scene);
        models[key] = { scene, mid: b.getCenter(vec()), size: b.getSize(vec()), bottom: b.min.y };
      } catch (e) {
        console.warn('[Underworld] optional model missing:', key, e);
      }
    }));
    modelsLoaded = true;
  }

  const records = new Map();
  shipLoader.underworld = records;

  for (const def of UNDERWORLD_ROOMS) {
    const room = shipLoader.roomsById.get(def.id);
    if (!room) continue;
    // Update room name in manifest so HUD badge & map show the Underworld theme!
    room.name = def.name;
    room.underworldTheme = def.theme;

    const items = [];
    for (const l of def.loot) {
      const m = {
        id: l.id,
        kind: 'loot',
        deck: def.deck,
        room: def.id,
        pos: [...l.pos],
        label: l.label,
        value: l.value,
        style: l.style,
        underworld: true,
      };
      shipLoader.data.markers.push(m);
      shipLoader.markersById.set(m.id, m);
      if (!shipLoader.markersByDeck.has(def.deck)) shipLoader.markersByDeck.set(def.deck, []);
      shipLoader.markersByDeck.get(def.deck).push(m);
      items.push(m);
    }

    records.set(def.id, {
      def,
      room,
      center: vec(...def.center),
      items,
      group: null,
      animated: [],
    });
  }
}

/** One room with everything in it, out of sight until you are near. */
function furnish(shipLoader, rec) {
  const built = buildRoomGeometry(rec.def);
  rec.group = built.group; rec.animated = built.animated; rec.group.visible = false;
  shipLoader.shipRoot.add(rec.group);
  for (const m of rec.items) {
    const obj = isTreasure(m.style) ? treasure(m.style) : redLoot(m.style);
    obj.position.fromArray(m.pos);
    rec.group.add(obj);
    Object.defineProperty(m, 'display', { value: obj, configurable: true });
  }
}
/** All of them before anybody comes aboard: built as you stepped off a stair, each one stopped the game. */
export async function furnishUnderworld(shipLoader) {
  for (const rec of shipLoader?.underworld?.values() || []) if (!rec.group) { furnish(shipLoader, rec); await new Promise((r) => setTimeout(r, 0)); }
}

let uwTime = 0;
export function showUnderworld(shipLoader, player, interaction, dt = 0.016) {
  if (!shipLoader?.underworld) return;
  uwTime += dt;
  const p = player.position;
  for (const rec of shipLoader.underworld.values()) {
    const onDeck = player.currentDeck === rec.def.deck;
    const near = onDeck && rec.center.distanceToSquared(p) < 784; // 28m radius
    if (near && !rec.group) furnish(shipLoader, rec);
    if (rec.group) {
      rec.group.visible = near;
      if (near) {
        for (const m of rec.items) {
          if (m.display) m.display.visible = !interaction.lootCollected.has(m.id);
        }
        for (const a of rec.animated) {
          a.mesh.position.y = a.baseY + Math.sin(uwTime * a.speed + a.phase) * 0.14;
          a.mesh.rotation.z = uwTime * 0.55 * (a.phase > 2 ? -1 : 1);
        }
      }
    }
  }
}
