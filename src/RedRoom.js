// Borrowed Time · THE RED ROOM (E.stores): how it is furnished, and the masks its regulars wear.
// UnderworldRooms.js calls dressRedRoom once, the first time you come near. OneGlass.js owns the door and the people.
// Velvet hangs over the stores' own shelves, which are still there behind it.
import { THREE as T, loadGLB } from './three.js?v=20261223-wheel1';
import { aaaSet } from './ShipTextures.js?v=20261223-wheel1';

const OWN = './assets/story/oneglass/', V2 = './assets/props/v2/', V1 = './assets/props/v1.0.0/classic-ship/';
const CHAISE = V2 + 'pack-c/aaa_velvet_chaise_lounge.glb', CHAIR = V2 + 'v2.0.0/aaa-hotels/aaa_chesterfield_chair.glb', TABLE = OWN + 'cafe_table.glb';
// [model, x, z, yaw, footprint x, footprint z, height] · a footprint makes it solid
const PIECES = [
  [CHAISE, 2.35, -9.78, 0, 1.75, 0.76, 0.9], [CHAIR, 0.86, -9.0, Math.PI / 2, 0.86, 1.18, 0.95], [TABLE, 2.2, -8.75, 0, 0.8, 0.8, 0.74],
  [CHAISE, 9.05, -9.78, 0, 1.75, 0.76, 0.9], [V2 + 'pack-d/aaa_champagne_bucket_service.glb', 7.78, -9.8, 0.3, 0.4, 0.4, 0.9],
  [TABLE, 8.8, -6.4, 0, 0.8, 0.8, 0.74], [CHAIR, 9.72, -6.3, -Math.PI / 2, 0.86, 1.18, 0.95], [CHAIR, 8.75, -5.2, Math.PI, 1.18, 0.86, 0.95],
  [V2 + 'pack-c/aaa_marble_statue_pedestal.glb', 9.85, -8.1, -Math.PI / 2, 0.7, 0.7, 1.9], [V2 + 'pack-c/aaa_vintage_gramophone.glb', 3.75, -4.75, Math.PI, 0.66, 0.8, 1.4],
];
const SCONCES = [[4.05, -10.16, 0], [6.35, -10.16, 0], [10.16, -7.2, -Math.PI / 2], [4.6, -4.2, Math.PI], [7.45, -4.2, Math.PI], [0.32, -5.3, Math.PI / 2], [0.32, -8.45, Math.PI / 2]];

export const RED_SOLIDS = PIECES.map(([, x, z, , w, d, h], i) => ({ id: 'redroom.' + i, x, z, w, d, h }));

export async function dressRedRoom(group, f) {
  const [drape, sconce, ...models] = (await Promise.all([OWN + 'drape.glb', V1 + 'wall_sconce.glb', ...PIECES.map((p) => p[0])].map((u) => loadGLB(u)))).map((g) => g.scene);
  const set = (name, more) => { const s = aaaSet(name, { normal: true }); return new T.MeshStandardMaterial({ map: s.map, roughnessMap: s.rough, normalMap: s.nrm, roughness: 1, ...more }); };
  const velvet = set('velvet_crimson', { name: 'RedRoom velvet', side: T.DoubleSide, color: 0xd8c4c4 }), gilt = new T.MeshStandardMaterial({ name: 'RedRoom gilt', color: 0xd9a650, metalness: 0.85, roughness: 0.42 });
  // Widths of velvet, edge to edge along each wall, with a gap for the door.
  const at = [], run = (ax, az, bx, bz, yaw, n) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; at.push([ax + (bx - ax) * t, az + (bz - az) * t, yaw, Math.hypot(bx - ax, bz - az) / n / 1.2]); } };
  run(0.14, -10.36, 10.42, -10.36, 0, 9); run(10.4, -10.36, 10.4, -4.02, -Math.PI / 2, 5); run(10.42, -4.01, 0.14, -4.01, Math.PI, 9);
  run(0.13, -4.01, 0.13, -6.5, Math.PI / 2, 2); run(0.13, -8.1, 0.13, -10.36, Math.PI / 2, 2);
  const m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
  drape.updateMatrixWorld(true);
  drape.traverse((o) => {
    if (!o.isMesh) return;
    const im = new T.InstancedMesh(o.geometry, /gold/i.test(o.material.name) ? gilt : velvet, at.length);
    at.forEach(([x, z, yaw, w], i) => im.setMatrixAt(i, m.compose(new T.Vector3(x, f, z), q.setFromAxisAngle(up, yaw), new T.Vector3(w, 1, 1)).multiply(o.matrixWorld)));
    im.receiveShadow = true; im.frustumCulled = false; im.name = 'RedRoom drapes'; group.add(im);
  });
  const carpet = set('damask_crimson', { name: 'RedRoom carpet', color: 0xb89a9a }), geo = new T.PlaneGeometry(10.7, 6.7), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7, uv.getY(i) * 4.4);
  const rug = new T.Mesh(geo, carpet); rug.rotation.x = -Math.PI / 2; rug.position.set(5.48, f + 0.014, -7.47); rug.receiveShadow = true; group.add(rug);
  const place = (model, x, y, z, yaw) => { const c = model.clone(true); c.position.set(x, y, z); c.rotation.y = yaw; c.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); group.add(c); return c; };
  PIECES.forEach(([, x, z, yaw], i) => place(models[i], x, f, z, yaw));
  SCONCES.forEach(([x, z, yaw]) => place(sconce, x, f + 1.72, z, yaw));
}

