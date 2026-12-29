import { THREE as T } from './three.js?v=20261223-wheel1';
import { clock } from './FairLook.js?v=20261223-wheel1';

/**
 * The fire. It starts at the switchboard of the Electricity Building, goes through the roof and up the tower, and the
 * wind off the lake takes it west: the Administration dome, the Midway gate, the station. Everything here is told one
 * thing, the second of the evening it is (set), and every flame knows the second it was born.
 */
// x, y, z, width, height, second it catches
const F = [];
const catchFire = (...a) => F.push(a);
for (const a of [[-68, 0, -54, 2.6, 3.4, 474], [-74, 0, -47, 2.4, 3.6, 500], [-70, 0, -41, 2.4, 3.4, 515], [-80, 0, -53, 2.8, 4.4, 530], [-79, 0, -41, 2.4, 3.8, 545], [-88, 0, -50, 2.8, 4.6, 560], [-93, 0, -41, 2.6, 4, 575], [-96, 0, -54, 2.6, 4, 588], [-82, 0, -35.2, 4.4, 5, 598], [-98.9, 0, -46, 4.4, 5, 604]]) { catchFire(...a); catchFire(a[0] + 0.9, 0, a[2] - 0.6, a[3] * 0.7, a[4] * 0.7, a[5] + 4); catchFire(a[0] - 0.8, 0, a[2] + 0.7, a[3] * 0.6, a[4] * 0.8, a[5] + 7); }
for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { const x = -66 - i * 5.4 - (j % 2) * 1.7, z = -55.6 + j * 6.6, k = Math.sin(i * 7.3 + j * 3.1); catchFire(x, 11.4, z, 6.4 + k * 1.4, 8.5 + k * 3, 498 + Math.hypot(x + 68, z + 54) * 3.4); }
for (let i = 0; i < 8; i++) catchFire(-82 + Math.cos(i * 2.4) * 2.1, 12.4 + i * 1.75, -46 + Math.sin(i * 2.4) * 2.1, 3.6, 6.5, 640 + i * 11); catchFire(-82, 25.2, -46, 5.4, 9, 735);
for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; catchFire(-91 + Math.cos(a) * 6.6, 15.6, Math.sin(a) * 6.6, 3.6, 6 + (i % 3), 852 + ((i * 5) % 12) * 6); } for (const [x, z] of [[-103, -12], [-79, -12], [-103, 12], [-79, 12]]) catchFire(x, 12.6, z, 4, 5.6, 862 + Math.abs(x + 91)); catchFire(-91, 25.6, 0, 4.4, 8, 930);
for (const [x, z, t] of [[-107, -40, 846], [-108.5, -46, 852], [-106, -51, 862], [-117, -44, 884], [-131, -46, 902], [-137, -45.6, 918]]) { catchFire(x, 0, z, 3, 4, t); catchFire(x + 0.9, 0, z - 0.8, 2.2, 3, t + 3); catchFire(x - 0.9, 0, z + 0.6, 2, 3.2, t + 6); }
for (const x of [-143, -148, -153, -168, -173, -178]) catchFire(x, 5.2, -38, 5.4, 7, 905 + Math.abs(x + 143) * 1.4);
for (let i = 0; i < 7; i++) for (const z of [-7, 6]) catchFire(-111.5 - i * 3.5, 9.4, z + Math.sin(i * 5) * 2.5, 4.6, 7, 958 + i * 6);
for (let i = 0; i < 6; i++) catchFire(-42 + i * 5, 14.6, -40 - (i % 3) * 8, 6, 8, 1012 + i * 9);
/** Where the flames stand on the ground: you are turned back from them. [x, z, how far, second] */
export const HEAT = [...F.filter((f) => f[1] === 0 && f[5] < 588).map((f) => [f[0], f[2], 1.25, f[5]]), [-82, -35, 2.7, 598], [-99, -46, 2.7, 604], ...F.filter((f) => f[1] === 0 && f[5] > 800).map((f) => [f[0], f[2], 1.3, f[5]])];
/** Light the fire throws: [x, y, z, reach, second]. */
export const BLAZE = [[-68, 2.6, -52, 18, 474], [-80, 3, -46, 24, 540], [-94, 3, -48, 24, 575], [-82, 3.4, -31, 26, 600], [-103, 3.4, -46, 26, 606], [-60, 9, -44, 26, 540], [-72, 10, -30, 26, 580], [-107, 2.4, -43, 22, 850], [-88, 11, 17, 24, 880], [-74, 11, -4, 24, 880], [-108, 9, -4, 24, 960], [-128, 3, -46, 22, 902], [-148, 6, -46, 24, 920], [-173, 6, -46, 24, 945], [-122, 4.5, 0, 22, 970], [-40, 11, -30, 26, 1015], [-20, 11, -30, 26, 1040]];

