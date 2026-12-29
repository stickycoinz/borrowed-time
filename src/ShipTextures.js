import { THREE } from './three.js?v=20261223-wheel1';

/**
 * BT-7 · Procedural 1912 liner PBR materials for Titanic Build 13.
 *
 * Build 13 meshes are flat-colour boxes/props and ~97% of them ship WITHOUT UVs, and
 * many geometries are shared between rotated instances. So instead of generating UVs,
 * every upgraded material samples its tileable albedo / height / roughness maps with
 * WORLD-SPACE TRIPLANAR projection (injected via onBeforeCompile). Height maps drive a
 * screen-space derivative bump, so panel seams, weave and grain read in the lighting.
 *
 * All textures are generated on offscreen <canvas> elements (no external assets).
 */

const TEX_SIZE = 512;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tileable value noise on a lattice of cellsX x cellsY. */
function makeNoise(cellsX, cellsY, rnd) {
  const g = new Float32Array(cellsX * cellsY);
  for (let i = 0; i < g.length; i++) g[i] = rnd();
  const fade = (t) => t * t * (3 - 2 * t);
  return (u, v) => {
    const x = u * cellsX, y = v * cellsY;
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = fade(x - x0), fy = fade(y - y0);
    const xa = ((x0 % cellsX) + cellsX) % cellsX, xb = (xa + 1) % cellsX;
    const ya = ((y0 % cellsY) + cellsY) % cellsY, yb = (ya + 1) % cellsY;
    const a = g[ya * cellsX + xa], b = g[ya * cellsX + xb];
    const c = g[yb * cellsX + xa], d = g[yb * cellsX + xb];
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  };
}

function fbmFactory(baseX, baseY, octaves, rnd, lac = 2) {
  const layers = [];
  let cx = baseX, cy = baseY, amp = 1, norm = 0;
  for (let o = 0; o < octaves; o++) {
    layers.push({ n: makeNoise(Math.max(1, Math.round(cx)), Math.max(1, Math.round(cy)), rnd), amp });
    norm += amp; amp *= 0.5; cx *= lac; cy *= lac;
  }
  return (u, v) => {
    let s = 0;
    for (const l of layers) s += l.n(u, v) * l.amp;
    return s / norm;
  };
}

function makeCanvas(size = TEX_SIZE) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  return c;
}

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/**
 * fn(u, v, x, y) returns [r, g, b (0..255), height (0..1), rough (0..1)].
 * Produces tileable albedo (sRGB), height, roughness and normal CanvasTextures.
 */
export function bake(fn, { size = TEX_SIZE, aniso = 8, normalStrength = 2.2 } = {}) {
  const alb = makeCanvas(size), hgt = makeCanvas(size), rgh = makeCanvas(size);
  const ca = alb.getContext('2d'), ch = hgt.getContext('2d'), cr = rgh.getContext('2d');
  const ia = ca.createImageData(size, size), ih = ch.createImageData(size, size), ir = cr.createImageData(size, size);
  const H = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const [r, g, b, h, ro] = fn((x + 0.5) / size, (y + 0.5) / size, x, y);
      ia.data[i] = r; ia.data[i + 1] = g; ia.data[i + 2] = b; ia.data[i + 3] = 255;
      const hv = clamp01(h) * 255;
      ih.data[i] = ih.data[i + 1] = ih.data[i + 2] = hv; ih.data[i + 3] = 255;
      const rv = clamp01(ro) * 255;
      ir.data[i] = ir.data[i + 1] = ir.data[i + 2] = rv; ir.data[i + 3] = 255;
      H[y * size + x] = clamp01(h);
    }
  }
  ca.putImageData(ia, 0, 0);
  ch.putImageData(ih, 0, 0);
  cr.putImageData(ir, 0, 0);

  const nrm = makeCanvas(size);
  const cn = nrm.getContext('2d');
  const inn = cn.createImageData(size, size);
  const at = (x, y) => H[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
      const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
      let nx = -dx * normalStrength, ny = -dy * normalStrength, nz = 1;
      const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const i = (y * size + x) * 4;
      inn.data[i] = (nx * 0.5 + 0.5) * 255;
      inn.data[i + 1] = (ny * 0.5 + 0.5) * 255;
      inn.data[i + 2] = (nz * 0.5 + 0.5) * 255;
      inn.data[i + 3] = 255;
    }
  }
  cn.putImageData(inn, 0, 0);

  const mk = (canvas, srgb) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = aniso;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  };
  return { map: mk(alb, true), height: mk(hgt, false), rough: mk(rgh, false), normal: mk(nrm, false) };
}