const LOOT = { till: ['aaa_antique_cash_register', 0.72, 0], absinthe: ['aaa_crystal_decanter_tray', 0.95, 0.4], ledger: ['aaa_tabletop_clutter_library', 0.95, 0.5] };
/** What there is to take, as real things. */
export function redLoot(style) {
  const g = new T.Group(), [file, k, yaw] = LOOT[style];
  loadGLB(V2 + 'pack-d/' + file + '.glb').then(({ scene }) => { const c = scene.clone(true); c.scale.setScalar(k); c.rotation.y = yaw; g.add(c); }).catch((e) => console.warn('[RedRoom]', e));
  return g;
}

// ---------------------------------------------------------------- masks
let art = null;
function maskTexture() {
  if (art) return art;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 384; const x = c.getContext('2d');
  const half = () => {   // one side of a half mask, from the bridge of the nose outward
    x.beginPath(); x.moveTo(512, 118); x.bezierCurveTo(600, 40, 760, 30, 905, 28); x.bezierCurveTo(930, 120, 900, 250, 780, 292); x.bezierCurveTo(690, 322, 600, 300, 556, 262); x.bezierCurveTo(540, 250, 530, 300, 512, 306); x.closePath();
  };
  const eye = () => { x.beginPath(); x.moveTo(588, 190); x.bezierCurveTo(630, 132, 735, 126, 792, 160); x.bezierCurveTo(770, 214, 660, 236, 588, 190); x.closePath(); };
  for (const s of [1, -1]) {
    x.save(); if (s < 0) { x.translate(1024, 0); x.scale(-1, 1); }
    half(); x.fillStyle = '#17090d'; x.fill(); x.save(); half(); x.clip(); x.strokeStyle = '#c9983f'; x.lineWidth = 16; half(); x.stroke();
    x.lineWidth = 3; x.strokeStyle = '#8a6426'; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(800 - i * 12, 240 - i * 4); x.bezierCurveTo(850, 215 - i * 20, 850, 130 + i * 6, 880 - i * 14, 70 + i * 10); x.stroke(); }
    x.restore(); x.save(); x.globalCompositeOperation = 'destination-out'; eye(); x.fill(); x.restore(); x.strokeStyle = '#c9983f'; x.lineWidth = 7; eye(); x.stroke();
    x.restore();
  }
  art = new T.CanvasTexture(c); art.colorSpace = T.SRGBColorSpace; art.anisotropy = 4; return art;
}

