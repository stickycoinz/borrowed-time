import { THREE as T } from './three.js?v=20261223-wheel1';
import { welded } from './Kit.js?v=20261223-wheel1';
import { fairMaterial } from './FairLook.js?v=20261223-wheel1';

/**
 * What carries you away from the Fair: the lake steamer lying across the end of the pier, the evening train at its
 * platform and the hansoms on Cottage Grove Avenue. Each is a group of its own, because each of them leaves (FairNight.js).
 */
const V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0), I = new T.Quaternion();
const paint = (name, color, rough = 0.5, more = {}) => { const m = new T.MeshStandardMaterial({ color, roughness: rough, metalness: 0, envMapIntensity: 0.9, ...more }); m.name = name; return m; };
let made;
export const mats = () => (made ??= {
  white: paint('ship white', 0xd9d4c6, 0.45), boot: paint('boot top', 0x3a1712, 0.6), buff: paint('funnel buff', 0xb98a45, 0.5), black: paint('japan black', 0x101114, 0.35), green: paint('coach green', 0x1c2b22, 0.32), maroon: paint('cab lacquer', 0x33100f, 0.25),
  bay: paint('bay horse', 0x33190e, 0.62), lit: paint('lit window', 0x3a2a14, 0.4, { emissive: new T.Color(1, 0.66, 0.3), emissiveIntensity: 0.95 }), lamp: paint('oil lamp', 0x40301a, 0.4, { emissive: new T.Color(1, 0.62, 0.24), emissiveIntensity: 3.4 }),
  pane: Object.assign(paint('carriage glass', 0x9fb2bd, 0.12), { transparent: true, opacity: 0.09, depthWrite: false }), china: paint('glazed china', 0xe6e2d6, 0.18), pot: paint('terracotta', 0x8a4a2e, 0.85), soil: paint('soil', 0x1e150e, 1), husk: paint('palm husk', 0x4a3524, 0.95), stem: paint('palm stem', 0x44602c, 0.7), frond: Object.assign(paint('palm leaf', 0x2f5226, 0.6), { side: T.DoubleSide }), shade: Object.assign(paint('milk glass', 0xd8c79a, 0.35, { emissive: new T.Color(1, 0.62, 0.28), emissiveIntensity: 0.75 }), { side: T.DoubleSide }), silk: paint('red silk', 0x7a221c, 0.55), glow: paint('lamplit lacquer', 0x5a2a18, 0.5, { emissive: new T.Color(1, 0.5, 0.2), emissiveIntensity: 0.09 }), velvet: paint('lamplit velvet', 0x5a1f1c, 0.9, { emissive: new T.Color(1, 0.4, 0.2), emissiveIntensity: 0.1 }), panel: paint('wheel lacquer', 0x3d100d, 0.3, { emissive: new T.Color(0.9, 0.2, 0.1), emissiveIntensity: 0.018 }), gun: paint('gunmetal', 0x4a4f57, 0.42), plate: paint('strap iron', 0x2b2f36, 0.5), bulb: paint('electric bulb', 0x40301a, 0.4, { emissive: new T.Color(1, 0.78, 0.45), emissiveIntensity: 5 }),
  wood: fairMaterial({ name: 'dark_wood' }), deck: fairMaterial(paint('oak', 0x8a6a44)), brass: fairMaterial(paint('brass', 0xb88c40)), steel: fairMaterial(paint('steel', 0x5a5e66)), canvas: fairMaterial(paint('canvas', 0xcabf9f)), glass: fairMaterial({ name: 'glass' }), leather: paint('leather', 0x17110d, 0.5),
});
/** Shapes gathered by what they are made of, then welded: one mesh for each material. */
export class Yard {
  constructor() { this.bits = {}; }
  put(mat, geo, m = new T.Matrix4()) { const g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute('uv'); (this.bits[mat] ??= []).push({ geo: g, list: [m] }); return this; }
  box(mat, x0, x1, y0, y1, z0, z1) { return this.put(mat, new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), new T.Matrix4().makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); }
  rod(mat, a, b, r, n = 8, r2 = r) { const d = b.clone().sub(a), l = d.length(); return this.put(mat, new T.CylinderGeometry(r2, r, l, n), new T.Matrix4().compose(a.clone().addScaledVector(d, 0.5), new T.Quaternion().setFromUnitVectors(UP, d.normalize()), V(1, 1, 1))); }
  turn(mat, pts, at, axis = 'y', n = 28) { const g = new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), n); return this.put(mat, g, new T.Matrix4().compose(at, axis === 'z' ? new T.Quaternion().setFromUnitVectors(UP, V(0, 0, 1)) : axis === 'x' ? new T.Quaternion().setFromUnitVectors(UP, V(1, 0, 0)) : I, V(1, 1, 1))); }
  ring(mat, r, tube, at, axis = 'x', arc = 40) { return this.put(mat, new T.TorusGeometry(r, tube, 8, arc), new T.Matrix4().compose(at, axis === 'x' ? new T.Quaternion().setFromAxisAngle(UP, Math.PI / 2) : axis === 'y' ? new T.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2) : I, V(1, 1, 1))); }
  /** A spoked wheel turning about x. */
  wheel(mat, tyre, x, y, z, r, spokes, tube = 0.035) { this.ring(tyre, r, tube * 1.15, V(x, y, z)); this.ring(mat, r - tube * 1.7, tube, V(x, y, z)); this.turn(mat, [[0.001, -0.09], [r * 0.12 + 0.02, -0.08], [r * 0.14 + 0.03, 0], [r * 0.12 + 0.02, 0.08], [0.001, 0.09]], V(x, y, z), 'x', 14); for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2; this.rod(mat, V(x, y, z), V(x, y + Math.cos(a) * (r - tube), z + Math.sin(a) * (r - tube)), tube * 0.6, 6, tube * 0.42); } return this; }
  group(name) { const g = new T.Group(), m = mats(); g.name = name; for (const k in this.bits) { const o = new T.Mesh(welded(this.bits[k]), m[k]); o.name = name + ' · ' + k; o.receiveShadow = !m[k].transparent; o.castShadow = !m[k].transparent; g.add(o); } return g; }
}

