import { THREE as T } from './three.js?v=20261223-wheel1';
import { clock } from './FairLook.js?v=20261223-wheel1';

/** What hangs in the air over the Court: the electric fountains' water and the searchlights' beams. */
export const stirAir = (dt) => { clock.value += dt; };

/** A fountain: a tall centre jet, a ring of falling plumes and the mist they make, lit from under in its own colour. */
export function spray(box, color) {
  const n = 2600, seed = new Float32Array(n * 4), size = box.getSize(new T.Vector3()), at = box.getCenter(new T.Vector3());
  for (let i = 0; i < n * 4; i++) seed[i] = Math.random();
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new T.BufferAttribute(seed, 4));
  const m = new T.ShaderMaterial({
    name: 'fountain', transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { t: clock, tall: { value: size.y }, wide: { value: Math.max(size.x, size.z) / 2 }, tint: { value: color.clone() } },
    vertexShader: `attribute vec4 seed; uniform float t, tall, wide; varying float a, up;
      void main() {
        const float G = 9.8; float kind = seed.x, ang = seed.y * 6.2832, h = kind < 0.42 ? tall * (0.8 + seed.z * 0.2) : kind < 0.88 ? tall * (0.42 + seed.z * 0.14) : tall * 0.3;
        float arms = 12.0; if (kind >= 0.42 && kind < 0.88) ang = (floor(seed.y * arms) + 0.5) / arms * 6.2832 + (seed.w - 0.5) * 0.07;
        float v = sqrt(2.0 * G * h), life = 2.0 * v / G, s = fract(t / life + seed.w * 7.31 + seed.z), y = v * s * life - 0.5 * G * s * s * life * life;
        float r = kind < 0.42 ? (0.05 + s * 0.35) * seed.z : kind < 0.88 ? wide * s * (0.93 + seed.z * 0.1) : wide * (0.3 + seed.z * 0.7) * (0.6 + s * 0.4);
        vec4 q = modelViewMatrix * vec4(cos(ang) * r, max(0.0, y), sin(ang) * r, 1.0); gl_Position = projectionMatrix * q;
        float mist = kind < 0.88 ? 0.0 : 1.0; up = y / tall; a = mix(0.42 * (1.0 - s * 0.35), 0.022, mist) * smoothstep(0.0, 0.04, s) * smoothstep(1.0, 0.9, s);
        gl_PointSize = clamp(mix(0.055 + s * 0.05, 1.5, mist) * projectionMatrix[1][1] * 520.0 / -q.z, 1.0, 150.0);
      }`,
    fragmentShader: `uniform vec3 tint; varying float a, up; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(mix(tint, vec3(1.0, 0.97, 0.92), 0.35 + up * 0.25), a * exp(-d * d * 3.0) * step(d, 1.0)); }`,
  });
  const p = new T.Points(g, m); p.name = 'Electric fountain'; p.position.set(at.x, box.min.y, at.z); p.frustumCulled = false; p.renderOrder = 4; return p;
}

/** A searchlight's beam, swinging slowly over the rooftops: brightest at the lamp and along its middle, gone before it ends. */
let beams = 0;
export function beamOf(mesh) {
  const g = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld), P = g.attributes.position, v = new T.Vector3(), c = new T.Vector3(); g.computeBoundingBox();
  // The narrow end is the lamp: of the two ends of the long diagonal, the one whose points lie closest together.
  const pts = Array.from({ length: P.count }, (_, i) => new T.Vector3().fromBufferAttribute(P, i)); for (const p of pts) c.add(p); c.divideScalar(pts.length);
  let far = pts[0]; for (const p of pts) if (p.distanceTo(c) > far.distanceTo(c)) far = p; const dir = far.clone().sub(c).normalize(), run = pts.map((p) => p.clone().sub(c).dot(dir)), lo = Math.min(...run), hi = Math.max(...run);
  const end = (e) => { const q = pts.filter((_, i) => Math.abs(run[i] - e) < (hi - lo) * 0.12), m = q.reduce((s, p) => s.add(p), new T.Vector3()).divideScalar(q.length || 1); return { m, w: Math.max(...q.map((p) => p.distanceTo(m)), 0) }; };
  const A = end(lo), B = end(hi), lamp = A.w < B.w ? A.m : B.m, tip = A.w < B.w ? B.m : A.m, long = lamp.distanceTo(tip), n = beams++, w = Math.max(A.w, B.w);
  const cone = new T.CylinderGeometry(w, 0.45, long, 40, 24, true); cone.translate(0, long / 2, 0); cone.applyQuaternion(new T.Quaternion().setFromUnitVectors(v.set(0, 1, 0), tip.clone().sub(lamp).normalize()));
  const m = new T.ShaderMaterial({
    name: 'searchlight', transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: clock, reach: { value: long }, n: { value: n } },
    vertexShader: `uniform float t, n; varying vec3 N, E; varying float s; uniform float reach;
      void main() { float a = sin(t * 0.07 + n * 2.1) * 0.55, c = cos(a), q = sin(a); mat3 R = mat3(c, 0.0, -q, 0.0, 1.0, 0.0, q, 0.0, c); vec3 p = R * position; s = length(position) / reach; vec4 e = modelViewMatrix * vec4(p, 1.0); E = -e.xyz; N = normalMatrix * (R * normal); gl_Position = projectionMatrix * e; }`,
    fragmentShader: `varying vec3 N, E; varying float s; void main() { float k = abs(dot(normalize(N), normalize(E))); gl_FragColor = vec4(1.0, 0.94, 0.8, 0.3 * pow(k, 2.2) * pow(max(0.0, 1.0 - s), 1.6)); }`,
  });
  const o = new T.Mesh(cone, m); o.name = 'Searchlight beam'; o.position.copy(lamp); o.frustumCulled = false; o.renderOrder = 5; return o;
}
