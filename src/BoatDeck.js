import { THREE as T } from './three.js?v=20261223-wheel1';
import { applyTriplanar, aaaSet } from './ShipTextures.js?v=20261223-wheel1';

/**
 * The outside of the ship: cream panelled deckhouses with gilt mouldings, wall lamps and lit windows, wet
 * mahogany planks, orange funnels with black tops, rigging, a night sea with far lights, and the engraved
 * ring you board at. It replaces the plain slabs and boxes the kit had here; what you bump into is unchanged.
 *
 * Every lamp on deck lights the deck, walls, boats and funnels in the shader (LAMPS), so all the pools of
 * light are there at once and the wet planks carry a streak from each. The eight moving lights (Kit.js)
 * then only have to light people.
 */
const Y = 14.4;
const SKIP = { 'Boat.main': new Set([21, 23, 30, 31, 32, 40, 47, 48]), 'ship.fore': new Set([1044, 1046, 1047, 1048, 1054, 1061]), 'ship.aft': new Set([1046, 1047, 1048, 1068, 1074]) };
export const deckSkips = (id, shape) => !!SKIP[id]?.has(+shape);

// ---- building ------------------------------------------------------------------------------------------------
class Build {
  constructor() { this.p = []; this.n = []; }
  quad(a, b, c, d) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map((x) => x / l);
    for (const q of [a, b, c, a, c, d]) { this.p.push(...q); this.n.push(...n); }
  }
  add(geo, m) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()); if (m) g.applyMatrix4(m);
    const P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); } return this;
  }
  box(x0, y0, z0, x1, y1, z1) { return this.add(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), new T.Matrix4().makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); }
  rod(a, b, r, seg = 6) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), l = d.length();
    return this.add(new T.CylinderGeometry(r, r, l, seg, 1, true), new T.Matrix4().compose(A.add(B).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)));
  }
  mesh(name, mat, cast = false) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    const m = new T.Mesh(g, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; return m;
  }
}
const lathe = (pts, seg = 20) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), seg);
const at = (x, y, z, sx = 1, sy = sx, sz = sx, ry = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), ry), new T.Vector3(sx, sy, sz));

// ---- lamps ---------------------------------------------------------------------------------------------------
const LAMPS = [], MAX = 26;               // ship space x, y, z, strength
const slots = (n) => Array.from({ length: n }, () => new T.Vector4(0, -999, 0, 0));
const uLamp = { value: slots(MAX) }, uCount = { value: 0 };
const lamp = (x, y, z, k = 1) => LAMPS.push([x, y, z, k, 0]);
// The funnels have their own few lamps on the roofs, so nothing below has to reckon with them.
const uHigh = { value: slots(MAX) }, uHighs = { value: 0 }, high = (x, y, z, k) => uHigh.value[uHighs.value++].set(x, y, z, k);
/** The lamps that matter most from where you stand; the last few fade in and out so none is seen to switch. */
export function nearLamps(p) {
  for (const l of LAMPS) l[4] = Math.hypot(l[0] - p.x, l[2] - p.z) / (.7 + .3 * Math.min(2, l[3]));
  LAMPS.sort((a, b) => a[4] - b[4]); const n = uCount.value = Math.min(MAX, LAMPS.length), edge = LAMPS[MAX]?.[4] ?? 1e9;
  for (let i = 0; i < n; i++) { const l = LAMPS[i]; uLamp.value[i].set(l[0], l[1], l[2], l[3] * Math.min(1, (edge - l[4]) / 3)); }
}
export const deckTime = { value: 0 };

