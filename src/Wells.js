// Borrowed Time · WHAT SHOWS THROUGH A STAIRWELL. By a stair the deck above or below is drawn too, and most of it is behind the
// floor. A thing on that deck is only drawn if a straight line from the camera reaches it through one of the openings.
// The test always errs towards drawing: the openings are taken a little too wide, and with your eye near the level of the
// floor between, everything is drawn. Nobody and nothing you could hide behind on your own deck is ever left out.
import { wellRooms } from './Saloon.js?v=20261223-wheel1';
import { THREE } from './three.js?v=20261223-wheel1';

const ROOM = 1.3, LEVEL = 0.55, STEP = 0.3, SLACK = 0.45, REACH = 14;   // a stair at the other end of the ship is behind walls
const lists = new WeakMap(), B = new THREE.Box3(), M = new THREE.Matrix4(), V = new THREE.Vector3(), U = new THREE.Vector3();

/** Every solid thing of a deck with its box, or the boxes of all its copies, as it stands in the ship. */
function things(g) {
  let L = lists.get(g), n = 0; g.traverse((o) => { if (o.isMesh) n++; }); if (L && L.n === n) return L;
  const back = new THREE.Matrix4(); g.updateWorldMatrix(true, true); if (g.parent) back.copy(g.parent.matrixWorld).invert();
  L = { n, all: [] };
  g.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes.position) return; const geo = o.geometry; if (!geo.boundingBox) geo.computeBoundingBox();
    const put = [], own = M.multiplyMatrices(back, o.matrixWorld).clone(), slack = o.parent === g && !/^Doors/.test(o.name) ? 0 : 1, add = (m) => { B.copy(geo.boundingBox).applyMatrix4(m).expandByScalar(slack); put.push(B.min.x, B.min.y, B.min.z, B.max.x, B.max.y, B.max.z); };   // what hangs on a hinge gets room to swing
    if (o.isInstancedMesh) { const m = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); add(m.premultiply(own)); } } else add(own);
    L.all.push({ o, put: new Float32Array(put) });
  });
  lists.set(g, L); return L;
}
const show = (o, on) => { if (on) o.layers.enable(0); else o.layers.disable(0); };

export class Wells {
  constructor(s) { this.s = s; this.was = new Map(); this.left = 0; }
  /** The openings between a deck and the one above it: [x0, x1, z0, z1]. */
  _gaps(low) { return (this.gaps ||= new Map()).get(low) || (this.gaps.set(low, this.s.data.stairs.filter((q) => q.from_deck === low).map((q) => [q.bottom[0] - q.width / 2 - ROOM, q.bottom[0] + q.width / 2 + ROOM, Math.min(q.bottom[2], q.top[2]) - ROOM, Math.max(q.bottom[2], q.top[2]) + ROOM])), this.gaps.get(low)); }

  /** The openings between a deck and the one below or above it that the eye is not level with, or null: draw all of it. */
  _way(deck, eye, order) {
    const i = order.indexOf(deck), f = (d) => this.s.getDeckFloor(d); if (i < 0) return null;
    // Seen from below through the hole in its own floor, or from above through the hole in the floor over it. With you in it: all of it.
    const over = order[i - 1], up = eye.y < f(deck), low = up ? order[i + 1] : over && eye.y > f(over) ? deck : null, y = up ? f(deck) : over ? f(over) : 0;
    if (!low || Math.abs(eye.y - y) < LEVEL) return null; const near = this._gaps(low).filter(([a, b, c, d]) => Math.hypot(Math.max(a - eye.x, 0, eye.x - b), Math.max(c - eye.z, 0, eye.z - d)) < REACH);
    return near.length ? { low, y, near } : null;
  }
  /** After the camera has settled: with no opening in the picture, nothing of the other deck is either. */
  view(shown, eye, volume, order) {
    const out = (deck) => { const w = this._way(deck, eye, order); return !!w && !w.near.some(([a, b, c, d]) => volume.intersectsBox(B.set(V.set(a - SLACK, w.y - 0.4, c - SLACK), U.set(b + SLACK, w.y + 0.4, d + SLACK)))); };
    for (const id of shown) { const cut = id.lastIndexOf('.'), g = this.s.loadedChunks.get(id); if (g?.visible && /^(main|aft)$/.test(id.slice(cut + 1)) && out(id.slice(0, cut))) g.visible = false; }
    for (const [deck, g] of wellRooms()) if (g?.visible && out(deck)) g.visible = false;
  }
  /** shown: the ids of the decks drawn now. eye: the camera. floors: deck -> height. */
  update(shown, eye, order) {
    for (const [id, w] of this.was) if (!shown.has(id)) { for (const t of w.L.all) show(t.o, true); this.was.delete(id); }
    for (const id of shown) {
      const cut = id.lastIndexOf('.'), deck = id.slice(0, cut), g = this.s.loadedChunks.get(id); if (!g || !/\.(main|aft)$/.test(id)) continue;
      const way = this._way(deck, eye, order), w = this.was.get(id); if (!way) { if (w) { for (const t of w.L.all) show(t.o, true); this.was.delete(id); } continue; }
      const { low, y, near } = way;
      const L = things(g); if (w && w.L === L && w.low === low && w.at.distanceToSquared(eye) < STEP * STEP) continue;
      if (w && w.L !== L) for (const t of w.L.all) show(t.o, true);
      this.was.set(id, { L, low, at: eye.clone() }); const P = near.map(([a, b, c, d]) => [a - eye.x - SLACK, b - eye.x + SLACK, c - eye.z - SLACK, d - eye.z + SLACK]), h = y - eye.y; let left = 0;
      for (const t of L.all) { const on = seen(t.put, P, h, eye); show(t.o, on); if (!on) left++; } this.left = left;
    }
  }
}
/** Does any of these boxes reach into the view through any of the openings? h: how far the opening is above (or, minus, below) the eye. */
function seen(put, P, h, eye) {
  for (let i = 0; i < put.length; i += 6) {
    const x0 = put[i] - eye.x, z0 = put[i + 2] - eye.z, x1 = put[i + 3] - eye.x, z1 = put[i + 5] - eye.z, near = (h > 0 ? put[i + 1] : put[i + 4]) - eye.y, far = (h > 0 ? put[i + 4] : put[i + 1]) - eye.y;
    if (h > 0 ? far < h : far > h) return true;                       // not beyond the opening at all: it stands in the gap itself
    const k1 = far / h, k0 = Math.max(1, near / h);                   // how much wider the view has grown by there
    for (const [a, b, c, d] of P) if (x1 >= Math.min(a * k0, a * k1) && x0 <= Math.max(b * k0, b * k1) && z1 >= Math.min(c * k0, c * k1) && z0 <= Math.max(d * k0, d * k1)) return true;
  }
  return false;
}
