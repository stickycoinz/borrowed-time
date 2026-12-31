import { guestSuit } from './Wardrobe.js?v=20261223-wheel1';
import {grabPose} from './Ambush.js?v=20261223-wheel1'
import {searchPose} from './Inspection.js?v=20261223-wheel1'
import {punchPose} from './Owners.js?v=20261223-wheel1'
import {rising} from './Departures.js?v=20261223-wheel1'
import {commute, flight, walk} from './Social.js?v=20261223-wheel1'
import { floodDepth } from './ShipTilt.js?v=20261223-wheel1';
const DECK_DEPTH = { Lower: 0, F: 1, E: 2, D: 3, C: 4, B: 5, A: 6, Boat: 7 };
import {sit} from './Crossing.js?v=20261223-wheel1'
import { doubles } from './Knots.js?v=20261223-wheel1'
import {plan as planHold, gather, comeOut} from './Holding.js?v=20261223-wheel1'
import {awayPass} from './Elsewhere.js?v=20261223-wheel1'
import { FAIR, HOME } from './Place.js?v=20261223-wheel1';
import { THREE, loadGLB, cloneSkinnedScene } from './three.js?v=20261223-wheel1';
import { HAND_RIGS_CATALOG, loadAnimationBank } from './AnimationController.js?v=20261223-wheel1';
import { BT29_ENABLED, BT29_CAST, loadBT29, BT29Actor, bt29For, wearFor, isFemaleBody } from './BT29.js?v=20261223-wheel1';
import { getLook, skinHex, baseTone, outfitTint, crowdLook, hash01, SHARE } from './Look.js?v=20261223-wheel1';
import { seeded } from './Seed.js?v=20261223-wheel1';
import { Moves } from './Moves.js?v=20261223-wheel1';



const SHIP_ROLES = [
  { role: 'passenger', name: 'First-Class Guest',  rigIdx: 0,  speed: 1.25, decks: ['D', 'A', 'B', 'C', 'Boat'] },
  { role: 'passenger', name: 'Evening Guest',      rigIdx: 3,  speed: 1.15, decks: ['D', 'A', 'B', 'C'] },
  { role: 'passenger', name: 'Tea Guest',       rigIdx: 9,  speed: 1.20, decks: ['D', 'A', 'B'] },
  { role: 'passenger', name: 'Society Guest',      rigIdx: 10, speed: 1.18, decks: ['D', 'A', 'C'] },
  { role: 'passenger', name: 'Promenade Guest',    rigIdx: 5,  speed: 1.30, decks: ['A', 'Boat', 'B', 'D'] },
  { role: 'passenger', name: 'Stateroom Guest',    rigIdx: 11, speed: 1.22, decks: ['B', 'C', 'D'] },
  { role: 'passenger', name: 'Lounge Guest',       rigIdx: 12, speed: 1.15, decks: ['A', 'B', 'D'] },
  { role: 'officer',   name: 'Ship Officer',       rigIdx: 2,  speed: 1.42, decks: ['Boat', 'A', 'D', 'C', 'Lower'] },
  { role: 'guard',     name: 'Deck Sailor',        rigIdx: 8,  speed: 1.40, decks: ['Boat', 'E', 'F', 'Lower', 'D'] },
  { role: 'steward',   name: 'Deck Steward',       rigIdx: 6,  speed: 1.35, decks: ['D', 'C', 'B', 'E'] },
  { role: 'steward',   name: 'Stewardess',          rigIdx: 4,  speed: 1.28, decks: ['D', 'A', 'B'] },
  { role: 'cook',      name: 'Galley Chef',        rigIdx: 7,  speed: 1.32, decks: ['D', 'E', 'F'] },
  { role: 'waiter',    name: 'Card Dealer',        rigIdx: 1,  speed: 1.28, decks: ['A', 'D', 'B'] },
];

/** The same bodies and the same trades, under the Fair's names. Everybody works or strolls the grounds, some the streets of Englewood. */
const FAIR_NAMES = ['Visitor', 'Evening Visitor', 'Tea Room Guest', 'Society Visitor', 'Promenader', 'Hotel Guest', 'Concert Goer', 'Guard Captain', 'Columbian Guard', 'Porter', 'Attendant', 'Cafe Cook', 'Waiter'];
const FAIR_DECKS = { passenger: ['Fair', 'Englewood', 'Intramural', 'Castle2', 'Castle3'], officer: ['Fair', 'Englewood'], guard: ['Fair'], steward: ['Fair', 'Intramural'], cook: ['Fair', 'Englewood'], waiter: ['Fair', 'Englewood'] };
const NPC_ROLE_TEMPLATES = FAIR ? SHIP_ROLES.map((t, i) => ({ ...t, name: FAIR_NAMES[i], decks: FAIR_DECKS[t.role] })) : SHIP_ROLES;

const TINT_PALETTE = [0xffffff, 0xf2e8dc, 0xdce4ee, 0xede0e0, 0xe4eadc, 0xf5ecd8, 0xd8dce8];
const IDLE_VARIANTS = ['idle', 'idle_2'];

// The watch on C Deck's cabins, which nobody used to look after: eleven aft, thirteen staterooms forward. At each
// end two stewards walk the same way round, half a lap apart, so there is a rhythm to learn and a gap behind each
// of them for a quiet lock (8 s). One looks in behind the staff door, the other at the end of the side corridor.
// An officer stands by the stairs and looks down the main corridor.
// Stops sit in line with the doors, because a closed door only opens for someone walking straight at it.
// They come from places with crew to spare, so nobody extra has to be drawn. [x, z, heading, wait]
const E = Math.PI / 2, W = -E, N = Math.PI, S = 0, ON = 0.2;
const C_WATCH = [
  // Aft
  { id: 61, role: 'steward', stops: [[-1, 44, N, 5], [-1, 30.9, E, ON], [5.5, 30.9, N, ON], [5.5, 25.2, E, 2], [5.5, 19.4, W, ON], [-1, 19.4, S, ON]] },
  { id: 35, role: 'steward', stops: [[5.5, 19.4, W, ON], [-1, 19.4, S, ON], [-1, 30.9, E, 2], [5.5, 30.9, S, ON], [5.5, 38.6, E, 8], [5.5, 25.2, E, 2]] },
  { id: 111, role: 'officer', stops: [[-1, 13, S, 3], [-1, 19.9, W, ON], [-4.5, 19.9, W, 14], [-1, 19.9, S, 3], [-1, 27, S, 2.5], [-1, 19.9, W, ON], [-4.5, 19.9, W, 14], [-1, 19.9, N, ON]] },
  // Forward
  { id: 87, role: 'steward', stops: [[-1, -42, S, 5], [-1, -32.1, E, ON], [5.5, -32.1, S, ON], [5.5, -24.7, E, 2], [5.5, -11.9, W, ON], [-1, -11.9, N, ON]] },
  { id: 74, role: 'steward', stops: [[5.5, -11.9, W, ON], [-1, -11.9, N, ON], [-1, -32.1, E, 2], [5.5, -32.1, N, ON], [5.5, -36.6, E, 8], [5.5, -24.7, E, 2]] },
  { id: 46, role: 'officer', stops: [[-1, -13, N, 3], [-1, -29.9, W, ON], [-4.5, -29.9, W, 14], [-1, -29.9, S, 3], [-4.5, -29.9, W, 30], [-1, -29.9, S, ON]] },
];

// Guests who are in their cabins until the alarm and then come out to wait on B and C (Holding.js).
// They are made with everyone else but stay out of `npcs`, so nothing before the alarm ever picks one.
const REGULARS = FAIR ? 32 : 0, CABIN_GUESTS = FAIR ? 40 + REGULARS : 16, GUEST_TPL = NPC_ROLE_TEMPLATES.filter(t => t.role === 'passenger');

