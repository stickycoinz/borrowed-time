// Borrowed Time · Living Ship: the evacuation at the boats.
//
// At the 12:05 alarm the canvas comes off Lifeboats 1 and 2, an officer and a sailor take their posts at each,
// and passengers gather in two rows, women first. Every so often the officer waves the next one in; they climb
// over the side and sit down. The middle thwart stays free: that is the seat you buy. When a boat's time comes
// (Sinking.js LAUNCH) it swings out on its davits and goes down the ship's side with everyone in it.
//
// People reach Boat Deck by themselves (NPCManager.evacuate); this file only takes over from there.
import { THREE } from './three.js?v=20261223-wheel1';
import { floodEdge } from './ShipTilt.js?v=20261223-wheel1';
import { LAUNCH, BOATS_OPEN } from './Sinking.js?v=20261223-wheel1';

const WALL = -6.94;          // the wall you face at the top of the Grand Staircase
const FIRST = 10;          // voyage seconds from the alarm to the first person in
const LAST = 26;           // the boat is full this long before it lowers
const CLIMB = 1.7, SWING = 5, SINK = 0.62, DROP = 15;   // seconds, seconds, m/s, metres
// Where people sit: two to a thwart, facing the stern. The middle one (z 0) is yours.
const SEATS = [[-1.8, -.3], [1.8, .3], [-1.8, .3], [.9, -.36], [-.9, .36], [1.8, -.3], [-.9, -.36], [.9, .36]];
const SPOTS = 8;           // people waiting at each boat
const spot = (b, k) => [8.25 - 1.25 * (k >> 1), b.pos.y, b.pos.z + (k % 2 ? 2.45 : 1.2)];
const lerp = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);

const CALLS = ['Women and children first! Keep back from the rail!', 'Next, please. Mind the gunwale.', 'One at a time! There is room yet!',
  'Leave the bags, madam. Bags don’t swim.', 'Sit down in the boat! Sit down!', 'Steady there. Hold her steady while they step in.'];
const ORDERS = ['Everyone up to Boat Deck, please. Lifebelts on.', 'Leave your things. Up the Grand Staircase, all the way.',
  'This is no drill, sir. Boat Deck, starboard side.', 'Keep moving, please. No pushing on the stairs.'];

// On B and C, while people wait there (Holding.js).
const HOLDS = ['Wait here, please, until your boat is called.', 'Stay together. Stewards will take you up a few at a time.', 'The stairs are full, madam. Lifebelts on, and wait here.'];
const WAITING = ['How long do they mean to keep us here?', 'I only came back down for my jewel case.', 'The band is still playing. It can’t be serious.', 'They’ll call us. They said they would call us.', 'Is the floor sloping, or is it me?'];

// What people shout as they hurry past you, by how bad it has got.
const CRIES = [
  ['Which way to the boats?', 'Has anyone seen my daughter? She was right here!', 'They told us she couldn’t sink.', 'Hold my hand and don’t let go.', 'My wife is still in the cabin!'],
  ['She’s going down by the head! Look at the floor!', 'Leave the trunk, for God’s sake!', 'Up! Keep going up!', 'There aren’t enough boats. There aren’t enough!', 'Don’t stop on the stairs!'],
];
const WET = ['The water’s coming up the passage!', 'It’s on this deck! Run!', 'It’s freezing! Get to the stairs!'];

export class Muster {
  constructor(L) { this.L = L; this.crews = []; this._reset(); this._sign(); }

  // The Grand Staircase comes out facing a blank wall on Boat Deck: a brass-lettered board there says which way.
  _sign() {
    const c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = 1024; c.height = 256;
    x.fillStyle = '#10201c'; x.fillRect(0, 0, 1024, 256);
    x.strokeStyle = '#c9a35a'; x.lineWidth = 8; x.strokeRect(14, 14, 996, 228);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffe0a0';
    x.font = '600 104px Georgia,serif'; x.fillText('LIFEBOATS  →', 512, 104);
    x.font = '44px Georgia,serif'; x.fillText('Starboard side, by the door on your right', 512, 194);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const board = this.board = new THREE.Mesh(new THREE.BoxGeometry(2.8, .7, .05), [0, 1, 2, 3].map(() => new THREE.MeshStandardMaterial({ color: 0x4a2a18, roughness: .6 }))
      .concat(new THREE.MeshStandardMaterial({ map, roughness: .5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .25 }), new THREE.MeshStandardMaterial({ color: 0x4a2a18 })));
    board.name = 'Lifeboats sign'; board.position.set(-3.6, 16.35, WALL + .03);
    this.L.shipLoader.shipRoot.add(board);
  }