// ---------------------------------------------------------------------------
// Texture recipes
// ---------------------------------------------------------------------------
function woodTexture(seed, { dark, light, panels = true, planks = 0, aniso }) {
  const rnd = mulberry32(seed);
  const grain = fbmFactory(9, 2, 4, rnd);
  const fine = fbmFactory(36, 3, 2, rnd);
  const warp = fbmFactory(3, 2, 3, rnd);
  const pore = fbmFactory(24, 5, 2, rnd);
  return bake((u, v) => {
    const w = warp(u, v) - 0.5;
    let g = grain(u + w * 0.08, v + w * 0.02);
    g = g * 0.75 + fine(u + w * 0.05, v) * 0.25;
    const rings = 0.5 + 0.5 * Math.sin((g * 3.2 + w * 1.2) * Math.PI * 2.0);
    const t = clamp01(g * 0.65 + rings * 0.35);
    let h = 0.55 + (pore(u, v) - 0.5) * 0.12 + (t - 0.5) * 0.08;
    let seam = 0;
    if (panels) {
      // Raised-panel joinery: 2x2 panels per tile with stiles, rails and bevels
      const pu = (u * 2) % 1, pv = (v * 2) % 1;
      const d = Math.min(pu, 1 - pu, pv, 1 - pv);
      const frame = 1 - smooth(0.035, 0.06, d);
      const bevel = smooth(0.06, 0.085, d) * (1 - smooth(0.11, 0.15, d));
      const groove = 1 - smooth(0.0, 0.012, d);
      seam = groove;
      h = h - groove * 0.22 - frame * 0.03 + bevel * 0.10 + smooth(0.13, 0.17, d) * 0.07;
    }
    if (planks > 0) {
      const pu = (u * planks) % 1;
      const d = Math.min(pu, 1 - pu);
      const line = 1 - smooth(0.0, 0.02, d);
      seam = Math.max(seam, line);
      h -= line * 0.4;
      const row = Math.floor(u * planks);
      const vv = (v + (row % 3) * 0.37) % 1;
      const butt = 1 - smooth(0.0, 0.006, Math.min(vv, 1 - vv));
      seam = Math.max(seam, butt * 0.8);
      h -= butt * 0.3;
    }
    const r = mix(dark[0], light[0], t), gg = mix(dark[1], light[1], t), b = mix(dark[2], light[2], t);
    const k = 1 - seam * 0.55;
    return [r * k, gg * k, b * k, h, 0.46 + (1 - t) * 0.12 + seam * 0.2];
  }, { aniso, normalStrength: 1.1 });
}

function carpetTexture(seed, base, accent, { aniso }) {
  const rnd = mulberry32(seed);
  const fib = fbmFactory(64, 64, 2, rnd);
  const fib2 = fbmFactory(24, 64, 2, rnd);
  const fade = fbmFactory(3, 3, 3, rnd);
  return bake((u, v, x, y) => {
    const weave = 0.5 + 0.25 * Math.sin(x * Math.PI * 0.25) * Math.cos(y * Math.PI * 0.25) + 0.25 * (((x >> 1) + (y >> 1)) % 2 === 0 ? 1 : -0.2);
    const f = fib(u, v) * 0.6 + fib2(u, v) * 0.4;
    const su = u * 4, sv = v * 4;
    const cx = su - Math.floor(su) - 0.5, cy = sv - Math.floor(sv) - 0.5;
    const og = Math.abs(Math.sin(cx * Math.PI * 2) * 0.5);
    const rad = Math.hypot(cx * 1.0, cy * 0.8);
    const petal = Math.abs(Math.cos(Math.atan2(cy, cx) * 4)) * 0.18 + 0.16;
    const motif = (1 - smooth(petal - 0.05, petal + 0.02, rad)) * 0.8 + (1 - smooth(0.02, 0.06, Math.abs(rad - 0.36 - og * 0.05))) * 0.5;
    const m = clamp01(motif) * 0.55;
    const shade = 0.90 + (f - 0.5) * 0.10 + (weave - 0.5) * 0.06 + (fade(u, v) - 0.5) * 0.12;
    const r = mix(base[0], accent[0], m) * shade;
    const g = mix(base[1], accent[1], m) * shade;
    const b = mix(base[2], accent[2], m) * shade;
    const h = 0.5 + (f - 0.5) * 0.18 + (weave - 0.5) * 0.14 + m * 0.06;
    return [r, g, b, h, 0.92 - m * 0.05 + (f - 0.5) * 0.06];
  }, { aniso, normalStrength: 0.9 });
}

function brassTexture(seed, { aniso }) {
  const rnd = mulberry32(seed);
  const brush = fbmFactory(4, 180, 3, rnd);
  const patina = fbmFactory(5, 5, 3, rnd);
  const scratch = fbmFactory(3, 70, 2, rnd);
  return bake((u, v) => {
    const b = brush(u, v);
    const p = patina(u, v);
    const s = scratch(u, v);
    const tone = 0.86 + (b - 0.5) * 0.22 + (s - 0.5) * 0.08;
    const pat = smooth(0.58, 0.8, p) * 0.45;
    const r = 232 * tone * (1 - pat * 0.35);
    const g = 184 * tone * (1 - pat * 0.25);
    const bl = 104 * tone * (1 - pat * 0.05) + pat * 30;
    return [r, g, bl, 0.5 + (b - 0.5) * 0.25 + (s - 0.5) * 0.1, 0.26 + (b - 0.5) * 0.12 + pat * 0.3];
  }, { aniso, normalStrength: 1.0 });
}

