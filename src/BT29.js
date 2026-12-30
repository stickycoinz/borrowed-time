import { chooseBodies } from './FarBody.js?v=20261223-wheel1';
import { THREE, loadGLB } from './three.js?v=20261223-wheel1';
import { fitWardrobe } from './wardrobe.mjs?v=20261223-wheel1';
import { HairBank, attachHair } from './BT29Hair.js?v=20261223-wheel1';
import { retarget } from './Retarget.js?v=20261223-wheel1';
import { tailor } from './Garments.js?v=20261223-wheel1';
import { checkOf, pieceColor, wearsGloves } from './Wardrobe.js?v=20261223-wheel1';
import { patchSkin } from './Skin.js?v=20261223-wheel1';
import { addClothAttribute, cullHiddenSkin, clothJoints, patchCloth, updateBend } from './Cloth.js?v=20261223-wheel1';

/** How big somebody is, from sixty points of them and a margin: three.js moves every one of twenty thousand by its bones, on the frame they are first seen. */
{
  const v = new THREE.Vector3(), box = new THREE.Box3();
  THREE.SkinnedMesh.prototype.computeBoundingSphere = function () {
    const n = this.geometry.attributes.position.count, step = Math.max(1, Math.floor(n / 60)); box.makeEmpty();
    for (let i = 0; i < n; i += step) { this.getVertexPosition(i, v); box.expandByPoint(v); }
    (this.boundingSphere ??= new THREE.Sphere()); box.getBoundingSphere(this.boundingSphere); this.boundingSphere.radius *= 1.3;
  };
}

// Clips from the user's animation packs, retargeted onto each character at load (Retarget.js).
// Idle: Mixamo "Idle (1)" (feet together; UAL's Idle_Loop stands in a staggered ready stance that reads as a stride).
// Crouch: Quaternius Universal Animation Library 1. Seated at a table: Rokoko free mocap.
const MX = './assets/anims/mixamo/';
const EXTRA = {
  Idle: [MX + 'Idle_Mixamo.glb', null, { loopBlend: 0.6 }],
  CrouchIdle: [MX + 'ual1_core.glb', 'Crouch_Idle_Loop', {}],
  CrouchWalk: [MX + 'ual1_core.glb', 'Crouch_Fwd_Loop', { lockXZ: true }],
  SitRest: [MX + 'ual1_core.glb', 'Sitting_Idle_Loop', {}],
  // The card mocap stands for its first ~3.8 s and stands up again at ~15 s: only the seated stretch is used.
  SitCards: [MX + 'Destiny_SittingPlayingCards_HUMANIK_769.glb', null, { from: 4.2, maxDur: 10, loopBlend: 0.8 }],
  SitTalk: [MX + 'SittingTalking_Gossip_mixamo.glb', null, { from: 1, maxDur: 14, loopBlend: 0.8 }],
  SitType: [MX + 'Typing_UsingMouse_mixamo.glb', null, { from: 2, maxDur: 14, loopBlend: 0.8 }],
};
Object.assign(EXTRA, {
  // Actions (BT29Actor.setAct): replace the old procedural poses that went through the old-rig proxy.
  Search: [MX + 'ual1_core.glb', 'Interact', {}],               // checking a wardrobe or cupboard
  SearchLow: [MX + 'ual1_core.glb', 'Fixing_Kneeling', {}],     // kneeling to look under a bed
  Punch: [MX + 'ual1_core.glb', 'Punch_Cross', {}],
  Jab: [MX + 'ual1_core.glb', 'Punch_Jab', {}],
  Down: [MX + 'ual1_core.glb', 'Death01', {}],                  // knocked down: falls and stays on the floor
  GetUp: [MX + 'ual2_core.glb', 'LayToIdle', {}],
  Roll: [MX + 'ual1_core.glb', 'Roll', {}],
  Rise: [MX + 'ual1_core.glb', 'Sitting_Exit', {}],             // standing up from a chair
  Struggle: [MX + 'ual1_core.glb', 'Push_Loop', { lockXZ: true }],
  Stagger: [MX + 'ual1_core.glb', 'Hit_Chest', {}], // flinch after you break free (UAL2 Hit_Knockback ends on the floor)
  // Moves.js: the heavy punch (and the bottle and the tray), the shove, and what they do to people.
  Heavy: [MX + 'Boxing_10.glb', null, { maxDur: 1.5, travel: true }],
  Shove: [MX + 'LongStepForward.glb', null, { from: 0.12, maxDur: 1, travel: true }],
  HitHead: [MX + 'BigHitToHead.glb', null, { from: 0.06, maxDur: 1.6, travel: true }],
  Reel: [MX + 'ReceivingAnUppercut.glb', null, { from: 0.12, maxDur: 1.5, travel: true }],
});
export const SIT_LOOPS = ['SitRest', 'SitCards', 'SitTalk', 'SitType'];
export const ACTS = ['Search', 'SearchLow', 'Punch', 'Down', 'GetUp', 'Rise', 'Struggle', 'Stagger', 'Jab', 'Heavy', 'Shove', 'HitHead', 'Reel', 'Roll'];
const ONCE = ['Punch', 'Jab', 'Down', 'GetUp', 'Rise', 'Stagger', 'Heavy', 'Shove', 'HitHead', 'Reel', 'Roll'];

