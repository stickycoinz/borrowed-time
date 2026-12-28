import { THREE as T } from './three.js?v=20261223-wheel1';

/**
 * Proper models for the kit shapes that were still plain boxes and balls. Kit.js asks for each shape by id;
 * the ids below are used for nothing else, so every copy aboard changes, and so do the boats that
 * LastWatch.js lowers into the sea. Each keeps the old shape's origin and rough size, so placement and
 * collision are untouched.
 */
class Mesher {
  constructor() { this.p = []; this.i = []; }
  v(x, y, z) { this.p.push(x, y, z); return this.p.length / 3 - 1; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  /** rows of points -> a smooth strip surface with its own vertices */
  grid(rows) {
    const id = rows.map(r => r.map(q => this.v(...q)));
    for (let a = 0; a + 1 < id.length; a++) for (let b = 0; b + 1 < id[a].length; b++) this.quad(id[a][b], id[a][b + 1], id[a + 1][b + 1], id[a + 1][b]);
  }
  done() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3));
    g.setIndex(this.i); g.computeVertexNormals();
    return g;
  }
}
const mulberry = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const L = 3.5;                                    // half length of a boat
/** Half width of a lifeboat at z metres from its middle. */
export const halfBeam = z => 0.8 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(z) / L), 2.6)));
const sheer = z => 0.90 + 0.12 * (z / L) ** 2;    // top edge, lifting to bow and stern
const keel = z => 0.34 * Math.pow(Math.abs(z / L), 5);

const station = t => L * Math.sin((t - 0.5) * Math.PI);
function hull() {
  // Stations bunch up toward bow and stern, where the planks turn in fast.
  const m = new Mesher(), N = 36, STRAKES = 8, st = k => station(k / N);
  const at = (z, f, out) => {                     // f: 0 keel .. 1 top edge
    const a = f * Math.PI / 2, w = (halfBeam(z) + 0.012) * Math.pow(Math.sin(a), 0.62) + out;
    return [w, keel(z) + (sheer(z) - keel(z)) * (1 - Math.pow(Math.cos(a), 1.15)), z];
  };
  for (const side of [-1, 1]) for (let s = 0; s < STRAKES; s++) {
    // Clinker planking: each strake overlaps the one below, with a small lip under its lower edge.
    const rows = [[], [], []];
    for (let k = 0; k <= N; k++) {
      const z = st(k), thin = Math.min(1, halfBeam(z) * 4);
      const lo = at(z, s / STRAKES, 0.018 * thin), hi = at(z, (s + 1) / STRAKES, 0.002), under = at(z, s / STRAKES, 0);
      rows[0].push([side * under[0], under[1], z]); rows[1].push([side * lo[0], lo[1], z]); rows[2].push([side * hi[0], hi[1], z]);
    }
    if (side > 0) rows.reverse();
    m.grid([rows[0], rows[1]]); m.grid([rows[1], rows[2]]);
  }
  // Keel and stem posts.
  for (const side of [-1, 1]) { const r = [[], []]; for (let k = 0; k <= N; k++) { const z = st(k); r[0].push([side * 0.03, keel(z) - 0.05, z * 1.008]); r[1].push([side * 0.03, keel(z) + 0.05, z * 1.008]); } m.grid(r); }
  for (const e of [-1, 1]) m.grid([[[-0.045, 0.27, e * (L - 0.05)], [-0.045, 0.93, e * (L - 0.05)]], [[-0.02, 0.27, e * (L + 0.035)], [-0.02, 0.95, e * (L + 0.045)]], [[0.02, 0.27, e * (L + 0.035)], [0.02, 0.95, e * (L + 0.045)]], [[0.045, 0.27, e * (L - 0.05)], [0.045, 0.93, e * (L - 0.05)]]]);
  // Bottom boards, so people sit in a boat and not in a shell.
  const f = [[], []]; for (let k = 2; k <= N - 2; k++) { const z = -L + 2 * L * k / N, w = halfBeam(z) * 0.86; f[0].push([-w, 0.43 + keel(z) * .6, z]); f[1].push([w, 0.43 + keel(z) * .6, z]); } m.grid(f);
  const benches = m.p.length / 3;                 // from here on: wood, not paint (BoatDeck.js)
  // Benches at the height passengers sit (LivingSlice._board).
  for (let j = -2; j <= 2; j++) {
    const z = j * 0.9, w = halfBeam(Math.abs(z) + 0.14) * 0.985, t = 0.87, b = 0.82, a = z - 0.14, c = z + 0.14;
    m.grid([[[-w, t, a], [w, t, a]], [[-w, t, c], [w, t, c]]].reverse()); m.grid([[[-w, t, c], [w, t, c]], [[-w, b, c], [w, b, c]]].reverse());
    m.grid([[[-w, b, a], [w, b, a]], [[-w, t, a], [w, t, a]]].reverse()); m.grid([[[-w, b, c], [w, b, c]], [[-w, b, a], [w, b, a]]].reverse());
  }
  const g = m.done(), c = new Float32Array(g.attributes.position.count * 3).fill(1); c.fill(0, benches * 3);
  g.setAttribute('color', new T.BufferAttribute(c, 3)); return g;
}

