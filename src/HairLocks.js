import { THREE } from './three.js?v=20261223-wheel1';

/**
 * Locks of hair for the Build 29/30 characters (used by BT29Hair.js).
 *
 * A head of hair is a close undercoat (the shell BT29Hair grows from the scalp) under a few hundred thin,
 * overlapping locks. Each lock is a narrow strip that starts at the scalp and is combed along the style's own
 * direction field, rising off the head and lying down again at its tip, with separate strands cut out by alpha.
 * Everything lands in the same geometry and material as the undercoat, so a head of hair stays one draw call,
 * and every style is still built once and shared by all who wear it.
 *
 * One texture serves both: v below .5 is a tiling sheet of solid strands (undercoat, coils, moustache), above it
 * are eight separate locks side by side, roots at .5 and tips at 1.
 */
export const CAP_V = (v) => 0.02 + 0.46 * v;          // 0..1 along the strands -> the solid half of the texture
export const CAP_U = 14;                              // tiles round the head
const COLS = 8;

const s01 = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
export const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

let tex = null;
export function lockTextures() {
  if (tex) return tex;
  const S = 1024, HALF = S / 2, rnd = seeded(7);
  const mk = (fill) => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = fill; x.fillRect(0, 0, S, S); x.lineCap = 'round'; return [c, x]; };
  const [cc, cx] = mk('#a6a6a6'), [ac, ax] = mk('#000');
  // Solid half (bottom of the canvas is v = 0): long fine strands, low contrast. Alpha keeps strands over a
  // low floor, so a soft edge breaks up along them while the overdriven inside stays solid.
  cx.save(); cx.beginPath(); cx.rect(0, HALF, S, HALF); cx.clip();
  ax.save(); ax.beginPath(); ax.rect(0, HALF, S, HALF); ax.clip();
  ax.fillStyle = 'rgb(23,23,23)'; ax.fillRect(0, HALF, S, HALF);
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * S, y0 = HALF - 40 + rnd() * HALF, len = 160 + rnd() * 420, lean = (rnd() - .5) * 14, w = .7 + rnd() * 1.8;
    for (const [c, style] of [[cx, `rgba(${Array(3).fill(Math.round(95 + rnd() * 150)).join()},${.3 + rnd() * .45})`], [ax, `rgba(255,255,255,${i % 3 ? 0 : .35 + rnd() * .65})`]]) {
      c.strokeStyle = style; c.lineWidth = w;
      for (const o of [-S, 0, S]) { c.beginPath(); c.moveTo(x + o, y0); c.bezierCurveTo(x + o + lean, y0 + len * .3, x + o - lean, y0 + len * .7, x + o + lean * .4, y0 + len); c.stroke(); }
    }
  }
  cx.restore(); ax.restore();
  // Locks: the same strands drawn as colour and as coverage. Roots start ragged; tips gather and part.
  const CW = S / COLS;
  for (let k = 0; k < COLS; k++) {
    const wisp = k === COLS - 1, thin = k >= 5, n = wisp ? 9 : thin ? 34 : 74, x0 = k * CW, mid = x0 + CW / 2, half = CW * (wisp ? .34 : .40);
    cx.save(); cx.beginPath(); cx.rect(x0, 0, CW, HALF); cx.clip(); ax.save(); ax.beginPath(); ax.rect(x0, 0, CW, HALF); ax.clip();
    const tips = Array.from({ length: 4 }, () => (rnd() - .5) * 1.1), sway = (rnd() - .5) * 16;
    for (let i = 0; i < n; i++) {
      const u = (rnd() + rnd()) - 1, a = lerp(u, (rnd() - .5) * 2, .55), tip = lerp(a, tips[i & 3], .55 + .3 * rnd());
      const yr = HALF - 4 - rnd() * rnd() * HALF * .17, yt = HALF * (.03 + .33 * rnd() * rnd() + .10 * Math.abs(a));
      const g = Math.round(128 + 92 * rnd()), P = [];
      for (let j = 0; j <= 12; j++) { const t = j / 12; P.push([mid + half * lerp(a, tip, t * t) * (1 - .10 * t) + sway * Math.sin(t * Math.PI) + (wisp ? 5 * Math.sin(t * 5 + i) : 0), lerp(yr, yt, t)]); }
      const w = wisp ? 2.4 : 2.6 + rnd() * 3.2;
      for (let j = 0; j < 12; j++) {
        const t = j / 12, ww = w * (1 - .72 * t * t) * Math.min(1, .45 + t * 5);
        for (const [c, st] of [[cx, `rgb(${g},${g},${g})`], [ax, '#fff']]) { c.strokeStyle = st; c.lineWidth = ww; c.beginPath(); c.moveTo(...P[j]); c.lineTo(...P[j + 1]); c.stroke(); }
      }
    }
    cx.restore(); ax.restore();
  }
  const set = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  tex = { map: set(cc, true), alpha: set(ac, false), bump: set(cc, false) };
  return tex;
}

