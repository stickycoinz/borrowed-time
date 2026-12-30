import { THREE } from './three.js?v=20261223-wheel1';

/**
 * Fabric, folds and stitching for the Build 29/30 clothes. The models ship with flat colours and no texture
 * coordinates, so everything here is measured on the garment's REST pose, which is in metres:
 *  - weave: a generated texture per fabric (twill, herringbone, tweed check, velvet, poplin, silk, leather...);
 *  - folds: a crease map laid across sleeves and trousers and down skirts, deeper as the elbow or knee bends;
 *  - tailoring: side, back, sleeve and trouser seams, and top-stitching along the garment's real edges.
 * No vertex moves here: the cut of the clothes is changed once, at load, in Garments.js; the body never is.
 */
const S = 512;
const fract = (x) => x - Math.floor(x);
const hash = (x, y, s) => fract(Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453);
/** The same few random numbers are asked for hundreds of thousands of times: worked out once. */
const grids = new Map(); let lastG = null, lx = 0, ly = 0, ls = 0;
function lattice(px, py, s) {
  if (px === lx && py === ly && s === ls) return lastG; lx = px; ly = py; ls = s;
  if (!Number.isInteger(px) || !Number.isInteger(py) || px * py > 66000) return lastG = null;
  const k = px + '_' + py + '_' + s; let G = grids.get(k); if (!G) { G = new Float64Array(px * py); for (let y = 0; y < py; y++) for (let x = 0; x < px; x++) G[y * px + x] = hash(x, y, s); grids.set(k, G); }
  return lastG = G;
}
// Value noise that repeats every (px, py) cells.
function noise(x, y, px, py, s) {
  const x0 = Math.floor(x), y0 = Math.floor(y); let u = x - x0, v = y - y0;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const m = (a, b) => ((a % b) + b) % b, G = lattice(px, py, s), h = G ? (i, j) => G[m(y0 + j, py) * px + m(x0 + i, px)] : (i, j) => hash(m(x0 + i, px), m(y0 + j, py), s);
  return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v;
}
const fbm = (u, v, fx, fy, s, o = 3) => { let a = 0, k = 0.5, t = 0; for (let i = 0; i < o; i++) { a += k * noise(u * fx, v * fy, fx, fy, s + i); t += k; k *= 0.5; fx *= 2; fy *= 2; } return a / t; };

/** f(u,v) -> [height, shade, roughness]. Packs slope in RG (tile units / K), shade/2 in B, roughness in A. */
function bake(f, K, even = '') {
  const H = new Float32Array(S * S), d = new Uint8Array(S * S * 4), C = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const [h, c, r] = f(x / S, y / S), i = y * S + x;
    H[i] = h; C[i] = c; d[i * 4 + 3] = Math.max(0, Math.min(255, r * 255));
  }
  // Even out rows ('r') and columns ('c'): a tile that is darker along one row shows as a grid from afar.
  for (const Q of [C, H]) { let all = 0; for (const c of Q) all += c / Q.length;
  for (const [k, at] of [['r', (a, b) => a * S + b], ['c', (a, b) => b * S + a]]) if (even.includes(k)) for (let a = 0; a < S; a++) {
    let m = 0; for (let b = 0; b < S; b++) m += Q[at(a, b)] / S;
    for (let b = 0; b < S; b++) Q[at(a, b)] += all - m;
  } }
  for (let i = 0; i < C.length; i++) d[i * 4 + 2] = Math.max(0, Math.min(255, C[i] * 127.5));
  const w = S - 1;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x;
    const gx = (H[y * S + ((x + 1) & w)] - H[y * S + ((x - 1) & w)]) * S / 2, gy = (H[((y + 1) & w) * S + x] - H[((y - 1) & w) * S + x]) * S / 2;
    d[i * 4] = Math.max(0, Math.min(255, 127.5 + gx / K * 127.5)); d[i * 4 + 1] = Math.max(0, Math.min(255, 127.5 + gy / K * 127.5));
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
const TAU = Math.PI * 2, rib = (t) => Math.abs(Math.sin(t * Math.PI));
const line = (t, c, w) => { const d = Math.abs(fract(t - c + 0.5) - 0.5); return Math.max(0, 1 - d / w); };

