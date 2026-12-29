import { THREE as T } from './three.js?v=20261223-wheel1';
import { mats, Yard } from './FairRides.js?v=20261223-wheel1';
import { keyFor } from './Keys.js?v=20261223-wheel1';
import { pistolOf } from './Pistol.js?v=20261223-wheel1';

/**
 * The shooting stall on the Midway: a striped booth with tin ducks going by on a chain and a row of clay pipes. Ten dollars, six shots
 * from the stall's own pistol, and five of them have to count. It is a parlour gun, so nobody looks round. Anybody can stand and play it.
 */
export const STALL = { x: -214, z: -54, w: 3.2, d: 3.2 };
const FRONT = [STALL.x, -51.55], STAKE = 10, SHOTS = 6, NEED = 5, PRIZE = 60, PINK = 'WEAPON_FILIGREE_REVOLVER';
const V = (x, y, z) => new T.Vector3(x, y, z), at = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z);
const RUN = 2.84, DUCKS = 7, PACE = 0.42, DUCK = [1.66, -55.02], PIPE = [1.24, -54.94], PIPES = [-1.05, -0.52, 0, 0.52, 1.05];

function paints() {
  const m = mats(); if (m.red) return m; const p = (name, color, roughness, more = {}) => { const q = new T.MeshStandardMaterial({ color, roughness, metalness: 0, envMapIntensity: 0.8, ...more }); q.name = name; return q; };
  Object.assign(m, { red: p('stall red', 0x6f1e19, 0.62), cream: p('stall cream', 0xcfc3a3, 0.7), back: p('stall green', 0x3f5f4b, 0.75), sea: p('painted water', 0x35606b, 0.6), clothR: p('awning red', 0x7c2620, 0.92, { side: T.DoubleSide }), clothC: p('awning cream', 0xd0c6aa, 0.92, { side: T.DoubleSide }), tin: p('painted tin', 0xc9a447, 0.42), beak: p('painted beak', 0xa8481f, 0.45), clay: p('clay pipe', 0xd9d2c0, 0.8) }); return m;
}
/** What it says over the front, in gilt on green, painted by hand. */
function sign() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 148; const g = c.getContext('2d'); g.fillStyle = '#1b2f26'; g.fillRect(0, 0, 1024, 148); g.strokeStyle = '#a88443'; g.lineWidth = 5; g.strokeRect(12, 12, 1000, 124); g.lineWidth = 1.5; g.strokeRect(22, 22, 980, 104);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 74px Georgia, serif'; g.lineJoin = 'round'; g.fillStyle = '#0d1713'; g.fillText('SHOOTING  GALLERY', 515, 81, 900); g.fillStyle = '#d3b167'; g.fillText('SHOOTING  GALLERY', 511, 77, 900); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.MeshStandardMaterial({ map: t, roughness: 0.55, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.16 }); m.name = 'stall sign'; return m;
}
function duck() {
  const s = new T.Shape(); s.moveTo(-0.085, 0); s.lineTo(0.06, 0); s.quadraticCurveTo(0.098, 0.022, 0.09, 0.055); s.quadraticCurveTo(0.083, 0.078, 0.092, 0.09); s.absarc(0.074, 0.111, 0.027, -0.8, Math.PI * 1.05, false); s.quadraticCurveTo(0.044, 0.085, 0.03, 0.074); s.quadraticCurveTo(-0.02, 0.07, -0.05, 0.076); s.quadraticCurveTo(-0.09, 0.082, -0.118, 0.1); s.quadraticCurveTo(-0.115, 0.04, -0.085, 0);
  const g = new T.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2, curveSegments: 14 }); g.translate(0, 0.02, -0.003);
  const y = new Yard().put('tin', g), b = new T.Shape(); b.moveTo(0.096, 0.139); b.quadraticCurveTo(0.118, 0.136, 0.13, 0.124); b.quadraticCurveTo(0.112, 0.12, 0.099, 0.121); const k = new T.ExtrudeGeometry(b, { depth: 0.008, bevelEnabled: false }); k.translate(0, 0, -0.004); y.put('beak', k);
  const w = new T.Shape(); w.moveTo(-0.055, 0.066); w.quadraticCurveTo(0.03, 0.072, 0.036, 0.05); w.quadraticCurveTo(0.01, 0.03, -0.055, 0.066); const q = new T.ExtrudeGeometry(w, { depth: 0.003, bevelEnabled: false }); q.translate(0, 0.004, 0.008); y.put('beak', q);
  y.put('black', new T.CylinderGeometry(0.0045, 0.0045, 0.004, 10).rotateX(Math.PI / 2), at(0.08, 0.137, 0.009)); y.box('black', -0.008, 0.008, -0.03, 0.022, -0.004, 0.004); return y.group('Tin duck');
}
const pipe = () => new Yard().turn('clay', [[0.001, 0.012], [0.014, 0.01], [0.021, 0.026], [0.024, 0.05], [0.021, 0.075], [0.0175, 0.075], [0.019, 0.05], [0.012, 0.028], [0.001, 0.026]], V(0, 0, 0), 'y', 22).put('clay', new T.TubeGeometry(new T.QuadraticBezierCurve3(V(-0.008, 0.014, 0), V(-0.05, 0.004, 0), V(-0.105, 0.022, 0)), 14, 0.0052, 8)).box('gun', -0.004, 0.004, -0.03, 0.013, -0.004, 0.004).group('Clay pipe');