// ---------------------------------------------------------------------------------------------
const _d = new THREE.Vector3();
/** "Where is the hair surface in this direction from the middle of the head?" over the undercoat's vertices. */
export class HeadSurface {
  /** arrays: pos/nor flat xyz, mask per vertex, wts(k) -> [[joint, weight] x4] */
  constructor(c, n, pos, nor, mask, wts) {
    Object.assign(this, { c, n, pos, nor, mask, wts }); this.cells = new Map(); this.dir = new Float32Array(n * 3); this.rad = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      this.rad[k] = _d.fromArray(pos, k * 3).sub(c).length();
      _d.normalize().toArray(this.dir, k * 3);
      const key = this.key(_d.x, _d.y, _d.z); if (!this.cells.has(key)) this.cells.set(key, []); this.cells.get(key).push(k);
    }
  }
  key(x, y, z) { return (Math.floor(x * 12) + 16) * 1024 + (Math.floor(y * 12) + 16) * 32 + Math.floor(z * 12) + 16; }
  at(p) {
    const rp = p.distanceTo(this.c), d = _d.copy(p).sub(this.c).normalize(), D = this.dir, near = [];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) {
      for (const k of this.cells.get(this.key(d.x + a / 12, d.y + b / 12, d.z + e / 12)) || []) {
        // the height counts too: under a chin the beard folds over itself
        const q = (D[k * 3] - d.x) ** 2 + (D[k * 3 + 1] - d.y) ** 2 + (D[k * 3 + 2] - d.z) ** 2 + ((this.rad[k] - rp) * 8) ** 2;
        if (near.length < 5) { near.push([q, k]); near.sort((x, y) => x[0] - y[0]); } else if (q < near[4][0]) { near[4] = [q, k]; near.sort((x, y) => x[0] - y[0]); }
      }
    }
    if (!near.length || near[0][0] > .03) return null;
    let W = 0, r = 0, m = 0; const N = new THREE.Vector3();
    for (const [q, k] of near) {
      const w = 1 / (q + 2e-5); W += w; m += this.mask[k] * w;
      r += w * this.rad[k];
      N.x += this.nor[k * 3] * w; N.y += this.nor[k * 3 + 1] * w; N.z += this.nor[k * 3 + 2] * w;
    }
    return { p: this.c.clone().addScaledVector(d, r / W), n: N.normalize(), mask: m / W, w: this.wts(near[0][1]) };
  }
}

/** Collects strips; `out` holds the arrays of the piece being built. */
export class Locks {
  constructor(out, seed = 11) { this.out = out; this.rnd = seeded(seed); this.start = out.pos.length / 3; }
  /**
   * One lock along `path`: [{p, n, w}], width in metres. tone darkens or lightens, lift(t) is its height off the path.
   */
  strip(path, width, { tone = 1, lift = () => .001, roll = 0, col = Math.floor(this.rnd() * 5), root = .62, end = .6, alpha = 1 } = {}) {
    const { pos, nor, col: C, si, sw, uv, idx } = this.out, base = pos.length / 3, n = path.length; if (n < 2) return;
    const T = new THREE.Vector3(), W = new THREE.Vector3(), q = new THREE.Vector3(), flip = this.rnd() < .5, warm = 1 + (this.rnd() - .5) * .10;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), { p, n: N, w } = path[i];
      T.copy(path[Math.min(n - 1, i + 1)].p).sub(path[Math.max(0, i - 1)].p).normalize();
      W.crossVectors(T, N).normalize().multiplyScalar(Math.cos(roll)).addScaledVector(N, Math.sin(roll));
      const half = width / 2 * lerp(lerp(root, 1, s01(t / .3)), end, s01((t - .55) / .45)), h = lift(t);
      const sh = tone * lerp(.70, 1.02, s01(t / .55));   // dark at the root, where the lock above covers it
      for (const s of [-1, 1]) {
        q.copy(p).addScaledVector(N, h).addScaledVector(W, half * s).toArray(pos, pos.length);
        const m = N.clone().addScaledVector(W, .45 * s).normalize(); nor.push(m.x, m.y, m.z);
        // towards the edge of the hair the strands thin out, a few at a time
        C.push(sh * warm, sh, sh / warm, alpha * lerp(.30, 1, s01(((path[i].mask ?? 1) + .02) / (this.soft || 1.0))));
        for (let k = 0; k < 4; k++) { si.push(w[k] ? w[k][0] : 0); sw.push(w[k] ? w[k][1] : 0); }
        uv.push((col + .5 + .47 * s * (flip ? -1 : 1)) / COLS, .505 + .49 * t);
      }
    }
    for (let i = 0; i + 1 < n; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
}

