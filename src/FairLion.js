import { THREE as T } from './three.js?v=20261223-wheel1';
import { Yard } from './FairRides.js?v=20261223-wheel1';

/**
 * Sultan, the lion of the animal show. One skin on nineteen bones; the feet are put where they should stand and the legs follow, so
 * that they do not slide. He walks from one end of his cage to the other all evening, and if somebody lifts the gate he comes down the
 * ramp and walks round the ring, on the side where the benches are. Where he is depends on the clock alone, so every page of a match sees the same lion.
 */
export const CAGE = { x0: -208, x1: -204, z0: -27, z1: -24.2, floor: 0.77, gate: -204 };
const PARENT = [-1, 0, 1, 2, 0, 4, 5, 1, 7, 8, 1, 10, 11, 0, 13, 14, 0, 16, 17], X = 0.155;
const AT = [[0, 0.93, -0.5], [0, 0.93, 0.1], [0, 1.02, 0.5], [0, 1.16, 0.86], [0, 0.98, -0.78], [0, 0.84, -0.99], [0, 0.58, -1.09],
  ...[1, -1].flatMap((s) => [[s * X, 0.96, 0.42], [s * X, 0.66, 0.36], [s * X, 0.2, 0.42]]), ...[1, -1].flatMap((s) => [[s * X, 0.9, -0.6], [s * X, 0.6, -0.46], [s * X, 0.32, -0.78]])];
const LEGS = [[7, 0.4, 1], [10, 0.9, 1], [13, 0.15, -1], [16, 0.65, -1]];      // bone, when in the step it leaves the ground, and which way the joint bends
const SCALE = 0.92, STEP = 0.62, HOLD = 0.64, SHELLS = 13;