  _reset() { this.on = false; this.boats = []; this.crews = []; this.t = 0; this.say = 6; this.sayAt = 0; this._sort = 0; }

  // Everything back as it was before the alarm. People's places are NPCManager.resetVoyage's job.
  reset() {
    for (const c of this.crews) { c.n.post = null; }
    for (const b of this.boats) {
      for (const n of [...b.line, ...b.aboard]) this._free(n);
      this._stow(b);
      for (const q of b.covers || []) { q.mesh.setMatrixAt(q.i, q.m); q.mesh.instanceMatrix.needsUpdate = true; }
    }
    this._reset();
  }

  _free(n) { n.muster = null; n.aboard = null; n.seatHipFixed = undefined; n.huntSpeed = 0; }

  // Bring the hull back to the davits (the sinking scene and the ending take it from there).
  _stow(b) {
    for (const q of b.taken) { q.mesh.setMatrixAt(q.i, q.m); q.mesh.instanceMatrix.needsUpdate = true; }
    b.taken = [];
    if (b.group) { b.group.removeFromParent(); b.ropes.forEach(r => r.geometry.dispose()); b.group = null; }
    const c = this.L.raid?.c?.collidersById.get('col.' + b.name);
    if (c) c.active = true;
  }
  handOver() {
    for (const b of this.boats) this._stow(b);
    this.on = false;
  }

  // Every instance of these ship shapes that belongs to one boat.
  _parts(at, shapes) {
    const s = this.L.shipLoader, out = [];
    for (const mesh of s.loadedChunks.get('Boat.main')?.children || []) {
      const id = mesh.isInstancedMesh && shapes.find(k => s.shape(k) === mesh.geometry);
      if (!id) continue;
      for (let i = 0; i < mesh.count; i++) {
        const m = new THREE.Matrix4(); mesh.getMatrixAt(i, m);
        if (Math.abs(m.elements[12] - at[0]) < .3 && Math.abs(m.elements[14] - at[2]) < .3) out.push({ mesh, i, m, id });
      }
    }
    return out;
  }

  _busy(n) {
    const c = this.L.cast || {}, r = this.L.raid;
    return n.remote != null || n.owner != null || n.id < 13 || n.transit || n.casinoGuest || n.down || n.dead || n.ko || n.stashed || n.muster || n.post || n.errand || n.part || n === r?.quarry ||
      this.L.heat?.pursuit?.holds(n) || n === this.L.takedown?.brig?.guard || Object.values(c).flat().includes(n) ||
      (this.L.run.jobs || []).some(j => j.holder === n);
  }

  _open() {
    const L = this.L, all = L.npcManager.npcs;
    this.on = true;
    this.boats = L.boats.filter(b => b.hull && LAUNCH[b.name]).map(b => ({
      name: b.name, pos: b.pos, hull: b.hull, line: [], aboard: [], next: 0, state: 'load', t: 0, taken: [], group: null,
      covers: null, coverT: 0, ropes: [],
    }));
    if (L.match?.guest) return;      // who stands where is settled by the page that runs the ship
    // Posts: officers already up here first, then sailors, then men from the flooded decks nobody can see.
    const rank = n => (n.deck === 'Boat' ? 0 : n.visible ? 90 : ['Lower', 'F', 'E'].includes(n.deck) ? 10 : 40) + (n.role === 'officer' ? 0 : 1);
    const men = all.filter(n => ['officer', 'guard'].includes(n.role) && !this._busy(n)).sort((a, b) => rank(a) - rank(b));
    const posts = [];
    for (const dz of [3.55, -3.3]) for (const b of this.boats) posts.push({ b, x: 8.6, z: b.pos.z + dz, lead: dz > 0 });
    posts.forEach((q, k) => {
      const n = men[k]; if (!n) return;
      n.post = q; n.leaveAt = undefined; n.climbing = false; n.out = false; n.path = null; n.st = null; n.flight = null;
      if (n.deck !== 'Boat') { n.deck = 'Boat'; n.pos.set(q.x, q.b.pos.y, q.z); }
      this._stand(n, [q.x, q.b.pos.y, q.z], -Math.PI / 2);
      this.crews.push({ n, ...q });
    });
  }

