// Borrowed Time · SHUT IT BEHIND YOU: how a chase is broken.
//
//   With somebody after you, any open door you have just come through can be slammed, and every wide opening has an iron folding gate
//   standing against its jamb that can be thrown across. It holds for six seconds, for everybody. Whoever is behind you waits, or goes round.
import { THREE as T } from './three.js?v=20261223-wheel1';
const HOLD = 6, REST = 25, REACH = 2.6, CLEAR = 0.5, SHUT = 0.34, OPEN = 1.1, SEEN = 26, STACK = 0.07;
const now = () => performance.now(), ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

export class Slams {
  constructor(L) { Object.assign(this, { L, gates: null, held: new Map(), rest: new Map(), look: 0, done: 0 }); }
  get match() { const M = this.L.match; return M?.on ? M : null; }
  /** Somebody is running after you. */
  get chased() { const L = this.L, D = this.match?.pvp.deals, c = L.heat?.chase, H = L.hunter; return !!(c && !c.searching || D && !this.match.pvp.dying && (D.near === 2 || D.hot?.chased > 0.4) || H?.n && H.closing); }
  holds(id) { return (this.held.get(id) || 0) > now(); }

  _build() {
    const L = this.L, S = L.shipLoader, C = L.player.collisionWorld; this.gates = new Map(); this.group = new T.Group(); this.group.name = 'Folding gates'; L.propGroup.add(this.group);
    const iron = new T.MeshStandardMaterial({ color: 0x25282a, metalness: 0.72, roughness: 0.5 }), brass = new T.MeshStandardMaterial({ color: 0xb8893f, metalness: 0.9, roughness: 0.34 }), bar = new T.BoxGeometry(1, 1, 1), knob = new T.SphereGeometry(0.026, 12, 8);
    for (const p of S.data.portals) {
      if (p.type !== 'doorway' || p.leaf || p.width < 1.3 || p.width > 4.3) continue; const w = p.width, h = Math.min(p.height || 2.2, 2.25), [x, y, z] = p.pos, dx = p.dx ?? 1, dz = p.dz ?? 0, n = Math.max(5, Math.round(w / 0.25)), rows = 4;
      const solid = C.addSolid({ id: 'col.Gate ' + p.id, type: 'dynamic', deck: p.deck, room: p.b, center: [x, y + h / 2, z], size: dx ? [w, h, 0.1] : [0.1, h, w] }); solid.active = false; solid.occludesCamera = false;   // you can see through it, and so can they
      const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = dx ? 0 : Math.PI / 2; g.visible = false; const bars = new T.InstancedMesh(bar, iron, n + 1 + n * rows * 2 + 2), hand = new T.Mesh(knob, brass); bars.frustumCulled = false; bars.castShadow = false; g.add(bars, hand); for (const o of [bars, hand]) o.raycast = () => {}; this.group.add(g);
      const q = { p, id: p.id, w, h, n, rows, solid, g, bars, hand, e: 0, was: -1, till: 0, open: true }; this._draw(q); this.gates.set(p.id, q);
    }
  }
  /** Uprights a hand apart and crossed straps between them, as far across as it has been pulled. */
  _draw(q) {
    const e = STACK + (1 - STACK) * q.e; if (q.was === e) return; q.was = e; const { w, h, n, rows, bars } = q, m = new T.Matrix4(), r = new T.Quaternion(), at = new T.Vector3(), s = new T.Vector3(), Z = new T.Vector3(0, 0, 1), cell = w * e / n, tall = (h - 0.16) / rows, long = Math.hypot(w / n, tall * 0.86); let i = 0;
    const put = (x, y, z, sx, sy, sz, a = 0) => bars.setMatrixAt(i++, m.compose(at.set(x, y, z), r.setFromAxisAngle(Z, a), s.set(sx, sy, sz)));
    for (let k = 0; k <= n; k++) put(-w / 2 + cell * k, h / 2, 0, k === n ? 0.034 : 0.014, h - 0.03, k === n ? 0.034 : 0.022);
    for (let k = 0; k < n; k++) for (let j = 0; j < rows; j++) for (const d of [1, -1]) put(-w / 2 + cell * (k + 0.5), 0.08 + tall * (j + 0.5), d * 0.013, 0.02, long, 0.005, d * Math.asin(Math.min(1, cell / long)));
    put(-w / 2 + w * e / 2, h - 0.02, 0, w * e, 0.03, 0.03); put(-w / 2 + w * e / 2, 0.012, 0, w * e, 0.016, 0.03);
    q.hand.position.set(-w / 2 + w * e, 1.06, 0.034); bars.instanceMatrix.needsUpdate = true;
  }

