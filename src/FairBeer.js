import { THREE as T } from './three.js?v=20261223-wheel1';
import { welded } from './Kit.js?v=20261223-wheel1';
import { Shop, V, furnished, rnd } from './FairShop.js?v=20261223-wheel1';
import { stein } from './FairRooms.js?v=20261223-wheel1';
import { barrel } from './FairKit.js?v=20261223-wheel1';
import { antlers } from './FairWalls.js?v=20261223-wheel1';
import { aglow, cloth, flat, shine, tufts } from './FairCafe.js?v=20261223-wheel1';
import { arms, brace, plate, strips, timber } from './FairVienna.js?v=20261223-wheel1';

/**
 * The German Village beer hall. Limewash and pale oak, stone flags with sawdust on them, wheels of lamps over the long tables, hops
 * along the beams, the blue and white lozenges of Bavaria round the walls, and the head of a great cask at the far end. The level's
 * tables, bar, casks, benches and music stands stay where they are. What is new and solid is in BEER_SOLID: the forms at the tables.
 */
const { PI } = Math, O = V(0, 0, 0), X0 = -183.94, X1 = -162.06, Z0 = -43.94, Z1 = -30.06, MID = [-173, 0, -37], DOOR = [-175, -171], RAIL = 1.3;
const TABLES = [-36.5, -40], FORMS = TABLES.flatMap((z) => [z - 0.76, z + 0.76]), BEAMS = [-180.4, -176.7, -173, -169.3, -165.6], WHEELS = TABLES.flatMap((z) => [-178.6, -173, -167.4].map((x) => [x, z]));
/** What the level drew here that is made afresh. */
export const BEER = /^(Deck_Fairbeerhall_\d|Trim_furnishing_(antlers|flag|hanging)_Fairbeerhall_)/;
export const inBeer = (deck, x, z, out = 0) => deck === 'Fair' && x > -184 - out && x < -162 + out && z > -44 - out && z < -30 + out;
export const BEER_SOLID = FORMS.map((z, i) => ({ id: 'col.Beer form ' + i, type: 'solid', deck: 'Fair', piece: 'fore', room: 'Fair.beerhall', center: [-173, 0.23, z], size: [13.4, 0.46, 0.3] }));
export const BEER_LAMPS = [...WHEELS.map(([x, z]) => [x, 2.62, z, 3.6, 9]), [-179.4, 2.6, -31.9, 2.6, 7.5], [-174.6, 2.6, -31.9, 2.6, 7.5]]
  .map(([x, y, z, k, far], i) => Object.assign(['beer ' + i, [x, y, z], [1, 0.82, 0.56], k, far], { beer: true }));

