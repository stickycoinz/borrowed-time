// Borrowed Time · Living Ship heat and getting caught.
//
// Heat (0-100) is what the ship thinks of you. It lives in npcManager.suspicion so the HUD bar and the
// heartbeat already follow it.
//
//   Raised by   a lift someone saw, a fumbled lift, a botched conversation, a safe slip,
//               taking loot in view of someone, loitering near crew in crew-only spaces.
//   Falls       1.5 a second, 8 while hidden. Never while a steward is after you.
//   At 50       the nearest steward, officer or sailor on your deck comes for you (WANTED).
//   Seen        a theft seen by crew: that man comes for you at once (WANTED).
//   stealing    a theft seen by a guest: they shout, and the nearest crewman comes to LOOK where it happened.
//               He only gives chase if he spots you, so walk off, blend in or change deck before he arrives.
//               No crew on the deck: nobody comes, but the heat stays on you.
//   Escape      stay out of their sight for 5 s, get 12 m ahead of them for as long, or hide where they can't see you go in.
//               Heat drops to 35. Stairs don't end it by themselves: they follow (Pursuit.js), but well ahead you lose them there.
//               On another deck nobody has heard yet: walk, and only crew who know your face will stop you.
//   Caught      they keep a hand on you for 1.6 s (stay within 1.3 m in view): a struggle (Takedown.js), and
//               they tear part of the haul off you.
//   Faces       crew who have chased or held you know your face (run.faces) until you have kept out of trouble for
//               75 s. Let one get a good look at you before that and it starts again. Blend in, keep away, or change clothes.
import { sees, walk } from './Social.js?v=20261223-wheel1';
import { Pursuit } from './Pursuit.js?v=20261223-wheel1';

export const WANTED_AT = 50;
const COOL_TO = 35;
const DECAY = 1.5, DECAY_HIDDEN = 8;
const LOSE_AFTER = 5;
const GRAB_RANGE = 1.3, GRAB_SEC = 1.6;
const CHASE_SPEED = 3.0;   // faster than a brisk walk (2.4), slower than a sprint (4.9)
const CREW = ['steward', 'officer', 'guard'];
const BLEND_CREW_RANGE = 2.5;   // blended: crew still notice you this close

const SHOUT_AFTER = 1.3;            // a guest needs a moment to believe what they saw
const LOOK_SPEED = 2.7, LOOK_RANGE = 8, LOOK_MAX = 26;
// He knows where it happened, not who did it. Seconds of being watched before he is sure it was you:
// standing where it happened, running or sneaking, or crowding him. Walking away calmly gives nothing away.
const LOOK_HEADSTART = 2.5, SURE_SPOT = 1.2, SURE_RUN = 0.5, SURE_CLOSE = 2.5, SPOT_R = 2.5;
const CHASE_SIGHT = 12;   // further ahead than this, one back among many, the man after you loses you
const FACE_FADES = 75;    // seconds without a chase before the crew stop looking for your face
const FACE_RANGE = 9, FACE_CALM = 15;   // how far off crew know you again; seconds of peace after a chase
const AGAIN = ['You again! Stop right there!', 'That is the one! Stop!', 'I know that face! Hold it!'];
const isCrew = (n) => CREW.includes(n.role);
const SHOUTS = ['Thief! Stop that thief!', 'That one! Hand in a pocket, I saw it!', 'Steward! Steward! A thief!', 'I saw that! Somebody stop them!'];
const ORDERS = ['You there! Stop!', 'Hold it! Turn out your pockets!', 'Stop, thief!'];

/**
 * Would `o` notice a hand going into `mark`'s pocket (at `pocket`), with the thief standing at `me`?
 * One rule for the prompt, the wheel's WITNESS count and the theft itself.
 *  - Guests notice up to 4 m, crew 6 m; people sitting at a table mind their plates (2.2 m).
 *  - Only what is in front of them counts: about 50 degrees either side for guests, 65 for crew.
 *  - Bodies hide it: yours, or the mark's own, between their eyes and the pocket.
 */
