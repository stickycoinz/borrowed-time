// Borrowed Time · SHE IS A LINER, NOT A TOY. Seen from the water, the ship's sides are big flat boxes with square metre-wide windows.
// Only while a sea scene is on (LastWatch.js), her sides are drawn as riveted plates, streaked with weather, with rows of small round
// ports and framed windows, some of them dark; the torn ends show the decks inside; and her after rails and wires are put up.
// The lamps behind the glass go by the same switch as before: the old windows' own material (Ending.js, Escape.js).
import { THREE as T } from './three.js?v=20261223-wheel1';

const KINDS = { bt_hull_white: 1, bt_hull_black: 2, bt_antifoul: 3, bt_break: 4 };
const BODY = `
 varying vec3 vShip, vShipN; uniform float uLamps;
 float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
 float hn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1., 0.)), f.x), mix(hh(i + vec2(0., 1.)), hh(i + 1.), f.x), f.y); }
 vec3 hullGlow = vec3(0.);
 // One row of windows every 'st' metres: x along the side, y up from the row's middle. r: round ports of that radius; else a framed light of size sz.
 void row(vec2 q, float st, float r, vec2 sz, float seed, inout vec3 col){
  float id = floor(q.x / st), px = (fract(q.x / st) - .5) * st, aa = max(fwidth(q.x), .004);
  if (hh(vec2(id * .37, seed + 9.)) < .10) return;
  vec2 d = vec2(px, q.y); float e = r > 0. ? length(d) - r : max(abs(d.x) - sz.x, abs(d.y) - sz.y);
  float glass = 1. - smoothstep(-aa, aa, e), rim = (1. - smoothstep(-aa, aa, e - .07)) - glass;
  float bar = r > 0. ? 0. : max(1. - smoothstep(.02, .02 + aa, abs(d.x)), 1. - smoothstep(.02, .02 + aa, abs(d.y - sz.y * .38)));
  float n = hh(vec2(id, seed)), on = step(.30, n) * (.45 + .75 * hh(vec2(id, seed + 3.)));
  col = mix(col, r > 0. ? vec3(.30, .22, .10) : col * .55, clamp(rim, 0., 1.) * .8);
  col = mix(col, vec3(.015, .018, .022), glass);
  hullGlow += vec3(.62, .30, .085) * glass * (1. - .85 * bar) * on * (.75 + .35 * smoothstep(-.4, .4, q.y)) * uLamps;
  // rust and salt run down from each one
  float run = smoothstep(.0, -.2, q.y + (r > 0. ? r : sz.y)) * smoothstep(-2.2, -.2, q.y) * (1. - smoothstep(.05, .22, abs(px + .05 * sin(q.y * 7. + n * 9.))));
  col *= 1. - .22 * run * n;
 }`;
