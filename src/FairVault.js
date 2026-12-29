import { THREE as T, loadGLB } from './three.js?v=20261223-wheel1';
import { mats, Yard } from './FairRides.js?v=20261223-wheel1';
import { SWAP } from './FairThings.js?v=20261223-wheel1';

/**
 * The big job. The treasury vault under the Administration Building has eight figures. The first four are pencilled in the
 * treasurer's day book, in his office. The other four are on a card he carries, and he takes his coat off for supper.
 *
 *   both halves   the wheel turns and nobody hears it
 *   one half      work the rest of the dial by ear. A slip can be heard, and three of them jam it
 *   neither       force it. Three goes, and the whole building hears each one
 *
 * What you know you go on knowing: selling the card or being searched does not take the numbers out of your head.
 */
const DOOR = 'Fair.vault.door', AT = [-81, 10.5], BOOK = [-86.3, 5.5], PEG = [-156.75, -41.85], ROSTER = [-83.1, -12.4], PLANS = [-99, -11.8], POST = [-81, 11.9];
export const SHIFT = [270, 345];            // on your watch: the two men sign off, and the next two sign on
const LEFT = 484, JAM = 25, SLIPS = 3, EYES = 0.9, HEARD = 45;
const V = (x, y, z) => new T.Vector3(x, y, z), two = (n) => String(n).padStart(2, '0'), flat = (p, x, z) => Math.hypot(p.x - x, p.z - z);
const HAUL = {      // marker: [what it is called, what it fetches, what kind of thing it is]
  counting: ['tonight’s gate receipts', 2800, 'notes'], art01: ['a painting on loan', 1200, 'painting'], jewels01: ['the exhibitors’ jewels', 1000, 'crown'], jewels02: ['pearls and gold watches', 800, 'pearls'],
  coins01: ['a sack of silver half-dollars', 600, 'coins'], coins02: ['another sack of half-dollars', 600, 'coins'], deposit01: ['the strongboxes by the door', 400, 'lockbox'], deposit02: ['the strongboxes in the middle', 400, 'lockbox'], deposit03: ['the strongboxes at the back', 400, 'lockbox'],
};