  /** What E would slam from where you stand. */
  near(player = this.L.player) {
    if (!this.gates || this.L.mode !== 'live' || !this.chased || player.isHiding || player.activeStair || player.inLift) return null; const b = player.position, S = this.L.shipLoader, I = this.L.interaction; let best = null, top = 9;
    for (const p of S.portalsByDeck.get(player.currentDeck) || []) {
      const gate = this.gates.get(p.id); if (!gate && (!p.leaf || p.locked || p.strong || !I.doorStates.get(p.id) || !S.doorVisuals.get(p.id))) continue;
      if (Math.abs(p.pos[1] - b.y) > 1.5 || this.holds(p.id) || (this.rest.get(p.id) || 0) > now()) continue;
      const x = b.x - p.pos[0], z = b.z - p.pos[2], through = Math.abs(p.dx ? z : x), side = Math.abs(p.dx ? x : z); if (through > REACH || through < CLEAR || side > p.width / 2 + 0.7) continue;
      const d = through + side * 0.4; if (d < top) { top = d; best = { kind: 'slam', portal: p, gate, label: gate ? 'Pull the gate across' : 'Slam the door', dist: d, worldPos: [p.pos[0], p.pos[1] + 1.35, p.pos[2]] }; }
    }
    return best;
  }
  /** Somebody standing in it? A gate cannot be pulled through them; a door shuts the moment they are out of it (_shut). */
  _full(p, gate) { const L = this.L, inside = (q) => Math.abs(q.y - p.pos[1]) < 1.6 && Math.abs(q.x - p.pos[0]) < (p.dx ? p.width / 2 : 0.42) && Math.abs(q.z - p.pos[2]) < (p.dx ? 0.42 : p.width / 2); return inside(L.player.position) || gate && L.npcManager.npcs.some((n) => n.deck === p.deck && !n.stashed && inside(n.pos)); }
  slam(t) {
    if (this._full(t.portal, t.gate)) return { ok: false, message: 'Somebody is in the way' }; const d = { i: t.portal.id, g: t.gate ? 1 : 0 }; this.done++;
    if (this.match) this.match.net.ev('p.slam', d); else this.heard(0, d); return { ok: true, message: t.gate ? 'The gate will hold them a moment · Go' : 'The door will hold them a moment · Go' };
  }
  heard(from, d) {
    const L = this.L, p = L.shipLoader.portalsById.get(d.i); if (!p || this.holds(d.i)) return; const till = now() + HOLD * 1000; this.held.set(d.i, till); this.rest.set(d.i, till + REST * 1000);
    const near = L.player.currentDeck === p.deck && Math.hypot(L.player.position.x - p.pos[0], L.player.position.z - p.pos[2]) < 20;
    if (d.g) { const q = this.gates?.get(d.i); if (!q) return; q.till = till; q.open = false; if (near) L.audio?.playDoor?.(false); return; }
    const W = this.match?.world; if (W) { W.doors.set(d.i, false); W.wantDoor.delete(d.i); } if (near) L.audio?.playDoor?.(false); this._shut(d.i);
  }
  /** Every page shuts it for itself, and tries again while it is still swinging or somebody is seen in it. */
  _shut(id) { const I = this.L.interaction, go = () => I.setDoorOpen(id, false, true); if (I.doorStates.get(id)) this.match ? this.match.quietly(go) : go(); }
  update(dt) {
    if (!this.gates) this._build(); const p = this.L.player, t = now(), look = (this.look -= dt) <= 0; if (look) this.look = 0.4;
    for (const [id, till] of this.held) if (till < t) this.held.delete(id); else if (!this.gates.has(id)) this._shut(id);
    for (const q of this.gates.values()) {
      if (look) q.g.visible = q.p.deck === p.currentDeck && Math.abs(q.p.pos[1] - p.position.y) < 2 && Math.hypot(q.p.pos[0] - p.position.x, q.p.pos[2] - p.position.z) < SEEN;
      if (q.open && !q.e) continue; if (!q.open && t > q.till) q.open = true;
      q.k = Math.max(0, Math.min(1, (q.k || 0) + (q.open ? -dt / OPEN : dt / SHUT))); q.e = ease(q.k); q.solid.active = !q.open && q.k > 0.45; this._draw(q);
    }
  }
  reset() { this.held.clear(); this.rest.clear(); for (const q of this.gates?.values() || []) { q.open = true; q.k = q.e = 0; q.solid.active = false; this._draw(q); } }
  state() { return { gates: this.gates?.size, shut: [...this.gates?.values() || []].filter((q) => !q.open).map((q) => q.id), held: [...this.held].filter(([, t]) => t > now()).map(([k]) => k), chased: this.chased }; }
}
