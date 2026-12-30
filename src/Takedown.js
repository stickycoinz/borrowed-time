// Borrowed Time · Living Ship: force, struggles, the brig, bodies and armed security.
//
// FORCE (hold E on someone, the people wheel):
//   CHOKE OUT  from behind, 1.6 m. 3.2 s, quiet. Out cold for 150 s.
//   KNOCK OUT  any side, 1.8 m. 0.55 s, loud (heard 9 m). Out for 110 s. A crewman facing you may catch your
//              arm and it becomes a struggle.
//   KILL       from behind, 1.6 m. 1.1 s, silent. Permanent.
//   A man you just broke free from is staggered: every option works on him from any side for 3 s.
// SEEN:
//   choke or knock-out of crew, seen          -> WANTED (heat 100): they come to arrest you.
//   a kill, or knocking out a passenger, seen -> EXCESSIVE FORCE: an armed officer comes to shoot you.
//                                                Passengers barely look up. It is 1912.
// CAUGHT (a steward's hand on you, Heat.js) is no longer the end: you STRUGGLE (tap A and D in turn).
//   Each crewman within 4 m pulls against you. Win: he staggers and you are free. Lose: you are taken to
//   the brig (Lower deck guard room), the haul is confiscated, the door is locked with a guard outside.
//   The Lower deck floods first, so from about 12:05 you are locked in the baggage store on C Deck instead,
//   which stays dry. The guard runs for the boats at 12:30, or lets you out if water is about to reach the brig.
//   Hold F at the door to pick it (the guard hears you when he faces the door). Caught a second time:
//   you stay in the brig for the rest of the voyage.
// BODIES: F drags someone who is down, F again drops them. Tap E beside a bed, closet or hiding spot to hide
//   them, or at the rail on an open deck to put them over the side. Anyone who sees a body raises the alarm;
//   a corpse found near you brings the armed officer. People you knocked out wake up and talk.

import { FAIR } from './Place.js?v=20261223-wheel1';
import { THREE as T } from './three.js?v=20261223-wheel1';
import { sees, walk } from './Social.js?v=20261223-wheel1';
import { nearby } from './Conceal.js?v=20261223-wheel1';
import { Grip } from './Grip.js?v=20261223-wheel1';
import { postPose } from './BT29.js?v=20261223-wheel1';
import { pistolOf } from './Pistol.js?v=20261223-wheel1';
import { wetAt } from './ShipTilt.js?v=20261223-wheel1';

// Choke out / knock out / kill are switched off (2026-12-25): the poses read as crab-like next to the
// characters' own animations. The struggle when caught, the brig and armed security stay. ?force=1 = back on.
export const FORCE_ENABLED = new URLSearchParams(location.search).get('force') === '1';
const CREW = ['steward', 'officer', 'guard', 'purser', 'waiter', 'cook', 'bartender', 'porter', 'sailor'];
const ARMED = ['officer', 'guard'];
const KO = { choke: 150, strike: 110 };
const DUR = { choke: 3.2, strike: 0.55, kill: 1.1 };
const REACH = { choke: 1.6, strike: 1.8, kill: 1.6 };
// face: which way you look when put in; door: which way the guard turns to listen (radians).
const BRIG = FAIR ? { name: 'COLUMBIAN GUARD HEADQUARTERS', deck: 'Fair', room: 'Fair.guardhq', door: 'Fair.guardhq.door', cell: [-84, 0, -8], face: 0, post: [-81, 0, -3.1], turn: Math.PI } : { name: 'THE BRIG', deck: 'Lower', room: 'Lower.guardroom', door: 'Lower.guardroom.door', cell: [2.6, -10.8, 9.4], face: -Math.PI / 2, post: [-1.15, -10.8, 6.75], turn: Math.PI / 2 };
const STORE = { name: 'LOCKED IN THE BAGGAGE STORE · C DECK', deck: 'C', room: 'C.aft4p3', door: 'C.aft4p3.door', cell: [-3.9, 3.6, 41.3], face: Math.PI / 2, post: [-0.75, 3.6, 41.96], turn: -Math.PI / 2 };
const DRY_FOR = 40, LET_OUT = 12, GUARD_LEAVES = 300;   // clock seconds: 6 = one minute on the ship's clock
// Seconds until water reaches this cell (Infinity on a deck that stays dry).
const dryFor = (c, t) => (wetAt(c.deck, c.cell[2]) ?? Infinity) - t;
const PICK_SECS = 4;
// What a hand on you costs: a fifth of what you carry (at least $150, never more than half). And you tire: each earlier grab this voyage
// makes the next man harder to throw off, up to three grabs' worth.
const GRAB_CUT = 0.2, GRAB_MIN = 150, TIRED = 0.03, TIRED_MAX = 2;
const AIM_SECS = 3.2;
const clamp01 = x => Math.max(0, Math.min(1, x));
const smooth = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
const eye = p => new T.Vector3(p.x, p.y + 1.45, p.z);

export class Takedown {
  constructor(L, { teleport } = {}) {
    this.L = L;
    this.teleport = teleport;
    this.act = null; this.struggle = null; this.drag = null; this.gun = null; this.dead = null;
    this.brig = { count: 0, inside: false, pick: 0 };
    this.bodies = new Set();
    this.marked = null;     // outfit id security will shoot on sight
    this._scan = 0;
    this._keys = {};
    this.ui = document.createElement('div');
    this.ui.id = 'tdStruggle';
    this.ui.hidden = true;
    this.ui.innerHTML = '<div class="td-title"></div><div class="td-bar"><i></i><b></b></div><div class="td-hint"></div>';
    document.body.append(this.ui);
    this.fade = document.createElement('div');
    this.fade.id = 'tdFade';
    document.body.append(this.fade);
    const css = document.createElement('style');
    css.textContent = `#tdStruggle{position:fixed;left:50%;top:78%;transform:translate(-50%,-50%);width:min(440px,70vw);z-index:40;font:600 13px/1.3 Georgia,serif;color:#fff4dc;text-align:center;text-shadow:0 1px 3px #000;pointer-events:none}
#tdStruggle .td-title{font-size:18px;letter-spacing:.18em;margin-bottom:8px}
#tdStruggle .td-bar{position:relative;height:14px;border:1px solid #d9b56b;background:rgba(20,10,6,.7)}
#tdStruggle .td-bar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#7b1d12,#e0a64b)}
#tdStruggle .td-bar b{position:absolute;left:50%;top:-4px;bottom:-4px;width:2px;background:#fff4dc;opacity:.5}
#tdStruggle .td-hint{margin-top:8px;font-size:12px;letter-spacing:.12em;opacity:.9}
body.td-busy #arPrompt,body.td-busy #lsActionPrompt{display:none!important}
#tdFade{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:45;transition:opacity .9s}`;
    document.head.append(css);
    window.addEventListener('keydown', e => {
      if (!this.struggle || e.repeat) return;
      if (e.code === 'KeyA' || e.code === 'KeyD') {
        e.preventDefault(); e.stopImmediatePropagation();
        const s = this.struggle;
        if (s.next && e.code !== s.next) { s.v -= 0.03; return; }   // mashing one key does nothing but hurt
        s.next = e.code === 'KeyA' ? 'KeyD' : 'KeyA';
        s.v += 0.12;
        s.grip?.tap(e.code === 'KeyA' ? 1 : -1);
      }
    }, true);
  }