// size = metres per tile, bump = slope strength, rough = base roughness, fuzz = soft bright edge of a napped cloth.
const FABRICS = {
  twill: { size: 0.032, K: 60, bump: 0.5, rough: 0.96, fuzz: 0.35, f(u, v) {
    const r = rib((u + v) * 16), y = noise(u * 64, v * 64, 64, 64, 3), m = fbm(u, v, 8, 8, 9);
    return [r * 0.8 + y * 0.25, 0.80 + 0.22 * r + 0.16 * (y - 0.5) + 0.07 * (m - 0.5), 1]; } },
  herringbone: { size: 0.036, K: 60, bump: 0.5, rough: 0.96, fuzz: 0.4, f(u, v) {
    const col = Math.floor(u * 4), du = fract(u * 4), up = col % 2 ? du : 1 - du;
    const r = rib(v * 20 + up * 5), y = noise(u * 90, v * 90, 90, 90, 5), gap = Math.max(line(du, 0, 0.05), 0);
    return [r * 0.8 + y * 0.2 - gap * 0.5, (0.76 + 0.34 * r + 0.24 * (y - 0.5) - 0.2 * gap) * (col % 2 ? 0.965 : 1.035), 1]; } },
  tweed: { size: 0.064, K: 60, bump: 0.5, rough: 0.97, fuzz: 0.4, f(u, v) {
    const r = rib((u + v) * 26), y = noise(u * 100, v * 100, 100, 100, 7), n = noise(u * 34, v * 34, 34, 34, 11);
    const a = Math.max(line(u, 0.25, 0.018), line(v, 0.25, 0.018)), b = Math.max(line(u, 0.75, 0.03), line(v, 0.75, 0.03));
    return [r * 0.6 + y * 0.5, 0.82 + 0.18 * r + 0.34 * (y - 0.5) + 0.2 * (n - 0.5) + 0.55 * a * (0.6 + 0.4 * r) - 0.32 * b, 1]; } },
  plain: { size: 0.026, K: 60, bump: 0.24, rough: 0.92, fuzz: 0.12, f(u, v) {
    const a = rib(u * 32), b = rib(v * 32), over = (Math.floor(u * 32) + Math.floor(v * 32)) % 2 ? a : b;
    const slub = noise(u * 6, v * 90, 6, 90, 4) * 0.5 + noise(u * 90, v * 6, 90, 6, 6) * 0.5;
    return [over * 0.7 + slub * 0.4, 0.93 + 0.08 * over + 0.12 * (slub - 0.5), 1]; } },
  silk: { size: 0.03, K: 60, bump: 0.28, rough: 0.46, fuzz: 0.05, f(u, v) {
    const r = rib(v * 18), y = noise(u * 5, v * 72, 5, 72, 8);
    return [r * 0.7, 0.88 + 0.16 * r + 0.14 * (y - 0.5), 0.85 + 0.15 * y]; } },
  velvet: { size: 0.15, K: 40, bump: 0.14, rough: 0.92, fuzz: 1.5, f(u, v) {
    const p = noise(u * 170, v * 170, 170, 170, 2), c = fbm(u, v, 5, 4, 13, 4);
    return [p * 0.25 + c * 0.35, 0.72 + 0.28 * p + 0.75 * (c - 0.35), 0.9 + 0.1 * c]; } },
  // Evening gown: a figured silk velvet, small scrolling leaves a shade glossier than the ground.
  brocade: { size: 0.10, K: 40, bump: 0.22, rough: 0.78, fuzz: 1.2, f(u, v) {
    const p = noise(u * 150, v * 150, 150, 150, 2);
    // An S-curved stem with paired teardrop leaves and a bud, half-dropped and mirrored like a woven repeat.
    const motif = (uu, vv, fl) => { const x = (fract(uu) - 0.5) * fl, y = fract(vv) - 0.5, sx = 0.10 * Math.sin(y * TAU); let m = 0;
      m = Math.max(m, 1 - Math.abs(x - sx) / 0.011);
      for (let i = 0; i < 6; i++) { const y0 = -0.42 + i * 0.155, x0 = 0.10 * Math.sin(y0 * TAU), sd = i % 2 ? 1 : -1;
        const dx = (x - x0) * sd, dy = y - y0, c = 0.80, q = 0.60, l = dx * c + dy * q, t = -dx * q + dy * c - 0.35 * l * (l > 0 ? l : 0);
        const w = l > 0 && l < 0.17 ? 0.036 * Math.sin(Math.PI * Math.pow(l / 0.17, 0.7)) : 0;
        if (w > 0) m = Math.max(m, Math.min(1, (w - Math.abs(t)) * 90) * (Math.abs(t) < 0.004 ? 0.35 : 1)); }
      return Math.max(0, Math.min(1, m)); };
    const m = Math.max(motif(u * 2, v, 1), motif(u * 2 + 0.5, v + 0.5, -1));
    return [m * 0.5 + p * 0.12, 0.80 + 0.2 * p + 0.42 * m, 1 - 0.38 * m]; } },
  felt: { size: 0.06, K: 60, bump: 0.2, rough: 0.94, fuzz: 0.5, f(u, v) {
    const a = fbm(u, v, 30, 30, 21, 3); return [a, 0.78 + 0.44 * a, 1]; } },
  leather: { size: 0.05, K: 60, bump: 0.22, rough: 0.4, fuzz: 0, f(u, v) {
    const a = noise(u * 56, v * 56, 56, 56, 31), b = noise(u * 34 + a, v * 34, 34, 34, 33), g = Math.pow(1 - Math.abs(2 * b - 1), 4);
    return [-g * 0.8 + a * 0.15, 1.04 - 0.22 * g, 0.85 + 0.15 * g]; } },
  braid: { size: 0.012, K: 40, bump: 0.55, rough: 0.36, fuzz: 0, f(u, v) {
    const du = fract(u * 2), up = du < 0.5 ? du : 1 - du, r = rib(v * 4 + up * 4), th = rib((v * 4 + up * 4) * 5);
    return [r * 0.8 + th * 0.12, 0.62 + 0.5 * r, 1]; } },
};
const FABRIC_OF = [
  [/gold/i, 'braid'], [/Calf|calf|Heel/, 'leather'], [/Poplin|linen|Porcelain/i, 'plain'], [/Repp|satin/i, 'silk'],
  [/Velvet/i, 'velvet'], [/Flannel/i, 'herringbone'], [/Oxford/i, 'tweed'], [/Dove/i, 'felt'],
  [/Charcoal|twill|serge|Claret|Blue gray|Bottle|wool/i, 'twill'],
];
export function fabricOf(matName, body) {
  if (/Skin|Nose|Iris|Hair|Chestnut|Nickel|Enamel/i.test(matName)) return null;
  const k = FABRIC_OF.find(([re]) => re.test(matName))?.[1] || null;
  return k === 'velvet' && body === 'Casino' ? 'brocade' : k;
}
const maps = new Map();
const mapOf = (k) => { if (!maps.has(k)) maps.set(k, bake((u, v) => FABRICS[k].f(u, v), FABRICS[k].K, { twill: 'rc', herringbone: 'r', plain: 'rc', silk: 'c', velvet: 'rc', felt: 'rc' }[k])); return maps.get(k); };