export function noticesLift(c, o, mark, me, pocket, watch = 1) {
  if (o === mark || o.remote != null || o.lured > 0 || o.down || o.stashed || !o.visible || o.deck !== mark.deck || Math.abs(o.pos.y - mark.pos.y) > 1.25) return false;
  const crew = isCrew(o), dx = pocket.x - o.pos.x, dz = pocket.z - o.pos.z, d = Math.hypot(dx, dz);
  if (d > (crew ? 6 : (o.seated ? 2.2 : 4) * watch)) return false;
  if ((dx * Math.sin(o.facing) + dz * Math.cos(o.facing)) / (d || 1) < (crew ? 0.42 : 0.64)) return false;
  for (const b of [me, mark.pos]) {
    const t = ((b.x - o.pos.x) * dx + (b.z - o.pos.z) * dz) / (d * d || 1);
    if (t > 0.05 && t < 0.99 && Math.hypot(o.pos.x + dx * t - b.x, o.pos.z + dz * t - b.z) < 0.24) return false;
  }
  return c.sight(o.deck, { x: o.pos.x, y: o.pos.y + 1.45, z: o.pos.z }, pocket, 0.02) === 1;
}

export class Heat {
  constructor(living) {
    this.L = living;
    this.chase = null;
    this.pursuit = new Pursuit(this);
    this.cry = null;     // a guest who saw a theft and is about to shout
    this._seek = 0;
    const mk = () => {
      const pin = document.createElement('div');
      pin.className = 'ls-world-pin mark hunt';
      pin.hidden = true;
      pin.innerHTML = '<span class="ls-pin-diamond">◆</span><span class="ls-pin-label"></span>';
      document.body.append(pin);
      return pin;
    };
    this.pin = mk();
    this.cryPin = mk();
    this.facePins = [mk(), mk(), mk()];
    this.know = new Map();   // crewman -> 0..1, how sure he is that it is you again
    this._calm = 0;
  }

  // ---- Crew remember you ----
  get faces() { const r = this.L.run; return r ? (r.faces ??= new Set()) : new Set(); }
  remember(n) { if (n && isCrew(n)) { this.faces.add(n); this._quiet = 0; } }
  forget() { this._quiet = 0; this.faces.clear(); this.know.clear(); }

  _faceTick(dt) {
    const L = this.L, p = L.player, faces = this.faces;
    if (this._calm > 0) this._calm -= dt;
    if (faces.size && !L.takedown?.struggle && (this._quiet = (this._quiet || 0) + dt) >= FACE_FADES) { this.forget(); L.hud?.showToast?.('The crew have stopped looking for you'); return; }
    if (!faces.size || p.isHiding || L.takedown?.struggle || L.boarding) return;
    for (const n of faces) {
      // Men at the lifeboats have their hands full.
      const d = n.pos.distanceTo(p.position);
      const on = this._calm <= 0 && this._able(n) && !n.post && d < FACE_RANGE && (!L.raid.blending || d < BLEND_CREW_RANGE) && sees(L.raid, n, FACE_RANGE);
      let k = this.know.get(n) || 0;
      k = on ? k + dt / (0.8 + 2.4 * Math.max(0, d - 1.5) / (FACE_RANGE - 1.5)) : Math.max(0, k - dt * 0.4);
      this.know.set(n, k);
      if (k < 1) continue;
      this.know.clear();
      this.value = Math.max(this.value, 60);
      this._say(n, AGAIN);
      this._start(n);
      L.hud?.showToast?.(`${n.name} knows your face · Run, or hide (E). Change clothes in a wardrobe and they forget`);
      return;
    }
  }

  // A warning over the ones who would know you, so you can keep out of their way.
  _facePinTick() {
    const L = this.L, p = L.player, hide = this.chase || L.isModalOpen() || L.takedown?.busy || !this.faces.size;
    const near = hide ? [] : [...this.faces].filter((n) => this._able(n) && !n.post && n.pos.distanceTo(p.position) < 16)
      .sort((a, b) => a.pos.distanceTo(p.position) - b.pos.distanceTo(p.position));
    this.facePins.forEach((pin, i) => {
      const n = near[i];
      if (!n) { pin.hidden = true; return; }
      const k = this.know.get(n) || 0, s = n.name + ' · KNOWS YOU' + (k > 0.05 ? ' ' + '▮'.repeat(Math.min(5, Math.ceil(k * 5))) : '');
      if (pin.lastChild.textContent !== s) pin.lastChild.textContent = s;
      L._placePin(pin, n.pos, 2.15, true, n.deck);
    });
  }