function plasterTexture(seed, base, { aniso, panels = true, gloss = 0.55 }) {
  const rnd = mulberry32(seed);
  const n = fbmFactory(6, 6, 4, rnd);
  const fine = fbmFactory(40, 40, 2, rnd);
  return bake((u, v) => {
    let h = 0.5 + (n(u, v) - 0.5) * 0.10 + (fine(u, v) - 0.5) * 0.06;
    let shade = 0.97 + (n(u, v) - 0.5) * 0.05 + (fine(u, v) - 0.5) * 0.02;
    if (panels) {
      const pu = (u * 2) % 1, pv = (v * 2) % 1;
      const d = Math.min(pu, 1 - pu, pv, 1 - pv);
      const groove = 1 - smooth(0.0, 0.010, Math.abs(d - 0.07));
      const inner = smooth(0.085, 0.1, d);
      h += inner * 0.07 - groove * 0.14;
      shade *= 1 - groove * 0.18;
      shade *= 1 - (1 - inner) * 0.02;
    }
    return [base[0] * shade, base[1] * shade, base[2] * shade, h, gloss + (fine(u, v) - 0.5) * 0.08];
  }, { aniso, normalStrength: 1.1 });
}

function cofferedTexture(seed, { aniso }) {
  const rnd = mulberry32(seed);
  const n = fbmFactory(6, 6, 4, rnd);
  const fine = fbmFactory(70, 70, 2, rnd);
  return bake((u, v) => {
    const pu = (u * 2) % 1, pv = (v * 2) % 1;
    const d = Math.min(pu, 1 - pu, pv, 1 - pv);
    const beam = 1 - smooth(0.07, 0.085, d);
    const step1 = smooth(0.10, 0.12, d);
    const step2 = smooth(0.16, 0.18, d);
    const rr = Math.hypot(pu - 0.5, pv - 0.5);
    const rosette = (1 - smooth(0.05, 0.065, rr)) * 0.6 + (1 - smooth(0.012, 0.03, Math.abs(rr - 0.1))) * 0.5;
    let h = 0.75 - step1 * 0.18 - step2 * 0.14 + rosette * 0.12 + (n(u, v) - 0.5) * 0.05 + (fine(u, v) - 0.5) * 0.03;
    if (beam > 0.5) h = 0.8;
    const shade = 0.97 + (n(u, v) - 0.5) * 0.05 - step2 * 0.05 - beam * 0.02;
    return [236 * shade, 224 * shade, 196 * shade, h, 0.7];
  }, { aniso, normalStrength: 2.4 });
}

function marbleTexture(seed, base, vein, { aniso, tiles = 0 }) {
  const rnd = mulberry32(seed);
  const n = fbmFactory(3, 3, 5, rnd);
  const n2 = fbmFactory(6, 6, 4, rnd);
  return bake((u, v) => {
    const t = n(u, v) * 0.7 + n2(u, v) * 0.3;
    const veinLine = Math.pow(1 - Math.abs(Math.sin((t * 3.0 + u * 0.8 + v * 0.3) * Math.PI * 2.0)), 14);
    const vein2 = Math.pow(1 - Math.abs(Math.sin((n2(u, v) * 4.0 + v * 1.2) * Math.PI * 2.0)), 22) * 0.6;
    const vm = clamp01(veinLine + vein2);
    let r = mix(base[0], vein[0], vm), g = mix(base[1], vein[1], vm), b = mix(base[2], vein[2], vm);
    const cloud = 0.96 + (n(u, v) - 0.5) * 0.08;
    r *= cloud; g *= cloud; b *= cloud;
    let h = 0.5;
    let rough = 0.16 + vm * 0.08;
    if (tiles > 0) {
      const pu = (u * tiles) % 1, pv = (v * tiles) % 1;
      const d = Math.min(pu, 1 - pu, pv, 1 - pv);
      const grout = 1 - smooth(0.0, 0.018, d);
      r = mix(r, 70, grout); g = mix(g, 66, grout); b = mix(b, 60, grout);
      h -= grout * 0.4;
      rough += grout * 0.6;
    }
    return [r, g, b, h, rough];
  }, { aniso, normalStrength: 1.2 });
}

function feltTexture(seed, base, { aniso }) {
  const rnd = mulberry32(seed);
  const f = fbmFactory(140, 140, 2, rnd);
  const blotch = fbmFactory(4, 4, 3, rnd);
  return bake((u, v) => {
    const s = 0.9 + (f(u, v) - 0.5) * 0.22 + (blotch(u, v) - 0.5) * 0.10;
    return [base[0] * s, base[1] * s, base[2] * s, 0.5 + (f(u, v) - 0.5) * 0.4, 0.95];
  }, { aniso, normalStrength: 1.2 });
}

function linoTexture(seed, { aniso }) {
  const rnd = mulberry32(seed);
  const f = fbmFactory(90, 90, 2, rnd);
  return bake((u, v) => {
    const pu = (u * 4) % 1, pv = (v * 4) % 1;
    const check = (Math.floor(u * 4) + Math.floor(v * 4)) % 2 === 0;
    const d = Math.min(pu, 1 - pu, pv, 1 - pv);
    const grout = 1 - smooth(0.0, 0.02, d);
    const s = 0.92 + (f(u, v) - 0.5) * 0.16;
    const base = check ? [150, 128, 96] : [96, 80, 62];
    return [mix(base[0] * s, 50, grout), mix(base[1] * s, 44, grout), mix(base[2] * s, 38, grout), 0.5 - grout * 0.3 + (f(u, v) - 0.5) * 0.1, 0.55 + grout * 0.3];
  }, { aniso, normalStrength: 1.2 });
}

