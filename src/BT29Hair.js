import { THREE } from './three.js?v=20261223-wheel1';
import { lockTextures, HeadSurface, Locks, combHead, coil, CAP_U, CAP_V } from './HairLocks.js?v=20261223-wheel1';

/**
 * Hair for the Build 29 characters. The supplied models (GLBs and the .blend) have no hair at all,
 * so it is grown here from each character's own scalp and face:
 *  - a shell over the skin, pushed out along the skin normals by a per-style volume field,
 *  - hundreds of thin overlapping locks combed over it (HairLocks.js),
 *  - buns / chignons / knots for the women; moustaches, beards and chops for the men.
 * The skin is refined to ~9 mm (3.5 mm along every hairline) before cutting, so edges follow the style.
 * Hair vertices copy the skin weights of the skin they grew from, so hair moves exactly like the head,
 * jaw and neck under every clip and retargeted pose. Edges use alpha to coverage:
 * opaque depth, no sorting, no see-through layers.
 * Every style is grown once per character type and shared by every person who wears it.
 * Head frame (model space): Y up, +Z forward, +X = the character's left.
 */

const deg = Math.PI / 180;
const lerpTable = (tab, x) => {
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) {
    if (x <= tab[i][0]) { const [x0, y0] = tab[i - 1], [x1, y1] = tab[i]; const t = (x - x0) / (x1 - x0); return y0 + (y1 - y0) * (t * t * (3 - 2 * t)); }
  }
  return tab[tab.length - 1][1];
};
const gauss = (x, mu, s) => Math.exp(-((x - mu) * (x - mu)) / (2 * s * s));
const angDist = (a, b) => { let d = Math.abs(a - b) % (2 * Math.PI); return d > Math.PI ? 2 * Math.PI - d : d; };
const groove = (az, e, at, from = .42, depth = .004) => depth * gauss(angDist(az, at), 0, 6 * deg) * smooth01((e - from) / .08);
const top01 = (e, from = .2) => Math.max(0, e - from) / (1 - from);

// Hairlines: minimum elevation (sin of angle above the head-sphere centre) per azimuth
// (0 = forehead, 90 = over the ear, 180 = nape).
// Behind the ear the line hugs it and runs down to the nape: no shaved-looking patch.
const LINE_F = [[0, .33], [28, .27], [40, .15], [48, .03], [56, -.12], [66, -.26], [76, -.31], [84, -.27], [91, -.19], [99, -.19], [105, -.30], [111, -.45], [119, -.56], [140, -.63], [180, -.68]];
const LINE_F_HIGH = [[0, .37], [28, .31], [40, .19], [48, .07], [56, -.08], [66, -.24], [76, -.28], [84, -.25], [91, -.18], [99, -.18], [105, -.28], [111, -.43], [119, -.54], [140, -.61], [180, -.66]];
// Men's short back and sides (measured on the male head): the ear runs from 84 to 102 deg azimuth and
// from -0.3 to -0.6 elevation. The line hugs it ~5 mm out - over the top of the ear, straight down
// behind it - then runs level across the nape (a squared neckline, not a V).
const BACK_M = [[84, -.30], [88, -.235], [97, -.235], [103, -.33], [108, -.50], [113, -.61], [119, -.645], [180, -.645]];
const LINE_M = [[0, .38], [22, .35], [36, .25], [46, .08], [55, -.12], [63, -.30], [70, -.48], [79, -.50], ...BACK_M];
const LINE_M_CROP = [[0, .42], [22, .39], [36, .30], [46, .14], [55, -.04], [63, -.20], [70, -.34], [79, -.36], ...BACK_M.map(([a, e]) => [a, Math.min(e + .03, -.2)])];
// receding: the temples have gone back, a forelock stays (M-shape)
const LINE_M_RECEDE = [[0, .50], [14, .55], [28, .68], [40, .58], [50, .32], [58, .02], [65, -.22], [72, -.44], [79, -.46], ...BACK_M];
// Men's volume: lies flat on the sides and back (about 2 mm of hair), length only on top.
const menBase = (e, k = 1) => 0.0009 + 0.0050 * k * smooth01((e - 0.05) / 0.55);

/**
 * Scalp styles. line = hairline; vol(az, e) = stand-off from the scalp (m); whorl = where strands
 * radiate from; bun = optional bun; topLimit = bald crown (hair only below that elevation);
 * hat = fits under a hat brim (Travel wears one); w = how common; grey = chance of grey hair.
 */
const SCALP = {
  // --- women ---
  gibson: { sex: 'F', w: 3, line: LINE_F, whorl: [0, .72, -.70],
    vol: (az, e) => 0.008 + 0.027 * gauss(az, 0, 42 * deg) * gauss(e, .66, .24) + 0.017 * gauss(Math.abs(az), 72 * deg, 30 * deg) * gauss(e, .16, .30) + 0.013 * gauss(e, 1, .30),
    bun: { dir: [0, .74, -.67], r: [.040, .040, .031], lift: .72, twist: 1.5 } },
  chignon: { sex: 'F', w: 3, hat: true, line: LINE_F, whorl: [0, .20, -.98],
    vol: (az, e) => 0.007 + 0.017 * gauss(az, 0, 42 * deg) * gauss(e, .62, .24) + 0.015 * gauss(Math.abs(az), 74 * deg, 30 * deg) * gauss(e, .10, .30) + 0.007 * gauss(e, 1, .30),
    bun: { dir: [0, -.05, -1], r: [.040, .034, .030], lift: .70, twist: 1.5 } },
  // centre parting, deep waves over the temples, low knot at the nape
  waves: { sex: 'F', w: 2.5, hat: true, line: LINE_F, whorl: [0, .82, -.57],
    vol: (az, e) => 0.007 + 0.019 * gauss(Math.abs(az), 70 * deg, 32 * deg) * gauss(e, .06, .30) + 0.006 * gauss(e, 1, .35) + 0.0045 * (1 + Math.sin(e * 38 + Math.abs(az) * 2.5)) * gauss(e, .3, .35)
      - groove(az, e, 0, .38, .006),
    bun: { dir: [0, -.38, -.92], r: [.036, .030, .027], lift: .65, twist: 2.2 } },
  // side parting swept across, a coiled knot high at the back of the crown
  sideKnot: { sex: 'F', w: 2, hat: true, line: LINE_F, whorl: [-.45, .85, .25],
    vol: (az, e) => 0.007 + 0.021 * gauss(az, 22 * deg, 42 * deg) * gauss(e, .60, .24) + 0.015 * gauss(Math.abs(az), 75 * deg, 28 * deg) * gauss(e, .10, .30) + 0.007 * gauss(e, 1, .3) - groove(az, e, -32 * deg, .45, .005),
    bun: { dir: [0, .48, -.88], r: [.034, .034, .028], lift: .7, twist: 2.6 } },
  // plain, scraped back into a small tight bun (servants, older women)
  tightBun: { sex: 'F', w: 2, hat: true, grey: .45, line: LINE_F_HIGH, whorl: [0, .3, -.95],
    vol: (az, e) => 0.0045 + 0.003 * top01(e),
    bun: { dir: [0, .22, -.97], r: [.029, .029, .024], lift: .62, twist: 2.4 } },
  // --- men ---
  sidePart: { sex: 'M', w: 3, line: LINE_M, whorl: [.25, .80, -.55],
    vol: (az, e) => menBase(e) + 0.005 * gauss(az, -5 * deg, 35 * deg) * gauss(e, .55, .18) - groove(az, e, 38 * deg, .42, .003) },
  sidePartR: { sex: 'M', w: 2.5, line: LINE_M, whorl: [-.25, .80, -.55],
    vol: (az, e) => menBase(e) + 0.005 * gauss(az, 5 * deg, 35 * deg) * gauss(e, .55, .18) - groove(az, e, -38 * deg, .42, .003) },
  // flat centre parting, oiled down
  centrePart: { sex: 'M', w: 2.5, line: LINE_M, whorl: [0, 1, .3],
    vol: (az, e) => menBase(e, .7) + 0.0025 * gauss(Math.abs(az), 30 * deg, 20 * deg) * gauss(e, .55, .15) - groove(az, e, 0, .40, .003) },
  // brushed straight back, fuller on top
  brushedBack: { sex: 'M', w: 2, line: LINE_M, whorl: [0, .45, .9],
    vol: (az, e) => menBase(e, 1.2) + 0.006 * gauss(az, 0, 30 * deg) * gauss(e, .5, .15) },
  // short crop
  crop: { sex: 'M', w: 2, line: LINE_M_CROP, whorl: [0, .9, -.4],
    vol: (az, e) => menBase(e, .45) },
  receding: { sex: 'M', w: 1.5, grey: .4, line: LINE_M_RECEDE, whorl: [0, .7, -.7],
    vol: (az, e) => menBase(e, .7) },
  // bald crown, a horseshoe of hair round the sides and back
  // The top edge follows the skull: it meets the sideburn in front of the ear (no stray temple patch),
  // runs just above the ear and rises in a curve to the back. topSoft thins it over ~2.5 cm into the bare
  // crown instead of cutting a straight line.
  bald: { sex: 'M', w: 1.2, grey: .6, line: LINE_M_CROP, whorl: [0, 1, -.1],
    topLimit: [[0, -.40], [58, -.22], [68, -.02], [80, .12], [100, .20], [125, .33], [150, .42], [180, .46]], topSoft: .46, thin: 3.4,
    vol: (az, e) => 0.0020 + 0.0012 * smooth01((.1 - e) / .5) },
};