// ---- floor, frieze, signs ------------------------------------------------------------------------------------------
/** Flags of grey and buff stone in courses, worn, with sawdust trodden into the joints. */
function flags(g, w) {
  g.fillStyle = '#4a4034'; g.fillRect(0, 0, w, w); const rows = 6, h = w / rows;
  for (let r = 0; r < rows; r++) {
    const n = 3 + (r * 2) % 3, cut = Array.from({ length: n }, (_, i) => (i + 0.32 * (rnd(i, r + 40) - 0.5) + (r % 2) * 0.5) / n * w);
    for (let i = 0; i < n; i++) {
      const a = cut[i], b = i + 1 < n ? cut[i + 1] : cut[0] + w, t = 0.64 + rnd(i, r) * 0.26, c = rnd(i + 9, r) > 0.45 ? [132, 120, 100] : [116, 112, 104];
      for (const o of [0, -w]) { g.fillStyle = `rgb(${c.map((v) => v * t | 0).join()})`; g.beginPath(); g.roundRect(a + o + 2.5, r * h + 2.5, b - a - 5, h - 5, 7); g.fill(); g.strokeStyle = 'rgba(235,220,190,.16)'; g.lineWidth = 2; g.stroke();
        g.save(); g.beginPath(); g.rect(a + o + 4, r * h + 4, b - a - 8, h - 8); g.clip(); for (let k = 0; k < 9; k++) { const X = a + o + (b - a) * rnd(k, i + r * 7), Y = r * h + h * rnd(k + 3, i + r), q = 26 + 60 * rnd(k, r + 2), s = g.createRadialGradient(X, Y, 0, X, Y, q), c = k % 2 ? '40,32,24' : '214,200,170'; s.addColorStop(0, 'rgba(' + c + ',.1)'); s.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = s; g.fillRect(X - q, Y - q, q * 2, q * 2); } g.restore(); }
    }
  }
  for (let i = 0; i < 1500; i++) { const x = rnd(i, 1) * w, y = rnd(i, 2) * w; g.fillStyle = `rgba(${196 + rnd(i, 4) * 40 | 0},${156 + rnd(i, 5) * 30 | 0},96,${0.25 + rnd(i, 3) * 0.4})`; g.fillRect(x, y, 1 + rnd(i, 6) * 3, 1 + rnd(i, 7) * 1.6); } tufts(g, w, w, 0.1);
}
/** Bavaria's lozenges between two red lines. */
function rauten(g, w, h) {
  g.fillStyle = '#cbc3ae'; g.fillRect(0, 0, w, h); const n = 6, s = w / n, y0 = h * 0.12, k = h * 0.76 / 4; g.save(); g.beginPath(); g.rect(0, y0, w, k * 4); g.clip(); g.fillStyle = '#2c527e';
  for (let r = 0; r < 5; r += 2) for (let i = -1; i <= n; i++) { const x = (i + 0.5) * s, y = y0 + r * k; g.beginPath(); g.moveTo(x, y - k); g.lineTo(x + s * 0.5, y); g.lineTo(x, y + k); g.lineTo(x - s * 0.5, y); g.fill(); }
  g.restore(); for (const [y, t, c] of [[0, 0.09, '#6a2118'], [0.09, 0.03, '#b08a3a'], [0.88, 0.03, '#b08a3a'], [0.91, 0.09, '#6a2118']]) { g.fillStyle = c; g.fillRect(0, y * h, w, t * h); } tufts(g, w, h, 0.08);
}
const lettered = (g, text, x, y, size, color, face = '"Old English Text MT","UnifrakturCook",Georgia,serif', max = 9e9) => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${size}px ${face}`; g.fillText(text, x, y, max); };
/** The house's name over the way in. */
function board(g, w, h) {
  g.fillStyle = '#1c3a5e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b8923c'; g.lineWidth = 6; g.strokeRect(13, 13, w - 26, h - 26); g.lineWidth = 2; g.strokeRect(24, 24, w - 48, h - 48);
  lettered(g, 'GERMAN VILLAGE', w / 2, h * 0.38, h * 0.36, '#dcb95e', 'Georgia,serif', w * 0.82); lettered(g, 'BEER HALL', w / 2, h * 0.72, h * 0.21, '#d8cdb0', 'Georgia,serif'); for (const s of [-1, 1]) for (const [x, r] of [[0.16, 7], [0.19, 4], [0.215, 3]]) { g.fillStyle = '#b8923c'; g.beginPath(); g.arc(w / 2 + s * w * x, h * 0.72, r, 0, 7); g.fill(); } tufts(g, w, h, 0.07);
}
/** What is painted on the wall of every such house: hops and malt, God preserve them. */
function motto(g, w, h) {
  g.fillStyle = '#cfc3a2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6a2118'; g.lineWidth = 7; g.strokeRect(12, 12, w - 24, h - 24); g.strokeStyle = '#2c527e'; g.lineWidth = 3; g.strokeRect(26, 26, w - 52, h - 52);
  lettered(g, 'Hopfen und Malz', w / 2, h * 0.35, h * 0.3, '#2a2018', undefined, w * 0.74); lettered(g, 'Gott erhalt’s', w / 2, h * 0.68, h * 0.27, '#6a2118', undefined, w * 0.6);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = w / 2 + s * w * (0.42 + 0.018 * Math.sin(i)), y = h * (0.18 + i * 0.08); g.fillStyle = i % 2 ? '#4c6430' : '#667c3a'; g.beginPath(); g.ellipse(x, y, h * 0.045, h * 0.026, s * (0.5 + i), 0, 7); g.fill(); } tufts(g, w, h, 0.08);
}

// ---- pieces --------------------------------------------------------------------------------------------------------
/** A bine of hops hung from one point to another: leaves both sides, and the pale cones among them. */
function hops(y, a, b, sag, seed = 0) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], n = Math.round(l * 18);
  y.limb('#3a4a22', Array.from({ length: 9 }, (_, i) => at(i / 8)), 0.011, 5, 16);
  for (let i = 0; i <= n; i++) { const [x, h, z] = at(i / n), r = (k) => rnd(i, seed + k) - 0.5, cone = i % 4 === 0; cone ? y.ball('#a3a85c', x + r(1) * 0.1, h - 0.05 - rnd(i, seed) * 0.05, z + r(3) * 0.1, 0.024, 6, 1.5) : y.ball('#' + ['3e5a28', '4c6a30', '34502a'][i % 3], x + r(1) * 0.12, h + r(2) * 0.09, z + r(3) * 0.12, 0.034 + 0.018 * rnd(i, seed + 4), 6, 0.45); }
}
/** A cart wheel on three chains, with eight lamps round it. */
function wheel(y, x, z, lit) {
  y.stand(x, 2.72, z, rnd(x, z), () => {
    y.turn('walnut', [[0.6, -0.045], [0.68, -0.045], [0.68, 0.045], [0.6, 0.045], [0.6, -0.045]], O, 'y', 36); for (const h of [-0.036, 0.036]) y.turn('iron', [[0.68, h - 0.008], [0.687, h - 0.006], [0.687, h + 0.006], [0.68, h + 0.008]], O, 'y', 36); y.turn('walnut', [[0.001, -0.09], [0.07, -0.085], [0.095, -0.03], [0.095, 0.03], [0.07, 0.085], [0.001, 0.09]], O, 'y', 18);
    for (let i = 0; i < 8; i++) { const a = i * PI / 4, c = Math.cos(a), s = Math.sin(a), b = a + PI / 8, u = Math.cos(b) * 0.64, v = Math.sin(b) * 0.64; y.limb('walnut', [[c * 0.08, 0, s * 0.08], [c * 0.62, 0, s * 0.62]], [0.026, 0.02], 7, 2); y.turn('brass', [[0.001, 0.045], [0.04, 0.05], [0.052, 0.07], [0.02, 0.078], [0.017, 0.1], [0.001, 0.1]], V(u, 0, v), 'y', 14); y.turn('#ddd2b4', [[0.0135, 0.098], [0.0135, 0.17], [0.001, 0.172]], V(u, 0, v), 'y', 9); y.ball('bulb', u, 0.198, v, 0.017, 8, 1.8); }
    for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; y.limb('iron', [[Math.cos(a) * 0.64, 0.05, Math.sin(a) * 0.64], [0, 0.7, 0]], 0.009, 5, 1); } y.ring('iron', 0.035, 0.009, V(0, 0.72, 0), 'z', 14); y.limb('iron', [[0, 0.74, 0], [0, 1.1, 0]], 0.012, 6, 1);
  }); lit?.push([x, z]);
}
/** Diamond panes in lead, with the lamps of the street behind them. */
function lattice(y, glow, u, w = 1.5, y0 = 1.72, y1 = 3.02) {
  const both = (fn) => y.stand(u, 0, 0, 0, () => glow.stand(u, 0, 0, 0, fn)); both(() => {
    y.face('oak', 'f', -w / 2 - 0.09, w / 2 + 0.09, y0 - 0.09, y1 + 0.09, 0, [[0, 0], [0.004, 0.055], [0.04, 0.062], [0.066, 0.044], [0.088, 0.04], [0.096, 0.014]], false); y.b('oak', -w / 2 - 0.16, w / 2 + 0.16, y0 - 0.14, y0 - 0.09, -0.12, 0, 0.012); y.b('oak', -0.03, 0.03, y0, y1, -0.052, 0, 0.007).b('oak', -w / 2, w / 2, y0 + (y1 - y0) * 0.66 - 0.024, y0 + (y1 - y0) * 0.66 + 0.024, -0.05, 0, 0.007);
    const nx = Math.round(w / 0.19), ny = Math.round((y1 - y0) / 0.26), a = w / nx, b = (y1 - y0) / ny, P = [], C = [], tint = ['#8a7438', '#7c6c34', '#94804a', '#6c6a3c', '#8c6c30'].map((c) => new T.Color(c)), put = (x, h, r, s, c) => { for (const [p, q, e] of [[[-1, 0], [0, 1], [0, -1]], [[1, 0], [0, -1], [0, 1]]]) for (const k of [p, q, e]) { P.push(Math.max(-w / 2, Math.min(w / 2, x + k[0] * r)), Math.max(y0, Math.min(y1, h + k[1] * s)), -0.01); C.push(c); } };
    glow.b('#1a160e', -w / 2, w / 2, y0, y1, -0.007, -0.003, 0.0005); const by = [[], [], [], [], []]; for (let i = 0; i <= nx * 2; i++) for (let j = 0; j <= ny * 2; j++) if ((i + j) % 2 === 0) by[Math.floor(rnd(i + j * 13, Math.abs(u)) * 5)].push([-w / 2 + i * a / 2, y0 + j * b / 2]);
    by.forEach((list, k) => { P.length = 0; for (const [x, h] of list) put(x, h, a / 2 - 0.006, b / 2 - 0.008); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P.slice(), 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => (i % 3 === 2 ? -1 : 0)), 3)); glow.put('#' + tint[k].getHexString(), g); });
  });
}
/** One wall: a stone foot, boards to the elbow, limewash over them, and posts up to the beams. */
function wall(y, a, b, posts, gaps = []) {
  const runs = []; let at = a; for (const [g0, g1] of gaps) { runs.push([at, g0]); at = g1; } runs.push([at, b]);
  for (const [p, q] of runs) {
    y.b('#7c7262', p, q, 0, 0.2, -0.05, 0, 0.02).b('#4c5446', p, q, 0.2, RAIL, -0.016, 0, 0.002).b('oak', p, q, RAIL, RAIL + 0.09, -0.05, 0, 0.014).b('oak', p, q, RAIL + 0.09, RAIL + 0.12, -0.12, 0, 0.01).b('stone', p, q, RAIL + 0.12, 3.62, -0.006, 0, 0.0005);
    const n = Math.round((q - p) / 0.235), w = (q - p) / n; for (let i = 0; i < n; i++) y.b(['#7d8873', '#848f7a', '#77826e', '#818b75'][Math.floor(rnd(i, a + 3) * 4)], p + i * w + 0.004, p + (i + 1) * w - 0.004, 0.21, RAIL - 0.005, -0.03 - 0.004 * rnd(i, a), -0.01, 0.009);
    for (let i = 0, m = Math.round((q - p) / 0.34); i < m; i++) { const u = p + 0.24 + i * 0.34; if (u > q - 0.15 || posts.some((k) => Math.abs(k - u) < 0.24) || rnd(i, p) < 0.3) continue; i % 4 === 2 ? plate(y, u, RAIL + 0.12, 0.1 + 0.02 * rnd(i, 7), i) : stein(y, u, RAIL + 0.12, -0.066); }
  }
  for (const u of posts) y.b('oak', u - 0.12, u + 0.12, 0, 3.66, -0.1, 0, 0.018); y.b('oak', a, b, 3.6, 3.99, -0.15, 0, 0.014);
}
function overhead(y) {
  y.b('#c2b797', X0, X1, 3.965, 3.985, Z0, Z1, 0.001); for (const x of BEAMS) y.b('oak', x - 0.15, x + 0.15, 3.58, 3.97, Z0, Z1, 0.028); for (let z = Z0 + 0.5; z < Z1 - 0.2; z += 0.94) y.b('oak', X0, X1, 3.83, 3.97, z - 0.06, z + 0.06, 0.012);
  BEAMS.forEach((x, i) => { const n = 5, d = (Z1 - Z0 - 0.5) / n; for (let k = 0; k < n; k++) hops(y, [x, 3.55, Z0 + 0.25 + k * d], [x, 3.55, Z0 + 0.25 + (k + 1) * d], 0.24, i * 31 + k * 7); });
}
/** The head of the great cask, coming out of the end wall over the small ones: oak staves, iron hoops, and arms carved on it. */
function tun(y) {
  const H = 2.2, R = 1.24; y.stand(0, H, 0, 0, () => {
    const d = 0.62; y.turn('oak', [[R * 1.03, 0], [R * 1.035, -d * 0.5], [R, -d], [R * 0.93, -d], [R * 0.93, -d + 0.09], [0.001, -d + 0.09]].reverse(), O, 'z', 56); for (const [z, k] of [[-0.06, 1.036], [-0.3, 1.04], [-0.52, 1.014]]) y.turn('iron', [[R * k, z - 0.045], [R * k + 0.014, z - 0.04], [R * k + 0.014, z + 0.04], [R * k, z + 0.045]], O, 'z', 56);
    for (let i = 0; i < 44; i++) { const a = i / 44 * PI * 2, c = Math.cos(a), s = Math.sin(a); y.limb('#3a2410', [[c * R * 1.042, s * R * 1.042, 0], [c * R * 1.044, s * R * 1.044, -d * 0.5], [c * R * 1.006, s * R * 1.006, -d]], 0.004, 3, 3); }
    const z = -d + 0.088; for (let i = -5; i <= 5; i++) { const x = i * 0.208, l = Math.sqrt(Math.max(0, (R * 0.92) ** 2 - x * x)); y.b('#3a2410', x - 0.0035, x + 0.0035, -l, l, z - 0.004, z, 0.0005); } y.b('oak', -R * 0.92, R * 0.92, -0.42, -0.22, z - 0.07, z, 0.016); y.b('oak', -R * 0.72, R * 0.72, 0.62, 0.78, z - 0.06, z, 0.014);
    y.turn('gilt', [[0.5, z], [0.52, z - 0.03], [0.49, z - 0.045], [0.46, z - 0.03], [0.45, z]].reverse(), V(0, 0.2, 0), 'z', 40); y.turn('*2c527e', [[0.001, z - 0.008], [0.45, z - 0.006]], V(0, 0.2, 0), 'z', 40);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { if (Math.hypot(i * 0.16, j * 0.2) > 0.34) continue; const g = new T.CircleGeometry(1, 4); g.scale(0.079, 0.099, 1); g.deleteAttribute('uv'); g.rotateY(PI); y.put('*c9c2ae', g, new T.Matrix4().makeTranslation(i * 0.16, 0.2 + j * 0.2, z - 0.011)); }
    y.turn('brass', [[0.001, z - 0.02], [0.05, z - 0.02], [0.05, z - 0.09], [0.028, z - 0.1], [0.024, z - 0.2], [0.001, z - 0.21]].reverse(), V(0, -0.72, 0), 'z', 18); y.limb('brass', [[0, -0.72, z - 0.15], [0, -0.83, z - 0.17]], 0.018, 8, 2); y.limb('brass', [[0, -0.72, z - 0.15], [0, -0.6, z - 0.15]], 0.01, 7, 2).limb('brass', [[-0.06, -0.6, z - 0.15], [0.06, -0.6, z - 0.15]], 0.012, 7, 2);
  });
  for (const s of [-1, 1]) y.b('oak', Math.min(s * 0.72, s * 0.94), Math.max(s * 0.72, s * 0.94), 0.98, 1.44, -0.56, 0, 0.02);
}
/** Casks on a shelf over the bar, each with its tap, and what they are drawn into under them. */
function stillage(y, a, b) {
  y.b('oak', a, b, 2.06, 2.12, -0.56, 0, 0.014).b('oak', a, b, 2.0, 2.06, -0.5, -0.46, 0.008); const n = 6, w = (b - a) / n; for (let i = 0; i <= n; i++) { const u = a + i * w; brace(y, Math.max(a + 0.08, Math.min(b - 0.08, u)), 1.6, 2.06, 0.46, 0.09, 'oak'); }
  for (let i = 0; i < n; i++) { const u = a + (i + 0.5) * w; y.stand(u, 2.12, -0.02, PI / 2, () => barrel(y, 0.27, 0, 0.33, 0.52, true)); for (const s of [-1, 1]) y.b('oak', u + s * 0.24 - 0.05, u + s * 0.24 + 0.05, 2.12, 2.23, -0.5, -0.06, 0.01); y.limb('brass', [[u, 2.27, -0.54], [u, 2.27, -0.66], [u, 2.2, -0.68]], 0.014, 7, 6); y.b('brass', u - 0.035, u + 0.035, 2.3, 2.315, -0.63, -0.61, 0.003); for (let k = 0; k < 4; k++) if (rnd(i, k) > 0.2) stein(y, u - w * 0.36 + k * w * 0.24, 1.42, -0.066); }
}
/** A form: a plank on splayed legs, as long as its table. */
function form(y, z) { for (let k = 0; k < 4; k++) { const x = -173 - 6.7 + k * 3.36, l = 3.3; y.b('oak', x, x + l, 0.415, 0.46, z - 0.145, z + 0.145, 0.014); for (const e of [0.3, l - 0.3]) { for (const s of [-1, 1]) y.limb('oak', [[x + e, 0.42, z + s * 0.07], [x + e, 0, z + s * 0.135]], [0.026, 0.022], 7, 2); y.b('oak', x + e - 0.03, x + e + 0.03, 0.375, 0.42, z - 0.12, z + 0.12, 0.008); } y.b('oak', x + 0.32, x + l - 0.32, 0.17, 0.21, z - 0.017, z + 0.017, 0.006); } }
/** Candles down the middle of a table. */
function laid(y, z, glows) {
  for (const x of [-178, -174, -172, -168]) { y.stand(x, 0.752, z, 0, () => { y.turn('brass', [[0.001, 0], [0.055, 0], [0.058, 0.012], [0.02, 0.02], [0.013, 0.06], [0.02, 0.085], [0.001, 0.09]], O, 'y', 18); y.turn('#d8ccae', [[0.012, 0.08], [0.012, 0.19], [0.001, 0.192]], O, 'y', 9); y.ball('bulb', 0, 0.211, 0, 0.0125, 8, 1.9); }); glows.push([x, z]); }
}
/** The way in, and the face to the Midway: stone below, limewash and oak above, lozenges under the eaves. */
function way(y) {
  const [a, b] = DOOR, z0 = -44.2, z1 = -43.82; for (const [p, q] of [[a - 0.14, a + 0.12], [b - 0.12, b + 0.14]]) { y.b('oak', p, q, 0.4, 3.0, z0, z1, 0.018).b('#7c7262', p - 0.03, q + 0.03, 0, 0.42, z0 - 0.03, z1 + 0.03, 0.03); } y.b('oak', a - 0.24, b + 0.24, 2.98, 3.2, z0 - 0.04, z1 + 0.04, 0.018).b('oak', a, b, 3.2, 3.97, -44.07, -43.95, 0.004);
  for (const [z, s] of [[-43.95, 1]]) for (let i = 0; i < 16; i++) y.b('oak', a + i * 0.25 + 0.004, a + (i + 1) * 0.25 - 0.004, 3.21, 3.6, z, z + 0.018 * s, 0.006); for (const s of [-1, 1]) y.stand(s < 0 ? a + 0.12 : b - 0.12, 0, -44, s < 0 ? -PI / 2 : PI / 2, () => brace(y, 0, 2.3, 2.98, 0.62, 0.2, 'oak'));
}
function front(y, glow) {
  for (const [p, q, side] of [[-183.95, DOOR[0] - 0.14, -1], [DOOR[1] + 0.14, -162.05, 1]]) {
    const n = Math.round((q - p) / 0.62); for (let r = 0; r < 2; r++) for (let i = 0; i <= n; i++) { const w = (q - p) / n, u0 = Math.max(p, p + (i - (r % 2) * 0.5) * w), u1 = Math.min(q, p + (i + 1 - (r % 2) * 0.5) * w); if (u1 - u0 < 0.1) continue; const t = 0.86 + rnd(i, r + p) * 0.26, c = [128, 116, 98].map((v) => Math.round(v * t).toString(16).padStart(2, '0')).join(''); y.b('#' + c, u0 + 0.006, u1 - 0.006, 0.01 + r * 0.38, 0.38 + r * 0.38, -0.13 - 0.02 * rnd(i, r), 0, 0.022); }
    y.b('#968a74', p, q, 0.77, 0.86, -0.17, 0, 0.018); const w = q - p, up = [p + 0.12, p + w / 3, p + w * 2 / 3, q - 0.12]; for (const u of up) y.b('oak', u - 0.11, u + 0.11, 0.86, 3.2, -0.11, 0, 0.014); y.b('oak', p, q, 1.42, 1.58, -0.1, 0, 0.012).b('oak', p, q, 3.02, 3.2, -0.12, 0, 0.012).b('oak', p, q, 3.6, 3.86, -0.17, 0, 0.014);
    for (let i = 0; i < 3; i++) { const l = up[i] + 0.12, r = up[i + 1] - 0.12, m = (l + r) / 2; if (i === 1) { lattice(y, glow, m, Math.min(1.9, r - l - 0.5), 1.76, 2.88); } else { timber(y, l, i ? 2.96 : 1.62, r, i ? 1.62 : 2.96, 0.16, 0.09, 'oak'); } timber(y, l, 0.9, r, 1.4, 0.13, 0.085, 'oak'); timber(y, l, 1.4, r, 0.9, 0.13, 0.078, 'oak'); }
    for (let i = 0; i < 3; i++) hops(y, [up[i], 3.02, -0.2], [up[i + 1], 3.02, -0.2], 0.2, 200 + i * 9 + side);
  }
  // A gilt stein as big as a bucket hangs out on an iron arm.
  y.stand(DOOR[1] + 0.86, 0, 0, 0, () => { y.limb('iron', [[0, 3.12, 0], [0, 3.14, -0.5], [0, 3.1, -1.02]], 0.022, 8, 8); y.limb('iron', [[0, 2.62, -0.02], [0, 2.7, -0.4], [0, 3.1, -0.78]], 0.013, 7, 8); for (const z of [-0.72, -0.9]) y.limb('iron', [[0, 3.11, z], [0, 2.94, z]], 0.006, 5, 1); y.turn('gilt', [[0.001, 2.4], [0.2, 2.4], [0.21, 2.43], [0.185, 2.47], [0.175, 2.78], [0.19, 2.8], [0.18, 2.84], [0.1, 2.9], [0.03, 2.93], [0.001, 2.94]], V(0, 0, -0.81), 'y', 28); y.limb('gilt', [[0, 2.76, -0.98], [0, 2.77, -1.1], [0, 2.64, -1.14], [0, 2.5, -1.08], [0, 2.49, -0.99]], 0.02, 8, 14); });
}

/** Everything, ready to stand in the Midway's chunk. */
export function beer(s) {
  const y = new Shop(), glow = new Shop(), things = new Shop(), face = new Shop(), street = new Shop(), home = new T.Matrix4().makeTranslation(...MID), back = home.clone().invert(), glows = []; for (const k of [y, glow, things, face, street]) k.T = back;
  const on = (set, x, z, a, fn) => { const m = new T.Matrix4().compose(V(x, 0, z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), a), V(1, 1, 1)); for (const k of set) k.T = back.clone().multiply(m); fn(); for (const k of set) k.T = back; }, inside = [y, glow], horns = (u, h = 0) => y.stand(u, h, 0, 0, () => antlers(y)), ends = [-43.82, -39.4, -34.6, -30.18];
  on(inside, 0, Z0, PI, () => { wall(y, 162.06, 183.94, [162.18, ...BEAMS.filter((x) => x !== -173).map((x) => -x).reverse(), 183.82], [[171, 175]]); for (const u of [167.45, 178.55]) lattice(y, glow, u); horns(182.2, 0.12); arms(y, 163.4, 2.5, 0); arms(y, 164.4, 2.5, 1); for (const x of BEAMS) if (x !== -173) brace(y, -x, 2.8, 3.6, 0.8, 0.17, 'oak'); });
  on(inside, 0, Z1, 0, () => { wall(y, X0, X1, [-183.82, ...BEAMS, -162.18]); stillage(y, -183.7, -173.3); lattice(y, glow, -167.45); horns(-171.2, 0.12); arms(y, -164.4, 2.5, 2); arms(y, -163.3, 2.5, 3); for (const x of BEAMS.slice(3)) brace(y, x, 2.8, 3.6, 0.8, 0.17, 'oak'); });
  on(inside, X0, 0, -PI / 2, () => { wall(y, Z0, Z1, ends); y.stand(-37, 0, 0, 0, () => tun(y)); horns(-32.4, 0.12); lattice(y, glow, -41.6, 1.5); });
  on(inside, X1, 0, PI / 2, () => { wall(y, -Z1, -Z0, ends.map((z) => -z).reverse()); lattice(y, glow, 32.4, 1.5); lattice(y, glow, 41.6, 1.5); });
  overhead(y); way(y); for (const [x, z] of WHEELS) wheel(y, x, z); for (const z of FORMS) form(things, z); for (const z of TABLES) laid(things, z, glows); on([face, street], 0, -44.06, 0, () => front(face, street));
  const where = (x, z) => s.getRoomAt('Fair', x, z), room = where(MID[0], MID[2]), street_ = where(-173, -48), pane = aglow(new T.MeshBasicMaterial({ vertexColors: true, color: 0xffffff })); pane.name = 'beer window';
  const still = furnished([{ parts: y.parts(), m: home }], where), stand = furnished([{ parts: things.parts(), m: home }], where), out = furnished([{ parts: face.parts(), m: home }], where); for (const o of [...still, ...out]) o.castShadow = false;
  const weld = (bits, mat) => { const g = welded(bits); g.applyMatrix4(home); g.computeBoundingBox(); const o = new T.Mesh(g, mat); o.name = 'Beer · ' + mat.name; o.matrixAutoUpdate = false; return o; }, inner = weld(glow.bits.tint, pane), outer = weld(street.bits.tint, pane);
  const stone = cloth(1024, 1024, flags, 0.85, 0.9), band = cloth(512, 256, rauten, 0.9, 0.4), sign = cloth(1024, 256, board, 0.6, 0.4), saying = cloth(1024, 256, motto, 0.9, 0.4); stone.name = 'beer floor'; band.name = 'beer frieze'; sign.name = 'beer sign'; saying.name = 'beer motto'; for (const m of [band, sign, saying]) m.map.flipY = true;
  const under = flat(stone, [[[-184, 0.001, -30], [-162, 0.001, -30], [-162, 0.001, -44], [-184, 0.001, -44]].map(([x, h, z]) => [x, h, z, x / 3, z / 3])], 'Beer floor'), e = 0.012, run = (p, q, n, y0, y1, w) => ({ p, q, n, y0, y1, u: Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / w) });
  const frieze = strips(band, [run([X0, Z0 + e], [DOOR[0], Z0 + e], [0, 1], 3.26, 3.58, 0.9), run([DOOR[1], Z0 + e], [X1, Z0 + e], [0, 1], 3.26, 3.58, 0.9), run([X1, Z1 - e], [X0, Z1 - e], [0, -1], 3.26, 3.58, 0.9), run([X0 + e, Z1], [X0 + e, Z0], [1, 0], 3.26, 3.58, 0.9), run([X1 - e, Z0], [X1 - e, Z1], [-1, 0], 3.26, 3.58, 0.9)], 'Beer frieze');
  const eaves = strips(band, [run([DOOR[0] - 0.14, -44.1], [-183.95, -44.1], [0, -1], 3.2, 3.6, 1.1), run([-162.05, -44.1], [DOOR[1] + 0.14, -44.1], [0, -1], 3.2, 3.6, 1.1)], 'Beer eaves'), name = strips(sign, [{ p: [DOOR[1] - 0.02, -44.12], q: [DOOR[0] + 0.02, -44.12], y0: 3.2, y1: 3.94, n: [0, -1], u: 1 }], 'Beer sign'), words = strips(saying, [{ p: [X1 - 0.03, -39.1], q: [X1 - 0.03, -34.9], y0: 1.95, y1: 3.0, n: [-1, 0], u: 1 }], 'Beer motto');
  const light = shine(glows.map(([x, z]) => new T.Matrix4().compose(V(x, 0.7575, z), new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -PI / 2), V(0.62, 0.62, 1)).premultiply(back)), home);
  for (const o of [...still, ...stand, inner, frieze, words, light]) o.userData.room = room; for (const o of [...out, outer, eaves, name]) o.userData.room = street_; under.userData.room = null; const all = [...still, ...stand, inner, frieze, words, light, ...out, outer, eaves, name, under]; for (const o of all) if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); return all;
}
