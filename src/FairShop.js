import { THREE as T } from './three.js?v=20261223-wheel1';
import { welded } from './Kit.js?v=20261223-wheel1';
import { Yard, mats } from './FairRides.js?v=20261223-wheel1';
import { fairMaterial } from './FairLook.js?v=20261223-wheel1';

/**
 * The cabinet maker's tools for the Fair's furniture (FairKit.js, FairRooms.js): eased edges, mouldings, framed panels, bent
 * wood and stuffed cushions. Every piece is made with its back at z = 0, its front to -z, its foot at y = 0 and its middle at x = 0.
 */
export const V = (x, y, z) => new T.Vector3(x, y, z);
const UP = V(0, 1, 0), stock = (name, color, roughness = 0.6) => fairMaterial(Object.assign(new T.MeshStandardMaterial({ color, roughness }), { name }));
let ready;
function stores() {
  if (ready) return mats(); ready = true;
  const plain = (name, roughness, more = {}) => Object.assign(new T.MeshStandardMaterial({ color: 0xffffff, roughness, metalness: 0, envMapIntensity: 0.8, vertexColors: true, ...more }), { name });
  const metal = (name, color, roughness) => Object.assign(new T.MeshStandardMaterial({ color, roughness, metalness: 0.35, envMapIntensity: 1.3 }), { name });
  return Object.assign(mats(), {
    walnut: stock('walnut', 0xffffff), oak: stock('light_oak', 0xffffff), velvet: stock('velvet', 0x6a1420, 0.9), baize: stock('cloth_green', 0x1d4a30, 0.95), linen: stock('canvas', 0xcabf9f, 0.95), gilt: stock('gilt', 0xc9a24a, 0.4),
    iron: stock('iron', 0x3a3d42, 0.6), pewter: metal('pewter plate', 0x8d8f92, 0.36), copper: metal('beaten copper', 0xa9643a, 0.32), stone: stock('plaster', 0xffffff), marble: stock('smooth_marble', 0xe4ded0, 0.35), brick: stock('brick', 0xffffff), straw: stock('hay', 0xffffff), mirror: stock('mirror', 0xffffff),
    tint: plain('painted', 0.72), gloss: plain('glazed', 0.26), soft: plain('cloth', 0.95, { side: T.DoubleSide }),
  });
}