function paintTexture(seed, base, { aniso, gloss = 0.5 }) {
  const rnd = mulberry32(seed);
  const n = fbmFactory(5, 5, 4, rnd);
  const fine = fbmFactory(110, 110, 2, rnd);
  return bake((u, v) => {
    const s = 0.95 + (n(u, v) - 0.5) * 0.10 + (fine(u, v) - 0.5) * 0.05;
    return [base[0] * s, base[1] * s, base[2] * s, 0.5 + (n(u, v) - 0.5) * 0.12 + (fine(u, v) - 0.5) * 0.08, gloss];
  }, { aniso, normalStrength: 0.8 });
}

// ---------------------------------------------------------------------------
// Triplanar shader injection
// ---------------------------------------------------------------------------
const VERT_PARS = `
varying vec3 vBtWPos;
varying vec3 vBtWNrm;
uniform mat4 uBtShipInv;
`;

// Textures are projected in SHIP space, not world space. When the ship lists and sinks (LastWatch.js
// moves the ship root) or the hull breaks (DeckManager.js tilts the aft piece), world-space projection
// made the texture stay put while the surfaces moved through it, so it slid. Each mesh now maps
// relative to the nearest ancestor marked userData.btShipSpace (the fore and aft ship pieces); a mesh
// with no such ancestor maps in world space as before.
const BT_IDENT = new THREE.Matrix4();
const btInv = new WeakMap();
function btSpaceInverse(space, frame) {
  let e = btInv.get(space);
  if (!e) { e = { frame: -1, m: new THREE.Matrix4() }; btInv.set(space, e); }
  if (e.frame !== frame) { e.m.copy(space.matrixWorld).invert(); e.frame = frame; }
  return e.m;
}
function btSpaceOf(obj) {
  let p = obj.userData.btSpace;
  if (p === undefined) {
    p = null;
    for (let o = obj.parent; o; o = o.parent) if (o.userData.btShipSpace) { p = o; break; }
    obj.userData.btSpace = p;
  }
  return p;
}
const FRAG_PARS = `
varying vec3 vBtWPos;
varying vec3 vBtWNrm;
uniform sampler2D uBtMap;
uniform sampler2D uBtHeight;
uniform sampler2D uBtRough;
uniform float uBtScale;
uniform float uBtBump;
uniform float uBtTexAmt;
uniform float uBtRoughAmt;
#ifdef BT_NRM
uniform sampler2D uBtNrm;
uniform float uBtNrmStr;
uniform mat4 uBtShipInvF;
#endif
vec3 btBlendWeights(vec3 n) {
  vec3 b = pow(abs(n), vec3(6.0));
  return b / max(b.x + b.y + b.z, 1e-4);
}
vec4 btTri(sampler2D t, vec3 p, vec3 b) {
  return texture2D(t, p.zy) * b.x + texture2D(t, p.xz) * b.y + texture2D(t, p.xy) * b.z;
}
`;