let S = null;
export function stall() {
  paints(); const { x, z, w, d } = STALL, y = new Yard(), g = new T.Group(), h = w / 2, f = z + d / 2, b = z - d / 2; g.name = 'Shooting stall';
  y.box('deck', x - h, x + h, 0, 0.06, b, f - 0.1);
  // Counter: a broad board on a striped front.
  y.box('wood', x - h - 0.04, x + h + 0.04, 0.94, 0.985, f - 0.46, f + 0.03).box('wood', x - h, x + h, 0.06, 0.16, f - 0.13, f - 0.02).box('wood', x - h, x + h, 0.86, 0.94, f - 0.13, f - 0.02); for (let i = 0; i < 16; i++) { const a = x - h + i * w / 16; y.box(i % 2 ? 'cream' : 'red', a + 0.004, a + w / 16 - 0.004, 0.16, 0.86, f - 0.11, f - 0.04 + (i % 2) * 0.006); }
  // Boarded sides and back.
  const planks = (n, put) => { for (let i = 0; i < n; i++) put(i / n, (i + 1) / n, i); };
  for (const s of [-1, 1]) { const q = x + s * h; planks(16, (a, c) => y.box('back', q - 0.02, q + 0.02, 0.06, 2.62, b + a * (d - 0.55) + 0.003, b + c * (d - 0.55) - 0.003)); y.box('wood', q - 0.03, q + 0.03, 0.94, 1.0, b, f - 0.5).turn('red', [[0.001, 0], [0.07, 0], [0.07, 0.1], [0.045, 0.13], [0.045, 0.9], [0.065, 0.94], [0.065, 1.02], [0.042, 1.06], [0.036, 2.2], [0.06, 2.26], [0.06, 2.34], [0.001, 2.34]], V(q, 0, f - 0.06), 'y', 24).turn('brass', [[0.047, -0.012], [0.054, 0], [0.047, 0.012]], V(q, 1.3, f - 0.06), 'y', 24).turn('brass', [[0.045, -0.012], [0.052, 0], [0.045, 0.012]], V(q, 1.9, f - 0.06), 'y', 24); }
  y.box('black', x - h - 0.03, x + h + 0.03, 0.06, 2.6, b - 0.035, b - 0.022); for (const s of [-1, 1]) y.box('black', s > 0 ? x + h + 0.022 : x - h - 0.035, s > 0 ? x + h + 0.035 : x - h - 0.022, 0.06, 2.6, b, f - 0.55);
  planks(20, (a, c) => y.box('back', x - h + a * w + 0.003, x - h + c * w - 0.003, 0.06, 2.62, b - 0.02, b + 0.02));
  // The pipes' shelf, the ducks' chain, and the painted water they swim behind.
  y.box('wood', x - h + 0.04, x + h - 0.04, PIPE[0] - 0.05, PIPE[0] - 0.025, PIPE[1] - 0.05, PIPE[1] + 0.05).box('red', x - h + 0.04, x + h - 0.04, PIPE[0] - 0.13, PIPE[0] - 0.05, PIPE[1] + 0.03, PIPE[1] + 0.045); y.rod('gun', V(x - h + 0.02, DUCK[0] - 0.02, DUCK[1]), V(x + h - 0.02, DUCK[0] - 0.02, DUCK[1]), 0.007, 8);
  for (const s of [-1, 1]) y.box('red', x + s * (h - 0.09) - 0.09, x + s * (h - 0.09) + 0.09, DUCK[0] - 0.17, DUCK[0] + 0.24, DUCK[1] + 0.03, DUCK[1] + 0.05);
  { const s = new T.Shape(), n = 14, L = w - 0.12; s.moveTo(-L / 2, -0.13); s.lineTo(L / 2, -0.13); s.lineTo(L / 2, -0.01); for (let i = n; i > 0; i--) { const a = -L / 2 + L * i / n, c = a - L / n; s.quadraticCurveTo((a + c) / 2 + 0.03, 0.045, (a + c) / 2 - 0.05, 0.022); s.quadraticCurveTo(c + 0.03, -0.012, c, -0.01); } const e = new T.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false, curveSegments: 6 }); y.put('sea', e, at(x, DUCK[0] - 0.005, DUCK[1] + 0.028)); }
  // The awning: broad stripes with a belly in the cloth, and a scalloped edge.
  const N = 16, back = [2.72, b + 0.5], lip = [2.3, f + 0.62]; for (let i = 0; i < N; i++) { const a = x - h - 0.12 + i * (w + 0.24) / N, k = (w + 0.24) / N, p = new T.PlaneGeometry(k, 1, 2, 12), q = p.attributes.position; for (let j = 0; j < q.count; j++) { const u = 0.5 - q.getY(j); q.setXYZ(j, a + k / 2 + q.getX(j), back[0] + (lip[0] - back[0]) * u - 0.07 * Math.sin(Math.PI * u), back[1] + (lip[1] - back[1]) * u); } p.computeVertexNormals(); const c = i % 2 ? 'clothC' : 'clothR'; y.put(c, p); const s = new T.Shape(); s.moveTo(-k / 2, 0); s.lineTo(k / 2, 0); s.lineTo(k / 2, -0.13); s.absellipse(0, -0.13, k / 2, 0.07, 0, Math.PI, true); s.lineTo(-k / 2, 0); y.put(c, new T.ShapeGeometry(s, 10), at(a + k / 2, lip[0], lip[1])); }
  y.rod('wood', V(x - h - 0.12, lip[0], lip[1] - 0.012), V(x + h + 0.12, lip[0], lip[1] - 0.012), 0.02, 10).rod('wood', V(x - h - 0.05, 2.7, b + 0.5), V(x + h + 0.05, 2.7, b + 0.5), 0.025, 10); for (const s of [-1, 1]) y.rod('gun', V(x + s * h, 2.02, f - 0.06), V(x + s * (h + 0.1), lip[0], lip[1] - 0.02), 0.013, 8); y.box('back', x - h, x + h, 2.62, 2.66, b, b + 0.5);
  for (let i = 0; i < 9; i++) y.turn('brass', [[0.001, 0], [0.012, 0], [0.012, -0.03], [0.001, -0.03]], V(x - h + 0.1 + i * (w - 0.2) / 8, 2.22, b + 0.62), 'y', 10).turn('bulb', [[0.001, -0.1], [0.02, -0.09], [0.027, -0.065], [0.012, -0.03], [0.001, -0.03]], V(x - h + 0.1 + i * (w - 0.2) / 8, 2.22, b + 0.62), 'y', 14); y.box('wood', x - h, x + h, 2.22, 2.25, b + 0.6, b + 0.64);
  // The board over the front, on two irons. Prizes along the sides, and two pistols laid out on a cloth.
  y.box('wood', x - 1.42, x + 1.42, 2.5, 2.93, f + 0.03, f + 0.06); for (const s of [-1, 1]) y.rod('gun', V(x + s * 1.2, 2.5, f + 0.03), V(x + s * 1.2, 2.32, f - 0.05), 0.014, 8); const board = new T.Mesh(new T.PlaneGeometry(2.76, 0.4), sign()); board.position.set(x, 2.715, f + 0.0615); g.add(board);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const px = x + s * (h - 0.13), pz = b + 0.75 + i * 0.44; y.box('wood', px - 0.12, px + 0.12, 1.5, 1.52, pz - 0.21, pz + 0.21); if ((i + (s > 0)) % 2) y.turn('china', [[0.001, 0], [0.045, 0], [0.05, 0.012], [0.082, 0.06], [0.078, 0.11], [0.04, 0.15], [0.034, 0.19], [0.05, 0.215], [0.044, 0.215], [0.028, 0.19], [0.001, 0.18]], V(px, 1.52, pz), 'y', 28); else y.turn('wood', [[0.001, 0], [0.075, 0], [0.075, 0.016], [0.05, 0.03], [0.001, 0.03]], V(px, 1.52, pz), 'y', 24).turn('brass', [[0.001, 0.03], [0.055, 0.03], [0.062, 0.06], [0.055, 0.15], [0.03, 0.185], [0.012, 0.2], [0.012, 0.215], [0.001, 0.215]], V(px, 1.52, pz), 'y', 24).turn('cream', [[0.001, 0], [0.04, 0], [0.04, 0.004], [0.001, 0.004]], V(px - s * 0.062, 1.62, pz), 'x', 24); }
  y.box('red', x + 0.55, x + 1.15, 0.985, 0.989, f - 0.4, f - 0.06); g.add(y.group('Shooting stall'));
  const A = duck(), ducks = Array.from({ length: DUCKS }, () => { const o = A.clone(); g.add(o); return o; }), P = pipe(), pipes = PIPES.map((q) => { const o = P.clone(); o.position.set(x + q, PIPE[0], PIPE[1]); g.add(o); return o; });
  for (const o of [...ducks, ...pipes]) o.userData = { down: 0, bits: [] }; S = { g, ducks, pipes, at: 0 }; move(0); return g;
}
function move(dt) {
  if (!S) return; S.at = (S.at + PACE * dt) % RUN;
  S.ducks.forEach((o, i) => { const u = (S.at + i * RUN / DUCKS) % RUN, k = o.userData; if (k.down > 0 && u < 0.03) k.down = 0; k.lie = Math.min(1, Math.max(0, (k.lie || 0) + (k.down ? 7 : -7) * dt)); o.position.set(STALL.x - RUN / 2 + u, DUCK[0], DUCK[1]); o.rotation.x = -1.5 * k.lie * (2 - k.lie); o.visible = u > 0.02 && u < RUN - 0.02; });
}