/** The heights of whatever lies straight under a point, highest first: what a Raycaster finds, without testing things that are not there. */
const colI = new THREE.Matrix4(), colW = new THREE.Matrix4(), colO = new THREE.Vector3(), colD = new THREE.Vector3(), colR = new THREE.Ray(), colB = new THREE.Vector3();
function under(roots, x, y, z, far, all = false) {
  const out = [];
  const test = (g, side, world) => {
    if (!g.boundingBox) g.computeBoundingBox();
    colI.copy(world).invert(); colR.origin.set(x, y, z).applyMatrix4(colI); colR.direction.set(x, y - far, z).applyMatrix4(colI).sub(colR.origin);   // t runs 0..1 over the drop
    if (!colR.intersectBox(g.boundingBox, colB)) return;
    const p = g.attributes.position, a = p.isInterleavedBufferAttribute || p.normalized ? null : p.array, k = p.itemSize, idx = g.index?.array, n = idx ? idx.length : p.count;
    const { x: ox, y: oy, z: oz } = colR.origin, { x: dx, y: dy, z: dz } = colR.direction, X = a ? (i) => a[i * k] : (i) => p.getX(i), Y = a ? (i) => a[i * k + 1] : (i) => p.getY(i), Z = a ? (i) => a[i * k + 2] : (i) => p.getZ(i);
    const lx = Math.min(ox, ox + dx) - 1e-6, hx = Math.max(ox, ox + dx) + 1e-6, lz = Math.min(oz, oz + dz) - 1e-6, hz = Math.max(oz, oz + dz) + 1e-6;
    for (let i = 0; i < n; i += 3) {
      const i0 = idx ? idx[i] : i, i1 = idx ? idx[i + 1] : i + 1, i2 = idx ? idx[i + 2] : i + 2, ax = X(i0), bx = X(i1), cx = X(i2);
      if (ax < lx && bx < lx && cx < lx || ax > hx && bx > hx && cx > hx) continue; const az = Z(i0), bz = Z(i1), cz = Z(i2); if (az < lz && bz < lz && cz < lz || az > hz && bz > hz && cz > hz) continue;   // nowhere near: most of them
      const ay = Y(i0);
      const e1x = bx - ax, e1y = Y(i1) - ay, e1z = bz - az, e2x = cx - ax, e2y = Y(i2) - ay, e2z = cz - az;
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
      if (side === THREE.FrontSide ? det <= 0 : side === THREE.BackSide ? det >= 0 : det === 0) continue;
      const tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) / det; if (t >= 0 && t <= 1) out.push(y - t * far);
    }
  };
  const each = (o) => { if (!all && !o.visible && o.userData.deckPart) return; one(o); for (const c of o.children) each(c); };   // a deck out of sight is not under anybody
  const near = (s, m) => { colO.copy(s.center).applyMatrix4(m); const r = s.radius * m.getMaxScaleOnAxis(); return Math.abs(colO.x - x) <= r && Math.abs(colO.z - z) <= r && colO.y - r <= y && colO.y + r >= y - far; };
  const one = (o) => {
    if (!o.isMesh || o.isSkinnedMesh || !o.geometry?.attributes.position) return; const side = [].concat(o.material)[0]?.side ?? THREE.FrontSide;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const s = o.geometry.boundingSphere;
    if (!o.isInstancedMesh) { if (near(s, o.matrixWorld)) test(o.geometry, side, o.matrixWorld); return; }
    if (o.boundingSphere && !near(o.boundingSphere, o.matrixWorld)) return;
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, colW); colW.premultiply(o.matrixWorld); const e = colW.elements; if ((e[0] || e[2]) && near(s, colW)) test(o.geometry, side, colW); }
  };
  roots.forEach(each);
  return out.sort((a, b) => b - a);
}

let rested = 0;
export class NPCManager {
  /** Which action clip a Build 29 character plays this frame: [key or null, restart a one-shot]. */
  _actFor(n) {
    const swingStart = n.swing > 0.02 && !(n._swung > 0.02);
    n._swung = n.swing || 0;
    if (n.react) { const a = Moves.act(n); if (a) return a; }   // a blow is still going through him
    if (n.down > 0 || n.fallen) return ['Down', false];
    if (n.remote != null) return [n.act || null, false];   // another player (Match.js)
    if (n.grappling) return [null, false];   // standing; Grip.js poses the hands
    if (n.stagger > 0) return ['Stagger', false];
    if (n.inspection && n.check) return [n.check.t?.kind === 'bed' ? 'SearchLow' : 'Search', false];
    if (n.swing > 0.02) return ['Punch', swingStart];
    if (n.jab) return ['Jab', false];
    if (n.standing != null) return ['Rise', false];
    if (n.gesture > 0) return ['Search', false];   // handing something over (TwelfthShare.js)
    return [null, false];
  }

  /** Hip height above the floor for whatever this person sits on: one ray down onto the ship (never the crowd).
   *  Casino stools are 0.84 m, dining chairs ~0.46 m; the hip joint sits ~9 cm above the seat. */
  _seatKey(n) { return [n.pos.x, n.pos.y, n.pos.z].map((v) => v.toFixed(2)).join(); }
  _seatHip(n) {
    const key = this._seatKey(n), kept = this._seats ||= new Map(); if (kept.has(key)) return kept.get(key);   // chairs stay where they are
    const ship = this.parentGroup.children.filter((c) => c !== this.group && c.visible && !/player/i.test(c.name));
    const at = (all) => under(ship, n.pos.x, n.pos.y + 1.15, n.pos.z, 0.9, all).find((h) => h - n.pos.y > 0.3), top = at(false) ?? at(true);
    if (top != null) kept.set(key, top - n.pos.y + 0.09); return top != null ? top - n.pos.y + 0.09 : null;
  }

  constructor(parentGroup, shipLoader, collisionWorld, navSystem) {
    this.parentGroup = parentGroup;
    this.shipLoader = shipLoader;
    this.collisionWorld = collisionWorld;
    this.navSystem = navSystem;

    this.group = new THREE.Group();
    this.group.name = 'NPCGroup';
    this.parentGroup.add(this.group);

    this.npcs = [];
    this.targetCount = 25;
    this.crowdManifest = null;
    this.suspicion = 0;
    this.activeAnimatedCount = 0;
    this.visibleCount = 0;

    this._shadowGeo = new THREE.CircleGeometry(0.32, 14);
    this._shadowGeo.rotateX(-Math.PI / 2);
    this._shadowMat = new THREE.MeshBasicMaterial({
      color: 0x050709,
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
    });
  }

  async init(count = 25) {
    await this.setPopulation(count);
  }

