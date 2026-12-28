// Borrowed Time · the ship going down while you play.
//
// Before, nothing happened to the playing ground until 12:35: the ship only listed in the last half
// minute, and then the camera was carried with the hull, so indoors the floor still looked level.
// Now, from the 12:05 alarm:
//  - the bow goes down and she lists to starboard, a little more every minute, and settles in the sea;
//  - the camera follows the hull only partly, so the floors and corridors visibly slope on screen;
//  - walking downhill (forward, to starboard) is faster than uphill, and standing still you creep;
//  - the bottom decks flood in order (Lower, F, E, then D from 12:28). The water comes in at the bow and its
//    edge creeps aft along the floor, deeper behind it, because the bow is lower. Wading slows you, and water
//    over your head ends the voyage below decks;
//  - the hull groans, the camera shudders and the lights dip every few seconds;
//  - now and then she lurches: the floor kicks over, crockery smashes, people stagger and you are shoved.
// The ship and everyone on it are simulated in ship space as before: only the render and the player's
// slope change. LastWatch's final plunge uses the same tilt, so there is no jump at 12:35.
import { THREE as T } from './three.js?v=20261223-wheel1';
import { smash } from './ShipSound.js?v=20261223-wheel1';

const clamp = x => Math.max(0, Math.min(1, x)), smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
// Clock seconds (0 = 11:40, 150 = 12:05 alarm, 360 = 12:40).
// Each deck: when the water shows at its bow, and when its edge reaches the stern.
export const FLOOD = { Lower: [150, 215], F: [195, 255], E: [245, 305], D: [288, 350] };
const FLOOD_DEPTH = 2.6, FOLLOW = 0.2, BOW = -56, LENGTH = 112, RISE = 0.036;   // m of depth per m behind the edge

export function tiltAt(t) {
  const pre = smooth((t - 150) / 180), u = smooth((t - 330) / 30);
  return { pitch: -0.06 * pre - 0.072 * u, roll: -0.045 * pre - 0.033 * u, y: -2.5 * pre - 15.5 * u, u };
}
// Where the edge of the water is on a deck (z; the bow is negative), or null while it is dry.
export function floodEdge(deck, t) {
  const f = FLOOD[deck];
  return f && t >= f[0] ? BOW + LENGTH * (t - f[0]) / (f[1] - f[0]) : null;
}
const level = (edge, z) => Math.min(FLOOD_DEPTH, (edge - z) * RISE);
export function floodDepth(deck, t, z = 0) {
  const e = floodEdge(deck, t);
  return e == null ? 0 : Math.max(0, level(e, z));
}
// Clock second at which the water is this deep at z, or null on a deck that stays dry.
export function wetAt(deck, z, depth = 0) {
  const f = FLOOD[deck];
  return f ? f[0] + (z + depth / RISE - BOW) / LENGTH * (f[1] - f[0]) : null;
}

