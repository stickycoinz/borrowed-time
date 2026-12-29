import { THREE as T } from './three.js?v=20261223-wheel1';
import { getShipTextures } from './ShipTextures.js?v=20261223-wheel1';
import { mats, Yard } from './FairRides.js?v=20261223-wheel1';

/** Things of the Fair that people hang up, carry or shut: coats on their stands, a parcel, the iron door of a strong room. */
const V = (x, y, z) => new T.Vector3(x, y, z), cloths = new Map();
function cloth(hex) { if (!cloths.has(hex)) { const m = new T.MeshStandardMaterial({ color: hex, roughness: 0.94, side: T.DoubleSide }); m.name = 'linen'; const k = getShipTextures().upgradeMaterial(m); k.color.setHex(hex); k.side = T.DoubleSide; cloths.set(hex, k); } return cloths.get(hex); }
/** A skin stretched over rings: rings[i] is a list of points. */
function loft(rings) { const n = rings[0].length, P = rings.flat().flatMap((p) => [p.x, p.y, p.z]), ix = []; for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; ix.push(a, a + n, b, b, a + n, b + n); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
const curve = (rows, t) => { for (let i = 1; i < rows.length; i++) if (t <= rows[i][0] || i === rows.length - 1) { const a = rows[i - 1], b = rows[i], k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), e = k * k * (3 - 2 * k); return a.map((v, j) => v + (b[j] - v) * e); } };

/** An overcoat hung by its loop: the shoulders drop, the cloth falls in folds and the sleeves hang empty. Front is +z; the loop is at y = 1.66. */
let shapes;
function coatShapes() {
  if (shapes) return shapes; const N = 56, body = [], ROWS = [[0, 0.03, 0.03], [0.05, 0.085, 0.062], [0.12, 0.165, 0.085], [0.22, 0.2, 0.098], [0.45, 0.185, 0.1], [0.75, 0.2, 0.115], [1, 0.235, 0.135], [1.12, 0.245, 0.14]];
  for (let i = 0; i <= 34; i++) { const t = i / 34 * 1.12, [, w, d] = curve(ROWS, t), f = 0.012 + 0.11 * Math.max(0, t - 0.3); body.push(Array.from({ length: N }, (_, j) => { const a = j / N * Math.PI * 2, k = 1 + f * Math.sin(a * 6 + 0.8 + t * 1.4) + f * 0.5 * Math.sin(a * 11 + t * 3), front = Math.max(0, Math.sin(a)) ** 8; return V(Math.cos(a) * w * k, 1.66 - t - (t > 1 ? 0.012 * Math.sin(a * 6) : 0), Math.sin(a) * d * k - front * 0.012); })); }
  const sleeves = [-1, 1].map((s) => { const rings = []; for (let i = 0; i <= 18; i++) { const t = i / 18, x = s * (0.165 + 0.075 * Math.sin(t * 1.9)), y = 1.53 - t * 0.66, z = 0.02 + 0.06 * t * t, r = 0.068 - 0.016 * t; rings.push(Array.from({ length: 20 }, (_, j) => { const a = j / 20 * Math.PI * 2, k = 1 + 0.09 * Math.sin(a * 3 + t * 9); return V(x + Math.cos(a) * r * 0.86 * k, y, z + Math.sin(a) * r * 1.12 * k); })); } return loft(rings); });
  // Collar and lapels: a folded strip round the neck and down each side of the front.
  const lapel = (s) => { const g = new T.BufferGeometry(), P = [], ix = [], n = 14; for (let i = 0; i <= n; i++) { const t = i / n, y = 1.63 - t * 0.42, [, w, d] = curve(ROWS, 1.66 - y), in_ = 0.05 * (1 - t), out = in_ + 0.075 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.16)); for (const x of [in_, out]) P.push(s * x, y + (x === out ? 0.012 : 0), d * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) + (x === out ? 0.018 : 0.007)); } for (let i = 0; i < n; i++) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const buttons = [0.5, 0.63, 0.76].map((t) => { const [, , d] = curve(ROWS, t), g = new T.SphereGeometry(0.014, 10, 6); g.scale(1, 1, 0.45); g.translate(0.03, 1.66 - t, d + 0.004); return g; });
  return (shapes = { body: loft(body), sleeves, lapels: [lapel(-1), lapel(1)], buttons });
}
export function overcoat(hex = 0x3b3228) {
  const s = coatShapes(), g = new T.Group(), m = cloth(hex), k = cloth(new T.Color(hex).multiplyScalar(0.62).getHex()); g.name = 'Overcoat';
  for (const [geo, mat] of [[s.body, m], ...s.sleeves.map((q) => [q, m]), ...s.lapels.map((q) => [q, k]), ...s.buttons.map((q) => [q, mats().black])]) { const o = new T.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; g.add(o); } return g;
}

