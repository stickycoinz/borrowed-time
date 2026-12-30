import { THREE as T } from './three.js?v=20261223-wheel1';
import { drapeSource } from './wardrobe.mjs?v=20261223-wheel1';

/**
 * People at a distance. Up close a guest is some fifteen pieces and seventy thousand triangles; across a room nobody can
 * see that, and drawing it anyway is most of what this game asks of a computer. So everybody also has a light body: one
 * mesh on the same bones, in the same clothes, colours and hair, and it hangs and walks the same way.
 * After Dreading's soldier merge and shadow rules (dreading-perf.js), plus thinning the mesh.
 *
 * Nobody is ever left out or made plainer than anybody else at the same distance: guests and other players alike.
 */
export const detail = { on: true, far: 10, shadowFull: 6, shadowFar: 15 };   // metres; Graphics.js sets these

const SLOTS = 24, texels = new Map(), bodies = new Map(), hairs = new WeakMap(), whole = new Map();
const v = new T.Vector3(), n3 = new T.Matrix3(), m4 = new T.Matrix4(), c3 = new T.Color();

/** A small readable copy of a texture, in linear light. */
function readable(tex) {
  const img = tex?.image; if (!img?.width) return null;
  if (!texels.has(tex.source)) {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, S, S); const d = g.getImageData(0, 0, S, S).data, lin = new Float32Array(S * S * 3);
    for (let i = 0; i < S * S; i++) for (let k = 0; k < 3; k++) { const x = d[i * 4 + k] / 255; lin[i * 3 + k] = tex.colorSpace === T.SRGBColorSpace ? (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4) : x; }
    texels.set(tex.source, { S, lin });
  }
  return texels.get(tex.source);
}