function gunwale() {                              // rail round the top edge; origin sits at hull height 0.9
  const m = new Mesher(), N = 40;
  for (const side of [-1, 1]) {
    const ring = [[-0.02, -0.05], [0.045, -0.05], [0.045, 0.02], [-0.02, 0.02], [-0.02, -0.05]];
    for (let e = 0; e < 4; e++) m.grid([0, 1].map(q => Array.from({ length: N + 1 }, (_, k) => {
      const z = station(k / N); return [side * (halfBeam(z) + ring[e + q][0]), sheer(z) - 0.88 + ring[e + q][1], z];
    })));
  }
  return m.done();
}

function cover() {                                // canvas laced over a ridge pole, sagging between the frames
  const m = new Mesher(), N = 32, A = 12, rows = [];
  for (let k = 0; k <= N; k++) {
    const z = station(k / N), w = halfBeam(z) + 0.045, sag = 0.012 * Math.sin((z / L + 1) * Math.PI * 3.5) ** 2;
    rows.push(Array.from({ length: A + 1 }, (_, j) => {
      const u = j / A * 2 - 1; const y = sheer(z) - 0.99 + (0.26 * Math.min(1, w * 1.6) - sag) * (1 - Math.abs(u) ** 1.35) - (Math.abs(u) > 0.99 ? 0.09 : 0);
      return [u * w, y, z];
    }));
  }
  m.grid(rows); return m.done();
}

function palm() {                                 // a potted kentia: arching fronds with paired leaflets
  const m = new Mesher(), r = mulberry(7), F = 15;
  for (let f = 0; f < F; f++) {
    const az = f * 2.39996 + r() * 0.3, inner = f / F, len = 0.72 + r() * 0.3, lift = 0.95 - inner * 0.55 + r() * 0.12;
    const dx = Math.cos(az), dz = Math.sin(az), S = 13;
    const pt = t => { const out = len * t * (0.45 + 0.55 * t), y = 0.02 + lift * (t * 1.25 - 0.95 * t * t * (0.7 + inner)); return [dx * out, y, dz * out]; };
    m.grid([-1, 1].map(s => Array.from({ length: S + 1 }, (_, k) => { const p = pt(k / S), w = 0.007 * (1 - k / S * 0.8) * s; return [p[0] - dz * w, p[1], p[2] + dx * w]; })));
    for (let k = 3; k <= S; k++) for (const s of [-1, 1]) {
      const t = k / S, p = pt(t), ll = 0.27 * Math.sin(Math.PI * (0.12 + t * 0.8)) + 0.04, w = 0.017;
      const sx = -dz * s * 0.86 + dx * 0.5, sz = dx * s * 0.86 + dz * 0.5;
      const q = (d, o, y) => [p[0] + sx * ll * d + dx * o, p[1] + y, p[2] + sz * ll * d + dz * o];
      m.grid([[q(0, -w * .4, 0), q(.35, -w, .03), q(.7, -w * .8, 0), q(1, 0, -.10)], [q(0, w * .4, 0), q(.35, w, .018), q(.7, w * .8, -.012), q(1, 0.002, -.10)]]);
    }
  }
  return m.done();
}