/**
 * Comb a head: roots spread evenly over the undercoat, each lock following comb(d, p) over the surface.
 * K: gap (between roots), width, len(d), comb(d, out), lift, from (least mask a root may have), stop(d)
 */
export function combHead(locks, surf, K) {
  locks.soft = K.soft;
  const { rnd } = locks, c = surf.c, order = Array.from({ length: surf.n }, (_, i) => i).filter((k) => surf.mask[k] > (K.from ?? .04) + .9 * rnd() * rnd())   // no straight row of roots along the brow;
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  // roots, kept apart; closer together and narrower along the hairline
  const taken = new Map(), G = K.gap, cell = (v) => Math.floor(v / G), roots = [];
  for (const k of order) {
    const x = surf.pos[k * 3], y = surf.pos[k * 3 + 1], z = surf.pos[k * 3 + 2], fine = surf.mask[k] < (K.fringe ?? .7), g = fine ? G * .62 : G; let ok = true;
    for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1 && ok; b++) for (let e = -1; e <= 1 && ok; e++)
      for (const o of taken.get(cell(x) + a + ',' + (cell(y) + b) + ',' + (cell(z) + e)) || []) if ((o[0] - x) ** 2 + (o[1] - y) ** 2 + (o[2] - z) ** 2 < g * g) { ok = false; break; }
    if (!ok) continue;
    const id = cell(x) + ',' + cell(y) + ',' + cell(z); if (!taken.has(id)) taken.set(id, []); taken.get(id).push([x, y, z]);
    roots.push([k, fine]);
  }
  const d = new THREE.Vector3(), t = new THREE.Vector3(), p = new THREE.Vector3(), side = new THREE.Vector3();
  for (const [k, fine] of roots) {
    p.fromArray(surf.pos, k * 3); d.copy(p).sub(c).normalize();
    if (K.sparse && d.y > -.15 && surf.mask[k] < .8 + rnd() * K.sparse) continue;   // thins out upwards into a bald crown
    const len = K.len(d) * (.75 + .5 * rnd()), segs = K.segs ?? 6, step = len / segs;
    // neighbours lean together, so the hair falls into locks instead of an even weave
    const lean = (K.lean ?? .16) * (Math.sin(p.x * 95 + p.y * 40) + Math.sin(p.z * 80 - p.y * 70 + 1.7)) + (rnd() - .5) * (K.stray ?? .22);
    const path = [];
    for (let i = 0; i <= segs; i++) {
      const s = surf.at(p); if (!s || (i > 1 && s.mask < (K.until ?? -.25))) break;
      path.push(s); d.copy(s.p).sub(c).normalize();
      if (i > 1 && K.stop?.(d)) break;
      K.comb(d, t, p); t.addScaledVector(s.n, -t.dot(s.n)); if (t.lengthSq() < 1e-4) break; t.normalize();
      side.crossVectors(t, s.n); t.addScaledVector(side, lean * (1 - .5 * i / segs)).normalize();
      p.copy(s.p).addScaledVector(t, step);
    }
    if (path.length < 3) continue;
    const wild = !fine && rnd() < (K.wild ?? .07), edge = .25 + .75 * s01(surf.mask[k] / 1.6), top = edge * (K.lift ?? .002) * (.5 + rnd()) + (wild ? K.fly ?? .002 : 0), tip = edge * (K.tip ?? .0012) * (.5 + rnd());
    locks.strip(path, K.width * (fine ? .68 : 1) * (.8 + .4 * rnd()), {
      col: wild ? 7 : fine ? 5 + Math.floor(rnd() * 2) : Math.floor(rnd() * 5),
      tone: .84 + .26 * rnd(), roll: (rnd() - .5) * (K.roll ?? .5), end: K.end ?? .6,
      lift: (u) => .0003 + top * Math.sin(Math.min(1, u * 1.25) * Math.PI * .5) * (1 - s01((u - .6) / .4)) + tip * s01((u - .5) / .5),
    });
  }
}