/** Thin one piece: points in the same small cell, facing the same way, become one. Finer where the eye goes. */
function thin(mesh, base, slot, skin) {
  const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, C = g.attributes.color, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const index = g.index?.array, count = index ? index.length : P.count, map = readable(mesh.material.map), hair = /^BT29 (Hair|Facial)/.test(mesh.name);
  const kind = +(mesh.userData.btDrape || 0), small = count < 4500, cells = new Map(), of = new Int32Array(P.count).fill(-1), sum = [], best = [];
  m4.copy(base).multiply(mesh.bindMatrix); n3.getNormalMatrix(m4);
  const use = new Uint8Array(P.count), lift = /^(Skin|Nose)/.test(mesh.material.name) ? 1.18 : 1;   // light carries on under real skin (Skin.js)
  for (let t = 0; t < count; t += 3) {
    const a = index ? index[t] : t, b = index ? index[t + 1] : t + 1, c = index ? index[t + 2] : t + 2;
    if (hair && UV && UV.getY(a) > .5 && UV.getY(b) > .5 && UV.getY(c) > .5) continue;   // loose locks: the solid hair under them carries the shape
    use[a] = use[b] = use[c] = 1;
  }
  const at = new Float32Array(P.count * 3), nm = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    if (!use[i]) continue;
    v.fromBufferAttribute(P, i).applyMatrix4(m4); const x = v.x, y = v.y, z = v.z; at[i * 3] = x; at[i * 3 + 1] = y; at[i * 3 + 2] = z;
    v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); nm[i * 3] = v.x; nm[i * 3 + 1] = v.y; nm[i * 3 + 2] = v.z;
    const e = y > 1.36 && Math.abs(x) < .3 ? .014 : Math.abs(x) > .62 ? .014 : small ? .016 : .026;
    const key = ((Math.round(x / e) + 256) + (Math.round(y / e) + 64) * 512 + (Math.round(z / e) + 256) * 262144) * 8 + (v.x > 0 ? 1 : 0) + (v.y > 0 ? 2 : 0) + (v.z > 0 ? 4 : 0);
    let k = cells.get(key);
    if (k === undefined) { k = sum.length; cells.set(key, k); sum.push([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); }
    of[i] = k; const s = sum[k]; s[0]++; s[1] += x; s[2] += y; s[3] += z; s[4] += v.x; s[5] += v.y; s[6] += v.z;
    let r = 1, gg = 1, b = 1;
    if (map && UV) { const S = map.S, U = UV.getX(i), W = UV.getY(i), q = (Math.min(S - 1, (W - Math.floor(W)) * S | 0) * S + Math.min(S - 1, (U - Math.floor(U)) * S | 0)) * 3; r = map.lin[q]; gg = map.lin[q + 1]; b = map.lin[q + 2]; }
    if (C && mesh.material.vertexColors) { r *= C.getX(i); gg *= C.getY(i); b *= C.getZ(i); }
    s[7] += r; s[8] += gg; s[9] += b;
  }
  // thinned cloth cuts corners: draw the legs in a little, so they stay inside the skirt
  if (lift > 1) for (const s of sum) if (s[2] / s[0] < 1.02 && s[2] / s[0] > .1 && Math.abs(s[1] / s[0]) < .3) { const l = Math.hypot(s[4], s[5], s[6]) || 1; for (let q = 1; q < 4; q++) s[q] -= s[q + 3] / l * .016 * s[0]; }
  for (const s of sum) { const w = s[0], k = w / lift; s[1] /= w; s[2] /= w; s[3] /= w; s[7] /= k; s[8] /= k; s[9] /= k; best.push([1e9, 0]); }
  for (let i = 0; i < P.count; i++) { const k = of[i]; if (k < 0) continue; const s = sum[k], d = (at[i * 3] - s[1]) ** 2 + (at[i * 3 + 1] - s[2]) ** 2 + (at[i * 3 + 2] - s[3]) ** 2; if (d < best[k][0]) best[k] = [d, i]; }
  const O = sum.length, out = { pos: new Float32Array(O * 3), nor: new Float32Array(O * 3), shade: new Float32Array(O * 3), info: new Float32Array(O * 4), si: new Uint16Array(O * 4), sw: new Float32Array(O * 4), idx: [] };
  const rough = Math.max(.5, mesh.material.roughness ?? .9), A = skin?.arm, len = skin?.leg.w;
  sum.forEach((s, k) => {
    const i = best[k][1]; out.pos.set([s[1], s[2], s[3]], k * 3); v.set(s[4], s[5], s[6]); if (v.lengthSq() < 1e-6) v.set(nm[i * 3], nm[i * 3 + 1], nm[i * 3 + 2]); v.normalize(); out.nor.set([v.x, v.y, v.z], k * 3);
    out.shade.set([s[7], s[8], s[9]], k * 3);
    // white gloves are painted on the skin (Skin.js): same line at the wrist
    let glove = 0; if (A && /^Skin/.test(mesh.material.name)) { const ax = Math.abs(P.getX(i)), y = P.getY(i), wx = A.x + A.z * len, wy = A.y + A.w * len; glove = ax > .2 && y < wy + .2 && (ax - wx) * A.z + (y - wy) * A.w > -.071 ? 1 : 0; }
    out.info.set([slot, kind, glove, rough], k * 4);
    for (let q = 0; q < 4; q++) { out.si[k * 4 + q] = SI.getComponent(i, q); out.sw[k * 4 + q] = SW.getComponent(i, q); }
  });
  const seen = new Set();
  for (let t = 0; t < count; t += 3) {
    const i0 = index ? index[t] : t, i1 = index ? index[t + 1] : t + 1, i2 = index ? index[t + 2] : t + 2;
    if (hair && UV && UV.getY(i0) > .5 && UV.getY(i1) > .5 && UV.getY(i2) > .5) continue;
    const a = of[i0], b = of[i1], c = of[i2]; if (a === b || b === c || a === c) continue;
    const lo = Math.min(a, b, c), hi = Math.max(a, b, c), key = (lo * O + (a + b + c - lo - hi)) * O + hi; if (seen.has(key)) continue; seen.add(key); out.idx.push(a, b, c);
  }
  return out;
}