let stand;
/** A bentwood stand: a turned post on four curled feet, with hooks round the top. */
export function coatStand() {
  if (!stand) {
    const y = new Yard(); y.turn('wood', [[0.001, 0.12], [0.034, 0.13], [0.04, 0.2], [0.026, 0.27], [0.023, 0.9], [0.032, 0.95], [0.023, 1], [0.021, 1.72], [0.034, 1.76], [0.022, 1.81], [0.03, 1.87], [0.001, 1.91]], V(0, 0, 0), 'y', 20);
    const bent = (pts, a, r) => { const q = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), a), c = new T.CatmullRomCurve3(pts.map(([x, h]) => V(x, h, 0).applyQuaternion(q))); y.put('wood', new T.TubeGeometry(c, 20, r, 8)); };
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; bent([[0.02, 0.34], [0.09, 0.22], [0.2, 0.13], [0.29, 0.03], [0.33, 0.016], [0.32, 0.05]], a, 0.014); bent([[0.015, 1.62], [0.07, 1.6], [0.13, 1.66], [0.14, 1.74], [0.115, 1.76]], a + 0.5, 0.0095); bent([[0.012, 1.78], [0.07, 1.79], [0.12, 1.87], [0.1, 1.92]], a, 0.0095); }
    stand = y.group('Coat stand');
  }
  return stand.clone();
}