const PAINT = {
  side: (white) => `
   { float along = abs(vShipN.x) > .5 ? vShip.z : vShip.x; vec2 q = vec2(along, vShip.y); vec3 col = diffuseColor.rgb;
    if (abs(vShipN.y) < .5) {
     // plates: courses 1.15 m high, laps broken from course to course, each a shade off its neighbours
     float c = floor(q.y / 1.15), len = 5.4, u = q.x / len + .5 * mod(c, 2.) + hh(vec2(c, 4.)) * .2, id = floor(u); float aw = max(fwidth(q.y), .006);
     col *= .90 + .16 * hh(vec2(id, c)); col *= .90 + .20 * hn(q * vec2(1.6, .35));
     float lap = 1. - smoothstep(0., .05 + aw, abs(fract(q.y / 1.15) - .02) * 1.15), butt = 1. - smoothstep(0., .04 + aw, abs(fract(u) - .01) * len);
     col *= 1. - .30 * max(lap, butt * .8) / (1. + aw * 14.);
     float streak = hn(vec2(q.x * 3.1, q.y * .16 + 7.)); col = mix(col, col * vec3(.78, .62, .48), smoothstep(.62, .95, streak) * ${white ? '.55' : '.35'});
     ${white ? `
     if (vShip.y > 11.6) { float base = vShip.y > 14.35 ? 15.9 : 13.05; row(vec2(q.x, q.y - base), 1.45, 0., vec2(.30, .46), base, col); col *= 1. - .35 * (1. - smoothstep(.0, .10, abs(q.y - 14.35))); }
     else row(vec2(q.x, q.y - 9.35), 1.62, 0., vec2(.27, .40), 21., col);` : `
     row(vec2(q.x, q.y - 5.55), 1.38, .17, vec2(0.), 31., col); row(vec2(q.x + .6, q.y - 3.05), 1.72, .16, vec2(0.), 32., col); row(vec2(q.x, q.y - .55), 2.1, .15, vec2(0.), 33., col); row(vec2(q.x + .9, q.y + 1.95), 2.6, .15, vec2(0.), 34., col);`}
    }
    diffuseColor.rgb = col; }`,
  red: `{ vec2 q = vec2(vShip.z, vShip.y); diffuseColor.rgb *= .75 + .4 * hn(q * vec2(.9, .3)); diffuseColor.rgb *= 1. - .3 * (1. - smoothstep(0., .05 + fwidth(q.y), abs(fract(q.y / 1.15) - .02) * 1.15)); }`,
  // The torn end: steel decks edge on, black rooms between them, a few still lit, and everything ragged.
  torn: `
   { vec2 q = vec2(vShip.x, vShip.y + .35 * (hn(vShip.xz * 1.7) - .5)); float f = fract((q.y + 10.8) / 3.6), lvl = floor((q.y + 10.8) / 3.6), rm = floor(q.x / 2.7 + hh(vec2(lvl, 2.)));
    float wall = 1. - smoothstep(.05, .09, abs(fract(q.x / 2.7 + hh(vec2(lvl, 2.))) - .03)), slab = 1. - smoothstep(.055, .075, f);
    vec3 room = mix(vec3(.012, .013, .016), vec3(.07, .035, .02), hh(vec2(rm, lvl))) * (.5 + hn(q * 2.3));
    float scrap = step(.66, hn(q * vec2(5., 2.2) + 3.)); room = mix(room, vec3(.05, .045, .04), scrap);
    diffuseColor.rgb = mix(room, vec3(.16, .13, .11) * (.6 + .7 * hn(q * 6.)), max(slab, wall * .7));
    hullGlow += vec3(1., .5, .2) * step(.80, hh(vec2(rm + 5., lvl))) * (1. - max(slab, wall)) * (1. - scrap) * smoothstep(.1, .9, f) * .12 * uLamps; }`,
};

function skin(src, kind, lamps, inv) {
  const m = src.clone(); m.name = src.name + ' at sea'; m.vertexColors = false;
  if (kind === 4) { m.color.set(0xffffff); m.roughness = 0.95; m.metalness = 0; m.emissive?.set(0); }
  if (kind === 1) m.color.set(0xd9d3c4);
  const paint = kind === 1 ? PAINT.side(true) : kind === 2 ? PAINT.side(false) : kind === 3 ? PAINT.red : PAINT.torn;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLamps = lamps; sh.uniforms.uShip = inv;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vShip, vShipN; uniform mat4 uShip;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
       { mat4 toShip = uShip * modelMatrix;
       #ifdef USE_INSTANCING
        toShip = toShip * instanceMatrix;
       #endif
        vShip = (toShip * vec4(position, 1.)).xyz; vShipN = mat3(toShip) * normal; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + BODY)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvShipN;' + paint)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += hullGlow;');
  };
  m.customProgramCacheKey = () => 'hull-at-sea-' + kind;
  return m;
}