// Pull folds running along u: separate soft ridges, bowed and tapered to nothing at both ends, each with
// a hollow beneath it. (Plain noise here reads as rippled sand, not cloth.)
const CREASE_K = 14;
const PULLS = Array.from({ length: 15 }, (_, i) => { const r = (k) => hash(i * 3.7 + 1, k * 5.3 + 2, 61); return {
  u: r(1), v: (i + 0.8 * r(2)) / 15, len: 0.17 + 0.20 * r(3), w: 0.024 + 0.030 * r(4), tilt: (r(5) - 0.5) * 0.42, bow: (r(6) - 0.5) * 0.5, h: 0.5 + 0.5 * r(7) }; });
const wrap = (d) => d - Math.round(d);
let creaseTex = null;
const creases = () => (creaseTex ||= bake((u, v) => {
  let h = 0;
  for (const p of PULLS) {
    const du = wrap(u - p.u), a = du / p.len; if (a < -1 || a > 1) continue;
    const taper = (1 - a * a) ** 2, w = p.w * (0.55 + 0.45 * taper);
    const d = wrap(v - p.v - p.tilt * du - p.bow * du * du) / w; if (d < -4 || d > 4) continue;
    h += p.h * taper * (Math.exp(-d * d) - 0.55 * Math.exp(-(d - 1.7) * (d - 1.7) * 0.7));
  }
  h += (fbm(u, v, 3, 5, 41, 2) - 0.5) * 0.22;
  return [h * 0.62, 1 + 0.42 * Math.max(-1, Math.min(0.6, h)), 1];
}, CREASE_K));

// ---------------------------------------------------------------------------------------------
/** Per-vertex tailoring data, before garment pieces are merged: distance to the piece's nearest open edge,
 *  distance along that edge (for the stitches), sleeve weight, and +1 skirt / -1 trouser. */