/** What the level's plainer furniture is swapped for. Each is made once and stood wherever the level has one. */
const kit = {};
function palm() {
  const y = new Yard(), at = new T.Matrix4(); y.turn('pot', [[0.001, 0], [0.17, 0], [0.18, 0.02], [0.235, 0.36], [0.27, 0.38], [0.275, 0.45], [0.24, 0.455], [0.22, 0.4], [0.001, 0.4]], V(0, 0, 0), 'y', 28).turn('soil', [[0.2, 0], [0.12, 0.02], [0.001, 0.03]].reverse(), V(0, 0.4, 0), 'y', 20);
  const trunk = [[0, 0.4, 0], [0.03, 0.7, 0.01], [0.01, 1, -0.01], [0.02, 1.22, 0]].map((p) => V(...p)); y.put('husk', new T.TubeGeometry(new T.CatmullRomCurve3(trunk), 14, 0.042, 9)); for (let i = 0; i < 9; i++) y.turn('husk', [[0.038, -0.025], [0.056, 0.015], [0.04, 0.03]], V(0.018 + 0.01 * Math.sin(i), 0.46 + i * 0.085, 0), 'y', 9);
  for (let i = 0; i < 15; i++) {
    const a = i * 2.39996, up = 0.55 - (i / 15) * 0.42, len = 0.62 + 0.2 * Math.sin(i * 5.1), q = (t) => { const r = t * len, h = 1.22 + up * Math.sin(Math.min(1, t * 1.05) * 1.9) - t * t * (0.38 + i * 0.012); return V(0.02 + Math.cos(a) * r, h, Math.sin(a) * r); }, side = V(-Math.sin(a), 0, Math.cos(a)), P = [], ix = [];
    y.put('stem', new T.TubeGeometry(new T.CatmullRomCurve3([0, 0.33, 0.66, 1].map(q)), 10, 0.006, 5));
    for (let k = 3; k < 17; k++) { const t = k / 17, c = q(t), d = q(t + 0.03).sub(c).normalize(), l = 0.25 * Math.sin(Math.PI * Math.min(0.97, t * 0.82 + 0.16)); for (const s of [-1, 1]) { const n = P.length / 3, tip = c.clone().addScaledVector(side, s * l).addScaledVector(d, l * 0.62).add(V(0, -l * 0.3, 0)), mid = c.clone().lerp(tip, 0.45).add(V(0, l * 0.09, 0)), w = d.clone().multiplyScalar(0.0135); for (const v of [c, mid.clone().sub(w), mid.clone().add(w), tip]) P.push(v.x, v.y, v.z); ix.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); const flat = g.toNonIndexed(); flat.computeVertexNormals(); y.put('frond', flat, at.clone());
  }
  return y.group('Potted palm');
}
/** Plates in a pile, cups on their saucers, a pot and a covered dish: all china, all turned. */
function dishes(xs, h, z) {
  const y = new Yard(), plate = (x, k, r = 0.1) => { for (let i = 0; i < k; i++) y.turn('china', [[0.001, 0], [r * 0.55, 0], [r * 0.62, 0.006], [r, 0.014], [r * 0.99, 0.018], [r * 0.6, 0.01], [0.001, 0.008]], V(x, h + i * 0.009, z), 'y', 28); };
  const cup = (x, dz) => { y.turn('china', [[0.001, 0], [0.04, 0], [0.066, 0.01], [0.064, 0.013], [0.001, 0.008]], V(x, h, z + dz), 'y', 24).turn('china', [[0.001, 0.008], [0.02, 0.008], [0.024, 0.016], [0.04, 0.045], [0.043, 0.062], [0.039, 0.062], [0.034, 0.04], [0.001, 0.02]], V(x, h, z + dz), 'y', 24); y.put('china', new T.TorusGeometry(0.014, 0.0035, 6, 16), new T.Matrix4().makeTranslation(x + 0.05, h + 0.042, z + dz)); };
  const pot = (x) => { y.turn('china', [[0.001, 0], [0.045, 0], [0.05, 0.012], [0.082, 0.055], [0.084, 0.085], [0.05, 0.135], [0.042, 0.14], [0.044, 0.146], [0.03, 0.162], [0.006, 0.17], [0.012, 0.182], [0.001, 0.19]], V(x, h, z), 'y', 28); y.put('china', new T.TorusGeometry(0.042, 0.007, 8, 20), new T.Matrix4().makeTranslation(x - 0.09, h + 0.085, z)); y.rod('china', V(x + 0.07, h + 0.06, z), V(x + 0.135, h + 0.135, z), 0.014, 10, 0.008); };
  const dish = (x) => y.turn('china', [[0.001, 0], [0.05, 0], [0.04, 0.015], [0.09, 0.05], [0.1, 0.075], [0.104, 0.08], [0.085, 0.1], [0.04, 0.122], [0.008, 0.126], [0.014, 0.142], [0.001, 0.15]], V(x, h, z), 'y', 28);
  xs.forEach((x, i) => [() => plate(x, 9), () => { cup(x - 0.03, 0.05); cup(x + 0.05, -0.06); }, () => pot(x), () => plate(x, 4, 0.085), () => cup(x, 0), () => dish(x), () => plate(x, 6)][i % 7]()); return y.group('China');
}
/** An oil lamp for a desk: a brass foot and font, a chimney, and a shade the light comes through. */
function deskLamp() {
  return new Yard().turn('brass', [[0.001, 0], [0.085, 0], [0.09, 0.012], [0.05, 0.03], [0.02, 0.06], [0.018, 0.13], [0.03, 0.15], [0.065, 0.18], [0.068, 0.21], [0.03, 0.235], [0.028, 0.255], [0.001, 0.255]], V(0, 0, 0), 'y', 32).turn('bulb', [[0.001, 0.255], [0.012, 0.265], [0.016, 0.29], [0.008, 0.32], [0.001, 0.34]], V(0, 0, 0), 'y', 12)
    .turn('pane', [[0.026, 0.25], [0.036, 0.29], [0.024, 0.35], [0.022, 0.47]], V(0, 0, 0), 'y', 24).turn('shade', [[0.17, 0.27], [0.165, 0.3], [0.12, 0.38], [0.055, 0.42], [0.05, 0.425]], V(0, 0, 0), 'y', 36).ring('brass', 0.17, 0.004, V(0, 0.27, 0), 'y', 40).group('Desk lamp');
}
export const SWAP = { 'desk lamp': { all: true, make: deskLamp }, palm: { all: true, z: -0.7, make: palm } };
/** That many of one thing, each where the level put it. */
export function stood(name, list) { const g = kit[name] ??= SWAP[name].make(); return g.children.map((m) => { const o = new T.InstancedMesh(m.geometry, m.material, list.length); list.forEach((M, i) => o.setMatrixAt(i, M)); o.name = m.name; o.castShadow = o.receiveShadow = true; o.computeBoundingSphere?.(); return o; }); }

/** A strong-room door: riveted plates, a wheel, a dial and bolts as thick as a wrist. The hinge is at x = 0. */
export function ironLeaf(w, h) {
  const y = new Yard(); y.box('gun', 0, w, 0, h, -0.09, 0.09);
  for (const s of [-1, 1]) { const z = s * 0.09, b = (x0, x1, y0, y1, d) => y.box('plate', x0, x1, y0, y1, Math.min(z, z + s * d), Math.max(z, z + s * d)); b(0.02, 0.16, 0.02, h - 0.02, 0.022); b(w - 0.16, w - 0.02, 0.02, h - 0.02, 0.022); for (const v of [0.02, h * 0.36, h * 0.68, h - 0.16]) b(0.02, w - 0.02, v, v + 0.14, 0.022); for (let i = 0; i <= 13; i++) { const v = 0.09 + (h - 0.18) * i / 13; for (const x of [0.09, w - 0.09]) y.turn('gun', [[0.016, 0], [0.013, 0.008], [0.001, 0.012]], V(x, v, z + s * 0.022), 'z', 10); } }
  const cx = w * 0.55, cy = h * 0.53, z = 0.115; y.turn('brass', [[0.001, 0], [0.09, 0], [0.09, 0.02], [0.05, 0.05], [0.001, 0.055]], V(cx + 0.16, cy + 0.27, z - 0.02), 'z', 28); y.ring('gun', 0.17, 0.014, V(cx, cy, z + 0.06), 'z', 40).turn('gun', [[0.001, 0], [0.04, 0], [0.034, 0.08], [0.001, 0.09]], V(cx, cy, z - 0.02), 'z', 20); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; y.rod('gun', V(cx, cy, z + 0.05), V(cx + Math.cos(a) * 0.21, cy + Math.sin(a) * 0.21, z + 0.06), 0.011, 8); }
  for (const v of [0.4, h * 0.5, h - 0.4]) y.rod('gun', V(w - 0.02, v, 0), V(w + 0.03, v, 0), 0.032, 14);
  return y.group('Strong-room door');
}