function join(parts) {
  let V = 0, I = 0; for (const p of parts) { V += p.pos.length / 3; I += p.idx.length; }
  const g = new T.BufferGeometry(), idx = V > 65535 ? new Uint32Array(I) : new Uint16Array(I), sets = [['position', 'pos', 3, Float32Array], ['normal', 'nor', 3, Float32Array], ['farShade', 'shade', 3, Float32Array], ['farInfo', 'info', 4, Float32Array], ['skinIndex', 'si', 4, Uint16Array], ['skinWeight', 'sw', 4, Float32Array]];
  for (const [name, k, size, Type] of sets) { const a = new Type(V * size); let o = 0; for (const p of parts) { a.set(p[k], o); o += p[k].length; } g.setAttribute(name, new T.BufferAttribute(a, size)); }
  let o = 0, base = 0; for (const p of parts) { for (const i of p.idx) idx[o++] = i + base; base += p.pos.length / 3; }
  g.setIndex(new T.BufferAttribute(idx, 1)); return g;
}

const VERT = `${drapeSource}
attribute vec4 farInfo;`;
const DRAPE = `#include <skinning_vertex>
 int farKind = int(farInfo.y + .5); if (farKind > 0) transformed = btDrape(position, transformed, farKind);`;

function materialFor(actor, slots) {
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 1, metalness: 0, envMapIntensity: .6 }); m.name = 'Far body';
  const u = { btJoint: { value: actor.fit.joints }, btFrame: { value: actor.fit.frame }, btRest: actor.fit.rest, farCol: { value: slots }, farSkin: { value: actor.skinFace } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = `uniform vec3 farCol[${SLOTS}];uniform vec4 farSkin;attribute vec3 farShade;varying vec4 vFar;\n` + VERT + '\n' + s.vertexShader.replace('#include <skinning_vertex>', DRAPE + `
 vFar = vec4(mix(farShade * farCol[int(farInfo.x + .5)], vec3(.76, .72, .64), farInfo.z * farSkin.w), farInfo.w);`);
    s.fragmentShader = 'varying vec4 vFar;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = vFar.rgb;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFar.a;')
      // wool and cotton have next to no shine of their own (Cloth.js)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor *= .3; material.specularF90 = .3;');
  };
  m.customProgramCacheKey = () => 'btfar2';
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
  depth.onBeforeCompile = (s) => { s.uniforms.btJoint = u.btJoint; s.uniforms.btFrame = u.btFrame; s.uniforms.btRest = u.btRest; s.vertexShader = VERT + '\n' + s.vertexShader.replace('#include <skinning_vertex>', DRAPE); };
  depth.customProgramCacheKey = () => 'btfardepth1';
  return [m, depth];
}
// Nothing in the picture, only a shadow: the light body casts for the full one.
export const ghost = new T.ShaderMaterial({ colorWrite: false, depthWrite: false, depthTest: false, vertexShader: 'void main(){gl_Position=vec4(2.,2.,2.,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(0.);}' });

export class FarBody {
  constructor(actor) {
    this.actor = actor; this.mode = 'full'; this.cast = 'full';
    this.parts = []; actor.model.traverse((o) => { if (o.isSkinnedMesh && !/^BT29 (Hair|Facial)/.test(o.name)) this.parts.push(o); });
  }