export function addClothAttribute(mesh, body) {
  const g = mesh.geometry;
  if (g.attributes.btCloth || !fabricOf(mesh.material?.name || '', body)) return;
  const P = g.attributes.position, n = P.count, I = g.index?.array || Array.from({ length: n }, (_, i) => i);
  const ids = new Int32Array(n), key = new Map(), pos = [];
  for (let i = 0; i < n; i++) {
    const k = Math.round(P.getX(i) * 2e4) + '_' + Math.round(P.getY(i) * 2e4) + '_' + Math.round(P.getZ(i) * 2e4);
    if (!key.has(k)) { key.set(k, pos.length); pos.push([P.getX(i), P.getY(i), P.getZ(i)]); }
    ids[i] = key.get(k);
  }
  const E = new Map(), N = pos.length;
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) {
    const a = ids[I[t + e]], b = ids[I[t + (e + 1) % 3]]; if (a === b) continue;
    const k = Math.min(a, b) * N + Math.max(a, b); E.set(k, (E.get(k) || 0) + 1);
  }
  const next = new Map(), segs = [];
  for (const [k, c] of E) if (c === 1) { const a = Math.floor(k / N), b = k % N; for (const [p, q] of [[a, b], [b, a]]) { if (!next.has(p)) next.set(p, []); next.get(p).push(q); } }
  // Walk each edge loop so stitches are spaced by real length along it.
  const arc = new Map(), done = new Set();
  const len = (a, b) => Math.hypot(pos[a][0] - pos[b][0], pos[a][1] - pos[b][1], pos[a][2] - pos[b][2]);
  for (const s0 of next.keys()) {
    if (arc.has(s0)) continue;
    let cur = s0, s = 0; arc.set(cur, 0);
    for (;;) {
      const to = next.get(cur).find((q) => !done.has(Math.min(cur, q) * N + Math.max(cur, q))); if (to == null) break;
      done.add(Math.min(cur, to) * N + Math.max(cur, to));
      const l = len(cur, to); segs.push([cur, to, s, l]); s += l;
      if (arc.has(to)) break;
      arc.set(to, s); cur = to;
    }
  }
  const D = new Float32Array(N).fill(0.2), A = new Float32Array(N);
  // An edge whose middle is further off than the best so far plus half its length cannot be nearer: that leaves a handful.
  const M = segs.length, F = new Float64Array(M * 8);
  segs.forEach(([a, b, s, l], j) => { const q = pos[a], r = pos[b]; F.set([q[0], q[1], q[2], r[0] - q[0], r[1] - q[1], r[2] - q[2], s, l], j * 8); });
  for (let i = 0; i < N; i++) {
    const [X, Y, Z] = pos[i]; let best = 0.2, at = 0;
    for (let j = 0; j < M * 8; j += 8) {
      const x = X - F[j], y = Y - F[j + 1], z = Z - F[j + 2], dx = F[j + 3], dy = F[j + 4], dz = F[j + 5], l = F[j + 7], far = best + l * 0.5;
      const mx = x - dx * 0.5, my = y - dy * 0.5, mz = z - dz * 0.5; if (mx * mx + my * my + mz * mz > far * far) continue;
      const t = Math.max(0, Math.min(1, (x * dx + y * dy + z * dz) / (l * l || 1))), ex = x - dx * t, ey = y - dy * t, ez = z - dz * t, d = Math.sqrt(ex * ex + ey * ey + ez * ez);
      if (d < best) { best = d; at = F[j + 6] + l * t; }
    }
    D[i] = best; A[i] = at;
  }
  const name = mesh.name + ' ' + (mesh.parent?.name || '');
  const low = /Trouser/i.test(name) ? -1 : /skirt|Hem|Gored/i.test(name) ? 1 : 0;
  const arm = mesh.skeleton.bones.map((b) => /(Left|Right)(Arm|ForeArm|Hand)/.test(b.name));
  const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    let w = 0; for (let k = 0; k < 4; k++) if (arm[SI.getComponent(i, k)]) w += SW.getComponent(i, k);
    out.set([D[ids[i]], A[ids[i]], low ? 0 : w, low], i * 4);
  }
  g.setAttribute('btCloth', new THREE.BufferAttribute(out, 4));
}

/**
 * Drop the upper-body skin that lies under cloth, so it can never poke through a raised or bent arm.
 * A skin point counts as covered when a garment lies just outside it in the rest pose; the last 3 cm before
 * any opening (neck, cuff, short sleeve) is kept. Legs go too where trousers or a skirt always cover them.
 * Hands, head, neck and ankles are never touched.
 */
