import { THREE as T } from './three.js?v=20261223-wheel1';
import { applyTriplanar, bake, getShipTextures } from './ShipTextures.js?v=20261223-wheel1';

/**
 * What the Fair is made of. Woods, metals and cloths are the ship's own; what a ship has none of (white staff, brick,
 * cobbles, lawn) is baked here the same way, so both places sit in one picture.
 */
const rnd = (x, y, s = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const ease = (t) => t * t * (3 - 2 * t);
/** Smooth noise that repeats after n cells. */
function noise(u, v, n, s) {
  const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = ease(x - i), b = ease(y - j), g = (p, q) => rnd(((p % n) + n) % n, ((q % n) + n) % n, s);
  return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b;
}
const fbm = (u, v, n, s) => noise(u, v, n, s) * 0.55 + noise(u, v, n * 2, s + 1) * 0.28 + noise(u, v, n * 4, s + 2) * 0.17;
const lit = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

/** Courses of blocks: rows by cols to the tile, every other course half a block along. */
function courses({ rows, cols, joint, face, gap, vary, rough, bond = 0.5, soft = 0.1 }) {
  return (u, v) => {
    const y = v * rows, r = Math.floor(y), x = u * cols + (r % 2 ? bond : 0), c = Math.floor(x) % cols, fx = x - Math.floor(x), fy = y - r;
    const w = cols / rows, d = Math.min(Math.min(fx, 1 - fx) / w, Math.min(fy, 1 - fy)), k = Math.max(0, Math.min(1, (d - joint) / soft));
    const grain = fbm(u, v, 16, 3), tone = 1 + (rnd(c, r, 5) - 0.5) * vary + (grain - 0.5) * 0.22, a = lit(gap, 0.85 + grain * 0.3), b = lit(face, tone);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, 0.25 + k * 0.5 + grain * 0.15, rough + (1 - k) * 0.1 - grain * 0.1];
  };
}
/** Rounded setts, laid by hand. */
function setts(n, face, gap) {
  return (u, v) => {
    const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let best = 9, two = 9, id = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const p = ((i + a) % n + n) % n, q = ((j + b) % n + n) % n, d = Math.hypot(i + a + 0.5 + (rnd(p, q, 1) - 0.5) * 0.5 - x, j + b + 0.5 + (rnd(p, q, 2) - 0.5) * 0.5 - y); if (d < best) { two = best; best = d; id = rnd(p, q, 9); } else if (d < two) two = d; }
    const k = Math.max(0, Math.min(1, (two - best) / 0.22)), g = fbm(u, v, 16, 4), c = lit(face, 0.8 + id * 0.36 + (g - 0.5) * 0.2);
    return [gap[0] + (c[0] - gap[0]) * k, gap[1] + (c[1] - gap[1]) * k, gap[2] + (c[2] - gap[2]) * k, 0.15 + ease(k) * 0.65 + g * 0.1, 0.92 - k * 0.22];
  };
}
const RECIPE = {
  staff: [courses({ rows: 4, cols: 2, joint: 0.012, soft: 0.02, face: [226, 217, 198], gap: [186, 175, 154], vary: 0.05, rough: 0.82 }), 0.28, 0.006],
  smooth: [(u, v) => { const g = fbm(u, v, 6, 7), f = fbm(u, v, 24, 8), c = lit([214, 199, 170], 0.93 + g * 0.12 + f * 0.04); return [...c, 0.4 + f * 0.2, 0.86]; }, 0.4, 0.003],
  brick: [courses({ rows: 12, cols: 4, joint: 0.07, soft: 0.07, face: [116, 72, 56], gap: [132, 122, 106], vary: 0.34, rough: 0.9 }), 1.05, 0.008],
  stone: [courses({ rows: 3, cols: 2, joint: 0.012, soft: 0.03, face: [188, 176, 150], gap: [120, 110, 94], vary: 0.12, rough: 0.85 }), 0.6, 0.008],
  paving: [courses({ rows: 4, cols: 4, joint: 0.012, soft: 0.02, face: [168, 154, 132], gap: [98, 87, 72], vary: 0.16, rough: 0.8, bond: 0.5 }), 0.26, 0.006],
  cobble: [setts(10, [112, 106, 98], [52, 47, 41]), 0.55, 0.02],
  lawn: [(u, v) => { const g = fbm(u, v, 8, 11), f = noise(u, v, 128, 12), k = 0.62 + g * 0.5 + f * 0.35; return [62 * k, 84 * k, 40 * k, f * 0.8 + g * 0.2, 0.97]; }, 0.4, 0.02],
  walnut: [(u, v) => { const w = noise(u, v, 4, 21) * 0.5, a = noise(u + w * 0.02, v * 0.125, 64, 22), b = noise(u, v * 0.0625, 128, 23), g = fbm(u, v, 5, 24), k = 0.66 + a * 0.3 + b * 0.22 + g * 0.25; return [104 * k, 76 * k, 52 * k, 0.4 + b * 0.3, 0.5 + a * 0.18]; }, 0.7, 0.002],
  light_oak: [(u, v) => { const w = noise(u, v, 4, 31) * 0.5, a = noise(u + w * 0.02, v * 0.125, 64, 32), b = noise(u, v * 0.0625, 128, 33), g = fbm(u, v, 5, 34), k = 0.62 + a * 0.34 + b * 0.24 + g * 0.2; return [128 * k, 88 * k, 50 * k, 0.4 + b * 0.3, 0.55 + a * 0.18]; }, 0.7, 0.002],
  marble: [(u, v) => { const g = fbm(u, v, 5, 41), q = Math.abs(fbm(u, v, 7, 43) - 0.5), k = 0.95 + g * 0.08 - Math.max(0, 0.05 - q) * 2.4; return [222 * k, 216 * k, 204 * k, 0.5, 0.3 + g * 0.1]; }, 0.9, 0.0005],
  hay: [(u, v) => { const a = noise(u, v * 0.25, 128, 51), b = noise(u * 0.25, v, 128, 52), g = fbm(u, v, 9, 53), k = 0.5 + Math.max(a, b) * 0.55 + g * 0.2; return [178 * k, 138 * k, 70 * k, Math.max(a, b), 0.95]; }, 0.9, 0.012],
  // A figured paper: an ogee trellis with a flower in every opening, two greens and a little gold.
  cafe_paper: [(u, v) => { const a = Math.cos(u * Math.PI * 2), b = Math.cos(v * Math.PI * 2), f = a + b * 0.94, x = Math.min(u, 1 - u) , y = Math.min(v, 1 - v), p = Math.abs(u - 0.5), q = Math.abs(v - 0.5), bud = (m, n, s) => { const r = Math.hypot(m, n * 0.72) * s, t = Math.atan2(m, n); return ease(Math.max(0, Math.min(1, (0.62 + 0.38 * Math.cos(t * 6) - r * 4.4) * 2.4))); }, k = Math.max(bud(x, y, 1), bud(p, q, 1)), l = ease(Math.max(0, 1 - Math.abs(f) / 0.13)), g = 0.96 + (noise(u, v, 64, 61) - 0.5) * 0.12, m = Math.max(k * 0.75, l); return [(112 + m * 34) * g, (116 + m * 24) * g, (82 + m * 8) * g, 0.4 + m * 0.4, 0.88 - m * 0.2]; }, 2.9, 0.002],
  // Old Vienna's plaster: ochre, laid by hand, with a small painted sprig here and there.
  vienna_stucco: [(u, v) => { const n = noise(u, v, 6, 21) * 0.6 + noise(u, v, 24, 22) * 0.4, g = 0.88 + n * 0.2, U = u * 2 % 1, W = v * 2 % 1, odd = (Math.floor(u * 2) + Math.floor(v * 2)) % 2, p = U - 0.5, q = W - 0.5, r = Math.hypot(p, q), a = Math.atan2(p, q), s = odd ? 0 : ease(Math.max(0, Math.min(1, (0.13 * (0.45 + 0.55 * Math.abs(Math.cos(a * 2))) - r) * 26))), d = ease(Math.max(0, Math.min(1, (0.032 - r) * 60))); return [(176 - s * 96 + d * 70) * g, (140 - s * 64 + d * 60) * g, (84 - s * 46 + d * 10) * g, n * 0.8, 0.92]; }, 1.1, 0.003],
  leaf: [(u, v) => { const f = noise(u, v, 48, 13), g = fbm(u, v, 12, 14), k = 0.4 + f * 0.75 + g * 0.35; return [48 * k, 74 * k, 34 * k, f, 0.85]; }, 0.7, 0.05],
};
/** level.json's name -> one of the ship's own cloths and woods, [tint, scale]. */
const SHIP = {
  plank: 'bt_deck_planks', oak: 'oak', velvet: 'velvet', brass: 'gold', gilt: 'gold', copper: 'copper', iron: 'steel', girder: 'steel', steel: 'steel', pewter: 'steel',
  tile: 'tile', lino: 'bt_lino', black: 'black', canvas: 'linen', paper: 'linen', cloth_green: 'green', belt_fast: 'bt_deck_planks', belt_slow: 'bt_deck_planks',
};
const BAKED = { staff: 'staff', plaster: 'smooth', limestone: 'stone', brick: 'brick', brick_dark: 'brick', terracotta: 'brick', cobble: 'cobble', paving: 'paving', lawn: 'lawn', leaf: 'leaf', dark_wood: 'walnut', walnut: 'walnut', light_oak: 'light_oak', smooth_marble: 'marble', hay: 'hay', cafe_paper: 'cafe_paper', vienna_stucco: 'vienna_stucco' };
const TINT = { brick_dark: 0xb09a92, terracotta: 0xffb890, iron: 0x6a6d74, girder: 0x7f9482, plaster: 0xffffff, walnut: 0xb08a76 };
const GLOW = { bulb: 3.2, lamp_glow: 2.6, arc_glow: 2.6, lens: 3, gas_glow: 2, street_gas: 2.4, furnace_glow: 2, window_glow: 0.3, house_window: 0.28, shop_window: 0.34, glow_blue: 0.9, glow_rose: 0.9 };