// How each head is combed (HairLocks.js). comb(d, out): d = direction from the middle of the head.
const COMB_F = { gap: .0115, width: .017, len: () => .075, lift: .0032, tip: .0010, segs: 7, lean: .10, stray: .16, roll: .45, until: .02 };
const COMB_M = { gap: .0084, width: .0140, len: (d) => lerpTable([[.05, .020], [.35, .032], [.6, .055]], d.y), lift: .0020, tip: .0013, segs: 5, lean: .14, stray: .26, until: .02, soft: 1.1 };
const COMB_FACE = { gap: .0062, width: .0075, len: () => .015, lift: .0010, tip: .0022, segs: 4, lean: .18, stray: .5, wild: .10, fly: .0015, fringe: .5, until: .05, roll: .8,
  comb: (d, o, p) => o.set(p.x * 2.2, -1, .10) };
/** Hair drawn back to a knot; with a parting it first falls away from the parting. */
const toKnot = (dir, part = null, fall = .5) => { const b = new THREE.Vector3(...dir).normalize(); return {
  comb: (d, o) => {
    o.copy(b).addScaledVector(d, -b.dot(d)).normalize();
    if (part != null) { const s = d.x >= part ? 1 : -1, w = smooth01((d.y - .35) / .4) * smooth01((d.z + .35) / .5) * fall * 2; o.x += s * w * 1.3; o.y -= w * .3; }
  },
  stop: (d) => d.dot(b) > .955 }; };
/** Men: a parting at `part` (x on the unit head) or none; short sides lie down and back. */
const cropComb = (part, top) => (d, o) => {
  const s = part == null ? 0 : d.x >= part ? 1 : -1, 
    front = smooth01((d.z - .25) / .35) * smooth01((d.y + .02) / .2), w = Math.max(front, smooth01((d.y - .22) / .38) * smooth01((d.z + .55) / .45));
  o.set(0, -1, -.45 * smooth01((d.z + .5) / .5)).multiplyScalar(1 - w);
  o.x += w * (s * top[0] + d.x * .25); o.y += w * top[1]; o.z += w * top[2];
};
SCALP.gibson.comb = toKnot([0, .74, -.67]);
SCALP.chignon.comb = toKnot([0, -.05, -1]);
SCALP.waves.comb = toKnot([0, -.38, -.92], 0, .8);
SCALP.sideKnot.comb = toKnot([0, .48, -.88], -.40, .6);
SCALP.tightBun.comb = { ...toKnot([0, .22, -.97]), lift: .0014, stray: .08, wild: .03 };
SCALP.sidePart.comb = { comb: cropComb(.44, [1, -.1, -.55]) };
SCALP.sidePartR.comb = { comb: cropComb(-.44, [1, -.1, -.55]) };
SCALP.centrePart.comb = { comb: cropComb(0, [1, -.15, -.35]), lift: .0014, stray: .14 };
SCALP.brushedBack.comb = { comb: cropComb(null, [0, .05, -1]), lift: .0032 };
SCALP.crop.comb = { comb: cropComb(null, [0, -.25, .9]), len: () => .021, gap: .0064, width: .0095, lift: .0011, tip: .0012, stray: .34, roll: .3 };
SCALP.receding.comb = { comb: cropComb(null, [.1, 0, -1]), lift: .0014 };
SCALP.bald.comb = { comb: cropComb(null, [0, -1, -.4]), len: () => .018, gap: .0066, width: .0085, lift: .0010, tip: .0010, from: .1, soft: 2.6, fringe: 1.8, sparse: 1.6 };