  get raid() { return this.L.raid; }
  get p() { return this.L.player; }
  get npcs() { return this.L.npcManager?.npcs || []; }
  get busy() { return !!(this.act || this.struggle || this.dead || this.brig.moving || this.L.force?.busy); }

  reset() {
    this._endStruggle();
    this.act = this.drag = this.gun = this.dead = null;
    this.marked = null;
    if (this.raid) this.raid.drag = null;
    if (this.p) this.p.dragging = false;
    this._lockBrig(false);
    this.brig = { count: 0, inside: false, pick: 0 };
    for (const n of this.bodies) { n.dead = n.ko = false; n.stashed = false; n.down = 0; n.overboard = false; this._pose(n, 0); }
    this.bodies.clear();
    this.fade.style.opacity = 0;
    document.body.classList.remove('td-busy');
  }

  // ---- The wheel -------------------------------------------------------------------------------------------
  slots(n) {
    if (!FORCE_ENABLED || !n || n.dead || n.down) return [];
    return [
      { id: 'choke', label: 'CHOKE OUT', icon: 4 },
      { id: 'strike', label: 'KNOCK OUT', icon: 5 },
      { id: 'kill', label: 'KILL', icon: 6 },
    ];
  }

  block(kind, n) {
    const p = this.p, d = p.position.distanceTo(n.pos);
    if (this.busy || this.drag) return 'HANDS FULL';
    if (n.seated) return 'WAIT TILL THEY STAND';
    if (d > REACH[kind]) return 'MOVE CLOSER';
    if (kind !== 'strike' && !this._staggered(n) && this._facingMe(n)) return 'GET BEHIND THEM';
    return '';
  }

  begin(kind, n) {
    if (!FORCE_ENABLED) return false;
    const why = this.block(kind, n);
    if (why) { this._toast(why); return false; }
    const p = this.p;
    this.act = { kind, n, t: 0, dur: DUR[kind], seen: new Set(), from: p.position.clone(), saved: { isStaticCrowd: n.isStaticCrowd } };
    n.isStaticCrowd = true; n.huntSpeed = 0;
    if (this.L.heat?.chase?.n === n) this.L.heat._release();
    // A crewman who sees the punch coming may catch your arm.
    if (kind === 'strike' && CREW.includes(n.role) && !this._staggered(n) && this._facingMe(n) && Math.random() < 0.45) {
      this.act = null;
      this._toast(n.name + ' caught your arm');
      this.grabbed(n);
      return true;
    }
    p.velocity?.set(0, 0, 0); p.speed = 0;
    if (kind !== 'strike') p.facing = p.modelSlot.rotation.y = Math.atan2(n.pos.x - p.position.x, n.pos.z - p.position.z);
    return true;
  }

  // ---- Per frame: before the player moves. True = the player's own movement is suspended this frame. ----
  pre(dt, keys) {
    const p = this.p;
    const hit = k => keys[k] && !this._keys[k];
    this._hit = hit;
    if (this.dead) { if (!p.anim?.actBT29?.(dt, 'Down')) p.anim?.update?.(dt, 0, false, false, 0); return true; }
    if (this.brig.moving) return true;
    if (this.L.force?.pre(dt)) return true;
    if (this.struggle) { p.anim?.update?.(dt, 0, false, false, 0); return true; }
    if (this.act) {
      const a = this.act;
      // Moving away lets a choke go: they get their breath and their voice.
      if (a.kind === 'choke' && a.t > 0.3 && (keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD)) { this._letGo(); return false; }
      p.anim?.update?.(dt, 0, false, false, 0);
      return true;
    }
    return false;
  }

  // ---- Per frame: after NPCs and the player animated (poses go on top). ----
  update(dt, keys) {
    const L = this.L, p = this.p;
    if (L.mode !== 'live' && !this.dead) { this._keys = { ...keys }; return; }
    for (const n of this.npcs) if (n.stagger > 0) {
      n.stagger = Math.max(0, n.stagger - dt); n.huntSpeed = 0;
      // The man you broke free from gets his breath back and shouts for help.
      if (!n.stagger && n === this.lastFree && !n.down) { this.lastFree = null; this.L.heat?.add?.(25, n.deck, n.pos); this._toast(n.name + ' is shouting for help · Keep out of sight'); }
    }
    const hit = this._hit || (() => false);
    if (this.dead) this._deathTick(dt);
    else if (this.struggle) this._struggleTick(dt);
    else if (this.act) this._actTick(dt);
    this._dragTick(dt, hit);
    this._brigTick(dt, keys);
    this._gunTick(dt);
    if ((this._scan -= dt) <= 0) { this._scan = 0.3; this._discovery(); }
    for (const n of this.bodies) this._bodyTick(n, dt);
    this._prompt();
    this._keys = { KeyF: keys.KeyF, KeyZ: keys.KeyZ };
  }

  // ---- Choke, strike, kill --------------------------------------------------------------------------------
  _actTick(dt) {
    const a = this.act, n = a.n, p = this.p;
    a.t += dt;
    const u = clamp01(a.t / a.dur);
    // Victim pinned in front of you, back to you.
    if (a.kind !== 'strike') {
      const f = p.facing, gap = a.kind === 'choke' ? 0.42 : 0.5;
      n.pos.set(p.position.x + Math.sin(f) * gap, n.pos.y, p.position.z + Math.cos(f) * gap);
      n.root.position.copy(n.pos);
      n.facing = n.model.rotation.y = f;
    }
    this._attackPose(a.kind, a.t);
    this._victimPose(n, a.kind, u);
    for (const w of this._witnesses(n)) a.seen.add(w);
    if (a.kind === 'strike' && a.t >= 0.25 && !a.heard) { a.heard = true; this._noise(n.pos, 9); this.L.audio?.playKnockout?.(); }
    if (u < 1) return;
    this.act = null;
    const kind = a.kind;
    if (kind === 'kill') { n.dead = true; n.down = Infinity; n.waitTimer = Infinity; }
    else { n.ko = true; n.down = KO[kind]; n.waitTimer = n.down; }
    n.isStaticCrowd = true; n.huntSpeed = 0; n.stagger = 0;
    n._saved = a.saved;
    n.fallAt = performance.now();
    this.bodies.add(n);
    if (kind === 'choke') this.L.audio?.playKnockout?.();
    this._judge(kind, n, [...a.seen]);
  }