  /** Someone saw you steal (or fumble). `seen`: the witnesses. Returns true if anyone will act on it. */
  theft(seen, delay = SHOUT_AFTER) {
    const L = this.L, p = L.player;
    seen = (seen || []).filter((n) => n && !n.down && !this.squared(n));
    if (L.hunter && !L.takedown?.busy) seen = L.hunter.theft(seen);   // the detective says nothing (Hunter.js)
    if (!seen.length || L.takedown?.busy) return false;
    this.deck = p.currentDeck; this.where = p.position.clone();
    const near = (a, b) => a.pos.distanceTo(p.position) - b.pos.distanceTo(p.position);
    const crew = seen.filter((n) => isCrew(n) && this._able(n)).sort(near)[0];
    if (crew) {
      this.remember(crew);
      this.value = Math.max(this.value, 70);
      if (this.chase && !this.chase.searching) { this.chase.last.copy(p.position); this.chase.lost = 0; return true; }
      this._release();
      this._say(crew, ORDERS);
      this._start(crew);
      return true;
    }
    this.value = Math.min(WANTED_AT - 1, this.value + Math.min(30, 12 * seen.length));
    if (this.chase || this.cry) { if (this.chase) this.chase.last.copy(p.position); return true; }
    const n = seen.sort(near)[0];
    this.cry = { n, t: delay, wait: 10, at: p.position.clone(), deck: p.currentDeck, shouted: false };
    return true;
  }

  _say(n, lines) {
    this.L.hud?.showSubtitle?.(n.name || n.role, lines[(n.id || 0) % lines.length], 3);
    this.L.audio?.playNpcVoice?.(n.bt29?.tpl?.female ? 330 : 230);
  }

  _cryTick(dt) {
    const c = this.cry, L = this.L, p = L.player, n = c.n;
    if (n.down || p.currentDeck !== c.deck) { this.cry = null; return; }   // silenced, or you are off the deck
    if (!n.seated) {
      n.waitTimer = Math.max(n.waitTimer || 0, 0.4);
      n.facing = n.model.rotation.y = Math.atan2(p.position.x - n.pos.x, p.position.z - n.pos.z);
    }
    if ((c.t -= dt) > 0) return;
    if (!c.shouted) {
      c.shouted = true;
      this._say(n, SHOUTS);
      L.audio?.playDiscoverySting?.('medium');
    }
    const man = this._nearest(c.at);
    if (man) {
      this.cry = null;
      this._start(man, c.at);
    } else if ((c.wait -= dt) <= 0) this.cry = null;
  }

  /** The Fair's guards have been told to look at something else (FairStories4.js, A Share for the Captain). */
  squared(n) { return !!this.L.run?.squared && n.role === 'guard'; }

  _able(n) {
    const L = this.L, p = L.player;
    return isCrew(n) && !this.squared(n) && !L.match?.theirs(n) && n.visible && !n.down && !n.stashed && !n.stagger && !n.flight && n !== L.takedown?.brig?.guard && n !== L.takedown?.struggle?.n &&
      n.deck === p.currentDeck && Math.abs(n.pos.y - p.position.y) < 1.25;
  }

  _nearest(at) {
    return (this.L.npcManager?.npcs || []).filter((n) => this._able(n)).sort((u, w) => u.pos.distanceTo(at) - w.pos.distanceTo(at))[0] || null;
  }

  /** A loud noise at a cabin door (LockPick.js): the nearest crewman in earshot comes to see. */
  noise(at, range, room) {
    if (this.chase || this.cry) return false;
    const n = this._nearest(at);
    if (!n || n.pos.distanceTo(at) > range) return false;
    this._start(n, at.clone());
    this.chase.noise = { room };
    this.L.hud?.showToast?.(`${n.name} heard the lock and is coming to look · Hide (E at a bed or wardrobe) or walk away`);
    return true;
  }