// Facial hair (men). Landmarks are measured from the eyes on this body: base of nose -4.9 cm,
// mouth -7.3 cm, under the chin -11.8 cm. Masks are signed distances in metres (inside > 0).
const FACE = {
  none: { w: 2.6 },
  moustache: { w: 4, parts: ['moustache'] },
  walrus: { w: 1.2, parts: ['walrus'] },
  beard: { w: 1.8, parts: ['beard', 'moustache'] },
  chops: { w: 1, parts: ['chops', 'moustache'] },
  vandyke: { w: 1, parts: ['goatee', 'moustache'] },
};
const lipBand = (p, L, W, droop, thick) => {
  const ax = Math.min(1, Math.abs(p.x) / W);
  const lo = L.mouth + 0.0015 - droop * ax * ax, hi = L.sub - 0.002 - 0.004 * ax * ax;
  return Math.min(p.y - lo, hi - p.y, W - Math.abs(p.x)) * thick;
};
function mergeSkin(a, b) {
  const g = new THREE.BufferGeometry(), na = a.attributes.position.count;
  for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) {
    const A = a.attributes[k], B = b.attributes[k], size = A.itemSize, arr = new Float32Array((A.count + B.count) * size);
    for (let i = 0; i < A.count; i++) for (let c = 0; c < size; c++) arr[i * size + c] = A.getComponent(i, c);
    for (let i = 0; i < B.count; i++) for (let c = 0; c < size; c++) arr[(na + i) * size + c] = B.getComponent(i, c);
    g.setAttribute(k, new THREE.BufferAttribute(arr, size));
  }
  const ia = a.index.array, ib = b.index.array, idx = new Uint32Array(ia.length + ib.length);
  idx.set(ia); for (let i = 0; i < ib.length; i++) idx[ia.length + i] = ib[i] + na;
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
const beardMask = (p, F, L) => {
  const v = p.clone().sub(F.c), az = Math.abs(Math.atan2(v.x, v.z)) / deg;
  const topY = lerpTable([[0, L.mouth + .003], [18, L.mouth + .006], [35, L.mouth + .02], [55, F.eyeY - .04], [75, F.eyeY - .02], [95, F.eyeY - .005]], az);
  const botY = lerpTable([[0, L.chin - .009], [40, L.chin - .004], [65, L.chin + .012], [82, L.chin + .03]], az);
  let m = Math.min(topY - p.y, p.y - botY, (82 - az) * deg * F.r);
  // keep the lips clear: a rounded opening round the lower lip, not a box
  const lx = p.x / 0.028, ly = (p.y - (L.mouth - 0.0035)) / 0.0068;
  if (p.z > F.c.z + 0.05) m = Math.min(m, (Math.hypot(lx, ly) - 1) * 0.007);
  return m;
};
// 0 above the mouth, 1 on the point of the chin and under it
const chinZone = (p, L) => smooth01((L.mouth - 0.012 - p.y) / 0.03);
const FACE_PARTS = {
  moustache: { mask: (p, F, L) => (p.z > F.c.z + 0.04 ? lipBand(p, L, 0.026, 0.004, 1) : -1),
    vol: (p) => 0.0028 + 0.0018 * gauss(p.x, 0, 0.012), unit: 0.003 },
  walrus: { mask: (p, F, L) => (p.z > F.c.z + 0.04 ? lipBand(p, L, 0.033, 0.012, 1) : -1),
    vol: (p) => 0.0045 + 0.0025 * gauss(p.x, 0, 0.015), unit: 0.003 },
  // Beards are a mass, not paint: thickness grows from nothing at every edge (rounded, no cliff), the hair
  // on and under the chin hangs down with gravity past the jawline.
  beard: { mask: (p, F, L) => beardMask(p, F, L), unit: 0.006,
    // a trimmed 1912 full beard: ~1 cm on the jaw, ~1.5 cm at the chin
    vol: (p, F, L) => 0.004 + 0.0025 * smooth01((F.eyeY - 0.05 - p.y) / 0.03) + 0.0045 * chinZone(p, L) * gauss(p.x, 0, 0.03),
    hang: (p, F, L) => 0.9 * chinZone(p, L), taper: (m) => smooth01(m / 1.6) * 0.95 + 0.05 },
  // mutton chops: narrow at the sideburn, widening down the cheek, front edge sweeping forward along the jaw
  chops: { mask: (p, F, L) => {
      const v = p.clone().sub(F.c), az = Math.abs(Math.atan2(v.x, v.z)) / deg;
      const front = 58 - 30 * smooth01((F.eyeY - 0.025 - p.y) / 0.075);
      return Math.min(beardMask(p, F, L), (az - front) * deg * F.r * 0.55);
    },
    unit: 0.006, vol: (p, F) => 0.0045 + 0.003 * smooth01((F.eyeY - 0.06 - p.y) / 0.03),
    hang: (p, F, L) => 0.5 * smooth01((L.mouth - 0.015 - p.y) / 0.03), taper: (m) => smooth01(m / 1.4) * 0.95 + 0.05 },
  // Van Dyke: a pointed tuft on the chin, longest at the centre
  goatee: { mask: (p, F, L) => {
      // narrows from under the lower lip to a point at the chin; front of the chin only (no sheet under the jaw)
      const top = L.mouth - 0.0115, bot = L.chin - 0.006, t = smooth01((top - p.y) / (top - bot));
      return Math.min(0.019 - 0.015 * t - Math.abs(p.x), p.y - bot, top - p.y, p.z - (F.c.z + 0.072));
    },
    unit: 0.004, vol: (p, F, L) => 0.0035 + 0.008 * chinZone(p, L) * gauss(p.x, 0, 0.009),
    hang: (p, F, L) => 1.3 * chinZone(p, L), taper: (m) => smooth01(m / 1.8) * 0.95 + 0.05 },
};

// ---------------------------------------------------------------------------------------------
export function hairMaterial(color = 0x2b1d14) {
  const t = lockTextures();
  const m = new THREE.MeshPhysicalMaterial({
    name: 'BT29 Hair', color, map: t.map, alphaMap: t.alpha, bumpMap: t.bump, bumpScale: 0.8,
    // Hair is fibre: the highlight stretches along the strands (V in every layout here) and breaks up from
    // strand to strand (patchHair), so there is no round, wet-looking spot.
    roughness: 0.56, metalness: 0, specularIntensity: 0.55, anisotropy: 0.75, anisotropyRotation: Math.PI / 2,
    vertexColors: true, alphaToCoverage: true, side: THREE.DoubleSide,   // soft edges from MSAA, no dither grain
  });
  return patchHair(m);
}
// Material.clone() drops shader patches: call again on every clone.
export function patchHair(m) {
  // The player fade still turns alphaHash on while fading (AnimationController.setOpacity).
  // The main shell over-drives alpha (vertex alpha 14) to stay solid; clamp so opacity fades still work.
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <alphahash_fragment>',
      `{
        float a0 = diffuseColor.a / max( opacity, 1e-3 );
        // Locks: strands stay crisp close up and keep their cover far away.
        if ( vMapUv.y > .5 ) a0 = clamp( ( a0 - .42 ) / max( fwidth( a0 ), .02 ) + .5, 0., 1. );
        diffuseColor.a = min( a0, 1. ) * opacity;
      }
      if ( diffuseColor.a < 0.06 ) discard;
      #include <alphahash_fragment>`)
      // A lock is lit as part of the head it lies on, whichever of its faces is seen.
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
      // ...and never faces away from the eye: that lit a white rim along every edge.
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec3 toEye = normalize( vViewPosition ); float nv = dot( normal, toEye );
        if ( nv < .15 ) normal = normalize( normal + toEye * ( .15 - nv ) );
      }`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      {
        float strand = texture2D( map, vMapUv ).g, deep = vMapUv.y > .5 ? vColor.g : vColor.g * .5;
        material.specularColor *= ( .25 + 1.5 * strand * strand ) * deep * deep;
        material.specularF90 *= .35 * deep;
      }`);
  };
  m.customProgramCacheKey = () => 'bt29hair2';
  return m;
}

// 1912 natural shades, weighted toward dark.
export const HAIR_SHADES = [0x15100d, 0x221710, 0x2b1d14, 0x3a2719, 0x4a3222, 0x5c3a24, 0x6b3a22, 0x7d5e3c, 0x9c7f52, 0x6e6a66, 0x9a968f];
const SHADE_W = [3, 4, 5, 4, 4, 3, 2, 2, 1, 1.5, 1];
export function pickShade(rnd = Math.random) {
  let s = SHADE_W.reduce((a, b) => a + b, 0) * rnd();
  for (let i = 0; i < HAIR_SHADES.length; i++) { s -= SHADE_W[i]; if (s <= 0) return HAIR_SHADES[i]; }
  return HAIR_SHADES[2];
}