export function applyTriplanar(mat, tex, { scale = 0.5, bump = 0.35, roughAmt = 1.0 } = {}) {
  mat.userData.btTriplanar = true;
  const shipInv = { value: BT_IDENT };
  mat.onBeforeRender = (renderer, scene, camera, geometry, object) => {
    const space = btSpaceOf(object);
    const m = space ? btSpaceInverse(space, renderer.info.render.frame) : BT_IDENT;
    if (shipInv.value !== m || space) { shipInv.value = m; mat.uniformsNeedUpdate = true; }
  };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBtShipInv = shipInv;
    shader.uniforms.uBtMap = { value: tex.map };
    shader.uniforms.uBtHeight = { value: tex.height };
    shader.uniforms.uBtRough = { value: tex.rough };
    shader.uniforms.uBtScale = { value: scale };
    shader.uniforms.uBtBump = { value: bump };
    shader.uniforms.uBtTexAmt = { value: 1.0 };
    shader.uniforms.uBtRoughAmt = { value: roughAmt };
    if (tex.nrm) { shader.uniforms.uBtNrm = { value: tex.nrm }; shader.uniforms.uBtNrmStr = { value: tex.nrmStr ?? 1 }; shader.uniforms.uBtShipInvF = shipInv; }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>' + VERT_PARS)
      .replace('#include <project_vertex>', `#include <project_vertex>
      {
        vec4 btWp = vec4(transformed, 1.0);
        vec3 btWn = objectNormal;
        #ifdef USE_INSTANCING
          btWp = instanceMatrix * btWp;
          btWn = mat3(instanceMatrix) * btWn;
        #endif
        vBtWPos = (uBtShipInv * modelMatrix * btWp).xyz;
        vBtWNrm = normalize(mat3(uBtShipInv) * mat3(modelMatrix) * btWn);
      }`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>' + FRAG_PARS)
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec3 btN = normalize(vBtWNrm);
      vec3 btB = btBlendWeights(btN);
      vec3 btP = vBtWPos * uBtScale;
      vec4 btAlb = btTri(uBtMap, btP, btB);
      diffuseColor.rgb *= mix(vec3(1.0), btAlb.rgb, uBtTexAmt);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      {
        float btR = btTri(uBtRough, btP, btB).g;
        roughnessFactor = clamp(mix(roughnessFactor, btR, uBtRoughAmt), 0.04, 1.0);
      }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        float btH = btTri(uBtHeight, btP, btB).g;
        vec3 btWp = -vViewPosition;
        vec3 dpx = dFdx(btWp);
        vec3 dpy = dFdy(btWp);
        float dhx = dFdx(btH);
        float dhy = dFdy(btH);
        vec3 r1 = cross(dpy, normal);
        vec3 r2 = cross(normal, dpx);
        float det = dot(dpx, r1);
        vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
        normal = normalize(abs(det) * normal - grad * uBtBump);
      }
      #ifdef BT_NRM
      {
        // Triplanar tangent-space normal map (whiteout blend) in ship space, then into view space.
        vec3 n = btN;
        vec3 tx = texture2D(uBtNrm, btP.zy).xyz * 2.0 - 1.0;
        vec3 ty = texture2D(uBtNrm, btP.xz).xyz * 2.0 - 1.0;
        vec3 tz = texture2D(uBtNrm, btP.xy).xyz * 2.0 - 1.0;
        tx = vec3(tx.xy + n.zy, abs(tx.z) * n.x);
        ty = vec3(ty.xy + n.xz, abs(ty.z) * n.y);
        tz = vec3(tz.xy + n.xy, abs(tz.z) * n.z);
        vec3 wn = normalize(tx.zyx * btB.x + ty.xzy * btB.y + tz.xyz * btB.z);
        wn = normalize(mix(n, wn, uBtNrmStr));
        vec3 vn = normalize(mat3(viewMatrix) * (transpose(mat3(uBtShipInvF)) * wn));
        vec3 vg = normalize(mat3(viewMatrix) * (transpose(mat3(uBtShipInvF)) * n));
        normal = normalize(normal + (vn - vg));
      }
      #endif`);
  };
  if (tex.nrm) { mat.defines = { ...(mat.defines || {}), BT_NRM: '' }; }
  mat.customProgramCacheKey = () => tex.nrm ? 'bt-triplanar-v2n' : 'bt-triplanar-v2';
  mat.needsUpdate = true;
  return mat;
}

// ---------------------------------------------------------------------------
// AAA texture sets from the borrowed_time_props Blender library (assets/textures/aaa, tileable JPGs).
const AAA_DIR = './assets/textures/aaa/';
const aaaLoader = new THREE.TextureLoader();
const aaaCache = new Map();
function aaaTex(file, srgb, aniso) {
  const k = file + srgb;
  if (aaaCache.has(k)) return aaaCache.get(k);
  const t = aaaLoader.load(AAA_DIR + file);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  aaaCache.set(k, t);
  return t;
}
/** {map, height, rough, nrm?} for a library material: e.g. aaaSet('riveted_iron_hull', {normal:true}). */
export function aaaSet(name, { normal = false, nrmStr = 1, aniso = 8 } = {}) {
  const rough = aaaTex(name + '_roughness.jpg', false, aniso);
  return { map: aaaTex(name + '_albedo.jpg', true, aniso), height: rough, rough, nrm: normal ? aaaTex(name + '_normal.jpg', false, aniso) : null, nrmStr };
}

/** Give a UV-mapped material (v1 props, hand-built pieces) the AAA library metal it stands for. Returns true if changed. */
const AAA_METALS = [
  [/copper/i, 'antique_brass', 0xf28a5c, 0.92],
  [/gold/i, 'antique_brass', 0xffe6ad, 0.96],
  [/brass|bronze/i, 'antique_brass', 0xffffff, 0.92],
  [/steel|iron|chrome/i, 'wrought_iron', 0xffffff, 0.82],
];
export function aaaMetal(mat, hint = mat?.name || '') {
  if (!mat || !mat.isMeshStandardMaterial || /^BT_AAA_/.test(mat.name) || mat.userData.btTriplanar) return false;
  const hit = AAA_METALS.find(([re]) => re.test(hint));
  if (!hit) return false;
  const [, lib, tint, metal] = hit;
  const set = aaaSet(lib, { normal: lib === 'wrought_iron' });
  mat.map = set.map; mat.roughnessMap = set.rough; mat.roughness = 1;
  if (set.nrm) { mat.normalMap = set.nrm; mat.normalScale.set(0.35, 0.35); }
  mat.color.setHex(tint); mat.metalness = metal;
  if (mat.emissive) mat.emissiveIntensity = Math.min(mat.emissiveIntensity, 0.12);
  mat.needsUpdate = true;
  return true;
}

// ---------------------------------------------------------------------------
// Material role mapping
// ---------------------------------------------------------------------------
export class ShipTextures {
  constructor({ anisotropy = 8 } = {}) {
    this.aniso = anisotropy;
    this.sets = {};
    this.materialsUpgraded = new Set();
    this.stats = { materials: 0, meshes: 0 };
  }

  _set(name, factory) {
    if (!this.sets[name]) this.sets[name] = factory();
    return this.sets[name];
  }