async function load() {
  const b = await (await fetch('./assets/fair/lion.bin')).arrayBuffer(), h = new DataView(b), n = h.getUint32(0, true), k = h.getUint32(4, true), g = new T.BufferGeometry(); let o = 8;
  g.setAttribute('position', new T.BufferAttribute(Float32Array.from(new Int16Array(b, o, n * 3), (v) => v / 15000), 3)); o += n * 6; g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(new Int8Array(b, o, n * 3), (v) => v / 127), 3)); o += n * 3;
  const w = new Uint8Array(b, o, n * 3), idx = new Uint16Array(n * 4), wt = new Float32Array(n * 4); for (let i = 0; i < n; i++) { idx[i * 4] = w[i * 3]; idx[i * 4 + 1] = w[i * 3 + 1]; wt[i * 4] = w[i * 3 + 2] / 255; wt[i * 4 + 1] = 1 - wt[i * 4]; } o += n * 3;
  g.setAttribute('skinIndex', new T.BufferAttribute(idx, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(wt, 4));
  const c = new Uint8Array(b, o, n * 4), col = new Float32Array(n * 3), fur = new Float32Array(n), t = new T.Color(); for (let i = 0; i < n; i++) { t.setRGB(c[i * 4] / 255, c[i * 4 + 1] / 255, c[i * 4 + 2] / 255, T.SRGBColorSpace); col.set([t.r, t.g, t.b], i * 3); fur[i] = c[i * 4 + 3] / 255 * 0.13; } o += n * 4;
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('fur', new T.BufferAttribute(fur, 1)); g.setIndex(new T.BufferAttribute(new Uint16Array(b, o + o % 2, k), 1)); return g;
}
/** Fur: the skin again and again, a little further out each time, with less and less of it left. */
function coat(u) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, envMapIntensity: 0.5 }); m.name = 'lion';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float fur; uniform float uH; varying vec3 vP; varying float vF;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vF = fur; transformed += (objectNormal * (1. - .35 * uH) + vec3(0., -.55 * uH, -.25)) * fur * uH;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uH; varying vec3 vP; varying float vF;
      float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float soft(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float locks = soft(vP * 26.), hair = soft(vP * 210.) * .65 + soft(vP * 95.) * .35; if (uH > 0. && (vF < .004 || hair * (.62 + .5 * locks) < .1 + uH * .62)) discard;
      diffuseColor.rgb *= (.5 + .72 * smoothstep(0., 1., uH + step(vF, .03) * .55)) * (.74 + .5 * locks) * (.8 + .4 * hair);`);
  };
  m.customProgramCacheKey = () => 'lion'; return m;
}
export async function sultan() {
  const geo = await load(), bones = AT.map(() => new T.Bone()), g = new T.Group(), body = new T.Group(); g.name = 'Sultan'; body.scale.setScalar(SCALE); g.add(body); body.add(bones[0]);
  bones.forEach((b, i) => { const p = PARENT[i]; b.position.set(...AT[i]); if (p >= 0) { b.position.sub(new T.Vector3(...AT[p])); bones[p].add(b); } }); body.updateMatrixWorld(true); const bind = new T.Matrix4().copy(body.matrixWorld), skel = new T.Skeleton(bones, bones.map((b) => b.matrixWorld.clone().invert().multiply(bind)));
  const shells = []; for (let i = 0; i <= SHELLS; i++) { const m = new T.SkinnedMesh(geo, coat({ uH: { value: i / SHELLS } })); m.frustumCulled = false; m.castShadow = !i; m.receiveShadow = true; m.bind(skel, new T.Matrix4()); m.name = 'Sultan ' + i; body.add(m); shells.push(m); }
  const eye = new T.MeshStandardMaterial({ color: 0xb5761a, roughness: 0.12, envMapIntensity: 1.4 }), dark = new T.MeshStandardMaterial({ color: 0x0a0705, roughness: 0.1, envMapIntensity: 1.4 });
  for (const s of [-1, 1]) { const a = new T.Mesh(new T.SphereGeometry(0.0195, 18, 14), eye), p = new T.Mesh(new T.SphereGeometry(0.0095, 14, 10), dark); a.position.set(s * 0.066, 1.233, 1.128).sub(new T.Vector3(...AT[3])); p.position.copy(a.position).add(new T.Vector3(s * 0.004, 0.001, 0.0128)); bones[3].add(a, p); }

  // ---- the legs: where the foot is, and then the bend
  const rest = LEGS.map(([b, , bend]) => { const [, ay, az] = AT[b], [, by, bz] = AT[b + 1], [, cy, cz] = AT[b + 2]; return { a: Math.hypot(by - ay, bz - az), b: Math.hypot(cy - by, cz - bz), u: Math.atan2(bz - az, by - ay), l: Math.atan2(cz - bz, cy - by), y: cy, z: cz, bend }; });
  const leg = (i, y, z, tilt, bob, lean) => {
    const [b] = LEGS[i], r = rest[i], front = i < 2, ay = AT[b][1] + bob + lean * AT[b][2], az = AT[b][2]; let dy = y - ay, dz = z - az, d = Math.hypot(dy, dz); const max = (r.a + r.b) * 0.998; if (d > max) { dy *= max / d; dz *= max / d; d = max; }
    const at = Math.atan2(dz, dy), k = Math.acos(Math.max(-1, Math.min(1, (r.a * r.a + d * d - r.b * r.b) / (2 * r.a * d)))), up = at + (front ? k : -k), ky = Math.cos(up) * r.a, kz = Math.sin(up) * r.a, low = Math.atan2(dz - kz, dy - ky);
    // Angles are measured from +y towards +z, which is how rotation.x turns.
    const turnU = up - r.u, turnL = low - r.l; bones[b].rotation.x = turnU + lean; bones[b + 1].rotation.x = turnL - turnU; bones[b + 2].rotation.x = tilt - turnL;
  };
  let phase = 0, going = 0, clock = 0; const was = new T.Vector3(1e9, 0, 0); let face = 0;
  /** x, y, z, heading and how steep the ground is. The legs work it out from how far he has come since last time. */
  g.userData.pose = (dt, x, y, z, h, slope = 0, look = 0) => {
    const jump = Math.hypot(x - was.x, z - was.z) > 1.5, turned = Math.atan2(Math.sin(h - face), Math.cos(h - face)), come = jump ? 0 : (x - was.x) * Math.sin(h) + (z - was.z) * Math.cos(h); was.set(x, y, z); face = h; clock += dt;
    const far = Math.abs(come) + (jump ? 0 : Math.abs(turned) * 0.42), pace = dt > 0 ? far / dt : 0; going += (Math.min(1, pace / 0.35) - going) * (1 - Math.exp(-dt * 7)); phase = (phase + far / SCALE * HOLD / STEP * Math.sign(come || 1) + 1) % 1; g.position.set(x, y, z); g.rotation.set(0, h, 0); body.rotation.x = -slope;
    const breath = Math.sin(clock * 1.9), sway = Math.sin(phase * Math.PI * 4) * 0.012 * going, bob = -0.012 - 0.016 * going + sway, lean = 0;
    bones[0].position.y = AT[0][1] + bob; bones[0].rotation.set(0, Math.sin(phase * Math.PI * 2) * 0.05 * going, Math.sin(phase * Math.PI * 2 + 1) * 0.03 * going); bones[1].rotation.set(0, -bones[0].rotation.y * 1.7, -bones[0].rotation.z * 1.5); bones[1].scale.set(1 + 0.012 * breath, 1 + 0.006 * breath, 1);
    bones[2].rotation.set(0.1 + 0.07 * Math.sin(phase * Math.PI * 4 + 1) * going, look * 0.45, 0); bones[3].rotation.set(-0.02 + 0.05 * Math.sin(clock * 0.7) * (1 - going), look * 0.45 + 0.1 * Math.sin(clock * 0.43) * (1 - going), 0.05 * Math.sin(clock * 0.31));
    bones[4].rotation.set(-0.12, 0.2 * Math.sin(clock * 1.1), 0); bones[5].rotation.set(0.1, 0.28 * Math.sin(clock * 1.1 - 0.7), 0); bones[6].rotation.set(-0.35 + 0.25 * Math.sin(clock * 0.8), 0.45 * Math.sin(clock * 1.1 - 1.4), 0);
    LEGS.forEach(([, off, ], i) => {
      const r = rest[i], p = (phase + off) % 1; let z0, lift, tilt; if (p < HOLD) { z0 = STEP * (0.5 - p / HOLD); lift = 0; tilt = i < 2 ? Math.max(0, p / HOLD - 0.72) * 1.5 : Math.max(0, p / HOLD - 0.55) * 1.3; }
      else { const q = (p - HOLD) / (1 - HOLD), e = q * q * (3 - 2 * q); z0 = STEP * (e - 0.5); lift = Math.sin(q * Math.PI) * 0.12; tilt = (i < 2 ? 1.15 : 0.75) * Math.sin(q * Math.PI) * (1 - q * 0.5) + (1 - q) * 0.4; }
      leg(i, r.y + lift * going + 0.05 * tilt * going, r.z + z0 * going, tilt * going, bob, lean);
    });
  };
  g.userData.shells = shells; g.userData.near = (d) => { const n = d < 7 ? SHELLS : d < 14 ? 8 : 4; shells.forEach((m, i) => { m.visible = !i || (n === SHELLS || (n === 8 ? i % 2 === 0 : i % 4 === 0)); }); };
  return g;
}

// ---------------------------------------------------------------------------------------------------- where he is
const HOME = [-206.6, -205.3], ZC = -25.6, LAP = 11;       // clock seconds from one end of the cage to the other and back
const OUT = [[-205.3, -25.6], [-203.9, -25.6], [-202.2, -25.6], [-200.6, -26.6], [-200, -28.6], [-200, -30.6], [-201.6, -31.75], [-204.6, -32], [-206.8, -33.6], [-207.1, -37], [-206.8, -40.6], [-204.4, -42.1], [-199, -42.2], [-193.6, -42.1], [-191.3, -40.6], [-190.9, -37], [-191.3, -33.4], [-193.6, -31.9], [-198, -31.75], [-201.6, -31.75]];
const LONG = OUT.map((p, i) => (i ? Math.hypot(p[0] - OUT[i - 1][0], p[1] - OUT[i - 1][1]) : 0)).reduce((a, d) => (a.push((a.at(-1) || 0) + d), a), []), LOOP = 6, SPEED = 0.95;
const along = (d) => { const all = LONG.at(-1), ring = all - LONG[LOOP]; if (d > all) d = LONG[LOOP] + (d - LONG[LOOP]) % ring; let i = 1; while (i < LONG.length - 1 && LONG[i] < d) i++; const k = (d - LONG[i - 1]) / (LONG[i] - LONG[i - 1]); return [OUT[i - 1][0] + (OUT[i][0] - OUT[i - 1][0]) * k, OUT[i - 1][1] + (OUT[i][1] - OUT[i - 1][1]) * k]; };
const ease = (k) => k * k * (3 - 2 * k);
/** t: the evening's clock. out: when the gate went up, or null. [x, y, z, heading, slope, at which end of the cage he is] */
export function lionAt(t, out = null) {
  if (out != null && t >= out + 2) {
    const d = (t - out - 2) * 3 * SPEED, [x, z] = along(d), [a, b] = along(d + 0.55), [c, e] = along(Math.max(0, d - 0.45)), h = Math.atan2(a - c, b - e), y = z > -28 && x < CAGE.gate ? CAGE.floor : x < -202.2 && z < -24 && z > -26.5 ? CAGE.floor * Math.min(1, Math.max(0, (-202.2 - x) / 1.8)) : 0; return [x, y, z, h, y > 0 && y < CAGE.floor ? -0.38 : 0, 'out'];
  }
  if (out != null && t >= out - 1) t = out - 1;
  // Four parts to a lap: along, a wait and a turn, back, and another.
  const p = ((t % LAP) + LAP) % LAP / LAP, walk = 0.09, turn = 0.1; let k, h; if (p < 0.5) { k = p < 0.5 - walk ? 0 : ease((p - 0.5 + walk) / walk); h = p < 0.4 - turn ? 0 : p < 0.4 ? ease((p - 0.4 + turn) / turn) : 1; } else { const q = p - 0.5; k = q < 0.5 - walk ? 1 : 1 - ease((q - 0.5 + walk) / walk); h = q < 0.4 - turn ? 1 : q < 0.4 ? 1 + ease((q - 0.4 + turn) / turn) : 2; }
  return [HOME[0] + (HOME[1] - HOME[0]) * k, CAGE.floor, ZC, -Math.PI / 2 + h * Math.PI, 0, k > 0.5 ? 'east' : 'west'];
}
/** The gate at the end of the cage, which goes up, and the ramp that is always there. */
export function gate() {
  const y = new Yard(), r = new Yard(), d = CAGE.z1 - CAGE.z0, zc = (CAGE.z0 + CAGE.z1) / 2, g = new T.Group(); g.name = 'Cage gate';
  for (let i = 1; i < 21; i++) y.rod('black', new T.Vector3(0, 0.76, -d / 2 + i * d / 21), new T.Vector3(0, 2.2, -d / 2 + i * d / 21), 0.014, 6); for (const v of [0.8, 1.15, 1.75, 2.18]) y.box('black', -0.014, 0.014, v - 0.022, v + 0.022, -d / 2 + 0.06, d / 2 - 0.06);
  for (let i = 0; i < 12; i++) { const a = i / 12, b = (i + 1) / 12; r.box('wood', a * 1.8 + 0.01, b * 1.8 - 0.01, 0.72 * (1 - a) - 0.05, 0.72 * (1 - a) + 0.0, -0.62, 0.62); if (i % 2) r.box('wood', a * 1.8 + 0.05, a * 1.8 + 0.09, 0.72 * (1 - a), 0.72 * (1 - a) + 0.02, -0.55, 0.55); } for (const s of [-1, 1]) r.rod('wood', new T.Vector3(0, 0.68, s * 0.6), new T.Vector3(1.8, -0.02, s * 0.6), 0.05, 6);
  const leaf = y.group('Gate'), ramp = r.group('Ramp'); leaf.position.set(CAGE.gate - 0.05, 0, zc); ramp.position.set(CAGE.gate, 0, ZC); g.add(leaf, ramp); g.userData.lift = (k) => { leaf.position.y = k * 1.3; }; return g;
}