// ---------------------------------------------------------------------------------------------
function fitSphere(pts) {
  // Algebraic least squares: x²+y²+z² = 2ax + 2by + 2cz + d
  const A = Array.from({ length: 4 }, () => [0, 0, 0, 0]), b = [0, 0, 0, 0];
  for (const p of pts) {
    const r = [2 * p.x, 2 * p.y, 2 * p.z, 1], s = p.lengthSq();
    for (let i = 0; i < 4; i++) { b[i] += r[i] * s; for (let j = 0; j < 4; j++) A[i][j] += r[i] * r[j]; }
  }
  for (let i = 0; i < 4; i++) {   // Gaussian elimination
    let p = i; for (let k = i + 1; k < 4; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    for (let k = i + 1; k < 4; k++) { const f = A[k][i] / A[i][i]; for (let j = i; j < 4; j++) A[k][j] -= f * A[i][j]; b[k] -= f * b[i]; }
  }
  const x = [0, 0, 0, 0];
  for (let i = 3; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < 4; j++) s -= A[i][j] * x[j]; x[i] = s / A[i][i]; }
  const c = new THREE.Vector3(x[0], x[1], x[2]);
  return { c, r: Math.sqrt(x[3] + c.lengthSq()) };
}

// Upper bound on hair radius from any hat: per (azimuth, elevation) cell, nearest hat vertex distance.
function hatLimit(scene, c) {
  const NA = 36, NE = 18, lim = new Float32Array(NA * NE).fill(Infinity);
  const v = new THREE.Vector3();
  let any = false;
  scene.traverse((o) => {
    if (!o.isMesh || !/Hat|Crown|Brim/i.test(o.name)) return;
    any = true;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).sub(c);
      const r = v.length(), e = v.y / r, az = Math.atan2(v.x, v.z);
      const ia = Math.floor(((az + Math.PI) / (2 * Math.PI)) * NA) % NA, ie = Math.min(NE - 1, Math.max(0, Math.floor((e + 1) / 2 * NE)));
      for (let da = -1; da <= 1; da++) for (let de = -1; de <= 1; de++) {
        const k = ((ia + da + NA) % NA) * NE + Math.min(NE - 1, Math.max(0, ie + de));
        if (r < lim[k]) lim[k] = r;
      }
    }
  });
  if (!any) return null;
  return (az, e) => lim[(Math.floor(((az + Math.PI) / (2 * Math.PI)) * NA) % NA) * NE + Math.min(NE - 1, Math.max(0, Math.floor((e + 1) / 2 * NE)))];
}


// ---------------------------------------------------------------------------------------------
// Per character type: head frame + a cache of grown styles.
export class HairBank {
  constructor(scene, name) {
    let body = null, nose = null;
    scene.traverse((o) => {
      if (o.isSkinnedMesh && /^Skin/.test(o.material.name)) body = o;
      if (o.isSkinnedMesh && /Nose/.test(o.material.name)) nose = o;
    });
    this.ok = !!body;
    if (!body) return;
    this.name = name;
    // Build 30 staff come with smooth modelled hair under a cap. It is taken off, and hair of the same size is
    // grown in its place, so caps, ribbon and bun pin still fit.
    const old = [];
    scene.traverse((o) => { if (o.isMesh && /Chestnut/.test(o.material?.name)) old.push(o); });
    const own = old.length > 0; let capped = false;
    scene.traverse((o) => { if (/Linen_cap/i.test(o.name)) capped = true; });
    this.own = own;
    this.male = !!nose || /^M|Skin0/.test(body.material.name) || name === 'Peacoat' || name === 'Chesterfield';
    // The men's upper lip and nose are a separate "Nose detail" primitive: grow from both, as one skin.
    const g = nose && nose.skeleton === body.skeleton ? mergeSkin(body.geometry, nose.geometry) : body.geometry;
    const P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
    const sk = body.skeleton, headIdx = sk.bones.findIndex((b) => /Head$/.test(b.name)), neckIdx = sk.bones.findIndex((b) => /Neck$/.test(b.name));
    const headW = (i) => { let w = 0; for (let c = 0; c < 4; c++) { const j = SI.getComponent(i, c); if (j === headIdx || j === neckIdx) w += SW.getComponent(i, c); } return w; };
    let eyeY = -Infinity, eyeZ = -Infinity;
    scene.traverse((o) => {
      if (!o.isMesh || !/Iris/.test(o.material.name)) return;
      o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox;
      eyeY = Math.max(eyeY, (bb.min.y + bb.max.y) / 2); eyeZ = Math.max(eyeZ, bb.max.z);
    });
    const cran = [], v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) {
      if (headW(i) < 0.9) continue;
      v.fromBufferAttribute(P, i);
      if (v.y > eyeY + 0.03 && v.z < eyeZ - 0.02) cran.push(v.clone());
    }
    const { c, r } = fitSphere(cran);
    this.F = { body, g, headW, headIdx, c, r, eyeY, eyeZ, hat: hatLimit(scene, c) };
    // Face landmarks below the eyes, from ray profiles of the male face down the centre line: base of the nose
    // -49 mm, upper lip red peak -65, lip parting -70, lower lip -77 (`mouth`, which the beard masks use), chin -118.
    this.L = { sub: eyeY - 0.0487, lip: eyeY - 0.0700, mouth: eyeY - 0.0755, chin: eyeY - 0.118 };
    this.cache = new Map();
    if (own) { this.ownStyle = staffStyle(old, c, r, this.male, capped); for (const o of old) o.removeFromParent(); }
  }
  scalpIds() { if (this.own) return ['own']; return Object.keys(SCALP).filter((k) => SCALP[k].sex === (this.male ? 'M' : 'F') && (!this.F.hat || SCALP[k].hat)); }
  faceIds() { return this.male ? Object.keys(FACE) : ['none']; }
  /** Weighted random pick; opts may force {style, face}. */
  pick(rnd = Math.random, opts = {}) {
    const choose = (ids, table) => { let s = ids.reduce((a, k) => a + table[k].w, 0) * rnd(); for (const k of ids) { s -= table[k].w; if (s <= 0) return k; } return ids[0]; };
    const ok = this.scalpIds(), okF = this.faceIds();
    const style = this.own ? 'own' : ok.includes(opts.style) ? opts.style : choose(ok, SCALP);
    const face = okF.includes(opts.face) ? opts.face : choose(okF, FACE);
    return { style, face };
  }
  greyChance(style) { return SCALP[style]?.grey || 0.08; }
  geometry(key, build) {
    if (!this.cache.has(key)) this.cache.set(key, build());
    return this.cache.get(key);
  }
  scalp(id) {
    const s = id === 'own' ? this.ownStyle : SCALP[id], F = this.F;
    return this.geometry('s:' + id, () => {
      const v = new THREE.Vector3();
      const mask = (p) => {
        v.copy(p).sub(F.c);
        const r = v.length(), e = v.y / r, az = Math.atan2(v.x, v.z), aaz = Math.abs(az) / deg;
        let m = (e - lerpTable(s.line, aaz)) / 0.10;
        if (s.topLimit) m = Math.min(m, (lerpTable(s.topLimit, aaz) - e) / (s.topSoft || 0.10));
        // keep the face out: nothing in front of the eyes below the brow
        if (p.z > F.eyeZ - 0.012 && p.y < F.eyeY + 0.035) m = Math.min(m, -0.5);
        return m;
      };
      const vol = (p) => { v.copy(p).sub(F.c); return s.vol(Math.atan2(v.x, v.z), v.y / v.length(), v.length()); };
      return grow(F, { mask, vol, near: () => true, whorl: new THREE.Vector3(...s.whorl).normalize(), bun: s.bun,
        thin: s.thin, minOff: s.sex === 'M' ? 0.0011 : 0.0016,
        fine: 0.010, comb: { ...(s.sex === 'M' ? COMB_M : COMB_F), ...s.comb } });
    });
  }
  face(part) {
    if (part === 'moustache' || part === 'walrus') return this.geometry('f:' + part, () => moustache(this.F, this.L, part === 'walrus'));
    const s = FACE_PARTS[part], F = this.F, L = this.L;
    return this.geometry('f:' + part, () => {
      // strands fall downwards on beards and outwards from the philtrum on moustaches
      const whorl = part === 'moustache' || part === 'walrus'
        ? new THREE.Vector3(0, L.sub - F.c.y, 0.11).normalize() : new THREE.Vector3(0, 1, 0.25).normalize();
      const down = new THREE.Vector3(0, -1, 0.15).normalize(), d = new THREE.Vector3();
      return grow(F, { mask: (p) => s.mask(p, F, L) / s.unit, vol: (p) => s.vol(p, F, L), near: (p) => p.y < F.eyeY + 0.01 && p.z > F.c.z - 0.07,
        whorl, minOff: 0.0006, noHat: true, fine: 0.006, taper: s.taper, comb: { ...COMB_FACE, ...s.comb },
        // hanging hair: lean the growth direction downwards and let it grow longer as it hangs
        disp: s.hang && ((v, n, len) => { const h = s.hang(v, F, L); return d.copy(n).addScaledVector(down, h).normalize().multiplyScalar(len * (1 + 0.35 * h)); }) });
    });
  }
}

