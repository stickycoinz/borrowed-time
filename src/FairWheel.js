import { THREE as T } from './three.js?v=20261223-wheel1';
import { Yard } from './FairRides.js?v=20261223-wheel1';

/**
 * The great wheel on the Midway: two iron rims on spokes no thicker than a wrist, thirty-six cars hung between them, and an engine of
 * its own, so it goes on turning when the current fails. It stops to let people in and out. Anybody can ride: you, and whoever is in a story.
 */
const HUB = [-180, 28, -73], R = 25, N = 36, STEP = Math.PI * 2 / N, HANG = 3, PACE = Math.PI * 2 / 88, BRAKE = 0.035, TAU = Math.PI * 2;
/** Where people sit, seen from the middle of the floor: x, z, which way they face. The door is on the platform side (+z). */
export const SEATS = [[-1.1, -0.42, Math.PI / 2], [1.1, -0.42, -Math.PI / 2], [1.1, 0.42, -Math.PI / 2], [-1.1, 0.42, Math.PI / 2]];
const V = (x, y, z) => new T.Vector3(x, y, z), FLOOR = 0.12, HIP = 0.5;
const SHUT = 840;      // on your watch: when the engine men run

function car() {
  const y = new Yard(), w = 1.55, d = 1.24, top = 2.36;
  y.box('panel', -w, w, 0, FLOOR, -d, d);
  for (const s of [-1, 1]) {
    y.box('panel', s * w - 0.035, s * w + 0.035, 0.05, 0.92, -d, d).box('panel', s * w - 0.035, s * w + 0.035, 2.02, top, -d, d).box('pane', s * w - 0.008, s * w + 0.008, 0.92, 2.02, -d, d);
    y.box('brass', s * w - 0.05, s * w + 0.05, 0.9, 0.945, -d - 0.02, d + 0.02).box('wood', s * (w - 0.42) - 0.2, s * (w - 0.42) + 0.2, 0.5, 0.56, -d + 0.08, d - 0.08).box('velvet', s * (w - 0.42) - 0.2, s * (w - 0.42) + 0.2, 0.56, 0.6, -d + 0.1, d - 0.1).box('velvet', s * (w - 0.1) - 0.03, s * (w - 0.1) + 0.03, 0.66, 1.12, -d + 0.1, d - 0.1);
    for (const z of [-d + 0.3, d - 0.3]) y.rod('brass', V(s * (w - 0.42), FLOOR, z), V(s * (w - 0.42), 0.5, z), 0.022, 8);
    for (const z of [-d, -0.42, 0.42, d]) y.box('panel', s * w - 0.045, s * w + 0.045, 0.05, top, z - 0.05, z + 0.05);
    // The ends: a door in the middle of each, panelled below and glazed above.
    const z = s * d; y.box('panel', -w, w, 0.05, 0.92, z - 0.03, z + 0.03).box('panel', -w, w, 2.02, top, z - 0.03, z + 0.03).box('pane', -w, w, 0.92, 2.02, z - 0.008, z + 0.008).box('brass', -w - 0.03, w + 0.03, 0.9, 0.945, z - 0.045, z + 0.045);
    for (const x of [-w, -0.95, -0.42, 0.42, 0.95, w]) y.box('panel', x - 0.045, x + 0.045, 0.05, top, z - 0.045, z + 0.045);
    y.box('black', -0.3, 0.3, 0.2, 0.24, z - 0.04, z + 0.04).box('black', -0.3, 0.3, 0.78, 0.82, z - 0.04, z + 0.04).rod('brass', V(0.33, 1, z + s * 0.06), V(0.33, 1.24, z + s * 0.06), 0.014, 8);
    // The hanger, up from the roof to the pin.
    for (const x of [-0.5, 0.5]) y.rod('steel', V(x, top + 0.1, s * 0.95), V(0, HANG, s * 0.95), 0.035, 8);
  }
  const hood = new T.Shape(); hood.absarc(0, 0, 4.2, Math.PI / 2 - 0.392, Math.PI / 2 + 0.392, false); hood.closePath(); const g = new T.ExtrudeGeometry(hood, { depth: d * 2 + 0.3, bevelEnabled: false, curveSegments: 24 }); g.translate(0, 0, -d - 0.15); y.put('black', g, new T.Matrix4().makeTranslation(0, top - 3.86, 0));   // a low arched roof
  // Lined inside with varnished boards, which the lamp lights.
  y.box('glow', -w + 0.05, w - 0.05, top - 0.06, top - 0.04, -d + 0.05, d - 0.05); for (const s of [-1, 1]) { y.box('glow', s * (w - 0.05) - 0.006, s * (w - 0.05) + 0.006, FLOOR, 0.9, -d + 0.04, d - 0.04).box('glow', -w + 0.04, w - 0.04, FLOOR, 0.9, s * (d - 0.05) - 0.006, s * (d - 0.05) + 0.006); }
  y.box('black', -w - 0.06, w + 0.06, top - 0.03, top + 0.03, -d - 0.1, d + 0.1).rod('steel', V(0, HANG, -1.75), V(0, HANG, 1.75), 0.075, 12);
  for (const s of [-1, 1]) for (const x of [-1.2, -0.6, 0, 0.6, 1.2]) y.turn('bulb', [[0.001, -0.045], [0.032, -0.02], [0.03, 0.02], [0.001, 0.045]], V(x, top + 0.06, s * (d + 0.12)), 'y', 8);
  y.turn('bulb', [[0.001, -0.11], [0.06, -0.09], [0.085, -0.02], [0.06, 0.06], [0.001, 0.08]], V(0, 2.16, 0), 'y', 16).rod('brass', V(0, 2.22, 0), V(0, top, 0), 0.012, 6); y.turn('lamp', [[0.001, -0.08], [0.055, -0.06], [0.07, 0], [0.001, 0.07]], V(0, 2.18, d + 0.1), 'y', 12);
  return y.group('Wheel car');
}