// ---- the lake steamer -------------------------------------------------------------------------------------------
/** Lies along z, bow to the north; her side to the pier is x = -beam. */
function steamer() {
  const y = new Yard(), L0 = -23, L1 = 23, N = 46, beam = 4.1, half = (t) => beam * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t < 0.5 ? (0.5 - t) * 2 : (t - 0.5) * 2), t < 0.5 ? 3.4 : 4.6)), 0.62), sheer = (t) => 2.5 + 1.1 * Math.pow(Math.abs(t - 0.52) * 2, 2.4) * (t < 0.5 ? 1.25 : 0.7);
  const skin = (yOf, wOf, m) => { const P = [], ix = []; for (let i = 0; i <= N; i++) { const t = i / N, z = L0 + (L1 - L0) * t; for (const s of [-1, 1]) for (const e of [0, 1]) P.push(s * half(t) * wOf(e, t), yOf(e, t), z + (t < 0.06 ? -e * 0.7 : 0)); } for (let i = 0; i < N; i++) { const a = i * 4, b = a + 4; ix.push(a, a + 1, b, a + 1, b + 1, b, a + 2, b + 2, a + 3, a + 3, b + 2, b + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); y.put(m, g); };
  skin((e) => (e ? -0.1 : -1.4), (e) => (e ? 0.93 : 0.72), 'boot'); skin((e, t) => (e ? sheer(t) - 0.42 : -0.1), (e) => (e ? 1 : 0.93), 'white'); skin((e, t) => sheer(t) - 0.42 + e * 0.14, () => 1.012, 'brass'); skin((e, t) => sheer(t) - 0.28 + e * 0.28, () => 1, 'white');
  const deck = (at, z0, z1, m, over = 0) => { const s = new T.Shape(), n = 30; for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, w = half((z - L0) / (L1 - L0)) + over; i ? s.lineTo(w, z) : s.moveTo(w, z); } for (let i = n; i >= 0; i--) { const z = z0 + (z1 - z0) * i / n; s.lineTo(-half((z - L0) / (L1 - L0)) - over, z); } const g = new T.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }); g.rotateX(Math.PI / 2); y.put(m, g, new T.Matrix4().makeTranslation(0, at, 0)); };
  deck(2.05, -21.5, 22, 'deck'); deck(4.75, -15, 20.4, 'white', 0.16); deck(4.8, -15, 20.4, 'deck', 0.1); deck(7.3, -9.5, 15.5, 'white', 0.1);
  /** A house of panels: posts, a sill, a head, and a lit window in every bay. */
  const house = (w, y0, y1, z0, z1, bay) => {
    y.box('white', -w, w, y0, y0 + 0.95, z0, z1).box('white', -w, w, y1 - 0.42, y1, z0, z1).box('lit', -w + 0.09, w - 0.09, y0 + 0.9, y1 - 0.4, z0 + 0.09, z1 - 0.09);
    const n = Math.round((z1 - z0) / bay); for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, d = i === 0 || i === n ? 0.2 : i % 4 ? 0.13 : 0.26; for (const s of [-1, 1]) y.box('white', s * w - 0.07, s * w + 0.07, y0, y1, z - d, z + d); }
    const k = Math.round(2 * w / bay); for (let i = 0; i <= k; i++) { const x = -w + 2 * w * i / k; for (const z of [z0, z1]) y.box('white', x - 0.13, x + 0.13, y0, y1, z - 0.07, z + 0.07); }
    for (const s of [-1, 1]) y.box('wood', s * w - 0.1, s * w + 0.1, y0 + 0.93, y0 + 1, z0 - 0.05, z1 + 0.05);
  };
  house(2.65, 2.05, 4.7, -13, 18, 1.15); house(1.95, 4.8, 7.25, -8, 13.5, 1.15); house(1.5, 7.35, 9.45, -8.4, -5.6, 0.8); y.box('white', -1.8, 1.8, 9.45, 9.55, -8.8, -5.3);
  // Rails: three wires and a wooden top, following her side.
  const rail = (at, z0, z1, over, gap) => { const n = Math.round((z1 - z0) / 1.15), P = (i, s, h) => { const z = z0 + (z1 - z0) * i / n; return V(s * (half((z - L0) / (L1 - L0)) + over), at + h, z); }; for (const s of [-1, 1]) for (let i = 0; i <= n; i++) { const a = P(i, s, 0), hole = gap && s < 0 && a.z > -13.6 && a.z < -10; y.rod('white', a, P(i, s, 1.02), 0.022, 6); if (i < n && !hole) { for (const h of [0.35, 0.68]) y.rod('white', P(i, s, h), P(i + 1, s, h), 0.012, 5); y.rod('wood', P(i, s, 1.03), P(i + 1, s, 1.03), 0.032, 6); } } };
  rail(4.8, -15, 20.4, 0, false); rail(2.45, -21.4, -13.8, -0.06, false);
  for (let i = 0; i <= 15; i++) { const z = -14.2 + i * 2.25; for (const s of [-1, 1]) { const w = half((z - L0) / (L1 - L0)) - 0.12; y.rod('white', V(s * w, 2.2, z), V(s * w, 4.75, z), 0.045, 8); if (i % 2) { y.turn('lamp', [[0.001, -0.12], [0.07, -0.09], [0.085, 0], [0.05, 0.1], [0.001, 0.12]], V(s * (w - 0.1), 4.3, z), 'y', 12); y.turn('brass', [[0.09, 0.1], [0.05, 0.15], [0.02, 0.24], [0.001, 0.25]], V(s * (w - 0.1), 4.3, z), 'y', 12); } } }
  for (const [z, r] of [[0, 0.78], [6.4, 0.78]]) { const g = new T.LatheGeometry([[r * 1.12, 0], [r * 1.12, 0.3], [r, 0.42], [r, 5.6]].map(([a, b]) => new T.Vector2(a, b)), 36), k = new T.LatheGeometry([[r, 5.6], [r, 6.7], [r * 1.07, 6.72], [r * 1.07, 6.86], [r * 0.9, 6.86], [r * 0.9, 6]].map(([a, b]) => new T.Vector2(a, b)), 36), m = new T.Matrix4().compose(V(0, 7.25, z), new T.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.09), V(1, 1, 1)); y.put('buff', g, m).put('black', k, m); for (const s of [-1, 1]) for (const dz of [-2.2, 2.4]) y.rod('steel', V(s * 0.6, 12.6, z + 0.5), V(s * 2.2, 7.3, z + dz), 0.014, 4); }
  y.rod('wood', V(0, 4.7, -11.5), V(0, 15.5, -11), 0.13, 12, 0.06); y.rod('wood', V(0, 4.7, 17), V(0, 14, 17.5), 0.12, 12, 0.055); y.rod('steel', V(0, 15.2, -11), V(0, 13.8, 17.4), 0.012, 4); y.rod('steel', V(0, 15.2, -11), V(0, 3.4, -23), 0.012, 4);
  for (const s of [-1, 1]) for (const z of [8.8, 13]) {   // a boat on each quarter, under canvas
    const g = new T.SphereGeometry(1, 24, 12); g.scale(0.62, 0.5, 1.95); y.put('white', g, new T.Matrix4().makeTranslation(s * 2.75, 8, z)); const c = new T.SphereGeometry(1, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(0.64, 0.3, 1.98); y.put('canvas', c, new T.Matrix4().makeTranslation(s * 2.75, 8.06, z)); for (const d of [-1.2, 1.2]) { y.rod('white', V(s * 2.1, 7.35, z + d), V(s * 2.2, 9.1, z + d), 0.05, 8); y.rod('white', V(s * 2.2, 9.1, z + d), V(s * 2.8, 9.3, z + d), 0.045, 8); y.rod('canvas', V(s * 2.8, 9.3, z + d), V(s * 2.76, 8.3, z + d), 0.015, 5); }
  }
  // The gangway comes over the pier rail. She lies with it opposite the middle of the pier.
  const gz = -12, a = V(-9.4, 0.05, gz), b = V(-half((gz - L0) / (L1 - L0)) + 0.25, 2.62, gz), d = b.clone().sub(a), tilt = new T.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.atan2(d.y, d.x));
  y.put('deck', new T.BoxGeometry(d.length(), 0.07, 1.5), new T.Matrix4().compose(a.clone().addScaledVector(d, 0.5), tilt, V(1, 1, 1))); for (let i = 1; i < 14; i++) y.put('wood', new T.BoxGeometry(0.05, 0.05, 1.4), new T.Matrix4().compose(a.clone().addScaledVector(d, i / 14).add(V(0, 0.05, 0)), tilt, V(1, 1, 1)));
  for (const s of [-1, 1]) { for (let i = 0; i <= 5; i++) { const p = a.clone().addScaledVector(d, i / 5).add(V(0, 0, s * 0.72)); y.rod('white', p, p.clone().add(V(0, 1.05, 0)), 0.028, 8); } y.rod('wood', a.clone().add(V(0, 1.05, s * 0.72)), b.clone().add(V(0, 1.05, s * 0.72)), 0.032, 8); const p = a.clone().add(V(0, 1.18, s * 0.72)); y.turn('lamp', [[0.001, -0.11], [0.065, -0.08], [0.08, 0], [0.05, 0.1], [0.001, 0.11]], p, 'y', 12).turn('brass', [[0.09, 0.09], [0.05, 0.14], [0.012, 0.24], [0.001, 0.24]], p, 'y', 12); }
  const g = y.group('Lake steamer'); g.position.set(106, 0, 12); return g;
}