export function cullHiddenSkin(root, body) {
  const REACH = 0.045, C = 0.03, cells = new Map(), skins = [];
  const put = (k, t) => { const c = cells.get(k); if (c) c.push(t); else cells.set(k, [t]); };
  const cell = (v) => Math.floor(v / C) + 64, code = (x, y, z) => (x * 256 + y) * 256 + z;
  root.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    if (/^Skin/.test(o.material?.name)) { skins.push(o); return; }
    if (!o.geometry.attributes.btCloth) return;
    const P = o.geometry.attributes.position, I = o.geometry.index.array;
    for (let t = 0; t < I.length; t += 3) {
      const v = [0, 1, 2].map((k) => [P.getX(I[t + k]), P.getY(I[t + k]), P.getZ(I[t + k])]);
      const lo = [0, 1, 2].map((k) => cell(Math.min(v[0][k], v[1][k], v[2][k]))), hi = [0, 1, 2].map((k) => cell(Math.max(v[0][k], v[1][k], v[2][k])));
      for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) put(code(x, y, z), v);
    }
  });
  const hit = (o, d, [a, b, c]) => {   // ray against triangle, both faces; starts 1 cm inside the skin
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const p = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], det = e[0] * p[0] + e[1] * p[1] + e[2] * p[2];
    if (Math.abs(det) < 1e-12) return false;
    const s = [o[0] - a[0], o[1] - a[1], o[2] - a[2]], u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det; if (u < 0 || u > 1) return false;
    const q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], w = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (w < 0 || u + w > 1) return false;
    const t = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / det; return t >= 0 && t <= REACH + 0.01;
  };
  let cut = 0;
  for (const mesh of skins) {
    const g = mesh.geometry, P = g.attributes.position, Nn = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, n = P.count;
    const up = mesh.skeleton.bones.map((b) => /Spine|Shoulder|(Left|Right)(Arm|ForeArm)$/.test(b.name));
    const legs = mesh.skeleton.bones.map((b) => /Hips|Leg/.test(b.name)), skirted = /Travel|Casino|Cabin|Dining/.test(body);
    const foot = mesh.skeleton.bones.map((b) => /Foot|Toe/.test(b.name)), sleeved = body !== 'Casino';
    const cov = new Uint8Array(n), open = new Map();
    for (let i = 0; i < n; i++) {
      let w = 0; for (let k = 0; k < 4; k++) if (up[SI.getComponent(i, k)]) w += SW.getComponent(i, k);
      const p = [P.getX(i), P.getY(i), P.getZ(i)], d = [Nn.getX(i), Nn.getY(i), Nn.getZ(i)];
      let f = 0; for (let k = 0; k < 4; k++) if (foot[SI.getComponent(i, k)]) f += SW.getComponent(i, k);
      // Inside a shoe, or inside a buttoned coat or bodice (the armpit is too far from the cloth for the ray).
      // Legs: always inside trousers (the ankle stays, it shows on a run), or inside a skirt down to just above the knee.
      let lg = 0; for (let k = 0; k < 4; k++) if (legs[SI.getComponent(i, k)]) lg += SW.getComponent(i, k);
      if ((lg > 0.8 && p[1] < 1.0 && p[1] > (skirted ? 0.55 : 0.28)) || (f > 0.8 && p[1] < 0.10) || (sleeved && w > 0.85 && p[1] > 1.0 && p[1] < 1.32 && Math.abs(p[0]) < 0.32)) cov[i] = 1;
      else if (w > 0.85) {
        const o = p.map((v, k) => v - d[k] * 0.01), seen = new Set();
        for (let s = 0; s <= REACH + 0.01 && !cov[i]; s += 0.009) {
          const k = code(cell(o[0] + d[0] * s), cell(o[1] + d[1] * s), cell(o[2] + d[2] * s)); if (seen.has(k)) continue; seen.add(k);
          for (const t of cells.get(k) || []) if (hit(o, d, t)) { cov[i] = 1; break; }
        }
      }
      if (!cov[i]) { const k = code(...p.map(cell)); if (!open.has(k)) open.set(k, []); open.get(k).push(p); }
    }
    const hide = new Uint8Array(n);
    for (let i = 0; i < n; i++) if (cov[i]) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), cx = cell(x), cy = cell(y), cz = cell(z); let near = false;
      for (let a = -1; a <= 1 && !near; a++) for (let b = -1; b <= 1 && !near; b++) for (let c = -1; c <= 1 && !near; c++)
        for (const q of open.get(code(cx + a, cy + b, cz + c)) || []) if ((q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2 < 9e-4) { near = true; break; }
      hide[i] = near ? 0 : 1;
    }
    const I = g.index.array, keep = [];
    for (let t = 0; t < I.length; t += 3) if (hide[I[t]] && hide[I[t + 1]] && hide[I[t + 2]]) cut++; else keep.push(I[t], I[t + 1], I[t + 2]);
    const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]);
    h.setIndex(keep); h.boundingBox = g.boundingBox; h.boundingSphere = g.boundingSphere; mesh.geometry = h;
  }
  // Trouser tops under a coat are not drawn. A short coat rides up in a crouch, so there only the waist and seat go.
  const waist = /Peacoat|Porter/.test(body) ? 0.93 : 0.79;
  if (/Peacoat|Chesterfield|Porter|Officer/.test(body)) root.traverse((o) => {
    const g = o.geometry, c = g?.attributes.btCloth; if (!o.isSkinnedMesh || !c) return;
    const P = g.attributes.position, I = g.index.array, keep = [], top = (i) => c.getW(i) < -0.5 && P.getY(i) > (P.getZ(i) < -0.03 ? 0.79 : waist);
    for (let t = 0; t < I.length; t += 3) if (top(I[t]) && top(I[t + 1]) && top(I[t + 2])) cut++; else keep.push(I[t], I[t + 1], I[t + 2]);
    if (keep.length === I.length) return;
    const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]);
    h.setIndex(keep); h.boundingBox = g.boundingBox; h.boundingSphere = g.boundingSphere; o.geometry = h;
  });
  return cut;
}

/** Rest-pose joint positions the folds gather at. */
export function clothJoints(root) {
  let sk = null; root.traverse((o) => { if (o.isSkinnedMesh) sk ||= o.skeleton; });
  const at = (re) => { const i = sk.bones.findIndex((b) => re.test(b.name)); return new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()); };
  const sh = at(/LeftArm$/), el = at(/LeftForeArm$/), wr = at(/LeftHand$/), kn = at(/LeftLeg$/), hip = at(/LeftUpLeg$/);
  const ax = new THREE.Vector2(Math.abs(wr.x) - Math.abs(sh.x), wr.y - sh.y).normalize();
  return { arm: new THREE.Vector4(Math.abs(el.x), el.y, ax.x, ax.y), leg: new THREE.Vector4(Math.abs(kn.x), kn.y, hip.y, el.distanceTo(wr)), armZ: el.z, legZ: kn.z };
}

