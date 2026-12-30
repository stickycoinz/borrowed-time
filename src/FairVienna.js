import { THREE as T } from './three.js?v=20261223-wheel1';
import { welded } from './Kit.js?v=20261223-wheel1';
import { fairMaterial } from './FairLook.js?v=20261223-wheel1';
import { Shop, V, furnished, rnd } from './FairShop.js?v=20261223-wheel1';
import { KIT } from './FairKit.js?v=20261223-wheel1';
import { lantern, painting, stein } from './FairRooms.js?v=20261223-wheel1';
import { antlers } from './FairWalls.js?v=20261223-wheel1';
import { PANEL, aglow, cloth, flat, shine, tufts } from './FairCafe.js?v=20261223-wheel1';

/**
 * Old Vienna: a tavern of the old town. High panelling with a shelf of steins on it, painted plaster and dark beams over that,
 * bottle glass in the windows, a herringbone floor, and a green tiled stove in the middle with a bench round it. Its face to the
 * Midway is framed in timber. The level's tables, sideboards, music stands and coats stay where they are, the treasurer's among
 * them. What is new and solid is in VIENNA_SOLID, so everybody walks round it on every page.
 */
const { PI } = Math, O = V(0, 0, 0), X0 = -157.94, X1 = -138.06, Z0 = -43.94, Z1 = -30.06, MID = [-148, 0, -37], DOOR = [-150, -146], STOVE = [-148, -35];
const TABLES = [[-153, -35], [-143, -35]], PAIRS = [[-152, -40.4], [-144.6, -41.7], [-150.7, -32.5], [-145.3, -32.5], [-139.6, -39.1]], BEAMS = [-154, -150.1, -145.9, -142], SHELF = 1.86;
/** What the level drew here that is made afresh. */
export const VIENNA = /^(Deck_Fairvienna_\d|Trim_furnishing_(mirror|picture)_Fairvienna_)/;
export const inVienna = (deck, x, z, out = 0) => deck === 'Fair' && x > -158 - out && x < -138 + out && z > -44 - out && z < -30 + out;
export const VIENNA_SOLID = [['stove', STOVE[0], 1.45, STOVE[1], 0.96, 2.9, 0.96], ['stove bench', STOVE[0], 0.24, STOVE[1], 1.96, 0.48, 1.96], ...PAIRS.map(([x, z], i) => ['pair ' + i, x, 0.45, z, 1.55, 0.9, 0.64])]
  .map(([id, x, y, z, w, h, d]) => ({ id: 'col.Vienna ' + id, type: 'static', deck: 'Fair', piece: 'fore', room: 'Fair.vienna', center: [x, y, z], size: [w, h, d] }));
export const VIENNA_LAMPS = [[-152, 2.95, -32.6, 2.5, 8.5], [-144, 2.95, -32.6, 2.5, 8.5], [-152, 2.95, -41.4, 2.5, 8.5], [-144, 2.95, -41.4, 2.5, 8.5], [-156, 2.95, -37, 2.3, 8], [-140, 2.95, -37, 2.3, 8], [-148, 2.95, -38, 2.2, 7.5], [-148, 0.75, -36.3, 1.6, 4.5, [1, 0.45, 0.16]]]
  .map(([x, y, z, k, far, hue], i) => Object.assign(['vienna ' + i, [x, y, z], hue || [1, 0.76, 0.48], k, far], { vienna: true }));