/**
 * Build 29 characters (BT-29-Grok-Handoff): four approved Mixamo characters (65 joints, clips
 * Walk / Run / Crouch / Sit) replace every original character, NPCs and player. ?bt29=0 = old characters.
 *
 * Gameplay code poses people bone by bone on the old 19-joint rig ("Hips", "Thigh1", "Elbow-1", ...).
 * Each new character carries an invisible copy of that rig (the proxy). Pose code writes to the proxy;
 * just before drawing, every proxy bone that was written is converted onto the Mixamo bone by matching
 * bone DIRECTIONS (not raw angles), so limbs point where the old code meant without twisting the mesh.
 * Bones nothing wrote keep the Mixamo animation.
 */
const P = new URLSearchParams(window.location.search);
export const BT29_ENABLED = P.get('bt29') !== '0';
export const BT29_CAST = ['Travel', 'Casino', 'Peacoat', 'Chesterfield', 'Cabin', 'Dining', 'Porter', 'Officer'];
// Build 30 staff (BT-30-Staff-Grok): dyed uniforms with their own modelled hair under a cap.
export const BT30_STAFF = ['Cabin', 'Dining', 'Porter', 'Officer'];
export const FEMALE_BODIES = ['Travel', 'Casino', 'Cabin', 'Dining'];
export const isFemaleBody = (name) => FEMALE_BODIES.includes(name);

// Old outfit -> new character. Crew without a Build 30 uniform keep a uniform colour on their clothes so
// a guard still reads as a guard; passengers keep the approved gray. The outfit's ROLE (access, what
// people let you do) still comes from HAND_RIGS_CATALOG, never from the model.
export const RIG_TO_BT29 = {
  '0-Dinner-jacket': ['Chesterfield'], '1-Casino-dealer': ['Dining'], '2-Officer': ['Officer'],
  '3-Evening-gown': ['Casino'], '4-Stewardess': ['Cabin'], '5-Trench-coat': ['Peacoat'],
  '6-Bellhop': ['Porter'], '7-Chef': ['Chesterfield', 0xf2efe6], '8-Sailor': ['Peacoat', 0x18202e],
  '9-Tea-dress': ['Travel'], '10-Beaded-dress': ['Casino'], '11-Promenade-suit': ['Chesterfield'], '12-Velvet-robe': ['Chesterfield'],
};
export const bt29For = (rigId) => RIG_TO_BT29[rigId] || ['Chesterfield'];
// The men's outfits a player can choose each have a cloth of their own (Wardrobe.js), and are not one coat under four names.
const WORN = { '5-Trench-coat': ['Peacoat', { suit: 3 }], '0-Dinner-jacket': ['Chesterfield', { suit: 1 }], '12-Velvet-robe': ['Chesterfield', { suit: 4 }] };
export const wearFor = (rigId) => WORN[rigId] || bt29For(rigId);
const NOT_CLOTH = /Skin|Iris|Eye|Nose|Calf|Heel|Sole|Nickel|Pearl|Jewel|Hair|Chestnut|gold|Porcelain|linen/i;
// The pieces a tailor's dye goes on: the coat, or the dress bodice and skirt. Fabrics are shared between
// pieces (the Pea Coat's coat and trousers are both "Charcoal"), so at load these pieces get their own
// material, named "Dye ...". Trousers, shirt, tie, lapels, trim and shoes keep their colour.
const DYE_PIECE = /outerwear|bodice|Gored|Travel_?coat/i;
const GUEST_CLOTH = /^Dye /;
const SKIN = /^(Skin|Nose)/;

// Average colour of the FACE on a body's skin map: the texture sampled at the UVs of the vertices on the
// front of the head (cheeks, forehead, chin). The men's and women's maps differ in tone and in layout,
// so a whole-sheet average does not match the faces up.
function faceColor(mesh) {
  const img = mesh.material.map?.image, g0 = mesh.geometry;
  if (!img || !img.width || !g0.attributes.uv) return null;
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, S, S);
  const d = g.getImageData(0, 0, S, S).data;
  const P = g0.attributes.position, UV = g0.attributes.uv, SI = g0.attributes.skinIndex, SW = g0.attributes.skinWeight;
  const head = mesh.skeleton.bones.findIndex((b) => /Head$/.test(b.name));
  let r = 0, gg = 0, b = 0, n = 0;
  for (let i = 0; i < P.count; i++) {
    let w = 0; for (let k = 0; k < 4; k++) if (SI.getComponent(i, k) === head) w += SW.getComponent(i, k);
    if (w < 0.9 || P.getZ(i) < 0.07) continue;
    const u = UV.getX(i) - Math.floor(UV.getX(i)), v = UV.getY(i) - Math.floor(UV.getY(i));   // glTF: no flip
    const p = (Math.min(S - 1, v * S | 0) * S + Math.min(S - 1, u * S | 0)) * 4;
    const l = d[p] + d[p + 1] + d[p + 2];
    if (l < 60) continue;   // brows, lashes
    r += d[p]; gg += d[p + 1]; b += d[p + 2]; n++;
  }
  if (n < 20) return null;
  // the map is sRGB: hold the average in linear, as the shader multiplies in linear
  return new THREE.Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace);
}
const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