  async setPopulation(count) {
    this.targetCount = Math.max(0, Math.min(140, count));

    for (const n of [...this.npcs, ...(this.reserve || []).filter(n => !this.npcs.includes(n))]) {
      if (n.mixer) n.mixer.stopAllAction();
      n.bt29?.dispose();
      this.group.remove(n.root);
    }
    this.npcs = []; this.reserve = [];

    if (this.targetCount === 0) return;

    const salonModels = this.crowdManifest?.models || [];
    const rigSet = new Set();
    for (let i = 0; i < this.targetCount; i++) {
      const tpl = NPC_ROLE_TEMPLATES[i % NPC_ROLE_TEMPLATES.length];
      rigSet.add(HAND_RIGS_CATALOG[tpl.rigIdx].glb);
    }
    // Build 29: only the four new characters load; no original character models at all.
    const bt29Ready = BT29_ENABLED ? await Promise.all(BT29_CAST.map(k => loadBT29(k).then(() => true).catch(err => { console.warn('[BT29] load failed', k, err); return false; }))) : [];
    const bt29 = BT29_ENABLED && bt29Ready.every(Boolean);
    const [bankClips] = await Promise.all([
      loadAnimationBank(),
      ...(bt29 ? [] : [...rigSet].map(g => loadGLB(`./assets/hand-rigs/${g}`).catch(() => null))),
      ...(bt29 ? [] : salonModels.slice(0, 12).map(m => loadGLB(`./assets/crowd/${m.file || m}`).catch(() => null))),
    ]);

    // Where people live, by share of the population. Weighted to the decks the Living Ship loop plays:
    // D (spawn, Reception, key holders), B/C (cabin jobs), A and Boat (the route up to the lifeboats).
    // The first 13 (the D Deck cast) are fixed; each other person keeps their role and outfit (Crossing.js
    // picks people by index) and goes to the deck furthest below its share among the decks that role uses.
    const SHARE = FAIR ? { Fair: .82, Englewood: .12, Intramural: .02, Castle2: .02, Castle3: .02 } : { D: .31, C: .17, B: .15, A: .11, Boat: .15, E: .05, F: .03, Lower: .03 };
    const want = {}, have = {};
    for (const [d, s] of Object.entries(SHARE)) { want[d] = s * this.targetCount; have[d] = 0; }
    have[HOME] = Math.min(13, this.targetCount);
    this.navSystem.resetRoomFill?.();

    for (let i = 0; i < this.targetCount + (bt29 ? CABIN_GUESTS : 0); i++) {
      const extra = i - this.targetCount;   // 0 and up: a cabin guest
      const tpl = extra >= 0 ? GUEST_TPL[extra % GUEST_TPL.length] : NPC_ROLE_TEMPLATES[i % NPC_ROLE_TEMPLATES.length];
      let deck = HOME;
      if (extra >= 0) deck = FAIR ? 'Castle2' : extra % 2 ? 'B' : 'C';
      else if (i >= 13) {
        deck = tpl.decks.reduce((b, d) => (want[d] - have[d]) / want[d] > (want[b] - have[b]) / want[b] ? d : b, tpl.decks[0]);
        have[deck]++;
      }
      const routine = extra >= 0 ? [{ pos: [0, this.shipLoader.getDeckFloor(deck), 0], deck, heading: 0, wait: 3 }] : ((FAIR || i >= 13) && this.navSystem.buildRoomRoutine?.(tpl.role, deck, i)) || this.navSystem.buildRoutine(tpl.role, deck, i);
      const startStop = routine[0];

      const useSalonCrowd = !bt29 && salonModels.length > 0 && (i % 4 === 3) && tpl.role === 'passenger';

      const root = new THREE.Group();
      root.name = `NPC_${i}_${tpl.role}`;
      const pos = new THREE.Vector3(startStop.pos[0], startStop.pos[1], startStop.pos[2]);
      root.position.copy(pos);

      const shadow = new THREE.Mesh(this._shadowGeo, this._shadowMat);
      shadow.position.y = 0.015;
      root.add(shadow);

      let mixer = null;
      let idleAction = null;
      let walkAction = null;
      let model = null, actor = null;

      let base = null, base0 = null;
      if (bt29) {
        const [ch, tint] = bt29For(HAND_RIGS_CATALOG[tpl.rigIdx].id);
        const body29 = await loadBT29(ch); if (performance.now() - rested > 24) { await new Promise((r) => setTimeout(r)); rested = performance.now(); }   // the page stays awake while they are dressed
        actor = seeded(1000 + i, () => new BT29Actor(body29, tint, null, skinHex(baseTone(i))));   // the same head of hair on every page of a match
        model = actor.model;
        // Each person's own look; applyCrowdLook overlays the share that copies the player.
        const h = actor.hair || {};
        const suit = tint ?? (tpl.role === 'passenger' ? guestSuit(ch, i) : null);
        if (suit !== actor.tint) actor.setTint(suit);
        base = { body: ch, tint: suit, skin: actor.skin, hair: { style: h.style, face: h.face, color: h.color },
          female: isFemaleBody(ch), guest: tpl.role === 'passenger', locked: false };
        base0 = { ...base, hair: { ...base.hair } };
      }

      if (useSalonCrowd) {
        const entry = salonModels[i % salonModels.length];
        const file = entry.file || entry;
        const gltf = await loadGLB(`./assets/crowd/${file}`).catch(() => null);
        if (gltf) {
          model = gltf.scene.clone(true);
          const box = new THREE.Box3().setFromObject(model);
          const h = Math.max(0.5, box.max.y - box.min.y);
          const sc = 1.70 / h;
          model.scale.setScalar(sc);
          model.position.y = -box.min.y * sc;
        }
      }

      if (!model) {
        const rigSpec = HAND_RIGS_CATALOG[tpl.rigIdx];
        const gltf = await loadGLB(`./assets/hand-rigs/${rigSpec.glb}`);
        model = cloneSkinnedScene(gltf.scene);
        const box = new THREE.Box3().setFromObject(model);
        const h = Math.max(0.5, box.max.y - box.min.y);
        const sc = (1.66 + (i % 5) * 0.025) / h;
        model.scale.setScalar(sc);
        model.position.y = -box.min.y * sc;

        const tint = new THREE.Color(TINT_PALETTE[i % TINT_PALETTE.length]);
        model.traverse((obj) => {
          if (obj.isMesh) {
            obj.frustumCulled = false;
            if (obj.material && i >= NPC_ROLE_TEMPLATES.length) {
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              const cloned = mats.map(m => {
                const cm = m.clone();
                if (/Evening wool|Pleated skirt|Bodice|^Sleeve$|Standing collar/.test(m.name)&&tpl.role==='passenger'){
                  const colors=[0x265459,0x69364b,0x38486b,0x725338,0x493658,0x355045]
                  cm.color.setHex(colors[i%colors.length])
                }else if(/Salon -/.test(m.name))cm.color.setHex([0x2e1c17,0x72462d,0x19161a,0x906840][i%4])
                else if(cm.color)cm.color.multiply(tint)
                return cm;
              });
              obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
            }
          }
        });

        mixer = new THREE.AnimationMixer(model);
        if (bankClips && bankClips.idle && bankClips.walk) {
          const idleKey = IDLE_VARIANTS[i % IDLE_VARIANTS.length];
          const idleClip = bankClips[idleKey] || bankClips.idle;
          idleAction = mixer.clipAction(idleClip);
          idleAction.play();
          idleAction.time = (i * 0.67) % (idleClip.duration || 1);
          idleAction.setEffectiveWeight(1);

          walkAction = mixer.clipAction(gltf.animations[0] || bankClips.walk);
          walkAction.play();
          walkAction.time = (i * 0.27) % (walkAction.getClip().duration || 1);
          walkAction.setEffectiveWeight(0);
          mixer.update(0);
        } else {
          const clip = (gltf.animations || [])[0];
          if (clip) {
            walkAction = mixer.clipAction(clip);
            walkAction.play();
            walkAction.time = (i * 0.27) % (clip.duration || 1);
            walkAction.setEffectiveWeight(0);
          }
        }
      }

      root.add(model);
      // Sixty-five bones each: nobody works out where they are for somebody who is not in the picture.
      // Nor again while they have not moved: somebody far off is walked on a few times a second (update), and drawn far more often.
      const place = root.updateMatrixWorld, was = [NaN, 0, 0, 0]; let turn = 0;
      root.updateMatrixWorld = function (force) {
        if (!this.visible || this.children[1]?.visible === false) return; const p = this.position, r = this.children[1]?.rotation.y || 0;
        if (this.userData.still && was[0] === p.x && was[1] === p.y && was[2] === p.z && was[3] === r) return;
        was[0] = p.x; was[1] = p.y; was[2] = p.z; was[3] = r; turn++; place.call(this, force);
      };
      root.traverse((o) => { const k = o.skeleton; if (!k || k.placedOnce !== undefined) return; k.placedOnce = -1; const work = k.update; k.update = function () { if (this.placedOnce === turn) return; this.placedOnce = turn; work.call(this); }; });
      this.group.add(root);

      if (extra >= 0) root.visible = false;
      (extra >= 0 ? this.reserve : this.npcs).push({
        bt29: actor, base, base0, cabinGuest: extra >= 0, regular: REGULARS > 0 && extra >= CABIN_GUESTS - REGULARS, twin: extra >= 0 && extra < 16 && extra % 4 < 2,
        id: i, rig: HAND_RIGS_CATALOG[tpl.rigIdx].id,
        name: tpl.name,
        role: tpl.role,
        deck,
        root,
        model,
        pos: root.position,
        facing: startStop.heading || 0,
        speed: tpl.speed,
        routine,
        stopIdx: 0,
        waitTimer: (i % 4) * 1.1,
        mixer,
        idleAction,
        walkAction,
        walkWeight: 0,
        isStaticCrowd: useSalonCrowd,
        visible: true,
        animAccum: 0,
        simAccum: 0,
        stuckTimer: 0,
      });
    }
    this._postWatch();
    for (const n of this.npcs) n.first = { routine: n.routine, pos: n.pos.clone(), deck: n.deck };   // as they were made, for a match (Match.js)
    if (bt29) await this.applyCrowdLook();
  }