export function createTilt({ shipLoader, camera, renderer, audio, npcs }) {
  const root = shipLoader.shipRoot, saved = { p: new T.Vector3(), q: new T.Quaternion() };
  const upright = new T.Quaternion(), follow = new T.Quaternion();
  let applied = false, nextLurch = 0, lurch = null, lurches = 0, nextGroan = 0, shake = 0, flicker = 0, baseExposure = null, elapsed = 0;
  const water = {};
  const mat = new T.MeshStandardMaterial({ color: 0x0b2a36, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.86, depthWrite: true, side: T.DoubleSide });
  // Camera under the surface: everything goes dark green and soft.
  const murk = document.createElement('div');
  murk.id = 'underwater';
  murk.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity .25s;backdrop-filter:blur(3px);background:radial-gradient(ellipse at 50% 20%,rgba(20,84,92,.62),rgba(3,22,32,.93))';
  murk.style.setProperty('visibility', 'visible', 'important');   // the final scene hides everything else on the page
  document.getElementById('viewport')?.after(murk);
  let under = false;
  function submerge(t) {   // camera still in ship space here
    let deep = false;
    for (const [deck, m] of Object.entries(water)) {
      if (m.userData.sheet) { if (camera.position.y < m.position.y - 0.02 && camera.position.y > m.position.y - 4) deep = true; continue; }
      const e = m.visible ? floodEdge(deck, t) : null, floor = shipLoader.getDeckFloor(deck), y = camera.position.y;
      if (e != null && y > floor - 0.2 && y < floor + 3.4 && y < m.position.y + level(e, camera.position.z) - 0.02) deep = true;
    }
    if (deep !== under) { under = deep; murk.style.opacity = deep ? '1' : '0'; }
  }
  for (const deck of Object.keys(FLOOD)) {
    const m = new T.Mesh(new T.PlaneGeometry(22.6, 108, 1, 54).rotateX(-Math.PI / 2), mat);
    m.position.set(0, shipLoader.getDeckFloor(deck), -2); m.visible = false; m.renderOrder = 2; m.frustumCulled = false;
    // The final scene (LastWatch) lifts one of these as a flat sheet.
    m.userData.flat = () => { m.userData.sheet = true; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0); p.needsUpdate = true; };
    root.add(m); water[deck] = m;
  }

  function groan() {
    const a = audio?.ctx; if (!a || !audio.compressor || a.state !== 'running') return;
    const len = 2.8, b = a.createBuffer(1, Math.ceil(a.sampleRate * len), a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length);
    const n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    n.buffer = b; f.type = 'lowpass'; f.frequency.value = 75 + Math.random() * 40; f.Q.value = 7; g.gain.value = audio.muted ? 0 : 1.1;
    n.connect(f).connect(g).connect(audio.compressor); n.start();
  }

  // The sheet follows the edge: under the floor ahead of it, deeper and deeper behind it, with a slow swell.
  function pour(m, edge) {
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i) - 2, d = level(edge, z);
      p.setY(i, Math.max(-0.12, d + (d > 0.05 && d < FLOOD_DEPTH ? Math.sin(elapsed * 1.7 + z * 0.55 + p.getX(i) * 0.2) * Math.min(0.035, d * 0.3) : 0)));
    }
    p.needsUpdate = true;
  }

  // She drops a little all at once.
  function heave(late, player) {
    lurch = { t: 0, a: (++lurches % 3 ? 1 : -0.7) * (0.022 + 0.03 * late) };
    shake = 1.2 + late * 0.6; flicker = 0.5;
    groan(); if (audio?.isRunning?.() && !audio.muted) smash(audio, player?.currentDeck);
    for (const n of npcs?.() || []) {
      if (!n.visible || n.down || n.seated || n.flight || n.aboard || n.grappling || n.stagger || n.isStaticCrowd || (n.id * 13 + lurches * 7) % 5 > 1) continue;
      if (['steward', 'officer', 'guard'].includes(n.role)) continue;   // sea legs; and a steward must not lose you for free
      n.stagger = 0.9;
    }
  }

  // Per frame while live. t = voyage clock. Sets the player's slope and wading, floods, groans.
  function update(dt, t, player, onDrown) {
    elapsed += dt;
    const k = tiltAt(t);
    for (const [deck, m] of Object.entries(water)) {
      const e = floodEdge(deck, t);
      m.visible = e != null; m.position.y = shipLoader.getDeckFloor(deck);
      if (e != null) pour(m, e);
    }
    if (lurch && (lurch.t += dt) > 3.2) lurch = null;
    if (player) {
      // Downhill is bow (-z) and starboard (+x). Moving, you're pushed; standing, you creep.
      // Full push here; CharacterController scales it by whether you're walking and which way.
      const s = 9;
      player.slope = player.activeStair || player.inLift || player.isSeated || player.isHiding ? null
        : { x: Math.min(1, Math.sin(-k.roll) * s), z: -Math.min(1, Math.sin(-k.pitch) * s) };
      if (player.slope && lurch) player.slope.x = Math.max(-1, Math.min(1, player.slope.x + Math.sin(sway() * 1.0) * 26));
      const depth = player.activeStair ? 0 : floodDepth(player.currentDeck, t, player.position.z);
      player.depth = depth; if (audio) audio.wet = depth > 0.03;
      player.wade = depth > 0.25 ? Math.max(0.35, 1 - depth * 0.45) : 1;
      if (depth > 1.55) onDrown?.();
    }
    if (t < 156) nextLurch = 0;
    else if (elapsed >= nextLurch) {
      const late = smooth((t - 150) / 200), first = !nextLurch;
      nextLurch = elapsed + 34 - 19 * late + Math.random() * 6;
      nextGroan = Math.max(nextGroan, elapsed + 5);
      if (!first) heave(late, player);
    }
    if (t >= 150 && elapsed >= nextGroan) {
      const late = smooth((t - 150) / 200);
      nextGroan = elapsed + 12 - 6 * late + Math.random() * 4;
      groan(); shake = 0.7 + late * 0.6; flicker = 0.5;
    }
    shake = Math.max(0, shake - dt); flicker = Math.max(0, flicker - dt);
    if (baseExposure == null) baseExposure = renderer.toneMappingExposure;
    renderer.toneMappingExposure = baseExposure * (flicker > 0 && (flicker > 0.38 || (flicker < 0.24 && flicker > 0.17)) ? 0.4 : 1);
  }

  // How far the lurch has her over right now (radians, + = to port).
  function sway() { return lurch ? -lurch.a * Math.exp(-1.3 * lurch.t) * Math.sin(3.1 * lurch.t) : 0; }

  // The lamps, the key light and its target live in the scene, not on the ship, so they must go down with her
  // for the frame: left behind they end up above the ceilings and every room turns dark.
  const lamps = [];
  function carry() {
    lamps.length = 0;
    const add = o => { if (o && !inShip(o) && !lamps.some(q => q.o === o)) lamps.push({ o, p: o.position.clone() }); };
    const inShip = o => { for (let q = o; q; q = q.parent) if (q === root || q === camera) return true; return false; };
    for (const o of sceneLights()) { add(o); if (o.target?.parent) add(o.target); }
    for (const q of lamps) { q.o.position.applyMatrix4(root.matrixWorld); q.o.updateMatrixWorld(true); }
  }
  let found = null, foundAt = -9;
  function sceneLights() {
    if (elapsed - foundAt > 3) {
      foundAt = elapsed; found = [];
      let top = root; while (top.parent) top = top.parent;
      top.traverse(o => { if (o.isPointLight || o.isSpotLight || o.isDirectionalLight) found.push(o); });
    }
    return found;
  }

  // Around the render: tilt the hull, carry the camera partly with it (so the floor slopes on screen).
  function apply(t) {
    const k = tiltAt(t);
    submerge(t);
    if (k.pitch === 0 && k.roll === 0) return;
    saved.p.copy(camera.position); saved.q.copy(camera.quaternion); applied = true;
    root.position.y = k.y; root.rotation.set(k.pitch, 0, k.roll + sway());
    root.updateMatrixWorld(true);
    carry();
    camera.position.applyMatrix4(root.matrixWorld);
    follow.copy(upright).slerp(root.quaternion, FOLLOW + 0.5 * k.u);
    camera.quaternion.premultiply(follow);
    if (k.u > 0) camera.rotateZ(k.u * 0.07);
    if (shake > 0) camera.rotateZ(Math.sin(elapsed * 47) * 0.006 * shake);
    camera.updateMatrixWorld();
  }
  function restore() {
    if (!applied) return;
    applied = false;
    for (const q of lamps) { q.o.position.copy(q.p); q.o.updateMatrixWorld(true); }
    root.position.y = 0; root.rotation.set(0, 0, 0); root.updateMatrixWorld(true);
    camera.position.copy(saved.p); camera.quaternion.copy(saved.q); camera.updateMatrixWorld();
  }
  function reset() {
    for (const m of Object.values(water)) m.visible = m.userData.sheet = false;
    if (baseExposure != null) renderer.toneMappingExposure = baseExposure;
    foundAt = -9; shake = flicker = nextLurch = nextGroan = lurches = 0; lurch = null; if (audio) audio.wet = false; under = false; murk.style.opacity = '0';
  }
  return { update, apply, restore, reset, state: () => ({ lurches, sway: sway(), elapsed }) };
}