// ---------------------------------------------------------------------------------------------------- WHAT IS IN IT
const stuff = () => { const m = mats(); if (!m.paper) { const p = (name, color, roughness, metalness = 0, more = {}) => { const q = new T.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.9, ...more }); q.name = name; return q; }; Object.assign(m, { paper: p('ledger paper', 0xd8ccae, 0.9), note: p('banknotes', 0x8f9a7c, 0.88), band: p('paper band', 0xb7a06a, 0.85), silver: p('silver coin', 0xa9aaa6, 0.34, 0.55), gold: p('gold coin', 0xb98a3a, 0.32, 0.55), pine: p('packing pine', 0x8a6d47, 0.85), ink: p('ink', 0x23211f, 0.8), baize: p('green baize', 0x1f3a2c, 0.96), plush: p('jewel velvet', 0x3a1420, 0.95), dark: p('inside of a box', 0x0c0b0a, 0.95) }); } return m; };
const turned = (y, r) => new T.Matrix4().compose(y, new T.Quaternion().setFromAxisAngle(V(0, 1, 0), r), V(1, 1, 1));
/** A tied canvas sack: it slumps, and no two are alike. */
function sack(y, x, h, z, k, seed) {
  const g = new T.LatheGeometry([[0.001, 0], [0.1, 0.004], [0.142, 0.03], [0.16, 0.09], [0.15, 0.16], [0.11, 0.215], [0.05, 0.245], [0.032, 0.258], [0.05, 0.285], [0.064, 0.32], [0.05, 0.325], [0.02, 0.3], [0.001, 0.295]].map(([r, v]) => new T.Vector2(r, v)), 36), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), v = p.getY(i), f = 1 + 0.045 * Math.sin(a * 3 + seed) + (v > 0.2 ? 0.16 : 0.03) * Math.sin(a * 9 + seed * 2 + v * 9); p.setX(i, p.getX(i) * f + 0.02 * Math.sin(seed) * v * 4); p.setZ(i, p.getZ(i) * f * 0.94); }
  g.computeVertexNormals(); y.put('canvas', g, turned(V(x, h, z), seed).scale(V(k, k, k))); y.ring('husk', 0.037 * k, 0.006 * k, V(x + 0.02 * Math.sin(seed) * k, h + 0.258 * k, z), 'y', 20);
}
/** Coins in a pile, with an edge to each. */
function pile(y, mat, x, h, z, n, r = 0.0165) { const pts = [[0.001, 0]]; for (let i = 0; i < n; i++) pts.push([r, i * 0.0034], [r, i * 0.0034 + 0.0026], [r - 0.0012, i * 0.0034 + 0.003]); pts.push([0.001, n * 0.0034]); y.turn(mat, pts, V(x, h, z), 'y', 18); }
/** A strapped bundle of notes. */
function bundle(y, x, h, z, turn = 0) { const m = turned(V(x, h, z), turn), b = (mat, w, t, d, up) => y.put(mat, new T.BoxGeometry(w, t, d), m.clone().multiply(new T.Matrix4().makeTranslation(0, up, 0))); for (let i = 0; i < 5; i++) b('note', 0.186 - (i % 2) * 0.004, 0.0068, 0.078 + (i % 3) * 0.002, 0.004 + i * 0.0074); b('band', 0.03, 0.041, 0.083, 0.02); }
/** An open ledger: boards, and two leaves that rise from the gutter. */
export function ledger(y, x, h, z, turn, k = 1) {
  const m = turned(V(x, h, z), turn).scale(V(k, k, k)); y.put('leather', new T.BoxGeometry(0.5, 0.012, 0.34), m.clone().multiply(new T.Matrix4().makeTranslation(0, 0.006, 0)));
  for (const s of [-1, 1]) {
    const g = new T.PlaneGeometry(0.235, 0.32, 16, 1); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 0.1175) / 0.235, t = s > 0 ? u : 1 - u; p.setY(i, 0.014 + 0.03 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.06)) * (1 - t * 0.45)); } g.computeVertexNormals(); g.translate(s * 0.119, 0, 0); y.put('paper', g, m);
    y.put('paper', new T.BoxGeometry(0.234, 0.014, 0.318), m.clone().multiply(new T.Matrix4().makeTranslation(s * 0.119, 0.017, 0)));
    for (let i = 0; i < 11; i++) y.put('ink', new T.BoxGeometry(0.12 + 0.05 * Math.abs(Math.sin(i * 2.3 + s)), 0.0006, 0.0028), m.clone().multiply(new T.Matrix4().makeTranslation(s * 0.119 - 0.02, 0.0432 - Math.abs(i - 5) * 0, -0.125 + i * 0.025)));
  }
}
/** One of the owner's treasures, stood on y, that long the longest way. */
function fit(g, file, x, y, z, long, turn = 0, tilt = 0) { loadGLB('./assets/props/treasure/' + file + '.glb').then(({ scene }) => { const m = scene.clone(true), b = new T.Box3().setFromObject(m), k = long / Math.max(...b.getSize(V(0, 0, 0)).toArray()), c = b.getCenter(V(0, 0, 0)), w = new T.Group(); m.position.set(-c.x, -b.min.y, -c.z); w.add(m); w.scale.setScalar(k); w.position.set(x, y, z); w.rotation.y = turn; if (tilt) { const up = new T.Group(); w.position.set(0, 0, 0); up.add(w); up.rotation.x = tilt; up.updateMatrixWorld(true); up.position.set(x, y - new T.Box3().setFromObject(up).min.y, z); w.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.add(up); up.updateMatrixWorld(true); return; } w.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.add(w); w.updateMatrixWorld(true); }).catch((e) => console.warn('[Vault]', file, e)); }