export const rnd = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7 + 11.3) * 43758.5453; return v - Math.floor(v); };
const shape = (P, N) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g; };
/** Triangles gathered corner by corner; a flat one is turned to face the way its corners say. */
class Skin {
  constructor() { this.P = []; this.N = []; }
  tri(a, b, c) { const [p, q, r] = [a, b, c].map((k) => k[0]), n = q.clone().sub(p).cross(r.clone().sub(p)); if (n.dot(a[1].clone().add(b[1]).add(c[1])) < 0) [b, c] = [c, b]; for (const [p, n] of [a, b, c]) { this.P.push(p.x, p.y, p.z); this.N.push(n.x, n.y, n.z); } }
  flat(a, b, c, d) { const n = b.clone().sub(a).cross(c.clone().sub(a)); if (n.lengthSq() < 1e-14) n.copy(c).sub(a).cross(d.clone().sub(a)); if (n.lengthSq() < 1e-14) return; n.normalize(); for (const p of [a, b, c, a, c, d]) { this.P.push(p.x, p.y, p.z); this.N.push(n.x, n.y, n.z); } }
  done() { return shape(this.P, this.N); }
}
/** A board with its edges eased, so that they catch the light. */
function eased(w, h, d, r) {
  const H = [w / 2, h / 2, d / 2], s = new Skin(), S = [-1, 1]; r = Math.min(r, w * 0.3, h * 0.3, d * 0.3);
  const at = (a, g) => { const p = V(0, 0, 0), n = V(0, 0, 0); for (let i = 0; i < 3; i++) p.setComponent(i, g[i] * (H[i] - (i === a ? 0 : r))); n.setComponent(a, g[a]); return [p, n]; };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3, g = (x, y, z) => { const q = [0, 0, 0]; q[a] = x; q[b] = y; q[c] = z; return q; }; for (const x of S) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([y, z]) => at(a, g(x, y, z))); s.tri(q[0], q[1], q[2]); s.tri(q[0], q[2], q[3]); for (const y of S) { const e = [at(a, g(x, y, -1)), at(a, g(x, y, 1)), at(b, g(x, y, 1)), at(b, g(x, y, -1))]; s.tri(e[0], e[1], e[2]); s.tri(e[0], e[2], e[3]); } } }
  for (const x of S) for (const y of S) for (const z of S) s.tri(at(0, [x, y, z]), at(1, [x, y, z]), at(2, [x, y, z]));
  return s.done();
}
/** One too small for its edges to show. */
function square(w, h, d) { const g = new T.BoxGeometry(w, h, d).toNonIndexed(); g.deleteAttribute('uv'); return g; }
/** The same corners used once: a third of the points. */
function tight(g) {
  const names = Object.keys(g.attributes), A = names.map((n) => g.attributes[n].array), n = A[0].length / 3, K = names.length * 3, Q = new Int32Array(n * K), ix = new Uint32Array(n), keep = new Uint32Array(n);
  A.forEach((a, t) => { for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) Q[i * K + t * 3 + j] = Math.round(a[i * 3 + j] * (t ? 250 : 5000)); });
  let size = 16, count = 0; while (size < n * 2) size *= 2; const slots = new Int32Array(size).fill(-1);
  for (let i = 0; i < n; i++) {
    let h = 17; for (let j = 0; j < K; j++) h = Math.imul(h ^ Q[i * K + j], 0x9e3779b1) ^ (h >>> 15); h = (h ^ (h >>> 13)) & (size - 1);
    for (;; h = (h + 1) & (size - 1)) { const s = slots[h]; if (s < 0) { slots[h] = count; ix[i] = count; keep[count++] = i; break; } const o = keep[s] * K; let j = 0; while (j < K && Q[o + j] === Q[i * K + j]) j++; if (j === K) { ix[i] = s; break; } }
  }
  const o = new T.BufferGeometry(); names.forEach((nm, t) => { const d = new Float32Array(count * 3); for (let i = 0; i < count; i++) for (let j = 0; j < 3; j++) d[i * 3 + j] = A[t][keep[i] * 3 + j]; o.setAttribute(nm, new T.BufferAttribute(d, 3)); }); o.setIndex(new T.BufferAttribute(ix, 1)); return o;
}

/** A framed door or panel, a drawer front, a sunk panel, a pane with its frame: [in from the edge, out from the face]. */
export const DOOR = [[0, 0], [0.003, 0.014], [0.055, 0.014], [0.06, 0.004], [0.075, 0.002], [0.1, 0.01]], DRAWER = [[0, 0], [0.003, 0.012], [0.012, 0.016]], SUNK = [[0, 0], [0.002, 0.012], [0.04, 0.012], [0.05, 0.003]];

