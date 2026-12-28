import { THREE } from './three.js?v=20261223-wheel1';

/**
 * Tailoring for the Build 29/30 clothes, done once per body when it loads (BT29.js).
 *
 * As supplied, the garments are the body's own surface pushed out a few millimetres: a man's coat rises over
 * each side of the chest and dips under it, and the collar and lapels are loose shapes laid on a closed coat.
 * Here the CLOTH is reshaped in the rest pose. The body, its skin and its bones are never touched.
 *  - drape():   the front hangs from the chest instead of clinging to it; buttons, tie and pockets follow;
 *  - ease():    room in sleeves and trousers, with modelled folds at the elbow, cuff, knee and shoe;
 *  - lapels():  the coat is cut open down the roll line, the shirt sits behind the opening, and the lapels
 *               roll out of that edge into one collar that stands and falls round the neck;
 *  - collars(): a folded shirt collar for the men, a turned-down collar for the maids' uniforms.
 * All lengths are metres in the rest pose. +x is the wearer's left, +z the front.
 */
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const bump = (v, w) => Math.exp(-(v / w) * (v / w));
const table = (T, v) => {                       // [[key, value], ...] with rising keys, smooth between them
  if (v <= T[0][0]) return T[0][1];
  for (let i = 1; i < T.length; i++) if (v <= T[i][0]) { const t = (v - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return lerp(T[i - 1][1], T[i][1], t); }
  return T[T.length - 1][1];
};
const spline = (pts) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); return (t) => c.getPoint(clamp(t)); };

// Multi-material pieces load as a group of meshes; the skeleton root above them ("Mixamo MBody") is not a piece.
const partName = (o) => (/Mixamo|^[MF]Body/.test(o.parent?.name || '') ? o.name : (o.parent?.name || '') + ' ' + o.name).replace(/_/g, ' ');
const MEN = {
  // Height -> depth of the coat front on the centre line, and how the front turns away towards the side.
  depth: [[0.98, .163], [1.02, .161], [1.06, .160], [1.10, .158], [1.14, .1555], [1.18, .152], [1.22, .147], [1.26, .139], [1.30, .125], [1.34, .106], [1.38, .088]],
  chest: [[0, 1], [.03, .998], [.06, .985], [.09, .95], [.12, .885], [.15, .785], [.19, .62]],
  waist: [[0, 1], [.03, .988], [.06, .952], [.09, .904], [.12, .82], [.15, .69], [.19, .5]],
  top: [1.25, 1.36], foot: [0.86, 1.00],
};
const WOMEN = {
  depth: [[0.98, .150], [1.02, .1515], [1.06, .152], [1.10, .1525], [1.14, .152], [1.18, .149], [1.22, .141], [1.26, .125], [1.30, .104], [1.34, .081]],
  chest: [[0, 1], [.03, .998], [.06, .975], [.09, .915], [.12, .79], [.15, .5]],
  waist: [[0, 1], [.03, .985], [.06, .93], [.09, .81], [.12, .60], [.15, .3]],
  top: [1.24, 1.33], foot: [0.99, 1.05],
};

// ---- Geometry helpers --------------------------------------------------------------------------------
class Soup {                                     // triangles of some meshes, for "where is the surface here?"
  constructor(meshes, keep = () => true) {
    this.t = []; this.at = new Map();              // by height, 5 mm bands: every question is about one height
    for (const m of meshes) {
      const P = m.geometry.attributes.position, I = m.geometry.index.array;
      for (let k = 0; k < I.length; k += 3) {
        const v = [0, 1, 2].map((e) => [P.getX(I[k + e]), P.getY(I[k + e]), P.getZ(I[k + e])]);
        if (!keep(v)) continue;
        this.t.push(v); const b = Math.floor(Math.max(v[0][1], v[1][1], v[2][1]) * 200);
        for (let a = Math.floor(Math.min(v[0][1], v[1][1], v[2][1]) * 200); a <= b; a++) { if (!this.at.has(a)) this.at.set(a, []); this.at.get(a).push(v); }
      }
    }
  }
  /** Depth of the outermost front surface at (x, y), or null. */
  front(x, y) {
    let best = null;
    for (const [a, b, c] of this.at.get(Math.floor(y * 200)) || []) {
      if (a[1] < y && b[1] < y && c[1] < y || a[1] > y && b[1] > y && c[1] > y) continue;
      const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-12) continue;
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, w = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
      if (u < -1e-6 || w < -1e-6 || u + w > 1 + 1e-6) continue;
      const z = u * a[2] + w * b[2] + (1 - u - w) * c[2]; if (z > 0 && (best == null || z > best)) best = z;
    }
    return best;
  }
  /** Radius round the vertical line (0, zc) at height y, in direction phi (0 front, +90 the wearer's left). */
  radius(y, phi, zc) {
    const dx = Math.sin(phi), dz = Math.cos(phi); let best = null;
    for (const v of this.at.get(Math.floor(y * 200)) || []) {
      const q = [];
      for (let e = 0; e < 3; e++) { const a = v[e], b = v[(e + 1) % 3]; if ((a[1] - y) * (b[1] - y) < 0) { const u = (y - a[1]) / (b[1] - a[1]); q.push([a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u - zc]); } }
      if (q.length < 2) continue;
      const [p, r] = q, ex = r[0] - p[0], ez = r[1] - p[1], d = dx * ez - dz * ex; if (Math.abs(d) < 1e-10) continue;
      const t = (p[0] * ez - p[1] * ex) / d, u = (p[0] * dz - p[1] * dx) / d;
      if (t > 0 && u >= 0 && u <= 1 && (best == null || t > best)) best = t;
    }
    return best;
  }
}