/** The strong room, furnished. `bits`: what goes from sight when it is taken, and what is left to see then. */
export function strongRoom(s) {
  stuff(); const g = new T.Group(), bits = {}, late = []; g.name = 'Strong room'; const add = (y, name) => { const k = y.group(name); g.add(k); return k; };
  const room = new Yard();
  // The door's frame: plate on plate, riveted.
  for (const [x0, x1, y0, y1] of [[-82.02, -81.7, 0, 2.62], [-80.3, -79.98, 0, 2.62], [-82.02, -79.98, 2.3, 2.62]]) { room.box('gun', x0, x1, y0, y1, 10.33, 10.67); for (const z of [10.315, 10.685]) { room.box('plate', x0 + 0.05, x1 - 0.05, y0 + (y0 ? 0.05 : 0), y1 - 0.05, z - 0.012, z + 0.012); const n = Math.max(2, Math.round((x1 - x0) / 0.3)), m = Math.max(2, Math.round((y1 - y0) / 0.26)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (i === 0 || i === n - 1 || j === 0 || j === m - 1) room.put('gun', new T.SphereGeometry(0.014, 8, 6), new T.Matrix4().makeTranslation(x0 + 0.025 + (x1 - x0 - 0.05) * i / (n - 1), y0 + 0.03 + (y1 - y0 - 0.06) * j / (m - 1), z)); } }
  // Deposit boxes: a bank of little steel doors, big ones at the foot.
  const X = -78.6, rows = [[0.1, 0.56], [0.58, 0.94], [0.96, 1.2], [1.22, 1.46], [1.48, 1.72], [1.74, 1.98], [2, 2.24]], cols = 13, w = 5.2 / cols, OPEN = { deposit01: [[10, 1], [10, 2], [11, 4], [9, 5], [11, 1]], deposit02: [[6, 1], [5, 3], [7, 2], [6, 5]], deposit03: [[2, 1], [1, 2], [3, 4], [2, 5], [3, 2]] };
  room.box('plate', -78.57, -78.07, 0, 2.4, 4.6, 9.8).box('gun', -78.62, -78.05, 2.28, 2.4, 4.58, 9.82).box('gun', -78.61, -78.05, 0, 0.09, 4.58, 9.82);
  const leaf = (y, c, r, open) => {
    const z0 = 4.6 + c * w + 0.012, z1 = z0 + w - 0.024, [a, b] = rows[r], P = open ? new T.Matrix4().makeTranslation(X, 0, z1).multiply(new T.Matrix4().makeRotationY(1.75 + (c * 7 + r) % 5 * 0.09)).multiply(new T.Matrix4().makeTranslation(-X, 0, -z1)) : new T.Matrix4();
    const put = (m, geo, x, h, z) => y.put(m, geo, P.clone().multiply(new T.Matrix4().makeTranslation(x, h, z))), box = (m, x0, x1, y0, y1, q0, q1) => put(m, new T.BoxGeometry(x1 - x0, y1 - y0, q1 - q0), (x0 + x1) / 2, (y0 + y1) / 2, (q0 + q1) / 2), zc = (z0 + z1) / 2, h = (a + b) / 2;
    box('steel', X - 0.012, X + 0.008, a, b, z0, z1); box('gun', X - 0.017, X - 0.01, a + 0.02, b - 0.02, z0 + 0.02, z1 - 0.02); box('brass', X - 0.022, X - 0.016, b - 0.075, b - 0.035, zc - 0.035, zc + 0.035);
    for (const k of [-0.045, 0.045]) { const c = new T.CylinderGeometry(0.0125, 0.0125, 0.01, 14); c.rotateZ(Math.PI / 2); put('brass', c, X - 0.02, h - 0.03, zc + k); box('ink', X - 0.0262, X - 0.0248, h - 0.038, h - 0.024, zc + k - 0.002, zc + k + 0.002); }
    if (open) { y.box('dark', X - 0.0125, X - 0.011, a, b, z0, z1); }
  };
  const loose = new Map(); for (const k in OPEN) for (const [c, r] of OPEN[k]) loose.set(c + '.' + r, k);
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows.length; r++) if (!loose.has(c + '.' + r)) leaf(room, c, r, false);
  for (const k in OPEN) { const a = new Yard(), b = new Yard(); for (const [c, r] of OPEN[k]) { leaf(a, c, r, false); leaf(b, c, r, true); } bits[k] = [add(a, 'Strongboxes'), add(b, 'Strongboxes, open')]; }
  // The coin rack.
  for (const x of [-83.4, -81.9, -80.4]) for (const z of [4.13, 4.57]) room.rod('gun', V(x, 0, z), V(x, 1.8, z), 0.022, 10);
  for (const h of [0.16, 0.7, 1.24, 1.78]) { room.box('gun', -83.42, -80.38, h - 0.02, h, 4.11, 4.59); room.box('plate', -83.42, -80.38, h - 0.045, h - 0.02, 4.575, 4.59); }
  for (const s of [0, 1]) {
    const y = new Yard(), x0 = -83.4 + s * 1.5; let k = s * 40;
    for (const h of [0.16, 0.7]) for (let i = 0; i < 4; i++) sack(y, x0 + 0.24 + i * 0.35, h, 4.33 + 0.03 * Math.sin(k), 0.92 + 0.12 * Math.sin(k * 1.7), k += 3.1); for (let i = 0; i < 2; i++) sack(y, x0 + 0.42 + i * 0.35, 0.16 + 0.2, 4.36, 0.86, k += 2.3);
    bits['coins0' + (s + 1)] = [add(y, 'Sacks of coin')];
    // Trays of coin above, which stay: there are too many to carry.
    for (let t = 0; t < 2; t++) { const x = x0 + 0.38 + t * 0.72, h = 1.24; room.box('wood', x - 0.31, x + 0.31, h, h + 0.014, 4.15, 4.53); for (const z of [4.15, 4.53]) room.box('wood', x - 0.31, x + 0.31, h, h + 0.05, z - 0.008, z + 0.008); for (const q of [-0.31, 0.31]) room.box('wood', x + q - 0.008, x + q + 0.008, h, h + 0.05, 4.15, 4.53); for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) if ((i * 5 + j * 3 + t + s) % 11) pile(room, 'silver', x - 0.275 + i * 0.05, h + 0.014, 4.19 + j * 0.05, 6 + (i * 7 + j * 5 + t * 3) % 9, 0.0195); }
  }
  // The counting table, under green baize.
  room.box('wood', -81.62, -80.38, 0.84, 0.9, 6.78, 8.22).box('baize', -81.55, -80.45, 0.9, 0.904, 6.85, 8.15).box('wood', -81.55, -80.45, 0.7, 0.84, 6.86, 8.14); for (const x of [-81.53, -80.47]) for (const z of [6.88, 8.12]) room.turn('wood', [[0.001, 0], [0.03, 0], [0.045, 0.05], [0.028, 0.1], [0.036, 0.35], [0.05, 0.56], [0.034, 0.62], [0.05, 0.66], [0.05, 0.72], [0.001, 0.72]], V(x, 0, z), 'y', 20);
  for (const z of [7.18, 7.82]) { room.box('wood', -80.45, -80.435, 0.72, 0.82, z - 0.27, z + 0.27).turn('brass', [[0.001, 0], [0.012, 0], [0.008, 0.012], [0.017, 0.024], [0.001, 0.034]], V(-80.436, 0.77, z), 'x', 14); }
  ledger(room, -80.72, 0.904, 7.95, 2.7, 0.8);
  { const x = -81.36, z = 6.98; room.turn('brass', [[0.001, 0], [0.07, 0], [0.072, 0.012], [0.02, 0.03], [0.01, 0.05], [0.009, 0.26], [0.016, 0.275], [0.001, 0.29]], V(x, 0.904, z), 'y', 28).rod('brass', V(x - 0.15, 1.17, z), V(x + 0.15, 1.17, z), 0.005, 8); for (const s of [-1, 1]) { room.turn('brass', [[0.001, 0], [0.04, 0.004], [0.062, 0.018], [0.06, 0.02], [0.038, 0.008], [0.001, 0.005]], V(x + s * 0.15, 0.965, z), 'y', 28); for (const a of [0, 2.1, 4.2]) room.rod('brass', V(x + s * 0.15, 1.17, z), V(x + s * 0.15 + Math.cos(a) * 0.06, 0.984, z + Math.sin(a) * 0.06), 0.0012, 4); } }
  { const y = new Yard(); let i = 0; for (const [x, z, n] of [[-81.4, 7.45, 3], [-81.4, 7.56, 4], [-81.38, 7.67, 2], [-81.17, 7.46, 5], [-81.18, 7.57, 3], [-81.16, 7.68, 4], [-80.95, 7.48, 2], [-80.94, 7.6, 3], [-81.4, 7.86, 1], [-81.15, 7.88, 2]]) for (let k = 0; k < n; k++) bundle(y, x, 0.904 + k * 0.041, z, 0.05 * Math.sin(++i * 2.7)); for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) pile(y, b % 3 ? 'silver' : 'gold', -81.08 + a * 0.047, 0.904, 7.05 + b * 0.047, 5 + (a * 7 + b * 11) % 12); sack(y, -80.68, 0.904, 7.4, 1.05, 5); sack(y, -80.65, 0, 7.05, 1.4, 9); bits.counting = [add(y, 'Gate receipts')]; }
  const lamp = SWAP['desk lamp'].make(); lamp.position.set(-80.66, 0.904, 6.98); g.add(lamp);
  // Jewel cases: a panelled cabinet with two shallow glazed beds of velvet on it.
  room.box('wood', -83.9, -83.42, 0, 0.08, 6.22, 9.58).box('wood', -83.92, -83.44, 0.08, 0.84, 6.22, 9.58).box('wood', -83.94, -83.38, 0.84, 0.88, 6.18, 9.62);
  for (let i = 0; i < 6; i++) { const z0 = 6.26 + i * 0.553, z1 = z0 + 0.52; for (const [a, b, c, d] of [[z0, z1, 0.12, 0.2], [z0, z1, 0.72, 0.8], [z0, z0 + 0.07, 0.2, 0.72], [z1 - 0.07, z1, 0.2, 0.72]]) room.box('wood', -83.44, -83.424, c, d, a, b); room.turn('brass', [[0.001, 0], [0.01, 0], [0.008, 0.014], [0.014, 0.022], [0.001, 0.03]], V(-83.425, 0.46, z1 - 0.035), 'x', 12); }
  for (const [z0, z1] of [[6.24, 7.86], [7.94, 9.56]]) { room.box('plush', -83.88, -83.44, 0.88, 0.9, z0, z1); for (const x of [-83.9, -83.42]) for (const z of [z0, z1]) room.box('brass', x - 0.008, x + 0.008, 0.88, 1.12, z - 0.008, z + 0.008); for (const h of [0.888, 1.12]) { for (const x of [-83.9, -83.42]) room.box('brass', x - 0.007, x + 0.007, h - 0.007, h + 0.007, z0, z1); for (const z of [z0, z1]) room.box('brass', -83.9, -83.42, h - 0.007, h + 0.007, z - 0.007, z + 0.007); } }
  const glass = new Yard(); for (const [z0, z1] of [[6.24, 7.86], [7.94, 9.56]]) glass.box('pane', -83.9, -83.42, 1.116, 1.12, z0, z1).box('pane', -83.422, -83.418, 0.89, 1.12, z0, z1); add(glass, 'Case glass');
  for (const k of ['jewels01', 'jewels02']) { const q = new T.Group(); q.name = k; g.add(q); bits[k] = [q]; }
  // A painting in the crate it came in.
  { const f = 9.96, b = 10.4; for (let i = 0; i < 6; i++) room.box('pine', -83.6 + i * 0.2 + 0.004, -83.4 + i * 0.2 - 0.004, 0.06, 1.98, b - 0.02, b); for (const x of [-83.6, -82.42]) for (const [z0, z1] of [[f, f + 0.13], [f + 0.15, f + 0.28], [f + 0.3, b]]) room.box('pine', x, x + 0.02, 0.04, 2, z0, z1); room.box('pine', -83.62, -82.38, 0, 0.05, f, b).box('pine', -83.62, -82.38, 1.97, 2, f, b); for (const h of [0.05, 1.9]) room.box('pine', -83.62, -82.38, h, h + 0.09, f - 0.018, f); for (const x of [-83.62, -82.47]) room.box('pine', x, x + 0.09, 0.05, 1.97, f - 0.018, f);
    for (const x of [-83.56, -82.44]) for (const h of [0.09, 0.13, 1.92, 1.96]) room.put('gun', new T.SphereGeometry(0.006, 6, 5), new T.Matrix4().makeTranslation(x, h, f - 0.019)); room.box('pine', -83.55, -82.45, 0.05, 0.42, 10.1, 10.14); const q = new T.Group(); g.add(q); bits.art01 = [q]; }
  add(room, 'Strong room');
  // The day book, on the treasurer's own desk.
  const y = new Yard(); ledger(y, -86.5, 0.905, 5.45, Math.PI / 2 + 0.12, 0.95); y.rod('ink', V(-86.33, 0.955, 5.2), V(-86.42, 0.95, 5.36), 0.004, 8); const day = y.group('Day book'); g.add(day);
  let near = false; return { g, bits, dress() {     // the finer things come when somebody is close enough to want them
    if (near) return; near = true; const [a] = bits.jewels01, [b] = bits.jewels02, x = -83.66; fit(a, 'crown', x, 0.9, 8.78, 0.24, Math.PI / 2); fit(a, 'pendant', x + 0.02, 0.9, 8.3, 0.2, Math.PI / 2); fit(a, 'gems', x, 0.9, 9.24, 0.3, Math.PI / 2 + 0.2); fit(b, 'pearls', x, 0.9, 7.5, 0.22, Math.PI / 2); fit(b, 'compass', x + 0.02, 0.9, 7.08, 0.14, Math.PI / 2 - 0.3); fit(b, 'ring', x, 0.9, 6.66, 0.13, Math.PI / 2); fit(bits.art01[0], 'painting', -83, 0.44, 10.1, 1.04, Math.PI, -Math.PI / 2 + 0.07);
  }, show(taken) { for (const k in bits) { const gone = taken.has('Fair.vault.' + k); bits[k][0].visible = !gone; if (bits[k][1]) bits[k][1].visible = gone; } } };
}