  _postWatch() {
    if (FAIR) return;
    const y = this.shipLoader.getDeckFloor('C');
    for (const w of C_WATCH) {
      const n = this.npcs[w.id];
      if (n?.role !== w.role) continue;   // a smaller crowd, or a changed roster: leave them where they are
      n.deck = 'C';
      n.routine = w.stops.map(([x, z, heading, wait]) => ({ pos: [x, y, z], deck: 'C', heading, wait }));
      n.stopIdx = 0; n._leg = null;
      n.pos.set(w.stops[0][0], y, w.stops[0][1]);
      n.facing = n.model.rotation.y = w.stops[0][2];
      n.speed = 1.25;
    }
  }

  /**
   * Blend the player in: a share of the passengers copy the player's skin tone, hair and (guests of the
   * same sex) guest outfit with its dye (Look.js SHARE). Called at spawn and from the Hideout whenever
   * the player changes their look, while the crowd is out of sight. outfitId defaults to the saved one.
   */
  async applyCrowdLook(outfitId, players = null) {
    if (!BT29_ENABLED) return null;
    const L = getLook(), id = outfitId || L.outfit;
    const spec = HAND_RIGS_CATALOG.find((r) => r.id === id) || HAND_RIGS_CATALOG[0];
    const [body, crewTint] = wearFor(spec.id), female = isFemaleBody(body), guest = spec.role === 'passenger';
    const player = { body, female, guest, tint: outfitTint(spec.id, crewTint, guest), skin: skinHex(L.skin), hair: { ...L.hair[female ? 'F' : 'M'] } };
    const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    const count = { people: 0, skin: 0, hair: 0, cut: 0, swapped: 0 };
    // In a match each of the players has their own doubles, and as many as the next one: turn and turn about, among the guests who could wear their clothes.
    const k = players ? Math.min(2, 1 + 0.2 * (players.length - 1)) : 1, turn = { true: 0, false: 0 }, theirs = new Map();
    if (players) for (const n of [...new Set([...this.npcs, ...this.reserve])].filter((q) => q.bt29 && q.base).sort((a, b) => a.id - b.id)) {
      const like = players.filter((p) => p.guest && n.base.guest && p.female === n.base.female);
      theirs.set(n, like.length ? like[(hash01(n.id, 23) < SHARE.cut * k || n.twin ? turn[n.base.female]++ : Math.floor(hash01(n.id, 51) * like.length)) % like.length] : players[Math.floor(hash01(n.id, 51) * players.length)]);
    }
    const twins = players && doubles([...new Set([...this.npcs, ...this.reserve])].filter((q) => q.bt29 && q.base), players);   // whole doubles, coat and face (Knots.js)
    for (const n of new Set([...this.npcs, ...this.reserve])) {
      if (!n.bt29 || !n.base) continue;
      const of = players?.[n.twinOf = twins?.get(n) ?? null];
      const want = of ? { body: of.body, tint: of.tint, skin: of.skin, hair: { ...of.hair }, copied: ['skin', 'cut', 'hair'] } : players ? crowdLook(n, theirs.get(n), k / 2) : crowdLook(n, player);
      n.echo = want.copied;
      count.people++; for (const c of want.copied) count[c]++;
      if (want.body !== n.bt29.tpl.name) {
        await this._swapBody(n, want.body, want.tint, want.hair, want.skin);
        count.swapped++;
        continue;
      }
      const a = n.bt29;
      if (!same(a.tint, want.tint)) a.setTint(want.tint);
      if (a.skin !== want.skin) a.setSkin(want.skin);
      const h = a.hair || {};
      if (h.color !== want.hair.color || (h.style !== 'own' && h.style !== want.hair.style) || (h.face || 'none') !== (want.hair.face || 'none')) a.setHair(want.hair);
    }
    this.crowdEcho = { ...count, player };
    return this.crowdEcho;
  }

  async _swapBody(n, name, tint, hair, skin) {
    const body29 = await loadBT29(name), actor = seeded(1000 + n.id, () => new BT29Actor(body29, tint, hair, skin));
    const old = n.bt29;
    actor.model.rotation.copy(old.model.rotation);
    n.root.remove(old.model); old.dispose();
    n.root.add(actor.model);
    Object.assign(n, { bt29: actor, model: actor.model, homeY: actor.model.userData.baseY });
  }

  // ---- Build 29 -------------------------------------------------------------------------------
  // Swap the character on an NPC (used to give story parts a body of the right sex).
  // Story parts keep this body for good (the crowd look never re-dresses them); skin tone stays theirs.
  async attachBT29(n, name, tint = null) {
    if (!n?.bt29) return false;
    if (n.base) n.base.locked = true;
    if (n.bt29.tpl.name === name) return true;
    await this._swapBody(n, name, tint, null, n.bt29.skin);
    if (n.base) { const h = n.bt29.hair || {}; Object.assign(n.base, { body: name, tint, female: isFemaleBody(name), hair: { style: h.style, face: h.face, color: h.color } }); }
    return true;
  }

  // Living Ship names its cast regardless of outfit (the dinner-jacket man was "Lady Evelyn", the beaded
  // dress was "Lord Ashworth"). Put each Build 29 character on a story part of the same sex.
  async castBT29(cast) {
    if (!BT29_ENABLED || !cast) return;
    const woman = (n) => isFemaleBody(n?.bt29?.tpl.name || '');
    if (cast.gossipA && !woman(cast.gossipA)) await this.attachBT29(cast.gossipA, 'Casino');
    if (cast.gossipB && woman(cast.gossipB)) await this.attachBT29(cast.gossipB, 'Peacoat');
    if (cast.gossipA) await this.attachBT29(cast.gossipA, cast.gossipA.bt29?.tpl.name);
    if (cast.gossipB) await this.attachBT29(cast.gossipB, cast.gossipB.bt29?.tpl.name);
    if (cast.ashworth) await this.attachBT29(cast.ashworth, woman(cast.ashworth) ? 'Chesterfield' : cast.ashworth.bt29?.tpl.name);
  }