export class Shop extends Yard {
  constructor() { super(); this.T = null; }
  /** '#rrggbb' paints it that colour; '*rrggbb' the same with a glaze; '~rrggbb' cloth of that colour. */
  put(mat, geo, m = new T.Matrix4()) {
    if (this.T) m = this.T.clone().multiply(m); const how = { '#': 'tint', '*': 'gloss', '~': 'soft' }[mat[0]];
    if (how) { const c = new T.Color(parseInt(mat.slice(1), 16)), n = geo.attributes.position.count, A = new Float32Array(n * 3); for (let i = 0; i < n; i++) A.set([c.r, c.g, c.b], i * 3); geo.setAttribute('color', new T.BufferAttribute(A, 3)); mat = how; }
    return super.put(mat, geo, m);
  }
  /** Whatever fn makes stands at x, y, z, turned by a. */
  stand(x, y, z, a, fn, tilt = 0, lean = 0) { const was = this.T, m = new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(tilt, a, lean, 'YXZ')), V(1, 1, 1)); this.T = was ? was.clone().multiply(m) : m; fn(this); this.T = was; return this; }
  b(mat, x0, x1, y0, y1, z0, z1, r = 0.005) { return this.put(mat, (r < 0.0011 || Math.min(x1 - x0, y1 - y0, z1 - z0) < 0.004 ? square : eased)(x1 - x0, y1 - y0, z1 - z0, r), new T.Matrix4().makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); }
  /** A moulding run round a rectangle and mitred at its corners: rows of [out, up]. Flush at the back unless all. */
  mould(mat, rows, x0, x1, z0, z1, y = 0, all = false, cap = true) {
    const s = new Skin(), ring = ([o, h]) => [V(x0 - o, y + h, z0 - o), V(x1 + o, y + h, z0 - o), V(x1 + o, y + h, z1 + (all ? o : 0)), V(x0 - o, y + h, z1 + (all ? o : 0))], R = rows.map(ring);
    for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; s.flat(R[i][k], R[i + 1][k], R[i + 1][n], R[i][n]); }
    if (cap) { const t = R[R.length - 1], b = R[0]; s.flat(t[0], t[3], t[2], t[1]); s.flat(b[0], b[1], b[2], b[3]); } return this.put(mat, s.done());
  }
  /** Rectangles one inside the other: a door, a drawer, a picture's frame. side: f, b, l or r; the face lies at `at`. */
  face(mat, side, a0, a1, y0, y1, at, steps = DOOR, cap = true) {
    const w = (a1 - a0) / 2, h = (y1 - y0) / 2, k = Math.min(1, Math.min(w, h) * 0.8 / steps[steps.length - 1][0] || 1), s = new Skin(), R = steps.map(([i, d]) => [V(-w + i * k, -h + i * k, d), V(w - i * k, -h + i * k, d), V(w - i * k, h - i * k, d), V(-w + i * k, h - i * k, d)]);
    for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; s.flat(R[i][k], R[i][n], R[i + 1][n], R[i + 1][k]); } if (cap) s.flat(...R[R.length - 1]);
    const m = (a0 + a1) / 2, y = (y0 + y1) / 2, q = new T.Quaternion().setFromAxisAngle(UP, { f: Math.PI, b: 0, l: -Math.PI / 2, r: Math.PI / 2 }[side]); return this.put(mat, s.done(), new T.Matrix4().compose(side === 'f' || side === 'b' ? V(m, y, at) : V(at, y, m), q, V(1, 1, 1)));
  }
  /** Bent wood, wire, a swelling leg: a round section following points, thick as rs says along the way. */
  limb(mat, pts, rs, n = 8, seg = pts.length * 4, closed = false) {
    const fat = typeof rs === 'number' ? rs : Math.max(...rs); seg = Math.max(pts.length - 1, Math.round(seg * (fat < 0.013 ? 0.6 : 0.8))); n = Math.min(n, fat < 0.006 ? 4 : fat < 0.013 ? 5 : fat < 0.022 ? 6 : 8);
    const c = new T.CatmullRomCurve3(pts.map((p) => p.isVector3 ? p : V(...p)), closed), f = c.computeFrenetFrames(seg, closed), P = [], N = [], ix = [], rad = (t) => { if (typeof rs === 'number') return rs; const x = t * (rs.length - 1), i = Math.min(rs.length - 2, Math.floor(x)); return rs[i] + (rs[i + 1] - rs[i]) * (x - i); };
    for (let i = 0; i <= seg; i++) { const t = i / seg, p = c.getPointAt(t), r = rad(t); for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2, d = f.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(f.binormals[i], Math.sin(a)); P.push(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r); N.push(d.x, d.y, d.z); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); }
    if (!closed) for (const [i, w] of [[0, -1], [seg, 1]]) { const p = c.getPointAt(i / seg), d = f.tangents[i].clone().multiplyScalar(w), o = P.length / 3; P.push(p.x, p.y, p.z); N.push(d.x, d.y, d.z); for (let j = 0; j < n; j++) { P.push(...P.slice((i * n + j) * 3, (i * n + j) * 3 + 3)); N.push(d.x, d.y, d.z); } for (let j = 0; j < n; j++) { const a = o + 1 + j, b = o + 1 + (j + 1) % n; w > 0 ? ix.push(o, a, b) : ix.push(o, b, a); } }
    const g = shape(P, N); g.setIndex(ix); return this.put(mat, g);
  }
  /** Something stuffed: a cushion, a mattress, a loaf. p is how square it is. */
  cushion(mat, x0, x1, y0, y1, z0, z1, p = 4, n = 20, wob = 0) {
    const g = new T.SphereGeometry(1, n, Math.round(n * 0.6)), q = g.attributes.position, m = g.attributes.normal, H = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2];
    for (let i = 0; i < q.count; i++) { const v = [q.getX(i), q.getY(i), q.getZ(i)], k = (Math.abs(v[0]) ** p + Math.abs(v[1]) ** p + Math.abs(v[2]) ** p) ** (-1 / p) * (1 - wob * (0.5 + 0.5 * Math.sin(v[0] * 7 + v[1] * 5 + 1) * Math.cos(v[2] * 6 + v[1] * 9))), u = v.map((c) => c * k), d = V(...u.map((c, j) => Math.sign(c) * Math.abs(c) ** (p - 1) / H[j])).normalize(); q.setXYZ(i, u[0] * H[0], u[1] * H[1], u[2] * H[2]); m.setXYZ(i, d.x, d.y, d.z); }
    return this.put(mat, g, new T.Matrix4().makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  }
  /** As the yard's, with only as many sides as a thing that size shows. */
  turn(mat, rows, at, axis, n) { let r = 0; for (const p of rows) r = Math.max(r, p[0]); return super.turn(mat, rows, at, axis, Math.min(n, 6 + Math.round(70 * r ** 0.8))); }
  ball(mat, x, y, z, r, n = 8, sy = 1) { n = Math.min(n, 5 + Math.round(60 * r)); const g = r < 0.012 ? new T.OctahedronGeometry(r, 0) : new T.SphereGeometry(r, n, Math.max(4, Math.round(n * 0.7))); if (sy !== 1) g.scale(1, sy, 1); return this.put(mat, g, new T.Matrix4().makeTranslation(x, y, z)); }
  /** A square leg that tapers. */
  leg(mat, x, z, y0, y1, s0, s1 = s0) { const s = new Skin(), a = s0 / 2, b = s1 / 2, R = [[a, y0], [b, y1]].map(([k, y]) => [V(x - k, y, z - k), V(x + k, y, z - k), V(x + k, y, z + k), V(x - k, y, z + k)]); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; s.flat(R[0][k], R[1][k], R[1][n], R[0][n]); } s.flat(R[1][0], R[1][3], R[1][2], R[1][1]); return this.put(mat, s.done()); }
  knob(mat, x, y, z, r = 0.014) { return this.stand(x, y, z, Math.PI, () => this.turn(mat, [[r * 0.8, 0], [r * 0.4, r * 0.4], [r * 0.45, r * 0.8], [r, r * 1.3], [r * 0.8, r * 1.9], [0.0005, r * 2.1]], V(0, 0, 0), 'z', 10)); }
  /** As the yard's ring, with fewer sides to it. */
  ring(mat, r, tube, at, axis = 'x', arc = 24) { const g = new T.TorusGeometry(r, tube, tube < 0.01 ? 4 : 5, arc); if (axis === 'x') g.rotateY(Math.PI / 2); else if (axis === 'y') g.rotateX(Math.PI / 2); return this.put(mat, g, new T.Matrix4().makeTranslation(at.x, at.y, at.z)); }
  /** A drop handle on two roses. */
  pull(mat, x, y, z, w = 0.09) { for (const s of [-1, 1]) this.ball(mat, x + s * w / 2, y, z - 0.004, 0.009, 6); return this.limb(mat, [[x - w / 2, y, z - 0.008], [x - w * 0.42, y - 0.022, z - 0.016], [x, y - 0.03, z - 0.018], [x + w * 0.42, y - 0.022, z - 0.016], [x + w / 2, y, z - 0.008]], 0.0042, 5, 10); }
  /** Cloth over a table, hanging in folds. r: how round. */
  drape(mat, w, d, top, drop, round = false, folds = 26, z = -d / 2) {
    const n = folds * 4, P = [], ix = [], at = (t, o) => { const a = t * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = round ? 1 : (Math.abs(c) ** 14 + Math.abs(s) ** 14) ** (-1 / 14); return [c * k * (w / 2 + o), s * k * (d / 2 + o)]; };
    const rows = [[0, -0.012, 0], [0.004, -0.004, 0], [0.018, 0, 0.05], [drop * 0.35, 0.002, 0.5], [drop * 0.7, 0.004, 0.85], [drop, 0.005, 1]]; P.push(0, top, z); for (const [y, o, f] of rows) for (let i = 0; i < n; i++) { const t = i / n, fold = Math.sin(t * folds * Math.PI * 2) * 0.014 + Math.sin(t * folds * 1.7 * Math.PI + 1) * 0.006, [x, q] = at(t, o + (fold - 0.022) * f); P.push(x, top - y - (y === drop ? 0.008 * Math.sin(t * 9) : 0), z + q); }
    for (let i = 0; i < n; i++) ix.push(0, 1 + (i + 1) % n, 1 + i); for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < n; i++) { const a = 1 + r * n + i, b = 1 + r * n + (i + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return this.put(mat, g);
  }
  /** Finished: [the material, the shape] for each cloth, wood and metal in it. */
  parts() { const m = stores(); return Object.entries(this.bits).map(([k, list]) => { if (!m[k]) throw Error('No such stuff: ' + k); return { mat: m[k], geo: tight(welded(list)) }; }); }
}