// Grow one hair piece (scalp style or facial part) over the body skin; returns a BufferGeometry.
function grow(F, S) {
  const { g, headW, headIdx, c, eyeY, eyeZ } = F;
  const hat = S.noHat ? null : F.hat;
  const P = g.attributes.position, Nn = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const idx = g.index.array, v = new THREE.Vector3();
  const VP = [], VN = [], VW = [], map0 = new Map(), weld = new Map();
  // The skin is split along its texture seams (same position, separate vertices). Weld those, or the hair
  // grown either side of a seam is smoothed apart and a crack opens that the skin shows through
  // (the light streak at the women's left temple).
  const vert0 = (i) => {
    if (map0.has(i)) return map0.get(i);
    const key = Math.round(P.getX(i) * 2e4) + ',' + Math.round(P.getY(i) * 2e4) + ',' + Math.round(P.getZ(i) * 2e4);
    if (weld.has(key)) { const k = weld.get(key); VN[k].add(new THREE.Vector3().fromBufferAttribute(Nn, i).normalize()); map0.set(i, k); return k; }
    const k = VP.length; weld.set(key, k);
    VP.push(new THREE.Vector3().fromBufferAttribute(P, i)); VN.push(new THREE.Vector3().fromBufferAttribute(Nn, i).normalize());
    const w = []; for (let cc = 0; cc < 4; cc++) { const ww = SW.getComponent(i, cc); if (ww > 0) w.push([SI.getComponent(i, cc), ww]); }
    VW.push(w); map0.set(i, k); return k;
  };
  const near = (i) => { v.fromBufferAttribute(P, i); if (!S.near(v)) return false; v.sub(c); return headW(i) >= 0.25 && v.y / v.length() > -0.98; };
  let T = [];
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], d = idx[t + 2];
    if (near(a) || near(b) || near(d)) T.push(vert0(a), vert0(b), vert0(d));
  }
  for (const n of VN) n.normalize();
  { // drop triangles the weld collapsed
    const keep = [];
    for (let t = 0; t < T.length; t += 3) { const [a, b, d] = [T[t], T[t + 1], T[t + 2]]; if (a !== b && b !== d && a !== d) keep.push(a, b, d); }
    T = keep;
  }
  // 9 mm triangles inside, 3.5 mm along the hairline so its edge follows the style, not the mesh.
  const MASK = VP.map((p) => S.mask(p));
  for (let pass = 0; pass < 6; pass++) {
    const mid = new Map();
    const split = (a, b) => {
      const key = a < b ? a * 1e6 + b : b * 1e6 + a;
      if (mid.has(key)) return mid.get(key);
      const ma = MASK[a], mb = MASK[b];
      const edge = (ma > 0) !== (mb > 0) || Math.min(Math.abs(ma), Math.abs(mb)) < 1.3;
      const far = ma < -1.5 && mb < -1.5;
      if (far || VP[a].distanceTo(VP[b]) <= (edge ? 0.0035 : (S.fine || 0.009))) { mid.set(key, -1); return -1; }
      const k = VP.length;
      VP.push(VP[a].clone().add(VP[b]).multiplyScalar(0.5)); VN.push(VN[a].clone().add(VN[b]).normalize());
      const m = new Map(); for (const [j, w] of VW[a]) m.set(j, (m.get(j) || 0) + w / 2); for (const [j, w] of VW[b]) m.set(j, (m.get(j) || 0) + w / 2);
      const ws = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), tot = ws.reduce((s0, x) => s0 + x[1], 0);
      VW.push(ws.map(([j, w]) => [j, w / tot]));
      MASK.push(S.mask(VP[k]));
      mid.set(key, k); return k;
    };
    const out = [];
    let changed = false;
    for (let t = 0; t < T.length; t += 3) {
      let a = T[t], b = T[t + 1], d = T[t + 2];
      let ab = split(a, b), bd = split(b, d), da = split(d, a);
      const cnt = (ab >= 0) + (bd >= 0) + (da >= 0);
      if (cnt) changed = true;
      if (cnt === 0) out.push(a, b, d);
      else if (cnt === 3) out.push(a, ab, da, ab, b, bd, da, bd, d, ab, bd, da);
      else {
        for (let r = 0; r < 3 && !(ab >= 0 && (cnt === 1 || bd >= 0)); r++) { [a, b, d] = [b, d, a]; [ab, bd, da] = [bd, da, ab]; }
        if (cnt === 1) out.push(a, ab, d, ab, b, d);
        else out.push(a, ab, bd, ab, b, bd, a, bd, d);
      }
    }
    T = out;
    if (!changed) break;
  }
  const tris = [];
  for (let t = 0; t < T.length; t += 3) if (Math.max(MASK[T[t]], MASK[T[t + 1]], MASK[T[t + 2]]) > 0) tris.push(T[t], T[t + 1], T[t + 2]);
  const remap = new Map(), src = [];
  for (const i of tris) if (!remap.has(i)) { remap.set(i, src.length); src.push(i); }
  const n = src.length;
  if (!n) return null;
  const nb = Array.from({ length: n }, () => new Set());
  for (let t = 0; t < tris.length; t += 3) {
    const a = remap.get(tris[t]), b = remap.get(tris[t + 1]), d = remap.get(tris[t + 2]);
    nb[a].add(b).add(d); nb[b].add(a).add(d); nb[d].add(a).add(b);
  }
  // Hair thins towards the hairline: full volume only ~1.5 cm in (no helmet ledge at the edge).
  let off = Float32Array.from(src, (i) => S.vol(VP[i]) * (S.taper ? S.taper(MASK[i]) : 0.25 + 0.75 * smooth01(MASK[i] * 0.6 + 0.02)));
  for (let it = 0; it < 8; it++) {
    const nx = new Float32Array(n);
    for (let k = 0; k < n; k++) { let s0 = off[k], m = 1; for (const j of nb[k]) { s0 += off[j]; m++; } nx[k] = s0 / m; }
    off = nx;
  }
  const minOff = S.minOff ?? 0.0016;
  const underHat = (q, base) => {
    if (!hat) return;
    const d = q.clone().sub(c), r = d.length(), lim = hat(Math.atan2(d.x, d.z), d.y / r) - 0.004;
    if (r > lim) q.copy(c).addScaledVector(d, Math.max(lim, base) / r);
  };
  const pos = [], nor = [], col = [], si = [], sw = [], idxOut = [], bunUV = [];
  const tmpN = new THREE.Vector3(), q = new THREE.Vector3();
  const shell = (extra, alphaMain) => {
    const base = pos.length / 3;
    for (let k = 0; k < n; k++) {
      const i = src[k];
      v.copy(VP[i]); tmpN.copy(VN[i]);
      if (S.disp) q.copy(v).add(S.disp(v, tmpN, Math.max(minOff, off[k]) + extra, Math.max(minOff, off[k])));
      else q.copy(v).addScaledVector(tmpN, Math.max(minOff, off[k]) + extra);
      underHat(q, v.distanceTo(c) + 0.0012);
      pos.push(q.x, q.y, q.z); nor.push(tmpN.x, tmpN.y, tmpN.z);
      const m = MASK[i];
      const shade = 0.72;                       // the undercoat lies in the shade of the locks
      const ramp = smooth01((m + 0.12) / 1.7);
      let a = 1.4 * ramp + (alphaMain - 1.4) * Math.pow(ramp, 6);
      // thinning hair (bald style): only separate strands survive near the edge, solid only deeper in
      if (S.thin) { const up = smooth01(((v.y - c.y) / v.distanceTo(c) + .45) / .25); a += up * (Math.min(a, 0.3 + (alphaMain - 0.3) * Math.pow(smooth01(m / S.thin), 3)) - a); }
      col.push(shade, shade, shade, a);
      const w = VW[i];
      for (let cc = 0; cc < 4; cc++) { si.push(w[cc] ? w[cc][0] : 0); sw.push(w[cc] ? w[cc][1] : 0); }
    }
    for (let t = 0; t < tris.length; t++) idxOut.push(base + remap.get(tris[t]));
  };
  shell(0, 14);
  const shellCount = n, shellIdx = idxOut.length;

  // Smooth normals of the undercoat, for the locks to lie on and be lit by.
  const under = new THREE.BufferGeometry();
  under.setAttribute('position', new THREE.Float32BufferAttribute(pos.slice(), 3)); under.setIndex(idxOut.slice()); under.computeVertexNormals();
  let sn = under.attributes.normal.array;
  for (let it = 0; it < 4; it++) {
    const nx = new Float32Array(sn.length);
    for (let k = 0; k < n; k++) { let x = sn[k * 3], y = sn[k * 3 + 1], z = sn[k * 3 + 2]; for (const j of nb[k]) { x += sn[j * 3]; y += sn[j * 3 + 1]; z += sn[j * 3 + 2]; } const l = Math.hypot(x, y, z) || 1; nx[k * 3] = x / l; nx[k * 3 + 1] = y / l; nx[k * 3 + 2] = z / l; }
    sn = nx;
  }
  const surf = new HeadSurface(c, n, pos.slice(0, n * 3), sn, Float32Array.from(src, (i) => MASK[i]), (k) => VW[src[k]]);
  const locks = new Locks({ pos, nor, col, si, sw, uv: bunUV, idx: idxOut });
  if (S.comb) combHead(locks, surf, S.comb);
  if (S.bun) {
    const B = S.bun, dir = new THREE.Vector3(...B.dir).normalize();
    let rr = 0;
    for (let k = 0; k < n; k++) { v.fromArray(pos, k * 3).sub(c); const r = v.length(); if (v.dot(dir) / r > 0.97) rr = Math.max(rr, r); }
    if (!rr) rr = F.r + 0.01;
    const from = pos.length / 3;
    coil(locks, { ctr: B.ctr || c.clone().addScaledVector(dir, rr + B.r[2] * B.lift * .55), dir, r: B.r, turns: B.turns || 2, thick: B.thick || 0.0135, joint: headIdx });
    if (hat) for (let k = from; k < pos.length / 3; k++) { q.fromArray(pos, k * 3); underHat(q, F.r + 0.004); q.toArray(pos, k * 3); }
  }
  // UVs: strands run outwards from the whorl; faces crossing the U seam get split.
  const w = S.whorl;
  // The U seam of this mapping (u wraps 1 -> 0) runs from the whorl through -ea. Point it down the back of
  // the neck, under the hair mass, so no seam line crosses a temple or the parting.
  const seam = new THREE.Vector3(0, -0.35, -1).normalize();
  seam.addScaledVector(w, -seam.dot(w));
  if (seam.lengthSq() < 0.04) seam.set(0, -1, 0).addScaledVector(w, -w.y);
  seam.normalize();
  const ea = seam.clone().negate(), eb = new THREE.Vector3().crossVectors(w, ea);
  const total = pos.length / 3, uv = new Array(total * 2);
  for (let k = 0; k < shellCount; k++) {
    v.fromArray(pos, k * 3).sub(c).normalize();
    uv[k * 2] = (Math.atan2(v.dot(eb), v.dot(ea)) / (2 * Math.PI) + 1) % 1;
    uv[k * 2 + 1] = Math.acos(Math.max(-1, Math.min(1, v.dot(w)))) / Math.PI;
  }
  for (let k = shellCount, j = 0; k < total; k++, j++) { uv[k * 2] = bunUV[j * 2]; uv[k * 2 + 1] = bunUV[j * 2 + 1]; }
  // normals from the grown surface itself (a pompadour is not the scalp's shape)
  for (let k = 0; k < n * 3; k++) nor[k] = sn[k];
  under.dispose();
  return splitSeams({ pos, nor, col, si, sw, uv, idx: idxOut }, shellIdx, shellCount, total);
}