  // ---- Walking around things ------------------------------------------------------------------
  // People walk straight at their next stop. Routes from several places (deck pools, Living Ship's
  // hand-written cast routes, Classic's Loadout and Crossing) put tables, counters and walls on that
  // line - Lord Ashworth's saloon route ran through two dining tables - so people jammed and gave up.
  // When the straight line is blocked, plan a path on the collision grid and follow its waypoints.
  _steer(n, goal) {
    let leg = n._leg;
    if (!leg || leg.goal !== goal) leg = n._leg = { goal, pts: null, retried: false };
    if (!leg.pts) {
      if (this._planBudget <= 0) return null;   // plan next frame; walk straight meanwhile
      this._planBudget--;
      // A stop placed inside furniture (one of Lord Ashworth's is in a dining table) can never be
      // reached: aim for the nearest free spot instead, and count arriving there as arriving.
      leg.target = this._nearestFree(goal.pos[0], n.pos.y, goal.pos[2]);
      leg.pts = this._plan(n.pos, leg.target[0], leg.target[1]);
      // Too far for one search: go doorway by doorway, planning each stretch when they get to it.
      if (!leg.pts) { leg.via = this._viaDoors(n.deck, n.pos.x, n.pos.z, leg.target[0], leg.target[1]); leg.pts = []; }
      if (leg.target[0] !== goal.pos[0] || leg.target[1] !== goal.pos[2]) (leg.via || leg.pts).push(leg.target);
    }
    while (leg.pts.length && Math.hypot(leg.pts[0][0] - n.pos.x, leg.pts[0][1] - n.pos.z) < 0.45) leg.pts.shift();
    if (!leg.pts.length && leg.via?.length && this._planBudget > 0) {
      this._planBudget--;
      const q = leg.via.shift();
      leg.pts = [...(this._plan(n.pos, q[0], q[1]) || []), q];
    }
    return leg.pts[0] || leg.via?.[0] || null;   // still waiting for a turn to plan: head that way meanwhile
  }

  // The doorways between two places on one deck, in walking order: a point on each side of every one.
  _viaDoors(deck, ax, az, bx, bz, crew = false) {
    const d = this.shipLoader.data, inside = (r, x, z) => { let c = false; const q = r.polygon; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > z) !== (q[j][1] > z) && x < (q[j][0] - q[i][0]) * (z - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
    const rooms = d.rooms.filter(r => r.deck === deck), from = rooms.find(r => inside(r, ax, az)), to = rooms.find(r => inside(r, bx, bz));
    if (!from || !to || from === to) return [];
    // Closed doors count: whoever walks up to one opens it (npcTouchNearbyDoors), but _plan sees only a wall.
    const doors = d.portals.filter(p => p.deck === deck && !p.locked && (crew || !p.roles?.length || p.roles.includes('any') || p.roles.includes('passenger')));
    const seen = new Map([[from.id, { len: 0, x: ax, z: az, via: null, prev: null }]]), open = [from.id];
    while (open.length) {
      open.sort((a, b) => seen.get(a).len - seen.get(b).len);
      const id = open.shift(), at = seen.get(id); if (id === to.id) break;
      for (const p of doors) {
        const next = p.a === id ? p.b : p.b === id ? p.a : null; if (!next) continue;
        const len = at.len + Math.hypot(p.pos[0] - at.x, p.pos[2] - at.z), old = seen.get(next);
        if (old && old.len <= len) continue;
        seen.set(next, { len, x: p.pos[0], z: p.pos[2], via: p, prev: id }); if (!open.includes(next)) open.push(next);
      }
    }
    const out = [];
    for (let id = to.id, s; (s = seen.get(id))?.via; id = s.prev) {
      const p = s.via, sx = Math.sin(p.facing || 0) * 0.7, sz = Math.cos(p.facing || 0) * 0.7;
      const near = inside(rooms.find(r => r.id === s.prev), p.pos[0] + sx, p.pos[2] + sz) ? 1 : -1;
      out.unshift([p.pos[0] + sx * near, p.pos[2] + sz * near], [p.pos[0] - sx * near, p.pos[2] - sz * near]);
    }
    return out;
  }

  _nearestFree(x, y, z) {
    if (this._free(x, y, z)) return [x, z];
    for (let r = 0.25; r <= 1.5; r += 0.25)
      for (let a = 0; a < 12; a++) { const px = x + Math.cos(a * Math.PI / 6) * r, pz = z + Math.sin(a * Math.PI / 6) * r; if (this._free(px, y, pz)) return [px, pz]; }
    return [x, z];
  }

  _free(x, y, z) {
    const r = this.collisionWorld.resolveCapsuleXZ(x, y, z, 0.28, 1.70, null, true);
    return Math.hypot(r.x - x, r.z - z) < 0.02;
  }

  _clear(y, ax, az, bx, bz) {
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25);
    for (let k = 1; k <= steps; k++) { const u = k / steps; if (!this._free(ax + (bx - ax) * u, y, az + (bz - az) * u)) return false; }
    return true;
  }