// ---------------------------------------------------------------------------------------------
// Old 19-joint rig: parent, Mixamo bone, child (old) for direction, Mixamo child for direction.
const OLD = {
  Hips: [null, 'Hips', 'Spine', 'Spine'],
  Spine: ['Hips', 'Spine', 'Chest', 'Spine1'],
  Chest: ['Spine', 'Spine2', 'Head', 'Neck'],
  Head: ['Chest', 'Head', null, null],
  Arm1: ['Chest', 'LeftArm', 'Elbow1', 'LeftForeArm'], Elbow1: ['Arm1', 'LeftForeArm', 'Wrist1', 'LeftHand'], Wrist1: ['Elbow1', 'LeftHand', null, null],
  'Arm-1': ['Chest', 'RightArm', 'Elbow-1', 'RightForeArm'], 'Elbow-1': ['Arm-1', 'RightForeArm', 'Wrist-1', 'RightHand'], 'Wrist-1': ['Elbow-1', 'RightHand', null, null],
  Thigh1: ['Hips', 'LeftUpLeg', 'Knee1', 'LeftLeg'], Knee1: ['Thigh1', 'LeftLeg', 'Foot1', 'LeftFoot'], Foot1: ['Knee1', 'LeftFoot', null, null],
  'Thigh-1': ['Hips', 'RightUpLeg', 'Knee-1', 'RightLeg'], 'Knee-1': ['Thigh-1', 'RightLeg', 'Foot-1', 'RightFoot'], 'Foot-1': ['Knee-1', 'RightFoot', null, null],
};
const ORDER = Object.keys(OLD);
// Old rest offsets (Hand-Rigs, rest rotations all identity; +X = the character's left, "1" side).
const OFF = { Spine: [0, .076, 0], Chest: [0, .099, -.01], Head: [0, .141, 0], Arm1: [.113, .073, -.019], Elbow1: [.067, -.112, .013],
  Wrist1: [.09, -.108, .04], Thigh1: [.058, 0, 0], Knee1: [.013, -.254, -.02], Foot1: [.015, -.205, -.014] };
const offOf = (n) => { const m = n.endsWith('-1'), k = m ? n.replace('-1', '1') : n, o = OFF[k]; return o && [m ? -o[0] : o[0], o[1], o[2]]; };
const SENT = -1e6;

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _qm = new THREE.Quaternion(), _v = new THREE.Vector3();

// ---------------------------------------------------------------------------------------------
// One draw call per material instead of one per garment piece (Travel: 46 meshes -> ~15).
function mergeByMaterial(root) {
  const groups = new Map();
  root.updateMatrixWorld(true);
  root.traverse((m) => {
    if (!m.isSkinnedMesh || Array.isArray(m.material) || m.morphTargetInfluences) return;
    const g = m.geometry, attrs = Object.keys(g.attributes).sort().join(',');
    const key = [m.material.uuid, m.userData.btDrape || 0, attrs, m.parent.uuid, m.matrix.elements.map((e) => e.toFixed(5)).join(','),
      m.bindMatrix.elements.map((e) => e.toFixed(5)).join(',')].join('|');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(m);
  });
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const first = list[0], names = Object.keys(first.geometry.attributes);
    const geo = new THREE.BufferGeometry();
    let total = 0, idx = [];
    for (const m of list) {
      const g = m.geometry, n = g.attributes.position.count;
      const src = g.index ? g.index.array : Array.from({ length: n }, (_, i) => i);
      for (let i = 0; i < src.length; i++) idx.push(src[i] + total);
      total += n;
    }
    for (const name of names) {
      const a0 = first.geometry.attributes[name], size = a0.itemSize;
      const arr = new a0.array.constructor(total * size);
      let off = 0;
      for (const m of list) {
        const a = m.geometry.attributes[name];
        for (let i = 0; i < a.count; i++) for (let c = 0; c < size; c++) arr[(off + i) * size + c] = a.getComponent(i, c);
        off += a.count;
      }
      geo.setAttribute(name, new THREE.BufferAttribute(arr, size, a0.normalized));
    }
    geo.setIndex(total > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    const mesh = new THREE.SkinnedMesh(geo, first.material);
    mesh.name = first.name + '+' + (list.length - 1);
    mesh.userData = { ...first.userData };
    mesh.position.copy(first.position); mesh.quaternion.copy(first.quaternion); mesh.scale.copy(first.scale);
    first.parent.add(mesh);
    mesh.bind(first.skeleton, first.bindMatrix);
    for (const m of list) m.parent.remove(m);
  }
}

// Clone with ONE skeleton per character (the GLTF loader gives each mesh its own copy).
function cloneShared(source) {
  const clone = source.clone(true);
  const map = new Map(), srcOf = new Map();
  const walk = (a, b) => { map.set(a, b); srcOf.set(b, a); for (let i = 0; i < a.children.length; i++) walk(a.children[i], b.children[i]); };
  walk(source, clone);
  let sk = null;
  clone.traverse((node) => {
    if (!node.isSkinnedMesh) return;
    const src = srcOf.get(node);
    if (!sk) sk = new THREE.Skeleton(src.skeleton.bones.map((b) => map.get(b) || b), src.skeleton.boneInverses.map((m) => m.clone()));
    node.bind(sk, src.bindMatrix.clone());
  });
  return clone;
}

function bonesOf(root) {
  const out = {};
  root.traverse((o) => { if (o.isBone) out[o.name.replace(/^mixamorig:?/, '')] = o; });
  return out;
}