/**
 * A moustache as a solid, rounded piece over the upper lip (not a painted shell): rings of a lens-shaped
 * profile, thick at the lip edge and thin under the nose, laid on the skin from corner to corner, tapering
 * to points, with a parting under the nose and a ragged dithered lower fringe.
 */
function moustache(F, L, walrus) {
  const { g, c } = F, P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const W = walrus ? 0.035 : 0.031, droop = walrus ? 0.013 : 0.006, T = walrus ? 0.0050 : 0.0030, H0 = walrus ? 0.0155 : 0.0105, hang = walrus ? 0.0008 : 0.0052;   // lower edge above the lip parting
  // skin samples on the front of the face around the mouth
  const S = [];
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    if (Math.abs(x) > W + 0.012 || y < L.mouth - 0.02 || y > L.sub + 0.012 || z < c.z + 0.03 || N.getZ(i) < 0.15) continue;
    S.push(i);
  }
  const skin = (x, y) => {
    // outermost skin near (x, y): the nose / lip primitive lies over the face skin there
    let best = []; for (const i of S) { const d = Math.hypot(P.getX(i) - x, P.getY(i) - y); if (d < 0.005) best.push([i, d]); }
    if (!best.length) { let bi = S[0], bd = 1; for (const i of S) { const d = Math.hypot(P.getX(i) - x, P.getY(i) - y); if (d < bd) { bd = d; bi = i; } } best = [[bi, bd]]; }
    const zmax = Math.max(...best.map(([i]) => P.getZ(i)));
    best = best.filter(([i]) => P.getZ(i) > zmax - 0.003);
    const p = new THREE.Vector3(), n = new THREE.Vector3(); let ws = 0, near = best[0];
    for (const b of best) {
      const [i, d] = b, w = 1 / (d + 0.0008); ws += w;
      p.z += P.getZ(i) * w; n.x += N.getX(i) * w; n.y += N.getY(i) * w; n.z += N.getZ(i) * w;
      if (d < near[1]) near = b;
    }
    p.set(x, y, p.z / ws); n.normalize();
    const wts = []; for (let k = 0; k < 4; k++) wts.push([SI.getComponent(near[0], k), SW.getComponent(near[0], k)]);
    return { p, n, wts };
  };
  const NX = 33, M = 16, pos = [], nor = [], col = [], si = [], sw = [], uv = [], idx = [];
  const push = (q, w, a, sh, u, v) => {
    pos.push(q.x, q.y, q.z); nor.push(0, 0, 1); col.push(sh, sh, sh, a); uv.push(u, v);
    for (const [j, ww] of w) { si.push(j); sw.push(ww); }
  };
  for (let ix = 0; ix < NX; ix++) {
    const x = -W + (2 * W * ix) / (NX - 1), ax = Math.abs(x) / W;
    // two wings swept out from under the nose, each fullest a third of the way out, ending in points
    const taper = Math.pow(Math.max(0, 1 - Math.pow(ax, 2.2)), 0.75);
    const wing = 0.8 + 0.2 * Math.sin(Math.min(1, ax / 0.7) * Math.PI);
    const part = 1 - 0.4 * Math.exp(-(x * x) / (2 * 0.002 * 0.002));          // parting under the nose
    const rag = 0.0004 * Math.sin(ix * 2.7) + 0.0003 * Math.sin(ix * 5.3 + 1);  // strands of uneven length
    const bot = L.lip + hang - droop * ax * ax + rag * (1 - ax);              // lower edge hangs over the lip, droops at the corners
    // its own height (this face has a long upper lip): bare skin shows between the nose and the moustache
    const top = Math.min(L.sub - 0.003, bot + H0 * (1 - 0.35 * ax * ax));
    const yc = (top + bot) / 2, h = Math.max(0.0007, (top - bot) / 2 * taper);
    const t = T * Math.max(0.1, taper) * wing * part;
    for (let k = 0; k < M; k++) {
      const th = (k / M) * 2 * Math.PI, ct = Math.cos(th), st = Math.sin(th);   // th 0 = top edge, PI = lower edge
      const sk = skin(x, yc + ct * h);
      // lens profile: proud at the front, thickest at the lip, back face just under the skin
      const d = st > 0 ? t * Math.pow(st, 0.7) * (0.65 + 0.35 * (1 - ct) / 2) : -0.0008 * -st;
      const q = sk.p.clone().addScaledVector(sk.n, d + 0.0006);
      const lower = Math.max(0, -ct), fringe = smooth01((lower - 0.3) / 0.7) * (st > -0.3 ? 1 : 0);
      const a = 14 - 13.1 * Math.max(fringe, smooth01((ax - 0.75) / 0.25));     // bristly lower edge and tips
      // strands comb down and outwards from the parting
      push(q, sk.wts, a, 0.72 + 0.28 * lower, (x / W) * 0.3 + 0.5 + Math.sign(x) * (k / M) * 0.04, k / M * 0.9);
    }
  }
  for (let ix = 0; ix < NX - 1; ix++) for (let k = 0; k < M; k++) {
    const a = ix * M + k, b = ix * M + (k + 1) % M, c2 = a + M, d2 = b + M;
    idx.push(a, b, c2, b, d2, c2);
  }
  // caps at both tips
  for (const [ring, flip] of [[0, true], [NX - 1, false]]) {
    const ctr = new THREE.Vector3(); for (let k = 0; k < M; k++) ctr.add(new THREE.Vector3().fromArray(pos, (ring * M + k) * 3));
    ctr.multiplyScalar(1 / M);
    const ci = pos.length / 3, r0 = ring * M * 4;
    push(ctr, [[si[r0], sw[r0]], [si[r0 + 1], sw[r0 + 1]], [si[r0 + 2], sw[r0 + 2]], [si[r0 + 3], sw[r0 + 3]]], 1.2, 0.9, ring ? 0.5 : 0, 0.45);
    for (let k = 0; k < M; k++) { const a = ring * M + k, b = ring * M + (k + 1) % M; flip ? idx.push(ci, b, a) : idx.push(ci, a, b); }
  }
  const bare = new THREE.BufferGeometry();
  bare.setAttribute('position', new THREE.Float32BufferAttribute(pos.slice(), 3)); bare.setIndex(idx.slice()); bare.computeVertexNormals();
  const BN = bare.attributes.normal.array; for (let k = 0; k < nor.length; k++) nor[k] = BN[k];
  for (let k = 0; k < uv.length / 2; k++) { uv[k * 2] *= CAP_U; uv[k * 2 + 1] = CAP_V(uv[k * 2 + 1]); }
  // locks combed down and out from the parting, over the solid piece
  const locks = new Locks({ pos, nor, col, si, sw, uv, idx }, walrus ? 23 : 17), { rnd } = locks, HALF = (NX - 1) / 2, full = M / 2;
  const on = (x, k) => {   // x in columns, k in rows down the front
    x = Math.max(0, Math.min(NX - 1.001, x)); k = Math.max(0, Math.min(full - .001, k));
    const a = Math.floor(x), b = Math.floor(k), fx = x - a, fk = k - b, p = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector3();
    for (const [i, j, w] of [[a, b, (1 - fx) * (1 - fk)], [a + 1, b, fx * (1 - fk)], [a, b + 1, (1 - fx) * fk], [a + 1, b + 1, fx * fk]]) { p.addScaledVector(t.fromArray(pos, (i * M + j) * 3), w); n.addScaledVector(t.fromArray(BN, (i * M + j) * 3), w); }
    const v = (Math.round(x) * M + b) * 4;
    return { p, n: n.normalize(), w: [0, 1, 2, 3].map((q) => [si[v + q], sw[v + q]]) };
  };
  for (let i = 0; i < 110; i++) {
    const side = i % 2 ? 1 : -1, u0 = Math.pow(rnd(), .9) * .86, k0 = rnd() * full * .5, run = .14 + .16 * rnd(), drop = full * (.55 + .4 * rnd()), path = [];
    for (let s = 0; s <= 5; s++) { const t = s / 5; path.push(on(HALF + side * (u0 + run * t) * HALF, k0 + drop * t * (1 - .35 * u0))); }
    locks.strip(path, .0042 * (.7 + .6 * rnd()), { tone: .86 + .26 * rnd(), lift: (t) => .0002 + .0007 * t, roll: (rnd() - .5) * .5, end: .5 });
  }
  bare.dispose();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  geo.setIndex(idx);
  return geo;
}