// ---- the evening train --------------------------------------------------------------------------------------------
function coach(y, z0) {
  const z1 = z0 + 11.6, w = 1.42, f = 0.95, top = 3.3;
  y.box('green', -w, w, f, f + 0.95, z0 + 0.9, z1 - 0.9).box('green', -w, w, 2.72, top, z0 + 0.9, z1 - 0.9).box('lit', -w + 0.08, w - 0.08, f + 0.9, 2.75, z0 + 1, z1 - 1).box('brass', -w - 0.012, w + 0.012, f + 0.84, f + 0.88, z0 + 0.9, z1 - 0.9).box('brass', -w - 0.012, w + 0.012, 2.86, 2.9, z0 + 0.9, z1 - 0.9).box('black', -w - 0.02, w + 0.02, f - 0.18, f, z0, z1);
  const n = 11; for (let i = 0; i <= n; i++) { const z = z0 + 0.9 + (z1 - z0 - 1.8) * i / n; for (const s of [-1, 1]) y.box('green', s * w - 0.05, s * w + 0.05, f, top, z - (i % n ? 0.11 : 0.22), z + (i % n ? 0.11 : 0.22)); }
  for (const s of [-1, 1]) y.box('wood', s * w - 0.06, s * w + 0.06, f + 0.88, f + 0.95, z0 + 0.9, z1 - 0.9);
  // The roof: a low arch with a lantern along the top, its little lights lit.
  const arch = (r, h, m, a, b, base) => { const s = new T.Shape(); s.moveTo(-r, 0); for (let i = 0; i <= 18; i++) { const t = Math.PI * (1 - i / 18); s.lineTo(Math.cos(t) * r, Math.sin(t) * h); } s.lineTo(r, 0); const g = new T.ExtrudeGeometry(s, { depth: b - a, bevelEnabled: false }); y.put(m, g, new T.Matrix4().makeTranslation(0, base, a)); };
  arch(w + 0.12, 0.3, 'black', z0 - 0.05, z1 + 0.05, top); y.box('lit', -0.6, 0.6, top + 0.24, top + 0.5, z0 + 1.3, z1 - 1.3); for (let i = 0; i <= 14; i++) { const z = z0 + 1.2 + (z1 - z0 - 2.4) * i / 14; y.box('green', -0.64, 0.64, top + 0.2, top + 0.52, z - 0.07, z + 0.07); } arch(0.78, 0.17, 'black', z0 + 0.9, z1 - 0.9, top + 0.5);
  for (const e of [z0 + 0.12, z1 - 0.12]) for (const s of [-1, 1]) { y.rod('brass', V(s * 1.3, f, e), V(s * 1.3, top, e), 0.022, 6); y.rod('brass', V(s * 0.45, f, e), V(s * 0.45, f + 1, e), 0.02, 6); y.rod('brass', V(s * 0.45, f + 1, e), V(s * 1.3, f + 1, e), 0.022, 6); for (const h of [0.25, 0.6]) y.box('black', s * w - 0.28, s * w + 0.1, f - h - 0.04, f - h, Math.min(e, e + (e < z0 + 1 ? 0.75 : -0.75)), Math.max(e, e + (e < z0 + 1 ? 0.75 : -0.75))); }
  for (const c of [z0 + 2.2, z1 - 2.2]) { for (const s of [-1, 1]) { y.box('black', s * 0.93 - 0.05, s * 0.93 + 0.05, 0.36, 0.62, c - 1.25, c + 1.25); for (const d of [-0.8, 0.8]) y.turn('steel', [[0.001, -0.05], [0.42, -0.05], [0.42, 0.02], [0.45, 0.02], [0.45, 0.06], [0.001, 0.06]], V(s * 0.74, 0.44, c + d), 'x', 28); } }
}
/** Stands along z with her engine to the south (+z), the way she will leave. */
function train() {
  const y = new Yard(); for (let i = 0; i < 3; i++) coach(y, -23 + i * 12);
  const e = 13.4;   // the tender, then the engine
  y.box('black', -1.3, 1.3, 0.8, 1, e, e + 5).box('green', -1.35, 1.35, 1, 2.35, e + 0.1, e + 4.7).box('brass', -1.37, 1.37, 2.2, 2.26, e + 0.1, e + 4.7); { const g = new T.SphereGeometry(1, 22, 10); g.scale(1.1, 0.55, 1.6); y.put('black', g, new T.Matrix4().makeTranslation(0, 2.3, e + 3)); }
  for (const d of [1, 2, 3.4, 4.3]) for (const s of [-1, 1]) y.turn('steel', [[0.001, -0.05], [0.42, -0.05], [0.42, 0.02], [0.45, 0.02], [0.45, 0.06], [0.001, 0.06]], V(s * 0.74, 0.44, e + d), 'x', 28);
  const c = e + 5.5; y.box('green', -1.4, 1.4, 1.15, 2.1, c, c + 1.9).box('green', -1.4, 1.4, 2.85, 3.2, c, c + 1.9).box('lit', -1.3, 1.3, 2.05, 2.9, c + 0.5, c + 1.75); for (const s of [-1, 1]) for (const z of [c + 0.05, c + 1, c + 1.85]) y.box('green', s * 1.36 - 0.05, s * 1.36 + 0.05, 1.15, 3.2, z - 0.09, z + 0.09); y.box('black', -1.55, 1.55, 3.2, 3.3, c - 0.4, c + 2.1);
  const b = c + 1.9; y.turn('black', [[0.001, 0], [0.86, 0], [0.86, 1.6], [0.76, 2], [0.76, 5.7], [0.8, 5.72], [0.8, 6.5], [0.62, 6.6], [0.001, 6.64]], V(0, 2.02, b), 'z', 36); for (const z of [0.5, 1.6, 2.9, 4.2, 5.7]) y.ring('brass', z < 1.8 ? 0.87 : 0.775, 0.02, V(0, 2.02, b + z), 'z');
  y.turn('black', [[0.24, 0], [0.2, 0.2], [0.2, 0.95], [0.36, 1.35], [0.4, 1.42], [0.34, 1.5], [0.25, 1.42]], V(0, 2.72, b + 6.1)); for (const z of [2.2, 4.1]) y.turn('brass', [[0.36, 0], [0.32, 0.12], [0.32, 0.42], [0.24, 0.62], [0.001, 0.7]], V(0, 2.72, b + z)); y.turn('brass', [[0.001, 0], [0.16, 0.02], [0.13, 0.16], [0.07, 0.24], [0.001, 0.27]], V(0, 2.95, b + 3.2));
  y.box('black', -0.24, 0.24, 2.85, 3.35, b + 6.35, b + 6.8); y.turn('brass', [[0.2, 0], [0.24, 0.1], [0.24, 0.16], [0.2, 0.16]], V(0, 3.1, b + 6.78), 'z'); y.turn('lamp', [[0.001, 0], [0.19, 0], [0.17, 0.05], [0.001, 0.07]], V(0, 3.1, b + 6.86), 'z');
  y.box('black', -0.9, 0.9, 0.95, 1.2, b, b + 7.2).box('boot', -1.25, 1.25, 0.8, 1.05, b + 7.2, b + 7.4); for (let i = 0; i < 9; i++) { const x = -1.1 + i * 0.275; y.rod('boot', V(x, 0.8, b + 7.35), V(x * 0.42, 0.12, b + 8.35), 0.045, 6); }
  for (const s of [-1, 1]) { for (const z of [0.9, 2.9]) { y.wheel('boot', 'steel', s * 0.76, 0.86, b + z, 0.84, 14, 0.05); } y.rod('steel', V(s * 0.92, 0.6, b + 0.9), V(s * 0.92, 0.6, b + 2.9), 0.05, 8); y.rod('steel', V(s * 0.98, 0.6, b + 2.9), V(s * 0.98, 0.82, b + 5.3), 0.04, 8); y.turn('black', [[0.001, 0], [0.27, 0], [0.27, 1.05], [0.001, 1.06]], V(s * 0.95, 0.82, b + 5.2), 'z', 22); y.ring('brass', 0.27, 0.02, V(s * 0.95, 0.82, b + 5.24), 'z'); y.ring('brass', 0.27, 0.02, V(s * 0.95, 0.82, b + 6.2), 'z'); for (const z of [5, 6.3]) y.turn('steel', [[0.001, -0.05], [0.35, -0.05], [0.35, 0.02], [0.38, 0.02], [0.38, 0.06], [0.001, 0.06]], V(s * 0.74, 0.37, b + z), 'x', 24); }
  const g = y.group('Evening train'); g.position.set(-135.9, -0.45, -4); return g;
}