  /** Returns {tex, tint, scale, bump, rough, metal} for a Build 13 material name, or null. */
  roleFor(name, meshName = '') {
    const A = this.aniso;
    switch (name) {
      case 'oak':
        // Woods, plaster, marble and cloth: the AAA library's own scans, like the props beside them.
        return { tex: this._set('aaaMahogany', () => aaaSet('mahogany_wood', { normal: true, nrmStr: 0.6, aniso: A })), tint: 0xffffff, scale: 0.5, bump: 0.0, rough: 0.8, metal: 0.0 };
      case 'rim':
        return { tex: this._set('aaaWalnut', () => aaaSet('walnut_wood', { normal: true, nrmStr: 0.6, aniso: A })), tint: 0xffe6d2, scale: 0.6, bump: 0.0, rough: 0.8, metal: 0.0 };
      case 'bt_deck_planks':
      case 'bt_teak':
        return { tex: this._set('aaaTeak', () => aaaSet('teak_deck', { normal: true, nrmStr: 0.8, aniso: A })), tint: 0xe8dccb, scale: 1.25, bump: 0.0, rough: 1, metal: 0.0 };
      case 'bt_leather':
        return { tex: this._set('aaaLeather', () => aaaSet('oxblood_leather', { normal: true, nrmStr: 0.8, aniso: A })), tint: 0xffffff, scale: 1, bump: 0.0, rough: 1, metal: 0.0 };
      case 'bt_carpet_red':
      case 'rug':
        return { tex: this._set('aaaDamask', () => aaaSet('damask_crimson', { normal: true, nrmStr: 0.5, aniso: A })), tint: 0xd9cdc6, scale: 1.05, bump: 0.0, rough: 1.0, metal: 0.0 };
      case 'bt_carpet_green':
        return { tex: this._set('carpetGreen', () => carpetTexture(6, [26, 70, 44], [60, 110, 70], { aniso: A })), tint: 0xffffff, scale: 0.5, bump: 0.012, rough: 1.0, metal: 0.0 };
      case 'velvet':
        return { tex: this._set('aaaVelvet', () => aaaSet('velvet_crimson', { normal: true, nrmStr: 0.6, aniso: A })), tint: 0xffffff, scale: 0.9, bump: 0.0, rough: 1, metal: 0.0 };
      case 'bt_baize':
        return { tex: this._set('baize', () => feltTexture(9, [22, 92, 48], { aniso: A })), tint: 0xffffff, scale: 1.5, bump: 0.012, rough: 1.0, metal: 0.0 };
      // Metals: the AAA library's own textures (antique_brass, copper_pipe tint, riveted_iron_hull).
      case 'gold':
      case 'bt_brass_grille':
        return { tex: this._set('aaaBrass', () => aaaSet('antique_brass', { aniso: A })), tint: 0xffffff, scale: 1.0, bump: 0.0, rough: 1.0, metal: 0.92 };
      case 'copper':
        return { tex: this._set('aaaBrass', () => aaaSet('antique_brass', { aniso: A })), tint: 0xf28a5c, scale: 1.0, bump: 0.0, rough: 0.85, metal: 0.92 };
      case 'steel':
        return { tex: this._set('aaaHull', () => aaaSet('riveted_iron_hull', { normal: true, nrmStr: 0.85, aniso: A })), tint: 0xffffff, scale: 0.25, bump: 0.0, rough: 1.0, metal: 0.78 };
      case 'bt_panel_cream':
        return { tex: this._set('wainscot', () => plasterTexture(13, [214, 200, 170], { aniso: A, panels: true, gloss: 0.5 })), tint: 0xffffff, scale: 0.42, bump: 0.05, rough: 1.0, metal: 0.0 };
      case 'plaster':
        return { tex: this._set('aaaPlaster', () => aaaSet('plaster_cream', { normal: true, nrmStr: 0.35, aniso: A })), tint: 0xefe2cc, scale: 0.4, bump: 0.0, rough: 1, metal: 0.0 };
      case 'linen':
        if (/coffered/i.test(meshName)) {
          return { tex: this._set('coffer', () => cofferedTexture(15, { aniso: A })), tint: 0xffffff, scale: 0.36, bump: 0.06, rough: 1.0, metal: 0.0 };
        }
        if (/pier|column/i.test(meshName)) {
          return { tex: this._set('aaaMarble', () => aaaSet('marble_calacatta', { normal: true, nrmStr: 0.3, aniso: A })), tint: 0xf2e2c8, scale: 0.4, bump: 0.0, rough: 0.9, metal: 0.0 };
        }
        return { tex: this._set('aaaPlaster', () => aaaSet('plaster_cream', { normal: true, nrmStr: 0.35, aniso: A })), tint: 0xefe2cc, scale: 0.4, bump: 0.0, rough: 1, metal: 0.0 };
      case 'white':
        return { tex: this._set('tablelinen', () => plasterTexture(18, [242, 238, 226], { aniso: A, panels: false, gloss: 0.85 })), tint: 0xffffff, scale: 1.4, bump: 0.01, rough: 1.0, metal: 0.0 };
      case 'tile':
        return { tex: this._set('marbleTile', () => marbleTexture(19, [214, 210, 198], [110, 112, 118], { aniso: A, tiles: 2 })), tint: 0xffffff, scale: 0.5, bump: 0.006, rough: 1.0, metal: 0.0 };
      case 'bt_lino':
        return { tex: this._set('lino', () => linoTexture(21, { aniso: A })), tint: 0xffffff, scale: 0.5, bump: 0.03, rough: 1.0, metal: 0.0 };
      case 'green':
        return { tex: this._set('greenPaint', () => paintTexture(31, [34, 78, 56], { aniso: A, gloss: 0.55 })), tint: 0xffffff, scale: 0.7, bump: 0.012, rough: 1.0, metal: 0.0 };
      case 'teal':
        return { tex: this._set('tealPaint', () => paintTexture(32, [22, 84, 80], { aniso: A, gloss: 0.5 })), tint: 0xffffff, scale: 0.7, bump: 0.012, rough: 1.0, metal: 0.0 };
      case 'blue':
        return { tex: this._set('bluePaint', () => paintTexture(33, [14, 29, 48], { aniso: A, gloss: 0.24 })), tint: 0xffffff, scale: 0.45, bump: 0.015, rough: 0.36, metal: 0.08 };
      case 'bt_crew_enamel':
        return { tex: this._set('enamel', () => paintTexture(34, [196, 202, 188], { aniso: A, gloss: 0.38 })), tint: 0xffffff, scale: 0.7, bump: 0.012, rough: 1.0, metal: 0.0 };
      case 'black':
        return { tex: this._set('black', () => paintTexture(35, [30, 30, 34], { aniso: A, gloss: 0.4 })), tint: 0xffffff, scale: 0.7, bump: 0.012, rough: 1.0, metal: 0.0 };
      default:
        return null;
    }
  }