  get value() { return this.L.npcManager?.suspicion || 0; }
  set value(v) { if (this.L.npcManager) this.L.npcManager.suspicion = Math.max(0, Math.min(100, v)); }

  // Add heat (WANTED starts on the next update once it reaches 50).
  // `deck`: where people know about it. On any other deck crew have to see you for themselves first.
  add(amount, deck, at) { this.value = this.value + amount; this.deck = deck || this.L.player.currentDeck; this.where = (at || this.L.player.position).clone(); }

  // People with a clear view of you right now (crew see further).
  // Blended in a crowd, at a table or behind a guest (Mingle.js): guests don't pick you out, and crew
  // only notice from close by.
  witnesses(range = 7) {
    const L = this.L, raid = L.raid, p = L.player;
    if (!raid || p.isHiding) return [];
    const blended = !!raid.blending;
    return (L.npcManager?.npcs || []).filter(n => n.visible && !n.down && n.deck === p.currentDeck && !this.squared(n) &&
      (!blended || CREW.includes(n.role)) &&
      sees(raid, n, blended ? BLEND_CREW_RANGE : CREW.includes(n.role) ? range + 3 : range * (L.phase?.watch || 1)));   // panicking guests see less
  }

  reset() {
    this._release();
    this.pursuit.reset();
    this.cry = null; this.cryPin.hidden = true;
    this.know.clear(); this.facePins.forEach((q) => { q.hidden = true; });
    this.value = 0; this.where = this.deck = null;
    if (this.L.npcManager) this.L.npcManager.heatDecay = undefined;
    this._bar(false);
  }

  update(dt) {
    const L = this.L, p = L.player;
    this.pursuit.update(dt);
    if (L.npcManager) L.npcManager.heatDecay = 0;   // Living owns the decay (NPCManager would drop 14/s)
    // Locked in the brig (Takedown.js): being seen in your own cell is not suspicious.
    if (L.oneGlass?.busy && !L.oneGlass.caged) return;
    if (L.oneGlass?.caged || L.takedown?.brig?.inside || L.takedown?.brig?.moving || L.takedown?.dead) { if (this.chase) this._release(); this.value = Math.min(this.value, 0); if (L.npcManager) L.npcManager.suspicion = this.value; return; }
    if (this.cry) this._cryTick(dt);
    if (!this.chase) this._faceTick(dt);
    if (this.chase) this._hunt(dt);
    else {
      this.value = this.value - dt * (p.isHiding || L.raid?.blending ? DECAY_HIDDEN : DECAY);
      if (this.value >= WANTED_AT && !L.takedown?.struggle && (this._seek -= dt) <= 0) {
        this._seek = 1;
        // Word has not reached another deck yet: there they only stop somebody who runs, or whose face they know.
        const news = this.deck === p.currentDeck || (p.isRunning && p.speed > 2);
        const w = this.witnesses(9).find((n) => this._able(n) && (news || this.faces.has(n)));
        if (w) this._start(w);
        else if (this.deck === p.currentDeck) {   // nobody can see you: they go to where you were last seen
          this._start(this.where ? this._nearest(this.where) : null);
          if (this.chase && this.where) { this.chase.last.copy(this.where); this.chase.seen = 2; }
        }
      }
    }
    this._bar(!!this.chase);
    this._placePin();
    this._facePinTick();
  }

  // No arguments: the nearest crewman, straight at you. With `look`: he walks to that spot to see for himself.
  _start(man = null, look = null) {
    const L = this.L, p = L.player, b = p.position;
    const n = man || this._nearest(b);
    if (!n) return;
    this.chase = {
      searching: !!look, spot: 0, t: 0, scene: look ? look.clone() : null,
      n, lost: 0, grab: 0, route: [], repath: 0, seen: 0,
      last: (look || b).clone(),
      home: this.pursuit.take(n),
    };
    n.isStaticCrowd = true;   // NPCManager stops walking its routine; we drive it
    if (look) {
      L.hud?.showToast?.(`${n.name} is coming to look · Walk away from here. Don't run, don't sneak`);
      return;
    }
    this.remember(n);
    if (L.run) L.run.mistakes++;   // no clean-getaway bonus once they have come after you
    L.audio?.playDiscoverySting?.('medium');
    L.hud?.showToast?.(`WANTED · ${n.name} is coming for you. Run, get out of sight or hide (E). Get well ahead and they lose you, then walk.`);
  }