  // Waypoints from p to (gx, gz), [] if the straight line is clear, null if no way round was found.
  _plan(p, gx, gz) {
    const y = p.y;
    if (this._clear(y, p.x, p.z, gx, gz)) return [];
    const S = 0.35, key = (i, j) => i * 4096 + j;
    const gi = Math.round((gx - p.x) / S), gj = Math.round((gz - p.z) / S);
    const open = [{ i: 0, j: 0, g: 0, f: Math.hypot(gi, gj) }], came = new Map([[key(0, 0), null]]), cost = new Map([[key(0, 0), 0]]);
    let best = open[0], found = null;
    const t0 = performance.now();   // never spend more than ~3 ms of a frame on one search
    for (let it = 0; it < 1400 && open.length; it++) {
      if ((it & 31) === 0 && performance.now() - t0 > 3) return null;
      let k = 0; for (let m = 1; m < open.length; m++) if (open[m].f < open[k].f) k = m;
      const u = open[k]; open[k] = open[open.length - 1]; open.pop();
      const h = Math.hypot(gi - u.i, gj - u.j);
      if (h < Math.hypot(gi - best.i, gj - best.j)) best = u;
      if (h <= 1.5) { found = u; break; }
      for (const [di, dj, c] of [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.41],[1,-1,1.41],[-1,1,1.41],[-1,-1,1.41]]) {
        const i = u.i + di, j = u.j + dj, kk = key(i, j), g = u.g + c;
        if (g >= (cost.get(kk) ?? Infinity)) continue;
        if (!this._free(p.x + i * S, y, p.z + j * S)) { cost.set(kk, -1); continue; }
        cost.set(kk, g); came.set(kk, u);
        open.push({ i, j, g, f: g + Math.hypot(gi - i, gj - j) * 1.1 });
      }
    }
    if (!found) return null;
    const cells = []; for (let c = found; c; c = came.get(key(c.i, c.j))) cells.unshift([p.x + c.i * S, p.z + c.j * S]);
    cells.push([gx, gz]);
    // Pull the string: keep only the corners.
    const out = []; let from = [p.x, p.z], k = 0;
    while (k < cells.length - 1) {
      let far = k + 1;
      for (let m = cells.length - 1; m > k + 1; m--) if (this._clear(y, from[0], from[1], cells[m][0], cells[m][1])) { far = m; break; }
      out.push(cells[far]); from = cells[far]; k = far;
    }
    return out;
  }

  // ---- Evacuation -------------------------------------------------------------------------------
  // From the 12:05 alarm everyone hurries. People leave by climbing the real stairs, deck by deck, up to
  // Boat Deck: the flooded bottom decks first (crew included), the upper decks over the next ~13 minutes.
  // About one passenger in four refuses (age, or pride): they find a seat on their own deck and stay.
  // The 13 cast and job people keep their stops, hurried, because the jobs rely on them, until the water is
  // coming for D Deck (12:26 on): then they run too, keys and all, and so do the crew, deck by deck.
  // Water at anyone's feet moves them, even the ones who had refused to go.
  evacuate(seats = [], clock = 150) {
    this.voyageClock = clock;
    if (this.evacuating) return;
    this.evacuating = true;
    this.evacClock = 0;
    const taken = new Set();
    for (const n of this.reserve) if (!this.npcs.includes(n)) { n.stashed = true; this.npcs.push(n); }   // out of their cabins, one by one
    // B and C keep a crowd until 12:26 (Holding.js)
    const held = planHold(this, n => !n.hunting && n.id >= 13 && !n.isStaticCrowd && !n.transit && !n.casinoGuest && !n.seated && !n.post && !n.muster && !n.base?.locked);
    let k = 0;
    for (const n of this.npcs) {
      n._pre = { speed: n.speed, routine: n.routine.map(r => ({ ...r })), deck: n.deck, pos: n.pos.clone(), stopIdx: n.stopIdx,
        name: n.name, seated: n.seated, isStaticCrowd: n.isStaticCrowd };
      // The people the jobs lean on (id < 13) hurry; everybody else runs, stops, looks about and runs again.
      const fright = n.role === 'passenger' && n.id >= 13;
      n.speed = fright ? Math.max(2.65, n.speed * 2.2) : n.speed * (n.role === 'passenger' ? 2 : 1.6);
      n.routine = n.routine.map(r => ({ ...r, wait: Math.min(r.wait || 2.8, fright ? 0.4 + (n.id % 5) * 0.22 : n.role === 'passenger' ? 2 : 1.2) }));   // copies: cast routes are shared
      if (!n.seated && !n.isStaticCrowd && !n.transit && !n.down && !n.errand && !n.hunting && !n.grappling) { n.stagger = Math.max(n.stagger || 0, 0.55 + (n.id % 5) * 0.12); n.waitTimer = Math.min(n.waitTimer || 0, 0.5 + (n.id % 7) * 0.3); }   // the shock of it goes through them
      const flee = n.id < 13 ? 276 : n.role !== 'passenger' ? { D: 292, C: 312, B: 322, A: 332 }[n.deck] : null;
      n.fleeAt = flee == null || n.casinoGuest ? null : flee + (n.id * 5) % 13;
      if (held.has(n) || n.hunting || n.id < 13 || n.isStaticCrowd || n.deck === 'Boat' || n.transit) continue;
      const depth = DECK_DEPTH[n.deck] ?? 9, low = depth <= 2;
      if (n.role !== 'passenger' && !low) continue;          // crew above the water stay at their posts
      if (n.role === 'passenger' && !low && (n.id * 7) % 4 === 0) {
        const seat = seats.filter(m => m.deck === n.deck && !taken.has(m.id))
          .sort((x, y) => Math.hypot(x.pos[0] - n.pos.x, x.pos[2] - n.pos.z) - Math.hypot(y.pos[0] - n.pos.x, y.pos[2] - n.pos.z))[0];
        if (seat) {
          taken.add(seat.id);
          n.stay = seat;
          n.name = n.id % 3 ? 'Elderly Guest' : 'Defiant Guest';
          const stop = { pos: seat.pos.slice(), heading: (seat.heading || 0) + Math.PI, wait: 1e9 };   // face the table, not the chair back
          n.routine = [stop, stop]; n.stopIdx = 0; n.waitTimer = 0; n._leg = null;
          continue;
        }
      }
      n.leaveAt = low ? 2 + depth * 12 + (k * 3.1) % 12 : n.bt29?.tpl?.female ? 3 + (7 - depth) * 5 + (k * 7.3) % 30   // women first (Muster.js)
        : 12 + (k * 9.7) % 80;
      k++;
    }
    this.onBoat = this.npcs.filter(m => m.deck === 'Boat').length;
  }

  // A new voyage: everyone back where they were before the alarm (and out of the sea scene's boats).
  resetVoyage() {
    for (const n of this.npcs) {
      if (n.root.parent !== this.group) { this.group.attach(n.root); n.root.rotation.set(0, 0, 0); }
      n.model.rotation.set(0, n.facing, 0);
      n.swimming = false;
      if (!n._pre) continue;
      const pre = n._pre;
      n.pos.copy(pre.pos);
      Object.assign(n, { speed: pre.speed, routine: pre.routine, deck: pre.deck, stopIdx: pre.stopIdx, name: pre.name,
        seated: pre.seated, isStaticCrowd: pre.isStaticCrowd, waitTimer: 0, _leg: null, flight: null,
        leaveAt: undefined, fleeAt: null, climbing: false, out: false, hold: null, held: false, down2: false, stay: null, stayT: 0, st: null, path: null, hopAt: null, stashed: false, _pre: null });
    }
    for (const n of this.reserve) n.root.visible = n.visible = false;   // back in their cabins
    this.npcs = this.npcs.filter(n => !n.cabinGuest);
    this.evacuating = false;
  }

  _nextStair(n) {
    // Up from the foot of a flight, or (down2: going back for their things) down from its head.
    const d = n.down2, X = d ? 'tx' : 'bx', Z = d ? 'tz' : 'bz';
    const st = this.collisionWorld.stairs.filter(x => (d ? x.to_deck : x.from_deck) === n.deck)
      .sort((x, y) => Math.hypot(x[X] - n.pos.x, x[Z] - n.pos.z) - Math.hypot(y[X] - n.pos.x, y[Z] - n.pos.z))[0];
    n.st = st || null; n.hopAt = null; n.climbStuck = 0;
    if (!st) { n.path = []; return; }
    const foot = d ? this._nearestFree(st.tx + st.dirX * 0.9, st.ty, st.tz + st.dirZ * 0.9) : this._nearestFree(st.bx - st.dirX * 0.9, st.by, st.bz - st.dirZ * 0.9);
    n.foot = foot; n.path = []; n.via = null; n.tries = 0;   // the way there is planned once somebody can see them (_wayToStair)
  }

  // Reached the end of a flight: next deck, next stair, until Boat Deck or the deck they wait on.
  _arrive(n, walked) {
    const st = n.st;
    n.flight = null;
    if (st) {
      n.deck = n.down2 ? st.from_deck : st.to_deck;
      if (!walked) n.down2 ? n.pos.set(st.bx - st.dirX * 0.9, st.by, st.bz - st.dirZ * 0.9) : n.pos.set(st.tx + st.dirX * 0.9, st.ty, st.tz + st.dirZ * 0.9);
    }
    if (n.hold && !n.held && n.deck === n.hold.deck) return gather(this, n, walked);
    if (n.deck !== 'Boat' && st) return this._nextStair(n);
    n.out = true; n.climbing = false;
    const routine = (this.onBoat < 60 || n.id < 13) && this.navSystem.buildRoomRoutine?.('passenger', 'Boat', n.id + 500);
    if (routine && routine.length) {
      this.onBoat++;
      n.deck = 'Boat'; n.routine = routine.map(r => ({ ...r, wait: Math.min(r.wait || 2.8, 1.5) })); n.stopIdx = 0; n.waitTimer = 0; n._leg = null;
      if (!walked) n.pos.set(routine[0].pos[0], this.shipLoader.getDeckFloor('Boat'), routine[0].pos[2]);
    } else n.stashed = true;
  }

  // Plan the walk to the next stairs, one stretch at a time. True: wait a frame for a turn at planning.
  _wayToStair(n) {
    const f = n.foot;
    if (n.path.length || !n.st || !f || Math.hypot(f[0] - n.pos.x, f[1] - n.pos.z) < 0.6) return false;
    if (!n.via?.length) {
      if (n.tries >= 6) return false;
      if (this._planBudget <= 0) return true;
      this._planBudget--; n.tries++;
      const way = this._plan(n.pos, f[0], f[1]);
      if (way) { n.path = [...way, f]; return false; }
      n.via = [...this._viaDoors(n.deck, n.pos.x, n.pos.z, f[0], f[1]), f];
    }
    if (this._planBudget <= 0) return true;
    this._planBudget--;
    const q = n.via.shift();
    n.path = [...(this._plan(n.pos, q[0], q[1]) || []), q];
    return false;
  }

  _evacStep(dt) {
    this.evacClock += dt;
    const R = { c: this.collisionWorld }, P = new THREE.Vector3(), t = this.voyageClock;
    for (const n of this.npcs) {
      if (n.puppet) continue;    // somebody else's page is moving them (Match.js)
      if (n.hunting) continue;   // the detective is still at work (Hunter.js)
      if (n.errand) continue;    // in a story, and going where it takes them (Evening.js)
      if (this.pursuit?.holds(n)) continue;   // chasing you, or walking back from it (Pursuit.js)
      if (n.stagger > 0) { n.huntSpeed = 0; continue; }   // thrown off balance by a lurch
      const depth = n.deck === 'Boat' || n.flight ? 0 : floodDepth(n.deck, t, n.pos.z);
      if (depth > 1.9 && !n.stashed && !n.post) { n.stashed = true; n.climbing = false; n.out = true; continue; }   // the sea has them
      if (!n.climbing && !n.out && !n.post && !n.muster && !n.down && !n.stashed && n.deck !== 'Boat' && (depth > 0.12 || (n.fleeAt != null && t >= n.fleeAt))) {
        n.stay = null; n.transit = null; n.seated = n.isStaticCrowd = false; n.seatHipFixed = undefined; n.leaveAt = 0;
      }
      if (n.stay && !n.seated) {
        const d = Math.hypot(n.stay.pos[0] - n.pos.x, n.stay.pos[2] - n.pos.z);
        n.stayT = (n.stayT || 0) + dt;
        // The chair itself is solid, so arrival stops beside it: sit from there. Blocked for 35 s: just sit.
        if (d < 0.7 || (d < 1.8 && n.waitTimer > 1000) || !n.visible || n.stayT > 35) {
          n.pos.set(n.stay.pos[0], n.stay.pos[1], n.stay.pos[2]);
          n.facing = n.stay.heading || 0; n.model.rotation.y = n.facing;
          n.seated = n.isStaticCrowd = true; n.huntSpeed = 0;
        }
        continue;
      }
      if (n.leaveAt === undefined || n.out || (n.held ? t < n.hold.call : this.evacClock < n.leaveAt)) continue;   // evacClock is real seconds; the call goes by the ship's clock
      if (n.cabinGuest && n.stashed && !n.held) { comeOut(this, n); continue; }
      if (n.hold && !n.held && !n.climbing && n.deck === n.hold.deck) { gather(this, n, n.visible); continue; }   // lives here
      if (!n.climbing || !n.path) { if (n.held) { n.hold = null; n.held = false; } n.climbing = true; n.routine = []; n.speed = Math.max(n.speed, 2.7 + (n.id % 5) * 0.13); n.seated = false; n._leg = null; n.waitTimer = 0; this._nextStair(n); }
      if (!n.visible) {
        // Nobody simulates people off the player's deck: hop on a timer at their walking pace.
        if (n.hopAt == null) n.hopAt = this.evacClock + 1.3 * Math.hypot(((n.down2 ? n.st?.tx : n.st?.bx) ?? n.pos.x) - n.pos.x, ((n.down2 ? n.st?.tz : n.st?.bz) ?? n.pos.z) - n.pos.z) / n.speed + (n.st?.runLen || 6) / n.speed + 1;
        if (this.evacClock >= n.hopAt) this._arrive(n, false);
        continue;
      }
      n.hopAt = null;
      if (n.flight) {
        walk(R, n, n.flight.end, dt, n.speed * 0.8);
        if (!n.flight) this._arrive(n, true);
        continue;
      }
      if (this._wayToStair(n)) { n.huntSpeed = 0; continue; }
      if (n.path.length) {
        const q = n.path[0];
        P.set(q[0], n.pos.y, q[1]);
        this.doorman?.npcTouchNearbyDoors?.(n.deck, n.pos.x, n.pos.z);
        walk(R, n, P, dt, n.speed * (depth > 0.25 ? Math.max(0.45, 1 - depth * 0.4) : 1));
        if (Math.hypot(q[0] - n.pos.x, q[1] - n.pos.z) < 0.12) n.path.shift();
        else if ((n.huntSpeed || 0) < 0.08 && (n.climbStuck += dt) > 2.5) { n.climbStuck = 0; n.path.shift(); }
        continue;
      }
      if (n.st) { flight(n, n.st, !n.down2); n.pos.set(n.flight.start.x, n.pos.y, n.flight.start.z); }
      else this._arrive(n, false);
    }
  }

  update(dt, player, activeDeck, interactionManager, crowdPerf = null) {
    this._planBudget = 1;
    this.watcher = { deck: activeDeck, x: player.position.x, y: player.position.y, z: player.position.z };
    this.doorman = interactionManager;
    if (this.evacuating) this._evacStep(dt);
    let visCount = 0;
    let animCount = 0;
    let maxSuspicionGain = 0;

    const pPos = player.position;
    const playerRole = player.role;
    const playerRoom = player.currentRoom;
    const isRestricted = playerRoom && playerRoom.access === 'crew' && playerRole === 'passenger';

    if (!this.evacuating) this._planBudget = 1;   // path plans per frame (only people on the player's deck walk)
    const away = this._away ||= []; away.length = 0;
    for (const n of this.npcs) {
      if(n.transit&&!n.puppet&&interactionManager?.raid?.phase==='live')commute(interactionManager.raid,n,dt)
      const onActiveDeck = n.deck === activeDeck || (n.flight && [n.flight.from,n.flight.to].includes(activeDeck) && Math.abs(n.pos.y-pPos.y)<3.45) || (player.activeStair && Math.abs(n.pos.y-pPos.y)<2.8 && n.pos.distanceTo(pPos)<8) || false;
      n.visible = onActiveDeck&&!n.stashed&&!n.sunk;
      n.root.visible = n.visible;
      if (!onActiveDeck) {if(n.down)n.down=Math.max(0,n.down-dt);if(!n.down&&n.homeY!==undefined){n.model.rotation.x=0;n.model.position.y=n.homeY}away.push(n);continue}
      visCount++;

      const dxP = n.pos.x - pPos.x;
      const dzP = n.pos.z - pPos.z;
      const distToPlayer = Math.hypot(dxP, dzP);

      const simInterval = distToPlayer < 16 ? 0 : (distToPlayer < 32 ? 0.05 : 0.12);
      n.simAccum += dt;
      const wait = n.simAccum < simInterval; n.root.userData.still = wait && n.remote == null && n.owner == null && !n.dead && !n.down; if (wait) continue;   // a player, or anyone in somebody's hands, is drawn every frame
      const stepDt = n.simAccum;
      n.simAccum = 0;

      // Knocked down: Build 29 characters fall with their own clip (BT29Actor 'Down'); the old ones tip the model over.
      if(n.down>0){n.down=Math.max(0,n.down-stepDt);if(!n.bt29){n.model.rotation.x=-.94*Math.min(1,n.down*3);n.model.position.y=-.22*Math.min(1,n.down*3);if(!n.down)n.model.position.y=n.homeY||0}}
      else if(!n.bt29)n.homeY=n.model.position.y
      let movingSpeed = n.huntSpeed||0;

      if (!n.down&&!n.isStaticCrowd && !n.puppet && !(this.evacuating && n.stagger > 0) && n.routine.length >= 2) {
        if (!n.routine[n.stopIdx]) n.stopIdx = 0;   // never let one lost guest stop the whole ship
        if (n.waitTimer > 0) {
          n.waitTimer -= stepDt;
          const targetH = n.holdFace != null ? n.holdFace : n.lookLure ? n.lureH : (n.routine[n.stopIdx].heading || 0) + (this.evacuating && n.role === 'passenger' && !n.muster && !n.held && !n.seated ? 1.1 * Math.sin(this.evacClock * 2.1 + n.id) : 0);   // lookLure: coins on the floor (Tools.js)
          let diff = targetH - n.facing;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          n.facing += diff * Math.min(1, stepDt * 4);
          n.model.rotation.y = n.facing;
          if (!n.seated && !n.flight && distToPlayer < 18) {
            const sep = this.navSystem.computeSeparation(n, this.npcs, pPos);
            const sLen = Math.hypot(sep.x, sep.z);
            if (sLen > 0.18) {
              const step = Math.min(0.45, sLen * 0.45) * stepDt;
              const res = this.collisionWorld.resolveCapsuleXZ(
                n.pos.x + (sep.x / sLen) * step, n.pos.y, n.pos.z + (sep.z / sLen) * step,
                0.28, 1.70, null, true
              );
              n.pos.x = res.x; n.pos.z = res.z;
            }
          }
        } else {
          const goal = n.routine[n.stopIdx];
          // Head for the next waypoint around anything in the way (see _steer), else straight for the stop.
          const wp = this._steer(n, goal);
          const gx = (wp ? wp[0] : goal.pos[0]) - n.pos.x;
          const gz = (wp ? wp[1] : goal.pos[2]) - n.pos.z;
          const gDist = Math.hypot(gx, gz) || 1;   // standing exactly on the point: 0/0 would lose them for good
          const aim = n._leg?.target || [goal.pos[0], goal.pos[2]];
          const goalDist = Math.hypot(aim[0] - n.pos.x, aim[1] - n.pos.z);

          if (goalDist < 0.65) {
            n.waitTimer = goal.wait || 2.8;
            n.stopIdx = (n.stopIdx + 1) % n.routine.length;
            n.stuckTimer = 0;
            n._leg = null;
          } else {
            const sep = this.navSystem.computeSeparation(n, this.npcs, pPos);
            let vx = (gx / gDist) + sep.x * 0.65;
            let vz = (gz / gDist) + sep.z * 0.65;
            const vLen = Math.hypot(vx, vz) || 1;
            vx = (vx / vLen) * n.speed;
            vz = (vz / vLen) * n.speed;

            const oldX = n.pos.x;
            const oldZ = n.pos.z;

            if (interactionManager && distToPlayer < 24) {
              interactionManager.npcTouchNearbyDoors(n.deck, n.pos.x, n.pos.z);
            }

            const stair = this.collisionWorld.sampleStairHeight(n.pos.x + vx * stepDt, n.pos.y, n.pos.z + vz * stepDt, 0.2);
            const resolved = this.collisionWorld.resolveCapsuleXZ(
              n.pos.x + vx * stepDt,
              n.pos.y,
              n.pos.z + vz * stepDt,
              0.28,
              1.70,
              stair ? stair.stair : null,
              true
            );
            n.pos.x = resolved.x;
            n.pos.z = resolved.z;
            n.pos.y = stair ? stair.y : this.shipLoader.getDeckFloor(n.deck);

            const moved = Math.hypot(n.pos.x - oldX, n.pos.z - oldZ);
            movingSpeed = moved / Math.max(stepDt, 0.001);

            if (movingSpeed < 0.15) {
              n.stuckTimer += stepDt;
              if (n.stuckTimer > 2.2) {
                // Stuck: plan once more from here (someone may have been standing in the way), then give up on this stop.
                if (n._leg && !n._leg.retried) { n._leg = { goal, pts: null, retried: true }; }
                else { n.stopIdx = (n.stopIdx + 1) % n.routine.length; n._leg = null; }
                n.stuckTimer = 0;
              }
            } else {
              n.stuckTimer = 0;
              const targetAngle = Math.atan2(n.pos.x - oldX, n.pos.z - oldZ);
              let diff = targetAngle - n.facing;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              n.facing += diff * Math.min(1, stepDt * 8);
              n.model.rotation.y = n.facing;
            }
          }
        }
      }

      // Build 29 characters: their own clips (Walk / Run / Crouch / Sit) under the same animation LOD as before.
      const bt29Live = !!n.bt29;
      if (bt29Live) {
        let run = true, adt = stepDt;
        if (crowdPerf && crowdPerf.enabled) { const res = crowdPerf.shouldStepAnim('npc_' + n.id, stepDt); run = res.run; adt = res.dt; }
        else { n.animAccum += stepDt; const iv = distToPlayer < 14 ? 0 : distToPlayer < 28 ? 0.05 : 0.16; run = n.animAccum >= iv; adt = n.animAccum; if (run) n.animAccum = 0; }
        if (run && adt > 0) {
          const alarmed = interactionManager?.raid?.travel?.find?.(a => a.n === n)?.reaction === 'Alarmed';
          // Seated people use the Sit clip; other poses (grabs, takedowns, searches) go through the old-rig proxy.
          // Seated loop per person: card play at the casino tables, talk or a quiet rest elsewhere.
          if (n.seated && (!n.bt29.seatStyle || n.bt29.seatHip == null && n.seatHipFixed != null)) {
            n.bt29.seatStyle = n.casinoGuest ? 'SitCards' : (n.id % 3 === 0 ? 'SitRest' : 'SitTalk');
            n.bt29.seatHip = n.seatHipFixed ?? this._seatHip(n);
          }
          if (!n.seated && n.bt29.seatStyle) { n.bt29.seatStyle = null; n.bt29.seatHip = null; }
          const [act, restart] = this._actFor(n);
          n.bt29.setAct(act, restart);
          n.bt29.update(adt, movingSpeed, !!(n.seated || n.standing != null) && !n.down, alarmed && !n.down, !!n.crouch);
          animCount++;
        }
      } else
      // DREADING CrowdPerf Animation LOD (60 Hz closest 12 + priority, 15 Hz mid, 5 Hz far, skip off-screen)
      if (n.mixer && n.walkAction) {
        let shouldAnim = false;
        let animDt = stepDt;
        if (crowdPerf && crowdPerf.enabled) {
          const res = crowdPerf.shouldStepAnim('npc_' + n.id, stepDt);
          shouldAnim = res.run;
          animDt = res.dt;
        } else {
          const animInterval = distToPlayer < 14 ? 0 : (distToPlayer < 28 ? 0.05 : 0.16);
          n.animAccum += stepDt;
          if (n.animAccum >= animInterval) {
            shouldAnim = true;
            animDt = n.animAccum;
            n.animAccum = 0;
          }
        }
        if (shouldAnim && animDt > 0) {
          const targetW = movingSpeed > 0.15 ? 1 : 0;
          n.walkWeight += (targetW - n.walkWeight) * Math.min(1, animDt * 7);
          n.walkAction.setEffectiveWeight(n.walkWeight);
          n.walkAction.timeScale = Math.max(0.45, movingSpeed / 1.48);
          if (n.idleAction) {
            n.idleAction.setEffectiveWeight(1 - n.walkWeight);
          }
          n.mixer.update(animDt);
          animCount++;
        }
      }

      // Build 29 characters play action clips for these (see _actFor); the procedural poses are for the old ones.
      if(n.inspection&&!n.down&&!bt29Live)searchPose(n)
      if(n.swing&&!n.down&&!bt29Live)punchPose(n)
      if((n.gripped||n.fallen)&&!bt29Live)grabPose(n,interactionManager?.raid)
      if(n.fallen&&bt29Live&&!n.down)n.fallen=false
      if(n.standing!=null&&!n.down&&!bt29Live)rising(n)
      if(n.seated&&!n.down&&!bt29Live)sit(n.model,interactionManager?.raid?.elapsed||0,n.id)
      if (isRestricted && !player.isHiding && (n.role === 'guard' || n.role === 'officer') && distToPlayer < 9.5 && (!this.sees || this.sees(n.pos, pPos))) {   // at the Fair they stand behind stone walls
        maxSuspicionGain = Math.max(maxSuspicionGain, (9.5 - distToPlayer) * 4.5);
      }
    }

    awayPass(this, away, dt);   // the rest of the ship

    if (maxSuspicionGain > 0) {
      this.suspicion = Math.min(100, this.suspicion + maxSuspicionGain * dt);
    } else {
      this.suspicion = Math.max(0, this.suspicion - (this.heatDecay ?? 14) * dt);  // Living Ship sets heatDecay (see Heat.js)
    }

    this.visibleCount = visCount;
    this.activeAnimatedCount = animCount;
  }
}