  upgradeMaterial(mat, meshName = '') {
    if (!mat || !(mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial)) return mat;
    // Shared GLB materials (e.g. 'linen') serve different roles per mesh (coffered ceiling,
    // marble piers, table linen): keep one upgraded clone per (material, role texture).
    const base = mat.userData.btBaseMat || mat;
    const role = this.roleFor(base.name, meshName);
    if (!role) return mat;
    if (!base.userData.btVariants) base.userData.btVariants = new Map();
    const key = role.tex.map.uuid;
    if (base.userData.btVariants.has(key)) return base.userData.btVariants.get(key);
    const clone = base.clone();
    clone.name = base.name;
    clone.userData = { btBaseMat: base };
    clone.color.setHex(role.tint);
    if (role.metal !== undefined && role.metal !== null) clone.metalness = role.metal;
    clone.envMapIntensity = 0.9;
    applyTriplanar(clone, role.tex, { scale: role.scale, bump: role.bump, roughAmt: role.rough });
    base.userData.btVariants.set(key, clone);
    this.materialsUpgraded.add(clone);
    this.stats.materials++;
    return clone;
  }

  /** Upgrade all ship meshes under root (called per streamed chunk). */
  upgradeTree(root) {
    root.updateMatrixWorld(true);
    root.traverse((obj) => {
      if (!obj.isMesh || obj.isSkinnedMesh) return;
      const meshName = (obj.name || '') + ' ' + (obj.parent?.name || '');
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((m) => this.upgradeMaterial(m, meshName));
      } else {
        obj.material = this.upgradeMaterial(obj.material, meshName);
      }
      this.stats.meshes++;
    });
    return this.stats;
  }
}

let sharedLib = null;
export function getShipTextures() {
  if (!sharedLib) sharedLib = new ShipTextures({ anisotropy: 8 });
  return sharedLib;
}

/** Shared PBR materials for procedural props (loot, blend spots). */
export function propMaterials() {
  const lib = getShipTextures();
  const brassTex = lib._set('brass', () => brassTexture(3, { aniso: lib.aniso }));
  const woodTex = lib._set('mahogany', () => woodTexture(11, { dark: [58, 22, 10], light: [138, 66, 30], panels: true, aniso: lib.aniso }));
  const velvetTex = lib._set('velvet', () => feltTexture(8, [128, 18, 30], { aniso: lib.aniso }));
  const mk = (opts, tex, tp) => { const m = new THREE.MeshStandardMaterial(opts); applyTriplanar(m, tex, tp); return m; };
  return {
    brass: mk({ color: 0xffffff, metalness: 0.95, roughness: 0.3 }, brassTex, { scale: 1.1, bump: 0.12 }),
    darkWood: mk({ color: 0xb08060, metalness: 0.0, roughness: 0.35 }, woodTex, { scale: 0.9, bump: 0.3 }),
    velvet: mk({ color: 0xffffff, metalness: 0.0, roughness: 0.95 }, velvetTex, { scale: 1.5, bump: 0.18 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xf2c75c, metalness: 1.0, roughness: 0.22 }),
    pearl: new THREE.MeshPhysicalMaterial({ color: 0xfff6ea, metalness: 0.0, roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.08 }),
    diamond: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.1, roughness: 0.02, emissive: 0x99bbff, emissiveIntensity: 0.25, flatShading: true }),
    emerald: new THREE.MeshPhysicalMaterial({ color: 0x0f8f4a, metalness: 0.1, roughness: 0.08, emissive: 0x03401e, emissiveIntensity: 0.5, flatShading: true }),
    crystal: new THREE.MeshPhysicalMaterial({ color: 0xeaf4ff, metalness: 0.0, roughness: 0.04, transparent: true, opacity: 0.42, clearcoat: 1.0 }),
    brandy: new THREE.MeshPhysicalMaterial({ color: 0xb35a12, metalness: 0.0, roughness: 0.1, transparent: true, opacity: 0.8 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x3a1d10, roughness: 0.45, metalness: 0.0 }),
    paper: new THREE.MeshStandardMaterial({ color: 0xe9dcbb, roughness: 0.85 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x2b3036, roughness: 0.38, metalness: 0.85 }),
  };
}