const VERT_HEAD = `attribute vec4 btCloth; varying vec4 vCloth; varying vec3 vRest, vRestN, vRx, vRy, vRz;\n`;
const VERT_BODY = `
  vCloth = btCloth; vRest = position; vRestN = normal;
  { mat3 btR = mat3(1.);
  #ifdef USE_SKINNING
    btR = mat3(skinMatrix);
  #endif
  btR = normalMatrix * btR; vRx = btR[0]; vRy = btR[1]; vRz = btR[2]; }
`;
const FRAG_HEAD = `
varying vec4 vCloth; varying vec3 vRest, vRestN, vRx, vRy, vRz;
uniform sampler2D btWeave, btCrease;
uniform vec4 btFab;    // 1/tile, slope, fuzz, roughness
uniform vec4 btTrim;   // stitch strength, pinstripe, fold strength, tailored seams
uniform vec4 btArm, btLeg, btBend;   // btBend: left/right elbow, left/right knee, 0 straight .. 1 folded
uniform vec2 btAxisZ, btCoat;   // btCoat: houndstooth check, half-belt across the back
float btG(float x, float w) { x /= w; return exp(-x * x); }
// A line at f = 0, w metres wide, that fades instead of shimmering once it is thinner than a pixel.
float btLine(float f, float w) { float a = max(fwidth(f), 1e-5); return (1. - smoothstep(w * .5, w * .5 + a, abs(f))) * min(1., w / a); }
// Houndstooth: the check a 4-and-4 twill makes of two colours, 1 light .. 0 dark, settling to grey far off.
float btHound(vec2 uv) {
  uv /= .0125; float aa = max(fwidth(uv.x), fwidth(uv.y)); vec2 f = fract(uv);
  float d = fract((uv.x + uv.y) * 4. * .5), w = max(aa * 2., .02), diag = smoothstep(.25 - w, .25 + w, abs(d - .5));
  float ax = smoothstep(.5 - aa, .5 + aa, f.x) * (1. - smoothstep(1. - aa, 1., f.x)), ay = smoothstep(.5 - aa, .5 + aa, f.y) * (1. - smoothstep(1. - aa, 1., f.y));
  float v = mix(mix(0., diag, ay), mix(diag, 1., ay), ax); return mix(v, .5, smoothstep(.25, .7, aa));
}
vec3 btGrad; float btShade, btRough, btStitch, btGroove;
void btCloth() {
  vec3 p = vRest, n = normalize(vRestN); float sx = p.x < 0. ? -1. : 1.;
  bool sleeve = vCloth.z > .5; float leg = step(vCloth.w, -.5), skirt = step(.5, vCloth.w);
  // Sleeves get their own frame: y runs up the arm, 0 at the elbow.
  vec2 ax = vec2(-btArm.z, -btArm.w);
  vec3 q = p, m = n;
  if (sleeve) {
    vec2 a = vec2(abs(p.x), p.y) - btArm.xy; q = vec3(a.x * ax.y - a.y * ax.x, dot(a, ax), p.z);
    m = vec3(n.x * sx * ax.y - n.y * ax.x, n.x * sx * ax.x + n.y * ax.y, n.z);
  }
  vec3 w = pow(abs(m), vec3(4.)); w.y *= sleeve ? 0. : 1.; w /= w.x + w.y + w.z;
  float sz = btFab.x;
  vec4 wf = texture2D(btWeave, q.xy * sz, .9), ws = texture2D(btWeave, q.zy * sz, .9), wt = texture2D(btWeave, q.xz * sz, .9);
  vec2 gf = (wf.xy * 2. - 1.) * btFab.y, gs = (ws.xy * 2. - 1.) * btFab.y, gt = (wt.xy * 2. - 1.) * btFab.y;
  vec3 g = vec3(gf.x * w.z + gt.x * w.y, gf.y * w.z + gs.y * w.x, gs.x * w.x + gt.y * w.y);
  btShade = 2. * dot(vec3(ws.z, wt.z, wf.z), w); btRough = dot(vec3(ws.w, wt.w, wf.w), w);

  // Folds. ch: creases across a limb. cv: folds hanging down.
  float bE = p.x > 0. ? btBend.x : btBend.y, bK = p.x > 0. ? btBend.z : btBend.w, ch, cv = 0.;
  if (sleeve) ch = .20 + btG(q.y, .075) * (.45 + 1.5 * bE) + .55 * btG(q.y + btLeg.w * .82, .05) + .35 * smoothstep(.10, .26, q.y);
  else if (leg > .5) { ch = .13 + btG(p.y - btLeg.y, .085) * (.35 + 1.5 * bK) + .75 * btG(p.y - .10, .055) + .8 * btG(p.y - btLeg.z + .02, .07) * (.5 + bK); }
  else if (skirt > .5) { ch = .10 + .5 * btG(p.y - .98, .05); cv = .30 + 1.15 * smoothstep(1., .35, p.y); }
  else { ch = .10 + .42 * btG(p.y - 1.05, .07) + .5 * btG(p.y - 1.26, .07) * smoothstep(.08, .17, abs(p.x)); cv = .95 * smoothstep(.98, .62, p.y); }
  cv *= 1. - .72 * smoothstep(.25, .8, max(btBend.z, btBend.w)) * smoothstep(.2, .6, min(btBend.z, btBend.w));   // seated: the lap pulls it flat
  ch *= btTrim.z; cv *= btTrim.z;
  vec2 cs = vec2(1. / .24, 1. / .17);
  float off = sleeve ? sx * .31 : leg * sx * .17;
  vec4 cf = texture2D(btCrease, q.xy * cs + vec2(off, off * 1.7)), cd = texture2D(btCrease, q.zy * cs + vec2(off + .43, off * 1.7 + .2));
  vec2 hf = (cf.xy * 2. - 1.) * ch * .44, hd = (cd.xy * 2. - 1.) * ch * .44;
  g += vec3(hf.x * w.z, hf.y * w.z + hd.y * w.x, hd.x * w.x);
  float hollow = mix(1., 2. * (cf.z * w.z + cd.z * (w.x + w.y)), min(.55, ch * .42));
  if (cv > .02) {
    vec2 vs = vec2(1. / 1.5, 1. / .34);
    vec4 vf = texture2D(btCrease, vec2(q.y, q.x) * vs + .1), vd = texture2D(btCrease, vec2(q.y, q.z) * vs + .63);
    vec2 jf = (vf.xy * 2. - 1.) * cv * .55, jd = (vd.xy * 2. - 1.) * cv * .55;
    g += vec3(jf.y * w.z, jf.x * w.z + jd.x * w.x, jd.y * w.x);
    hollow *= mix(1., 2. * (vf.z * w.z + vd.z * (w.x + w.y)), min(.5, cv * .36));
  }

  // Tailoring seams, in metres from the seam.
  float seam = 0., stripe = 0.; vec3 sg = vec3(0.);
  if (btTrim.w > .5) {
    float side = smoothstep(.55, .8, abs(m.x)), back = smoothstep(.2, .5, -n.z);
    float zs = sleeve ? btAxisZ.x - .012 : leg > .5 ? btAxisZ.y : .004;
    float fz = p.z - zs, a = btLine(fz, .0022) * side; seam = a; sg.z = sign(fz) * btG(fz, .004) * side;
    if (!sleeve && leg < .5) {
      float b = btLine(p.x, .0022) * back; seam = max(seam, b); sg.x = sign(p.x) * btG(p.x, .004) * back;
      float fp = abs(p.x) - (.085 + .05 * smoothstep(1.05, 1.32, p.y)), c = btLine(fp, .002) * smoothstep(.5, .8, abs(n.z)) * step(p.y, 1.33) * step(n.z, 0.);
      seam = max(seam, c); sg.x += sx * sign(fp) * btG(fp, .004) * c;
    }
    if (leg < .5 && skirt < .5) { float d = btLine((vCloth.z - .5) * .09, .0026); seam = max(seam, d); }   // armhole
    if (leg > .5) { float fc = abs(p.x) - btLeg.x, r = smoothstep(.6, .85, abs(n.z)); g.x += -sx * sign(fc) * btG(fc, .006) * r * .55; }   // pressed crease
  }
  if (btCoat.x > 0.) btShade *= 1. + btCoat.x * ((btHound(q.xy) - .5) * w.z + (btHound(q.zy) - .5) * w.x + (btHound(q.xz) - .5) * w.y);
  if (btCoat.y > .5 && !sleeve && leg < .5) {   // half-belt: a strap from side seam to side seam with a button at each end
    float yb = p.y - 1.055, bk = smoothstep(.1, .3, -n.z) * step(abs(p.x), .125), e2 = max(abs(yb) - .024, abs(p.x) - .125);
    float ed = btLine(e2, .0045) * smoothstep(.0, .2, -n.z); seam = max(seam, ed); sg.y += sign(yb) * btG(e2, .004) * bk * 1.6;
    btShade *= 1. + .16 * bk * step(e2, 0.) - .55 * btG(yb + .031, .008) * bk;
    float bt = length(vec2(abs(p.x) - .098, yb)); btShade *= mix(1., .28, (1. - smoothstep(.0095, .0110, bt)) * bk); btShade *= 1. + 1.6 * btG(bt - .0085, .0016) * bk;
  }
  g += sg * .55;
  if (btTrim.y > 0. && leg > .5) {   // chalk stripe
    float c = mix(p.x, p.z, step(w.z, w.x)) / .017; stripe = btLine((fract(c) - .5) * .017, .0011) * (.55 + .45 * wf.x);
    btShade += stripe * btTrim.y;
  }
  // Top-stitching 7 mm in from every open edge, 3.2 mm stitches, on a rolled edge.
  float e = vCloth.x, aa = max(fwidth(vCloth.y), 1e-5), dash = mix(smoothstep(.30, .42, abs(fract(vCloth.y / .0034) - .5)) , .45, smoothstep(.0006, .0018, aa));
  btStitch = btLine(e - .007, .0011) * (1. - dash) * btTrim.x;
  btGroove = max(seam * .8, btLine(e - .007, .0034) * .42 * btTrim.x);
  btShade *= hollow * (1. - .40 * btGroove) * mix(.80, 1., smoothstep(0., .0022, e));
  // Back to the rest frame.
  if (sleeve) g = vec3(sx * (g.x * ax.y + g.y * ax.x), -g.x * ax.x + g.y * ax.y, g.z);
  btGrad = g;
}
`;
const FRAG_COLOR = `#include <color_fragment>
  btCloth();
  diffuseColor.rgb *= btShade;
  diffuseColor.rgb = mix(diffuseColor.rgb, min(diffuseColor.rgb * 1.22 + .006, vec3(.9)), btStitch);
`;
const FRAG_NORMAL = `#include <normal_fragment_maps>
  {
    float btFace = 1.;
    #ifdef DOUBLE_SIDED
      btFace = faceDirection;
    #endif
    vec3 t = (btGrad.x * normalize(vRx) + btGrad.y * normalize(vRy) + btGrad.z * normalize(vRz)) * btFace;
    // The rolled edge: slope from the edge distance itself.
    float eh = smoothstep(0., .004, vCloth.x) * .0012 - btGroove * .0004; vec3 vp = -vViewPosition;
    vec3 sX = dFdx(vp), sY = dFdy(vp), r1 = cross(sY, normal), r2 = cross(normal, sX); float det = dot(sX, r1);
    vec3 eg = (dFdx(eh) * r1 + dFdy(eh) * r2) * sign(det) / max(abs(det), 1e-9);
    t += clamp(eg, vec3(-.8), vec3(.8)) * btTrim.x;
    t -= normal * dot(t, normal); float tl = length(t); t *= min(1., 1.1 / max(tl, 1e-4));
    normal = normalize(normal - t);
    float fz = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.);
    diffuseColor.rgb *= 1. + btFab.z * fz;
  }
`;