// Skin influences come from the nearest vertex of a piece that already moves the right way.
function weightsFrom(srcs, near = () => true) {
  const at = [];
  for (const m of srcs) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) if (near(P.getY(i))) at.push([P.getX(i), P.getY(i), P.getZ(i), m.geometry, i]); }
  return (p) => { let b = null, bd = 9; for (const q of at) { const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; if (d < bd) { bd = d; b = q; } } return b; };
}

function smoothNormals(g) {                      // welded by position, so split vertices don't show as seams
  const P = g.attributes.position, I = g.index.array, key = new Map(), id = new Int32Array(P.count), N = [];
  for (let i = 0; i < P.count; i++) { const k = Math.round(P.getX(i) * 2e4) + '_' + Math.round(P.getY(i) * 2e4) + '_' + Math.round(P.getZ(i) * 2e4); if (!key.has(k)) { key.set(k, N.length); N.push([0, 0, 0]); } id[i] = key.get(k); }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < I.length; t += 3) {
    a.fromBufferAttribute(P, I[t]); b.fromBufferAttribute(P, I[t + 1]).sub(a); c.fromBufferAttribute(P, I[t + 2]).sub(a); b.cross(c);
    for (let e = 0; e < 3; e++) { const n = N[id[I[t + e]]]; n[0] += b.x; n[1] += b.y; n[2] += b.z; }
  }
  const out = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const n = N[id[i]], l = Math.hypot(...n) || 1; out.set([n[0] / l, n[1] / l, n[2] / l], i * 3); }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
}

/** A new skinned piece from grids of points; each grid is rows x columns. */
function piece(name, like, mat, grids, weigh) {
  const pos = [], idx = [];
  for (const { rows, flip } of grids) {
    const base = pos.length, n = rows[0].length; rows.forEach((r) => r.forEach((p) => pos.push(p)));
    for (let a = 0; a + 1 < rows.length; a++) for (let b = 0; b + 1 < n; b++) {
      const q = [base + a * n + b, base + a * n + b + 1, base + (a + 1) * n + b + 1, base + (a + 1) * n + b];
      if (flip) idx.push(q[0], q[2], q[1], q[0], q[3], q[2]); else idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  }
  const src = like.geometry, g = new THREE.BufferGeometry(), n = pos.length;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos.flat()), 3)); g.setIndex(idx);
  for (const k of ['skinIndex', 'skinWeight']) {
    const a0 = src.attributes[k], arr = new a0.array.constructor(n * 4), out = new THREE.BufferAttribute(arr, 4, a0.normalized);
    pos.forEach((p, i) => { const [, , , gg, j] = weigh(p); for (let c = 0; c < 4; c++) out.setComponent(i, c, gg.attributes[k].getComponent(j, c)); });
    g.setAttribute(k, out);
  }
  for (const k in src.attributes) if (!g.attributes[k] && k !== 'normal') g.setAttribute(k, new THREE.BufferAttribute(new src.attributes[k].array.constructor(n * src.attributes[k].itemSize), src.attributes[k].itemSize, src.attributes[k].normalized));
  smoothNormals(g);
  const m = new THREE.SkinnedMesh(g, mat); m.name = name; m.userData = { btMade: true };
  m.position.copy(like.position); m.quaternion.copy(like.quaternion); m.scale.copy(like.scale);
  like.parent.add(m); m.bind(like.skeleton, like.bindMatrix);
  return m;
}

/** Cut every triangle in four; new points are lifted onto the curve the normals describe. */
function refine(mesh, curve = 0.6) {
  const g = mesh.geometry, I = g.index.array, A = g.attributes, P = A.position, N = A.normal, n0 = P.count, mid = new Map(), pairs = [], idx = [];
  const m = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; if (!mid.has(k)) { mid.set(k, n0 + pairs.length); pairs.push([a, b]); } return mid.get(k); };
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]], x = m(a, b), y = m(b, c), z = m(c, a); idx.push(a, x, z, x, b, y, z, y, c, x, y, z); }
  const h = new THREE.BufferGeometry();
  for (const k in A) {
    const s = A[k], arr = new s.array.constructor((n0 + pairs.length) * s.itemSize); arr.set(s.array.length === n0 * s.itemSize && !s.isInterleavedBufferAttribute ? s.array : flat(s));
    const out = new THREE.BufferAttribute(arr, s.itemSize, s.normalized);
    pairs.forEach(([a, b], i) => {
      if (k === 'skinIndex') { for (let c = 0; c < 4; c++) out.setComponent(n0 + i, c, s.getComponent(a, c)); return; }
      if (k === 'skinWeight') return;
      for (let c = 0; c < s.itemSize; c++) out.setComponent(n0 + i, c, (s.getComponent(a, c) + s.getComponent(b, c)) / 2);
    });
    h.setAttribute(k, out);
  }
  pairs.forEach(([a, b], i) => blendSkin(A, h.attributes, a, b, 0.5, n0 + i));
  const Q = h.attributes.position;
  pairs.forEach(([a, b], i) => {                  // Phong tessellation
    const p = [Q.getX(n0 + i), Q.getY(n0 + i), Q.getZ(n0 + i)], o = [0, 0, 0];
    for (const v of [a, b]) { const nn = [N.getX(v), N.getY(v), N.getZ(v)], d = (p[0] - P.getX(v)) * nn[0] + (p[1] - P.getY(v)) * nn[1] + (p[2] - P.getZ(v)) * nn[2]; for (let c = 0; c < 3; c++) o[c] -= d * nn[c] / 2; }
    Q.setXYZ(n0 + i, p[0] + o[0] * curve, p[1] + o[1] * curve, p[2] + o[2] * curve);
  });
  h.setIndex(idx); mesh.geometry = h;
}
const flat = (s) => { const o = new s.array.constructor(s.count * s.itemSize); for (let i = 0; i < s.count; i++) for (let c = 0; c < s.itemSize; c++) o[i * s.itemSize + c] = s.array[(s.isInterleavedBufferAttribute ? i * s.data.stride + s.offset : i * s.itemSize) + c]; return o; };
function blendSkin(A, B, a, b, t, to) {           // the four strongest of both ends
  const w = new Map();
  for (const [v, k] of [[a, 1 - t], [b, t]]) for (let c = 0; c < 4; c++) { const j = A.skinIndex.getComponent(v, c); w.set(j, (w.get(j) || 0) + k * A.skinWeight.getComponent(v, c)); }
  const top = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = top.reduce((s, q) => s + q[1], 0) || 1;
  for (let c = 0; c < 4; c++) { B.skinIndex.setComponent(to, c, top[c]?.[0] || 0); B.skinWeight.setComponent(to, c, (top[c]?.[1] || 0) / sum); }
}

