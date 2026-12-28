// Borrowed Time · Hiding in cabin wardrobes and under beds during a voyage.
//
//   E beside a wardrobe or a bed gets in; E again gets out. The view moves inside (Conceal.js peek).
//   Crew who can see you: you can't get in. A guest who sees you get in shouts for a steward, and tells him where.
//   If whoever is after you lost you in this cabin or at its door, he comes in and looks in one place
//   (both, once heat reaches 85). You can slip out while his back is turned.
//   He goes straight to your spot if you were told on, if he was right behind you, or if you were already
//   found in that kind of place this voyage. In a cabin with only one place he looks there half the time.
//   Hold F in a wardrobe to change into other clothes you own: crew who knew your face (Heat.js) forget it.
import { THREE as T } from './three.js?v=20261223-wheel1';
import { sees, walk } from './Social.js?v=20261223-wheel1';
import { nearby, tuckIn, approaches, follow } from './Conceal.js?v=20261223-wheel1';
import { floodDepth } from './ShipTilt.js?v=20261223-wheel1';

const CREW = ['steward', 'officer', 'guard'];
const NAME = { bed: 'under the bed', closet: 'in the wardrobe' };
const FIND_AT = { bed: 2.1, closet: 1.7 }, CHECK_SECS = { bed: 3.6, closet: 3.2 };
const DRESS_SECS = 3;
const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

export class Hiding {
  constructor(living) { this.L = living; this.reset(); }

  reset() {
    this.foundIn = new Set();   // kinds of place he has already pulled you out of
    this.swing = null;          // wardrobe door opening as you climb in or out
    this.tip = null;            // room id a guest saw you hide in
    if (this.L.player?.shelter) this.L.player.setHiding(false);
  }

  get spot() { return this.L.player?.shelter?.spot || null; }

  // The bed or wardrobe in reach, for the E prompt.
  near() {
    const L = this.L, p = L.player;
    if (!L.raid || p.isHiding || L.takedown?.busy || L.takedown?.drag) return null;
    return nearby(L.raid) || null;
  }

  enter(t) {
    const L = this.L, raid = L.raid, p = L.player, c = L.heat.chase;
    if (t.body) return { ok: false, message: 'Someone is already in there' };
    if (this._depth() > (t.kind === 'bed' ? 0.2 : 0.7)) return { ok: false, message: 'The water is too deep to hide here' };
    const seen = L.npcManager.npcs.filter(n => n.visible && !n.down && !n.stashed && n.deck === p.currentDeck && sees(raid, n, CREW.includes(n.role) ? 12 : 7));
    const crew = seen.find(n => CREW.includes(n.role));
    if (crew) return { ok: false, message: crew.name + ' can see you · Break their line of sight first' };
    if (seen.length) this.tip = t.room;
    if (c) c.known = !!seen.length || (!c.searching && c.seen < 1);
    else if (seen.length) L.heat.theft(seen);
    tuckIn(raid, t);
    if (t.kind === 'closet') this.swing = { t, age: 0, hold: 0 };
    return { ok: true, message: seen.length ? seen[0].name + ' saw you hide ' + NAME[t.kind] : 'Hidden ' + NAME[t.kind] + ' · E to get out' };
  }

  leave() {
    const t = this.spot;
    if (!t) return false;
    this.L.player.setHiding(false);
    if (t.kind === 'closet') this.swing = { t, age: 0, hold: 0.3 };
    return true;
  }

  _depth() { return floodDepth(this.L.player.currentDeck, this.L.run.clockSec, this.L.player.position.z); }

  update(dt) {
    const w = this.swing;
    if (w && (w.age += dt) > w.hold + 0.6) this.swing = null;
    const t = this.spot;
    if (t && this._depth() > (t.kind === 'bed' ? 0.2 : 0.7)) { this.leave(); this.L.hud?.showToast?.('Water is coming in · You had to get out'); }
    // Hold F in a wardrobe: put on other clothes you own, and the crew who knew your face lose it.
    const L = this.L, held = !!L.keys?.KeyF;
    if (!held) this.dressed = false;
    if (this.spot?.kind === 'closet' && held && !this.dressed && !L.heat?.chase?.sweep) {
      this.dress = (this.dress || 0) + dt;
      if (this.dress >= DRESS_SECS) {
        this.dress = 0; this.dressed = true;
        L.hud?.showToast?.(L.changeClothes(true).message);
      }
    } else this.dress = 0;
  }

  // Which wardrobe doors stand open, and how far (Inspection.js animateCabinets).
  doors() {
    const out = [], w = this.swing, n = this.L.heat?.chase?.n;
    if (n?.check?.t.kind === 'closet') out.push([n.check.t, n.pull || 0]);
    if (w && w.t !== n?.check?.t) out.push([w.t, w.age < w.hold ? 1 : Math.max(0, 1 - (w.age - w.hold) * 1.8)]);
    return out;
  }