/** Put a hair look on one character clone. Returns { material, meshes, style, face }. */
export function attachHair(bank, model, opts = {}, rnd = Math.random) {
  if (!bank?.ok) return null;
  let body = null;
  model.traverse((o) => { if (o.isSkinnedMesh && /^Skin/.test(o.material.name)) body = o; });
  if (!body) return null;
  const { style, face } = bank.pick(rnd, opts);
  const color = opts.color ?? (rnd() < bank.greyChance(style) ? [0x6e6a66, 0x8a867f, 0x9a968f, 0xb4b0a8][Math.floor(rnd() * 4)] : pickShade(rnd));
  const material = hairMaterial(color);
  const geos = [bank.scalp(style), ...(FACE[face].parts || []).map((p) => bank.face(p))];
  const meshes = geos.map((geo, i) => {
    if (!geo) return null;
    const mesh = new THREE.SkinnedMesh(geo, material);
    mesh.name = i ? 'BT29 Facial hair' : 'BT29 Hair';
    mesh.position.copy(body.position); mesh.quaternion.copy(body.quaternion); mesh.scale.copy(body.scale);
    body.parent.add(mesh);
    mesh.bind(body.skeleton, body.bindMatrix);
    mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
    return mesh;
  }).filter(Boolean);
  return { material, meshes, style, face, color };
}
export const HAIR_STYLE_IDS = Object.keys(SCALP);
export const FACE_IDS = Object.keys(FACE);