function rims() {
  const y = new Yard(), O = V(0, 0, 0), at = (a, r, z) => V(Math.cos(a) * r, Math.sin(a) * r, z);
  for (const s of [-1, 1]) {
    const z = s * 1.72; y.ring('steel', R + 0.55, 0.13, V(0, 0, z), 'z', 180); y.ring('steel', R - 2.1, 0.09, V(0, 0, z), 'z', 180); y.ring('brass', 1.5, 0.12, V(0, 0, z), 'z', 48);
    for (let i = 0; i < N * 2; i++) { const a = i * STEP / 2, b = a + STEP / 2; y.rod('steel', at(a, i % 2 ? R + 0.55 : R - 2.1, z), at(b, i % 2 ? R - 2.1 : R + 0.55, z), 0.045, 6); }
    for (let i = 0; i < N; i++) { const a = i * STEP; y.rod('steel', at(a, 1.5, z), at(a + (i % 2 ? 1 : -1) * 0.05, R - 2.1, z), 0.028, 6); }
  }
  for (let i = 0; i < N; i++) { const a = (i + 0.5) * STEP; y.rod('steel', at(a, R - 2.1, -1.72), at(a, R - 2.1, 1.72), 0.05, 6); }
  for (let i = 0; i < N * 4; i++) for (const s of [-1, 1]) y.turn('bulb', [[0.001, -0.075], [0.055, -0.03], [0.055, 0.03], [0.001, 0.075]], at(i * STEP / 4, R + 0.74, s * 1.74), 'y', 6);
  y.rod('steel', V(0, 0, -3.6), V(0, 0, 3.6), 0.42, 28).rod('brass', V(0, 0, -1.95), V(0, 0, 1.95), 0.62, 28); return y.group('Wheel rims');
}