  // One line for the bottom of the screen while you are inside.
  line() {
    const s = this.L.heat?.chase?.sweep, n = this.L.heat?.chase?.n;
    if (this.spot?.kind === 'closet' && !s) return this.dress > 0 ? 'CHANGING  ' + '▮'.repeat(Math.ceil(this.dress / DRESS_SECS * 8)) : 'HOLD  F   /   CHANGE CLOTHES      E   /   GET OUT';
    if (!this.spot || !s) return '';
    const who = n.name.toUpperCase() + ' ';
    if (s.stage === 'come') return who + 'IS COMING IN';
    if (s.stage === 'out') return who + 'IS LEAVING';
    return who + (n.check ? n.check.t === this.spot ? 'IS LOOKING IN HERE' : 'IS LOOKING ' + NAME[n.check.t.kind].toUpperCase() + '' : 'IS SEARCHING THE CABIN');
  }

  pin(c) {
    const s = c.sweep;
    return c.n.name + ' · ' + (s.stage === 'come' ? 'coming in' : s.stage === 'out' ? 'leaving' : c.n.check ? 'looking ' + NAME[c.n.check.t.kind] : 'searching the cabin');
  }

  // Heat._hunt asks this every frame. True: the search is running and drives him this frame.
  hunt(c, dt) {
    const L = this.L, raid = L.raid, p = L.player, n = c.n;
    if (c.sweep) {
      if (sees(raid, n, 9)) { this.stop(c); c.lost = 0; if (c.searching) L.heat._spotted(); else c.last.copy(p.position); return false; }
      this._sweep(c, dt);
      return true;
    }
    // He heard you pick this lock: he looks inside even if you are only standing in there.
    const t = this.spot || (c.noise && p.currentRoom?.id === c.noise.room ? c.noise : null);
    if (!t || c.swept === t) return false;
    const rec = raid.s.cabins.get(t.room), at = c.searching ? c.scene : c.last;
    const doors = (raid.s.data.portals || []).filter(q => q.leaf && (q.a === t.room || q.b === t.room));
    const door = doors.sort((a, b) => Math.hypot(a.pos[0] - n.pos.x, a.pos[2] - n.pos.z) - Math.hypot(b.pos[0] - n.pos.x, b.pos[2] - n.pos.z))[0];
    c.swept = t;
    const here = raid.s.getRoomAt(n.deck, at.x, at.z)?.id === t.room || doors.some(q => Math.hypot(q.pos[0] - at.x, q.pos[2] - at.z) < 2.5);
    if (!door || !here) return false;
    const toward = rec.center.clone().sub(new T.Vector3(...door.pos)).setY(0), q = door.dx > door.dz;
    // Step straight in through the doorway, not towards the middle of the room.
    const dir = q ? new T.Vector3(0, 0, Math.sign(toward.z) || 1) : new T.Vector3(Math.sign(toward.x) || 1, 0, 0);
    const inside = new T.Vector3(door.pos[0], n.pos.y, door.pos[2]).addScaledVector(dir, 0.75);
    c.sweep = { stage: 'come', t: 0, rec, door, inside, from: new T.Vector3(door.pos[0], n.pos.y, door.pos[2]).addScaledVector(dir, -0.8), route: [], repath: 0 };
    return true;
  }

  _to(c, goal, dt, speed) {
    const s = c.sweep, n = c.n, raid = this.L.raid;
    if (Math.hypot(goal.x - n.pos.x, goal.z - n.pos.z) < 0.3) return true;
    if ((s.repath -= dt) <= 0) { s.route = raid.path(n.pos, goal, n.deck); s.repath = 0.5; }
    while (s.route.length && Math.hypot(s.route[0].x - n.pos.x, s.route[0].z - n.pos.z) < 0.25) s.route.shift();
    const near = Math.hypot(s.door.pos[0] - n.pos.x, s.door.pos[2] - n.pos.z);
    if (near < 1.3 && !raid.i.doorStates.get(s.door.id)) raid.i.setDoorOpen(s.door.id, true, true);
    walk(raid, n, near < 1.2 || !s.route.length ? goal : s.route[0], dt, speed);
    return false;
  }