// ---------------------------------------------------------------------------
// BT-7 doorway cleanup: floating wayfinding plaques + uncut skirting/dado bars
// ---------------------------------------------------------------------------

/** Gallery end walls on B/C/D decks have a corridor doorway at x -1.90..-0.10. */
const GALLERY_DOOR = { x0: -1.90, x1: -0.10 };

function worldBox(obj) {
  obj.updateWorldMatrix(true, false);
  return new THREE.Box3().setFromObject(obj);
}

/**
 * Shift plaques/lettering that overlap the gallery doorway sideways onto the
 * adjacent wall segment (x -0.10..2.00), keeping them readable as wall signs.
 */
function fixFloatingSigns(root, report) {
  const targets = [];
  root.traverse((o) => {
    const n = o.name || '';
    if (/^Wayfinding/.test(n) || /•/.test(n) || /^Enamel sign/.test(n)) targets.push(o);
  });
  for (const o of targets) {
    const b = worldBox(o);
    const cz = (b.min.z + b.max.z) / 2;
    if (Math.abs(Math.abs(cz) - 10.8) > 0.35) continue; // only gallery end-wall signs
    const overlaps = b.max.x > GALLERY_DOOR.x0 + 0.02 && b.min.x < GALLERY_DOOR.x1 - 0.02;
    if (!overlaps) continue;
    // Place fully on the starboard wall segment beside the doorway
    const width = b.max.x - b.min.x;
    const seg0 = GALLERY_DOOR.x1 + 0.06, seg1 = 2.0 - 0.06;
    const wantCenter = (seg0 + seg1) / 2;
    const curCenter = (b.min.x + b.max.x) / 2;
    let dxWorld = wantCenter - curCenter;
    if (width > seg1 - seg0) dxWorld = seg0 - b.min.x;
    // convert world X delta into parent local space
    const parent = o.parent;
    const p0 = new THREE.Vector3(0, 0, 0);
    const p1 = new THREE.Vector3(dxWorld, 0, 0);
    parent.worldToLocal(p0); parent.worldToLocal(p1);
    o.position.add(p1.sub(p0));
    o.updateWorldMatrix(true, true);
    report.signsMoved.push({ name: o.name, dx: +dxWorld.toFixed(3) });
  }
}

/**
 * Split skirting / dado "Cornice" bars that run unbroken across the gallery
 * doorways. Visual only (Build 13 collision comes from ship.json colliders).
 */
function fixUncutRails(root, report) {
  const bars = [];
  root.traverse((o) => {
    if (o.isMesh && /^Cornice/.test(o.name || '')) bars.push(o);
  });
  for (const o of bars) {
    if (o.userData.btSplit) continue;
    const b = worldBox(o);
    const cz = (b.min.z + b.max.z) / 2;
    if (Math.abs(Math.abs(cz) - 10.9) > 0.3) continue;
    const h = b.max.y - b.min.y;
    const floorY = Math.floor((b.min.y + 0.01) / 3.6) * 3.6;
    const relTop = b.max.y - floorY;
    if (relTop > 2.2) continue; // crown moulding above the door header: keep continuous
    if (!(b.min.x < GALLERY_DOOR.x0 - 0.05 && b.max.x > GALLERY_DOOR.x1 + 0.05)) continue;
    if (h > 0.4) continue;

    o.userData.btSplit = true;
    o.visible = false;
    const parent = o.parent;
    const inv = new THREE.Matrix4().copy(parent.matrixWorld).invert();
    const pieces = [[b.min.x, GALLERY_DOOR.x0], [GALLERY_DOOR.x1, b.max.x]];
    for (const [xa, xb] of pieces) {
      if (xb - xa < 0.02) continue;
      const geo = new THREE.BoxGeometry(xb - xa, b.max.y - b.min.y, b.max.z - b.min.z);
      const m = new THREE.Mesh(geo, o.material);
      m.name = o.name + '_btTrim';
      const center = new THREE.Vector3((xa + xb) / 2, (b.min.y + b.max.y) / 2, cz);
      parent.worldToLocal(center);
      m.position.copy(center);
      // preserve parent rotation: assume axis-aligned parents (true for Build 13 chunks)
      m.receiveShadow = o.receiveShadow;
      m.userData.btTrimPiece = true;
      parent.add(m);
    }
    report.railsSplit.push(o.name);
  }
}

export function cleanupDoorways(root) {
  const report = { signsMoved: [], railsSplit: [] };
  root.updateMatrixWorld(true);
  try { fixFloatingSigns(root, report); } catch (e) { console.warn('BT doorway sign cleanup skipped:', e); }
  try { fixUncutRails(root, report); } catch (e) { console.warn('BT rail cleanup skipped:', e); }
  return report;
}