  build() {
    const a = this.actor, first = a.fit.meshes[0], base = new T.Matrix4().copy(first.bindMatrix).invert(), hair = a.hair?.meshes || [];
    if (this.parts.length + 1 > SLOTS) return false;
    if (!bodies.has(a.tpl)) bodies.set(a.tpl, this.parts.map((p, i) => thin(p, base, i, a.tpl.cloth)));
    for (const h of hair) if (!hairs.has(h.geometry)) hairs.set(h.geometry, thin(h, base, SLOTS - 1));
    const key = a.tpl.name + '|' + hair.map((h) => h.geometry.uuid).join();
    if (!whole.has(key)) whole.set(key, join([...bodies.get(a.tpl), ...hair.map((h) => hairs.get(h.geometry))]));
    const grey = c3.clone().setRGB(.5, .5, .5), slots = Array.from({ length: SLOTS }, (_, i) => i === SLOTS - 1 ? a.hair?.material.color || grey : this.parts[i]?.material.color || grey);   // the live colours: a new dye shows at once
    if (this.mesh) { this.mesh.geometry = whole.get(key); this.slots.splice(0, SLOTS, ...slots); }
    else {
      this.slots = slots; [this.mat, this.depth] = materialFor(a, slots);
      const m = this.mesh = new T.SkinnedMesh(whole.get(key), this.mat); m.name = 'Far body'; m.userData._isGroundBlob = true;
      m.position.copy(first.position); m.quaternion.copy(first.quaternion); m.scale.copy(first.scale); first.parent.add(m); m.bind(first.skeleton, first.bindMatrix);
      m.customDepthMaterial = this.depth; m.frustumCulled = false; m.receiveShadow = true; m.visible = false; m.raycast = () => {};
    }
    this.hair = a.hair; return true;
  }

  get stale() { return !this.mesh || this.hair !== this.actor.hair; }

  /** mode: 'full' or 'far'; cast: 'full', 'far' or 'none'. */
  set(mode, cast) {
    const parts = this.all ||= [], M = this.mesh;
    if (mode !== this.mode) {
      if (mode === 'far') {
        const now = [...this.parts, ...(this.actor.hair?.meshes || [])];
        if (now.some((p) => !p.visible)) mode = 'full';   // undressed for a disguise, say: only the real pieces know
        else { this.all = now; for (const p of now) p.visible = false; }
      } else for (const p of parts) p.visible = true;
      this.mode = mode;
    }
    if (M) { const far = mode === 'far'; M.material = far ? this.mat : ghost; M.castShadow = cast !== 'none' && (far || cast === 'far'); M.visible = far || M.castShadow; }
    if (this.cast !== cast) { this.cast = cast; for (const p of [...this.parts, ...(this.actor.hair?.meshes || [])]) p.castShadow = cast === 'full'; }
  }

  dispose() { this.mat?.dispose(); this.depth?.dispose(); this.mesh?.removeFromParent(); }
}

/** Once a frame, from where the picture is taken. Whoever turns towards you never changes in front of your eyes: 1.2 m of slack. */
export function chooseBodies(actors, camera, shadows) {
  let made = 0; const zoom = Math.tan(camera.fov * Math.PI / 360) / .5206 / camera.zoom;
  for (const a of actors) {
    if (a.alwaysFull || !a.model.parent) continue;
    let o = a.model; while (o && o.visible) o = o.parent; if (o) continue;
    const F = a.far || (a.far = new FarBody(a)), d = v.setFromMatrixPosition(a.model.matrixWorld).distanceTo(camera.position);
    let far = detail.on && d * zoom > detail.far - (F.mode === 'far' ? 1.2 : 0);
    if (F.stale) { if (F.mode === 'far') F.set('full', 'none'); if ((far || shadows && d > detail.shadowFull) && made < 1) { made++; F.build(); } if (F.stale) { F.set('full', shadows && d < detail.shadowFar ? 'full' : 'none'); continue; } }
    F.set(far ? 'far' : 'full', !shadows || d > detail.shadowFar ? 'none' : d < detail.shadowFull && !far ? 'full' : detail.on ? 'far' : 'full');
  }
}
/** While the ship is loading: everybody's light body, so none has to be made during play. */
export async function makeBodies(actors, breath) { let t = performance.now(); for (const a of actors) { if (a.alwaysFull) continue; a.far ||= new FarBody(a); if (a.far.stale) a.far.build(); if (performance.now() - t > 40) { await breath?.(); t = performance.now(); } } }
