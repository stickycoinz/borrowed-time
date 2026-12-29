// Retargets clips from other rigs (Quaternius UAL, Mixamo, Rokoko HumanIK) onto a Build 29 character's own
// Mixamo skeleton at load time. Rotations only, per bone: each bone keeps the character's own length and rest
// roll, so nothing stretches. The hips move by the source's motion scaled to the character's leg length.
//
// Method: for every bone, the source rest direction (bone -> its child) is turned onto the target rest
// direction; that fixed offset O = S_rest^-1 * A^-1 * T_rest then maps any source world pose S(t) to the
// target world pose S(t) * O. At the source's rest pose the character is exactly in its own rest pose.
import { THREE, loadGLB } from './three.js?v=20261223-wheel1';

// Quaternius Universal Animation Library (Unreal mannequin names) -> Mixamo names.
const UAL = { pelvis: 'Hips', spine_01: 'Spine', spine_02: 'Spine1', spine_03: 'Spine2', neck_01: 'Neck', Head: 'Head' };
for (const [s, side] of [['l', 'Left'], ['r', 'Right']]) {
  Object.assign(UAL, {
    ['clavicle_' + s]: side + 'Shoulder', ['upperarm_' + s]: side + 'Arm', ['lowerarm_' + s]: side + 'ForeArm', ['hand_' + s]: side + 'Hand',
    ['thigh_' + s]: side + 'UpLeg', ['calf_' + s]: side + 'Leg', ['foot_' + s]: side + 'Foot', ['ball_' + s]: side + 'ToeBase',
  });
  for (const [f, F] of [['index', 'Index'], ['middle', 'Middle'], ['ring', 'Ring'], ['pinky', 'Pinky'], ['thumb', 'Thumb']])
    for (let i = 1; i <= 3; i++) UAL[`${f}_0${i}_${s}`] = `${side}Hand${F}${i}`;
}
const norm = (n) => UAL[n] || n.replace(/^(mixamorig\d*:?|Character1_)/, '');

const sources = new Map();
function loadSource(url) {
  if (!sources.has(url)) sources.set(url, loadGLB(url).then((g) => {
    const root = g.scene, bones = {};
    root.traverse((o) => {
      o.userData.__rest = { q: o.quaternion.clone(), p: o.position.clone() };
      if (o.isBone) { const k = norm(o.name); if (!bones[k]) bones[k] = o; }
    });
    root.updateMatrixWorld(true);
    const rest = snapshot(root, bones);
    return { root, bones, rest, clips: g.animations };
  }));
  return sources.get(url);
}
function snapshot(root, bones) {
  const out = {};
  for (const [k, b] of Object.entries(bones)) out[k] = { q: b.getWorldQuaternion(new THREE.Quaternion()), p: b.getWorldPosition(new THREE.Vector3()) };
  return out;
}

// Preferred child for a bone's direction: the spine before the legs, the middle finger for a hand.
function dirChild(name, has) {
  const pick = {
    Hips: 'Spine', Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck', Neck: 'Head',
  }[name];
  if (pick) return has(pick) ? pick : null;
  const m = name.match(/^(Left|Right)(Shoulder|Arm|ForeArm|Hand|UpLeg|Leg|Foot)$/);
  if (m) { const c = { Shoulder: 'Arm', Arm: 'ForeArm', ForeArm: 'Hand', Hand: 'HandMiddle1', UpLeg: 'Leg', Leg: 'Foot', Foot: 'ToeBase' }[m[2]]; return has(m[1] + c) ? m[1] + c : null; }
  const f = name.match(/^(.*Hand[A-Za-z]+)([123])$/);
  if (f && +f[2] < 3) return has(f[1] + (+f[2] + 1)) ? f[1] + (+f[2] + 1) : null;
  return null;
}

/**
 * tpl: a loadBT29 template. url / clipName: source. opts: { name, maxDur, from, loopBlend, lockXZ, fps }.
 * Returns a THREE.AnimationClip that plays on the character's own bones.
 */
