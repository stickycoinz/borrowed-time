import { THREE as T } from './three.js?v=20261223-wheel1';
import { welded } from './Kit.js?v=20261223-wheel1';
import { fairMaterial } from './FairLook.js?v=20261223-wheel1';
import { Shop, V, furnished, rnd } from './FairShop.js?v=20261223-wheel1';
import { KIT } from './FairKit.js?v=20261223-wheel1';
import { gasolier, painting } from './FairRooms.js?v=20261223-wheel1';
import { menu } from './FairWalls.js?v=20261223-wheel1';
import { stood } from './FairThings.js?v=20261223-wheel1';

/**
 * The cafe of the Agriculture building, dressed as well as the ship's saloon: walnut and figured paper on the walls, a pressed
 * ceiling, a carpet, coloured windows, two columns with a round settee between them, and lamps that light it. The level's own
 * tables, counters and palms stay where they are. What is new and solid is in SOLID, so everybody walks round it on every page.
 */
const { PI } = Math, O = V(0, 0, 0), X0 = -41.94, X1 = -22.06, Z0 = 56.06, Z1 = 71.94, TOP = 4, MID = [-32, 0, 64];
const TABLES = [[-37, 61], [-37, 67], [-29, 61], [-29, 67]], PAIRS = [[-38.9, 64], [-27.2, 64], [-33, 60.3], [-33, 67.7]], COLUMNS = [[-36, 64], [-30, 64]], SEAT = [-33, 64], HUNG = [...TABLES, [-24.4, 61], [-24.4, 67]];
/** What the level drew here that is made afresh. */
export const CAFE = /^(Deck_Faircafe_\d|Trim_furnishing_(rug|hanging|menu|mirror|picture)_Faircafe_)/;
export const inCafe = (deck, x, z, out = 0) => deck === 'Fair' && x > -42 - out && x < -22 + out && z > 56 - out && z < 72 + out;
export const SOLID = [
  ...COLUMNS.map(([x, z], i) => ['column ' + i, x, 2, z, 0.44, 4, 0.44]), ['settee a', SEAT[0], 0.5, SEAT[1], 2.1, 1, 1.2], ['settee b', SEAT[0], 0.5, SEAT[1], 1.2, 1, 2.1],
  ...PAIRS.map(([x, z], i) => ['pair ' + i, x, 0.45, z, 1.55, 0.9, 0.64]),
].map(([id, x, y, z, w, h, d]) => ({ id: 'col.Cafe ' + id, type: 'static', deck: 'Fair', piece: 'fore', room: 'Fair.cafe', center: [x, y, z], size: [w, h, d] }));
/** Gaslight, warm and close. `cafe` keeps it for those who are in the room or at its door. */
export const LAMPS = [...HUNG.map(([x, z]) => [x, 2.7, z, 3.4, 10]), [-33, 2.3, 70.6, 2.2, 8], [-40.6, 2.3, 64, 2.2, 8]].map(([x, y, z, k, far], i) => Object.assign(['cafe ' + i, [x, y, z], [1, 0.8, 0.55], k, far], { cafe: true }));

/** Lamplight and windows go when the power does, in the fire. */
const lit_ = []; let dark = false;
export const aglow = (m) => { if (dark) m.color.multiplyScalar(0.04); lit_.push(m); return m; };
export function power(off) { if (off === dark) return; dark = off; for (const m of lit_) m.color.multiplyScalar(off ? 0.04 : 25); }