const NOISE = `float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }`;
const card = (rows, extra) => {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = rows.length;
  g.setAttribute('at', new T.InstancedBufferAttribute(new Float32Array(rows.flatMap((r) => r.slice(0, 3))), 3)); g.setAttribute('kind', new T.InstancedBufferAttribute(new Float32Array(rows.flatMap((r) => [...r.slice(3, 6), Math.random() * 40])), 4)); return Object.assign(g, extra);
};
export function kindle() {
  const now = { value: 0 }, group = new T.Group(); group.name = 'The fire';
  const add = (o, order) => { o.frustumCulled = false; o.renderOrder = order; o.raycast = () => {}; group.add(o); return o; };
  // Flames: cards that stand up and turn to you. Three tongues of noise, torn off as they climb.
  const flame = new T.ShaderMaterial({
    name: 'flame', transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, side: T.DoubleSide, uniforms: { t: clock, now },
    vertexShader: `attribute vec3 at; attribute vec4 kind; uniform float t, now; varying vec2 q; varying float s, big;
      void main() { big = smoothstep(0.0, 26.0, now - kind.z); s = kind.w; q = vec2(position.x * 2.0, position.y); vec3 e = cameraPosition - at; vec2 r = normalize(vec2(e.z, -e.x) + 1e-4); float gust = 0.86 + 0.14 * sin(t * 2.1 + s) + 0.08 * sin(t * 5.3 + s * 2.0);
        vec3 p = at; p.xz += r * position.x * kind.x * 1.7 * (0.35 + 0.65 * big); p.y += position.y * kind.y * 1.25 * big * gust; p.x -= position.y * position.y * kind.y * 0.28 * big; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); if (big <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `uniform float t; varying vec2 q; varying float s, big; ${NOISE}
      void main() { float y = q.y, T = t * 1.35 + s; vec2 p = vec2(q.x * 1.5 + s * 3.0, y * 2.2 - T);
        float a = n(p * vec2(1.6, 1.3)), b = n(p * vec2(3.4, 2.7) + 9.0 - vec2(0.0, T * 0.6)), c = n(p * vec2(7.5, 5.5) - vec2(0.0, T)); float x = q.x + (a - 0.5) * (0.35 + y * 1.15) + (b - 0.5) * 0.34 * y;
        float tongue = 0.5 + 0.5 * cos(x * 7.5 + s + a * 2.0), top = (1.0 - x * x * 1.35) * (0.52 + 0.48 * tongue);
        float d = top - y * 0.98 + (a - 0.5) * 0.42 + (b - 0.5) * 0.36 + (c - 0.5) * 0.16; d *= smoothstep(1.0, 0.72, abs(q.x)) * smoothstep(1.0, 0.8, y);
        float body = smoothstep(0.02, 0.34, d) * smoothstep(-0.02, 0.1, y), core = smoothstep(0.24, 0.85, d + (b - 0.5) * 0.35);
        vec3 col = mix(vec3(0.42, 0.03, 0.003), vec3(1.15, 0.24, 0.018), smoothstep(0.02, 0.5, d)); col = mix(col, vec3(1.7, 0.72, 0.13), core * 0.75); gl_FragColor = vec4(col * body, body * 0.62); }`,
  });
  add(new T.Mesh(card(F), flame), 6);
  // Smoke: rolls up off the roofs and leans away with the wind, lit red from underneath.
  const S = []; const plume = (x, y, z, wide, size, born, n) => { for (let i = 0; i < n; i++) S.push([x + (Math.random() - 0.5) * wide, y, z + (Math.random() - 0.5) * wide * 0.6, size, i / n, born + i * 0.8]); };
  plume(-70, 11, -52, 5, 5, 425, 10); plume(-82, 14, -46, 26, 10, 530, 34); plume(-91, 20, 0, 12, 7, 860, 16); plume(-160, 8, -38, 30, 6.5, 915, 14); plume(-122, 12, 0, 18, 7, 965, 14); plume(-30, 17, -48, 20, 8, 1020, 12);
  const smoke = new T.ShaderMaterial({
    name: 'smoke', transparent: true, depthWrite: false, uniforms: { t: clock, now },
    vertexShader: `attribute vec3 at; attribute vec4 kind; uniform float t, now; varying vec2 q; varying float a, up, s;
      void main() { s = kind.w; float l = fract(t * 0.035 + kind.y), size = kind.x * (1.0 + l * 2.7); up = l; a = smoothstep(0.0, 30.0, now - kind.z) * smoothstep(0.0, 0.1, l) * smoothstep(1.0, 0.45, l); q = position.xy * 2.0 - vec2(0.0, 1.0);
        vec3 p = at + vec3(-l * l * 30.0 - l * 9.0 + sin(s + l * 5.0) * 2.0, l * 42.0, cos(s * 2.0 + l * 4.0) * 3.0); vec4 v = viewMatrix * vec4(p, 1.0); float w = s + t * 0.05 * (mod(s, 2.0) > 1.0 ? 1.0 : -1.0); v.xy += mat2(cos(w), sin(w), -sin(w), cos(w)) * q * size * 0.5; gl_Position = projectionMatrix * v; if (a <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `uniform float t; varying vec2 q; varying float a, up, s; ${NOISE}
      void main() { float r = length(q), f = n(q * 1.7 + s) * 0.55 + n(q * 3.9 - s + t * 0.08) * 0.3 + n(q * 8.0 + s * 2.0) * 0.15, k = smoothstep(1.0, 0.15, r + (f - 0.5) * 0.9); vec3 c = mix(vec3(0.42, 0.115, 0.03), vec3(0.075, 0.05, 0.045), smoothstep(0.0, 0.55, up)) * (0.55 + f * 0.9); gl_FragColor = vec4(c, k * a * 0.78); }`,
  });
  add(new T.Mesh(card(S), smoke), 5);
  // A red light in the air over the roofs.
  const glow = new T.ShaderMaterial({
    name: 'fire glow', transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: clock, now },
    vertexShader: `attribute vec3 at; attribute vec4 kind; uniform float t, now; varying vec2 q; varying float a; void main() { q = position.xy * 2.0 - vec2(0.0, 1.0); a = smoothstep(0.0, 70.0, now - kind.z) * (0.93 + 0.07 * sin(t * 3.1 + kind.w)); vec4 v = viewMatrix * vec4(at, 1.0); v.xy += q * kind.x; gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'varying vec2 q; varying float a; void main() { float d = max(0.0, 1.0 - length(q)); gl_FragColor = vec4(vec3(1.0, 0.27, 0.06) * d * d * 0.34 * a, 1.0); }',
  });
  add(new T.Mesh(card([[-82, 16, -46, 44, 0, 505], [-91, 18, 0, 26, 0, 860], [-160, 10, -40, 28, 0, 915], [-122, 11, 0, 24, 0, 965], [-30, 17, -48, 28, 0, 1020]]), glow), 4);
  // Sparks go up with the heat, and burnt scraps come down over the Court.
  const n = 1500, seed = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) seed[i] = Math.random(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new T.BufferAttribute(seed, 4));
  const spark = new T.ShaderMaterial({
    name: 'sparks', transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: clock, now },
    vertexShader: `attribute vec4 seed; uniform float t, now; varying float a;
      void main() { float l = fract(t * (0.08 + seed.w * 0.09) + seed.x), dome = step(0.72, seed.y) * step(860.0, now), fall = step(0.88, seed.w); vec3 o = mix(vec3(-82.0, 12.0, -46.0) + (vec3(seed.y / 0.72, 0.0, seed.z) - vec3(0.5, 0.0, 0.5)) * vec3(34.0, 0.0, 22.0), vec3(-91.0, 17.0, 0.0) + (vec3(seed.z, 0.0, seed.x) - 0.5) * vec3(11.0, 0.0, 11.0), dome);
        vec3 p = o + vec3(-l * l * 22.0 + sin(t * 1.7 + seed.x * 40.0) * (0.5 + l * 2.5), l * (16.0 + seed.z * 24.0), cos(t * 1.3 + seed.z * 40.0) * (0.5 + l * 2.5)); if (fall > 0.5) p = vec3(mix(-125.0, -20.0, seed.x) - l * 9.0 + sin(t + seed.z * 30.0), 17.0 * (1.0 - l), mix(-34.0, 30.0, seed.z) + cos(t * 0.8 + seed.x * 30.0));
        a = smoothstep(505.0, 580.0, now) * smoothstep(1.0, 0.55, l) * (0.55 + 0.45 * sin(t * 9.0 + seed.x * 60.0)); vec4 q = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = clamp((0.05 + seed.w * 0.06) * projectionMatrix[1][1] * 520.0 / -q.z, 1.0, 9.0); }`,
    fragmentShader: 'varying float a; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(2.4, 0.85, 0.2) * a * exp(-d * d * 3.0) * step(d, 1.0), 1.0); }',
  });
  add(new T.Points(g, spark), 7);
  group.visible = false; return { group, set(v) { now.value = v; group.visible = v > 420; } };
}