  _letGo() {
    const a = this.act, n = a.n;
    this.act = null;
    n.isStaticCrowd = a.saved.isStaticCrowd;
    this._victimPose(n, 'choke', 0);
    n.stagger = 1.2;
    this._toast(n.name + ' broke loose, gasping');
    this.L.heat?.add?.(60);
  }

  // Who saw it, and what follows.
  _judge(kind, n, seen) {
    const L = this.L, crew = seen.filter(w => CREW.includes(w.role));
    const excessive = kind === 'kill' || (kind === 'strike' && !CREW.includes(n.role));
    for (const w of seen) { w.waitTimer = Math.max(w.waitTimer || 0, 1.4); w.facing = w.model.rotation.y = Math.atan2(n.pos.x - w.pos.x, n.pos.z - w.pos.z); }
    const what = kind === 'kill' ? 'dead' : 'out cold';
    if (!seen.length) { this._toast(n.name + ' ' + what + ' · Nobody saw · F to drag'); return; }
    if (excessive) {
      this._toast((seen[0].name || 'Someone') + ' saw · EXCESSIVE FORCE · An armed officer is coming');
      this._dispatchGun();
      L.heat?.add?.(100);
      return;
    }
    L.heat?.add?.(crew.length ? 100 : 40);
    this._toast(n.name + ' ' + what + ' · ' + (crew.length ? crew[0].name + ' saw it · They will arrest you' : seen[0].name + ' saw it'));
  }

  // ---- The struggle (Heat.js calls this when a steward gets hold of you) ------------------------------------
  grabbed(n) {
    if (this.struggle || this.dead || this.L.force?.busy) return true;
    if (this.drag) this._drop();
    if (this.act) { const a = this.act; this.act = null; a.n.isStaticCrowd = a.saved.isStaticCrowd; this._victimPose(a.n, a.kind, 0); if (a.n !== n) a.n.stagger = 1.5; }
    const run = this.L.run, tired = Math.min(TIRED_MAX, run.grabs || 0);
    run.grabs = (run.grabs || 0) + 1;
    const loose = Math.max(0, run.haul - (run.fees || 0));   // what a contract paid is not in your pockets (Contracts.js)
    const cut = Math.round(Math.max(Math.min(GRAB_MIN, loose * 0.5), Math.round(loose * GRAB_CUT / 50) * 50));
    if (cut > 0) { run.torn = (run.torn || 0) + cut; this.L._awardHaul(-cut, '−' + money(cut) + ' · ' + n.name + ' has it'); }
    this.L.heat?.remember?.(n);
    this.struggle = { n, v: 0.55, t: 0, next: null, tired, cut, saved: { isStaticCrowd: n.isStaticCrowd } };
    n.grappling = true;
    if (this.p.anim?.bt29 && n.bt29) postPose.add(this.struggle.grip = new Grip(this.p.anim.bt29, n.bt29));   // hands on arms (Grip.js)
    n.isStaticCrowd = true; n.huntSpeed = 0;
    const p = this.p;
    n.facing = n.model.rotation.y = Math.atan2(p.position.x - n.pos.x, p.position.z - n.pos.z);
    p.facing = p.modelSlot.rotation.y = n.facing + Math.PI;
    this.struggle.yaw = this.L.hiding?.sideOn?.(n);   // swing the view round so you can see who has you
    if (this.L.tpCam && this.struggle.yaw != null) this.L.tpCam.oldYaw = this.struggle.yaw;
    this.ui.hidden = false;
    this.ui.querySelector('.td-title').textContent = cut > 0 ? 'STRUGGLE · ' + money(cut) + ' TORN AWAY' : 'STRUGGLE';
    this.L.audio?.playDiscoverySting?.('high');
    return true;
  }

  /** The struggle, seen from beside the two of you, from a spot with nothing in the way. After the shoulder camera has had its say. */
  camera(cam, dt = 1 / 60) {
    const s = this.struggle, p = this.p; if (!s && !this.view) return;
    if (s && this.view?.s !== s) this.view = this._seat(s); const v = this.view; if (!v) return;
    v.k = Math.max(0, Math.min(1, v.k + dt / (s ? 0.45 : -0.4))); if (!v.k || !s && (p.currentDeck !== v.deck || v.mid.distanceTo(p.position) > 4)) { this.view = null; return; }
    if (s) { p.modelSlot.visible = true; p.anim.setOpacity(1);
      for (const o of this.npcs) { if (o === s.n || !o.root || o.remote != null) continue; const bx = v.mid.x - v.eye.x, bz = v.mid.z - v.eye.z, ax = o.pos.x - v.eye.x, az = o.pos.z - v.eye.z, u = (ax * bx + az * bz) / (bx * bx + bz * bz), near = o.deck === p.currentDeck && u > -0.5 && u < 0.72 && Math.hypot(ax - bx * Math.max(0, u), az - bz * Math.max(0, u)) < 0.75; if (near) { o.root.visible = false; v.unseen.add(o); } else if (v.unseen.delete(o)) o.root.visible = true; } }
    const k = v.k * v.k * (3 - 2 * v.k), pull = s ? Math.sin(s.t * 19) * 0.006 + Math.sin(s.t * 31) * 0.004 : 0, was = cam.quaternion.clone(); cam.position.lerp(v.eye, k); cam.position.y += pull; cam.up.set(0, 1, 0);
    const m = new T.Matrix4().lookAt(v.eye, v.see, cam.up); cam.quaternion.copy(was.slerp(new T.Quaternion().setFromRotationMatrix(m), k)); cam.updateMatrixWorld();
  }
  _seat(s) {
    const p = this.p, n = s.n, V = T.Vector3, mid = p.position.clone().lerp(n.pos, 0.5), from = mid.clone().setY(mid.y + 1.4), axis = Math.atan2(n.pos.x - p.position.x, n.pos.z - p.position.z), now = this.L.tpCam?.yaw ?? 0, list = [];
    for (let i = 0; i < 16; i++) {
      const a = axis + (i + 0.5) / 16 * Math.PI * 2, dir = new V(Math.sin(a), 0.1, Math.cos(a)), free = this.raid.c.sight(p.currentDeck, from, from.clone().addScaledVector(dir, 2.6), 0.32) * 2.6, far = Math.min(2.1, free - 0.05); if (far < 0.7) continue;
      const crowd = this.npcs.filter((o) => o !== n && o.deck === p.currentDeck && !o.down && Math.hypot(o.pos.x - mid.x - dir.x * far * 0.6, o.pos.z - mid.z - dir.z * far * 0.6) < 0.7).length;
      list.push({ a, dir, far, score: far + 0.9 * Math.abs(Math.sin(a - axis)) - 0.35 * crowd + 0.25 * Math.cos(a - now) });
    }
    list.sort((x, y) => y.score - x.score); let best = null;
    // Carving and columns that nobody can bump into still block a picture: look along the best few before settling on one.
    const ray = new T.Raycaster(), N = this.L.npcManager, ship = N.parentGroup.children.filter((c) => c !== N.group && c.visible && !/player/i.test(c.name)); ray.camera = this.L.camera;
    for (const c of list.slice(0, 4)) { ray.set(from, c.dir.clone().normalize()); ray.far = c.far + 0.35; const hit = ray.intersectObjects(ship, true).find((h) => { let o = h.object; if (o.isSprite || !h.face) return false; for (; o; o = o.parent) if (!o.visible) return false; return true; }), far = hit ? Math.min(c.far, hit.distance - 0.35) : c.far; if (!best || far > best.far + 0.25) best = { ...c, far }; if (far >= 1.6) break; }
    if (!best || best.far < 0.7) return null; const eye = from.clone().addScaledVector(best.dir, best.far); eye.y = mid.y + 1.55;
    return { s, k: 0, eye, see: mid.clone().setY(mid.y + 1.2), mid, deck: p.currentDeck, unseen: new Set() };
  }