  _hunt(dt) {
    const L = this.L, raid = L.raid, p = L.player, c = this.chase, n = c.n, b = p.position;
    if (n.down) return this._escape(`${n.name} is down.`);
    if (n.stagger > 0) { n.huntSpeed = 0; c.grab = 0; c.lost += dt; c.seen += dt; return; }   // blind and reeling (Tools.js)
    if (this.pursuit.follow(c, dt)) { if (this.chase === c) this.pursuit.relay(c, dt); return; }
    // Still off your deck here: you took the lift, or he was only looking and stays on his own deck.
    if (!n.visible || n.deck !== p.currentDeck || Math.abs(n.pos.y - b.y) > 1.25) {
      c.lost += dt * 2.5;   // you went up or down a deck: they lose you quickly
    } else if (L.hiding?.hunt(c, dt)) {
      return;   // he is searching the cabin you hid in (Hiding.js)
    } else {
      // Blending in breaks their line of sight unless they're right on top of you.
      const visible = sees(raid, n, c.searching ? LOOK_RANGE : CHASE_SIGHT) && (!raid.blending || n.pos.distanceTo(b) < BLEND_CREW_RANGE);
      if (c.searching) {
        c.t += dt;
        const sure = !visible || c.t < LOOK_HEADSTART ? 0
          : p.isRunning && p.speed > 1.9 ? SURE_RUN
          : Math.hypot(b.x - c.scene.x, b.z - c.scene.z) < SPOT_R || p.isCrouching ? SURE_SPOT
          : n.pos.distanceTo(b) < 1.5 ? SURE_CLOSE : 0;
        c.spot = sure ? c.spot + dt / sure : Math.max(0, c.spot - dt * 0.5);
        if (c.spot >= 1) return this._spotted();
        // He has not found you: the clock runs once he has reached the place, or if he cannot get there.
        if (Math.hypot(c.last.x - n.pos.x, c.last.z - n.pos.z) < 1.4 || c.t > LOOK_MAX) { c.lost += dt; n.facing = n.model.rotation.y = n.facing + dt * 1.3; }
      } else if (visible) { c.lost = 0; c.seen = 0.0; c.last.copy(b); this.where = b.clone(); }
      else { c.lost += dt; c.seen += dt; }
      // Hiding right under their nose doesn't work.
      const near = n.pos.distanceTo(b);
      const grabbing = !c.searching && near < GRAB_RANGE && (visible || (p.isHiding && c.seen < 1.0));
      c.grab = grabbing ? c.grab + dt : Math.max(0, c.grab - dt * 2);
      if (L.fists?.fights(n) || L.force?.busy) c.grab = 0;   // somebody you have hit wants to hit you back, not take your arm
      if (c.grab >= GRAB_SEC && !n.stagger) {
        // Takedown.js: a hand on you starts a struggle, not the end of the voyage.
        if (p.activeStair) return this.pursuit._haul(c);
        if (L.takedown) { this._release(); return L.takedown.grabbed(n); }
        return this._caught();
      }
      // Walk the last place they saw you.
      if ((c.repath -= dt) <= 0) { c.route = raid.path(n.pos, c.last, n.deck); c.repath = 0.5; }
      while (c.route.length && Math.hypot(c.route[0].x - n.pos.x, c.route[0].z - n.pos.z) < 0.3) c.route.shift();
      const t = near < 2.2 && visible && !c.searching ? b : (c.route[0] || c.last);
      // Keep walking until they reach where they last saw you (or while they can see you).
      if (near > 0.85 && (Math.hypot(c.last.x - n.pos.x, c.last.z - n.pos.z) > (c.searching ? 1.3 : 0.6) || (visible && !c.searching)) && !(c.searching && c.t < 1)) walk(raid, n, t, dt, (c.searching ? LOOK_SPEED : CHASE_SPEED) * (L.phase?.chase || 1));   // faster once the alarm sounds (Sinking.js)
      else {
        n.huntSpeed = 0;
        // Lost you: look all the way round before giving up.
        if (!visible && !c.searching) n.facing = n.model.rotation.y = n.facing + dt * 1.7;
      }
      L.interaction?.npcTouchNearbyDoors?.(n.deck, n.pos.x, n.pos.z);
    }
    if (c.lost >= LOSE_AFTER) this._escape(c.searching ? `${n.name} found nobody.` : n.deck !== p.currentDeck || !n.visible ? `You lost ${n.name} between decks.` : `You lost ${n.name}.`);
  }