/** Brown paper and string, about as long as a hand. */
export function parcel() {
  const g = new T.Group(), s = new T.Shape(), a = 0.085, b = 0.055, r = 0.012; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
  const geo = new T.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3 }); geo.translate(0, 0, -0.035); g.add(new T.Mesh(geo, cloth(0x8a6238)));
  for (const [x, y, z] of [[0.012, 0.13, 0.092], [0.192, 0.012, 0.092]]) for (const k of [-1, 1]) { const m = new T.Mesh(new T.CapsuleGeometry(0.0022, x > y ? x : y, 3, 6), cloth(0xd8c9a0)); if (x > y) m.rotation.z = Math.PI / 2; m.position.z = k * 0.045; g.add(m); }
  for (const k of [-1, 1]) { const m = new T.Mesh(new T.TorusGeometry(0.018, 0.0022, 6, 18), cloth(0xd8c9a0)); m.scale.y = 0.6; m.position.set(k * 0.018, 0, 0.049); m.rotation.z = k * 0.5; g.add(m); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.name = 'Parcel'; return g;
}

/** The prize watch of the Geneva makers: a gold hunter on a velvet easel, under a glass bell that can be lifted off it. */
export function prizeWatch() {
  const g = new T.Group(), foot = new Yard().turn('wood', [[0.001, 0], [0.125, 0], [0.13, 0.012], [0.115, 0.03], [0.001, 0.032]], V(0, 0, 0), 'y', 40).rod('velvet', V(0, 0.03, -0.012), V(0, 0.115, -0.03), 0.018, 14, 0.03).group('Watch easel'); g.name = 'Prize watch';
  const y = new Yard(); y.turn('brass', [[0.001, -0.009], [0.028, -0.008], [0.036, -0.003], [0.0375, 0.002], [0.034, 0.007], [0.031, 0.0085]], V(0, 0, 0), 'z', 48).turn('china', [[0.0312, 0], [0.001, 0.0008]], V(0, 0, 0.0082), 'z', 40).turn('brass', [[0.001, -0.002], [0.005, -0.002], [0.006, 0.008], [0.001, 0.01]], V(0, 0.041, 0), 'y', 14).ring('brass', 0.011, 0.0018, V(0, 0.056, 0), 'z', 28);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = 0.026; y.rod('black', V(Math.sin(a) * r, Math.cos(a) * r, 0.0092), V(Math.sin(a) * (r - (i % 3 ? 0.003 : 0.006)), Math.cos(a) * (r - (i % 3 ? 0.003 : 0.006)), 0.0092), 0.0006, 5); } y.rod('black', V(0, 0, 0.0096), V(-0.012, 0.009, 0.0096), 0.0009, 5).rod('black', V(0, 0, 0.0098), V(0.004, 0.022, 0.0098), 0.0007, 5);
  const watch = y.group('Hunter watch'); watch.scale.setScalar(1.55); watch.position.set(0, 0.105, 0.012); watch.rotation.x = -0.3;
  const bell = new Yard().turn('pane', [[0.112, 0], [0.112, 0.13], [0.1, 0.18], [0.07, 0.22], [0.03, 0.238], [0.001, 0.24]], V(0, 0, 0), 'y', 40).ring('brass', 0.112, 0.004, V(0, 0.003, 0), 'y', 44).turn('brass', [[0.001, 0.238], [0.012, 0.24], [0.006, 0.25], [0.014, 0.262], [0.001, 0.274]], V(0, 0, 0), 'y', 18).group('Glass bell'); bell.position.y = 0.03;
  g.add(foot, watch, bell); g.userData = { watch, bell, open(on) { bell.position.set(on ? 0.3 : 0, on ? 0.002 : 0.03, on ? 0.05 : 0); } }; return g;
}
/** Ada Voss's machine: a mahogany case with brass corners, two coils, a switch and one lamp. */
export function lightBox() {
  const y = new Yard(), w = 0.23, h = 0.24, d = 0.14; y.box('wood', -w, w, 0.02, h, -d, d).box('wood', -w - 0.012, w + 0.012, 0, 0.022, -d - 0.012, d + 0.012).box('wood', -w - 0.008, w + 0.008, h, h + 0.014, -d - 0.008, d + 0.008);
  for (const a of [-1, 1]) for (const b of [-1, 1]) y.box('brass', a * w - 0.012, a * w + 0.012, 0.024, 0.07, b * d - 0.012, b * d + 0.012).box('brass', a * w - 0.012, a * w + 0.012, h - 0.05, h - 0.002, b * d - 0.012, b * d + 0.012);
  for (const x of [-0.13, 0.13]) { y.rod('black', V(x, h + 0.014, 0), V(x, h + 0.125, 0), 0.03, 20); for (let i = 0; i < 9; i++) y.ring('brass', 0.032, 0.0045, V(x, h + 0.026 + i * 0.011, 0), 'y', 28); y.turn('brass', [[0.001, 0], [0.014, 0.002], [0.016, 0.014], [0.001, 0.03]], V(x, h + 0.125, 0), 'y', 16); }
  y.turn('brass', [[0.001, 0], [0.034, 0], [0.034, 0.012], [0.02, 0.022], [0.019, 0.05], [0.001, 0.05]], V(0, h + 0.014, 0), 'y', 26).turn('china', [[0.001, 0], [0.04, 0], [0.04, 0.01], [0.001, 0.011]], V(0.03, 0.13, d), 'z', 28).rod('brass', V(0.03, 0.13, d + 0.01), V(0.03, 0.165, d + 0.035), 0.005, 10).ring('brass', 0.03, 0.005, V(-0.11, 0.13, d + 0.002), 'z', 28).turn('china', [[0.028, 0], [0.001, 0.001]], V(-0.11, 0.13, d + 0.002), 'z', 28);
  const g = new T.Group(), box = y.group('Machine case'), glass = new Yard().turn('bulb', [[0.001, 0], [0.014, 0.004], [0.016, 0.02], [0.036, 0.055], [0.037, 0.075], [0.022, 0.105], [0.006, 0.118], [0.001, 0.12]], V(0, h + 0.064, 0), 'y', 28).group('Machine lamp'); g.name = 'Bottled lightning';
  const lamp = glass.children[0]; lamp.material = lamp.material.clone(); lamp.castShadow = false; g.add(box, glass); g.userData.lit = (k) => { lamp.material.emissiveIntensity = 0.05 + 7 * k; }; g.userData.lit(0); return g;
}
/** Mrs Whitcomb's case: red leather, brass corners, half under the straw. */
export function jewelCase() {
  const y = new Yard(), w = 0.13, d = 0.085; y.box('velvet', -w, w, 0.004, 0.07, -d, d).box('velvet', -w + 0.004, w - 0.004, 0.074, 0.1, -d + 0.004, d - 0.004).box('brass', -w - 0.002, w + 0.002, 0.069, 0.075, -d - 0.002, d + 0.002);
  for (const a of [-1, 1]) for (const b of [-1, 1]) y.box('brass', a * w - 0.014, a * w + 0.014, 0.002, 0.03, b * d - 0.014, b * d + 0.014); y.turn('brass', [[0.001, 0], [0.014, 0], [0.014, 0.006], [0.001, 0.008]], V(0, 0.06, d), 'z', 20).ring('brass', 0.022, 0.004, V(0, 0.112, 0), 'z', 24);
  const g = y.group('Jewel case'); g.rotation.x = -0.12; return g;
}
/** What a spoon leaves behind it: crumbs and broken pieces of cheddar, heaped against the tub. */
export function cheeseCrumbs() {
  const g = new T.Group(), geo = new T.DodecahedronGeometry(1, 1), p = geo.attributes.position, h = (n) => { const s = Math.sin(n * 91.7) * 43758.5; return s - Math.floor(s); }; g.name = 'Cheese crumbs';
  for (let i = 0; i < p.count; i++) { const k = 0.72 + 0.42 * h(Math.round(p.getX(i) * 50) * 3 + Math.round(p.getY(i) * 50) * 7 + Math.round(p.getZ(i) * 50) * 13); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } geo.computeVertexNormals();
  const n = 150, o = new T.InstancedMesh(geo, cloth(0xc69a4e), n), M = new T.Matrix4(), q = new T.Quaternion(), c = new T.Color();
  for (let i = 0; i < n; i++) { const a = h(i) * 6.283, r = 0.52 * Math.pow(h(i + 200), 0.8), s = 0.008 + 0.034 * Math.pow(h(i + 400), 3); q.setFromEuler(new T.Euler(h(i + 1) * 6, h(i + 2) * 6, h(i + 3) * 6)); M.compose(new T.Vector3(Math.cos(a) * r * 1.5, s * 0.6 + 0.05 * Math.max(0, 1 - r / 0.3) * h(i + 5), Math.sin(a) * r * 0.42), q, new T.Vector3(s * 1.2, s, s)); o.setMatrixAt(i, M); o.setColorAt(i, c.setHSL(0.105, 0.55, 0.5 + 0.16 * h(i + 9))); }
  o.castShadow = o.receiveShadow = true; g.add(o); return g;
}