const fitted = new Map();   // body → geometry, in the head bone's own space
const SPAN = 1.12, TALL = 0.088;
function maskGeometry(n) {
  const key = n.bt29?.tpl.name; if (fitted.has(key)) return fitted.get(key);
  // The front of the head as it stands in the bind pose.
  const tris = [], v = new T.Vector3(), m = new T.Matrix4();
  let skull = null;
  n.root.traverse((o) => {
    if (!o.isSkinnedMesh || o.name === 'Far body') return;
    const hi = o.skeleton.bones.findIndex((b) => /Head$/.test(b.name)); if (hi < 0) return;
    const g = o.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, idx = g.index;
    m.multiplyMatrices(o.skeleton.boneInverses[hi], o.bindMatrix);
    const on = (i) => { let w = 0; for (let k = 0; k < 4; k++) if (SI.getComponent(i, k) === hi) w += SW.getComponent(i, k); return w > 0.5; };
    const N = idx ? idx.count : P.count;
    for (let i = 0; i < N; i += 3) {
      const a = [0, 1, 2].map((k) => (idx ? idx.getX(i + k) : i + k)); if (!a.every(on)) continue;
      const q = a.map((k) => v.fromBufferAttribute(P, k).applyMatrix4(m).clone()); if (q.every((p) => p.z < -0.02)) continue;
      tris.push(q);
    }
    skull = o;
  });
  if (!skull || tris.length < 50) { fitted.set(key, null); return null; }
  const eyeY = EYES[key] ?? 0.088, ray = new T.Ray(), hit = new T.Vector3(), NX = 44, NY = 12, pos = [], uv = [], index = [];
  const depth = (ang, y) => {
    ray.origin.set(Math.sin(ang) * 0.4, y, Math.cos(ang) * 0.4 + 0.01); ray.direction.set(-Math.sin(ang), 0, -Math.cos(ang));
    let best = 0; for (const [a, b, c] of tris) if (Math.min(a.y, b.y, c.y) <= y && Math.max(a.y, b.y, c.y) >= y && ray.intersectTriangle(a, b, c, false, hit)) best = Math.max(best, 0.4 - ray.origin.distanceTo(hit));
    return best;
  };
  const R = []; for (let j = 0; j <= NY; j++) { R.push([]); for (let i = 0; i <= NX; i++) R[j].push(depth((i / NX - 0.5) * 2 * SPAN, eyeY + (j / NY - 0.5) * TALL)); }
  // Stiff card, not skin: bridge the eye sockets and smooth the rest.
  for (let pass = 0; pass < 3; pass++) { const S = R.map((r) => [...r]); for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { let s = 0, w = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -2; di <= 2; di++) { const r = S[j + dj]?.[i + di]; if (r > 0.02) { s += r; w++; } } R[j][i] = Math.max(S[j][i], w ? s / w : 0.085); } }
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const a = (i / NX - 0.5) * 2 * SPAN, r = R[j][i] + 0.0035; pos.push(Math.sin(a) * r, eyeY + (j / NY - 0.5) * TALL, Math.cos(a) * r + 0.01); uv.push(i / NX, j / NY); }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; index.push(a, b, d, a, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  fitted.set(key, g); return g;
}
const EYES = {};
let card = null;

/** Cut to each kind of face while the ship is put together, not as you step aboard. */
export const fitMask = (actor) => maskGeometry({ bt29: actor, root: actor.model });

/** A half mask shaped to this person's own face. Returns it, so whoever put it on can take it off again. */
const maskCard = () => card ||= new T.MeshStandardMaterial({ name: 'RedRoom mask', map: maskTexture(), alphaTest: 0.5, side: T.DoubleSide, roughness: 0.45, metalness: 0.25 });
/** One that nobody wears, to be made ready with everything else (main.js). */
export const spareMask = (n) => { const g = maskGeometry(n); return g && new T.Mesh(g, maskCard()); };
export function wearMask(n) {
  const g = maskGeometry(n); let head = null;
  n.root.traverse((o) => { if (o.isBone && /Head$/.test(o.name)) head = o; });
  if (!g || !head) return null;
  const m = new T.Mesh(g, maskCard()); m.name = 'Half mask'; m.castShadow = false; head.add(m); return m;
}