// ---------------------------------------------------------------------------------------------------- THE JOB
export function installVault({ living: L, shipLoader: s, npcManager: M, player: p, hud }) {
  const q = s.portalsById.get(DOOR), I = L.interaction, d = L.dom, say = (t) => hud.showToast(t); q.strong = true; let v = {}, posts = [], next = 0, eyes = 0, on = -1;
  const price = () => { for (const k in HAUL) { const m = s.markersById.get('Fair.vault.' + k); [m.label, m.value, m.lootStyle] = HAUL[k]; m.fixed = true; } }; price();
  const now = () => L.run.fairSec || 0, isOpen = () => !!I.doorStates.get(DOOR), four = (h) => { const c = L.run.combo, i = h === 'a' ? 0 : 2; return two(c[i]) + ' · ' + two(c[i + 1]); }, story = () => L.evening.on.find((x) => x.id === 'coat');
  const fresh = L._freshRun; L._freshRun = () => { const r = fresh(); while (r.combo.length < 4) r.combo.push((r.combo[0] * 7 + r.combo[1] * 3 + 11) % 60); return r; }; L.run = L._freshRun();

  function learn(h, how) {
    if (v[h]) return; v[h] = how; L.audio?.playLeadTriggered?.(); say((h === 'a' ? 'The first four figures · ' : 'The last four figures · ') + four(h) + (v.a && v.b ? ' · That is the whole of it' : h === 'a' ? ' · The treasurer carries the rest' : ' · The rest never leaves his office')); L._updateLiveHudText();
  }
  function swing(loud) { L.match?.on && L.match.net.ev('f.vault', {}); v.open = loud ? 'forced' : v.a && v.b ? 'known' : 'ear'; q.locked = false; I.setDoorOpen(DOOR, true, true); L.audio?.playSafeOpen?.(); say('The vault is open · Take what you can carry'); L.evening.note('vault', 'you open the vault: ' + v.open); L._updateLiveHudText(); }
  /** The nearest man of the Guard hears it and comes to see. */
  function noise(why) { const H = L.heat, n = H._nearest(p.position); if (H.chase && !H.chase.searching) return; if (!n || n.pos.distanceTo(p.position) > HEARD) { say(why); return; } H._start(n, p.position.clone()); say(why + ' · ' + n.name + ' is coming to look'); }
  function force() { v.force = (v.force || 0) + 1; L.audio?.playTumblerLock?.(); L.audio?.playPickpocket?.(false); if (v.force >= 3) { swing(true); noise('That was heard all over the building'); L.run.mistakes++; } else noise(v.force === 1 ? 'The first bolt gives' : 'The second bolt gives · One more'); }

  // ---- the dial: the strongbox's, with four numbers
  const card = d.safeModal, last = d.tumblers.lastElementChild.cloneNode(true); last.dataset.i = 3; last.textContent = 'IV'; d.tumblers.append(last); card.querySelector('.ls-eyebrow').textContent = 'Exposition treasury'; document.getElementById('lsSafeTitle').textContent = 'The vault dial';
  const knows = (i) => i < 2 ? v.a : v.b, tip = () => { const i = L.safe.tumblerIdx, n = ['first', 'second', 'third', 'last'][i]; d.safeTip.textContent = knows(i) ? 'The ' + n + ' number is ' + two(L.run.combo[i]) + '. Turn to it with A and D.' : 'You do not have the ' + n + ' number. Turn slowly and listen for the heavier clunk.' + (v.slips ? ' Slips: ' + v.slips + ' of ' + SLIPS + '.' : ''); };
  const vis = L._updateSafeVisuals.bind(L); L._updateSafeVisuals = (a) => { vis(a); for (let i = 0; i < 3; i++) { const o = document.getElementById('lsSafeHint' + i); if (o) o.style.display = 'none'; } tip(); };
  L._openSafe = () => { L.clearInputs?.(); document.exitPointerLock?.(); Object.assign(L.safe, { open: true, dial: 0, tumblerIdx: v.set || 0, lastTickDial: -1, locked: [0, 1, 2, 3].map((i) => i < (v.set || 0)) }); d.btnSafeUseKey.hidden = true; L._updateSafeVisuals(false); card.hidden = false; d.actionPrompt.hidden = true; L._hideAllWorldPins(); };
  L._attemptSafeTumbler = () => {
    const S = L.safe; if (!S.open) return;
    if (L._isDialOnSweetSpot()) { S.locked[S.tumblerIdx] = true; L.audio?.playTumblerLock?.(); v.set = ++S.tumblerIdx; if (v.set > 3) { L._closeSafe(); swing(false); } else L._updateSafeVisuals(false); return; }
    L.audio?.playPickpocket?.(false); v.slips = (v.slips || 0) + 1; v.set = S.tumblerIdx = 0; S.locked = [false, false, false, false]; L.run.mistakes++; const jam = v.slips >= SLIPS;
    if (jam) { v.slips = 0; v.jam = now() + JAM; L._closeSafe(); }
    noise(jam ? 'The dial jams · Force it, or wait ' + JAM + ' seconds' : 'It slips, and rings like a bell'); if (!jam) { L._updateSafeVisuals(false); d.safeTip.textContent = 'It slipped, and all of them dropped back. ' + (SLIPS - v.slips) + ' more and it jams.'; }
  };

  // ---- the two men outside it
  // The way out of there is by the back door of the treasurer's office. They are told every turn of it: the crowd's own routes keep out of rooms like these.
  const WAY = [[-83.1, 11.75], [-84.9, 11.75], [-85.5, 12.3], [-85.5, 14.2]], stop = ([x, z], wait = 0.05) => ({ pos: [x, 0, z], wait, heading: 0 }), home = (n) => n._vault || n.routine;
  const inside = (n) => n.deck === 'Fair' && n.pos.z > 10.5 && n.pos.z < 13 && n.pos.x > -84.1 && n.pos.x < -77.5;
  const back = (n) => { if (n._vault) n.routine = n._vault; n._vault = n._way = null; n._post = 0; n.stopIdx = 0; n._leg = null; };
  const walk = (n, way, to) => { n._vault ??= n.routine; n.routine = [...way.map((q) => stop(q)), ...to]; n._way = way.length; n.stopIdx = 0; n._leg = null; n.waitTimer = 0.2 + posts.indexOf(n) * 1.6; };
  function guard() {
    const t = now(), out = t >= LEFT ? 2 : t >= SHIFT[0] && t < SHIFT[1] ? 1 : 0;
    for (const [i, n] of posts.entries()) {
      if (n.puppet) continue;
      if (n.down || n.stashed || L.heat.chase?.n === n || L.heat.pursuit?.men?.some?.((o) => o.n === n)) continue;
      if (n._way) { I.npcTouchNearbyDoors?.(n.deck, n.pos.x, n.pos.z); if (n.stopIdx >= n._way) { n.routine = n.routine.slice(n._way); n.stopIdx -= n._way; n._way = null; n._leg = null; if (!n._post) back(n); } if ((n._post || 0) === out) continue; }
      if ((n._post || 0) === out && (out || inside(n))) continue; n._post = out;
      if (!out) walk(n, [...WAY].reverse(), home(n)); else walk(n, inside(n) ? WAY : WAY.slice(-1), out === 1 ? [stop([-83.6 + i * 1.1, 15.2], 9), stop([-83.5 + i * 1.1, 15.6], 9)] : [stop([-60 + i, 18], 9), stop([-60 - i, -18], 9)]);
    }
    if (out !== on) { if (on >= 0 && out === 1 && v.roster) say('Eight o’clock · The men at the vault are changing over'); on = out; }
    // One of them comes back to a door that ought to be shut.
    if (v.open && !v.found && isOpen()) { const n = posts.find((o) => !o.down && !o.stagger && !o.stashed && o.deck === 'Fair' && o.pos.z > 10.6 && o.pos.z < 13 && o.pos.x > -83.9 && o.pos.x < -78); if (n) { v.found = true; if (flat(p.position, ...AT) < 40 && p.currentDeck === 'Fair' && !L.heat.chase) { L.heat._start(n, V(-81, 0, 8.6)); say('They have found the vault open'); } else { L.heat.value = Math.min(49, L.heat.value + 25); say('Word is out · They have found the vault open'); } } }
  }
  const law = (n) => ['guard', 'officer'].includes(n.role), watcher = () => M.npcs.find((n) => law(n) && n.visible && !n.down && !n.stagger && n.deck === 'Fair' && n.pos.distanceTo(p.position) < 9 && L.raid?.clear(n.pos, p.position));

  // ---- what F offers
  function reach() {
    const at = p.position, busy = L.heat.chase && !L.heat.chase.searching; if (p.currentDeck !== 'Fair') return null;
    if (flat(at, ...AT) < 1.6 && !isOpen()) {
      if (at.z < AT[1]) return { say: 'Draw the bolts from inside', hold: 1.6, go: () => { q.locked = false; I.setDoorOpen(DOOR, true, true); L.audio?.playDoor?.(true); } };
      if (v.open || !q.locked || busy) return null;
      if (v.a && v.b) return { say: 'Turn the dial to ' + four('a') + ' · ' + four('b'), hold: 3.5, work: true, go: () => swing(false) };
      const jam = Math.ceil((v.jam || 0) - now()); if ((v.a || v.b) && jam <= 0) return { say: 'Work the dial · You have half of it', go: () => L._openSafe() };
      return { say: 'Force the vault · ' + ((v.force || 0) + 1) + ' of 3 · Everybody will hear' + (jam > 0 && (v.a || v.b) ? ' · Dial jammed ' + jam + 's' : ''), hold: 6, work: true, go: force };
    }
    if (!v.a && flat(at, ...BOOK) < 1.5) return { say: 'Look inside the treasurer’s day book', hold: 1.4, go: () => learn('a', 'book') };
    if (!v.b && !story() && s.hisCoat?.visible && s.district === 'fair' && flat(at, ...PEG) < 1.9) return { say: 'Go through the treasurer’s overcoat', hold: 1.2, go: () => { L.heat.theft(L.heat.witnesses(5)); learn('b', 'coat'); } };
    if (!v.roster && flat(at, ...ROSTER) < 1.7) return { say: 'Read the duty roster', go: () => { v.roster = true; L.audio?.playCluePing?.(); say('The men at the vault change over at eight · For a minute there is nobody outside it'); } };
    if (!v.plan && flat(at, ...PLANS) < 1.8) return { say: 'Read the plans of the building', go: () => { v.plan = true; L.audio?.playCluePing?.(); say('The treasurer’s office has a back door, onto the walk south of the building'); } };
    return null;
  }

  const taken = () => Object.keys(HAUL).filter((k) => I.lootCollected.has('Fair.vault.' + k));
  return {
    reach, get v() { return v; }, taken, posts: () => posts, learn, get things() { return []; },
    begin() { price(); for (const n of posts) { back(n); const [x, , z] = n.routine[0].pos; n.pos.set(x, 0, z); n.root.position.copy(n.pos); } v = L.run.vault = {}; eyes = 0; on = -1; next = 0; q.locked = true; if (s.hisCoat) s.hisCoat.visible = false; const c = L.run.combo; v.coat = 105 + (c[0] * 7 + c[1] * 13 + c[2] * 5) % 200; I.setDoorOpen(DOOR, false, true); posts = M.npcs.filter((n) => law(n) && n.routine.length && n.routine.every((r) => r.pos[0] > -84 && r.pos[0] < -78 && r.pos[2] > 10.5 && r.pos[2] < 13)); s.strong?.show(I.lootCollected); },
    /** Somebody has told you when the men outside change over. */
    told() { if (v.roster) return; v.roster = true; L.audio?.playCluePing?.(); say('The men at the vault change over at eight · For a minute there is nobody outside it'); },
    /** One of the other players has had it open. */
    others() { if (v.open) return; v.open = 'other'; q.locked = false; L._closeSafe?.(); L._updateLiveHudText(); },
    guard,
    /** On an evening when nothing happens to it the treasurer's coat is hung up all the same, some time after he has gone to supper, and nobody sees him do it. */
    hang() { const c = s.hisCoat; if (c && !c.visible && !story() && now() >= v.coat && !L.evening.players().some((o) => o.deck === 'Fair' && Math.hypot(o.x - PEG[0], o.z - PEG[1]) < 18)) c.visible = true; },
    /** Somebody in a story has got to the gate receipts. False: you were there first. */
    empty() { if (I.lootCollected.has('Fair.vault.counting')) return false; I.lootCollected.add('Fair.vault.counting'); v.robbed = true; return true; },
    step(dt) {
      const S = s.strong, close = p.currentDeck === 'Fair' && flat(p.position, -81, 8) < 26; if (close) S?.dress(); if (L.run.fairHalf && !v.b) learn('b', 'card');
      const at = L.evening.step, work = L.safe.open || at.hold > 0 && reach()?.work, w = work && watcher(); eyes = w ? eyes + dt / EYES : Math.max(0, eyes - dt);
      if (L.safe.open) { const C = L.heat.chase, t = w ? w.name + ' sees you · Esc to step back' : C?.searching ? C.n.name + ' is coming to look' : 'Nobody is watching'; if (d.safeWatch.textContent !== t) { d.safeWatch.textContent = t; d.safeWatch.classList.toggle('seen', !!(w || C)); } if (C && !C.searching || L.takedown?.busy || flat(p.position, ...AT) > 2.6) L._closeSafe(); }
      if (eyes >= 1) { eyes = 0; L._closeSafe(); at.hold = 0; at.spent = true; L.heat.theft([w]); }
      if ((next -= dt) > 0) return; next = 0.4; S?.show(I.lootCollected); guard();
    },
    row() { const n = taken().length; if (v.open === 'other' && !n) return [false, 'Somebody has had the vault open']; if (v.open) return [n > 3, 'The vault is open · ' + n + ' of 9 taken']; if (v.a && v.b) return [false, 'The vault · ' + four('a') + ' · ' + four('b')]; if (v.a) return [false, 'The vault · ' + four('a') + ' · The rest is on the treasurer']; if (v.b) return [false, 'The vault · Ends ' + four('b') + ' · The rest is in the treasurer’s office']; return [false, 'The vault · Half its number is in the treasurer’s office, half is on the treasurer']; },
    notes() {
      const out = ['The treasury vault is off the treasurer’s office, on the south side of the Administration Building. ' + (v.open === 'other' ? 'Somebody has had it open.' : v.open ? 'You have had it open.' : 'With the whole number it opens without a sound. With half, work the rest by ear. With none, you can force it, and everybody will hear.')];
      out.push(v.a ? 'The first four figures: ' + four('a') + '.' : 'The first four figures never leave the treasurer’s office.'); out.push(v.b ? 'The last four figures: ' + four('b') + '.' : 'The treasurer has the last four on a card. He takes his supper in Old Vienna, on the Midway' + '. He hangs his coat up there.');
      if (v.roster) out.push('The men outside the vault change over at eight. For a minute there is nobody there. They leave for good when the fire starts.'); if (v.plan) out.push('The treasurer’s office has a back door, on the walk south of the building.'); return out;
    },
  };
}