function measure(scene, clips) {
  const probe = cloneShared(scene);
  const B = bonesOf(probe);
  const mixer = new THREE.AnimationMixer(probe);
  const pose = (clip, t) => { mixer.stopAllAction(); const a = mixer.clipAction(clip); a.play(); a.time = t; mixer.update(0); probe.updateMatrixWorld(true); };
  const wp = (b) => B[b].getWorldPosition(new THREE.Vector3());
  pose(clips.Stand, 0);
  const box = new THREE.Box3().setFromObject(probe, true);
  const out = { groundLift: -box.min.y + 0.002, height: box.max.y - box.min.y };
  // Proxy calibration (model space, Idle pose): V[name] = Mixamo orientation that the old rest pose maps to.
  out.V = {}; out.rest = {};
  for (const name of ORDER) {
    const [, mb, oc, mc] = OLD[name];
    const Wq = B[mb].getWorldQuaternion(new THREE.Quaternion());
    if (oc && mc) {
      const dMix = wp(mc).sub(wp(mb)).normalize(), dOld = new THREE.Vector3(...offOf(oc)).normalize();
      Wq.premultiply(new THREE.Quaternion().setFromUnitVectors(dMix, dOld));
    }
    out.V[name] = Wq;
    out.rest[name] = wp(mb);
  }
  out.hipsY = out.rest.Hips.y;
  for (const key of ['Walk', 'Run']) {
    const c = clips[key], N = 60, dt = c.duration / N, s = [];
    let prev = null;
    for (let i = 0; i <= N; i++) {
      pose(c, Math.min(c.duration - 1e-4, i * dt));
      const a = wp('LeftFoot'), b = wp('RightFoot');
      if (prev) { const low = a.y < b.y ? [a, prev[0]] : [b, prev[1]]; s.push(Math.abs(low[0].z - low[1].z) / dt); }
      prev = [a, b];
    }
    s.sort((x, y) => x - y);
    out[key.toLowerCase() + 'Speed'] = s[Math.floor(s.length * 0.5)];
  }
  pose(clips.Sit, 0);
  const h0 = wp('Hips');
  pose(clips.Sit, clips.Sit.duration - 1e-4);
  const h1 = wp('Hips');
  out.sitX = -h1.x; out.sitZ = -h1.z; out.sitHipY = h1.y;
  out.seat = {};
  // Seat offset = median hip position over the loop (mocap sways; one frame can be off).
  const med = (v) => v.sort((a, b) => a - b)[v.length >> 1];
  for (const k of SIT_LOOPS) if (clips[k]) {
    const xs = [], ys = [], zs = [];
    for (let i = 0; i < 24; i++) { pose(clips[k], (i / 24) * clips[k].duration); const h = wp('Hips'); xs.push(h.x); ys.push(h.y); zs.push(h.z); }
    out.seat[k] = { x: -med(xs), z: -med(zs), hipY: med(ys) };
  }
  if (clips.CrouchWalk) {
    const c = clips.CrouchWalk, N = 60, dt = c.duration / N, s = [];
    let prev = null;
    for (let i = 0; i <= N; i++) {
      pose(c, Math.min(c.duration - 1e-4, i * dt));
      const a = wp('LeftFoot'), b = wp('RightFoot');
      if (prev) { const low = a.y < b.y ? [a, prev[0]] : [b, prev[1]]; s.push(Math.abs(low[0].z - low[1].z) / dt); }
      prev = [a, b];
    }
    s.sort((x, y) => x - y);
    out.crouchSpeed = Math.max(0.3, s[Math.floor(s.length * 0.5)]);
  }
  out.sitStart = 0;
  for (let t = 0; t < clips.Sit.duration; t += 1 / 30) { pose(clips.Sit, t); if (h0.z - wp('Hips').z > 0.03) { out.sitStart = Math.max(0, t - 0.25); break; } }
  mixer.stopAllAction(); mixer.uncacheRoot(probe);
  return out;
}