// ---- floor, frieze, sign -------------------------------------------------------------------------------------------
/** Oak blocks laid herringbone. A block is four of its widths long, and it comes round again after eight. */
function herringbone(g, w) {
  const n = 16, s = w / n, mod = (k, m) => ((k % m) + m) % m;
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
    const d = mod(x - y, 8), flatwise = d < 4, k = flatwise ? d : 7 - d, a = mod(flatwise ? x - k : x, n), b = mod(flatwise ? y : y - k, n), t = 0.8 + rnd(a + b * n, 4) * 0.36, warm = rnd(a * 3 + b, 9) * 12;
    g.fillStyle = `rgb(${(98 + warm) * t | 0},${70 * t | 0},${42 * t | 0})`; g.fillRect(x * s, y * s, s + 0.5, s + 0.5);
    for (let i = 0; i < 5; i++) { const q = (i + rnd(a + i, b)) / 5 * s, c = rnd(a * 7 + i, b + 5); g.fillStyle = c > 0.5 ? 'rgba(40,20,8,.2)' : 'rgba(214,160,96,.13)'; flatwise ? g.fillRect(x * s, y * s + q, s, 1 + c * 1.6) : g.fillRect(x * s + q, y * s, 1 + c * 1.6, s); }
    g.fillStyle = 'rgba(22,11,5,.85)'; if (flatwise) { g.fillRect(x * s, y * s, s, 1.6); if (k === 0) g.fillRect(x * s, y * s, 1.6, s); } else { g.fillRect(x * s, y * s, 1.6, s); if (k === 0) g.fillRect(x * s, y * s, s, 1.6); }
  } tufts(g, w, w, 0.08);
}
/** Vine and flower on cream, as they are painted under the eaves at home. */
function vine(g, w, h) {
  g.fillStyle = '#b8a272'; g.fillRect(0, 0, w, h); for (const [y, k, c] of [[0, 0.09, '#5a1c14'], [0.11, 0.03, '#a07a30'], [0.86, 0.03, '#a07a30'], [0.91, 0.09, '#5a1c14']]) { g.fillStyle = c; g.fillRect(0, y * h, w, k * h); }
  const at = (x) => h * (0.5 + 0.2 * Math.sin(x / w * PI * 2)); g.strokeStyle = '#35462a'; g.lineWidth = h * 0.045; g.beginPath(); for (let x = -8; x <= w + 8; x += 4) x < 0 ? g.moveTo(x, at(x)) : g.lineTo(x, at(x)); g.stroke();
  for (let i = 0; i < 12; i++) { const x = (i + 0.5) * w / 12, s = i % 2 ? 1 : -1; g.save(); g.translate(x, at(x) + s * h * 0.085); g.rotate(s * 0.7); g.fillStyle = i % 3 ? '#425a32' : '#5c6a34'; g.beginPath(); g.ellipse(0, 0, h * 0.045, h * 0.1, 0, 0, 7); g.fill(); g.restore(); }
  for (const [x, s] of [[0.25, -1], [0.75, 1]]) for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; g.fillStyle = s > 0 ? '#7c2a1c' : '#34506a'; g.beginPath(); g.arc(x * w + Math.cos(a) * h * 0.07, h * 0.5 + s * h * 0.02 + Math.sin(a) * h * 0.07, h * 0.052, 0, 7); g.fill(); if (i === 5) { g.fillStyle = '#c89a3c'; g.beginPath(); g.arc(x * w, h * 0.5 + s * h * 0.02, h * 0.045, 0, 7); g.fill(); } } tufts(g, w, h, 0.09);
}
function board(g, w, h) {
  g.fillStyle = '#17291d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a8842e'; g.lineWidth = 5; g.strokeRect(14, 14, w - 28, h - 28); g.lineWidth = 2; g.strokeRect(24, 24, w - 48, h - 48); g.fillStyle = '#d0ac58'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${h * 0.52}px Georgia, serif`; g.fillText('OLD VIENNA', w / 2, h * 0.53);
  for (const s of [-1, 1]) { const x = w / 2 + s * w * 0.41; for (let i = 0; i < 8; i++) { g.save(); g.translate(x, h / 2); g.rotate(i / 8 * PI * 2); g.beginPath(); g.ellipse(0, -h * 0.13, h * 0.035, h * 0.09, 0, 0, 7); g.fill(); g.restore(); } } tufts(g, w, h, 0.07);
}
/** Upright strips: along the wall from a to b, y0 to y1, turned to face the way it says. */
export function strips(mat, list, name) {
  const P = [], N = [], U = [], ix = []; for (const { p, q, y0, y1, n, u } of list) { const o = P.length / 3; for (const [e, y, a, b] of [[p, y0, 0, 0], [q, y0, u, 0], [q, y1, u, 1], [p, y1, 0, 1]]) { P.push(e[0], y, e[1]); N.push(n[0], 0, n[1]); U.push(a, b); } const c = (q[0] - p[0]) * n[1] - (q[1] - p[1]) * n[0]; ix.push(...(c > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((i) => i + o)); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.computeBoundingBox(); const m = new T.Mesh(g, mat); m.name = name; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
}

// ---- walls ---------------------------------------------------------------------------------------------------------
/** A squared timber from one point of a wall to another. */
export const timber = (y, a, b, c, d, w, out, mat = 'walnut') => { const l = Math.hypot(c - a, d - b); y.stand((a + c) / 2, (b + d) / 2, 0, 0, () => y.b(mat, -l / 2, l / 2, -w / 2, w / 2, -out, 0, 0.01), 0, Math.atan2(d - b, c - a)); };
/** A curved brace out of the wall and up to the beam. */
export function brace(y, u, foot, head, reach, w = 0.13, mat = 'walnut') { const s = new T.Shape(); s.moveTo(0, foot); s.quadraticCurveTo(reach * 0.22, head - 0.12, reach, head - 0.1); s.lineTo(reach, head); s.lineTo(0, head); s.lineTo(0, foot); const g = new T.ExtrudeGeometry(s, { depth: w - 0.02, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 10 }); g.deleteAttribute('uv'); g.rotateY(PI / 2); return y.put(mat, g, new T.Matrix4().makeTranslation(u - w / 2 + 0.01, 0, -0.06)); }
/** Bottle glass: round panes in lead, green and amber, with the light of the street behind them. */
function bullseyes(y, glow, u, w = 1.2, y0 = 2.14, y1 = 3.2, nx = 6) {
  y.stand(u, 0, 0, 0, () => glow.stand(u, 0, 0, 0, () => {
    y.face('walnut', 'f', -w / 2 - 0.07, w / 2 + 0.07, y0 - 0.07, y1 + 0.07, 0, [[0, 0], [0.004, 0.05], [0.03, 0.056], [0.05, 0.04], [0.066, 0.036], [0.074, 0.012]], false); y.b('walnut', -w / 2 - 0.12, w / 2 + 0.12, y0 - 0.11, y0 - 0.07, -0.09, 0, 0.01); y.b('walnut', -0.022, 0.022, y0, y1, -0.042, 0, 0.006);
    const s = w / nx, ny = Math.round((y1 - y0) / s), t = (y1 - y0) / ny, GLASS = ['#6e6a2c', '#5f6c34', '#7e6a2a', '#87702e', '#54632f']; glow.b('#3a3a1c', -w / 2, w / 2, y0, y1, -0.008, -0.004, 0.0005);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const c = GLASS[Math.floor(rnd(i + j * 11, Math.abs(u)) * 5)], x = -w / 2 + (i + 0.5) * s, h = y0 + (j + 0.5) * t; for (const [r, z, q] of [[0.44, -0.0105, c], [0.24, -0.0115, '#94803c'], [0.1, -0.0125, '#b09c58']]) { const g = new T.CircleGeometry(s * r, r > 0.3 ? 14 : 9); g.deleteAttribute('uv'); g.rotateY(PI); glow.put(q, g, new T.Matrix4().makeTranslation(x, h, z)); } y.put('black', new T.TorusGeometry(s * 0.46, 0.0055, 4, 14).deleteAttribute('uv'), new T.Matrix4().makeTranslation(x, h, -0.013)); }
  }));
}
/** A coat of arms, painted on wood. */
export function arms(y, u, h, k) {
  const C = [['7a1c16', 'c8a24a'], ['1f3a5c', 'c9c2ae'], ['2c4a2c', 'c8a24a'], ['201a18', 'c8a24a']][k % 4], out = (s) => { const q = new T.Shape(); q.moveTo(-0.2 * s, 0.24 * s); q.lineTo(0.2 * s, 0.24 * s); q.lineTo(0.2 * s, 0); q.quadraticCurveTo(0.19 * s, -0.19 * s, 0, -0.29 * s); q.quadraticCurveTo(-0.19 * s, -0.19 * s, -0.2 * s, 0); return q; }, plate = (m, s, d, z) => { const g = new T.ExtrudeGeometry(out(s), { depth: d, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 10 }); g.deleteAttribute('uv'); y.put(m, g, new T.Matrix4().makeTranslation(0, 0, z - d)); };
  y.stand(u, h, 0, 0, () => { plate('gilt', 1, 0.02, -0.008); plate('*' + C[0], 0.86, 0.014, -0.028); const b = '*' + C[1]; if (k % 4 === 0) y.b(b, -0.17, 0.17, -0.035, 0.05, -0.058, -0.05, 0.002); else if (k % 4 === 1) { y.b(b, -0.028, 0.028, -0.2, 0.2, -0.058, -0.05, 0.002).b(b, -0.165, 0.165, 0.03, 0.085, -0.058, -0.05, 0.002); } else if (k % 4 === 2) for (const [x, q] of [[-0.08, 0.11], [0.08, 0.11], [0, -0.07]]) { for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; y.ball(b, x + Math.sin(a) * 0.03, q + Math.cos(a) * 0.03, -0.052, 0.021, 7); } } else timber(y, -0.13, 0.15, 0.1, -0.14, 0.06, 0.058, b); });
}
export const plate = (y, u, h, r, k) => y.stand(u, h + r, -0.045, 0, () => { const c = ['*2c4a78', '*8a3020', '*3a5a34'][k % 3]; y.turn('china', [[0.001, -0.004], [r * 0.6, -0.004], [r * 0.7, -0.014], [r, -0.022], [r, -0.014], [r * 0.7, 0], [0.001, 0.004]], O, 'z', 26); y.turn(c, [[r * 0.8, -0.0195], [r * 0.9, -0.0222]], O, 'z', 26); for (let i = 0; i < 6; i++) y.ball(c, Math.sin(i * PI / 3) * r * 0.26, Math.cos(i * PI / 3) * r * 0.26, -0.004, r * 0.11, 6); y.ball('*b8892e', 0, 0, -0.004, r * 0.12, 6); }, -0.12);
const bottle = (y, u, h, z, k) => { const c = ['*20351f', '*3a2412', '*2b3a1c', '*4a1c14'][k % 4], q = 0.9 + rnd(k, 2) * 0.25; y.turn(c, [[0.001, 0], [0.036, 0.002], [0.038, 0.02], [0.038, 0.17 * q], [0.03, 0.2 * q], [0.013, 0.235 * q], [0.013, 0.29 * q], [0.001, 0.292 * q]], V(u, h, z), 'y', 12); y.turn('#c9b98c', [[0.0386, 0.05], [0.0388, 0.13 * q]], V(u, h, z), 'y', 12); };
/** Panelling as high as a man, with a shelf along the top and what is kept on it. low: where a window comes down behind the shelf. */
function wall(y, stucco, a, b, posts, low = [], gaps = []) {
  const runs = []; let at = a; for (const [g0, g1] of gaps) { runs.push([at, g0]); at = g1; } runs.push([at, b]);
  for (const [p, q] of runs) {
    y.b('oak', p, q, 0.16, 1.74, -0.022, 0).b('walnut', p, q, 0, 0.17, -0.046, 0, 0.01).b('walnut', p, q, 1.72, 1.8, -0.045, 0, 0.01).b('walnut', p, q, 1.8, SHELF - 0.028, -0.07, 0, 0.012).b('walnut', p, q, SHELF - 0.028, SHELF, -0.15, 0, 0.008); y.limb('walnut', [[p, SHELF + 0.012, -0.14], [q, SHELF + 0.012, -0.14]], 0.009, 5, 1); stucco.b('stucco', p, q, SHELF, 3.64, -0.006, 0, 0.0005);
    const cut = [p, ...posts.filter((u) => u > p + 0.05 && u < q - 0.05), q]; for (let i = 0; i + 1 < cut.length; i++) { const l = cut[i] + 0.13, r = cut[i + 1] - 0.13, n = Math.max(1, Math.round((r - l) / 0.62)); if (r - l < 0.2) continue; for (let k = 0; k < n; k++) { const c = l + (r - l) * k / n + 0.025, e = l + (r - l) * (k + 1) / n - 0.025; y.face('oak', 'f', c, e, 0.23, 0.6, -0.022, PANEL); y.face('oak', 'f', c, e, 0.66, 1.67, -0.022, PANEL); } }
    const n = Math.round((q - p - 0.3) / 0.27); for (let i = 0; i < n; i++) { const u = p + 0.2 + i * 0.27; if (posts.some((k) => Math.abs(k - u) < 0.24) || rnd(i, p) < 0.16) continue; if (low.some((k) => Math.abs(k - u) < 0.78) || i % 3) stein(y, u, SHELF, -0.075); else plate(y, u, SHELF, 0.1 + 0.03 * rnd(i, 7), i + (Math.abs(p) | 0)); }
  }
  for (const u of posts) y.b('walnut', u - 0.1, u + 0.1, 0, 3.66, -0.085, 0, 0.014); y.b('walnut', a, b, 3.62, 3.99, -0.13, 0, 0.012).b('walnut', a, b, 3.6, 3.64, -0.165, 0, 0.012);
}
function overhead(y) {
  y.b('#c4ae7c', X0, X1, 3.965, 3.985, Z0, Z1, 0.001);
  for (const x of BEAMS) { y.b('walnut', x - 0.14, x + 0.14, 3.62, 3.97, Z0, Z1, 0.025); for (const s of [-1, 1]) y.b('#6a2418', Math.min(x + s * 0.141, x + s * 0.143), Math.max(x + s * 0.141, x + s * 0.143), 3.72, 3.735, Z0, Z1, 0.0005); }
  for (let z = Z0 + 0.45; z < Z1 - 0.2; z += 0.86) y.b('walnut', X0, X1, 3.84, 3.97, z - 0.05, z + 0.05, 0.012);
}
/** Shelves of bottles over the counter, along both its walls. */
function backbar(y, a, b) {
  for (const h of [1.42, 2.2, 2.56, 2.92]) { if (h > 2) y.b('walnut', a, b, h - 0.03, h, -0.24, 0, 0.008); if (h > 2) for (let i = 0; i < Math.floor((b - a - 0.16) / 0.115); i++) { const u = a + 0.12 + i * 0.115; if (rnd(i, h) < 0.13) continue; h > 2.8 && i % 2 ? stein(y, u, h, -0.12) : h <= 2.8 ? bottle(y, u, h, -0.12, i + Math.round(h * 10)) : 0; } }
  for (const u of [a, (a + b) / 2, b]) y.b('walnut', u - 0.02, u + 0.02, SHELF, 3.3, -0.24, 0, 0.006); y.b('walnut', a - 0.05, b + 0.05, 3.3, 3.36, -0.28, 0, 0.014);
}

// ---- the stove, and the front --------------------------------------------------------------------------------------
function stove(y, glow) {
  y.stand(STOVE[0], 0, STOVE[1], 0, () => glow.stand(STOVE[0], 0, STOVE[1], 0, () => {
    const G = ['*24523a', '*2a5c40', '*1f4833', '*2f6344'], TILE = [[0, 0], [0.004, 0.012], [0.028, 0.016], [0.042, 0.006], [0.06, 0.004], [0.075, 0.016], [0.1, 0.02]], tiled = (half, y0, rows, n, h) => { y.box('#120e0a', -half + 0.003, half - 0.003, y0, y0 + rows * h, -half + 0.003, half - 0.003); const s = half * 2 / n; for (const [side, at] of [['f', -half], ['b', half], ['l', -half], ['r', half]]) for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { if (side === 'f' && y0 < 1 && i > 0 && i < n - 1 && j === 0) continue; y.face(G[Math.floor(rnd(i + j * 5 + at * 9, side.charCodeAt(0)) * 4)], side, -half + i * s + 0.003, -half + (i + 1) * s - 0.003, y0 + j * h + 0.003, y0 + (j + 1) * h - 0.003, at, TILE); } };
    const ledge = (h, r) => { for (const [a, b, d] of [[0, 0.04, 0.02], [0.04, 0.075, 0.05], [0.075, 0.1, 0.035]]) y.b('*2a5c40', -r - d, r + d, h + a, h + b, -r - d, r + d, 0.012); };
    y.b('*1c3f2c', -0.48, 0.48, 0, 0.14, -0.48, 0.48, 0.012); tiled(0.44, 0.14, 5, 4, 0.225); ledge(1.265, 0.44); tiled(0.37, 1.365, 5, 3, 0.235); ledge(2.54, 0.37);
    y.turn('*24523a', [[0.4, 2.64], [0.36, 2.7], [0.24, 2.76], [0.1, 2.8], [0.07, 2.84], [0.12, 2.9], [0.13, 2.97], [0.08, 3.03], [0.03, 3.06], [0.045, 3.1], [0.001, 3.14]], O, 'y', 32); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) y.turn('gilt', [[0.001, 2.64], [0.04, 2.64], [0.045, 2.66], [0.02, 2.68], [0.045, 2.73], [0.02, 2.78], [0.001, 2.8]], V(x * 0.36, 0, z * 0.36), 'y', 14);
    // The iron doors to the street side, with the fire behind them.
    y.b('black', -0.21, 0.21, 0.15, 0.36, -0.462, -0.42, 0.006); glow.b('#c85a18', -0.17, 0.17, 0.19, 0.32, -0.466, -0.4625, 0.0005); for (let i = 0; i < 7; i++) y.b('black', -0.15 + i * 0.05 - 0.007, -0.15 + i * 0.05 + 0.007, 0.18, 0.33, -0.474, -0.464, 0.002); y.ring('brass', 0.02, 0.005, V(0.19, 0.25, -0.475), 'z', 12);
    // The bench, on three sides and round the corners: from the front one sees the fire.
    const seat = (x0, x1, z0, z1) => { y.b('oak', x0, x1, 0.43, 0.475, z0, z1, 0.012); }; seat(-0.98, 0.98, 0.56, 0.98); seat(-0.98, -0.56, -0.98, 0.555); seat(0.56, 0.98, -0.98, 0.555); for (const [x, z] of [[-0.9, -0.9], [-0.64, -0.9], [0.9, -0.9], [0.64, -0.9], [-0.9, 0.9], [0.9, 0.9], [0, 0.9], [-0.64, 0.64], [0.64, 0.64], [-0.9, 0], [0.9, 0]]) y.turn('walnut', [[0.024, 0], [0.032, 0.06], [0.02, 0.1], [0.036, 0.24], [0.022, 0.36], [0.034, 0.43]], V(x, 0, z), 'y', 12); y.b('walnut', -0.93, 0.93, 0.36, 0.43, 0.87, 0.9, 0.004); for (const s of [-1, 1]) y.b('walnut', Math.min(s * 0.9, s * 0.87), Math.max(s * 0.9, s * 0.87), 0.36, 0.43, -0.93, 0.93, 0.004);
  }));
}
/** The way in, cased in walnut, and the front to the Midway in timber and plaster. u is x. */
function front(y, glow) {
  const [a, b] = DOOR; for (const [p, q] of [[-157.95, a - 0.02], [b + 0.02, -138.05]]) { const w = q - p, m = (p + q) / 2, up = [p + 0.1, p + w * 0.31, p + w * 0.69, q - 0.1]; y.b('walnut', p, q, 0.02, 0.26, -0.13, 0, 0.012).b('walnut', p, q, 1.5, 1.68, -0.1, 0, 0.012).b('walnut', p, q, 3.62, 3.86, -0.13, 0, 0.012); for (const u of up) y.b('walnut', u - 0.1, u + 0.1, 0.26, 3.62, -0.105, 0, 0.012); for (const [c, d, s] of [[up[0], up[1], 1], [up[2], up[3], -1]]) { const l = c + 0.12, r = d - 0.12; s > 0 ? timber(y, l, 1.74, r, 3.56, 0.17, 0.09) : timber(y, l, 3.56, r, 1.74, 0.17, 0.09); timber(y, l, s > 0 ? 1.44 : 0.32, r, s > 0 ? 0.32 : 1.44, 0.15, 0.088); timber(y, l, s > 0 ? 0.32 : 1.44, r, s > 0 ? 1.44 : 0.32, 0.15, 0.08); }
    bullseyes(y, glow, m, Math.min(1.9, w * 0.38 - 0.4), 1.98, 3.36, 8); y.b('oak', m - 1.1, m + 1.1, 1.7, 1.88, -0.32, -0.1, 0.01); for (let i = 0; i < 26; i++) { const u = m - 1.02 + i * 0.082, h = 1.9 + rnd(i, 3) * 0.09; y.limb('#2f4a26', [[u, 1.86, -0.2], [u + 0.03 * Math.sin(i), h, -0.2 - 0.1 * rnd(i, 6)]], 0.02, 5, 3); y.ball('#' + ['8c1f1a', 'a83226', '7a1a1c'][i % 3], u + 0.03 * Math.sin(i), h + 0.01, -0.2 - 0.1 * rnd(i, 6), 0.034, 6, 0.8); }
  }
}
function way(y) {
  const [a, b] = DOOR, z0 = -44.16, z1 = -43.84; for (const [p, q] of [[a - 0.12, a + 0.1], [b - 0.1, b + 0.12]]) y.b('walnut', p, q, 0, 3.0, z0, z1, 0.014); y.b('walnut', a - 0.2, b + 0.2, 2.96, 3.16, z0 - 0.04, z1 + 0.04, 0.014).b('walnut', a, b, 3.16, 3.97, -44.07, -43.95, 0.004); for (const s of [0, 1]) y.stand(s ? b - 0.1 : a + 0.1, 0, -44, s ? -PI / 2 : PI / 2, () => {}); for (let i = 0; i < 5; i++) y.face('oak', 'b', a + 0.05 + i * 0.79, a + 0.79 + i * 0.79, 3.2, 3.6, -43.95, PANEL);
  y.b('walnut', a - 0.05, b + 0.05, 3.88, 3.98, -44.22, -44.06, 0.012); for (const s of [a + 0.04, b - 0.04]) y.b('gilt', s - 0.03, s + 0.03, 3.18, 3.88, -44.13, -44.07, 0.006);
}
function candle(y, x, z) { y.stand(x, 0.752, z, 0, () => { y.turn('brass', [[0.001, 0], [0.05, 0], [0.054, 0.012], [0.02, 0.02], [0.013, 0.05], [0.02, 0.075], [0.018, 0.09], [0.001, 0.09]], O, 'y', 18); y.turn('#d8ccae', [[0.011, 0.08], [0.011, 0.17], [0.001, 0.172]], O, 'y', 9); y.ball('bulb', 0, 0.19, 0, 0.0125, 8, 1.9); }); }

/** Everything, ready to stand in the Midway's chunk. */
export function vienna(s) {
  const y = new Shop(), stucco = new Shop(), glow = new Shop(), things = new Shop(), hearth = new Shop(), face = new Shop(), street = new Shop(), home = new T.Matrix4().makeTranslation(...MID), back = home.clone().invert(), glows = []; for (const k of [y, stucco, glow, things, hearth, face, street]) k.T = back;
  const on = (set, x, z, a, fn) => { const m = new T.Matrix4().compose(V(x, 0, z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), a), V(1, 1, 1)); for (const k of set) k.T = back.clone().multiply(m); fn(); for (const k of set) k.T = back; }, inside = [y, stucco, glow], pic = (u, k) => y.stand(u, 0.72, 0, 0, () => painting(y, k)), horns = (u) => y.stand(u, 0.12, 0, 0, () => antlers(y));
  on(inside, 0, Z0, PI, () => { const P = [157.84, 154, 150.2, 145.8, 142, 138.16]; wall(y, stucco, 138.06, 157.94, P, [152, 144], [[146, 150]]); for (const u of [152, 144]) bullseyes(y, glow, u); pic(156, 0); for (const u of [154, 142]) brace(y, u, 2.7, 3.64, 0.85); backbar(y, 138.3, 141.2); });
  on(inside, 0, Z1, 0, () => { const P = [-157.84, ...BEAMS, -138.16]; wall(y, stucco, X0, X1, P, [-152, -144]); for (const u of [-152, -144]) bullseyes(y, glow, u); horns(-148); arms(y, -149.2, 2.62, 0); arms(y, -146.8, 2.62, 1); pic(-156, 1); pic(-140, 2); for (const u of BEAMS) brace(y, u, 2.7, 3.64, 0.85); });
  on(inside, X0, 0, -PI / 2, () => { const P = [-43.84, -39.3, -34.7, -30.16]; wall(y, stucco, Z0, Z1, P, [-37]); bullseyes(y, glow, -37, 1.8, 2.14, 3.2, 9); horns(-32.4);
    // The treasurer's brown coat hangs here, and brown on brown nobody would find it: these panels are painted pale.
    y.b('#a89a70', -42.62, -41.08, 0.2, 1.7, -0.036, -0.02, 0.004); for (const u of [-42.24, -41.46]) y.face('#b5a87e', 'f', u - 0.36, u + 0.36, 0.25, 1.66, -0.036, PANEL); arms(y, -41.6, 2.66, 2); arms(y, -40.7, 2.62, 3); arms(y, -42.5, 2.62, 0); });
  on(inside, X1, 0, PI / 2, () => { const P = [43.84, 39.3, 34.7, 30.16]; wall(y, stucco, -Z1, -Z0, P, [32.4]); bullseyes(y, glow, 32.4); horns(37); arms(y, 35.6, 2.62, 3); arms(y, 38.4, 2.62, 2); backbar(y, 40.9, 43.7); });
  overhead(y); way(y); stove(things, hearth); on([face, street], 0, -44.06, 0, () => { front(face, street); for (const u of [DOOR[0] - 0.62, DOOR[1] + 0.62]) face.stand(u, 2.42, -0.34, 0, () => { lantern(face); face.limb('iron', [[0, 0.9, 0], [0, 0.93, 0.14], [0, 0.86, 0.33]], 0.014, 6, 10); }); });
  for (const [x, z] of PAIRS) { things.stand(x, 0, z + 0.65, 0, () => KIT.bentwood[0](things)); candle(things, x + 0.02, z + 0.18); glows.push([x + 0.02, z + 0.18]); } for (const [x, z] of TABLES) { candle(things, x + 0.16, z + 0.16); glows.push([x + 0.16, z + 0.16]); }
  const where = (x, z) => s.getRoomAt('Fair', x, z), room = where(MID[0], MID[2]), street_ = where(-148, -48), pane = aglow(new T.MeshBasicMaterial({ vertexColors: true, color: 0xffffff })); pane.name = 'vienna window';
  const still = furnished([{ parts: y.parts(), m: home }], where), stand = furnished([{ parts: things.parts(), m: home }], where), out = furnished([{ parts: face.parts(), m: home }], where); for (const o of [...still, ...out]) o.castShadow = false;
  const weld = (bits, mat) => { const g = welded(bits); g.applyMatrix4(home); g.computeBoundingBox(); const o = new T.Mesh(g, mat); o.name = 'Vienna · ' + mat.name; o.receiveShadow = mat !== pane; o.matrixAutoUpdate = false; return o; }, plain = [weld(stucco.bits.stucco, fairMaterial({ name: 'vienna_stucco' })), weld(glow.bits.tint, pane), weld(hearth.bits.tint, pane)], outer = weld(street.bits.tint, pane);
  const oak = cloth(1024, 1024, herringbone, 0.5, 0.8), frieze = cloth(512, 256, vine, 0.9, 0.5), sign = cloth(1024, 160, board, 0.6, 0.4), r = Math.SQRT1_2 / 1.5; oak.name = 'vienna floor'; frieze.name = 'vienna frieze'; sign.name = 'vienna sign'; frieze.map.flipY = sign.map.flipY = true;
  const under = flat(oak, [[[-158, 0.001, -30], [-138, 0.001, -30], [-138, 0.001, -44], [-158, 0.001, -44]].map(([x, h, z]) => [x, h, z, (x + z) * r, (z - x) * r])], 'Vienna floor');
  const e = 0.012, band = strips(frieze, [{ p: [X0, Z0 + e], q: [DOOR[0], Z0 + e], n: [0, 1] }, { p: [DOOR[1], Z0 + e], q: [X1, Z0 + e], n: [0, 1] }, { p: [X1, Z1 - e], q: [X0, Z1 - e], n: [0, -1] }, { p: [X0 + e, Z1], q: [X0 + e, Z0], n: [1, 0] }, { p: [X1 - e, Z0], q: [X1 - e, Z1], n: [-1, 0] }].map((k) => ({ ...k, y0: 3.3, y1: 3.6, u: Math.round(Math.hypot(k.q[0] - k.p[0], k.q[1] - k.p[1]) / 0.6) })), 'Vienna frieze');
  const name = strips(sign, [{ p: [DOOR[1] - 0.1, -44.1], q: [DOOR[0] + 0.1, -44.1], y0: 3.24, y1: 3.84, n: [0, -1], u: 1 }], 'Vienna sign'), light = shine(glows.map(([x, z]) => new T.Matrix4().compose(V(x, 0.7575, z), new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -PI / 2), V(0.58, 0.58, 1)).premultiply(back)), home);
  for (const o of [...still, ...stand, ...plain, band, light]) o.userData.room = room; for (const o of [...out, outer, name]) o.userData.room = street_; under.userData.room = null; const all = [...still, ...stand, ...plain, band, light, ...out, outer, name, under]; for (const o of all) if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); return all;
}