// ---- the hansoms -------------------------------------------------------------------------------------------------
/** One cab and its horse, facing +z; the axle is at the origin. */
function hansom(horse) {
  const y = new Yard(), w = 0.56; for (const s of [-1, 1]) y.wheel('maroon', 'black', s * 0.78, 0.72, 0, 0.7, 14); y.rod('black', V(-0.8, 0.72, 0), V(0.8, 0.72, 0), 0.035, 8);
  // Its side: a curved body with the high back the driver sits behind.
  const side = new T.Shape(); side.moveTo(-0.55, 0.62); side.quadraticCurveTo(0, 0.5, 0.5, 0.6); side.lineTo(0.86, 0.62); side.quadraticCurveTo(0.93, 0.95, 0.72, 1.12); side.lineTo(0.3, 1.2); side.lineTo(0.24, 2.02); side.lineTo(-0.52, 2.06); side.quadraticCurveTo(-0.74, 1.3, -0.55, 0.62);
  const hole = new T.Path(); hole.moveTo(-0.38, 1.36); hole.lineTo(0.14, 1.34); hole.lineTo(0.11, 1.88); hole.lineTo(-0.38, 1.9); hole.closePath(); side.holes.push(hole);
  const turn = new T.Quaternion().setFromAxisAngle(UP, -Math.PI / 2); for (const s of [-1, 1]) y.put('maroon', new T.ExtrudeGeometry(side, { depth: 0.045, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 14 }), new T.Matrix4().compose(V(s * w + 0.022, 0, 0), turn, V(1, 1, 1)));
  y.box('maroon', -w, w, 0.58, 0.64, -0.55, 0.86).box('maroon', -w, w, 0.62, 2.04, -0.64, -0.58).box('leather', -w + 0.03, w - 0.03, 0.95, 1.12, -0.56, -0.02).box('leather', -w + 0.03, w - 0.03, 1.12, 1.62, -0.58, -0.46).box('glass', -w, w, 1.35, 1.9, -0.6, -0.57);
  { const g = new T.CylinderGeometry(1.1, 1.1, 1.2, 28, 1, false, -0.43, 0.86); g.rotateZ(Math.PI / 2); y.put('black', g, new T.Matrix4().compose(V(0, 1.03, -0.14), new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2), V(1, 1, 1))); }
  y.box('black', -w - 0.03, w + 0.03, 2.03, 2.09, -0.62, 0.34).box('maroon', -w, w, 0.62, 1.18, 0.78, 0.83).box('brass', -w, w, 1.17, 1.2, 0.77, 0.84).box('leather', -0.34, 0.34, 1.78, 1.88, -1.12, -0.66).box('black', -0.3, 0.3, 1.18, 1.22, -1.05, -0.7);
  for (const s of [-1, 1]) { y.rod('black', V(s * 0.32, 1.2, -1), V(s * 0.34, 0.75, -0.55), 0.022, 6).rod('black', V(s * 0.32, 1.8, -1.05), V(s * 0.3, 1.2, -0.95), 0.02, 6); y.rod('brass', V(s * 0.34, 1.88, -1.08), V(s * 0.34, 2.16, -1.1), 0.016, 6); y.box('black', s * 0.7 - 0.07, s * 0.7 + 0.07, 1.36, 1.6, 0.18, 0.32).box('lamp', s * 0.7 - 0.05, s * 0.7 + 0.075 * s + 0.05, 1.4, 1.56, 0.2, 0.335); y.turn('brass', [[0.08, 0], [0.03, 0.09], [0.001, 0.1]], V(s * 0.7, 1.6, 0.25)); y.rod('black', V(s * 0.58, 1.45, 0.25), V(s * 0.66, 1.45, 0.25), 0.016, 6);
    const P = [V(s * 0.5, 0.72, 0.5), V(s * 0.46, 0.98, 1.05), V(s * 0.4, 1.12, 1.9), V(s * 0.33, 1.16, 3.05)]; for (let i = 0; i < 3; i++) y.rod('maroon', P[i], P[i + 1], 0.034, 8, 0.03); y.rod('leather', V(s * 0.12, 1.72, 3.3), V(s * 0.1, 2.12, -0.7), 0.009, 4); }
  y.rod('brass', V(-0.34, 2.16, -1.1), V(0.34, 2.16, -1.1), 0.016, 6);
  // The horse, in its collar and saddle.
  y.put('bay', horse, new T.Matrix4().makeTranslation(0, 0, 2.35)); const strap = (at, r, tube, tip, sx = 1, sy = 1) => y.put('leather', new T.TorusGeometry(r, tube, 8, 34), new T.Matrix4().compose(at, new T.Quaternion().setFromAxisAngle(V(1, 0, 0), tip), V(sx, sy, 1)));
  strap(V(0, 1.37, 2.98), 0.26, 0.045, -0.5, 0.86, 1.05); strap(V(0, 1.15, 2.5), 0.335, 0.02, 0, 1, 1.02); strap(V(0, 1.17, 1.85), 0.335, 0.016, 0, 1, 1.04); strap(V(0, 1.7, 3.71), 0.095, 0.011, 0.9); strap(V(0, 1.84, 3.54), 0.118, 0.011, 0.6);
  for (const s of [-1, 1]) y.box('leather', s * 0.1 - 0.008, s * 0.1 + 0.008, 1.76, 1.86, 3.58, 3.7);
  return y;
}
async function horseGeo() {
  const b = await (await fetch('./assets/fair/horse.bin')).arrayBuffer(), h = new DataView(b), n = h.getUint32(0, true), k = h.getUint32(4, true), at = 8 + n * 9, g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(Float32Array.from(new Int16Array(b, 8, n * 3), (v) => v / 15000), 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(new Int8Array(b, 8 + n * 6, n * 3), (v) => v / 127), 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(b, at + at % 2, k), 1)); return g;
}
async function cabs() {
  const y = hansom(await horseGeo()), one = y.group('Hansom'), g = new T.Group(); g.name = 'Hansom cabs';
  for (const [z, h] of [[-57.5, 0], [-51.6, 0.03], [-45.6, -0.02]]) { const c = one.clone(); c.position.set(-253.7, 0, z); c.rotation.y = h; g.add(c); } return g;
}