const lathe = (pts, seg = 20) => { const g = new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg); g.deleteAttribute('uv'); return g; };

function rose() {                                 // a full rose head, about 13 cm across like the old ball
  const m = new Mesher(), r = mulberry(3);
  for (const [n, rad, open, h] of [[3, .016, .1, .05], [4, .028, .3, .052], [5, .042, .62, .05], [6, .056, 1.05, .04]]) for (let k = 0; k < n; k++) {
    const a0 = (k + r() * .3) / n * 6.2832 + n, half = Math.PI / n * 1.45, rows = [];
    for (let i = 0; i <= 4; i++) { const t = i / 4; rows.push(Array.from({ length: 6 }, (_, j) => {
      const u = j / 5 * 2 - 1, a = a0 + u * half * (.55 + .45 * Math.sin(t * 2.2)), curl = open * t * t * .022, R = rad * (.35 + .65 * Math.sin(Math.min(1.5, t * 1.7))) + curl;
      return [Math.cos(a) * R, -.045 + h * 1.55 * t - open * t * t * .03 - Math.abs(u) ** 3 * .012 * t, Math.sin(a) * R];
    })); }
    m.grid(rows);
  }
  return m.done();
}

const bare = (g) => { g = g.toNonIndexed ? (g.index ? g.toNonIndexed() : g) : g; g.deleteAttribute('uv'); return g; };
function join(list) { let n = 0; list = list.map(bare); for (const g of list) n += g.attributes.position.count; const p = new Float32Array(n * 3), q = new Float32Array(n * 3); let o = 0;
  for (const g of list) { p.set(g.attributes.position.array, o); q.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 3)); return g; }
// Davits: a round tapering post on a footplate, a gooseneck bent over the boat, and the falls with their block.
const davitPost = () => join([lathe([[.001, 0], [.17, 0], [.17, .04], [.12, .07], [.105, .30], [.09, .34], [.082, 1.0], [.066, 3.12], [.085, 3.14], [.085, 3.20], [.05, 3.24], [.001, 3.25]], 16)]);
const davitArm = () => join([new T.TubeGeometry(new T.CatmullRomCurve3([[.45, 0, 0], [.445, .22, 0], [.36, .46, 0], [.14, .60, 0], [-.12, .55, 0], [-.29, .38, 0], [-.33, .20, 0]].map(a => new T.Vector3(...a))), 30, .056, 12),
  new T.SphereGeometry(.075, 12, 8).translate(-.33, .19, 0), new T.CylinderGeometry(.012, .012, .10, 6).translate(-.33, .09, 0), new T.SphereGeometry(.065, 12, 8).scale(.7, 1.25, 1).translate(-.33, 0, 0)]);
const davitFall = () => join([-.028, 0, .028].map(z => new T.CylinderGeometry(.011, .011, 1.6, 6).translate(0, .82, z)).concat(new T.SphereGeometry(.062, 12, 8).scale(.7, 1.3, 1).translate(0, .10, 0)));

const MAKE = {
  34: davitPost, 51: davitArm, 52: davitFall,
  36: hull, 44: gunwale, 43: cover, 154: palm, 522: rose,
  155: () => lathe([[.075, 0], [.055, .06], [.06, .12], [.046, .2], [.05, .27], [.04, .36], [.042, .44], [.03, .54]], 10),
  515: () => lathe([[.004, -.058], [.022, -.052], [.038, -.03], [.044, 0], [.042, .03], [.036, .06], [.034, .06], [.040, .03], [.042, 0], [.036, -.028], [.004, -.05]], 18),
};
const BASKET = () => lathe([[.001, .66], [.25, .66], [.27, .70], [.30, .70], [.30, .66], [.285, .62], [.29, .45], [.27, .22], [.235, .03], [.25, 0], [.001, 0]], 26);

/** New geometry for a kit shape, or null to keep the shipped one. */
export function reshape(id, geo, matName) {
  if (MAKE[id]) return MAKE[id]();
  if (matName === 'bt_wicker') { const s = geo.boundingBox.getSize(new T.Vector3()); if (Math.abs(s.y - .7) < .02 && s.x < .65 && s.z < .65) return BASKET(); }
  return null;
}