export const clock = { value: 0 };
/** The Basin and the lake: dark, with a slow ripple that breaks up the lamplight. */
function water() {
  const m = new T.MeshStandardMaterial({ color: 0x0b1b22, roughness: 0.14, metalness: 0, envMapIntensity: 1.5 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vAt; uniform float uT;
      vec2 swell(vec2 p) { vec2 g = vec2(0.0); float a = 0.5, f = 0.9, w = 1.0; for (int i = 0; i < 6; i++) { vec2 d = vec2(cos(w), sin(w)); g += d * a * cos(dot(p, d) * f + uT * (0.7 + f * 0.25) + w * 7.0); f *= 1.74; a *= 0.74; w += 2.4; } return g; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float far = length(vViewPosition); vec2 g = swell(vAt.xz) * 0.09 / (1.0 + far * 0.03); normal = normalize((viewMatrix * vec4(normalize(vec3(-g.x, 1.0, -g.y)), 0.0)).xyz); }`);
  };
  return m;
}
const sets = {}, made = new Map();
export function fairMaterial(src) {
  const name = src.name; if (made.has(name)) return made.get(name);
  let m;
  if (BAKED[name]) {
    const [fn, scale, bump] = RECIPE[BAKED[name]], tex = sets[BAKED[name]] ??= bake(fn, { aniso: 8 });
    m = new T.MeshStandardMaterial({ color: TINT[name] ?? 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0.6 }); applyTriplanar(m, tex, { scale, bump, roughAmt: 1 });
  } else if (SHIP[name]) {
    const stand = new T.MeshStandardMaterial({ color: src.color.clone(), roughness: src.roughness, metalness: 0 }); stand.name = SHIP[name];
    m = getShipTextures().upgradeMaterial(stand); if (TINT[name]) m.color.setHex(TINT[name]);
    if (name === 'gilt') { m.metalness = 0.4; m.envMapIntensity = 1.6; m.emissive.setHex(0x2c1c06); }   // gold leaf, lit from below all night
  } else if (name === 'glass') m = new T.MeshStandardMaterial({ color: 0x9fb4b8, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.24, depthWrite: false, side: T.DoubleSide });
  else if (name === 'mirror') m = new T.MeshStandardMaterial({ color: 0xcfd8dc, roughness: 0.06, metalness: 1, envMapIntensity: 1.2 });
  else if (name === 'water') m = water();
  else { m = new T.MeshStandardMaterial({ color: src.color.clone(), roughness: Math.max(0.35, src.roughness), metalness: 0, envMapIntensity: 0.6 }); if (GLOW[name]) { m.emissive.copy(src.color); m.emissiveIntensity = GLOW[name]; m.color.multiplyScalar(0.3); } }
  m.name = name; made.set(name, m); return m;
}
export const fairMade = made;