/** The captive balloon: a silk envelope in gores under its net, a ring, a wicker car and the winch rope down to the ground. */
function balloon() {
  const y = new Yard(), R = 4.6, C = V(-148, 27, -66), N = 24, prof = (t) => { const a = t * Math.PI, r = Math.sin(a) * R; return t < 0.62 ? [r, Math.cos(a) * R] : [0.42 + (Math.sin(0.62 * Math.PI) * R - 0.42) * (1 - (t - 0.62) / 0.38) ** 1.25, Math.cos(0.62 * Math.PI) * R - (t - 0.62) / 0.38 * 4.6]; };
  for (let k = 0; k < 2; k++) for (let i = k; i < N; i += 2) { const g = new T.BufferGeometry(), P = [], ix = [], n = 26, m = 4; for (let u = 0; u <= n; u++) for (let v = 0; v <= m; v++) { const [r, h] = prof(u / n), f = v / m, a = (i + f) / N * Math.PI * 2, b = r * (1 + 0.018 * Math.sin(f * Math.PI)); P.push(Math.cos(a) * b, h, Math.sin(a) * b); } for (let u = 0; u < n; u++) for (let v = 0; v < m; v++) { const q = u * (m + 1) + v; ix.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); y.put(k ? 'canvas' : 'silk', g, new T.Matrix4().makeTranslation(C.x, C.y, C.z)); }
  const at = (a, t, k = 1.02) => { const [r, h] = prof(t); return V(C.x + Math.cos(a) * r * k, C.y + h * 1.004, C.z + Math.sin(a) * r * k); }, car = C.y - 9.4;
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; for (let j = 0; j < 9; j++) y.rod('leather', at(a, 0.02 + j * 0.065), at(a, 0.02 + (j + 1) * 0.065), 0.014, 5); y.rod('leather', at(a, 0.605), V(C.x + Math.cos(a) * 0.75, car + 2.3, C.z + Math.sin(a) * 0.75), 0.014, 5); if (i % 2) y.rod('leather', V(C.x + Math.cos(a) * 0.75, car + 2.3, C.z + Math.sin(a) * 0.75), V(C.x + Math.cos(a) * 0.92, car + 1.05, C.z + Math.sin(a) * 0.92), 0.014, 5); }
  y.ring('wood', 0.75, 0.035, V(C.x, car + 2.3, C.z), 'y', 32).turn('wood', [[0.001, 0], [0.82, 0], [0.86, 0.2], [0.93, 1.02], [0.88, 1.04], [0.8, 0.08], [0.001, 0.08]], V(C.x, car, C.z), 'y', 32).ring('leather', 0.92, 0.045, V(C.x, car + 1.04, C.z), 'y', 32);
  for (const h of [0.3, 0.55, 0.8]) y.ring('wood', 0.87 + h * 0.055, 0.018, V(C.x, car + h, C.z), 'y', 32); y.turn('lamp', [[0.001, -0.13], [0.08, -0.08], [0.09, 0.06], [0.001, 0.13]], V(C.x, car + 1.9, C.z), 'y', 14);
  // The winch stands clear, so that the car can come down to the ground where people get in.
  const W = V(C.x - 4.2, 0.85, C.z), g = new Yard(); g.rod('leather', V(C.x, 0.1, C.z), V(W.x, 0.62, C.z), 0.03, 8).turn('steel', [[0.001, -0.1], [0.17, -0.1], [0.17, -0.07], [0.12, -0.05], [0.12, 0.05], [0.17, 0.07], [0.17, 0.1], [0.001, 0.1]], V(C.x, 0.13, C.z), 'z', 28).box('wood', C.x - 0.3, C.x + 0.3, 0, 0.05, C.z - 0.22, C.z + 0.22);
  g.turn('steel', [[0.001, -0.9], [0.55, -0.9], [0.55, -0.82], [0.3, -0.8], [0.3, 0.8], [0.55, 0.82], [0.55, 0.9], [0.001, 0.9]], W, 'z', 28); for (const s of [-1, 1]) g.rod('wood', V(W.x - 0.7, 0, C.z + s * 1.1), V(W.x, 0.95, C.z + s * 1.0), 0.07, 8).rod('wood', V(W.x + 0.7, 0, C.z + s * 1.1), V(W.x, 0.95, C.z + s * 1.0), 0.07, 8);
  for (let i = 0; i < 3; i++) g.box('wood', C.x - 0.4, C.x + 0.4, 0.27 * (i + 1) - 0.05, 0.27 * (i + 1), C.z + 1.85 - i * 0.27, C.z + 2.15 - i * 0.27); for (const s of [-1, 1]) g.rod('wood', V(C.x + s * 0.36, 0, C.z + 2.1), V(C.x + s * 0.36, 0.8, C.z + 1.42), 0.03, 8).rod('wood', V(C.x + s * 0.36, 0, C.z + 1.32), V(C.x + s * 0.36, 0.8, C.z + 1.36), 0.03, 8);
  const all = new T.Group(), air = y.group('Captive balloon'), rope = new Yard().rod('leather', V(0, 0, 0), V(0, 1, 0), 0.03, 8).group('Balloon rope'); all.name = 'Captive balloon park'; all.add(air, rope, g.group('Balloon winch'));
  /** The floor of the car at h above the ground, dx and dz from where it belongs; free: nothing holds it. */
  all.userData = { top: car, at: V(C.x, 0, C.z), place(h, dx = 0, dz = 0, free = false) { this.h = h; air.position.set(dx, h - car, dz); air.visible = h < 170; rope.visible = h < 170 && (!free || h > 0.6); const low = free ? Math.max(0.05, h - 4.5) : 0.24; rope.position.set(C.x + dx, low, C.z + dz); rope.scale.y = Math.max(0.01, h - low); } }; all.userData.place(car);
  return all;
}
export async function rides(s) { s.rides = { steamer: steamer(), train: train(), cabs: await cabs(), balloon: balloon() }; return Object.values(s.rides); }
/** What the level's own plain shapes for these are called, so they can be left out. */
export const PLAIN = /^(Cab rank hansoms|Lake steamer|Englewood train|Captive balloon|Ferris (axle|car|rim|spoke|tower))/;