  _struggleTick(dt) {
    const s = this.struggle, n = s.n, p = this.p;
    s.t += dt;
    const cam = this.L.tpCam;
    if (cam && s.yaw != null && s.t < 0.7) { const d = s.yaw - cam.yaw; cam.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 8); }
    // Every crewman in arm's reach pulls with him.
    const helpers = this.npcs.filter(o => o !== n && !this.L.match?.theirs(o) && !o.down && o.visible && CREW.includes(o.role) && !o.flight && o.deck === p.currentDeck && o.pos.distanceTo(p.position) < 4);
    for (const o of helpers) {
      this.L.heat?.remember?.(o);
      if (o.pos.distanceTo(p.position) > 0.8) walk(this.raid, o, p.position, dt, 3.1);
      else { o.huntSpeed = 0; o.facing = o.model.rotation.y = Math.atan2(p.position.x - o.pos.x, p.position.z - o.pos.z); }
    }
    if (s.grip) { s.grip.helpers = helpers.filter(o => o.bt29 && o.pos.distanceTo(p.position) < 1).map(o => o.bt29); s.grip.step(dt); }
    // A beat to read the prompt, then he pulls. Two men are hard to throw off, not impossible.
    const pull = (ARMED.includes(n.role) ? 0.25 : 0.2) + 0.04 * Math.min(2, helpers.length) + TIRED * s.tired + 0.03 * Math.max(0, s.t - 6);   // a long struggle goes his way
    s.helpers = helpers.length;
    if (s.t > 0.7) s.v -= pull * (this.L.skills?.has('slippery') ? 0.75 : 1) * dt;
    const gap = p.anim?.bt29 && n.bt29 ? 0.7 : 0.62;
    n.pos.set(p.position.x + Math.sin(p.facing) * gap, n.pos.y, p.position.z + Math.cos(p.facing) * gap);
    n.root.position.copy(n.pos);
    this._struggleCopy(s, helpers.length);
    // Old characters only: Build 29 bodies play the Struggle clip (player: AnimationController.actBT29, him: NPCManager).
    if (!p.anim?.bt29) this._grapple(p.anim?.model, s.t, 1);
    if (!n.bt29) this._grapple(n.model, s.t + 0.4, -1);
    if (s.v >= 1) return this._breakFree(n, helpers.length);
    if (s.v <= 0) return this._toBrig(n);
  }

  _struggleCopy(s, helpers) {
    const bar = this.ui.querySelector('.td-bar i');
    bar.style.width = (clamp01(s.v) * 100).toFixed(1) + '%';
    this.ui.querySelector('.td-hint').textContent = (s.next ? 'TAP  ' + (s.next === 'KeyA' ? 'A' : 'D') : 'TAP  A  /  D  IN TURN') +
      (helpers ? '   ·   ' + (helpers + 1) + ' PEOPLE ON YOU' : '   ·   ' + s.n.name.toUpperCase()) + (s.tired ? '   ·   YOU ARE TIRING' : '');
  }

  _breakFree(n, helpers) {
    const cut = this.struggle.cut;
    this._endStruggle();
    n.stagger = 6;
    n.waitTimer = 6;
    this.L.heat?._release?.();
    const p = this.p;
    // Shoved back a step, in small moves so a wall or a shut door stops you.
    for (let i = 0; i < 5; i++) {
      const at = this.raid.c.resolveCapsuleXZ(p.position.x - Math.sin(p.facing) * 0.07, p.position.y, p.position.z - Math.cos(p.facing) * 0.07, 0.3, 1.7, null, true);
      p.position.x = at.x; p.position.z = at.z;
    }
    this.L.audio?.playKnockout?.();
    const plain = this.L.hunter?.grabbing && !helpers;      // the detective works alone: shaking him off does not set the crew on you
    const alone = plain || !helpers && !this._witnesses(n).length;
    // Alone with him, the ship does not know yet: he is the only one who can tell. Otherwise RUN.
    this.L.heat.value = alone ? Math.min(this.L.heat.value, 30) : 48;
    this.lastFree = this.L.hunter?.grabbing ? null : n;   // a detective does not shout for help: he slips away
    this.L.heat._seek = this.L.heat._calm = 9;   // a real head start before the next one comes
    this._toast('Broke free · ' + n.name + (cut > 0 ? ' kept ' + money(cut) : ' is staggered') + (plain ? ' · They will send someone you don’t know' : alone && FORCE_ENABLED ? ' · Nobody else around: hold E' : ' · RUN'));
  }

  _endStruggle() {
    const s = this.struggle;
    this.ui.hidden = true;
    if (!s) return;
    s.n.isStaticCrowd = s.saved.isStaticCrowd;
    s.n.grappling = false;
    if (s.grip) postPose.delete(s.grip);
    for (const o of this.view?.unseen || []) o.root.visible = true; if (this.view) { this.view.unseen.clear(); this.view.over = true; }
    // Drop the Struggle clip now: he may not be animated again soon (brig guard post, run over).
    if (s.n.bt29) { s.n.bt29.setAct(null); s.n.bt29.update(1, 0); }
    for (const m of [this.p?.anim?.model, s.n.model]) this._grapple(m, 0, 0);
    this.struggle = null;
  }

  // ---- The brig -------------------------------------------------------------------------------------------
  async _toBrig(n) {
    const L = this.L, run = L.run;
    this._endStruggle();
    n = this.L.hunter?.handOver(n) || n;   // the detective gives you to a sailor (Hunter.js)
    this.L.heat?.reset?.();
    this.brig.count++;
    this.brig.moving = true;
    this.fade.style.opacity = 1;
    const fees = Math.min(run.fees || 0, run.haul || 0), carried = (run.haul || 0) - fees;
    run.confiscated = (run.confiscated || 0) + carried;
    run.haul = fees; L._updateLiveHudText?.();
    await new Promise(r => setTimeout(r, 1000));
    const at = this.brig.at = dryFor(BRIG, run.clockSec) > DRY_FOR ? BRIG : STORE;
    try {
      const [x, y, z] = at.cell;
      await this.teleport?.(x, y, z, at.face, at.deck);
    } catch (e) { console.warn('[Takedown] brig teleport', e); }
    this._lockBrig(true);
    this._postGuard(n);
    const late = run.clockSec >= GUARD_LEAVES;   // he throws you in and goes for the boats himself
    if (late) { n.isStaticCrowd = false; this.brig.guard = null; }
    this.brig.inside = true; this.brig.pick = 0; this.brig.moving = false; this.brig.since = 0;
    this.fade.style.opacity = 0;
    this._toast(at.name + ' · ' + money(carried) + ' confiscated · ' + (fees ? 'Your ' + money(fees) + ' contract pay is safe · ' : '') + (late ? 'No guard, he has run for the boats · Hold F at the door to pick the lock' : 'Hold F at the door to pick the lock while the guard looks away'));
  }

  _lockBrig(lock) {
    const i = this.L.interaction, portal = i?.shipLoader?.data?.portals?.find(q => q.id === (this.brig.at || BRIG).door);
    if (!portal) return;
    portal.locked = lock; portal.key = lock ? 'brig' : null;
    if (lock) i.setDoorOpen?.(portal.id, false);
    const M = this.L.match; if (M?.on && (lock || this.lockedIt)) M.net.ev('p.lock', { i: portal.id, on: lock ? 1 : 0 }); this.lockedIt = lock;
  }
  /** Somebody else's cell: shut and locked on this page too. Whoever is standing in it is locked in with them, and may pick it. */
  shut(id, lock) {
    const at = [BRIG, STORE].find((c) => c.door === id), i = this.L.interaction, q = at && i?.shipLoader?.data?.portals?.find((x) => x.id === id); if (!q) return;
    q.locked = lock; q.key = lock ? 'brig' : null; if (lock) this.L.match.quietly(() => i.setDoorOpen?.(id, false, true)); const b = this.brig;
    if (lock && !b.inside && this.p.currentRoom?.id === at.room && this.p.currentDeck === at.deck) Object.assign(b, { inside: true, at, pick: 0, since: 0, guard: null, freed: false });
  }

  // The man who caught you stands guard outside, looking up and down the corridor.
  _postGuard(n) {
    const { post: [x, y, z], deck } = this.brig.at;
    n.deck = deck;
    n.pos.set(x, this.L.shipLoader?.getDeckFloor?.(deck) ?? y, z);
    n.root.position.copy(n.pos);
    n.isStaticCrowd = true; n.huntSpeed = 0;
    this.brig.guard = n; this.brig.look = 0;
  }

  // He gives up his post: from now on he is one of the crew again.
  _guardLeaves(line) {
    const g = this.brig.guard;
    this.brig.guard = null; this.brig.listening = false;
    if (g && !g.down) g.isStaticCrowd = false;
    this._toast(line);
  }

  _brigTick(dt, keys) {
    const b = this.brig, p = this.p;
    if (!b.inside) return;
    const at = b.at || BRIG, now = this.L.run.clockSec;
    if (!b.freed && dryFor(at, now) < LET_OUT) {
      b.freed = true;
      this._lockBrig(false);
      this.L.interaction.setDoorOpen?.(at.door, true);
      this._guardLeaves('“Water! Every man for himself!” · The guard has unlocked the door and run. Get up the stairs');
    } else if (b.guard && now >= GUARD_LEAVES) this._guardLeaves('The guard has run for the boats · Hold F at the door to pick the lock');
    const g = b.guard;
    if (g && !g.down) {
      b.look += dt;
      // 5 s watching the corridor, 3 s turned to the door.
      const atDoor = (b.look % 8) > 5;
      g.facing = g.model.rotation.y = atDoor ? at.turn : (Math.floor(b.look / 8) % 2 ? 0 : Math.PI);
      b.listening = atDoor;
    } else b.listening = false;
    b.since = (b.since || 0) + dt;
    const room = this.L.shipLoader?.getRoomAt?.(p.currentDeck, p.position.x, p.position.z)?.id ?? p.currentRoom?.id;
    if (b.since > 1.5 && room && room !== at.room) {
      b.inside = false;
      if (g && !g.down) { g.isStaticCrowd = false; }
      if (b.freed) return;   // he let you go
      const H = this.L.heat; if (H) { H.reset(); H.forget(); H.value = 15; H._calm = 12; }   // they have what they wanted off you: a clean start
      this._toast('You are out · Nobody is looking for you yet');
      return;
    }
    const door = this.L.interaction?.shipLoader?.data?.portals?.find(q => q.id === at.door);
    const near = door && Math.hypot(p.position.x - door.pos[0], p.position.z - door.pos[2]) < 1.5;
    b.nearDoor = near;
    if (near && keys.KeyF && door.locked) {
      if (b.listening) { b.pick = Math.max(0, b.pick - dt * 0.5); b.heard = true; }
      else { b.pick += dt; b.heard = false; }
      if (b.pick >= PICK_SECS) {
        this._lockBrig(false);
        this.L.interaction.setDoorOpen?.(at.door, true);
        this.L.audio?.playTumblerLock?.();
        this._toast(g && !g.down ? 'Lock picked · The guard is right outside' : FAIR ? 'Lock picked · Slip out while you can' : 'Lock picked · Get to the boats');
      } else if ((b._tick = (b._tick || 0) + dt) > 0.45) { b._tick = 0; this.L.audio?.playDialTick?.(); }
    }
  }

  // ---- Bodies ---------------------------------------------------------------------------------------------
  _dragTick(dt, hit) {
    const p = this.p, raid = this.raid;
    if (this.busy) return;
    if (!this.drag) {
      if (hit('KeyF') && !this.brig.nearDoor) {
        const n = this._bodyNear();
        if (n) { this.drag = n; raid && (raid.drag = n); p.dragging = true; this._toast('Dragging · F drop · E beside a bed, closet, hiding spot or the rail'); }
      }
      return;
    }
    const n = this.drag;
    if (hit('KeyF') || p.currentDeck !== n.deck || p.activeStair || p.inLift || !n.down) return this._drop();
    if (hit('KeyZ')) return this._stow();
    const goal = p.position.clone();
    goal.x -= Math.sin(p.facing) * 0.55; goal.z -= Math.cos(p.facing) * 0.55;
    const v = goal.sub(n.pos); v.y = 0;
    if (v.length() > 0.012) {
      const b = n.pos.clone().add(v.clampLength(0, dt * 3.3));
      const q = raid.c.resolveCapsuleXZ(b.x, b.y, b.z, 0.25, 1.0, null, true);
      n.pos.x = q.x; n.pos.z = q.z;
      n.root.position.copy(n.pos);
    }
    n.facing = n.model.rotation.y = Math.atan2(p.position.x - n.pos.x, p.position.z - n.pos.z) + Math.PI;
    n.dragged = true;
    const pose = (k, x, z = 0) => p.anim?.model?.getObjectByName(k)?.rotation.set(x, 0, z);
    pose('Spine', 0.3); pose('Chest', 0.2);
    for (const s of [-1, 1]) { pose('Arm' + s, 0.35, -s * 0.5); pose('Elbow' + s, -0.3); }
  }

  _drop() {
    if (this.drag) this.drag.dragged = false;
    this.drag = null;
    if (this.raid) this.raid.drag = null;
    this.p.dragging = false;
  }

  // Tap E (or Z) while dragging: the nearest place to put them.
  _stow() {
    const n = this.drag, p = this.p, spot = this._stowSpot();
    if (!spot) { this._toast('Nowhere to hide them here · Find a bed, closet, hiding spot or the rail'); return; }
    if (spot.kind === 'sea') {
      n.overboard = true; n.stashed = { kind: 'sea' }; n.root.visible = false;
      if (!n.dead) n.dead = true, n.down = Infinity;
      this._drop();
      this._noise(p.position, 4);
      this._toast('Over the side · The sea keeps it');
      return;
    }
    if (spot.body && !spot.many) { this._toast('Someone is already in there'); return; }
    spot.body = n; n.stashed = spot; n.root.visible = false; n.found = false;
    if (n.ko) n.down = Math.max(n.down, 200);
    this._drop();
    this.L.audio?.playDoor?.(false);
    this._toast('Hidden ' + (spot.kind === 'bed' ? 'under the bed' : spot.kind === 'closet' ? 'in the closet' : spot.kind === 'stores' ? 'behind the stores' : 'out of sight'));
  }

  _stowSpot() {
    const p = this.p, raid = this.raid, room = p.currentRoom;
    if (room?.kind === 'promenade') {
      const hull = this.L.shipLoader?.data?.hull;
      const half = hull?.half_beam ?? hull?.beam / 2 ?? 11;
      if (Math.abs(p.position.x) > half - 2.2) return { kind: 'sea' };
    }
    // Crew store rooms: behind the crates, shelves or machinery.
    if (['stores', 'cargo', 'laundry', 'wardrobe', 'machinery'].includes(room?.kind)) return (room._stash ??= { kind: 'stores', room: room.id, body: null, many: true });
    const cabin = raid?.s?.cabins?.get(room?.id);
    if (cabin) { const t = nearby(raid); if (t) return t; }
    const m = (raid?.s?.markersByDeck?.get(p.currentDeck) || []).find(m => m.kind === 'hide' && Math.hypot(p.position.x - m.pos[0], p.position.z - m.pos[2]) < 2.2);
    if (m) return (m._stash ??= { kind: 'hide', room: m.room, x: m.pos[0], z: m.pos[2], body: null });
    return null;
  }

  _bodyNear() {
    const p = this.p;
    let best = null, d = 1.6;
    for (const n of this.bodies) {
      if (n.stashed || !n.down || n.deck !== p.currentDeck) continue;
      const l = n.pos.distanceTo(p.position);
      if (l < d) { d = l; best = n; }
    }
    return best;
  }

  _bodyTick(n, dt) {
    if (n.down) {
      const t = (performance.now() - (n.fallAt || 0)) / 1000;
      if (!n.stashed) this._pose(n, n.dragged ? 1 : smooth(t / 0.5), n.dragged);
      return;
    }
    // Woke up.
    this.bodies.delete(n);
    this._pose(n, 0);
    if (n.stashed?.body === n) n.stashed.body = null;
    if (n.stashed) { const r = this.raid?.s?.getRoomAt?.(n.deck, n.pos.x, n.pos.z); void r; }
    n.stashed = false; n.ko = false; n.found = false;
    n.isStaticCrowd = n._saved?.isStaticCrowd ?? false;
    n.waitTimer = 2;
    const here = n.deck === this.p.currentDeck;
    this.L.heat?.add?.(here ? 70 : 30);
    if (here) this._toast(n.name + ' came round · They know your face');
  }

  // Someone sees a body lying in the open.
  _discovery() {
    const p = this.p;
    for (const b of this.bodies) {
      if (b.stashed || b.found || b.deck !== p.currentDeck || this.drag === b) continue;
      const w = this.npcs.find(o => o !== b && !o.down && o.visible && o.deck === b.deck && o.pos.distanceTo(b.pos) < 8 &&
        this._looks(o, b.pos) && this.raid.c.sight(b.deck, eye(o.pos), new T.Vector3(b.pos.x, b.pos.y + 0.4, b.pos.z), 0.02) === 1);
      if (!w) continue;
      b.found = true;
      w.waitTimer = Math.max(w.waitTimer || 0, 2.5);
      const close = p.position.distanceTo(b.pos) < 7 && sees(this.raid, w, 9);
      if (b.dead) {
        this.L.heat?.add?.(close ? 100 : 45);
        this._toast(w.name + ' found a body' + (close ? ' · and you standing over it' : ''));
        if (close) this._dispatchGun();
      } else {
        this.L.heat?.add?.(close ? 80 : 30);
        this._toast(w.name + ' found ' + b.name + ' out cold');
      }
    }
  }

  // ---- Armed security: excessive force is met with a pistol ---------------------------------------------
  _dispatchGun() {
    const p = this.p;
    this.marked = p.anim?.currentSpec?.id || true;
    if (this.gun && !this.gun.n.down) return;
    const armed = this.npcs.filter(n => ARMED.includes(n.role) && !this.L.match?.theirs(n) && !n.down && n !== this.brig.guard);
    if (!armed.length) return;
    let n = armed.filter(o => o.deck === p.currentDeck).sort((a, b) => a.pos.distanceTo(p.position) - b.pos.distanceTo(p.position))[0];
    if (!n) {
      // Nobody armed on this deck: one comes down (or up) the nearest stairs out of view.
      n = armed[0];
      const st = (this.raid.c.stairs || []).filter(s => s.to_deck === p.currentDeck || s.from_deck === p.currentDeck)
        .map(s => s.to_deck === p.currentDeck ? s.top : s.bottom)
        .sort((a, b) => Math.hypot(a[0] - p.position.x, a[2] - p.position.z) - Math.hypot(b[0] - p.position.x, b[2] - p.position.z))
        .find(q => Math.hypot(q[0] - p.position.x, q[2] - p.position.z) > 10);
      if (!st) return;
      n.deck = p.currentDeck; n.pos.set(st[0], st[1], st[2]); n.root.position.copy(n.pos);
    }
    this.gun = { n, aim: 0, last: p.position.clone(), route: [], repath: 0, lost: 0, saved: { isStaticCrowd: n.isStaticCrowd } };
    n.isStaticCrowd = true;
    this.L.audio?.playDiscoverySting?.('high');
  }

  _gunTick(dt) {
    const g = this.gun, p = this.p;
    if (!g) return;
    const n = g.n;
    if (n.down) { this.gun = null; return; }
    if (this.dead) { n.huntSpeed = 0; return; }
    const sameDeck = n.deck === p.currentDeck;
    const visible = sameDeck && !p.isHiding && sees(this.raid, n, 22);
    const outfit = p.anim?.currentSpec?.id;
    if (visible && (this.marked === true || this.marked === outfit)) {
      g.lost = 0; g.last.copy(p.position);
      n.huntSpeed = 0;
      n.facing = n.model.rotation.y = Math.atan2(p.position.x - n.pos.x, p.position.z - n.pos.z);
      g.aim += dt;
      this._aimPose(n, smooth(g.aim / 0.4));
      if (g.aim >= AIM_SECS) { if (this.L.roll?.slip()) { g.aim = -0.7; n.bt29?.pistol?.fire(); this._gunshot(this.L.audio); this._toast('He missed · Get out of his sight'); } else this._shot(n); }
      return;
    }
    g.aim = Math.max(0, g.aim - dt * 2);
    this._aimPose(n, 0);
    g.lost += dt;
    // 14 s out of his sight: he stands down.
    if (g.lost > 14) {
      n.isStaticCrowd = g.saved.isStaticCrowd; this.gun = null; this.marked = null;
      this._toast('The armed officer has lost you');
      return;
    }
    if (!sameDeck) { n.huntSpeed = 0; return; }
    if ((g.repath -= dt) <= 0) { g.route = this.raid.path?.(n.pos, g.last, n.deck) || []; g.repath = 0.6; }
    while (g.route.length && Math.hypot(g.route[0].x - n.pos.x, g.route[0].z - n.pos.z) < 0.3) g.route.shift();
    if (n.pos.distanceTo(g.last) > 0.8) walk(this.raid, n, g.route[0] || g.last, dt, 2.9);
    else n.huntSpeed = 0;
    this.L.interaction?.npcTouchNearbyDoors?.(n.deck, n.pos.x, n.pos.z);
  }

  _shot(n) {
    const p = this.p, a = this.L.audio;
    this.gun.aim = 0;
    this.dead = { t: 0, by: n };
    n.bt29?.pistol?.fire();
    this._drop();
    this._gunshot(a);
    this._toast('');
    this.L.heat?._release?.();
    // Everyone else carries on.
  }

  _gunshot(a) {
    const ctx = a?.ctx;
    if (!ctx || a.muted) return;
    const t = ctx.currentTime, len = 0.5, buf = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6);
    const src = ctx.createBufferSource(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(5200, t); lp.frequency.exponentialRampToValueAtTime(400, t + 0.35);
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    src.buffer = buf; src.connect(lp); lp.connect(g); g.connect(a.compressor || ctx.destination); src.start(t);
  }

  _deathTick(dt) {
    const d = this.dead, p = this.p;
    d.t += dt;
    const m = p.anim?.model;
    if (m && !p.anim?.bt29) {
      const f = smooth(d.t / 0.6);
      m.rotation.set(-1.45 * f, 0, 0.2 * f, 'YXZ');
      m.position.y = 0.16 * f;
    }
    this._aimPose(d.by, d.t < 1.2 ? 1 : 0);
    if (d.t >= (this.L.match?.on ? 0.1 : 4.5) && !d.done) {
      d.done = true;
      this._finish('SHOT DEAD', 'Shot by ' + (d.by.name || 'ship security') + ' · Nobody stopped walking');
    }
  }

  _finish(eyebrow, title) {
    const m = this.p.anim?.model;
    this.L._caught?.(title.split(' · ')[0], { eyebrow, title });
    if (m && !this.p.anim?.bt29) { m.rotation.set(0, 0, 0); m.position.y = 0; }
    this.dead = null;
    document.body.classList.remove('td-busy');
  }

  // ---- Helpers --------------------------------------------------------------------------------------------
  _staggered(n) { return (n.stagger || 0) > 0; }
  _facingMe(n) {
    const p = this.p.position, d = Math.max(0.001, p.distanceTo(n.pos));
    return ((p.x - n.pos.x) * Math.sin(n.facing) + (p.z - n.pos.z) * Math.cos(n.facing)) / d >= 0.25;
  }
  _looks(o, q) {
    if (o.remote != null) return false;
    const dx = q.x - o.pos.x, dz = q.z - o.pos.z, d = Math.hypot(dx, dz) || 1;
    return (dx * Math.sin(o.facing) + dz * Math.cos(o.facing)) / d > 0.15 || d < 1.2;
  }
  // People with a clear view of what you are doing to n.
  _witnesses(n) {
    const p = this.p;
    return this.npcs.filter(o => o !== n && !o.down && o.visible && o.deck === p.currentDeck && o !== this.brig.guard &&
      o.pos.distanceTo(p.position) < (CREW.includes(o.role) ? 12 : 9) && this._looks(o, p.position) &&
      this.raid.c.sight(o.deck, eye(o.pos), eye(p.position), 0.02) === 1);
  }
  _noise(at, r) {
    for (const o of this.npcs) if (!o.down && o.visible && o.pos.distanceTo(at) < r) {
      o.waitTimer = Math.max(o.waitTimer || 0, 1.2);
      o.facing = o.model.rotation.y = Math.atan2(at.x - o.pos.x, at.z - o.pos.z);
    }
  }
  _toast(s) { if (s) this.L.hud?.showToast?.(s); }

  _prompt() {
    const p = this.p;
    let s = '';
    if (this.act) s = { choke: 'Choking ' + this.act.n.name + ' · move to let go', strike: 'Striking', kill: 'Killing' }[this.act.kind];
    else if (this.drag) { const sp = this._stowSpot(); s = 'F  Drop  ·  ' + (sp ? 'E  ' + (sp.kind === 'sea' ? 'Over the side' : 'Hide the body') : 'Find a bed, closet, hiding spot or the rail'); }
    else if (this.brig.inside && this.brig.nearDoor && this.L.interaction?.shipLoader?.data?.portals?.find(q => q.id === (this.brig.at || BRIG).door)?.locked)
      s = 'Hold F  Pick the lock  ·  ' + Math.floor(this.brig.pick / PICK_SECS * 100) + '%' + (this.brig.listening ? '  ·  THE GUARD IS LISTENING' : '');
    else if (this.gun && !this.dead) s = this.gun.aim > 0 ? 'OFFICER AIMING · Break his line of sight · ' + Math.max(0, AIM_SECS - this.gun.aim).toFixed(1) + 's' : 'An armed officer is hunting you · Change your clothes and stay out of sight';
    else { const b = this._bodyNear(); if (b) s = 'F  Drag ' + (b.dead ? 'the body' : b.name + ' · out ' + Math.ceil(b.down) + 's'); }
    document.body.classList.toggle('td-busy', !!(this.dead || this.act || this.struggle || this.brig.moving));
    if (this.dead) s = '';
    this.message = s;
    let el = document.getElementById('tdPrompt');
    if (!el) { el = document.createElement('div'); el.id = 'tdPrompt'; el.style.cssText = 'position:fixed;left:50%;bottom:118px;transform:translateX(-50%);z-index:30;font:600 13px Georgia,serif;letter-spacing:.12em;color:#fff4dc;text-shadow:0 1px 3px #000;pointer-events:none;text-transform:uppercase'; document.body.append(el); }
    if (el.textContent !== s) el.textContent = s;
    el.style.color = /AIMING|LISTENING/.test(s) ? '#ff8a72' : '#fff4dc';
  }

  // ---- Poses (procedural, on the 19-bone hand rigs) --------------------------------------------------------
  _bone(m, k) { return m?.getObjectByName(k); }
  _attackPose(kind, t) {
    const m = this.p.anim?.model;
    if (!m) return;
    const b = k => this._bone(m, k);
    if (kind === 'choke') {
      const u = smooth(t / 0.3);
      b('Spine')?.rotation.set(0.18 * u, 0, 0); b('Chest')?.rotation.set(0.12 * u, 0, 0);
      for (const s of [-1, 1]) { b('Arm' + s)?.rotation.set(-1.1 * u, 0, -s * 0.55 * u); b('Elbow' + s)?.rotation.set(-1.6 * u, 0, s * 0.4 * u); }
    } else if (kind === 'strike') {
      const wind = smooth(t / 0.22), hitu = smooth((t - 0.22) / 0.12);
      b('Chest')?.rotation.set(0, 0.5 * wind - 1.0 * hitu, 0);
      b('Arm1')?.rotation.set(-0.6 * wind - 0.9 * hitu, 0, 0.6 * wind - 0.5 * hitu);
      b('Elbow1')?.rotation.set(-1.8 * wind + 1.5 * hitu, 0, 0);
    } else {
      const u = smooth(t / 0.35), thrust = smooth((t - 0.35) / 0.2);
      b('Arm-1')?.rotation.set(-1.0 * u, 0, 0.4 * u); b('Elbow-1')?.rotation.set(-1.4 * u, 0, 0);
      b('Arm1')?.rotation.set(-0.5 * u - 0.8 * thrust, 0, -0.3 * u); b('Elbow1')?.rotation.set(-1.5 * u + 1.2 * thrust, 0, 0);
    }
  }
  _victimPose(n, kind, u) {
    const m = n.model, b = k => this._bone(m, k);
    if (!m) return;
    if (kind === 'choke') {
      const sag = smooth((u - 0.55) / 0.45);
      b('Head')?.rotation.set(-0.35 * smooth(u * 3), 0, 0);
      for (const s of [-1, 1]) { b('Arm' + s)?.rotation.set(-1.3 * smooth(u * 4) * (1 - sag), 0, -s * 0.3); b('Elbow' + s)?.rotation.set(-2.0 * smooth(u * 4) * (1 - sag), 0, 0); }
      for (const s of [-1, 1]) { b('Thigh' + s)?.rotation.set(-0.5 * sag, 0, 0); b('Knee' + s)?.rotation.set(0.9 * sag, 0, 0); }
      m.position.y = (n.homeY || 0) - 0.25 * sag;
    } else if (kind === 'strike') {
      b('Head')?.rotation.set(-0.6 * smooth((u - 0.4) / 0.3), 0.4, 0);
    } else {
      const sag = smooth((u - 0.5) / 0.5);
      b('Chest')?.rotation.set(0.5 * sag, 0, 0); b('Head')?.rotation.set(0.6 * sag, 0, 0);
      m.position.y = (n.homeY || 0) - 0.3 * sag;
    }
  }
  // Lying down: f 0..1. Dragged bodies lie on their back, head toward you.
  _pose(n, f, dragged = false) {
    const m = n.model;
    if (!m) return;
    if (!f) { m.rotation.order = 'XYZ'; m.rotation.x = m.rotation.z = 0; m.position.y = n.homeY || 0; return; }
    m.rotation.order = 'YXZ';
    if (dragged) { m.rotation.set(-1.5 * f, n.facing, 0); m.position.y = (n.homeY || 0) + 0.2 * f; }
    else { m.rotation.set(0, n.facing, 1.48 * f); m.position.y = (n.homeY || 0) + 0.19 * f; }
  }
  _grapple(m, t, side) {
    if (!m) return;
    const b = k => this._bone(m, k), w = side ? Math.sin(t * 9) * 0.12 : 0;
    b('Spine')?.rotation.set(side ? 0.2 : 0, w, 0);
    for (const s of [-1, 1]) { b('Arm' + s)?.rotation.set(side ? -1.2 + w * s : 0, 0, side ? -s * 0.3 : 0); b('Elbow' + s)?.rotation.set(side ? -0.9 : 0, 0, 0); }
  }
  _aimPose(n, f) {
    const m = n?.model;
    if (!m) return;
    if (n.bt29) { if (f > 0 || n.bt29.pistol) pistolOf(n.bt29).aim(f); return; }
    this._bone(m, 'Arm1')?.rotation.set(-1.5 * f, 0, 0.1 * f);
    this._bone(m, 'Elbow1')?.rotation.set(-0.05 * f, 0, 0);
  }

  state() {
    return {
      act: this.act && { kind: this.act.kind, t: +this.act.t.toFixed(2), n: this.act.n.name },
      struggle: this.struggle && { v: +this.struggle.v.toFixed(2), n: this.struggle.n.name, helpers: this.struggle.helpers || 0 },
      drag: this.drag?.name || null,
      bodies: [...this.bodies].map(n => ({ name: n.name, dead: !!n.dead, down: n.down === Infinity ? 'dead' : +n.down.toFixed(1), hidden: n.stashed?.kind || null, found: !!n.found })),
      brig: { ...this.brig, at: this.brig.at?.room, guard: this.brig.guard?.name },
      gun: this.gun && { n: this.gun.n.name, aim: +this.gun.aim.toFixed(2), lost: +this.gun.lost.toFixed(1) },
      dead: !!this.dead, marked: this.marked, prompt: this.message,
    };
  }
}

const money = n => '$' + Math.round(n).toLocaleString('en-US');