const templates = new Map();
export function loadBT29(name) {
  if (templates.has(name)) return templates.get(name);
  const p = loadGLB(`./assets/bt29/${name}.glb`).then(async (gltf) => {
    const clips = {};
    for (const c of gltf.animations) clips[c.name] = c;
    for (const need of ['Walk', 'Run', 'Crouch', 'Sit']) if (!clips[need]) throw Error(`BT29 ${name}: missing clip ${need}`);
    // No idle clip ships with Build 29. Its first Sit frame is kept as the calibration pose (proxy rig, ground
    // height); the idle itself is retargeted from the animation packs below, with this frame as the fallback.
    clips.Stand = THREE.AnimationUtils.subclip(clips.Sit, 'Stand', 0, 1, 30);
    clips.Idle = clips.Stand;
    const scene = gltf.scene.clone(true);   // keep the loader's copy untouched
    cloneSharedInPlace(gltf.scene, scene);
    // Build 30 puts btDrape on the parent of multi-material pieces (the loader makes a group of meshes).
    scene.traverse((o) => { if (o.isSkinnedMesh && o.userData.btDrape == null && o.parent?.userData.btDrape != null) o.userData.btDrape = o.parent.userData.btDrape; });
    // The supplied models have no hair: styles are grown from each scalp on first use (BT29Hair.js).
    const hair = new HairBank(scene, name);
    // The supplied skin is a flat roughness 0.5 with no maps: wet, plastic faces under the ship's lamps.
    // Skin is closer to 0.7; the eyes keep a wet shine.
    scene.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      if (/^(Skin|Nose)/.test(o.material.name)) { o.material.roughness = 0.7; o.material.envMapIntensity = 0.6; }
      else if (/^Iris/.test(o.material.name)) { o.material.roughness = 0.22; o.material.envMapIntensity = 0.35; o.material.color.setScalar(.9); }   // in the shade of the lids
    });
    // Skin tone is a target colour: material colour = target / this body's own skin texture average.
    // One measurement per skin material: the men's nose and upper lip are a separate map ("Nose detail").
    const skinAvg = {};
    scene.traverse((o) => { if (o.isSkinnedMesh && SKIN.test(o.material?.name) && !skinAvg[o.material.name]) skinAvg[o.material.name] = faceColor(o); });
    // Reshape the clothes: a coat that hangs, real lapels and collars, folds (Garments.js). ?tailor=0: as supplied.
    if (P.get('tailor') !== '0') try { tailor(scene, name, clothJoints(scene)); } catch (e) { console.error('[Garments] ' + name, e); }
    if (!BT30_STAFF.includes(name)) {
      const dyed = new Map();
      scene.traverse((o) => {
        if (!o.isSkinnedMesh || Array.isArray(o.material) || !DYE_PIECE.test(o.name + ' ' + (o.parent?.name || ''))) return;
        if (!dyed.has(o.material)) { const m = o.material.clone(); m.name = 'Dye ' + o.material.name; dyed.set(o.material, m); }
        o.material = dyed.get(o.material);
      });
    }
    scene.traverse((o) => { if (o.isSkinnedMesh && !Array.isArray(o.material)) addClothAttribute(o, name); });
    const cloth = clothJoints(scene);
    cloth.cut = cullHiddenSkin(scene, name);
    mergeByMaterial(scene);
    scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
    const tpl0 = { scene };
    await Promise.all(Object.entries(EXTRA).map(async ([k, [url, clip, opts]]) => {
      try { clips[k] = await retarget(tpl0, url, clip, { ...opts, name: k }); }
      catch (e) { console.warn('BT29 ' + name + ': could not retarget ' + k, e); }
    }));
    return { name, scene, clips, hair, skinAvg, cloth, female: isFemaleBody(name), staff: BT30_STAFF.includes(name), m: measure(scene, clips), proxyClips: new Map() };
  });
  templates.set(name, p);
  return p;
}
// gltf.scene.clone() shares skeletons with the original; rebind the copy to its own bones first.
function cloneSharedInPlace(src, copy) {
  const map = new Map(), srcOf = new Map();
  const walk = (a, b) => { map.set(a, b); srcOf.set(b, a); for (let i = 0; i < a.children.length; i++) walk(a.children[i], b.children[i]); };
  walk(src, copy);
  let sk = null;
  copy.traverse((n) => {
    if (!n.isSkinnedMesh) return;
    const s = srcOf.get(n);
    if (!sk) sk = new THREE.Skeleton(s.skeleton.bones.map((b) => map.get(b)), s.skeleton.boneInverses.map((m) => m.clone()));
    n.bind(sk, s.bindMatrix.clone());
  });
}

// Old-rig clips (the locomotion bank: crouch walk etc.) scaled to drive a proxy of this character.
// ref = the bank's standing idle: its hip height maps to this character's standing hip height.
export function proxyClip(tpl, clip, ref) {
  if (tpl.proxyClips.has(clip)) return tpl.proxyClips.get(clip);
  const hip = clip.tracks.find((t) => t.name === 'Hips.position');
  const refHip = (ref || clip).tracks.find((t) => t.name === 'Hips.position');
  // Proxy hip heights are measured from the floor; the model stands groundLift above its origin.
  const k = hip && refHip ? (tpl.m.hipsY + tpl.m.groundLift) / Math.max(0.1, refHip.values[1]) : 1;
  const tracks = clip.tracks.map((t) => {
    if (t !== hip) return t;
    const v = t.values.slice(); for (let i = 0; i < v.length; i++) v[i] *= k;
    return new THREE.VectorKeyframeTrack(t.name, t.times, v);
  });
  const out = new THREE.AnimationClip(clip.name, clip.duration, tracks);
  tpl.proxyClips.set(clip, out);
  return out;
}

// ---------------------------------------------------------------------------------------------
const live = new Set();

// A raised arm or a body going down turns cloth to the floor that never faces it otherwise, and it reads as a black hole.
// During a takedown it gets the floor's light back, as strong as the room's own. 0 the rest of the time.
function bounce(mat, amount) {
  const was = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => key + '|bounce';
  mat.onBeforeCompile = function (s, r) {
    was.call(this, s, r); s.uniforms.btLift = amount;
    s.fragmentShader = 'uniform float btLift;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_HEMI_LIGHTS > 0
      if (btLift > 0.0) { float dn = .5 - .5 * dot(normal, hemisphereLights[0].direction); reflectedLight.indirectDiffuse += btLift * dn * dn * 1.6 * (hemisphereLights[0].groundColor + .25 * hemisphereLights[0].skyColor) * diffuseColor.rgb; }
      #endif`);
  };
}