/** Two towers of braced iron legs, the boards you step across, and the steps' rails. */
function towers() {
  const y = new Yard(), [cx, cy, cz] = HUB;
  for (const s of [-1, 1]) {
    const z = cz + s * 3.1, leg = (k, h) => V(cx + k * (8.6 - 7.7 * h / cy), h, z + s * (1.1 - h / cy)), H = [0, 4, 8, 12, 16, 20, 24, cy];
    for (const k of [-1, 1]) { y.rod('steel', leg(k, 0), leg(k, cy), 0.3, 10, 0.2); y.turn('steel', [[0.001, 0], [0.8, 0], [0.8, 0.3], [0.45, 0.5], [0.001, 0.5]], leg(k, 0), 'y', 20); }
    for (let i = 1; i < H.length; i++) { if (i > 1) { y.rod('steel', leg(-1, H[i - 1]), leg(1, H[i]), 0.05, 6).rod('steel', leg(1, H[i - 1]), leg(-1, H[i]), 0.05, 6); } if (i > 1) y.rod('steel', leg(-1, H[i - 1]), leg(1, H[i - 1]), 0.09, 8); }
    y.turn('steel', [[0.001, -0.7], [0.75, -0.7], [0.75, 0.7], [0.001, 0.7]], V(cx, cy, z), 'z', 28);
  }
  y.box('deck', cx - 1.5, cx + 1.5, -0.1, 0.02, -71.72, -69.9);
  for (const x of [cx - 1.5, cx + 1.5]) { for (const z of [-69.95, -71.6]) y.rod('steel', V(x, 0, z), V(x, 1.12, z), 0.035, 8); y.rod('wood', V(x, 1.12, -69.95), V(x, 1.12, -71.6), 0.035, 8); for (const h of [0.4, 0.75]) y.rod('steel', V(x, h, -69.95), V(x, h, -71.6), 0.016, 6); }
  return y.group('Wheel towers');
}

export class Wheel {
  constructor() {
    this.group = new T.Group(); this.group.name = 'The Wheel'; const hub = V(...HUB);
    this.turning = rims(); this.turning.position.copy(hub); this.group.add(this.turning, towers());
    this.cars = car().children.map((m) => { const i = new T.InstancedMesh(m.geometry, m.material, N); i.name = m.name; i.castShadow = m.castShadow; i.receiveShadow = m.receiveShadow; i.frustumCulled = false; if (m.material.transparent) i.renderOrder = 2; this.group.add(i); return i; });
    this.reset();
  }
  reset() { this.a = 0; this.stop = null; this.speed = PACE; this.wanted = 0; this.held = 0; this.halted = false; this.riders = new Map(); this._place(); }