// ---- carpet, tiles, paper ------------------------------------------------------------------------------------------
export function cloth(w, h, draw, rough, bump) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const q = document.createElement('canvas'); q.width = w; q.height = h; const b = q.getContext('2d'); b.filter = 'grayscale(1)'; b.drawImage(c, 0, 0);
  const pic = (k, colour) => { const t = new T.CanvasTexture(k); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (colour) t.colorSpace = T.SRGBColorSpace; return t; };
  return new T.MeshStandardMaterial({ map: pic(c, true), bumpMap: pic(q), bumpScale: bump, roughness: rough, metalness: 0, envMapIntensity: 0.6 });
}
/** Wool: every tuft a little lighter or darker than the next. */
export function tufts(g, w, h, k) { const d = g.getImageData(0, 0, w, h), a = d.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, m = 1 + (rnd(x + y * 131, 3) - 0.5) * k + ((x + y) % 4 < 2 ? 0.03 : -0.03); for (let j = 0; j < 3; j++) a[i + j] *= m; } g.putImageData(d, 0, 0); }
const CLARET = '#40201b', GOLD = '#8b6d40', SAGE = '#474c33', PALE = '#8d7650', INK = '#1d100e';
function flower(g, x, y, r, a, b, n = 8) { for (let i = 0; i < n; i++) { g.save(); g.translate(x, y); g.rotate(i / n * PI * 2); g.fillStyle = i % 2 ? b : a; g.beginPath(); g.ellipse(0, -r * 0.6, r * 0.2, r * 0.42, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = PALE; g.beginPath(); g.arc(x, y, r * 0.2, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(x, y, r * 0.09, 0, 7); g.fill(); }
function field(g, w) {
  g.fillStyle = CLARET; g.fillRect(0, 0, w, w); const at = (f) => { for (const dx of [-w, 0, w]) for (const dy of [-w, 0, w]) { g.save(); g.translate(dx, dy); f(); g.restore(); } };
  g.strokeStyle = SAGE; g.lineWidth = 9; at(() => { g.beginPath(); g.moveTo(0, w / 2); g.bezierCurveTo(w * 0.2, w * 0.42, w * 0.42, w * 0.2, w / 2, 0); g.bezierCurveTo(w * 0.58, w * 0.2, w * 0.8, w * 0.42, w, w / 2); g.bezierCurveTo(w * 0.8, w * 0.58, w * 0.58, w * 0.8, w / 2, w); g.bezierCurveTo(w * 0.42, w * 0.8, w * 0.2, w * 0.58, 0, w / 2); g.stroke(); });
  g.strokeStyle = GOLD; g.lineWidth = 2.5; at(() => { g.beginPath(); g.moveTo(0, w / 2); g.bezierCurveTo(w * 0.2, w * 0.42, w * 0.42, w * 0.2, w / 2, 0); g.bezierCurveTo(w * 0.58, w * 0.2, w * 0.8, w * 0.42, w, w / 2); g.bezierCurveTo(w * 0.8, w * 0.58, w * 0.58, w * 0.8, w / 2, w); g.bezierCurveTo(w * 0.42, w * 0.8, w * 0.2, w * 0.58, 0, w / 2); g.stroke(); });
  at(() => { flower(g, w / 2, w / 2, w * 0.14, GOLD, SAGE); flower(g, 0, 0, w * 0.1, PALE, GOLD); flower(g, w / 2, 0, w * 0.06, GOLD, PALE, 6); flower(g, 0, w / 2, w * 0.06, GOLD, PALE, 6); for (const s of [-1, 1]) for (const q of [-1, 1]) { g.fillStyle = SAGE; g.beginPath(); g.ellipse(w / 2 + s * w * 0.17, w / 2 + q * w * 0.17, w * 0.018, w * 0.05, -s * q * PI / 4, 0, 7); g.fill(); } }); tufts(g, w, w, 0.22);
}
/** The border: a key pattern between two lines, and a row of buds. Across it is up the picture; it repeats along. */
function border(g, w, h) {
  const bar = (a, b, c) => { g.fillStyle = c; g.fillRect(0, a * h, w, (b - a) * h); }; bar(0, 1, SAGE); bar(0, 0.06, INK); bar(0.06, 0.1, GOLD); bar(0.24, 0.27, GOLD); bar(0.27, 0.73, CLARET); bar(0.73, 0.76, GOLD); bar(0.9, 0.94, GOLD); bar(0.94, 1, INK);
  for (const y of [0.17, 0.83]) for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? PALE : GOLD; g.beginPath(); g.ellipse((i + 0.5) * w / 4, y * h, w * 0.05, h * 0.035, 0, 0, 7); g.fill(); }
  g.strokeStyle = GOLD; g.lineWidth = h * 0.045; g.lineJoin = 'miter'; const y0 = 0.35 * h, y1 = 0.65 * h, k = (y1 - y0) / 3, s = w / 2; for (let i = -1; i < 3; i++) { const x = i * s; g.beginPath(); g.moveTo(x, y1); g.lineTo(x, y0); g.lineTo(x + s * 0.72, y0); g.lineTo(x + s * 0.72, y0 + 2 * k); g.lineTo(x + s * 0.32, y0 + 2 * k); g.lineTo(x + s * 0.32, y0 + k); g.lineTo(x + s * 0.5, y0 + k); g.stroke(); g.beginPath(); g.moveTo(x - 1, y1); g.lineTo(x + s + 1, y1); g.stroke(); } tufts(g, w, h, 0.22);
}
/** Laid tiles: eight-sided, with a small square at each corner. */
function encaustic(g, w) {
  g.fillStyle = '#8c8272'; g.fillRect(0, 0, w, w); const n = 4, s = w / n, c = s * 0.29, j = 1.6;
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) { const t = 0.94 + rnd(x + y * n, 8) * 0.12; g.fillStyle = `rgb(${188 * t | 0},${174 * t | 0},${146 * t | 0})`; g.beginPath(); const a = x * s + j, b = (x + 1) * s - j, d = y * s + j, e = (y + 1) * s - j; g.moveTo(a + c, d); g.lineTo(b - c, d); g.lineTo(b, d + c); g.lineTo(b, e - c); g.lineTo(b - c, e); g.lineTo(a + c, e); g.lineTo(a, e - c); g.lineTo(a, d + c); g.fill(); }
  for (let x = 0; x <= n; x++) for (let y = 0; y <= n; y++) { g.fillStyle = (x + y) % 2 ? '#5e2a1e' : '#2b2723'; g.beginPath(); const r = c - j * 1.2; g.moveTo(x * s, y * s - r); g.lineTo(x * s + r, y * s); g.lineTo(x * s, y * s + r); g.lineTo(x * s - r, y * s); g.fill(); } tufts(g, w, w, 0.07);
}
export function flat(mat, quads, name) {
  const P = [], U = [], ix = [], n = []; for (const q of quads) { const o = P.length / 3; for (const [x, y, z, u, v] of q) { P.push(x, y, z); U.push(u, v); n.push(0, 1, 0); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.computeBoundingBox(); const o = new T.Mesh(g, mat); o.name = name; o.receiveShadow = true; o.matrixAutoUpdate = false; return o;
}
function underfoot() {
  const x0 = -40, x1 = -26, z0 = 58, z1 = 70, b = 0.85, y = 0.014, k = 0.92, out = [];
  const tile = cloth(512, 512, encaustic, 0.42, 0.6), wool = cloth(512, 512, field, 0.96, 1.5), edge = cloth(256, 512, border, 0.96, 1.5); tile.name = 'cafe tiles'; wool.name = 'cafe carpet'; edge.name = 'cafe carpet border';
  const q = (a, c, d, e, h, s) => [[a, h, e, a * s, -e * s], [c, h, e, c * s, -e * s], [c, h, d, c * s, -d * s], [a, h, d, a * s, -d * s]];
  // A quarter of a metre further at the doors, under their sills.
  out.push(flat(tile, [q(-42, -22, 56, 72, 0.001, 1)], 'Cafe floor'), flat(wool, [q(x0 + b, x1 - b, z0 + b, z1 - b, y, 1 / k)], 'Cafe carpet'));
  const u = 0.5, side = (ax, az, bx, bz, ix, iz, jx, jz, L) => [[ax, y, az, 0, 0], [bx, y, bz, L / u, 0], [jx, y, jz, (L - b) / u, 1], [ix, y, iz, b / u, 1]];
  out.push(flat(edge, [side(x0, z1, x1, z1, x0 + b, z1 - b, x1 - b, z1 - b, x1 - x0), side(x1, z0, x0, z0, x1 - b, z0 + b, x0 + b, z0 + b, x1 - x0), side(x1, z1, x1, z0, x1 - b, z1 - b, x1 - b, z0 + b, z1 - z0), side(x0, z0, x0, z1, x0 + b, z0 + b, x0 + b, z1 - b, z1 - z0)], 'Cafe carpet border')); return out;
}

// ---- walls and ceiling ---------------------------------------------------------------------------------------------
export const PANEL = [[0, 0], [0.004, 0.012], [0.03, 0.014], [0.04, 0.004], [0.055, 0.002], [0.09, 0.009]];
const COFFER = [[0, 0.1], [0.05, 0.1], [0.075, 0.07], [0.11, 0.065], [0.14, 0.03], [0.2, 0.024], [0.215, 0.034], [0.235, 0.024], [0.26, 0.014]];
const arch = (w, y0, spring, n = 14) => { const r = w / 2, P = [[-r, y0], [-r, spring]]; for (let i = 1; i < n; i++) { const a = PI - i / n * PI; P.push([Math.cos(a) * r, spring + Math.sin(a) * r]); } P.push([r, spring], [r, y0]); return P; };
const pane = (y, mat, pts, z) => { const g = new T.ShapeGeometry(new T.Shape(pts.map(([a, b]) => new T.Vector2(-a, b)))); g.rotateY(PI); return y.put(mat, g, new T.Matrix4().makeTranslation(0, 0, z)); };
/** A moulding following an arch, square in section: rows of [in from the line, out from the wall]. */
function hoop(y, mat, w, y0, spring, rows) {
  const lines = rows.map(([i, d]) => arch(w - i * 2, y0 + i, spring).map(([a, b]) => V(a, b, -d))), P = [], ix = [];
  for (let r = 0; r + 1 < lines.length; r++) { const A = lines[r], B = lines[r + 1], n = A.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, o = P.length / 3; for (const p of [A[i], A[j], B[j], B[i]]) P.push(p.x, p.y, p.z); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } }
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); g = g.toNonIndexed(); g.computeVertexNormals(); return y.put(mat, g);
}
/** Scrollwork in gilt, one over the other up a panel. */
function scrolls(y, y0, y1, w, z) {
  const n = Math.max(1, Math.round((y1 - y0) / 0.36)), h = (y1 - y0) / n; for (let i = 0; i < n; i++) { const b = y0 + i * h; for (const s of [-1, 1]) { y.limb('gilt', [[0, b, z], [s * w * 0.7, b + h * 0.2, z - 0.004], [s * w, b + h * 0.5, z - 0.006], [s * w * 0.62, b + h * 0.72, z - 0.006], [s * w * 0.34, b + h * 0.54, z - 0.004], [s * w * 0.6, b + h * 0.46, z - 0.002]], [0.007, 0.009, 0.009, 0.007, 0.006, 0.004], 5, 12); y.limb('gilt', [[0, b + h * 0.42, z], [s * w * 0.3, b + h * 0.78, z - 0.004], [s * w * 0.12, b + h * 0.95, z - 0.004]], [0.006, 0.007, 0.003], 5, 6); } y.ball('gilt', 0, b + h * 0.42, z - 0.004, 0.014, 6, 1.5); }
}
function pilaster(y, u, sconce) {
  const w = 0.15; y.stand(u, 0, 0, 0, () => {
    y.b('oak', -w - 0.012, w + 0.012, 0, 0.2, -0.058, 0).b('oak', -w, w, 0.2, 3.14, -0.05, 0); y.face('oak', 'f', -w + 0.03, w - 0.03, 0.26, 0.92, -0.05, PANEL); y.face('oak', 'f', -w + 0.03, w - 0.03, 1.12, 2.92, -0.05, PANEL); y.b('gilt', -w - 0.01, w + 0.01, 3, 3.02, -0.06, 0).b('oak', -w - 0.02, w + 0.02, 3.02, 3.14, -0.07, 0);
    if (!sconce) return scrolls(y, 1.24, 2.82, 0.07, -0.058); scrolls(y, 1.24, 1.62, 0.07, -0.058); scrolls(y, 2.44, 2.82, 0.07, -0.058);
    y.turn('brass', [[0.001, 0.03], [0.02, 0.028], [0.034, 0.016], [0.05, 0.008], [0.055, 0]].reverse(), V(0, 1.86, -0.056), 'z', 16); for (const s of [-1, 1]) { y.limb('brass', [[0, 1.86, -0.075], [s * 0.05, 1.8, -0.13], [s * 0.12, 1.84, -0.16], [s * 0.125, 1.92, -0.16]], 0.0075, 6, 12); y.turn('brass', [[0.001, 0], [0.03, 0.006], [0.034, 0.02], [0.016, 0.03]], V(s * 0.125, 1.92, -0.16), 'y', 12); y.turn('shade', [[0.022, 0], [0.045, 0.03], [0.05, 0.07], [0.043, 0.1], [0.064, 0.13]], V(s * 0.125, 1.945, -0.16), 'y', 18); y.ball('bulb', s * 0.125, 2, -0.16, 0.022, 8); } y.glows.push(new T.Matrix4().compose(V(0, 2.02, -0.078), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), PI), V(2.3, 2.6, 1)).premultiply(y.T));
  });
}
/** A window of coloured glass, lit from outside, between two lengths of velvet. */
function window_(y, lit, u) {
  y.stand(u, 0, 0, 0, () => lit.stand(u, 0, 0, 0, () => {
    const w = 1.04, y0 = 1.2, sp = 2.36, r = w / 2 - 0.05, z = -0.012, amber = ['#7a5426', '#86602e', '#6e4a22', '#8a6a3a'], hue = ['#5e1a16', '#2f4a34', '#8a5f22', '#243a4c']; hoop(y, 'oak', w + 0.16, y0 - 0.08, sp, [[0, 0], [0, 0.04], [0.02, 0.052], [0.05, 0.05], [0.065, 0.034], [0.08, 0.03], [0.09, 0.012]]);
    const nx = 6, ny = 9, bx = 2 * r / nx, by = (sp - y0) / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = -r + i * bx, b = y0 + j * by, rim = i === 0 || i === nx - 1 || j === 0; pane(lit, rim ? hue[(i + j) % 2 ? 2 : 1] : amber[Math.floor(rnd(i + j * 7, u) * 4)], [[a, b], [a + bx, b], [a + bx, b + by], [a, b + by]], z); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * PI, b = (i + 1) / 10 * PI, m = (a + b) / 2, p = (t, k) => [Math.cos(t) * k, sp + Math.sin(t) * k]; pane(lit, hue[i % 4], [p(a, r * 0.42), p(a, r), p(m, r), p(b, r), p(b, r * 0.42)], z); pane(lit, amber[i % 4], [p(a, r * 0.18), p(a, r * 0.42), p(b, r * 0.42), p(b, r * 0.18)], z); y.limb('black', [[...p(a, r * 0.18), z - 0.004], [...p(a, r), z - 0.004]], 0.005, 4, 1); } pane(lit, '#8c2a1c', arch(r * 0.36, sp, sp, 8).slice(1, -1), z);
    for (const k of [0.18, 0.42]) y.limb('black', arch(2 * r * k, sp, sp, 10).slice(1, -1).map(([a, b]) => [a, b, z - 0.004]), 0.005, 4, 12); for (let i = 1; i < nx; i++) y.limb('black', [[-r + i * bx, y0, z - 0.004], [-r + i * bx, sp, z - 0.004]], 0.005, 4, 1); for (let j = 1; j <= ny; j++) y.limb('black', [[-r, y0 + j * by, z - 0.004], [r, y0 + j * by, z - 0.004]], j === ny ? 0.011 : 0.005, 4, 1);
  }));
}
/** Velvet from a rail: folds, drawn in at the waist by a cord. */
function drape(y, u, s, top, foot, w, z = -0.035) {
  const nx = 20, ny = 12, P = [], ix = []; for (let j = 0; j <= ny; j++) { const t = j / ny, k = 1 - 0.55 * Math.exp(-(((t - 0.62) / 0.16) ** 2)) - 0.08 * t; for (let i = 0; i <= nx; i++) { const a = i / nx; P.push(u + s * a * w * k, top + (foot - top) * t, z - 0.022 - 0.02 * Math.sin(a * PI * 9) * (0.6 + 0.4 * t)); } }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; s > 0 ? ix.push(a, a + 1, b, a + 1, b + 1, b) : ix.push(a, b, a + 1, a + 1, b, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); y.put('~5a1218', g); const h = top + (foot - top) * 0.62; y.limb('gilt', [[u - s * 0.01, h + 0.05, z], [u + s * w * 0.2, h, z - 0.05], [u + s * w * 0.44, h + 0.01, z - 0.02]], 0.009, 5, 8);
}
/** A swagged pelmet with a fringe. */
function pelmet(y, a, b, top, drop, z = -0.05) {
  const n = Math.max(1, Math.round((b - a) / 0.75)), w = (b - a) / n; y.limb('brass', [[a - 0.06, top + 0.01, z], [b + 0.06, top + 0.01, z]], 0.014, 7, 1); for (const e of [a - 0.07, b + 0.07]) y.ball('brass', e, top + 0.01, z, 0.028, 10);
  for (let k = 0; k < n; k++) { const x0 = a + k * w, N = 16, M = 6, P = [], ix = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const t = i / N, q = j / M, sag = Math.sin(t * PI) ** 0.8; P.push(x0 + t * w, top - q * drop * (0.28 + 0.72 * sag), z - 0.012 - 0.022 * Math.sin(q * PI * 4.5) * sag - 0.012 * sag); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const p = j * (N + 1) + i, q = p + N + 1; ix.push(p, p + 1, q, p + 1, q + 1, q); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); y.put('~5a1218', g); y.limb('gilt', Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [x0 + t * w, top - drop * (0.28 + 0.72 * Math.sin(t * PI) ** 0.8), z - 0.014]; }), 0.009, 5, 12); }
}
const looking = (y, u, w = 1.05, y0 = 1.3, sp = 2.3) => y.stand(u, 0, 0, 0, () => { hoop(y, 'gilt', w + 0.14, y0 - 0.07, sp, [[0, 0], [0, 0.03], [0.018, 0.046], [0.036, 0.044], [0.05, 0.028], [0.062, 0.03], [0.07, 0.012]]); pane(y, 'mirror', arch(w, y0, sp), -0.012); for (const s of [-1, 1]) y.limb('gilt', [[0, sp + w / 2 + 0.05, -0.04], [s * 0.1, sp + w / 2 + 0.13, -0.04], [s * 0.2, sp + w / 2 + 0.05, -0.04], [s * 0.14, sp + w / 2 + 0.03, -0.04]], [0.016, 0.013, 0.009, 0.005], 6, 10); });
const picture = (y, u, k, up = 0.5) => y.stand(u, up, 0, 0, () => painting(y, k)), card = (y, u) => y.stand(u, 0.12, 0, 0, () => menu(y));