const MATTE = new Set(['twill', 'herringbone', 'tweed', 'plain', 'felt', 'velvet']);
const NO_TRIM = new Set(['braid', 'leather', 'felt', 'silk']);
/** Give one character's cloned material its fabric. Chains onto the skirt-drape patch if there is one. */
export function patchCloth(m, body, joints, bend) {
  const k = fabricOf(m.name, body); if (!k) return false;
  const F = FABRICS[k], before = m.onBeforeCompile, key = m.customProgramCacheKey.call(m), own = before !== THREE.Material.prototype.onBeforeCompile;
  m.roughness = F.rough; m.metalness = k === 'braid' ? 0.75 : 0;
  const u = {
    btWeave: { value: mapOf(k) }, btCrease: { value: creases() },
    btFab: { value: new THREE.Vector4(1 / F.size, F.bump, F.fuzz, F.rough) },
    btTrim: { value: new THREE.Vector4(NO_TRIM.has(k) ? 0 : 1, 0, k === 'braid' || k === 'felt' ? 0 : k === 'leather' ? 0.5 : k === 'plain' ? 0.7 : 1, NO_TRIM.has(k) ? 0 : 1) },
    btCoat: { value: new THREE.Vector2(body === 'Chesterfield' && k === 'herringbone' ? .5 : 0, body === 'Chesterfield' && k === 'herringbone' ? 1 : 0) },
    btArm: { value: joints.arm }, btLeg: { value: joints.leg }, btAxisZ: { value: new THREE.Vector2(joints.armZ, joints.legZ) }, btBend: { value: bend },
  };
  // Grey striped trousers under the Chesterfield, as worn with a day coat.
  if (body === 'Chesterfield' && /^Charcoal/.test(m.name)) u.btTrim.value.y = 0.9;
  m.userData.cloth = k; m.userData.coat = u.btCoat.value;
  m.onBeforeCompile = function (sh, r) {
    if (own) before.call(this, sh, r);
    Object.assign(sh.uniforms, u);
    sh.vertexShader = VERT_HEAD + sh.vertexShader.replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>' + VERT_BODY);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
      .replace('#include <color_fragment>', FRAG_COLOR)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor *= btRough;')
      .replace('#include <normal_fragment_maps>', FRAG_NORMAL)
      // Wool and cotton scatter light in the fibres: hardly any of the glassy edge a smooth surface has.
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor *= ' + (MATTE.has(k) ? '.30' : '1.') + '; material.specularF90 *= ' + (MATTE.has(k) ? '.22' : '1.') + ';');
  };
  m.customProgramCacheKey = () => 'cloth3-' + (MATTE.has(k) ? 'm' : 's') + (own ? key : 'plain');
  return true;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const bendAt = (A, B, C) => {
  _a.setFromMatrixPosition(A.matrixWorld); _b.setFromMatrixPosition(B.matrixWorld); _c.setFromMatrixPosition(C.matrixWorld);
  _a.subVectors(_b, _a).normalize(); _c.sub(_b).normalize();
  return Math.max(0, Math.min(1, (1 - _a.dot(_c)) * 0.95));   // 0 straight, ~1 at a right angle
};
export function updateBend(bend, B) {
  bend.set(bendAt(B.LeftArm, B.LeftForeArm, B.LeftHand), bendAt(B.RightArm, B.RightForeArm, B.RightHand),
    bendAt(B.LeftUpLeg, B.LeftLeg, B.LeftFoot), bendAt(B.RightUpLeg, B.RightLeg, B.RightFoot));
}