  // ---- the machine
  _angle(i) { return i * STEP + this.a; }
  /** The middle of a car's floor. */
  at(i, out = {}) { const g = this._angle(i); out.x = HUB[0] + Math.cos(g) * R; out.y = HUB[1] - HANG + Math.sin(g) * R; out.z = HUB[2]; return out; }
  /** Which car stands at the platform. */
  get low() { const k = Math.round((-Math.PI / 2 - this.a) / STEP); return ((k % N) + N) % N; }
  /** How far round a car has come since the platform: 0 to 1. */
  round(i) { return (((this._angle(i) + Math.PI / 2) % TAU + TAU) % TAU) / TAU; }
  /** Ask for the next car to stop, and to stand for that long. */
  halt(sec = 6) { if (!this.quiet?.()) this.wanted = Math.max(this.wanted, sec); }
  go() { this.wanted = this.held = 0; }
  _place() {
    const m = this._m ??= new T.Matrix4(), p = {}; for (let i = 0; i < N; i++) { this.at(i, p); m.makeTranslation(p.x, p.y, p.z); for (const c of this.cars) c.setMatrixAt(i, m); } for (const c of this.cars) c.instanceMatrix.needsUpdate = true; this.turning.rotation.z = this.a;
  }
  /** key: a person, or 'you'. */
  board(key, seat, i = this.low) { if (!this.quiet?.()) this.riders.set(key, { car: i, seat, far: 0 }); }
  leave(key) { if (!this.quiet?.()) this.riders.delete(key); }
  /** Any of the players, in that car. */
  players(i) { return this.with(i).filter((k) => /^(you|p\d)$/.test(k)); }
  /** What this page calls somebody a match calls p3. */
  whose(k) { return k === this.me?.() ? 'you' : k; }
  with(i) { return [...this.riders].filter(([, r]) => r.car === i).map(([k]) => k); }
  seat(key, out = {}) { const r = this.riders.get(key), s = SEATS[r.seat]; this.at(r.car, out); out.x += s[0]; out.y += FLOOR; out.z += s[1]; out.h = s[2]; return out; }
  _off() { this.halted = false; this.wanted = 0; for (const r of this.riders.values()) if (r.home) { r.home = false; r.far = 0; r.turns = (r.turns || 0) + 1; } }
  _stopped(held) { this.stop = null; this.speed = 0; this.halted = true; this.held = held; for (const r of this.riders.values()) if (r.far && r.car === this.low) r.home = true; }
  /** As the page that works the engine has it, age seconds ago. Small differences are made up on the way round. */
  take(d, age, name) {
    const turn = ((d.a + (d.on ? 0 : d.s * age) - this.a + Math.PI) % TAU + TAU) % TAU - Math.PI, near = Math.abs(turn) < 0.05 && !d.on; this.a = d.a + (d.on ? 0 : d.s * age) - (near ? turn : 0); this.fix = near ? turn : 0;
    if (d.on && !this.halted) this._stopped(d.h - age); else if (!d.on && this.halted) this._off(); this.stop = d.stop; this.wanted = d.w; this.speed = d.s; this.held = d.on ? d.h - age : d.h;
    const me = this.riders.get('you'); this.riders = new Map(d.r.map(([k, car, seat, far, home, turns]) => [name(k), { car, seat, far, home: !!home, turns }]).filter(([k]) => k !== 'you')); if (me) this.riders.set('you', me);
  }
  /** One of the other players is sitting in a car: exactly in it, not where it was a moment ago. */
  carry(n, key) { if (!this.riders.has(key)) return; const q = this.seat(key, this._c ??= {}); n.pos.set(q.x, q.y, q.z); n.facing = n.model.rotation.y = q.h; n.huntSpeed = 0; n.seated = true; n.seatHipFixed = 0.6; if (n.bt29) { n.bt29.seatStyle = 'SitRest'; n.bt29.seatHip = 0.6; } }
  step(dt) {
    if (this.fix) { const k = this.fix * Math.min(1, dt * 2.5); this.a += k; this.fix -= k; }
    if (this.halted) { if ((this.held -= dt) <= 0) this._off(); }
    else {
      for (const r of this.riders.values()) { const f = this.round(r.car); if (f > 0.4 && f < 0.9) r.far = 1; if (r.far && !r.home && f > 1 - 1.3 / N) this.halt(7); }
      if (this.wanted) this.stop ??= Math.ceil(this.a / STEP + 0.45) * STEP;   // the first car it can still pull up for
      const next = this.stop, gap = next == null ? Infinity : next - this.a;
      this.speed = Math.min(PACE, this.speed + BRAKE * dt, this.wanted ? Math.sqrt(2 * BRAKE * Math.max(gap, 0)) + 0.0015 : PACE);
      const d = this.speed * dt; if (this.wanted && gap - d < 0.0008) { this.a = next % TAU; this._stopped(this.wanted); } else this.a += d;
    }
    this._place();
  }
}