/** A scalp style with the outline of the staff's modelled hair: stand-off and bun are read off its meshes. */
function staffStyle(meshes, c, r, male, capped) {
  // split into connected pieces: the hair, and the women's bun
  const tris = [], id = new Map(), root = [], pts = [];
  const find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  for (const { geometry: g } of meshes) {
    const P = g.attributes.position, I = g.index ? g.index.array : Array.from({ length: P.count }, (_, i) => i);
    const at = (i) => { const p = new THREE.Vector3().fromBufferAttribute(P, i), k = p.toArray().map((x) => Math.round(x * 1e4)).join(); if (!id.has(k)) { id.set(k, pts.length); root.push(pts.length); pts.push(p); } return id.get(k); };
    for (let t = 0; t < I.length; t += 3) { const a = at(I[t]), b = at(I[t + 1]), d = at(I[t + 2]); tris.push([a, b, d]); root[find(a)] = find(b); root[find(b)] = find(d); }
  }
  const boxes = new Map();
  pts.forEach((p, i) => { const k = find(i); if (!boxes.has(k)) boxes.set(k, new THREE.Box3()); boxes.get(k).expandByPoint(p); });
  const size = (b) => b.getSize(new THREE.Vector3()), parts = [...boxes].sort((a, b) => size(b[1]).length() - size(a[1]).length()), main = parts[0][0];
  // outer radius of the hair by direction
  const NA = 48, NE = 24, R = new Float32Array(NA * (NE + 1)), ray = new THREE.Ray(c.clone()), hit = new THREE.Vector3(), T = tris.filter((t) => find(t[0]) === main).map((t) => t.map((i) => pts[i]));
  for (let a = 0; a < NA; a++) for (let e = 0; e <= NE; e++) {
    const y = -1 + 2 * e / NE, az = a / NA * 2 * Math.PI - Math.PI, h = Math.sqrt(Math.max(0, 1 - y * y));
    ray.direction.set(Math.sin(az) * h, y, Math.cos(az) * h);
    for (const [p, q, s] of T) if (ray.intersectTriangle(p, q, s, false, hit)) R[a * (NE + 1) + e] = Math.max(R[a * (NE + 1) + e], hit.distanceTo(c));
  }
  const vol = (az, e, skin) => {
    const x = (az + Math.PI) / (2 * Math.PI) * NA, y = (e + 1) / 2 * NE, a = Math.floor(x), b = Math.min(NE - 1, Math.floor(y)); let s = 0, w = 0;
    for (const [i, j, k] of [[0, 0, (1 - x + a) * (1 - y + b)], [1, 0, (x - a) * (1 - y + b)], [0, 1, (1 - x + a) * (y - b)], [1, 1, (x - a) * (y - b)]]) { const v = R[((a + i) % NA) * (NE + 1) + b + j]; if (v) { s += v * k; w += k; } }
    return w ? Math.max(.002, Math.min(.03, s / w - skin - (male ? .003 : .0005))) : .002;   // room for the locks under a cap
  };
  if (male) return { sex: 'M', line: LINE_M, whorl: [0, .9, -.4], vol, comb: SCALP.sidePart.comb };
  const knot = parts.slice(1).map((p) => p[1]).filter((b) => size(b).length() > .04).sort((a, b) => size(b).length() - size(a).length())[0];
  const ctr = knot ? knot.getCenter(new THREE.Vector3()) : c.clone().add(new THREE.Vector3(0, -.02, -r - .02)), dir = ctr.clone().sub(c).normalize().toArray();
  const half = knot ? size(knot).multiplyScalar(.5).toArray() : [.034, .034, .028];
  return { sex: 'F', line: LINE_F, whorl: dir, vol, bun: capped ? null : { dir, r: half, ctr, turns: 3, thick: half[0] * .37 }, comb: toKnot(dir) };
}

function smooth01(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

// Triangles whose U wraps (0.98 -> 0.02) get duplicated vertices at U+1 (texture repeats).
function splitSeams(d, shellIdxEnd, shellCount, total) {
  const { pos, nor, col, si, sw, uv, idx } = d;
  const dup = new Map();
  const clone = (i) => {
    if (dup.has(i)) return dup.get(i);
    const k = pos.length / 3;
    pos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); nor.push(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]);
    col.push(col[i * 4], col[i * 4 + 1], col[i * 4 + 2], col[i * 4 + 3]);
    for (let c = 0; c < 4; c++) { si.push(si[i * 4 + c]); sw.push(sw[i * 4 + c]); }
    uv.push(uv[i * 2] + 1, uv[i * 2 + 1]);
    dup.set(i, k); return k;
  };
  for (let t = 0; t < shellIdxEnd && t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const ua = uv[a * 2], ub = uv[b * 2], uc = uv[c * 2];
    if (Math.max(ua, ub, uc) - Math.min(ua, ub, uc) < 0.5) continue;
    if (ua < 0.5) idx[t] = clone(a);
    if (ub < 0.5) idx[t + 1] = clone(b);
    if (uc < 0.5) idx[t + 2] = clone(c);
  }
  // the undercoat uses the tiling half of the texture
  for (let k = 0; k < uv.length / 2; k++) if (k < shellCount || k >= total) { uv[k * 2] *= CAP_U; uv[k * 2 + 1] = CAP_V(uv[k * 2 + 1]); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  geo.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  return geo;
}