  _sweep(c, dt) {
    const L = this.L, raid = L.raid, p = L.player, n = c.n, s = c.sweep;
    s.t += dt; n.waitTimer = 1;
    const next = stage => { s.stage = stage; s.t = 0; s.repath = 0; };
    if (s.stage === 'come') {
      if (this._to(c, s.inside, dt, (c.searching ? 2.5 : 3) * (L.phase?.chase || 1))) next('look');
      else if (s.t > 16) next('out');
      return;
    }
    if (s.stage === 'look') {          // a moment to look round before he picks a place
      n.huntSpeed = 0;
      n.facing = n.model.rotation.y = Math.atan2(s.rec.center.x - n.pos.x, s.rec.center.z - n.pos.z) + Math.sin(s.t * 3.2) * 0.7;
      if (s.t < 1.3) return;
      s.plan = this._plan(c, approaches(raid, n, s.rec).filter(o => o.path?.length));
      return next(s.plan.length ? 'walk' : 'out');
    }
    if (s.stage === 'walk') {
      s.steps ??= s.plan[0].path.slice();
      if (follow(raid, n, s.steps, dt) || s.t > 7) { n.check = s.plan.shift(); s.steps = null; next('check'); }
      return;
    }
    if (s.stage === 'check') {
      const t = n.check.t, bed = t.kind === 'bed', end = CHECK_SECS[t.kind];
      n.huntSpeed = 0;
      n.facing = n.model.rotation.y = Math.atan2(t.x - n.pos.x, t.z - n.pos.z);
      n.inspection = smooth(Math.min(s.t * 2, (end - s.t) * 2));
      const was = n.pull || 0;
      n.pull = bed ? 0 : smooth(Math.min((s.t - 0.5) * 1.3, (end - s.t) * 1.6));
      if (!bed && was < 0.1 && n.pull >= 0.1 && s.t < 1.5) L.audio?.playDoor?.(true);
      if (this.spot === t) p.shelter.watch = n;
      if (s.t >= FIND_AT[t.kind] && this.spot === t) return this._found(c, t);
      if (s.t >= FIND_AT[t.kind] && t.body) this._bodyFound(n, t);
      if (s.t < end) return;
      n.inspection = n.pull = 0; n.check = null;
      if (!s.plan.length) return next('out');
      // The next place: walk there from where he stands now.
      const now = approaches(raid, n, s.rec).find(o => o.t === s.plan[0].t);
      if (now) s.plan[0] = now;
      return next('walk');
    }
    // 'out': back into the passage before his round starts again.
    if (this._to(c, s.from, dt, 1.9) || s.t > 12) {
      const code = s.rec.room.name || 'the cabin';
      this.stop(c);
      L.heat._escape(`${n.name} found nobody in ${code}.`);
    }
  }

  _plan(c, options) {
    const hot = this.L.heat.value >= 85, mine = options.find(o => o.t === this.spot);
    const others = options.filter(o => o !== mine);
    if (mine && (c.known || this.tip === mine.t.room || this.foundIn.has(mine.t.kind))) return [mine];
    if (!others.length) return Math.random() < 0.5 ? options : [];
    const list = Math.random() < 0.5 ? [...options] : [...options].reverse();
    return hot ? [others[0], ...list.filter(o => o !== others[0])] : list.slice(0, 1);
  }

  _found(c, t) {
    const L = this.L, p = L.player, n = c.n, raid = L.raid;
    this.foundIn.add(t.kind);
    this.stop(c);
    this.leave();
    // Out in front of him, at arm's length.
    const at = raid.c.resolveCapsuleXZ(n.pos.x + Math.sin(n.facing) * 0.62, p.position.y, n.pos.z + Math.cos(n.facing) * 0.62, 0.28, 1.7, null, true);
    if (Math.hypot(at.x - n.pos.x, at.z - n.pos.z) > 0.4) { p.position.x = at.x; p.position.z = at.z; }
    L.heat.value = Math.max(L.heat.value, 70);
    L.audio?.playDiscoverySting?.('high');
    L.hud?.showToast?.(`${n.name} found you ${NAME[t.kind]}`);
    L.heat._release();
    if (L.takedown) L.takedown.grabbed(n); else L.heat._caught?.();
  }

  // Look at a struggle side-on, from whichever side has more room: from behind, one of you hides the other.
  sideOn(n) {
    const L = this.L, p = L.player, raid = L.raid, eye = p.position.clone().setY(p.position.y + 1.4), yaws = [1.25, -1.25, 1.75, -1.75].map(a => n.facing + a);
    const room = y => raid.c.sight(p.currentDeck, eye, eye.clone().add(new T.Vector3(Math.sin(y) * 2.6, 0.2, Math.cos(y) * 2.6)), 0.15);
    // No room at the sides (a corridor): over your shoulder instead, so you see their face.
    const score = new Map([...yaws.map(y => [y, room(y)]), ...[0.5, -0.5].map(a => [n.facing + a, 0.7 * room(n.facing + a)])]);
    return [...score].sort((a, b) => b[1] - a[1])[0][0];
  }

  _bodyFound(n, t) {
    const b = t.body;
    t.body = null; b.stashed = null; b.root.visible = true;   // Takedown.js takes it from here: he sees them on the floor
    this.L.hud?.showToast?.(`${n.name} found ${b.name} ${NAME[t.kind]}`);
  }

  // End a search part-way: put down whatever he was doing.
  stop(c) {
    const n = c.n;
    if (this.L.player?.shelter?.watch === n) this.L.player.shelter.watch = null;
    if (c.sweep) { n.inspection = n.pull = 0; n.check = null; n.huntSpeed = 0; }
    c.sweep = null;
    this.tip = null;
  }
}