/** One wall, along u (its own left to right). gaps: where a door is. */
function wall(y, paper, a, b, posts, gaps = []) {
  const runs = []; let at = a; for (const [g0, g1] of gaps) { runs.push([at, g0]); at = g1; } runs.push([at, b]);
  for (const [p, q] of runs) {
    y.b('oak', p, q, 0, 0.17, -0.046, 0).b('oak', p, q, 0.17, 0.98, -0.026, 0).b('oak', p, q, 0.98, 1.01, -0.04, 0).b('oak', p, q, 1.01, 1.05, -0.054, 0, 0.012); paper.b('paper', p, q, 1.05, 3.14, -0.006, 0, 0.0005);
    const cut = [p, ...posts.filter((u) => u > p && u < q), q]; for (let i = 0; i + 1 < cut.length; i++) { const l = cut[i] + 0.19, r = cut[i + 1] - 0.19, n = Math.max(1, Math.round((r - l) / 0.72)); if (r - l < 0.2) continue; for (let k = 0; k < n; k++) y.face('oak', 'f', l + (r - l) * k / n + 0.03, l + (r - l) * (k + 1) / n - 0.03, 0.25, 0.9, -0.026, PANEL); }
  }
  // Over it all: a gilt rail, a frieze with swags on it, and the cornice.
  y.b('gilt', a, b, 3.14, 3.17, -0.03, 0).b('#cfc0a0', a, b, 3.17, 3.6, -0.012, 0, 0.0005).b('gilt', a, b, 3.6, 3.622, -0.034, 0); for (const [y0, y1, d] of [[3.622, 3.68, 0.05], [3.68, 3.75, 0.085], [3.75, 3.79, 0.14], [3.79, 3.87, 0.17], [3.87, 3.92, 0.23]]) y.b('#d9ccae', a, b, y0, y1, -d, 0, 0.008);
  const n = Math.round((b - a) / 0.16); for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * (b - a) / n; y.b('#d9ccae', x - 0.04, x + 0.04, 3.7, 3.748, -0.125, -0.08, 0.001); }
  const m = Math.round((b - a) / 1.1); for (let i = 0; i < m; i++) { const x = a + (i + 0.5) * (b - a) / m, h = (b - a) / m / 2 - 0.08; y.limb('gilt', [[x - h, 3.5, -0.018], [x - h / 2, 3.37, -0.026], [x, 3.33, -0.03], [x + h / 2, 3.37, -0.026], [x + h, 3.5, -0.018]], [0.006, 0.012, 0.016, 0.012, 0.006], 6, 14); y.turn('gilt', [[0.055, 0], [0.05, 0.012], [0.03, 0.01], [0.022, 0.024], [0.001, 0.028]].map(([r, d]) => [r, d]), V(x + h + 0.08, 3.5, -0.012), 'z', 12); }
}
function ceiling(y) {
  const at = 3.955; for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) { const x = -41 + i * 2, z = 57 + j * 2; if (z === 63 || z === 65 || true) y.stand(x, at, z, 0, () => { y.face('#d8cbad', 'f', -1, 1, -1, 1, 0.055, COFFER); }, -PI / 2); }
  for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) { const x = -41 + i * 2, z = 57 + j * 2, big = HUNG.some(([a, b]) => Math.abs(a - x) < 0.5 && Math.abs(b - z) < 0.5); y.turn('gilt', big ? [[0.001, -0.05], [0.1, -0.03], [0.17, -0.034], [0.2, -0.016], [0.28, -0.02], [0.3, 0]] : [[0.001, -0.032], [0.05, -0.026], [0.07, -0.01], [0.12, -0.012], [0.13, 0]], V(x, at - 0.012, z), 'y', 20); }
  // The beam the columns carry.
  y.b('#d9ccae', X0, X1, 3.56, 3.95, MID[2] - 0.17, MID[2] + 0.17, 0.01).b('#d9ccae', X0, X1, 3.74, 3.8, MID[2] - 0.2, MID[2] + 0.2, 0.01).b('#d9ccae', X0, X1, 3.84, 3.95, MID[2] - 0.25, MID[2] + 0.25, 0.015).b('gilt', X0, X1, 3.62, 3.645, MID[2] - 0.18, MID[2] + 0.18);
}
/** The wide way in from the hall: a walnut case, three lights over it, and a pelmet. */
function doorway(y) {
  const a = -27, b = -23, z0 = 55.88, z1 = 56.12; for (const [p, q] of [[a - 0.24, a + 0.03], [b - 0.03, b + 0.24]]) { y.b('oak', p, q, 0, 3.0, z0, z1, 0.008); for (const [side, z] of [['b', z1], ['f', z0]]) { y.face('oak', side, p + 0.03, q - 0.03, 0.25, 1.4, z, PANEL); y.face('oak', side, p + 0.03, q - 0.03, 1.5, 2.9, z, PANEL); } }
  y.b('oak', a - 0.28, b + 0.28, 2.92, 3.08, z0 - 0.03, z1 + 0.03, 0.01).b('oak', a - 0.33, b + 0.33, 3.08, 3.13, z0 - 0.07, z1 + 0.07, 0.012).b('oak', a - 0.02, b + 0.02, 3.13, 3.955, 55.96, 56.055, 0.004);
  // Over it on the hall's side: five panels with a gilt rose in each, between two mouldings.
  for (let i = 0; i < 5; i++) { const l = a + i * 0.8 + 0.05, r = l + 0.7; y.face('oak', 'f', l, r, 3.2, 3.82, 55.96, PANEL); y.turn('gilt', [[0.001, -0.026], [0.04, -0.022], [0.055, -0.01], [0.1, -0.014], [0.115, 0]], V((l + r) / 2, 3.51, 55.95), 'z', 24); }
  y.b('oak', a - 0.06, b + 0.06, 3.86, 3.92, 55.9, 55.96, 0.012).b('oak', a - 0.1, b + 0.1, 3.92, 3.97, 55.85, 55.96, 0.012).b('gilt', a, b, 3.845, 3.86, 55.94, 55.96, 0.003); y.stand(0, 0, 56.05, PI, () => pelmet(y, 23.05, 26.95, 2.93, 0.3, -0.1));
}
function kitchenDoor(y) { y.stand(X1, 0, 0, PI / 2, () => { const c = -69.3, w = 0.7; for (const s of [-1, 1]) y.b('oak', c + (s < 0 ? -w - 0.13 : w), c + (s < 0 ? -w : w + 0.13), 0, 2.42, -0.052, 0.12, 0.008); y.b('oak', c - w, c + w, 2.3, 2.62, -0.03, 0.09, 0.004).b('oak', c - w - 0.17, c + w + 0.17, 2.42, 2.52, -0.07, 0, 0.01).b('oak', c - w - 0.22, c + w + 0.22, 2.52, 2.56, -0.1, 0, 0.01); }); }
// ---- what stands in it ---------------------------------------------------------------------------------------------
function column(y, x, z) { y.stand(x, 0, z, 0, () => {
  y.b('oak', -0.22, 0.22, 0, 0.1, -0.22, 0.22, 0.008).b('oak', -0.2, 0.2, 0.1, 0.62, -0.2, 0.2, 0.008).b('oak', -0.22, 0.22, 0.62, 0.68, -0.22, 0.22, 0.012); for (const [s, k] of [['f', -0.2], ['b', 0.2], ['l', -0.2], ['r', 0.2]]) y.face('oak', s, -0.16, 0.16, 0.16, 0.57, k, PANEL);
  y.turn('gilt', [[0.2, 0.68], [0.205, 0.71], [0.18, 0.735], [0.17, 0.75], [0.185, 0.775], [0.165, 0.8]], O, 'y', 36); y.turn('marble', [[0.158, 0.79], [0.16, 1.4], [0.155, 2.2], [0.14, 3.08]], O, 'y', 40); y.turn('gilt', [[0.142, 3.07], [0.16, 3.085], [0.142, 3.1], [0.145, 3.13], [0.165, 3.3], [0.21, 3.42], [0.215, 3.45]], O, 'y', 36);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4, c = Math.cos(a), s = Math.sin(a); y.limb('gilt', [[c * 0.145, 3.12, s * 0.145], [c * 0.178, 3.24, s * 0.178], [c * 0.215, 3.34, s * 0.215], [c * 0.245, 3.32, s * 0.245]], [0.03, 0.028, 0.02, 0.008], 6, 8); } y.b('gilt', -0.23, 0.23, 3.45, 3.49, -0.23, 0.23, 0.01).b('#d9ccae', -0.21, 0.21, 3.49, 3.57, -0.21, 0.21, 0.008);
}); }
/** A round settee, buttoned, with a palm out of the middle of it. */
function borne(y) { y.stand(SEAT[0], 0, SEAT[1], 0, () => {
  y.turn('walnut', [[0.98, 0], [1, 0.02], [1, 0.1], [0.97, 0.12], [0.97, 0.2]], O, 'y', 56); y.turn('velvet', [[0.98, 0.2], [1.03, 0.24], [1.055, 0.34], [1.03, 0.42], [0.95, 0.455], [0.8, 0.462], [0.62, 0.44], [0.56, 0.45]], O, 'y', 56); y.turn('velvet', [[0.6, 0.44], [0.585, 0.56], [0.545, 0.74], [0.5, 0.9], [0.47, 0.96], [0.42, 0.985], [0.36, 0.97], [0.34, 0.92]], O, 'y', 56); y.turn('gilt', [[0.985, 0.195], [1.0, 0.205], [0.985, 0.215]], O, 'y', 56);
  const n = 18; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, c = Math.cos(a), s = Math.sin(a), d = Math.cos(a + PI / n), e = Math.sin(a + PI / n); y.ball('#3c0c12', c * 0.572, 0.63, s * 0.572, 0.013, 6); y.ball('#3c0c12', d * 0.527, 0.81, e * 0.527, 0.013, 6); y.ball('#3c0c12', c * 0.83, 0.458, s * 0.83, 0.014, 6); y.limb('#3c0c12', [[c * 0.57, 0.63, s * 0.57], [d * 0.529, 0.81, e * 0.529]], 0.004, 4, 2); y.limb('#3c0c12', [[c * 0.57, 0.63, s * 0.57], [Math.cos(a - PI / n) * 0.529, 0.81, Math.sin(a - PI / n) * 0.529]], 0.004, 4, 2); }
  y.turn('walnut', [[0.35, 0.9], [0.36, 0.975], [0.33, 0.99], [0.001, 0.985]], O, 'y', 40);
}); }
/** A little brass lamp with a pleated shade, beside the flowers on each table. */
const tableLamp = (y, x, h, z) => y.stand(x, h, z, 0, () => { y.turn('brass', [[0.001, 0], [0.055, 0], [0.058, 0.008], [0.04, 0.018], [0.014, 0.03], [0.011, 0.08], [0.018, 0.1], [0.009, 0.12], [0.008, 0.2]], O, 'y', 22); y.turn('shade', [[0.1, 0.17], [0.098, 0.172], [0.056, 0.285], [0.054, 0.288]], O, 'y', 30); y.turn('gilt', [[0.101, 0.168], [0.103, 0.173], [0.1, 0.178]], O, 'y', 26); y.turn('gilt', [[0.055, 0.284], [0.058, 0.288], [0.054, 0.292]], O, 'y', 20); });