export async function retarget(tpl, url, clipName, opts = {}) {
  const src = await loadSource(url);
  const clip = clipName ? src.clips.find((c) => c.name === clipName)
    : src.clips.slice().sort((a, b) => b.tracks.length - a.tracks.length)[0];
  if (!clip) throw Error(`Retarget: no clip ${clipName} in ${url}`);
  const fps = opts.fps || 30, from = opts.from || 0;
  const dur = Math.min(clip.duration - from, opts.maxDur || 1e9);

  // Target rest (model space of the template root).
  const T = {}, tRoot = tpl.scene;
  tRoot.updateMatrixWorld(true);
  const invRoot = tRoot.matrixWorld.clone().invert(), invRootQ = tRoot.getWorldQuaternion(new THREE.Quaternion()).invert();
  const order = [];
  tRoot.traverse((o) => { if (o.isBone) { T[norm(o.name)] = o; order.push(o); } });
  const tRest = {};
  for (const [k, b] of Object.entries(T)) tRest[k] = { q: invRootQ.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion())), p: b.getWorldPosition(new THREE.Vector3()).applyMatrix4(invRoot) };
  const S = src.bones, sRest = src.rest;
  const mapped = Object.keys(T).filter((k) => S[k]);

  // Facing: turn the source so its hips' left-right axis matches the character's.
  const side = (R) => R.LeftUpLeg && R.RightUpLeg ? R.LeftUpLeg.p.clone().sub(R.RightUpLeg.p).setY(0).normalize() : new THREE.Vector3(1, 0, 0);
  const G = new THREE.Quaternion().setFromUnitVectors(side(sRest), side(tRest));
  const k = tRest.Hips.p.y - Math.min(tRest.LeftFoot?.p.y ?? 0, tRest.RightFoot?.p.y ?? 0);
  const ks = k / Math.max(0.05, sRest.Hips.p.y - Math.min(sRest.LeftFoot?.p.y ?? 0, sRest.RightFoot?.p.y ?? 0));

  const O = {};
  for (const n of mapped) {
    const c = dirChild(n, (x) => T[x] && S[x]);
    const Sr = G.clone().multiply(sRest[n].q);
    let A = new THREE.Quaternion();
    if (c) {
      const ds = sRest[c].p.clone().sub(sRest[n].p).applyQuaternion(G).normalize();
      const dt = tRest[c].p.clone().sub(tRest[n].p).normalize();
      A = new THREE.Quaternion().setFromUnitVectors(ds, dt);
    }
    O[n] = Sr.invert().multiply(A.invert()).multiply(tRest[n].q);
  }

  const mixer = new THREE.AnimationMixer(src.root);
  const act = mixer.clipAction(clip); act.play();
  const N = Math.max(2, Math.round(dur * fps) + 1);
  const times = new Float32Array(N), qv = {}, pv = new Float32Array(N * 3);
  for (const n of mapped) qv[n] = new Float32Array(N * 4);
  const hipsParent = T.Hips.parent, invHipParent = new THREE.Matrix4();
  hipsParent.updateMatrixWorld(true);
  invHipParent.copy(invRoot).multiply(hipsParent.matrixWorld).invert();
  const world = new Map(), _q = new THREE.Quaternion(), _p = new THREE.Vector3();
  let p0 = null; const travel = opts.travel ? new Float32Array(N) : null; let z0 = 0;
  for (let i = 0; i < N; i++) {
    const t = Math.min(dur, i / fps);
    times[i] = t;
    act.time = from + t; mixer.update(0); src.root.updateMatrixWorld(true);
    world.clear();
    for (const b of order) {
      const n = norm(b.name);
      const parentQ = b.parent?.isBone ? world.get(b.parent) : invRootQ.clone().multiply(b.parent.getWorldQuaternion(new THREE.Quaternion()));
      let w;
      if (O[n]) w = G.clone().multiply(S[n].getWorldQuaternion(_q)).multiply(O[n]);
      else w = parentQ.clone().multiply(b.quaternion);
      world.set(b, w);
      if (!O[n]) continue;
      const local = parentQ.clone().invert().multiply(w);
      local.toArray(qv[n], i * 4);
    }
    S.Hips.getWorldPosition(_p);
    if (!p0) p0 = _p.clone();
    const d = _p.clone().sub(sRest.Hips.p).applyQuaternion(G).multiplyScalar(ks);
    if (opts.lockXZ) { d.x = 0; d.z = 0; }
    if (travel) { if (!i) z0 = d.z; travel[i] = d.z - z0; d.z = z0; }   // how far they walk belongs to the person, not to the hips (Moves.js)
    const hp = tRest.Hips.p.clone().add(d).applyMatrix4(invHipParent);
    hp.toArray(pv, i * 3);
  }
  act.stop(); mixer.uncacheRoot(src.root);
  // Restore the source rest pose for the next character.
  src.root.traverse((o) => { if (o.userData.__rest) { o.quaternion.copy(o.userData.__rest.q); o.position.copy(o.userData.__rest.p); } });

  // Loop blend: ease the last stretch into the first frame so mocap excerpts loop without a pop.
  const lb = Math.min(opts.loopBlend ?? 0, dur / 3);
  if (lb > 0) {
    const m = Math.round(lb * fps), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
    for (let j = 0; j < m; j++) {
      const i = N - m + j, s = THREE.MathUtils.smoothstep((j + 1) / m, 0, 1);
      for (const n of mapped) { qa.fromArray(qv[n], i * 4); qb.fromArray(qv[n], 0); qa.slerp(qb, s).toArray(qv[n], i * 4); }
      for (let c = 0; c < 3; c++) pv[i * 3 + c] += (pv[c] - pv[i * 3 + c]) * s;
    }
  }
  const tracks = [new THREE.VectorKeyframeTrack(T.Hips.name + '.position', times, pv)];
  for (const n of mapped) tracks.push(new THREE.QuaternionKeyframeTrack(T[n].name + '.quaternion', times, qv[n]));
  const made = new THREE.AnimationClip(opts.name || clip.name, dur, tracks); if (travel) made.travel = travel; return made;
}