const LIGHT_PARS = `
uniform vec4 uLamp[${MAX}]; uniform int uLamps; varying vec3 vDeckEye;
void deckLamps(vec3 P, vec3 N, float rough, out vec3 dif, out vec3 spe) {
  float e = 0., s = 0., a = max(rough * rough, .012); vec3 V = normalize(vDeckEye - P); float nv = max(dot(N, V), .06);
  for (int i = 0; i < ${MAX}; i++) {
    if (i >= uLamps) break;
    vec3 d = uLamp[i].xyz - P; float r2 = dot(d, d); if (r2 > 196.) continue;
    vec3 l = d * inversesqrt(r2); float nl = dot(N, l); if (nl <= 0.) continue;
    float w = 1. - r2 / 196.; float I = uLamp[i].w * w * w / (r2 + .30);
    e += I * nl;
    float nh = max(dot(N, normalize(l + V)), 0.); s += min(D_GGX(a, nh) * V_GGX_SmithCorrelated(a, nl, nv) * nl, 60.) * I * (.045 + .5 * pow(1. - max(dot(V, normalize(l + V)), 0.), 5.));
  }
  e += .085;   // light thrown back by the walls and boards
  dif = vec3(1., .72, .45) * e * 1.5; spe = vec3(1., .74, .46) * s;
}
`;
/** Light a triplanar material by the deck's lamps. planks: draw the deck boards. */
function lampLit(mat, { planks = false, gain = 1, spec = 1, tall = false } = {}) {
  const before = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    before(sh, r);
    sh.uniforms.uLamp = tall ? uHigh : uLamp; sh.uniforms.uLamps = tall ? uHighs : uCount;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDeckEye;').replace('vBtWPos = ', 'vDeckEye = (uBtShipInv * vec4(cameraPosition, 1.)).xyz;\n vBtWPos = ');
    let f = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + LIGHT_PARS)
      .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('( NUM_POINT_LIGHTS > 0 )', '( 0 > 1 )'))
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 dl, sl; deckLamps(vBtWPos, normalize(inverseTransformDirection(normal, viewMatrix)), roughnessFactor, dl, sl);
        totalEmissiveRadiance += diffuseColor.rgb * RECIPROCAL_PI * dl * ${gain.toFixed(2)} + sl * ${spec.toFixed(2)}; }`);
    if (planks) f = f.replace('#include <common>', `#include <common>
      float dkH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
      float dkN(vec2 p) { vec2 i = floor(p), q = fract(p); q = q * q * (3. - 2. * q); return mix(mix(dkH(i), dkH(i + vec2(1., 0.)), q.x), mix(dkH(i + vec2(0., 1.)), dkH(i + 1.), q.x), q.y); }
      float dkId, dkSeam, dkWet;`)
      .replace('diffuseColor.rgb *= mix(vec3(1.0), btAlb.rgb, uBtTexAmt);', `
      { vec2 p = vBtWPos.xz; float W = .118, L = 2.35, cx = p.x / W, ci = floor(cx), cz = p.y / L + dkH(vec2(ci, 7.)) * 5., ri = floor(cz);
        dkId = dkH(vec2(ci, ri));
        vec3 g = texture2D(uBtMap, vec2(p.x * 1.7 + dkId * 5., p.y * .42 + dkId * 9.)).rgb; float l = dot(g, vec3(.3, .6, .1));
        float dx = (.5 - abs(fract(cx) - .5)) * W, dz = (.5 - abs(fract(cz) - .5)) * L, fx = max(fwidth(p.x), 1e-4), fz = max(fwidth(p.y), 1e-4);
        float a = (1. - smoothstep(.0022, .0022 + fx, dx)) * min(1., .005 / fx), b = (1. - smoothstep(.0018, .0018 + fz, dz)) * min(1., .004 / fz);
        dkSeam = max(a, b * .85);
        dkWet = smoothstep(.32, .70, dkN(p * .55) * .65 + dkN(p * 1.9 + 7.) * .35);
        vec3 c = mix(vec3(.098, .050, .032), vec3(.190, .097, .060), dkId * .75 + .25 * dkN(p * vec2(9., .8))) * (.55 + 3.2 * l);
        diffuseColor.rgb = c * (1. - .82 * dkSeam) * mix(1., .72, dkWet); }`)
      .replace('#include <normal_fragment_maps>', `roughnessFactor = mix(.47, .27, dkWet) + (dkId - .5) * .07 + dkSeam * .4;
      { float k = 1. / (1. + 40. * fwidth(vBtWPos.x)); float t2 = fract(dkId * 57.3);
        normal = normalize(normal + (viewMatrix * vec4((dkId - .5) * .030, 0., (t2 - .5) * .016, 0.)).xyz * k); }`);
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => key + '-deck' + (planks ? 'p' : '') + (tall ? 't' : '') + gain + '/' + spec;
  mat.needsUpdate = true; return mat;
}

let M = null;
function mats(s) {
  if (M) return M;
  const std = (o) => new T.MeshStandardMaterial({ metalness: 0, envMapIntensity: .55, ...o });
  const plaster = aaaSet('plaster_cream', { normal: true, nrmStr: .22, aniso: 8 }), wood = aaaSet('mahogany_wood', { normal: true, nrmStr: .35, aniso: 8 }), walnut = aaaSet('walnut_wood', { aniso: 8 }), iron = aaaSet('riveted_iron_hull', { normal: true, nrmStr: .7, aniso: 8 }), brass = aaaSet('antique_brass', { aniso: 8 });
  M = {};
  M.cream = lampLit(applyTriplanar(std({ name: 'deck cream', color: 0xf6ecd6, roughness: .42 }), plaster, { scale: .5, bump: 0, roughAmt: .25 }));
  M.planks = lampLit(applyTriplanar(std({ name: 'deck planks', color: 0xffffff, roughness: .4, envMapIntensity: .8 }), wood, { scale: .5, bump: 0, roughAmt: 0 }), { planks: true, gain: 1.25, spec: 1.5 });
  M.wood = lampLit(applyTriplanar(std({ name: 'deck mahogany', color: new T.Color(1.55, 1.38, 1.25), roughness: .24, envMapIntensity: 1 }), wood, { scale: .9, bump: 0, roughAmt: .12 }), { gain: 1.2 });
  M.gilt = lampLit(applyTriplanar(std({ name: 'deck gilt', color: 0xffeebb, roughness: .36, metalness: .35, envMapIntensity: 1 }), brass, { scale: 1, bump: 0, roughAmt: .3 }), { gain: 2.0, spec: 1.6 });
  M.iron = lampLit(applyTriplanar(std({ name: 'deck iron', color: 0x2a2826, roughness: .42, metalness: .1 }), walnut, { scale: 1, bump: 0, roughAmt: 0 }));
  M.rail = lampLit(applyTriplanar(std({ name: 'deck rail paint', color: 0xd9d2c0, roughness: .4 }), plaster, { scale: 1, bump: 0, roughAmt: .2 }));
  M.buff = lampLit(applyTriplanar(std({ name: 'funnel buff', color: new T.Color(2.6, .92, .26), roughness: .55 }), iron, { scale: .16, bump: 0, roughAmt: .2 }), { gain: 1.5, spec: .5, tall: true });
  M.black = lampLit(applyTriplanar(std({ name: 'funnel black', color: 0x1c1a19, roughness: .5 }), iron, { scale: .16, bump: 0, roughAmt: .3 }), { gain: 1.5, tall: true });
  M.hull = lampLit(applyTriplanar(std({ name: 'boat hull', color: 0xefe4cd, roughness: .38, vertexColors: true }), wood, { scale: .7, bump: 0, roughAmt: 0 }));
  { // the boat's planks are painted: keep the paint, only the seats show wood
    const b = M.hull.onBeforeCompile, k = M.hull.customProgramCacheKey();
    M.hull.onBeforeCompile = (sh, r) => { b(sh, r); sh.fragmentShader = sh.fragmentShader.replace('diffuseColor.rgb *= mix(vec3(1.0), btAlb.rgb, uBtTexAmt);', 'float seat = 1. - step(.5, vColor.r); diffuseColor.rgb = mix(diffuseColor.rgb * (.86 + .5 * btAlb.r), btAlb.rgb * vec3(2.6, 1.75, 1.45), seat);').replace('#include <color_fragment>', '').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n roughnessFactor = mix(.42, .20, 1. - step(.5, vColor.r));'); };
    M.hull.customProgramCacheKey = () => k + '-hull';
  }
  M.davit = lampLit(applyTriplanar(std({ name: 'deck davit', color: 0x6a3c24, roughness: .36 }), plaster, { scale: 1, bump: 0, roughAmt: .1 }), { gain: 1.2 });
  M.canvas = lampLit(applyTriplanar(std({ name: 'deck canvas', color: 0xb9ac90, roughness: .9 }), plaster, { scale: 1.4, bump: 0, roughAmt: 0 }));
  M.glow = new T.MeshBasicMaterial({ name: 'deck lamp glass', color: new T.Color(1, .70, .40).multiplyScalar(5.5), fog: false });
  M.pane = paneMaterial();
  M.inner = new T.MeshStandardMaterial({ name: 'entrance cream', color: 0xe9dcc2, roughness: .5 });
  return M;
}
function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
// What shows through a lit window: a lamp-lit room, a dado, a lampshade, net curtains drawn to the sides.
function paneMaterial() {
  const map = canvas(256, 384, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e2a35c'); g.addColorStop(.42, '#f7cd86'); g.addColorStop(.72, '#a8703c'); g.addColorStop(1, '#3a2416'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const l = x.createRadialGradient(150, 150, 4, 150, 150, 120); l.addColorStop(0, '#fff2cf'); l.addColorStop(1, '#fff2cf00'); x.fillStyle = l; x.fillRect(0, 0, w, h);
    x.fillStyle = '#6a3a1fcc'; x.fillRect(0, h * .74, w, 10); 
    for (const m of [0, 1]) for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#fbe6bd66' : '#caa06a77'; const a = i * 7; x.beginPath(); const X = (v) => m ? w - v : v; x.moveTo(X(a), 0); x.lineTo(X(a + 7), 0); x.quadraticCurveTo(X(a + 7 - 6), h * .55, X((a + 7) * .55), h * .72); x.lineTo(X(a * .55), h * .72); x.quadraticCurveTo(X(a - 6), h * .55, X(a), 0); x.fill(); }
  });
  return new T.MeshBasicMaterial({ name: 'deck window', map, color: new T.Color(1, .86, .66).multiplyScalar(.72), fog: true });
}

// ---- a panelled wall -----------------------------------------------------------------------------------------
// Wall space: u along the wall, v up from the deck, w out from it.
function wall(B, o) {
  const { x, z, dir, len, doors = [], windows = false, sconce = true, plain = [], endcaps = [0, 0] } = o;   // dir: angle the wall faces
  const nx = Math.sin(dir), nz = Math.cos(dir), ux = nz, uz = -nx, q = (u, v, w) => [x + ux * u + nx * w, Y + v, z + uz * u + nz * w];
  const strip = (b, u0, u1, prof) => { for (let i = 0; i + 1 < prof.length; i++) { const [w0, v0] = prof[i], [w1, v1] = prof[i + 1]; b.quad(q(u0, v0, w0), q(u1, v0, w0), q(u1, v1, w1), q(u0, v1, w1)); } };
  const block = (b, u0, v0, u1, v1, w, w0 = 0) => {
    b.quad(q(u0, v0, w), q(u1, v0, w), q(u1, v1, w), q(u0, v1, w)); b.quad(q(u0, v0, w0), q(u0, v0, w), q(u0, v1, w), q(u0, v1, w0)); b.quad(q(u1, v0, w), q(u1, v0, w0), q(u1, v1, w0), q(u1, v1, w));
    b.quad(q(u0, v1, w), q(u1, v1, w), q(u1, v1, w0), q(u0, v1, w0)); b.quad(q(u0, v0, w0), q(u1, v0, w0), q(u1, v0, w), q(u0, v0, w)); };
  const frame = (b, u0, v0, u1, v1, prof) => { for (let i = 0; i + 1 < prof.length; i++) { const [a, w0] = prof[i], [c, w1] = prof[i + 1];
    b.quad(q(u0 + a, v0 + a, w0), q(u1 - a, v0 + a, w0), q(u1 - c, v0 + c, w1), q(u0 + c, v0 + c, w1)); b.quad(q(u1 - a, v0 + a, w0), q(u1 - a, v1 - a, w0), q(u1 - c, v1 - c, w1), q(u1 - c, v0 + c, w1));
    b.quad(q(u1 - a, v1 - a, w0), q(u0 + a, v1 - a, w0), q(u0 + c, v1 - c, w1), q(u1 - c, v1 - c, w1)); b.quad(q(u0 + a, v1 - a, w0), q(u0 + a, v0 + a, w0), q(u0 + c, v0 + c, w1), q(u0 + c, v1 - c, w1)); } };
  const MOULD = [[0, .006], [.008, .034], [.026, .040], [.040, .026], [.052, .026], [.064, .008]], BEAD = [[.082, .008], [.088, .019], [.100, .019], [.107, .008]];
  const { cream, gilt, glow, pane } = B, W0 = .006;
  const panel = (u0, v0, u1, v1) => { frame(cream, u0, v0, u1, v1, MOULD); frame(gilt, u0, v0, u1, v1, BEAD); };
  const spans = []; let p = 0; for (const [a, b] of doors) { spans.push([p, a]); p = b; } spans.push([p, len]);
  const bracket = (u, v) => {        // brass wall lamp with two tulip glasses
    const m = new T.Matrix4().makeRotationY(dir), put = (b, geo, uu, vv, ww, k = 1) => b.add(geo, new T.Matrix4().makeTranslation(...q(uu, vv, ww)).multiply(m).scale(new T.Vector3(k, k, k)));
    put(gilt, new T.SphereGeometry(.055, 12, 8).scale(1, 1.9, .5), u, v, .075); put(gilt, new T.SphereGeometry(.022, 8, 6), u, v - .13, .085);
    for (const d of [-1, 1]) {
      const c = new T.CatmullRomCurve3([[0, -.02, 0], [d * .05, -.07, .07], [d * .10, -.03, .12], [d * .105, .02, .125]].map((a) => new T.Vector3(...a)));
      put(gilt, new T.TubeGeometry(c, 10, .0085, 6), u, v, .08); put(gilt, lathe([[.001, 0], [.022, .004], [.028, .018], [.018, .026]], 12), u + d * .105, v + .02, .205);
      put(glow, lathe([[.018, 0], [.036, .022], [.044, .055], [.041, .085], [.052, .115]], 14), u + d * .105, v + .045, .205);
    }
    const L = q(u, v + .12, .24); lamp(L[0], L[1], L[2], 1);
  };
  let n = 0;
  for (const [a, b] of spans) {
    const L = b - a; if (L < .12) continue;
    const bays = Math.max(1, Math.round(L / 1.42)), bw = L / bays;
    for (let g = a; g < b - .01; g += .5) cream.quad(q(g, 0, W0), q(Math.min(b, g + .5), 0, W0), q(Math.min(b, g + .5), 3.1, W0), q(g, 3.1, W0));   // the sheet everything stands on
    strip(cream, a, b, [[.05, 0], [.05, .17], [.03, .20], [.03, .23], [W0, .245]]);
    strip(cream, a, b, [[W0, .955], [.03, .965], [.045, .985], [.045, 1.01], [.028, 1.03], [W0, 1.045]]);
    strip(gilt, a, b, [[.046, .992], [.050, .996], [.050, 1.004], [.046, 1.008]]);
    for (let i = 0; i < bays; i++) {
      const u0 = a + i * bw + .17, u1 = a + (i + 1) * bw - .17; if (u1 - u0 < .25) continue;
      panel(u0, .32, u1, .89);
      if (windows && (windows === true || windows.includes(n))) {
        const w0 = u0 + .02, w1 = u1 - .02, v0 = 1.14, v1 = 2.52, G = [[0, .008], [.012, .062], [.05, .066], [.066, .05], [.07, .02]];
        frame(cream, w0, v0, w1, v1, G); frame(gilt, w0, v0, w1, v1, [[.068, .022], [.072, .034], [.084, .034], [.088, .014]]);
        const s = q(w0 + .06, v0 + .06, .012), e = q(w1 - .06, v0 + .06, .012), e2 = q(w1 - .06, v1 - .06, .012), s2 = q(w0 + .06, v1 - .06, .012);
        pane.p.push(...s, ...e, ...e2, ...s, ...e2, ...s2); pane.uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); for (let k = 0; k < 6; k++) pane.n.push(nx, 0, nz);
        const m = (w0 + w1) / 2; block(cream, m - .014, v0 + .07, m + .014, v1 - .07, .034, .012); for (const v of [.72]) block(cream, w0 + .07, v0 + (v1 - v0) * v - .012, w1 - .07, v0 + (v1 - v0) * v + .012, .032, .012);
        block(cream, w0 - .03, v0 - .05, w1 + .03, v0, .10); const c = q(m, 1.8, .55); if (i % 3 === 1) lamp(c[0], c[1], c[2], .8);
      } else panel(u0, 1.15, u1, 2.56);
      n++;
    }
    for (let i = 0; i <= bays; i++) {              // fluted pilasters on gilt feet, with scrolled capitals
      const c = a + i * bw, end = i === 0 || i === bays, u0 = Math.max(i ? c - .115 : c, a), u1 = Math.min(i < bays ? c + .115 : c, b);
      const L0 = i === 0 ? c + .02 : c - .115, L1 = i === bays ? c - .02 : c + .115, m = (L0 + L1) / 2;
      block(cream, L0 - .015, 0, L1 + .015, .26, .085); block(cream, L0, .26, L1, 2.46, .062);
      const F = Math.max(2, Math.round((L1 - L0) / .055)); for (let k = 0; k < F; k++) { const f0 = L0 + (L1 - L0) * (k + .22) / F, f1 = L0 + (L1 - L0) * (k + .78) / F; block(cream, f0, 1.08, f1, 2.40, .076, .06); block(cream, f0, .33, f1, .90, .074, .06); }
      block(gilt, L0 - .006, 2.46, L1 + .006, 2.482, .075); block(cream, L0 + .008, 2.482, L1 - .008, 2.60, .07); block(gilt, L0 - .02, 2.60, L1 + .02, 2.632, .10); block(gilt, L0 - .004, .262, L1 + .004, .276, .078);
      const R = new T.Matrix4().makeRotationY(dir); for (const d of [L0 + .022, L1 - .022]) gilt.add(new T.TorusGeometry(.021, .010, 6, 14), new T.Matrix4().makeTranslation(...q(d, 2.565, .078)).multiply(R));
      for (let k = 0; k < 3; k++) gilt.add(new T.SphereGeometry(.017, 6, 5).scale(.8, 1.7, .6), new T.Matrix4().makeTranslation(...q(m + (k - 1) * .045, 2.525 + (k === 1 ? .012 : 0), .074)).multiply(R));
      if (sconce && (end ? bays === 1 && i === 0 : (i + bays) % 2 === 0)) bracket(m, 1.95);
    }
  }
  for (const [i, [a, b]] of doors.entries()) {      // door case
    for (const [u, d] of [[a, -1], [b, 1]]) { const e = u + d * .0; block(cream, Math.min(e, e + d * .02), 0, Math.max(e, e + d * .02), 2.34, .07); }
    block(cream, a - .06, 2.30, b + .06, 2.38, .085); block(gilt, a - .05, 2.382, b + .05, 2.394, .078);
    for (let g = a; g < b - .01; g += .5) cream.quad(q(g, 2.38, W0), q(Math.min(b, g + .5), 2.38, W0), q(Math.min(b, g + .5), 3.1, W0), q(g, 3.1, W0));
    if (!plain.includes(i)) { panel(a + .06, 2.42, b - .06, 2.66); const m = (a + b) / 2, R = new T.Matrix4().makeRotationY(dir);
      for (let k = -3; k <= 3; k++) gilt.add(new T.SphereGeometry(.05, 8, 6).scale(.42, 1.15 - Math.abs(k) * .16, .32), new T.Matrix4().makeTranslation(...q(m + k * .042, 2.545 - Math.abs(k) * .008, .02)).multiply(R).multiply(new T.Matrix4().makeRotationZ(-k * .28))); }
  }
  // Frieze, dentils and cornice run right over the doors and turn the corners.
  const [e0, e1] = endcaps, c0 = -e0 * .22, c1 = len + e1 * .22;
  strip(cream, 0, len, [[W0, 2.66], [.04, 2.675], [.04, 2.70], [W0, 2.712]]); strip(gilt, 0, len, [[.041, 2.681], [.047, 2.685], [.047, 2.692], [.041, 2.696]]);
  strip(cream, c0, c1, [[W0, 2.90], [.05, 2.915], [.05, 2.94], [.12, 2.97], [.12, 3.0], [.20, 3.07], [.22, 3.10], [.22, 3.20], [.20, 3.28], [-.12, 3.285]]);
  strip(gilt, c0, c1, [[.221, 3.125], [.228, 3.13], [.228, 3.150], [.221, 3.155]]);
  for (let u = .05; u < len - .03; u += .11) block(cream, u, 2.855, u + .055, 2.905, .055);
  for (const [e, u] of [[e0, c0], [e1, c1]]) if (e) for (const [w0, w1, v0, v1] of [[0, .22, 3.08, 3.28]]) cream.quad(q(u, v0, w0), q(u, v0, w1), q(u, v1, w1), q(u, v1, w0)), cream.quad(q(u, v0, w1), q(u, v0, w0), q(u, v1, w0), q(u, v1, w1));
}

// The rail round the deckhouse roofs, set back from the edge.
function roofRail(b, pts, step = 1.35) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / step)), y = Y + 3.27;
    for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; b.rod([x, y, z], [x, y + .98, z], .018); b.add(new T.SphereGeometry(.03, 6, 5), at(x, y + .99, z)); }
    for (const h of [.34, .66, .97]) b.rod([x0, y + h, z0], [x1, y + h, z1], h > .9 ? .017 : .011);
  }
}

function lampPost(B, x, z) {
  B.iron.add(lathe([[.001, 0], [.125, 0], [.125, .05], [.095, .08], [.095, .22], [.075, .27], [.052, .34], [.044, .42], [.04, 1.5], [.036, 2.25], [.05, 2.28], [.05, 2.31], [.036, 2.34]], 14), at(x, Y, z));
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; B.iron.rod([x + Math.cos(a) * .041, Y + .45, z + Math.sin(a) * .041], [x + Math.cos(a) * .036, Y + 2.22, z + Math.sin(a) * .036], .006, 4); }
  B.gilt.add(lathe([[.045, 2.26], [.056, 2.27], [.056, 2.285], [.045, 2.295]], 14), at(x, Y, z)).add(lathe([[.035, 2.34], [.075, 2.38], [.085, 2.41], [.07, 2.425]], 14), at(x, Y, z)).add(lathe([[.075, 2.66], [.06, 2.70], [.02, 2.73], [.012, 2.78], [.001, 2.79]], 14), at(x, Y, z));
  B.glow.add(lathe([[.055, 2.42], [.092, 2.47], [.105, 2.54], [.092, 2.62], [.07, 2.665]], 16), at(x, Y, z));
  lamp(x, Y + 2.55, z, 2.1);
}
function bench(B, x, z, w, face) {      // slatted, on scrolled iron ends
  const m = at(x, Y, z, 1, 1, 1, face), bx = (b, a, c) => b.add(new T.BoxGeometry(c[0], c[1], c[2]), m.clone().multiply(new T.Matrix4().makeTranslation(a[0], a[1], a[2])));
  for (let i = 0; i < 5; i++) bx(B.wood, [0, .43, -.17 + i * .085], [w, .028, .066]);
  for (const u of [-w / 2 + .12, 0, w / 2 - .12]) { bx(B.iron, [u, .20, -.17], [.035, .42, .035]); bx(B.iron, [u, .20, .17], [.035, .42, .035]); bx(B.iron, [u, .39, 0], [.035, .035, .40]); bx(B.iron, [u, .02, 0], [.045, .035, .44]); }
}
function cowl(B, x, z) {                // ventilator: a painted trunk and a bell turned forward, red inside
  B.cream.add(lathe([[.36, 0], [.36, .06], [.30, .09], [.30, 1.25], [.33, 1.27], [.33, 1.33], [.30, 1.35], [.30, 1.45]], 24), at(x, Y, z));
  const rows = 12, seg = 24, ring = (t) => { const a = t * Math.PI / 2, c = [0, 1.45 + Math.sin(a) * .42, -(1 - Math.cos(a)) * .42 - Math.max(0, t - .75) * .25], r = .30 + .24 * t * t * t; return Array.from({ length: seg + 1 }, (_, i) => { const q = i / seg * 6.2832, u = Math.cos(q) * r, v = Math.sin(q) * r; return [x + u, Y + c[1] + v * Math.sin(a) * 1, z + c[2] + v * Math.cos(a)]; }); };
  const V = [], I = [], J = []; for (let k = 0; k <= rows; k++) V.push(...ring(k / rows)); const n = seg + 1;
  for (let k = 0; k < rows; k++) for (let i = 0; i < seg; i++) { const a = k * n + i, b = a + 1, c = a + n, d = c + 1; I.push(b, a, c, b, c, d); J.push(a, b, d, a, d, c); }
  for (const [b, ix] of [[B.cream, I], [B.red, J]]) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V.flat(), 3)); g.setIndex(ix); g.computeVertexNormals(); b.add(g); }
  { const L = V.slice(-n), r = L.map(([a, b, c]) => [a, b, c - .03]); for (let i = 0; i < seg; i++) B.gilt.quad(L[i + 1], L[i], r[i], r[i + 1]); }
}

function installDeck(s, g) {
  const m = mats(s), B = { cream: new Build(), gilt: new Build(), glow: new Build(), iron: new Build(), wood: new Build(), rail: new Build(), red: new Build(), pane: { p: [], n: [], uv: [] } };
  // The funnels are lit from the roofs, on the side people see.
  for (const z of [2.7, -12.9, -28.9]) for (const [x, dz, h, k] of [[4.2, -1.6, 4.4, 26], [4.4, 2.2, 8.4, 24], [-4.2, .5, 5, 22], [.8, 5.6, 6, 22]]) high(x, Y + h, z + dz, k);
  high(3.5, Y + 3, 26, 22); high(2.5, Y + 4, 17.5, 22);
  // Which way each wall faces: 0 = aft (+z), PI = forward, PI/2 = starboard, -PI/2 = port.
  const S = Math.PI / 2;
  wall(B, { x: 2.12, z: 5, dir: S, len: 18, doors: [[5, 7.4], [12.3, 13.7]], plain: [1], windows: [2, 3, 7], endcaps: [1, 0] });
  wall(B, { x: -10, z: 5, dir: 0, len: 12.12, doors: [[5.2, 7.6]], endcaps: [0, 1], windows: [1, 2, 5] });
  wall(B, { x: 2.12, z: -13, dir: 0, len: 1.88, endcaps: [0, 1], sconce: false });
  wall(B, { x: -4, z: -13, dir: Math.PI, len: 6, endcaps: [0, 0], windows: [1, 2] });
  for (const z of [-13, -26]) { wall(B, { x: 4, z, dir: S, len: 6, windows: true, endcaps: [1, 1] }); wall(B, { x: -4, z: z - 6, dir: -S, len: 6, windows: true, endcaps: [1, 1] }); wall(B, { x: 4, z: z - 6, dir: Math.PI, len: 8, windows: [1, 2, 3], endcaps: [1, 1] }); }
  wall(B, { x: -4, z: -26, dir: 0, len: 8, windows: [1, 2, 3], endcaps: [1, 1] });
  roofRail(B.rail, [[-9.9, 4.85], [1.95, 4.85], [1.95, -13.1], [3.85, -13.1], [3.85, -18.85], [-3.85, -18.85], [-3.85, -13.1], [-9.9, -13.1]]);
  roofRail(B.rail, [[-3.85, -26.15], [3.85, -26.15], [3.85, -31.85], [-3.85, -31.85], [-3.85, -26.15]]);
  for (const [x, z] of [[-6, 8.8], [6, 8.8], [-6.5, -24], [-6.5, -33], [6.5, -24], [6.5, -33], [3.2, -10.5], [3.2, 4.3]]) lampPost(B, x, z);
  for (const [x, z, w, f] of [[-8, 10.62, 3, 0], [3, 10.62, 3, 0], [-4.85, -21.5, 3, S], [4.85, -21.5, 3, S], [2.42, -4.5, 2, S], [2.42, 3, 2, S]]) bench(B, x, z, w, f);
  for (const [x, z] of [[-7.8, 7.8], [6, 8], [-6.8, -20], [6.8, -20]]) cowl(B, x, z);
  for (const k of ['cream', 'gilt', 'glow', 'iron', 'wood', 'rail']) g.add(B[k].mesh('Deck ' + k, m[k], k === 'iron' || k === 'wood'));
  g.add(B.red.mesh('Deck cowls', new T.MeshStandardMaterial({ color: 0x7a1c14, roughness: .6 })));
  const pg = new T.BufferGeometry(); for (const [k, n] of [['p', 3], ['n', 3], ['uv', 2]]) pg.setAttribute({ p: 'position', n: 'normal', uv: 'uv' }[k], new T.Float32BufferAttribute(B.pane[k], n));
  const pane = new T.Mesh(pg, m.pane); pane.name = 'Deck windows'; g.add(pane);
  // The moving lights follow the wall lamps too, so faces are lit where the walls are.
  for (const [x, y, z, k] of LAMPS) if (y < Y + 2.4 && k >= 1) s.kit.lights.push(['Boat.main', [x, y, z], [1, .74, .48], 5.2]);
  nearLamps({ x: 6, z: 0 });
}

/** The material a kit shape wears on the boat deck, or null to keep its own. */
export function deckMaterial(s, id, shape) {
  if (id !== 'Boat.main') return null; const m = mats(s); shape = +shape;
  if ([22, 35, 49].includes(shape)) return m.planks;
  if ([24, 25, 37, 38, 39, 50, 42, 44].includes(shape)) return m.wood;
  if (shape === 36) return m.hull;
  if ([43, 52].includes(shape)) return m.canvas;
  if ([34, 51].includes(shape)) return m.davit;
  if ([27, 29, 45, 46, 53, 54].includes(shape)) return m.rail;
  if (s.kit.mats[s.kit.geo[shape].mat].name === 'bt_hull_white') return m.inner;
  return null;
}

// ---- funnels, masts, wires, steam ----------------------------------------------------------------------------
function funnel(B, z, wires, big = true) {
  const base = Y + 3.24, H = big ? 12.6 : 8, rx = big ? 1.6 : 1, rz = big ? 2.1 : 1.6, top = base + H, cut = base + H * .73, rake = -.055;
  const lay = (b, pts) => { const geo = lathe(pts, 44), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setXYZ(i, P.getX(i) * rx, y, P.getZ(i) * rz - (y - base) * rake); } geo.computeVertexNormals(); b.add(geo, at(0, 0, z)); };
  lay(B.cream, [[1.14, base - .1], [1.14, base + .30], [1.09, base + .36], [1.03, base + .40]]);
  lay(B.buff, [[1, base], [1, cut]]); lay(B.black, [[1.001, cut], [1.001, top - .3], [1.035, top - .28], [1.035, top], [.95, top], [.95, top - 1.5]]);
  for (let y = base + 1.9; y < cut; y += 2.05) lay(B.buff, [[1.0, y], [1.012, y + .01], [1.012, y + .10], [1.0, y + .11]]);
  lay(B.black, [[1.0, cut - .04], [1.018, cut - .03], [1.018, cut + .06], [1.0, cut + .07]]);
  const f = (y) => z - rz - .10 - (y - base) * rake;       // steam pipe up the front
  B.buff.rod([0, base, f(base)], [0, top + .5, f(top + .5)], .11, 12); B.black.rod([0, top - 1.6, f(top - 1.6)], [0, top + .52, f(top + .52)], .125, 12);
  for (const sx of [-1, 1]) for (const [dz, r] of wires) B.wire.rod([sx * rx * .97, top - 1.3, z + dz * .35], [sx * r, base + .05, z + dz], .017, 4);
}
function installTops(s, g, aft) {
  const m = mats(s), B = { cream: new Build(), buff: new Build(), black: new Build(), wire: new Build(), glow: new Build() };
  if (aft) { funnel(B, 23, [], false); B.buff.add(new T.CylinderGeometry(.10, .16, 18.2, 12), at(0, 19.8, 49.8)); }
  else {
    funnel(B, 2.7, [[-3.2, 1.8], [-1, 1.85], [1.4, 1.85]]); funnel(B, -12.9, [[-4.6, 3.7], [-2.2, 3.7], [2.4, 1.85], [4.6, 1.85]]); funnel(B, -28.9, [[-2.6, 3.7], [-1, 3.7], [1.4, 3.7], [2.5, 3.7]]);
    // foremast with its crow's nest and a cluster of masthead lamps
    B.buff.add(new T.CylinderGeometry(.11, .24, 19.6, 14), at(0, 20.5, -43.6)); B.black.add(lathe([[.001, 0], [.52, 0], [.62, .5], [.62, 1.05], [.56, 1.05], [.5, .1], [.001, .1]], 18), at(0, 24, -43.5));
    B.buff.rod([-2.2, 27.2, -43.5], [2.2, 27.2, -43.5], .05, 8);
    for (const [x, y] of [[-.55, 26.9], [.55, 26.9], [-1.5, 27.0], [1.5, 27.0], [0, 30.1]]) B.glow.add(new T.SphereGeometry(.10, 10, 8), at(x, y, -43.35));
    for (const sx of [-1, 1]) for (const z of [-38, -40.5, -47, -49]) B.wire.rod([sx * .1, 27.5, -43.6], [sx * 8.2, 11.2, z], .016, 4);
    for (const [a, b] of [[[0, 29.4, -43.4], [0, 30.9, -28]], [[0, 30.9, -28.2], [0, 30.9, -12.2]], [[0, 30.9, -12.2], [0, 30.9, 3.4]], [[-1.4, 27.2, -43.4], [-1.2, 29.6, -28]], [[1.4, 27.2, -43.4], [1.2, 29.6, -28]]]) B.wire.rod(a, b, .014, 4);
  }
  const mat = { ...m, wire: new T.MeshBasicMaterial({ color: 0x0b0a0a }) };
  for (const k in B) if (B[k].p.length) g.add(B[k].mesh('Tops ' + k, mat[k]));
  if (!aft) { steam(g); shafts(g); }
}
const STEAM = [];
const puffTex = () => canvas(256, 256, (x) => { for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 78 * Math.sqrt(i / 46), px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r * .8, q = 26 + (i * 7 % 24), g = x.createRadialGradient(px, py, 0, px, py, q); g.addColorStop(0, 'rgba(255,255,255,.17)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); } });
function steam(g) {
  const map = puffTex(), list = [];
  for (const [z, n] of [[2.7, 5], [-12.9, 5], [-28.9, 5]]) for (let i = 0; i < n; i++) {
    const m = new T.Sprite(new T.SpriteMaterial({ map, color: new T.Color(1, .74, .5), transparent: true, opacity: 0, depthWrite: false, fog: false, rotation: i * 1.3 })); m.userData = { z, k: i / n, low: i % 2 }; m.name = 'Steam'; m.raycast = () => {};   // nothing to stand behind
    g.add(m); list.push(m);
  }
  STEAM.push(...list);
}
/** Moves the steam; called by LightingManager while you are outside. */
export function driftSteam(t) {
  for (const m of STEAM) {
    const u = m.userData, a = (t * .035 + u.k + u.z * .13) % 1; const k = a < 0 ? a + 1 : a;
    if (u.low) { m.position.set(-2.4 + 3.2 * Math.sin(u.z + u.k * 9) + k * 2, Y + 4.4 + k * 4.5, u.z + 2 + k * 6); m.scale.setScalar(2.4 + k * 5); m.material.opacity = .13 * Math.sin(Math.PI * k); }
    else { m.position.set(.4 + k * 5, Y + 16 + k * 7, u.z + k * 13); m.scale.setScalar(3 + k * 9); m.material.opacity = .24 * Math.sin(Math.PI * Math.min(1, k * 1.15)); m.material.color.setRGB(.42, .36, .33); }
    m.updateMatrix(); m.updateMatrixWorld(true);
  }
}
// Moonlight through the haze over the water, on the starboard side.
function shafts(g) {
  const map = canvas(256, 512, (x, w, h) => { const im = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w, v = j / h; let a = 0; for (const [c, q, k] of [[.2, .05, .8], [.38, .09, .55], [.62, .06, 1], [.8, .035, .6]]) a += k * Math.exp(-(((u - c) / q) ** 2)); a *= Math.sin(Math.PI * u) * Math.pow(1 - v, 1.3) * Math.min(1, v * 7); const o = (j * w + i) * 4; im.data[o] = 150; im.data[o + 1] = 170; im.data[o + 2] = 205; im.data[o + 3] = Math.min(255, a * 105); } x.putImageData(im, 0, 0); });
  for (const [x, z, ry] of [[24, -34, -.5], [30, -14, -.9], [27, 8, -1.3]]) { const m = new T.Mesh(new T.PlaneGeometry(26, 34), new T.MeshBasicMaterial({ map, transparent: true, opacity: .15, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide })); m.position.set(x, Y + 6, z); m.rotation.set(0, ry, -.42, 'YXZ'); m.name = 'Moon haze'; g.add(m); }
}

/** Called by Kit.js once a piece of the ship has been put together. */
export function installBoatDeck(s, g, id) {
  if (id === 'Boat.main') installDeck(s, g); else if (id === 'ship.fore') installTops(s, g, false); else if (id === 'ship.aft') installTops(s, g, true);
}

// ---- the sea and the sky -------------------------------------------------------------------------------------
const LIGHTS = Array.from({ length: 11 }, (_, i) => { const r = Math.abs(Math.sin(i * 91.7) * 43758.5453) % 1, a = -2.5 + i * .47 + r * .25; return [Math.sin(a) * 205, Math.cos(a) * 205, .6 + r * .9]; });
export function nightSea() {
  return new T.ShaderMaterial({ name: 'night sea', uniforms: { t: deckTime, far: { value: LIGHTS.map((l) => new T.Vector3(...l)) } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform float t; uniform vec3 far[${LIGHTS.length}]; varying vec3 w;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+1.), f.x), f.y); }
    float sea(vec2 p){ return n(p*.11+t*.10)*2.2 + n(p*.33-t*.17)*.8 + n(p*.9+t*.33)*.28 + n(p*2.3-t*.5)*.09; }
    void main(){
      vec3 V = cameraPosition - w; float d = length(V); V /= d; vec2 p = w.xz; float e = .12 + d * .004;
      float a = sea(p); vec3 N = normalize(vec3((a - sea(p + vec2(e, 0.))) / e, 2.4 + d * .012, (a - sea(p + vec2(0., e))) / e));
      vec3 R = reflect(-V, N); float f = .03 + .97 * pow(1. - max(dot(N, V), 0.), 5.);
      vec3 sky = mix(vec3(.020, .034, .055), vec3(.004, .008, .018), clamp(R.y * 2.4, 0., 1.));
      vec3 c = vec3(.0022, .0062, .0105) * (.6 + a * .35) + sky * f * 1.3;
      vec3 M = normalize(vec3(.62, .42, -.42)); float s = max(dot(R, M), 0.); c += vec3(.42, .58, .9) * (pow(s, 90.) * .22 + pow(s, 900.) * 2.);
      for (int i = 0; i < ${LIGHTS.length}; i++) { vec3 L = normalize(vec3(far[i].x, 9., far[i].y) - w); vec2 q = normalize(L.xz), r = normalize(R.xz); float k = max(dot(q, r), 0.); c += vec3(1., .62, .30) * far[i].z * pow(k, 2600.) * smoothstep(.5, .0, abs(R.y - L.y)) * .55 * smoothstep(20., 120., d); }
      // the ship's own windows on the water alongside
      float side = smoothstep(58., 12., abs(w.x)) * smoothstep(75., 45., abs(w.z)); c += vec3(1., .58, .26) * side * .030 * smoothstep(1.55, 2.7, a);
      c = mix(c, vec3(.011, .017, .027), smoothstep(90., 245., d));
      gl_FragColor = vec4(c, 1.); }` });
}
export function nightSky() {
  const m = new T.Mesh(new T.SphereGeometry(300, 40, 24), new T.ShaderMaterial({ name: 'night sky', side: T.BackSide, depthWrite: false, uniforms: {},
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h(i), h(i+vec3(1,0,0)), f.x), mix(h(i+vec3(0,1,0)), h(i+vec3(1,1,0)), f.x), f.y), mix(mix(h(i+vec3(0,0,1)), h(i+vec3(1,0,1)), f.x), mix(h(i+vec3(0,1,1)), h(i+1.), f.x), f.y), f.z); }
    void main(){ vec3 r = normalize(d); float y = max(r.y, 0.);
      vec3 c = mix(vec3(.017, .021, .029), vec3(.0055, .0078, .013), smoothstep(0., .5, y));
      float m = max(dot(r, normalize(vec3(.62, .42, -.42))), 0.); c += vec3(.020, .029, .044) * pow(m, 4.) + vec3(.04, .055, .08) * pow(m, 40.);
      float k = n(r * 3.1 + 4.) * .6 + n(r * 7.3) * .3 + n(r * 15.) * .1; c += vec3(.011, .012, .015) * smoothstep(.45, .8, k) * (1. - y * .6);
      gl_FragColor = vec4(c, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = -20; m.name = 'Night sky'; m.raycast = () => {};
  const map = canvas(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.18, '#ffffffcc'); g.addColorStop(.4, '#ffffff22'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const P = LIGHTS.map(([x, z]) => new T.Vector3(x, -11.6 + 5.5, z)), far = new T.Points(new T.BufferGeometry().setFromPoints(P), new T.PointsMaterial({ map, color: new T.Color(1, .62, .30).multiplyScalar(2.4), size: 13, sizeAttenuation: false, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
  far.name = 'Far lights'; far.raycast = () => {}; far.frustumCulled = false; return [m, far];
}

// ---- the boarding ring ---------------------------------------------------------------------------------------
/** A band of engraved gold set in the deck, with its own soft light round it. */
export function engravedRing() {
  const S = 1024, map = canvas(S, S, (x) => {
    x.translate(S / 2, S / 2); const R = (r) => r / 1.7 * S / 2, arc = (r, w, c) => { x.beginPath(); x.arc(0, 0, R(r), 0, 7); x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
    const gl = x.createRadialGradient(0, 0, R(.55), 0, 0, R(1.68)); gl.addColorStop(0, 'rgba(255,170,70,0)'); gl.addColorStop(.42, 'rgba(255,176,80,.30)'); gl.addColorStop(.62, 'rgba(255,176,80,.30)'); gl.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = gl; x.fillRect(-S / 2, -S / 2, S, S);
    arc(1.115, (R(1.23) - R(1.0)), '#ffe3a0'); arc(1.0, 6, '#fff6da'); arc(1.23, 6, '#fff6da'); arc(1.035, 2, '#a56a1c'); arc(1.195, 2, '#a56a1c');
    x.strokeStyle = '#a8701f'; x.lineWidth = 3.2; x.lineCap = 'round';
    for (let i = 0; i < 28; i++) { x.save(); x.rotate(i / 28 * Math.PI * 2); const m = i % 2 ? 1 : -1, r = R(1.115), q = R(.05);
      x.beginPath(); x.moveTo(r, -r * .112); x.bezierCurveTo(r + m * q * 1.3, -r * .06, r - m * q * 1.3, r * .06, r, r * .112); x.stroke();
      for (const [a, b] of [[m, -.045], [-m, .045]]) { x.beginPath(); x.arc(r + a * q * .5, r * b, q * .38, a > 0 ? 1 : 4, a > 0 ? 6.4 : 9.6); x.stroke(); x.beginPath(); x.ellipse(r + a * q * .15, r * b * 1.7, q * .34, q * .13, m * .8, 0, 7); x.stroke(); }
      x.restore(); }
  });
  const m = new T.Mesh(new T.PlaneGeometry(3.4, 3.4), new T.MeshBasicMaterial({ name: 'boarding ring', map, color: new T.Color(1.55, 1.25, .85), transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }));
  m.name = 'Boarding ring'; return m;
}