/** The light a small lamp throws on what is behind it or under it: a soft round patch added to the wall or the cloth. */
export function shine(list, home) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) { const t = i / 10, k = (1 - t) ** 2.4; r.addColorStop(t, `rgb(${255 * k | 0},${176 * k | 0},${92 * k | 0})`); } g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; const mat = new T.MeshBasicMaterial({ map, color: 0x6a6a6a, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }), quads = new T.PlaneGeometry(1, 1), P = [], U = [], ix = [], p = V(0, 0, 0); mat.name = 'cafe lamplight'; aglow(mat);
  for (const m of list) { const o = P.length / 3; for (let i = 0; i < 4; i++) { p.fromBufferAttribute(quads.attributes.position, i).applyMatrix4(m).applyMatrix4(home); P.push(p.x, p.y, p.z); U.push(quads.attributes.uv.getX(i), quads.attributes.uv.getY(i)); } for (const i of quads.index.array) ix.push(o + i); }
  const k = new T.BufferGeometry(); k.setAttribute('position', new T.Float32BufferAttribute(P, 3)); k.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); k.setIndex(ix); const o = new T.Mesh(k, mat); o.name = 'Cafe lamplight'; o.matrixAutoUpdate = false; o.renderOrder = 2; return o;
}
/** Everything, ready to stand in the hall's chunk. */
export function cafe(s) {
  const y = Object.assign(new Shop(), { glows: [] }), paper = new Shop(), lit = new Shop(), things = new Shop(), home = new T.Matrix4().makeTranslation(...MID), back = home.clone().invert(); for (const k of [y, paper, lit, things]) k.T = back;
  const on = (x, z, a, fn) => { for (const k of [paper, lit]) { k.stand(x, 0, z, a, () => {}); } const m = new T.Matrix4().compose(V(x, 0, z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), a), V(1, 1, 1)); for (const k of [y, paper, lit]) k.T = back.clone().multiply(m); fn(); for (const k of [y, paper, lit]) k.T = back; };
  on(0, Z0, PI, () => {   // from the hall; its u runs the other way from x
    const P = [41.79, 38.4, 36.35, 32.4, 29.95, 27.42, 22.33]; wall(y, paper, 22.06, 41.94, P, [[22.76, 27.24]]); P.forEach((u, i) => pilaster(y, u, i === 1 || i === 3 || i === 5)); picture(y, 39.9, 0, 0.62); looking(y, 37.37); card(y, 34.2); picture(y, 31.18, 1, 0.62); looking(y, 28.7);
  });
  on(0, Z1, 0, () => {
    const P = [-41.79, -37.65, -35.25, -33.25, -29.25, -26.85, -24.85, -22.21]; wall(y, paper, X0, X1, P); P.forEach((u, i) => pilaster(y, u, i > 0 && i < 7 && i !== 3)); card(y, -39.3); picture(y, -36.45, 2, 0.62); for (const u of [-34.25, -25.85]) { window_(y, lit, u); drape(y, u - 0.74, 1, 3.0, 1.12, 0.36); drape(y, u + 0.74, -1, 3.0, 1.12, 0.36); pelmet(y, u - 0.72, u + 0.72, 3.02, 0.24, -0.07); } card(y, -31.2); picture(y, -28.05, 3, 0.62); picture(y, -23.5, 1, 0);
  });
  on(X0, 0, -PI / 2, () => {
    const P = [56.21, 59.6, 62.4, 65.6, 68, 71.79]; wall(y, paper, Z0, Z1, P); P.forEach((u, i) => pilaster(y, u, i > 0 && i < 5)); picture(y, 58.3, 3, 0.62); card(y, 61); looking(y, 64); picture(y, 66.8, 0, 0.62); card(y, 69.6);
  });
  on(X1, 0, PI / 2, () => {
    const P = [-56.21, -60.3, -62.4, -64.8, -67.9, -71.79]; wall(y, paper, -Z1, -Z0, P, [[-70.13, -68.47]]); P.forEach((u, i) => pilaster(y, u, i > 0 && i < 5)); picture(y, -58.2, 2, 0.1); looking(y, -61.35); picture(y, -63.6, 1, 0.62); card(y, -66.3); paper.b('paper', -70.14, -68.46, 2.55, 3.14, -0.006, 0, 0.0005);
  });
  ceiling(y); doorway(y); kitchenDoor(y);
  for (const [x, z] of COLUMNS) column(things, x, z); borne(things); for (const [x, z] of PAIRS) things.stand(x, 0, z + 0.65, 0, () => KIT.bentwood[0](things)); for (const [x, z] of HUNG) things.stand(x, 2.93, z, 0, () => gasolier(things)); for (const [x, z] of TABLES) tableLamp(things, x + 0.17, 0.752, z + 0.17); for (const [x, z] of PAIRS) tableLamp(things, x, 0.752, z + 0.19);
  const where = (x, z) => s.getRoomAt('Fair', x, z), room = where(MID[0], MID[2]), glow = new T.MeshBasicMaterial({ vertexColors: true, color: 0x8f8f8f }); glow.name = 'cafe window'; aglow(glow);
  const still = furnished([{ parts: y.parts(), m: home }], where), stand = furnished([{ parts: things.parts(), m: home }], where); for (const o of still) o.castShadow = false;
  const plain = [[paper.bits.paper, fairMaterial({ name: 'cafe_paper' })], [lit.bits.tint, glow]].map(([bits, mat]) => { const g = welded(bits); g.applyMatrix4(home); g.computeBoundingBox(); const o = new T.Mesh(g, mat); o.name = 'Cafe · ' + mat.name; o.receiveShadow = mat !== glow; o.matrixAutoUpdate = false; return o; });
  const palm = stood('palm', [new T.Matrix4().compose(V(SEAT[0], 0.97, SEAT[1]), new T.Quaternion(), V(0.78, 0.78, 0.78))]);
  for (const [x, z] of [...TABLES, ...PAIRS]) { const pair = PAIRS.some((p) => p[0] === x && p[1] === z); y.glows.push(new T.Matrix4().compose(V(x + (pair ? 0 : 0.17), 0.7575, z + (pair ? 0.19 : 0.17)), new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -PI / 2), V(0.62, 0.62, 1)).premultiply(back)); }
  const all = [...still, ...stand, ...plain, shine(y.glows, home), ...underfoot(), ...palm]; for (const o of all) { o.userData.room = room; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); } for (const o of palm) { const b = new T.Box3(V(X0, 0, Z0), V(X1, TOP, Z1)); o.userData.box = b; } return all;
}