/** Keep the part of a mesh where f(p) >= 0, cutting triangles cleanly along f = 0. */
function trim(mesh, f) {
  const g = mesh.geometry, A = g.attributes, I = g.index.array, n0 = A.position.count, P = A.position, val = new Float32Array(n0), cut = new Map(), news = [], idx = [];
  for (let i = 0; i < n0; i++) val[i] = f([P.getX(i), P.getY(i), P.getZ(i)]);
  const at = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; if (!cut.has(k)) { cut.set(k, n0 + news.length); news.push([a, b, clamp(val[a] / (val[a] - val[b]))]); } return cut.get(k); };
  for (let t = 0; t < I.length; t += 3) {
    const v = [I[t], I[t + 1], I[t + 2]], poly = [];
    for (let e = 0; e < 3; e++) { const a = v[e], b = v[(e + 1) % 3]; if (val[a] >= 0) poly.push(a); if (val[a] >= 0 !== val[b] >= 0) poly.push(at(a, b)); }
    for (let k = 2; k < poly.length; k++) idx.push(poly[0], poly[k - 1], poly[k]);
  }
  const h = new THREE.BufferGeometry();
  for (const k in A) {
    const s = A[k], arr = new s.array.constructor((n0 + news.length) * s.itemSize); arr.set(flat(s));
    const out = new THREE.BufferAttribute(arr, s.itemSize, s.normalized);
    if (!/^skin/.test(k)) news.forEach(([a, b, t], i) => { for (let c = 0; c < s.itemSize; c++) out.setComponent(n0 + i, c, lerp(s.getComponent(a, c), s.getComponent(b, c), t)); });
    h.setAttribute(k, out);
  }
  news.forEach(([a, b, t], i) => blendSkin(A, h.attributes, a, b, t, n0 + i));
  h.setIndex(idx); mesh.geometry = h;
}

const armWeight = (mesh) => {
  const arm = mesh.skeleton.bones.map((b) => /(Left|Right)(Arm|ForeArm|Hand)/.test(b.name)), SI = mesh.geometry.attributes.skinIndex, SW = mesh.geometry.attributes.skinWeight;
  return (i) => { let w = 0; for (let k = 0; k < 4; k++) if (arm[SI.getComponent(i, k)]) w += SW.getComponent(i, k); return w; };
};
const move = (mesh, fn) => {
  const P = mesh.geometry.attributes.position, w = armWeight(mesh);
  for (let i = 0; i < P.count; i++) { const q = fn(P.getX(i), P.getY(i), P.getZ(i), w(i), i); if (q) P.setXYZ(i, q[0], q[1], q[2]); }
  P.needsUpdate = true;
};