  // Go there and wait there. A short wait, so anyone called away walks back.
  _stand(n, pos, heading) {
    const stop = { pos, heading, wait: 3 };
    n.routine = [stop, stop]; n.stopIdx = 0; n.waitTimer = 0; n._leg = null; n.isStaticCrowd = false;
    if (n.seated) { n.seated = false; n.seatHipFixed = undefined; }   // he may have been called up from a chair in the mess
  }

  _fill(b, clock) {
    const need = Math.min(SPOTS, SEATS.length - 1 - b.next);
    b.line = b.line.filter(n => { if (n.down || n.stashed || n.deck !== 'Boat') { n.muster = null; return false; } return true; });
    let changed = false;
    const lady = n => !!n.bt29?.tpl?.female, early = clock < BOATS_OPEN + 75;   // for the first quarter of an hour, few men get near
    while (b.line.length < need) {
      const n = this.L.npcManager.npcs.filter(o => o.role === 'passenger' && o.deck === 'Boat' && !o.hold && !o.stay && !o.seated && !o.isStaticCrowd &&
        !(o.climbing && !o.out) && !this._busy(o) && (lady(o) || !early || b.line.filter(q => !lady(q)).length < 3))
        .sort((p, q) => lady(q) - lady(p) || p.pos.distanceTo(b.pos) - q.pos.distanceTo(b.pos))[0];
      if (!n) break;
      n.muster = b; n.leaveAt = undefined; b.line.push(n); changed = true;
    }
    if (changed) {
      b.line.sort((p, q) => lady(q) - lady(p));   // the men stand back
      this._shuffle(b);
    }
  }
  _shuffle(b) {
    b.line.forEach((n, k) => {
      if (n.spot === k && n.routine[0]?.muster === b) return;
      n.spot = k; this._stand(n, spot(b, k), Math.PI / 2 + ((n.id * 37) % 7 - 3) * .09); n.routine[0].muster = b;
    });
  }

  _seatPos(b, k) { const [dz, dx] = SEATS[k], c = b.hull.center; return new THREE.Vector3(c[0] + dx, c[1], c[2] + dz); }

  _climb(b, n, k) {
    n.muster = b; n.isStaticCrowd = true; n.waitTimer = 0; n._leg = null; n.routine = [];
    n.leaveAt = undefined;
    n.aboard = { k, t: this.seen ? 0 : CLIMB, from: n.pos.clone(), to: this._seatPos(b, k) };
    b.aboard.push(n);
  }

  _riders(b, dt) {
    for (const n of b.aboard) {
      const a = n.aboard;
      if (n.seated) { if (b.group) { n.pos.copy(a.to).add(b.group.userData.off); } continue; }
      a.t += dt;
      const u = Math.min(1, a.t / CLIMB), s = smooth(u);
      n.pos.lerpVectors(a.from, a.to, s); n.pos.y += Math.sin(Math.PI * u) * .72;
      n.huntSpeed = u < 1 ? 1.1 : 0;
      const face = u < .7 ? Math.atan2(a.to.x - a.from.x, a.to.z - a.from.z) : 0;
      n.facing = n.model.rotation.y = lerp(n.facing, face, Math.min(1, dt * 8));
      if (u === 1) { n.seated = true; n.seatHipFixed = .51; if (n.bt29) { n.bt29.seatStyle = 'SitRest'; n.bt29.seatHip = .51; } n.facing = n.model.rotation.y = 0; n.pos.copy(a.to); }
    }
  }