// Legs under a coat or a skirt: while they stand, walk, or lie, the legs are drawn a few centimetres deeper than they are, so a
// thigh never shows through the cloth over it. Depth only; no shape changes. Off while seated, where a leg meets a cushion.
function under(mat, amount) {
  const was = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => key + '|under';
  mat.onBeforeCompile = function (s, r) {
    was.call(this, s, r); s.uniforms.btUnder = amount;
    s.vertexShader = 'uniform float btUnder;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { float g = btUnder * smoothstep(.40, .52, position.y) * (1.0 - smoothstep(.93, .99, position.y)) * (1.0 - smoothstep(.27, .32, abs(position.x)));
        if (g > 0.0) { vec4 b = projectionMatrix * vec4(mvPosition.xy, mvPosition.z - g, 1.0); gl_Position.z = b.z / b.w * gl_Position.w; } }`);
  };
}

export class BT29Actor {
  // tint: crew uniform colour (hex) or { dye } for a guest's tailored cloth.
  // hair: colour (number) or { style, face, color } to force a look; default = random per person.
  // skin: target skin colour (hex), null = the body's own texture.
  constructor(tpl, tint = null, hair = null, skin = null) {
    this.tpl = tpl;
    this.model = cloneShared(tpl.scene);
    this.model.name = 'BT29_' + tpl.name;
    this.model.position.y = tpl.m.groundLift;
    this.model.userData.baseY = tpl.m.groundLift;
    this.bones = bonesOf(this.model);
    this.fit = fitWardrobe(THREE, this.model);
    this.skinFace = new THREE.Vector4();    // w: white gloves on (Skin.js)
    this.materials = []; this.legs = { value: 0 }; this.lift = { value: 0 };
    this.clothBend = new THREE.Vector4();   // elbow and knee bend: deepens the creases (Cloth.js)
    this.model.traverse((o) => {
      if (!o.isMesh) return;
      if (!o.userData.btDrape) o.material = o.material.clone();   // drape meshes were already cloned by fitWardrobe
      this.materials.push(o.material);
      if (SKIN.test(o.material.name) && tpl.hair.F) patchSkin(o.material, tpl.cloth, { y: tpl.hair.F.eyeY, z: tpl.hair.F.eyeZ }, !tpl.female, this.skinFace);
      if (o.geometry.attributes.btCloth) patchCloth(o.material, tpl.name, tpl.cloth, this.clothBend);
      if (o.isSkinnedMesh && !o.userData.btDrape && /^(Trouser|FBody|female_v006)/.test(o.name)) under(o.material, this.legs);
      if (o.isSkinnedMesh && o.geometry.attributes.btCloth) bounce(o.material, this.lift);
    });
    this.setTint(tint);
    this.setSkin(skin);
    this.hair = attachHair(tpl.hair, this.model, typeof hair === 'number' ? { color: hair } : (hair || {}));
    if (this.hair) this.materials.push(this.hair.material);
    this.mixer = new THREE.AnimationMixer(this.model);
    this.a = {};
    for (const [k, c] of Object.entries(tpl.clips)) this.a[k] = this.mixer.clipAction(c);
    for (const k of ['Crouch', 'Sit']) { this.a[k].setLoop(THREE.LoopOnce, 1); this.a[k].clampWhenFinished = true; }
    this.w = { Idle: 1, Walk: 0, Run: 0, Crouch: 0, Sit: 0 };
    for (const k of ['CrouchIdle', 'CrouchWalk', ...SIT_LOOPS, ...ACTS]) if (this.a[k]) this.w[k] = 0;
    for (const k of ONCE) if (this.a[k]) { this.a[k].setLoop(THREE.LoopOnce, 1); this.a[k].clampWhenFinished = true; }
    if (this.a.Roll) this.a.Roll.timeScale = this.a.Roll.getClip().duration / 0.98;   // Roll.js
    this.act = null;
    // Idle and seated loops start at a random point so a crowd doesn't breathe in step.
    for (const k of ['Idle', ...SIT_LOOPS]) if (this.a[k]) this.a[k].time = Math.random() * this.a[k].getClip().duration;
    this.seatStyle = null;   // 'SitCards' | 'SitTalk' | 'SitType' | 'SitRest'; set by whoever seats the character
    this.seatHip = null;     // measured hip height for this seat (NPCManager._seatHip); null = BT29Actor.seatHip
    for (const k in this.w) { this.a[k].play(); this.a[k].setEffectiveWeight(this.w[k]); }
    this.a.Crouch.paused = this.a.Sit.paused = true;
    this.state = 'loco';
    this.sinceMove = 99;
    this._buildProxy();
    this.mixer.update(0);
    this.fit.update(); this._legs(); updateBend(this.clothBend, this.bones);
    live.add(this);
  }

  _legs() { this.lift.value += ((this.fit.framed ? 1 : 0) - this.lift.value) * 0.08; if (this.lift.value < 0.01) this.lift.value = 0; const J = this.fit.joints, drop = (J[0].z + J[3].z - J[1].z - J[4].z) / 2; this.legs.value = this.fit.framed && J[0].z > 0.6 ? 0.1 : 0.05 * THREE.MathUtils.smoothstep(drop, 0.2, 0.32); }

  /** After posing by hand (dev pages): bring skirts and creases up to date. */
  settle() { this.model.updateWorldMatrix(true, true); this.fit.update(); this._legs(); updateBend(this.clothBend, this.bones); }

  /** Clothing colour: a hex is a crew uniform colour on all cloth (pre-Build 30 bodies only);
   *  { dye } is a tailor's dye on the guest fabrics, keeping each fabric's own lightness. null = as made. */
  setTint(tint) {
    this.tint = tint ?? null;
    this.skinFace.w = wearsGloves(this.tpl.name, tint) ? 1 : 0;
    const dye = tint && typeof tint === 'object' && tint.dye != null ? new THREE.Color(tint.dye) : null;
    for (const m of this.materials) {
      if (!m.color || SKIN.test(m.name) || NOT_CLOTH.test(m.name)) continue;
      m.userData.baseColor ||= m.color.clone();
      m.color.copy(m.userData.baseColor);
      if (this.tpl.staff) continue;
      const own = pieceColor(this.tpl.name, tint, m.name);
      if (own != null) m.color.setHex(own);
      if (m.userData.coat?.y) m.userData.coat.x = checkOf(this.tpl.name, tint);
      if (tint == null || typeof tint === 'object' && !dye) continue;
      // Dyed cloth sits between the fabric's own lightness and the dye's: deep dyes stay deep.
      if (dye) { if (GUEST_CLOTH.test(m.name)) m.color.copy(dye).multiplyScalar(THREE.MathUtils.lerp(lum(m.color), lum(dye), 0.75) / Math.max(0.005, lum(dye))); }
      else m.color.setHex(tint);
    }
  }

  /** Skin tone (target colour as seen on the face); null = the body's own texture. */
  setSkin(hex) {
    this.skin = hex ?? null;
    for (const m of this.materials) {
      if (!SKIN.test(m.name) || !m.color) continue;
      const avg = this.tpl.skinAvg?.[m.name];
      if (hex == null || !avg) { m.color.setRGB(1, 1, 1); continue; }
      const t = new THREE.Color(hex);
      m.color.setRGB(t.r / Math.max(0.02, avg.r), t.g / Math.max(0.02, avg.g), t.b / Math.max(0.02, avg.b));
    }
  }

  /** Re-grow hair to a new look ({style, face, color}); geometry comes from the shared bank cache. */
  setHair(look) {
    if (this.hair) {
      for (const mesh of this.hair.meshes) mesh.parent?.remove(mesh);
      this.hair.material.dispose();
      this.materials = this.materials.filter((m) => m !== this.hair.material);
    }
    this.hair = attachHair(this.tpl.hair, this.model, look || {});
    if (this.hair) this.materials.push(this.hair.material);
    return this.hair;
  }

  _buildProxy() {
    const root = new THREE.Object3D();
    root.name = 'OldRigProxy';
    const P = this.proxy = { root, nodes: {}, any: false };
    for (const name of ORDER) {
      const o = new THREE.Object3D();
      o.name = name;
      const parent = OLD[name][0];
      const off = parent ? offOf(name) : [0, this.tpl.m.hipsY, 0];
      if (off) o.position.set(...off).multiplyScalar(parent ? 1.75 : 1);
      o.userData.rest = o.position.clone();
      const q = o.quaternion, r = o.rotation;
      r._onChange(() => { q.setFromEuler(r, false); o.userData.dirty = true; P.any = true; });
      q._onChange(() => { r.setFromQuaternion(q, undefined, false); o.userData.dirty = true; P.any = true; });
      (parent ? P.nodes[parent] : root).add(o);
      P.nodes[name] = o;
    }
    this.model.add(root);
    this._resetProxy();
  }

  _resetProxy() {
    for (const o of Object.values(this.proxy.nodes)) {
      const q = o.quaternion, r = o.rotation;
      q._x = q._y = q._z = 0; q._w = 1; r._x = r._y = r._z = 0;
      o.userData.dirty = false;
    }
    this.proxy.nodes.Hips.position.set(SENT, SENT, SENT);
    this.proxy.any = false;
  }

  /** Writes whatever the old-rig pose code set this frame onto the Mixamo bones. */
  retarget() {
    const N = this.proxy.nodes, hp = N.Hips.position;
    const posed = hp.x !== SENT || hp.y !== SENT || hp.z !== SENT;
    if (!this.proxy.any && !posed) return;
    const V = this.tpl.m.V, B = this.bones, model = this.model;
    model.updateWorldMatrix(true, false);
    const inv = _qm.copy(model.getWorldQuaternion(_q)).invert();
    const modelQ = (o, out) => { o.updateWorldMatrix(true, false); return out.copy(inv).multiply(o.getWorldQuaternion(_q2)); };
    const oldWorld = {};
    const oldOf = (name) => {
      if (!name) return new THREE.Quaternion();
      if (oldWorld[name]) return oldWorld[name];
      return modelQ(B[OLD[name][1]], new THREE.Quaternion()).multiply(_q.copy(V[name]).invert());
    };
    if (posed) {
      const h = B.Hips;
      if (hp.x !== SENT) h.position.x = hp.x;
      // Old code gives the hip height above the model's floor point; the model itself sits groundLift up.
      if (hp.y !== SENT) h.position.y = hp.y - this.tpl.m.groundLift;
      if (hp.z !== SENT) h.position.z = hp.z;
    }
    for (const name of ORDER) {
      const o = N[name];
      // Hands always keep the character's own pose relative to the forearm: old wrist angles bent them unnaturally.
      if (!o.userData.dirty || name.startsWith('Wrist')) continue;
      const w = oldOf(OLD[name][0]).clone().multiply(o.quaternion);
      oldWorld[name] = w;
      const target = w.clone().multiply(V[name]);
      const bone = B[OLD[name][1]];
      const pq = modelQ(bone.parent, new THREE.Quaternion());
      bone.quaternion.copy(pq.invert().multiply(target));
      bone.updateMatrixWorld(true);
    }
    B.Hips.updateMatrixWorld(true);
    this.fit.update(); this._legs(); updateBend(this.clothBend, this.bones);
    this._resetProxy();
  }

  /** An action clip that takes over from walking / sitting: one of ACTS, or null to go back.
   *  Leaving 'Down' plays 'GetUp' to the end first. Re-sending the same key keeps it playing;
   *  restart = true plays a one-shot again from the start (a new punch). */
  setAct(key, restart = false) {
    if (key && !this.a[key]) key = null;
    if (!key && this.act === 'Down' && this.a.GetUp) key = 'GetUp';
    if (!key && this.act === 'GetUp' && this.a.GetUp.time < this.a.GetUp.getClip().duration - 0.05) return;
    if (key === this.act && !restart) return;
    if (key) { const a = this.a[key]; a.reset(); a.play(); }
    this.act = key;
  }

  /** speed: metres/second the character moved this step. seated / cower / crouch: gameplay flags. */
  update(dt, speed, seated = false, cower = false, crouch = false) {
    const m = this.tpl.m, a = this.a;
    if (speed > 0.15) this.sinceMove = 0; else this.sinceMove += dt;
    const want = seated ? 'sit' : cower ? 'cower' : 'loco';
    if (want !== this.state) {
      if (want === 'sit') {
        // Walked up to the seat just now: back into it. Already sitting when first seen: seated hold.
        // The sit-down clip only plays when walking up; then a seated loop takes over.
        this.sitIntro = this.sinceMove < 0.6;
        a.Sit.reset(); a.Sit.paused = false;
        a.Sit.time = this.sitIntro ? m.sitStart : this.tpl.clips.Sit.duration - 1e-3;
      }
      if (want === 'cower') { a.Crouch.reset(); a.Crouch.paused = false; }
      this.state = want;
    }
    const tgt = {};
    for (const key in this.w) tgt[key] = 0;
    const loop = a[this.seatStyle] ? this.seatStyle : a.SitRest ? 'SitRest' : null;
    if (this.act === 'GetUp' && a.GetUp.time >= a.GetUp.getClip().duration - 0.05) this.act = null;
    if (this.act) tgt[this.act] = 1;
    else if (this.state === 'sit') {
      if (loop && !(this.sitIntro && a.Sit.time < this.tpl.clips.Sit.duration - 0.1)) { this.sitIntro = false; tgt[loop] = 1; }
      else tgt.Sit = 1;
    }
    else if (this.state === 'cower') tgt.Crouch = 1;
    else if (crouch && a.CrouchWalk) {
      const move = THREE.MathUtils.smoothstep(speed, 0.08, 0.3);
      tgt.CrouchIdle = 1 - move; tgt.CrouchWalk = move;
      a.CrouchWalk.timeScale = THREE.MathUtils.clamp(speed / (m.crouchSpeed || 0.8), 0.5, 1.6);
    }
    else {
      // Walk up to ~1.9 m/s, Run from ~2.6 m/s; cycles scaled to ground speed so feet don't slide.
      const run = THREE.MathUtils.smoothstep(speed, 1.9, 2.6);
      const move = THREE.MathUtils.smoothstep(speed, 0.12, 0.35);
      tgt.Idle = 1 - move; tgt.Walk = move * (1 - run); tgt.Run = move * run;
      a.Walk.timeScale = THREE.MathUtils.clamp(speed / m.walkSpeed, 0.5, 1.8);
      a.Run.timeScale = THREE.MathUtils.clamp(speed / m.runSpeed, 0.6, 1.8);
      if (this.back) { a.Walk.timeScale *= -1; a.Run.timeScale *= -1; }   // stepping backwards (Ring.js)
      if (tgt.Run > 0 && tgt.Walk > 0) a.Run.time = (a.Walk.time / a.Walk.getClip().duration) * a.Run.getClip().duration;
    }
    const k = Math.min(1, dt * (this.act === 'Roll' ? 20 : 8));
    for (const key in tgt) { this.w[key] += (tgt[key] - this.w[key]) * k; a[key].setEffectiveWeight(this.w[key]); }
    // Seated poses: the hips are moved onto the seat point, at seat height.
    let ox = 0, oz = 0, oy = 0;
    for (const key of ['Sit', ...SIT_LOOPS]) {
      const s = this.w[key];
      if (!s) continue;
      const P = key === 'Sit' ? { x: m.sitX, z: m.sitZ, hipY: m.sitHipY } : m.seat[key];
      ox += P.x * s; oz += P.z * s; oy += s * ((this.seatHip ?? BT29Actor.seatHip) - (P.hipY + m.groundLift));
    }
    // The offset is in the person's own frame; NPCs turn this same node, so turn the offset with them.
    const ry = this.model.rotation.y, cy = Math.cos(ry), sy = Math.sin(ry);
    this.model.position.set(ox * cy + oz * sy, m.groundLift + oy, oz * cy - ox * sy);
    this.mixer.update(dt);
    this.fit.update(); this._legs(); updateBend(this.clothBend, this.bones);
  }

  // Seated hip height above the floor point (the old procedural sit uses 0.545).
  static seatHip = 0.545;

  dispose() {
    live.delete(this); this.far?.dispose();
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.model);
    this.fit.dispose();
    for (const m of this.materials) m.dispose();
  }
}

export const everybody = live;
export const postPose = new Set();

/** Runs the proxy -> Mixamo pass for every live character right before a scene is drawn. */
export function installRetarget(scene, main, shadows) {
  const prev = scene.onBeforeRender;
  scene.onBeforeRender = function (...args) {
    for (const a of live) { a.retarget(); a.pistol?.apply(); }
    for (const g of postPose) g.apply();   // two people at once (Grip.js)
    if (args[2] === main) chooseBodies(live, main, shadows());
    return prev.apply(this, args);
  };
}