// Her after rails, the stern flagstaff and the stays: thin work that tells you how big the rest is.
function rigging() {
  const g = new T.Group(); g.name = 'Hull rigging';
  const bits = [], at = new T.Object3D(), rod = (a, b) => { const d = b.clone().sub(a), l = d.length(); at.position.copy(a).addScaledVector(d, 0.5); at.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.divideScalar(l)); at.scale.set(1, l, 1); at.updateMatrix(); bits.push(at.matrix.clone()); };
  const P = (x, y, z) => new T.Vector3(x, y, z), rail = (pts, y, h = 1.05) => { for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.7)); for (const k of [0.36, 0.7, 1]) rod(P(ax, y + h * k, az), P(bx, y + h * k, bz)); for (let j = 0; j <= n; j++) { const u = j / n; rod(P(ax + (bx - ax) * u, y, az + (bz - az) * u), P(ax + (bx - ax) * u, y + h, az + (bz - az) * u)); } } };
  for (const s of [-1, 1]) { for (const z of [20.5, 24.5]) rod(P(s * 4.7, 17.8, z), P(s * 0.8, 27.4, 22.9)); for (const z of [44.5, 47, 52.5]) rod(P(s * 9, 11.5, z), P(0, 27.5, 49.8)); }
  rail([[-4.9, 19.4], [-4.9, 26.3], [4.9, 26.3], [4.9, 19.4]], 17.75);
  rod(P(0, 28.7, 49.8), P(0, 26.3, 23)); rod(P(0, 11.6, 52.6), P(0, 15.2, 53.4));
  const m = new T.InstancedMesh(new T.CylinderGeometry(0.028, 0.028, 1, 5), new T.MeshStandardMaterial({ name: 'hull rail', color: 0xb9b2a2, roughness: 0.6 }), bits.length);
  bits.forEach((q, i) => m.setMatrixAt(i, q)); m.computeBoundingSphere(); g.add(m); return g;
}

/** Dress her for the sea. Returns a function that puts every material back. */
export function hullAtSea(loader) {
  const undo = [], lamps = { value: 1 };
  for (const part of [loader.foreGroup, loader.aftGroup]) {
    const inv = { value: new T.Matrix4() }, made = new Map(), rear = part === loader.aftGroup; let lamp = null;
    part.traverse((o) => { if (o.isMesh && !Array.isArray(o.material) && o.material.name === 'bt_porthole') lamp ||= o.material; });
    const list = []; part.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !Array.isArray(o.material)) list.push(o); });
    for (const o of list) {
      let c = o; while (c && !loader.loadedChunks.has(c.name)) c = c.parent; const id = c?.name || '';
      if (!/^(ship\.(fore|aft)|A\.(main|aft)|Boat\.main)$/.test(id)) continue;
      const name = o.material.name;
      if (name === 'bt_porthole' && id !== 'Boat.main') { const v = o.visible; o.visible = false; undo.push(() => { o.visible = v; }); continue; }
      let kind = KINDS[name]; if (!kind && rear && id === 'A.aft' && name === 'oak') kind = 1;      // the after deckhouse is painted steel, not a red box
      let mat = null;
      if (kind) { if (!made.has(o.material)) made.set(o.material, skin(kind === 1 && name === 'oak' ? new T.MeshStandardMaterial({ name, roughness: 0.6 }) : o.material, kind, lamps, inv)); mat = made.get(o.material); }
      else if (rear && name === 'funnel buff') { if (!made.has(o.material)) made.set(o.material, new T.MeshStandardMaterial({ name: 'funnel buff at sea', color: 0x9a4a22, roughness: 0.65, emissive: 0x4a1c08, emissiveIntensity: 0.2 })); mat = made.get(o.material); }
      if (!mat) continue;
      const was = o.material, before = o.onBeforeRender; o.material = mat;
      o.onBeforeRender = function (...a) { inv.value.copy(part.matrixWorld).invert(); if (lamp) lamps.value = Math.min(1.5, lamp.emissiveIntensity * 0.55); return before.apply(this, a); };
      undo.push(() => { o.material = was; o.onBeforeRender = before; });
    }
    if (rear) { const g = rigging(); part.add(g); undo.push(() => g.removeFromParent()); }
    undo.push(() => { for (const m of made.values()) m.dispose(); });
  }
  return () => { for (const f of undo.splice(0).reverse()) f(); };
}