  _call(n, line, secs = 3) {
    const L = this.L, p = L.player;
    if (!n || n.down || !n.visible || L.heat?.chase || L.isModalOpen?.() || n.pos.distanceTo(p.position) > 13) return false;
    L.hud?.showSubtitle?.(n.name || 'Officer', '“' + line + '”', secs);
    L.audio?.playNpcVoice?.(n.bt29?.tpl?.female ? 330 : 210);
    this.sayAt = this.t;
    return true;
  }
  _officer(b) { return this.crews.find(c => c.b.name === b.name && c.lead && !c.n.down)?.n; }

  _lower(b, dt) {
    if (!b.group) {
      // The sailor goes with his boat; the officer stays aboard the ship.
      const hand = this.crews.find(c => c.b.name === b.name && !c.lead && !c.n.down && c.n !== this.L.heat?.chase?.n);
      if (hand && !hand.gone && !this.L.match?.guest) { hand.gone = true; hand.n.post = null; this._climb(b, hand.n, SEATS.length - 1); return; }
      if (b.aboard.some(n => !n.seated) && !this.L.match?.guest) return;
      const c = b.hull.center, g = b.group = new THREE.Group();
      g.userData.off = new THREE.Vector3(); g.name = b.name + ' lowering';
      b.taken = this._parts(c, [36, 44]);
      for (const q of b.taken) {
        const part = new THREE.Mesh(q.mesh.geometry, q.mesh.material);
        q.m.decompose(part.position, part.quaternion, part.scale); part.castShadow = q.mesh.castShadow; part.receiveShadow = true; g.add(part);
        q.mesh.setMatrixAt(q.i, new THREE.Matrix4().makeScale(0, 0, 0)); q.mesh.instanceMatrix.needsUpdate = true;
      }
      const hemp = this._hemp ??= new THREE.MeshStandardMaterial({ color: 0x9c8560, roughness: .95 });
      b.ropes = [-3.2, 3.2].map(dz => {
        const r = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 1, 6), hemp); r.userData.dz = dz; g.add(r); return r;
      });
      this.L.shipLoader.loadedChunks.get('Boat.main')?.add(g);
      const col = this.L.raid?.c?.collidersById.get('col.' + b.name); if (col) col.active = false;
      b.line.forEach(n => this._free(n));
      this._call(this._officer(b), 'Lower away! Together now, handsomely!', 4);
      this.L.audio?.playDoorOpen?.();
    }
    b.t += dt;
    const out = smooth(Math.min(1, b.t / SWING)), fall = Math.max(0, b.t - SWING) * SINK, off = b.group.userData.off;
    off.set(2.05 * out, .55 * Math.sin(Math.PI / 2 * out) - fall, 0);
    // Children carry the ship's own coordinates, so the group moves by the offset alone.
    b.group.position.copy(off);
    const c = b.hull.center, top = 17.5 - off.y, low = c[1] + .55;
    for (const r of b.ropes) { r.position.set(c[0], (top + low) / 2, c[2] + r.userData.dz); r.scale.y = top - low; }
    if (fall > DROP) {
      b.state = 'away'; b.group.visible = false;
      for (const n of b.aboard) { n.stashed = true; n.visible = n.root.visible = false; }
      const o = this.crews.find(q => q.b.name === b.name && q.lead);
      const left = this.boats.find(q => q.state === 'load');
      if (o && left && !o.n.down) this._stand(o.n, [6.2, b.pos.y, left.pos.z - 1.6], 0);   // helps hold the crowd at the other boat
    }
  }

  update(dt, clock) {
    const L = this.L;
    this.board.visible = ['A', 'Boat'].includes(L.player.currentDeck);
    if (clock < BOATS_OPEN || !L.boats || !L.npcManager?.evacuating) return;
    if (!this.on) this._open();
    this.t += dt;
    for (const { n } of this.crews) if (n.seated && n.post && !n.errand && !n.aboard) { n.seated = false; n.seatHipFixed = undefined; }   // nobody sits on the air at his post
    this.seen = L.match?.on ? L.match.world.players().some(p => p.deck === 'Boat') : L.player.currentDeck === 'Boat';
    for (const b of this.boats) {
      if (!b.covers && L.shipLoader.loadedChunks.get('Boat.main')) b.covers = this._parts(b.hull.center, [43]);
      if (b.covers && b.coverT < 1) {   // the canvas is dragged off toward the bow
        b.coverT = Math.min(1, b.coverT + (this.seen && clock < BOATS_OPEN + 8 ? dt / 2.2 : 1));
        const k = smooth(b.coverT), at = b.hull.center[2] - 3.4 * k;
        for (const q of b.covers || []) {
          const m = q.m.clone().premultiply(new THREE.Matrix4().makeTranslation(0, 0, -b.hull.center[2])).premultiply(new THREE.Matrix4().makeScale(1, 1, 1 - k))
            .premultiply(new THREE.Matrix4().makeTranslation(0, 0, at));
          q.mesh.setMatrixAt(q.i, k === 1 ? new THREE.Matrix4().makeScale(0, 0, 0) : m); q.mesh.instanceMatrix.needsUpdate = true;
        }
      }
      if (b.state === 'away') continue;
      if (L.match?.guest) { L.match.world.boat(this, b, dt); continue; }
      this._riders(b, dt);
      const at = LAUNCH[b.name];
      if (b.state === 'load') {
        if ((b.fillT = (b.fillT || 0) - dt) <= 0) { b.fillT = 1; this._fill(b, clock); this._shuffle(b); }
        const seats = SEATS.length - 1, due = lerp(BOATS_OPEN + FIRST, at - LAST, b.next / (seats - 1));
        const n = b.line[0];
        // Seen, they must have reached the front of the line; late ones go as soon as they arrive.
        if (b.next < seats && clock >= due + (n?.bt29?.tpl?.female ? 0 : 14) && n && !b.aboard.some(o => !o.seated) && (!this.seen || n.pos.distanceTo(new THREE.Vector3(...spot(b, 0))) < 1)) {
          b.line.shift(); this._climb(b, n, b.next++); this._shuffle(b);
          this._call(this._officer(b), b.next === seats ? 'That’s all but one! One more, and no pushing!' : CALLS[(b.next + b.name.length * 3) % CALLS.length]);
        }
        if (clock >= at && L.boarding?.boat.name !== b.name) { b.state = 'lower'; b.t = 0; }
      } else this._lower(b, dt);
    }
    // Below, passengers call out as they pass.
    if (!this.seen && this.t - this.sayAt > 9) {
      const p = L.player, near = L.npcManager.npcs.filter(o => o.role === 'passenger' && o.visible && !o.down && !o.stashed && !o.seated && !o.stay && (o.huntSpeed || 0) + (o.climbing ? 1 : 0) > 0.5 && o.pos.distanceTo(p.position) < 8);
      const wait = L.npcManager.npcs.filter(o => o.held && o.visible && !o.down && o.pos.distanceTo(p.position) < 7);
      if (near.length || wait.length) {
        const held = wait.length > 0 && (!near.length || Math.random() < .6), from = held ? wait : near;
        const list = held ? WAITING : floodEdge(p.currentDeck, clock) != null ? WET : CRIES[clock >= 240 ? 1 : 0];
        const n = from[Math.floor(Math.random() * from.length)];
        this._call(n, list[(this._c = (this._c ?? -1) + 1) % list.length], 3);
      }
    }
    // Below, the crew send people up.
    if (!this.seen && this.t - this.sayAt > 24) {
      const p = L.player, n = L.npcManager.npcs.find(o => ['steward', 'officer', 'guard', 'waiter'].includes(o.role) && o.visible && !o.down && !o.stashed && o.pos.distanceTo(p.position) < 7);
      const lines = L.npcManager.npcs.some(o => o.held && o.deck === p.currentDeck) ? HOLDS : ORDERS;
      if (n) this._call(n, lines[(this._o = (this._o ?? -1) + 1) % lines.length], 3.4);
    }
  }

  state() { return { on: this.on, posts: this.crews.map(c => [c.n.id, c.b.name, c.lead, +c.n.pos.distanceTo(new THREE.Vector3(c.x, c.b.pos.y, c.z)).toFixed(1)]),
    boats: this.boats.map(b => ({ name: b.name, state: b.state, aboard: b.aboard.length, seated: b.aboard.filter(n => n.seated).length, line: b.line.map(n => n.id + (n.bt29?.tpl?.female ? 'f' : '')).join(' ') })) }; }
}