// ---- 1. The front hangs from the chest ---------------------------------------------------------------
function drape(all, coats, female) {
  const F = female ? WOMEN : MEN, skin = new Soup(coats), X = 13, SX = .015, Y0 = .84, SY = .02, YN = 29, dz = [];
  for (let j = 0; j < YN; j++) {
    const y = Y0 + j * SY, row = [], w = ss(F.foot[0], F.foot[1], y) * (1 - ss(F.top[0], F.top[1], y));
    for (let i = 0; i < X; i++) {
      const x = i * SX, a = skin.front(x, y), b = skin.front(-x, y); let z0 = a == null ? b : b == null ? a : (a + b) / 2;
      if (z0 == null || !w) { row.push(z0 == null ? null : 0); continue; }
      const k = lerp(table(F.waist, x), table(F.chest, x), ss(1.02, 1.24, y));
      row.push((table(F.depth, y) * k - z0) * w);
    }
    for (let i = 1; i < X; i++) row[i] ??= row[i - 1] * .7; row[0] ??= 0;
    dz.push(row);
  }
  // Even it out: the change must be smooth or it would read as a dent of its own.
  for (let pass = 0; pass < 2; pass++) for (const q of [dz.map((r) => r.slice())]) for (let j = 1; j < YN - 1; j++) for (let i = 0; i < X; i++)
    dz[j][i] = (q[j][i] * 2 + q[j - 1][i] + q[j + 1][i] + q[j][Math.max(0, i - 1)] + q[j][Math.min(X - 1, i + 1)]) / 6;
  const at = (x, y) => {
    const u = clamp(Math.abs(x) / SX, 0, X - 1.001), v = clamp((y - Y0) / SY, 0, YN - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
    return lerp(lerp(dz[j][i], dz[j][i + 1], a), lerp(dz[j + 1][i], dz[j + 1][i + 1], a), b);
  };
  const edge = female ? [.10, .15] : [.15, .19];
  for (const m of all) move(m, (x, y, z, arm) => {
    if (z < .005 || y < .84 || y > 1.4) return null;
    const w = ss(.0, .05, z) * (1 - ss(edge[0], edge[1], Math.abs(x))) * (1 - ss(.15, .6, arm));
    return w > 0 ? [x, y, z + at(x, y) * w] : null;
  });
}

// ---- 2. Room in the sleeves and trousers, and folds that catch the light -------------------------------
function ease(mesh, J, female, kind) {
  const g = mesh.geometry, N = g.attributes.normal, ax = [J.arm.z, J.arm.w], fore = J.leg.w;
  const wob = (a, b) => Math.sin(a * 2.1 + Math.sin(b * 1.7) * 1.3) * .5 + Math.sin(a * 3.7 + b * 2.3 + 1.1) * .3;
  // One soft ridge with a hollow beside it.
  const ridge = (t) => { const c = Math.cos(t); return c > 0 ? c * c : c * .45; };
  move(mesh, (x, y, z, arm, i) => {
    const sx = x < 0 ? -1 : 1, n = [N.getX(i), N.getY(i), N.getZ(i)]; let d = 0;
    if (kind === 'leg') {
      const a = Math.atan2(z - J.legZ, Math.abs(x) - J.leg.x), kn = y - J.leg.y;
      d += .005 * ss(.06, .16, y) * (1 - ss(.75, .9, y));
      d += .0065 * bump(y - .115, .06) * ridge(y * 95 + a * .9 + wob(a, sx));                          // break over the shoe
      d += .0042 * bump(kn + .02, .10) * ridge(y * 62 + Math.abs(a) * .8 + wob(a, 2 * sx));             // knee
      d += .0035 * bump(y - .72, .08) * ridge(y * 48 - Math.abs(a) * 1.1 + sx);
      d += .0035 * ss(.14, .3, y) * (1 - ss(.7, .8, y)) * bump(Math.abs(x) - J.leg.x, .012) * Math.sign(z);   // pressed crease
    } else {
      const s = ss(.45, .95, arm);
      if (s > 0) {
        const px = Math.abs(x) - J.arm.x, py = y - J.arm.y, along = px * ax[0] + py * ax[1], a = Math.atan2(z - J.armZ, -px * ax[1] + py * ax[0]);
        const cuff = female ? ss(.958, 1.00, y) : ss(.99, 1.03, y);                                      // the cuff and its buttons stay put
        d += s * cuff * (female ? .0035 : .0065) * (.55 + .45 * ss(-.2, .05, along));
        // Folds gather in the crook of the elbow and fade out round the back; each starts and ends somewhere.
        const crook = .30 + .70 * ss(-.7, .8, Math.sin(a)), patch = (q, r) => .5 + .5 * Math.sin(along * q + a * 1.9 * sx + r + sx * 1.3);
        const f = 1.15 * crook * bump(along - .005, .065) + .6 * bump(along - fore * .66, .05) * patch(31, 2) + .55 * bump(along + .14, .07) * patch(23, .4);
        d += s * cuff * (female ? .0030 : .0050) * f * ridge(along * (70 + 14 * Math.sin(a + sx)) + a * 2.3 * sx + wob(a * 1.6, along * 14 + sx) * 1.6);
        d += s * cuff * .0026 * ridge(a * 2 + along * 13 + sx + .8 * Math.sin(along * 19));
      }
      if (s < 1 && !female) {
        const back = ss(.02, -.06, z), side = ss(.08, .16, Math.abs(x)), low = ss(1.04, .78, y);
        d += (1 - s) * low * (.0030 * back + .0026 * side) * ridge(x * 58 + z * 40 + wob(y * 5, sx));
        // Drag lines from under the arm towards the buttons, slack rather than stretched.
        d += (1 - s) * .0024 * bump(y - 1.13 + (.17 - Math.abs(x)) * .55, .09) * side * ridge((y + Math.abs(x) * .7) * 74 + wob(x * 20, z * 8));
      }
    }
    return d ? [x + n[0] * d, y + n[1] * d, z + n[2] * d] : null;
  });
}

// ---- 3 and 4. Lapels, coat collar, shirt collar ---------------------------------------------------------
/** Rows from a fold line to an outer edge: a rounded roll, a flat run with a little lift, and a turned edge. */
function rolled(F, O, normal, steps, { lift = .0028, roll = .0065, root = .010, thick = .0026 } = {}, bend = null) {
  const rows = [], S = [0, .035, .08, .15, .25, .4, .55, .7, .85, .96, 1];
  for (let k = 0; k <= steps; k++) {
    const t = k / steps, f = F(t), o = O(t), n = normal(t, 0), len = f.distanceTo(o), thin = clamp(len / .03), row = [];
    row.push(f.clone().addScaledVector(n, -root * thin).lerp(o, .10));                                 // turned in behind the fold
    for (const s of S) {
      const p = bend ? bend(t, s, f, o) : f.clone().lerp(o, s), m = normal(t, s);
      const h = s === 0 ? .0012 : lift + roll * bump((s * len - .006) / .012, 1) + .0012 * Math.sin(s * Math.PI);
      row.push(p.addScaledVector(m, h * (.3 + .7 * thin)));
    }
    const e = row[row.length - 1].clone().addScaledVector(normal(t, 1), -thick - lift); row.push(e);
    rows.push(row.map((p) => [p.x, p.y, p.z]));
  }
  return rows;
}
const mirror = (rows) => rows.map((r) => r.map(([x, y, z]) => [-x, y, z]));

function lapelsAndCollar(ctx, spec) {
  const { coat, coats, remove, mats, female } = ctx;
  const S = new Soup(coats, (v) => v.some((p) => p[1] > 1.02) && v.some((p) => Math.abs(p[0]) < .22));
  const Z = (x, y) => S.front(x, y) ?? S.front(x * .9, y) ?? S.front(x, y - .01) ?? .08;
  const onCoat = (x, y) => new THREE.Vector3(x, y, Z(x, y));
  const G = spec.gorge, T = spec.tip, B = [.0015, spec.low];
  const rollX = (y) => { const t = clamp((y - B[1]) / (G[1] - B[1])); return lerp(B[0], G[0], t) + .006 * Math.sin(t * Math.PI); };
  const cache = new Map(), surf = (x, y) => { const k = Math.round(x * 1500) + ',' + Math.round(y * 1500); if (!cache.has(k)) cache.set(k, onCoat(x, y)); return cache.get(k).clone().setX(x).setY(y); };
  const nAt = (x, y) => { const e = .012, a = Z(x + e, y) - Z(Math.max(0, x - e), y), b = Z(x, y + e) - Z(x, y - e); return new THREE.Vector3(-a / (e + Math.min(e, x)), -b / (2 * e), 1).normalize(); };

  // Lapel. Its top edge is the gorge seam, out to the tip.
  const edge = spline([[B[0] + .002, B[1], 0], ...spec.edge.map((p) => [...p, 0]), [...T, 0]]);
  const F = (t) => { const y = lerp(B[1], G[1], t); return surf(rollX(y), y); };
  const O = (t) => { const p = edge(t); return surf(p.x, p.y); };
  const lap = rolled(F, O, (t, s) => { const f = F(t), o = O(t); return nAt(lerp(f.x, o.x, s), lerp(f.y, o.y, s)); }, 22, {},
    (t, s, f, o) => surf(lerp(f.x, o.x, s), lerp(f.y, o.y, s)));

  // Collar: the fold line leaves the lapel, climbs the side of the neck and crosses the nape.
  const zc = spec.neckZ, C = spec.fold, g0 = surf(G[0], G[1]);
  const fold = spline([[g0.x, g0.y, g0.z + .002], ...C]);
  const top = (phi, r) => {                       // where the coat is, r out from the neck in this direction
    for (let y = spec.neckTop; y > 1.28; y -= .004) { const q = S.radius(y, phi, zc); if (q != null && q >= r) return y; } return 1.36;
  };
  const N = 26, falls = [];
  for (let k = 0; k <= N; k++) {
    const t = k / N, f = fold(t), phi = Math.atan2(f.x, f.z - zc), rf = Math.hypot(f.x, f.z - zc);
    let r = rf + table(spec.spread, phi), y = top(phi, r);
    if (y < f.y - .046) { y = f.y - .046; r = Math.max(rf + .010, (S.radius(y, phi, zc) ?? 0) + .002); }   // no deeper than a collar is
    falls.push(new THREE.Vector3(Math.sin(phi) * r, Math.min(y + .001, f.y - .012), zc + Math.cos(phi) * r));
  }
  // From the notch to over the shoulder the edge runs in one easy line, lying on the coat.
  const K = Math.round(N * .42), tip = surf(...spec.collarTip), far = falls[K].clone();
  for (let k = 0; k < K; k++) {
    const p = tip.clone().lerp(far, k / K); p.x += .010 * Math.sin(Math.PI * k / K);
    if (k) p.y = Math.max(p.y, Math.min(fold(k / N).y - .010, top(Math.atan2(p.x, p.z - zc), Math.hypot(p.x, p.z - zc)) + .001));
    falls[k] = p;
  }
  for (let pass = 0; pass < 4; pass++) { const q = falls.map((p) => p.clone()); for (let k = 1; k < N; k++) falls[k].copy(q[k]).multiplyScalar(2).add(q[k - 1]).add(q[k + 1]).multiplyScalar(.25); falls[N].lerp(q[N - 1], .5); falls[N].x = 0; }
  const fall = (t) => { const u = clamp(t) * N, i = Math.min(N - 1, Math.floor(u)); return falls[i].clone().lerp(falls[i + 1], u - i); };
  const nc = (t) => { const f = fold(t), o = fall(t), r = new THREE.Vector3(f.x, 0, f.z - zc).normalize(), d = o.clone().sub(f).normalize(); r.y = .55; r.addScaledVector(d, -r.dot(d)).normalize(); return r.lerp(nAt(G[0] + .02, G[1]), 1 - ss(0, .22, t)).normalize(); };
  const col = rolled(fold, fall, (t, s) => nc(t), N, { root: .012, roll: .004, lift: .0032 },
    (t, s, f, o) => { const p = f.clone().lerp(o, s); p.addScaledVector(nc(t), .006 * Math.sin(Math.PI * s) * ss(.1, .4, t)); return p; });
  // The stand: inside of the collar, from the fold down behind the shirt collar.
  const stand = []; for (let k = 0; k <= N; k++) { const t = k / N, f = fold(t), n = nc(t), a = f.clone().addScaledVector(n, .0012), h = .034 * ss(.05, .4, t) + .004; const b = f.clone(); b.y -= h; b.x *= 1 + .06 * ss(.1, .5, t); b.addScaledVector(n, -.003); stand.push([a, a.clone().lerp(b, .5), b].map((p) => [p.x, p.y, p.z])); }

  const weigh = weightsFrom([coat, ...remove.filter((m) => /Coat ?collar|Storm/i.test(partName(m)))]);
  piece('Tailored outerwear lapel', coat, mats.lapel, [{ rows: lap, flip: false }, { rows: mirror(lap), flip: true }], weigh);
  const made = piece(mats.collar === mats.lapel ? 'Tailored outerwear collar' : 'Turned collar', coat, mats.collar, [{ rows: col, flip: false }, { rows: mirror(col), flip: true }, { rows: stand, flip: true }, { rows: mirror(stand), flip: false }], weigh);

  // Open the coat along the roll line, and the neckline behind the collar.
  for (const m of coats) trim(m, ([x, y, z]) => {
    if (z < .02 || y < B[1] - .005) return .02;
    return y <= G[1] ? Math.abs(x) - rollX(y) - .0035 * ss(B[1], B[1] + .03, y) : Math.max(Math.abs(x) - (G[0] + (y - G[1]) * .35), .02 - z);
  });
  return { rollX, Z, low: B[1], gorge: G, made };
}

/**
 * A collar that stands up the neck and folds over. `at(a)`, a = angle from the front, gives heights, how far it
 * falls and flares, and how far the points slant apart; `over` is cloth it must lie on (a bodice's shoulders).
 */
function neckCollar(ctx, name, mat, at, gap, skinGap, weigh, over = null, lay = null) {
  const { skinSoup, coat, neckC, neckY } = ctx, N = 56, rows = [], inner = [], S = [.12, .25, .4, .55, .7, .85, 1];
  // The shoulders spread out below the neck: follow the neck itself, and only ease out a little lower down.
  const skinR = (y, phi) => { let r = 0, n = 0; for (const d of [-.14, 0, .14]) { const v = skinSoup.radius(y, phi + d, neckC(y)); if (v != null) { r += v; n++; } } return n ? r / n : .07; };
  const cols = [];
  for (let k = 0; k <= N; k++) {
    const phi = lerp(gap, 2 * Math.PI - gap, k / N), a = Math.min(phi, 2 * Math.PI - phi), q = at(a);
    const ref = Math.min(...neckY.map((y) => skinR(y, phi)));
    const R = (y) => Math.min(skinR(Math.min(y, neckY[2]), phi), ref + Math.max(0, neckY[1] - y) * .22) + skinGap;
    cols.push({ phi, q, r0: R(q.y0), r1: Math.min(R(q.y0), Math.max(R(q.y1), ref + skinGap)) });
  }
  for (let pass = 0; pass < 3; pass++) for (const key of ['r0', 'r1']) { const v = cols.map((c) => c[key]); for (let k = 1; k < N; k++) cols[k][key] = (v[k - 1] + 2 * v[k] + v[k + 1]) / 4; }
  const fallen = cols.map(({ phi, q, r1 }) => S.map((s) => {
    const side = phi < Math.PI ? 1 : -1, p = phi + side * (q.slant || 0) * s; let r = r1 + .0052 + q.flare * s ** 1.2, y = q.y1 - .002 - q.fall * s;
    if (over) { for (let yy = 1.42; yy > y; yy -= .003) { const b = over.radius(yy, p, neckC(yy)); if (b != null && b >= r) { y = yy + .003; break; } } r = Math.max(r, (over.radius(y, p, neckC(y)) ?? 0) + .0035); }
    if (lay && s > .2) r = Math.max(r, (lay.radius(y, p, neckC(y)) ?? 0) + .0035);   // the points lie on the shirt
    return [p, r, y];
  }));
  if (over || lay) for (let pass = 0; pass < 5; pass++) { const v = fallen.map((r) => r.map((p) => p.slice())); for (let k = 1; k < N; k++) for (let i = 0; i < S.length; i++) for (const c of [1, 2]) fallen[k][i][c] = (v[k - 1][i][c] + 2 * v[k][i][c] + v[k + 1][i][c]) / 4; }
  // The highest cloth or skin found r out from the neck, so nothing below shows through.
  const lie = (soup, p, r, from, low) => { for (let y = from; y > low; y -= .002) { const b = soup.radius(y, p, neckC(y)); if (b != null && b >= r) return y; } return low; };
  if (over) for (const row of fallen) for (const p of row) p[2] = Math.max(p[2], lie(over, p[0], p[1], 1.42, 1.25) + .0045);
  if (over) for (let pass = 0; pass < 2; pass++) { const v = fallen.map((r) => r.map((p) => p.slice())); for (let k = 1; k < N; k++) for (let i = 0; i < S.length; i++) fallen[k][i][2] = Math.max(v[k][i][2], (v[k - 1][i][2] + 2 * v[k][i][2] + v[k + 1][i][2]) / 4); }
  // The shirt itself carries on over the shoulders, under the coat.
  const yoke = cols.map(({ phi, q, r0 }) => [0, .010, .020, .032, .046].map((d) => { const w = ss(.42, .75, Math.min(phi, 2 * Math.PI - phi)), r = r0 + d * w, y = lerp(q.y0 + .006, lie(skinSoup, phi, r - .003, 1.455, 1.32) + .004, w); return [Math.sin(phi) * r, y, neckC(y) + Math.cos(phi) * r]; }));
  cols.forEach(({ phi, q, r0, r1 }, k) => {
    const pt = (r, y, p = phi) => [Math.sin(p) * r, y, neckC(y) + Math.cos(p) * r];
    inner.push([pt(r0, q.y0), pt((r0 + r1) / 2, (q.y0 + q.y1) / 2), pt(r1, q.y1 - .002)]);
    const row = [pt(r1, q.y1 - .002), pt(r1 + .0012, q.y1 + .0008), pt(r1 + .0034, q.y1 + .0006), pt(r1 + .0052, q.y1 - .002)];
    for (const [p, r, y] of fallen[k]) row.push(pt(r, y, p));
    const [p, r, y] = fallen[k][S.length - 1]; row.push(pt(r - .0026, y - .0004, p));
    rows.push(row);
  });
  if (!over) piece('Shirt yoke', coat, mat, [{ rows: yoke, flip: true }], ctx.skinWeigh);   // moves with the shoulders
  return piece(name, coat, mat, [{ rows, flip: true }, { rows: inner, flip: true }], weigh);
}

// ---------------------------------------------------------------------------------------------
const LAPELS = {
  // Double-breasted: broad, peaked. Single-breasted Chesterfield and officer: longer and narrower, notched.
  Peacoat: { low: 1.155, gorge: [.060, 1.362], tip: [.146, 1.330], edge: [[.052, 1.20], [.098, 1.255]], collarTip: [.112, 1.356] },
  Porter: { low: 1.155, gorge: [.060, 1.362], tip: [.146, 1.330], edge: [[.052, 1.20], [.098, 1.255]], collarTip: [.112, 1.356] },
  Chesterfield: { low: 1.105, gorge: [.060, 1.362], tip: [.124, 1.322], edge: [[.040, 1.17], [.082, 1.245]], collarTip: [.112, 1.352] },
  Officer: { low: 1.105, gorge: [.060, 1.362], tip: [.124, 1.322], edge: [[.040, 1.17], [.082, 1.245]], collarTip: [.112, 1.352] },
  Travel: { low: 1.075, gorge: [.053, 1.345], tip: [.116, 1.300], edge: [[.038, 1.14], [.078, 1.22]], collarTip: [.104, 1.332] },
};
const MAN_NECK = { neckZ: .022, neckTop: 1.42, fold: [[.081, 1.405, .058], [.0845, 1.432, .018], [.065, 1.447, -.036], [0, 1.452, -.060]], spread: [[.6, .038], [1.5, .040], [2.4, .036], [3.2, .034]] };
const WOMAN_NECK = { neckZ: .015, neckTop: 1.395, fold: [[.069, 1.380, .050], [.0715, 1.405, .012], [.050, 1.418, -.030], [0, 1.422, -.046]], spread: [[.6, .034], [1.5, .036], [2.4, .032], [3.2, .030]] };

export function tailor(scene, name, joints) {
  const female = /Travel|Casino|Cabin|Dining/.test(name), staff = /Cabin|Dining/.test(name), all = [], skins = [];
  scene.traverse((o) => { if (!o.isSkinnedMesh || Array.isArray(o.material)) return; (/^(Skin|Nose|Iris)|Hair|Chestnut/.test(o.material.name) || /Eye|Body|lowres|Hair|\bCap\b|\bHat\b|pillbox/i.test(partName(o)) ? skins : all).push(o); });
  for (const m of all) { const g = m.geometry.clone(); for (const k in g.attributes) if (g.attributes[k].isInterleavedBufferAttribute) g.setAttribute(k, new THREE.BufferAttribute(flat(g.attributes[k]), g.attributes[k].itemSize, g.attributes[k].normalized)); m.geometry = g; }
  const find = (re) => all.filter((m) => re.test(partName(m)));
  const coats = find(name === 'Casino' ? /Casino bodice/i : female ? /Travel bodice/i : /outerwear/i);
  if (!coats.length) { console.warn('[Garments] no coat found on ' + name); return; }
  const biggest = coats.reduce((a, b) => (b.geometry.attributes.position.count > a.geometry.attributes.position.count ? b : a));
  drape(all, coats, female);
  for (const m of coats) smoothNormals(m.geometry);

  const spec = LAPELS[name], remove = [];
  const drop = (re) => { for (const m of find(re)) remove.push(m); };
  const skinSoup = new Soup(skins.filter((m) => /^Skin/.test(m.material.name)), (v) => v.every((p) => p[1] > 1.3 && p[1] < 1.52 && Math.abs(p[0]) < .2));
  const neckC = (y) => (female ? lerp(.010, .034, clamp((y - 1.34) / .10)) : lerp(.008, .026, clamp((y - 1.36) / .10)));
  const ctx = { coat: biggest, coats, remove, female, skinSoup, neckC, neckY: female ? [1.385, 1.395, 1.41] : [1.42, 1.432, 1.445], mats: {} };
  if (!female) ctx.skinWeigh = weightsFrom(skins.filter((m) => /^Skin/.test(m.material.name)), (y) => y > 1.3 && y < 1.5);
  const matOf = (re) => find(re)[0]?.material;

  if (spec) {
    const own = biggest.material, trimMat = matOf(/^Revers/i);
    ctx.mats.lapel = name === 'Porter' || name === 'Officer' ? trimMat : own;
    ctx.mats.collar = ctx.mats.lapel;
    if (name === 'Chesterfield') { ctx.mats.collar = matOf(/Coat ?collar/i).clone(); ctx.mats.collar.name = 'Velvet collar'; ctx.mats.collar.color.set(0x19171b); }
    drop(female ? /Shawl|Facing\.?0|^Facing(?!.*Cuff)|Storm/i : /Revers|Coat ?collar/i);
    const keep = remove.filter((m) => !/Cuff/i.test(partName(m))); remove.length = 0; remove.push(...keep);
    const cut = lapelsAndCollar(ctx, { ...(female ? WOMAN_NECK : MAN_NECK), ...spec });
    // The shirt, tie and knot sit back behind the opening.
    for (const m of find(/^Shirt\b(?! collar| tips)|^Shirt\d|^Tie|^Knot/i)) move(m, (x, y, z) => (z > .03 ? [x, y, z - .0085 * ss(cut.low - .02, cut.low + .05, y) * (1 - ss(1.36, 1.42, y) * .5)] : null));
    for (const m of find(/^Knot/i)) move(m, (x, y, z) => [x, y, z - .013 * ss(1.405, 1.438, y)]);   // the top turns under the collar
    if (female) {                                 // a blouse front inside the opening
      const rows = [], linen = matOf(/Blouse/i); for (let j = 0; j <= 14; j++) { const y = lerp(cut.low - .01, 1.378, j / 14), w = cut.rollX(Math.min(y, cut.gorge[1])) + .02; rows.push(Array.from({ length: 45 }, (_, i) => { const u = i / 22 - 1, x = u * w, d = Math.abs(x);
        const tuck = d < .011 ? .0016 * ss(.011, .009, d) : .0022 * Math.max(0, 1 - ((d - .011) % .0095) / .0095);   // a button band, then pin tucks
        return [x, y, cut.Z(d, Math.min(y, 1.37)) - .0085 + tuck]; })); }
      piece('Blouse front', biggest, linen, [{ rows, flip: false }], weightsFrom([biggest]));
    }
  }
  if (!female) {
    drop(/Shirt collar|Shirt tips|neckband/i);
    const linen = matOf(/Shirt collar/i), w = weightsFrom([...find(/Shirt collar|neckband/i)]);
    // The collar covers the top of the shirt front.
    for (const m of find(/^Shirt\s?\d|^Shirt$/i)) { trim(m, ([, y]) => 1.402 - y); move(m, (x, y, z) => (y > 1.33 ? [x, y, z - .019 * ss(1.325, 1.385, y)] : null)); }
    neckCollar(ctx, 'Shirt collar', linen, (a) => ({ y0: lerp(1.385, 1.405, a / Math.PI), y1: lerp(1.427, 1.463, ss(.1, 1, a / Math.PI)), fall: lerp(.052, .029, clamp(a / 1.15)), flare: lerp(.018, .006, clamp(a / 1.3)), slant: .36 * (1 - clamp(a / 1.2)) }), -.02, .0045, w, null, new Soup(find(/^Shirt\s?\d|^Shirt$/i), (v) => v.some((p) => p[1] > 1.33)));
  } else if (staff) {
    // Maids: no jacket front at all, a plain bodice with a deep turned-down collar.
    drop(/Shawl|Facing|Storm|Blouse/i); const keep = remove.filter((m) => !/Cuff/i.test(partName(m))); remove.length = 0; remove.push(...keep);
    const linen = matOf(/Storm/i) || matOf(/Blouse/i), bod = new Soup(coats, (v) => v.some((p) => p[1] > 1.24));
    neckCollar(ctx, 'Turned down collar', linen, (a) => ({
      y0: 1.372, y1: lerp(1.402, 1.418, a / Math.PI), fall: lerp(.062, .040, ss(.3, 1.2, a)),
      flare: lerp(lerp(.014, .052, ss(.2, 1.2, a)), .040, ss(1.8, 2.8, a)), slant: .34 * (1 - ss(.05, .7, a)),
    }), .05, .004, weightsFrom([biggest]), bod);
    const pin = find(/Collar pin/i)[0]; pin?.geometry.computeBoundingBox();
    const b = pin?.geometry.boundingBox.clone(), y = 1.352, dy = b && y - (b.min.y + b.max.y) / 2, dz = b && (bod.front(0, y) ?? .08) + .003 - b.min.z;
    if (b) for (const m of find(/Collar pin|Stone/i)) {   // the brooch closes the collar at the throat
      const g = m.geometry;
      const w = weightsFrom([biggest])([0, y, .09]); move(m, (px, py, pz) => [px, py + dy, pz + dz]);
      for (let i = 0; i < g.attributes.position.count; i++) for (let c = 0; c < 4; c++) for (const k of ['skinIndex', 'skinWeight']) g.attributes[k].setComponent(i, c, w[3].attributes[k].getComponent(w[4], c));
    }
  }
  for (const m of remove) m.parent.remove(m);

  for (const m of coats) { refine(m); smoothNormals(m.geometry); ease(m, joints, female, 'coat'); smoothNormals(m.geometry); }
  for (const m of find(/Trouser/i)) { refine(m); smoothNormals(m.geometry); refine(m); smoothNormals(m.geometry); ease(m, joints, female, 'leg'); smoothNormals(m.geometry); }
}