export function installStall({ living: L, shipLoader: s, player: p, hud }) {
  let on = false, shots = 0, hits = 0, cool = 0, end = 0, drift = 0, kick = 0, fov = 0; const cam = L.tpCam, chips = [], away = V(0, 0, 0), eye = V(0, 0, 0), dir = V(0, 0, 0);
  const css = document.createElement('style'); css.textContent = '#stall{position:fixed;left:50%;bottom:13vh;transform:translateX(-50%);z-index:30;pointer-events:none;padding:9px 18px;text-align:center;border-radius:9px;background:linear-gradient(180deg,rgba(20,29,34,.86),rgba(9,14,18,.9));border:1px solid rgba(222,190,122,.52);color:#f7f3e9;font:500 14px/1.5 "Segoe UI",system-ui,sans-serif}#stall b{color:#e8c67c;letter-spacing:.06em}#stall i{display:inline-block;width:9px;height:9px;margin:0 3px;border-radius:50%;border:1px solid #e8c67c}#stall i.hit{background:#e8c67c}#stall i.miss{border-color:#8a8576;background:#4a4840}#stall kbd{font:700 12px/20px "Segoe UI",sans-serif;padding:0 7px;border-radius:4px;color:#17130b;background:#e8c67c}#stallSight{position:fixed;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border:1.5px solid #f3dfae;border-radius:50%;z-index:29;pointer-events:none;box-shadow:0 0 3px #000}#stallSight:after{content:"";position:absolute;left:50%;top:50%;width:3px;height:3px;margin:-1.5px;border-radius:50%;background:#f3dfae}body.at-stall #mingleTip,body.at-stall #lsActionPrompt,body.at-stall #arPrompt,body.at-stall #evPrompt,body.at-stall #arms,body.at-stall #glWho{visibility:hidden}#stall[hidden],#stallSight[hidden]{display:none}'; document.head.append(css);
  const ui = Object.assign(document.createElement('div'), { id: 'stall', hidden: true }), sight = Object.assign(document.createElement('div'), { id: 'stallSight', hidden: true }); document.body.append(ui, sight); let mark = [];
  const draw = () => { ui.innerHTML = '<b>FIVE OUT OF SIX WINS</b><br>' + Array.from({ length: SHOTS }, (_, i) => '<i class="' + (mark[i] ?? '') + '"></i>').join('') + '<br><kbd>' + keyFor('GunFire') + '</kbd> Shoot &nbsp; <kbd>' + keyFor('KeyE') + '</kbd> Step away'; };
  const near = () => p.currentDeck === 'Fair' && Math.hypot(p.position.x - FRONT[0], p.position.z - FRONT[1]) < 1.9 && s.district === 'fair', shut = () => (L.run.fairSec || 0) >= 480;
  const V0 = () => L.run.stall ??= { won: false, best: 0, goes: 0 };
  function start() {
    if (L.run.haul < STAKE) return hud.showToast('Ten dollars a go · You have not got it'); if (L.heat.chase) return hud.showToast('Not with the Guard behind you');
    L._awardHaul(-STAKE, '−$10 · Six shots'); V0().goes++; on = true; shots = hits = 0; end = 0; cool = 0.5; mark = []; for (const o of S.pipes) { o.visible = true; o.userData.down = 0; } document.body.classList.add('at-stall'); p.teleport(FRONT[0] - 0.1, 0, FRONT[1], Math.PI, 'Fair'); cam.yaw = 0; cam.pitch = 0.04; L.tools?.reset?.(); ui.hidden = sight.hidden = false; fov = L.camera.fov; draw(); L.audio?.playCardSnap?.();
  }
  function stop() { if (!on) return; on = false; document.body.classList.remove('at-stall'); ui.hidden = sight.hidden = true; const A = p.anim?.bt29; if (A?.pistol) { A.pistol.aim(0, 0); A.pistol.hold(L.gun.id); } L.camera.fov = fov; L.camera.updateProjectionMatrix(); cam.yaw = 0; cam.snapTo?.(p.position, 0); }
  function result() {
    const v = V0(); v.best = Math.max(v.best, hits); if (hits >= NEED) { const first = !v.won; v.won = true; L._awardHaul(first ? PRIZE : STAKE, '+$' + (first ? PRIZE : STAKE) + ' · The shooting stall'); L.audio?.playChipClink?.(); hud.showToast(hits === SHOTS ? 'Six out of six · He counts it out very slowly' : 'Five out of six · He pays, and does not enjoy it'); }
    else hud.showToast(hits + ' out of six · You need five'); stop();
  }
  /** What the ring is on. */
  function aimed() { const hit = (o, y, r, k) => { const t = (o.position.z - eye.z) / dir.z, dx = eye.x + dir.x * t - o.position.x, dy = eye.y + dir.y * t - o.position.y - y; return Math.hypot(dx * k, dy) < r; }; return S.ducks.find((o) => o.visible && !o.userData.down && hit(o, 0.075, 0.088, 0.85)) || S.pipes.find((o) => o.visible && hit(o, 0.045, 0.052, 1)) || null; }
  function shoot() {
    if (cool > 0 || end || shots >= SHOTS) return; cool = 0.62; kick = 0.24; const o = aimed(); mark[shots++] = o ? 'hit' : 'miss'; L.audio?.playCardSnap?.(); const A = p.anim?.bt29?.pistol; if (A?.gun?.flash) { A.gun.flash.visible = true; setTimeout(() => { A.gun.flash.visible = false; }, 45); }
    if (o) { hits++; if (S.ducks.includes(o)) { o.userData.down = 1; L.audio?.playChipClink?.(); } else { o.visible = false; shatter(o.position); setTimeout(() => L.audio?.playCardSnap?.(), 60); } } draw(); if (shots === SHOTS) end = 1.1;
  }
  const shard = [new T.SphereGeometry(0.02, 9, 7, 0, 1.7, 0.9, 1.1), new T.SphereGeometry(0.02, 9, 7, 0, 1.1, 0.6, 1.4), new T.CylinderGeometry(0.0052, 0.0052, 0.034, 8)];
  function shatter(q) { const m = mats().clay; m.side = T.DoubleSide; for (let i = 0; i < 7; i++) { const o = new T.Mesh(shard[i % 3], m); o.position.set(q.x + (i % 3 - 1) * 0.016, q.y + 0.045, q.z); o.userData = { v: V((i * 37 % 11 - 5) * 0.09, 0.5 + i * 0.09, 0.2 + (i % 4) * 0.14), t: 0 }; S.g.add(o); chips.push(o); } }

  const pre = L.oneGlass.pre.bind(L.oneGlass); L.oneGlass.pre = (dt) => { if (!on) return pre(dt); p.velocity?.set?.(0, 0, 0); p.speed = 0; p.isRunning = false; p.facing = p.modelSlot.rotation.y = Math.PI; p.anim?.update?.(dt, 0, false, false, 0); return true; };
  const turn = cam.update.bind(cam); cam.update = (dt, who, keys) => {
    turn(dt, who, keys); if (!on) return; drift += dt; cam.yaw = Math.max(-0.34, Math.min(0.34, Math.atan2(Math.sin(cam.yaw), Math.cos(cam.yaw)))); cam.pitch = Math.max(-0.2, Math.min(0.26, cam.pitch)); kick *= Math.exp(-9 * dt);
    const c = L.camera, a = cam.yaw + 0.0062 * Math.sin(drift * 0.9) + 0.004 * Math.sin(drift * 2.3), b = cam.pitch + 0.0052 * Math.sin(drift * 1.3 + 1) - kick * 0.1, cp = Math.cos(b), sa = Math.sin(a), ca = Math.cos(a); c.position.set(p.position.x + 0.56 * ca + sa, 1.66, p.position.z - 0.56 * sa + ca); dir.set(-Math.sin(a) * cp, -Math.sin(b), -Math.cos(a) * cp); eye.copy(c.position); c.lookAt(away.copy(eye).add(dir)); if (Math.abs(c.fov - 38) > 0.02) { c.fov = 38; c.updateProjectionMatrix(); }
  };
  const gunCam = L.gun.camera.bind(L.gun); L.gun.camera = (c) => {
    if (!on) return gunCam(c); const A = p.anim?.bt29; if (!A) return; const t = (DUCK[1] - eye.z) / dir.z, x = eye.x + dir.x * t, y = eye.y + dir.y * t, dx = x - p.position.x, dz = DUCK[1] - p.position.z; p.facing = p.modelSlot.rotation.y = Math.atan2(dx, dz); pistolOf(A).hold(PINK); A.pistol.aim(1, Math.atan2(y - 1.42, Math.hypot(dx, dz)) + kick);
  };
  const key = L.handleKeyDown.bind(L); L.handleKeyDown = (e) => { if (!on) return key(e); if (['KeyM', 'KeyP'].includes(e.code)) return key(e); if (!e.repeat) { if (e.code === 'GunFire') shoot(); else if (e.code === 'KeyE' || e.code === 'Escape') { if (shots < SHOTS) hud.showToast('You put the pistol down'); stop(); } } e.preventDefault?.(); return true; };
  const offers = s.ground.offers, take = s.ground.take;
  s.ground.offers = (q, consider) => { offers(q, consider); if (on || !S || !near()) return; consider({ kind: 'ride', ride: { stall: true }, label: shut() ? 'The stall man has run' : V0().won ? 'Shoot again, for the love of it · $10' : 'Six shots · $10 · Five wins' }, Math.hypot(q.position.x - FRONT[0], q.position.z - FRONT[1]), [STALL.x, 1.3, FRONT[1] - 0.6]); };
  s.ground.take = (q) => { if (!q.stall) return take(q); if (shut()) { hud.showToast('There is nobody left to pay you'); return { ok: false }; } start(); return { ok: true }; };
  const lamp = ['Fair.scenery', [STALL.x, 2.1, STALL.z + 0.2], [1, 0.78, 0.5], 26, 7]; s.fairLamps.fair.push(lamp);
  return { on: () => on, aimed, get group() { return S.g; }, get state() { return { on, shots, hits, mark, ...V0() }; }, reset: stop, step(dt) {
    lamp.out = !!s.powerOff;
    if (S && s.district === 'fair') { const vis = Math.hypot(p.position.x - STALL.x, p.position.z - STALL.z) < 60; if (vis && !s.powerOff) move(dt); }
    for (let i = chips.length - 1; i >= 0; i--) { const o = chips[i], k = o.userData; k.t += dt; k.v.y -= 6 * dt; o.position.addScaledVector(k.v, dt); o.rotation.x += 9 * dt; o.rotation.z += 7 * dt; if (k.t > 0.9) { o.removeFromParent(); chips.splice(i, 1); } }
    if (!on) return; cool -= dt; if (L.interaction) L.interaction.nearestPrompt = null; if (L.heat.chase && !L.heat.chase.searching || L.takedown?.busy || L.takedown?.dead || L.mode !== 'live' || shut()) return stop(); if (end && (end -= dt) <= 0) result();
  } };
}
