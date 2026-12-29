import { THREE as T } from './three.js?v=20261223-wheel1';
import { fairMaterial } from './FairLook.js?v=20261223-wheel1';

/** Mends to the buildings themselves, where what the level gives leaves two floors in one place or a hole over a door. */

/**
 * A hall's floor runs on under the rooms built inside it, at the very height of theirs, and the two flicker. For each such
 * hall: its floor again with those rooms left out. Cut as one grid, so every corner meets a corner and nothing shows between.
 */
export function floors(scene) {
  const decks = [], out = new Map();
  scene.traverse((o) => { let q = o; while (q && !/^Deck/.test(q.name)) q = q.parent; if (q && o.isMesh) decks.push({ o, b: new T.Box3().setFromObject(o) }); });
  for (const { o, b } of decks) {
    const holes = decks.filter((k) => k.o !== o && k.o.material.name !== o.material.name && Math.abs(k.b.max.y - b.max.y) < 0.004 && b.containsBox(k.b) && !k.b.containsBox(b)).map((k) => k.b);
    if (!holes.length) continue;
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld), P = g.attributes.position, N = g.attributes.normal, pos = [], nor = [];
    for (let i = 0; i < P.count; i += 3) if (N.getY(i) < 0.9) for (let j = i; j < i + 3; j++) { pos.push(P.getX(j), P.getY(j), P.getZ(j)); nor.push(N.getX(j), N.getY(j), N.getZ(j)); }
    const cuts = (a) => [...new Set([b, ...holes].flatMap((k) => [k.min[a], k.max[a]]))].sort((p, q) => p - q), X = cuts('x'), Z = cuts('z'), y = b.max.y;
    for (let i = 1; i < X.length; i++) for (let k = 1; k < Z.length; k++) {
      const x0 = X[i - 1], x1 = X[i], z0 = Z[k - 1], z1 = Z[k], x = (x0 + x1) / 2, z = (z0 + z1) / 2;
      if (holes.some((h) => x > h.min.x && x < h.max.x && z > h.min.z && z < h.max.z)) continue;
      pos.push(x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0); for (let j = 0; j < 6; j++) nor.push(0, 1, 0);
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); out.set(o, geo);
  }
  return out;
}

/**
 * The street doors of the Manufactures hall are four metres high and the pavilions inside only 2.6, so from a pavilion the
 * tops of the doorways were black holes in the wall. Each has its transom now: a moulded bar, and three lights of ground glass over it.
 */
const box = new T.BoxGeometry(1, 1, 1).toNonIndexed(); box.deleteAttribute('uv');
export function transoms(portals) {
  const wood = [], glass = [], y0 = 2.6, y1 = 4;
  for (const p of portals) {
    const [x, , z] = p.pos, w = p.width / 2, put = (list, a, b, c, d, deep) => list.push(new T.Matrix4().makeScale(b - a, d - c, deep).setPosition(x + (a + b) / 2, (c + d) / 2, z));
    put(glass, -w, w, y0 + 0.1, y1, 0.016);
    // The bar across, stepped like a cornice; then the frame round the lights, each member with a thinner bead inside it.
    put(wood, -w, w, y0, y0 + 0.13, 0.2); put(wood, -w, w, y0 + 0.13, y0 + 0.165, 0.27); put(wood, -w, w, y0 + 0.165, y0 + 0.19, 0.17);
    put(wood, -w, w, y1 - 0.08, y1, 0.13); put(wood, -w, w, y1 - 0.105, y1 - 0.08, 0.08);
    const third = p.width / 3; for (let i = 0; i <= 3; i++) { const a = -w + i * third, l = i ? 0.045 : 0, r = i < 3 ? 0.045 : 0; put(wood, a - (l || 0) - (i === 3 ? 0.035 : 0), a + r + (i ? 0 : 0.035), y0 + 0.19, y1 - 0.08, 0.13); put(wood, a - (l ? l + 0.022 + (i === 3 ? 0.035 : 0) : 0), a + (r ? r + 0.022 + (i ? 0 : 0.035) : 0), y0 + 0.19, y1 - 0.105, 0.08); }
    for (let i = 0; i < 3; i++) { const a = -w + i * third; put(wood, a + third / 2 - 0.013, a + third / 2 + 0.013, y0 + 0.19, y1 - 0.105, 0.05); put(wood, a + 0.06, a + third - 0.06, y1 - 0.45, y1 - 0.424, 0.05); }
  }
  return [['dark_wood', wood], ['window_glow', glass]].map(([name, list]) => ({ mat: fairMaterial(Object.assign(new T.MeshStandardMaterial({ color: new T.Color(1, 0.74, 0.46), roughness: 0.6 }), { name })), stands: false, bits: [{ geo: box, list }] }));
}