  // The man who came to look has seen you: now it is a chase.
  _spotted() {
    const L = this.L, c = this.chase;
    c.searching = false; c.lost = 0; c.last.copy(L.player.position);
    this.remember(c.n);
    if (L.run) L.run.mistakes++;
    this.value = Math.max(this.value, 60);
    this._say(c.n, ORDERS);
    L.audio?.playDiscoverySting?.('high');
    L.hud?.showToast?.(`WANTED · ${c.n.name} has spotted you. Run, get out of sight or hide (E). Get well ahead and they lose you, then walk.`);
  }

  _escape(msg) {
    if (this.L.goals?.tally) this.L.goals.tally.lost++;
    const n = this.chase?.n;
    this._release();
    this._calm = FACE_CALM;
    this.value = Math.min(this.value, COOL_TO);
    this.L.hud?.showToast?.(msg + ' Heat cooling.' + (this.faces.has(n) ? ' They know your face for now: keep away from them, or change clothes.' : ''));
  }

  _release() {
    const c = this.chase;
    if (!c) return;
    this.L.hiding?.stop(c);
    this.deck = this.L.player.currentDeck;
    this.pursuit.dismiss(c.home);
    this.chase = null;
    this.pin.hidden = true;
  }

  _caught() {
    const name = this.chase.n.name;
    this._release();
    this.L._caught(name);
  }

  _bar(wanted) {
    const wrap = document.getElementById('arSuspicion');
    if (!wrap) return;
    wrap.classList.toggle('wanted', wanted);
    const label = wanted ? (this.chase?.searching ? 'SEARCHING' : this.chase?.grab > 0 ? 'GRABBED · RUN' : 'WANTED') : 'HEAT';
    if (wrap.dataset.label !== label) wrap.dataset.label = label;
  }

  _placePin() {
    const c = this.chase, y = this.cry;
    this.cryPin.hidden = true;
    if (y && !this.L.isModalOpen()) {
      const s = (y.n.name || 'Guest') + ' · SAW YOU';
      if (this.cryPin.lastChild.textContent !== s) this.cryPin.lastChild.textContent = s;
      this.L._placePin(this.cryPin, y.n.pos, 2.15, true, y.n.deck);
    }
    if (!c || this.L.isModalOpen()) { this.pin.hidden = true; return; }
    const label = this.pin.lastChild;
    const t = c.sweep ? this.L.hiding.pin(c) : this.L.fists?.fights(c.n) ? `${c.n.name} · ${this.L.fists.sign}` : c.searching ? `${c.n.name} · ${c.spot > 0.05 ? 'WATCHING YOU ' + '▮'.repeat(Math.ceil(c.spot * 5)) : c.lost > 0 ? 'looking around ' + Math.max(0, Math.ceil(LOSE_AFTER - c.lost)) + 's' : 'coming to look'}` : c.grab > 0 ? `${c.n.name} · GRABBING YOU` : c.lost > 0 ? `${c.n.name} · searching ${Math.max(0, Math.ceil(LOSE_AFTER - c.lost))}s` : `${c.n.name} · after you`;
    if (label.textContent !== t) label.textContent = t;
    this.L._placePin(this.pin, c.n.pos, 2.15, true, c.n.deck);
  }
}