/** You, going round. You sit where a passenger sits and look where you like; nobody can reach you, and you come down where you got on. */
export function installRide({ living: L, shipLoader: s, player: p, hud }) {
  const W = L.wheel = new Wheel(), at = {}, on = () => W.riders.has('you') && L.mode === 'live'; let waiting = 0;
  const near = () => p.currentDeck === 'Fair' && Math.hypot(p.position.x - HUB[0], p.position.z + 68.6) < 2.7, open = () => (L.run.fairSec || 0) < SHUT;
  const place = () => { const q = W.seat('you', at); p.position.set(q.x, q.y + HIP - 0.42, q.z); p.velocity?.set?.(0, 0, 0); p.speed = 0; p.isRunning = false; };
  const get = () => { const i = W.low, taken = W.with(i).map((k) => W.riders.get(k).seat), seat = [3, 0, 2, 1].find((k) => !taken.includes(k)); if (seat == null) { hud.showToast('That car is full · Wait for the next one'); return; } W.board('you', seat, i); W.ask?.('f.board', { seat, car: i }); waiting = 0; L.tools?.reset?.(); p.isSeated = true; place(); L.tpCam.yaw = Math.atan2(-0.55 * Math.sign(SEATS[seat][2]), -0.83); L.tpCam.pitch = 0; W.held = Math.min(W.held, 2.4); L.audio?.playDoor?.(true); hud.showToast(taken.length ? 'Nobody looks pleased to see you' : 'Once round · Nobody can reach you up here'); };
  W.turnedOut = (seat) => { const r = W.riders.get('you'); if (!r) return; if (seat >= 0) r.seat = seat; else { off(); hud.showToast('That car is full · Wait for the next one'); } };   // somebody else sat down first
  const off = () => { W.leave('you'); W.ask?.('f.leave', {}); p.isSeated = false; p.root.visible = true; p.teleport(HUB[0], 0, -68.4, 0, 'Fair'); L.tpCam.snapTo(p.position, Math.PI); };
  const pre = L.oneGlass.pre.bind(L.oneGlass); L.oneGlass.pre = (dt) => { if (!on()) return pre(dt); place(); return true; };
  const cam = L.tpCam, turn = cam.update.bind(cam); cam.update = (dt, who, keys) => {
    turn(dt, who, keys); if (!on()) return; const q = W.seat('you', at), c = L.camera, cp = Math.cos(cam.pitch); c.position.set(q.x, q.y + 1.22, q.z); c.lookAt(q.x - Math.sin(cam.yaw) * cp, q.y + 1.22 - Math.sin(cam.pitch), q.z - Math.cos(cam.yaw) * cp); p.root.visible = false;
  };
  const key = L.handleKeyDown.bind(L), PASS = ['Escape', 'KeyM', 'KeyJ', 'Tab', 'KeyF', 'KeyP']; L.handleKeyDown = (e) => { if (!on() || PASS.includes(e.code)) return key(e); if (e.code === 'KeyE' && W.halted && W.round(W.riders.get('you').car) < 0.01) off(); e.preventDefault?.(); return true; };
  const offers = s.ground.offers, take = s.ground.take;
  s.ground.offers = (q, consider) => { offers(q, consider); if (on() || !near()) return; const d = Math.hypot(q.position.x - HUB[0], q.position.z + 68.6); consider({ kind: 'ride', ride: { wheel: true }, label: !open() ? 'The engine men have run · The Wheel is finished' : waiting ? 'A car is coming down' : W.halted && W.with(W.low).length ? 'Get in with them' : 'Ride the Wheel · Once round' }, d, [HUB[0], 1.2, -69.6]); };
  s.ground.take = (q) => { if (!q.wheel) return take(q); if (!open() || L.heat?.chase) { hud.showToast(open() ? 'Nobody will hold a car for you with the Guard behind you' : 'There is nobody left to work it'); return { ok: false }; } if (W.halted && W.held > 0.4) get(); else { waiting = 14; W.halt(6); W.ask?.('f.halt', { s: 6 }); } return { ok: true }; };
  const reset = () => {  W.reset(); waiting = 0; p.isSeated = false; };
  return { reset, off, on, step(dt) {
    W.step(dt); if (waiting > 0) { waiting -= dt; if (!near()) waiting = 0; else if (W.halted) get(); }
    if (!on()) return; if (L.interaction) L.interaction.nearestPrompt = null; const r = W.riders.get('you'); if (r.home) off(); else if (L.takedown?.dead || L.takedown?.brig?.inside || L.match?.on && L.match.pvp.dying) { W.leave('you'); W.ask?.('f.leave', {}); p.isSeated = false; p.root.visible = true; }
  } };
}