/** A coil of hair: a twisted rope wound inwards, with loose locks laid along it. Returns nothing; fills `locks.out`. */
export function coil(locks, { ctr, dir, r, turns = 2, thick = .012, joint }) {
  const { pos, nor, col, si, sw, uv, idx } = locks.out, rnd = locks.rnd;
  const up = Math.abs(dir.y) > .9 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
  const ex = new THREE.Vector3().crossVectors(up, dir).normalize(), ey = new THREE.Vector3().crossVectors(dir, ex), w = [[joint, 1]];
  const vert = (q, N, sh, u, v) => { q.toArray(pos, pos.length); nor.push(N.x, N.y, N.z); col.push(sh, sh, sh, 14); si.push(joint, 0, 0, 0); sw.push(1, 0, 0, 0); uv.push(u, CAP_V(v)); };
  const place = (x, y, z, out = new THREE.Vector3()) => out.copy(ctr).addScaledVector(ex, x).addScaledVector(ey, y).addScaledVector(dir, z);
  // the core that closes the gaps between the turns
  { const base = pos.length / 3, A = 10, B = 22, q = new THREE.Vector3(), N = new THREE.Vector3();
    for (let a = 0; a <= A; a++) for (let b = 0; b <= B; b++) {
      const th = a / A * Math.PI, ph = b / B * Math.PI * 2, x = Math.sin(th) * Math.cos(ph), y = Math.sin(th) * Math.sin(ph), z = Math.cos(th);
      N.set(0, 0, 0).addScaledVector(ex, x).addScaledVector(ey, y).addScaledVector(dir, z);
      vert(place(x * r[0] * .74, y * r[1] * .74, z * r[2] * .55, q), N, .62, b / B * 3, a / A);
    }
    for (let a = 0; a < A; a++) for (let b = 0; b < B; b++) { const i = base + a * (B + 1) + b, j = i + B + 1; idx.push(i, j, i + 1, i + 1, j, j + 1); } }
  // the rope: outside turn at the head, rising to the middle
  const M = Math.round(turns * 18), R = 9, C = [], at = (t) => {
    const ph = t * turns * Math.PI * 2 + .6, k = lerp(1, .16, Math.pow(t, 1.15)), fat = lerp(1, .8, t);
    return { p: place(Math.cos(ph) * (r[0] - thick * .55) * k, Math.sin(ph) * (r[1] - thick * .55) * k, lerp(-.25, .62, s01(t)) * r[2]), fat: thick * fat * Math.min(1, .35 + t * 9) * (t > .96 ? .7 : 1) };
  };
  for (let i = 0; i <= M; i++) C.push(at(i / M));
  const frame = (i) => { const T = C[Math.min(M, i + 1)].p.clone().sub(C[Math.max(0, i - 1)].p).normalize(), O = C[i].p.clone().sub(ctr); O.addScaledVector(dir, r[2] * .55); O.addScaledVector(T, -O.dot(T)).normalize(); return { T, O, S: new THREE.Vector3().crossVectors(T, O) }; };
  const base = pos.length / 3, F = C.map((_, i) => frame(i));
  for (let i = 0; i <= M; i++) for (let j = 0; j <= R; j++) {
    const a = j / R * Math.PI * 2, tw = a + i / M * turns * 2.2, N = F[i].O.clone().multiplyScalar(Math.cos(a)).addScaledVector(F[i].S, Math.sin(a));
    // two plies: a shallow waist runs round the rope as it twists
    const ply = 1 - .10 * Math.pow(Math.abs(Math.cos(tw * 1)), 6);
    vert(C[i].p.clone().addScaledVector(N, C[i].fat * .62 * ply), N, lerp(.55, 1, s01(Math.cos(a) * .6 + .55)) * (ply < .95 ? .86 : 1), j / R * 1.6 + i / M * turns * .5, i / M);
  }
  for (let i = 0; i < M; i++) for (let j = 0; j < R; j++) { const a = base + i * (R + 1) + j, b = a + R + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  // loose locks along the rope
  for (let k = 0; k < turns * 26; k++) {
    const i0 = Math.floor(rnd() * (M - 8)), a = (rnd() - .5) * 2.6, path = [];
    for (let s = 0; s <= 6; s++) { const i = Math.min(M, i0 + s), aa = a + s * .11, N = F[i].O.clone().multiplyScalar(Math.cos(aa)).addScaledVector(F[i].S, Math.sin(aa)); path.push({ p: C[i].p.clone().addScaledVector(N, C[i].fat * .62), n: N, w }); }
    locks.strip(path, .009 * (.7 + .6 * rnd()), { tone: .86 + .28 * rnd(), lift: (u) => .0004 + .0012 * Math.sin(u * Math.PI), roll: (rnd() - .5) * .3 });
  }
}