/**
 * All the furniture of a floor, welded by what it is made of and by where it stands: the room, and in a hall the square of
 * it, twenty metres to a side, so that what is out of sight costs nothing (see inSight).
 */
export function furnished(list, room, size = 20) {
  const bins = new Map(), p = V(0, 0, 0), out = [], wide = new Map(), hall = (r) => { if (!wide.has(r)) wide.set(r, !r || [0, 1].some((i) => { const a = r.polygon.map((q) => q[i]); return Math.max(...a) - Math.min(...a) > 30; })); return wide.get(r); };
  for (const { parts, m } of list) { p.setFromMatrixPosition(m); const in_ = room(p.x, p.z), at = in_?.id + (hall(in_) ? Math.floor(p.x / size) + ',' + Math.floor(p.z / size) : ''); for (const { mat, geo } of parts) { const k = at + mat.uuid; if (!bins.has(k)) bins.set(k, { mat, room: in_, bits: new Map() }); const b = bins.get(k).bits; if (!b.has(geo)) b.set(geo, []); b.get(geo).push(m); } }
  for (const { mat, room, bits } of bins.values()) {
    const o = new T.Mesh(slim(welded([...bits].flatMap(([geo, l]) => l.map((m) => ({ geo, list: [m] }))))), mat); o.name = 'Furniture · ' + mat.name; o.matrixAutoUpdate = false; o.receiveShadow = o.castShadow = !mat.transparent; o.geometry.computeBoundingBox(); o.userData.room = room; out.push(o);
  }
  return out;
}
/** Only what could be seen from where you stand is drawn: your room, the rooms its doors open on, and what is near beyond those. */
export function inSight(s) {
  const doors = new Map(), at = V(0, 0, 0), open = (r) => r.kind === 'promenade'; let wait = 0, last = null;
  for (const p of s.data.portals) for (const [a, b] of [[p.a, p.b], [p.b, p.a]]) { if (!doors.has(a)) doors.set(a, new Set()); doors.get(a).add(b); }
  return (dt, p) => {
    const here = s.getRoomAt(p.currentDeck, p.position.x, p.position.z); if ((wait -= dt) > 0 && here === last) return; wait = 0.25; last = here; if (!here) return;
    const next = doors.get(here.id) || new Set(), beyond = new Set([...next].flatMap((k) => [...doors.get(k) || []])); at.set(p.position.x, p.position.y + 1.5, p.position.z);
    for (const list of s.furniture.values()) for (const o of list) { const r = o.userData.room, far = !r || open(r) ? 75 : r === here || next.has(r.id) && !open(here) ? 1e9 : next.has(r.id) ? 45 : beyond.has(r.id) ? 32 : 9; o.visible = (o.userData.box || o.geometry.boundingBox).distanceToPoint(at) < far; }
  };
}
/** Which way a point faces, and its colour, need only a byte each. */
function slim(g) { for (const [n, A, k] of [['normal', Int8Array, 127], ['color', Uint8Array, 255]]) { const a = g.attributes[n]; if (!a) continue; const c = a.count, d = new A(c * 4); for (let i = 0; i < c; i++) for (let j = 0; j < 3; j++) d[i * 4 + j] = Math.round(a.array[i * 3 + j] * k); const b = new T.InterleavedBuffer(d, 4); g.setAttribute(n, new T.InterleavedBufferAttribute(b, 3, 0, true)); } return g; }
