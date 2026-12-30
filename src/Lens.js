import { say } from './Keys.js?v=20261223-wheel1';
import { THREE as T } from './three.js?v=20261223-wheel1';
import { Glass } from './Glass.js?v=20261223-wheel1';
import { noticesLift } from './Heat.js?v=20261223-wheel1';
import { cabinName, prizeName } from './Jobs.js?v=20261223-wheel1';

const mint = '#e0c78e';
const red = '#e2523c';
const white = '#fff9ec';
const icons = [
  'M-12 0v3 M-7 -6v13 M-2 -11v22 M3 -7v13 M8 -4v9 M13 -1v2',
  'M-14 0Q0 -17 14 0Q0 17 -14 0 M4 0A4 4 0 1 1 -4 0A4 4 0 1 1 4 0',
  'M0 -5a7 7 0 1 1 7 7a7 7 0 0 1 -7 -7 M2 0L-12 14l-4 -4m9 -1l-4 -4',
  'M-10 -9L-1 0L-10 9M1 -9L10 0L1 9',
  'M-11 -2Q-11 -11 0 -11Q11 -11 11 -2Q11 7 0 9Q-11 7 -11 -2 M-6 -2h12',
  'M-8 -6h12a3 3 0 0 1 0 6h-12z M-8 0v6h10 M8 -9l5 -4M10 -2l6 0M8 5l5 4',
  'M-12 12L8 -8 M6 -12l6 6 M-4 0l4 4',
  'M-3 -13h6l-1.6 16h-2.8z M-2 9a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
  'M-4 -13h8 M-3 -13v9l-6 11a3 3 0 0 0 3 5h12a3 3 0 0 0 3 -5l-6 -11v-9 M-6 5h12',
].map(x => new Path2D(x));

const up = (p, y) => p.clone().add(new T.Vector3(0, y, 0));

export class Lens {
  constructor(r, g, s, c, tp, keys, allowed, living = null) {
    Object.assign(this, {
      r, g, s, c, tp, keys, allowed, living,
      glass: new Glass(),
      open: false,
      down: false,
      pass: false,
      watch: [],
      sel: -1,
      list: [],
      x: 0,
      y: 0,
      result: null,
    });

    const el = document.createElement('canvas');
    el.id = 'lens';
    document.body.append(el);
    this.ctx = el.getContext('2d');

    const css = document.createElement('style');
    css.id = 'lens-style';
    css.textContent = '#lens{position:fixed;inset:0;width:100%;height:100%;z-index:99999;pointer-events:none}body.sight>:not(#viewport):not(#lens){visibility:hidden!important;opacity:0!important}body.sight{cursor:none}';
    document.head.append(css);

    const key = this.key = new T.Group();
    const gold = new T.MeshStandardMaterial({ color: 0xe2523c, emissive: 0x8a2c02, metalness: 0.5, roughness: 0.28 });
    gold.depthTest = false;
    gold.depthWrite = false;
    for (const [geo, x, y] of [
      [new T.TorusGeometry(0.032, 0.008, 8, 20), 0, 0.06],
      [new T.BoxGeometry(0.015, 0.105, 0.013), 0, -0.023],
      [new T.BoxGeometry(0.034, 0.016, 0.014), 0.01, -0.066],
      [new T.BoxGeometry(0.027, 0.012, 0.014), 0.008, -0.042],
    ]) {
      const m = new T.Mesh(geo, gold);
      m.renderOrder = 998;
      m.position.set(x, y, 0);
      key.add(m);
    }
    key.visible = false;
    s.add(key);

    const stop = e => { e.preventDefault(); e.stopImmediatePropagation(); };

    window.addEventListener('keydown', e => {
      if (this.pass) return;
      if (this.open && e.code !== 'KeyE') {
        stop(e);
        if (e.code === 'Escape') this.cancel();
        else if (e.code.startsWith('Arrow')) this.cycle(['ArrowDown', 'ArrowRight'].includes(e.code) ? 1 : -1);
        return;
      }
      if (e.code !== 'KeyE' || !this.live()) return;
      stop(e);
      if (e.repeat || this.down) return;
      this.down = true; this.own = this.owner(); this.aim = this.target();   // what you were looking at when you pressed
      if (this.r.i.nearestPrompt?.kind === 'slam') { this.tap(); this.down = false; return; }   // at once, however long it is held
      this.start = performance.now();
      this.timer = setTimeout(() => this.begin(), 220);
    }, true);

    window.addEventListener('keyup', e => {
      if (e.code !== 'KeyE' || this.pass || !this.down) return;
      stop(e);
      if (!this.live()) return this.cancel();
      if (!this.open && performance.now() - this.start >= 220) this.begin();
      if (this.open) this.commit();
      else this.tap();
      this.cancel();
    }, true);

    window.addEventListener('blur', () => this.cancel());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.cancel(); });

    window.addEventListener('mousemove', e => {
      if (!this.open) return;
      stop(e);
      const dx = e.movementX || 0;
      const dy = e.movementY || 0;
      this.x += dx;
      this.y += dy;
      const len = Math.hypot(this.x, this.y);
      if (len > 110) { this.x *= 110 / len; this.y *= 110 / len; }
      const a = Math.atan2(this.y, Math.abs(this.x));
      if (len < 12) { this.sel = -1; return; }
      // Pick the slot whose spoke is closest to the mouse direction.
      let best = 0;
      for (let i = 1; i < this.list.length; i++) {
        if (Math.abs(a - this.slotAngle(i)) < Math.abs(a - this.slotAngle(best))) best = i;
      }
      this.sel = best;
    }, true);

    window.addEventListener('wheel', e => {
      if (this.open) { stop(e); this.cycle(Math.sign(e.deltaY)); }
    }, { capture: true, passive: false });

    window.addEventListener('mousedown', e => {
      if (this.open) { stop(e); if (e.button === 2) this.cancel(); }
    }, true);
  }

  live() {
    const activePhase = this.r.phase === 'live' || (this.living?.mode === 'live' && this.r.phase === 'story');
    return activePhase && !this.r.cinema && !this.r.holdGuard && !this.living?.takedown?.busy && !this.living?.pickpocket?.open && !this.living?.hands?.busy && this.allowed();
  }

  cycle(d) {
    const n = this.list.length;
    this.sel = this.sel < 0 ? 0 : (this.sel + d + n) % n;
  }

  // Slots on the wheel. Track only appears when the target has a cabin route.
  slots() {
    const { r, a } = this;
    const list = [
      { id: 'talk', label: 'TALK', icon: 0 },
      { id: 'study', label: 'STUDY', icon: 1 },
      { id: 'lift', label: 'LIFT', icon: 2 },
    ];
    if (a) list.push({ id: 'track', label: r.pinned && r.tracked === a ? 'UNPIN' : 'TRACK', icon: 3 });
    const accuse = this.living?.mode === 'live' && this.living.hunter?.slot(this.n);
    if (accuse) list.push(accuse);
    const poison = this.living?.mode === 'live' && this.living.evening?.step.slot(this.n);
    if (poison) list.push(poison);
    // Force (Takedown.js): choke out, knock out, kill.
    if (this.living?.mode === 'live' && this.living.takedown) list.push(...this.living.takedown.slots(this.n));
    if (this.living?.mode === 'live' && this.living.force) list.push(...this.living.force.slots(this.n));
    return list;
  }

  // Spokes are spread evenly around the left arc, top to bottom.
  slotAngle(i) {
    return (i - (this.list.length - 1) / 2) * 0.44;
  }

  // '' when the slot can be used on the current target, otherwise why not.
  block(slot) {
    if (!slot) return '';
    if (slot.id === 'lift') return this.reason();
    if (slot.id === 'accuse') return this.living?.hunter?.block(this.n) || '';
    if (slot.id === 'poison') return this.living.evening.step.block(this.n);
    if (['choke', 'strike', 'kill'].includes(slot.id)) return this.living?.takedown?.block(slot.id, this.n) || '';
    if (slot.id === 'ko') { const f = this.living.fists?.front?.(this.n); if (f != null) return f; }   // from in front it is a punch, for guests and players alike
    if (['ko', 'slay'].includes(slot.id)) return this.living.force.block(slot.id, this.n);
    return '';
  }

  // Witnesses with a clear line of sight to n's pocket. Used by every lift.
  observersOf(n) {
    if (!n) return [];
    if (this.living?.mode === 'live') {
      const at = this.pocket(n), me = this.r.p.position, watch = this.living.phase.watch;
      return this.r.npcs.npcs.filter((o) => !(o.role === 'guard' && this.living.run?.squared) && noticesLift(this.r.c, o, n, me, at, watch));
    }
    const saved = this.key.position.clone();
    this.key.position.copy(this.pocket(n));
    const seen = this.r.npcs.npcs.filter(o => o !== n && o.deck === this.r.p.currentDeck && !o.down && !o.stashed &&
      this.r.sees(o, o === this.r.hunter ? 8 : ['guard', 'officer'].includes(o.role) ? 6 : 4 * (this.living?.mode === 'live' ? this.living.phase.watch : 1)) &&
      this.r.c.sight(o.deck, up(o.pos, 1.45), this.key.position, 0.02) === 1);
    this.key.position.copy(saved);
    return seen;
  }

  pocket(n) {
    const p = up(n.pos, 0.91);
    p.x += 0.205 * Math.cos(n.facing) - 0.13 * Math.sin(n.facing);
    p.z -= 0.205 * Math.sin(n.facing) + 0.13 * Math.cos(n.facing);
    return p;
  }

  cancel() {
    if (this.open && Number.isFinite(this.saved)) this.tp.yaw = this.saved;
    clearTimeout(this.timer);
    this.timer = null;
    this.down = false;
    this.open = false;
    this.sel = -1;
    this.watch = [];
    this.key.visible = false;
    document.body.classList.remove('sight');
  }

  send(code) {
    this.pass = true;
    try {
      window.dispatchEvent(new KeyboardEvent('keydown', { code }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code }));
    } finally {
      this.pass = false;
    }
  }

  afterStep() {
    if (this.open && this.n) {
      const v = this.n.pos.clone().sub(this.r.p.position);
      const yaw = Math.atan2(-v.x, -v.z) + Math.min(0.77, 0.22 + 0.41 / Math.max(0.6, v.length()));
      const q = yaw - this.tp.yaw;
      this.tp.yaw += Math.atan2(Math.sin(q), Math.cos(q)) * 0.44;
    }
    if (this.live() && this.r.cover?.label && ['bed', 'closet'].includes(this.r.cover.kind)) {
      const r = this.r, spot = r.cover, p = r.p.position, f = this.tp.getForwardXZ();
      const x = spot.x - p.x, z = spot.z - p.z;
      if ((x * f.x + z * f.z) > 0.8 * Math.hypot(x, z)) {
        r.i.nearestPrompt = { kind: 'hide', label: spot.label, dist: Math.hypot(x, z), worldPos: [spot.x, p.y + 0.85, spot.z] };
      }
    }
    if (this.pulse) this.keys[this.pulse] = false;
    this.pulse = null;
    this.r.quick = null;
  }

  target() {
    const r = this.r, p = r.p;
    if (p.isHiding || r.drag) return this.looked = null;
    const now = performance.now(); if (now - (this.lookedAt || 0) < 8) return this.looked; this.lookedAt = now;   // asked several times a frame
    const f = this.tp.getForwardXZ();
    let best = Infinity, who = null;
    for (const n of r.npcs.npcs) {
      if (n.deck !== p.currentDeck || n.down || !n.root.visible || n.aboard) continue;   // aboard: sitting in a lifeboat
      const v = n.pos.clone().sub(p.position), d = v.length();
      if (d > 3.4 || !r.clear(p.position, n.pos)) continue;
      const dot = (v.x * f.x + v.z * f.z) / (d || 1);
      if (dot < 0.3) continue;
      // Who you are looking at, before who is nearest; the one you are after wins a close call, and it does not flicker between two.
      const side = this.off(n.pos.x, n.pos.z); if (side > (this.wanted(n) ? 1.7 : 1.15)) continue;   // out at the edge of the view
      const score = d * 0.6 + side * 1.3 - (this.wanted(n) ? 0.9 : 0) - (n === this.looked ? 0.3 : 0);
      if (score < best) { best = score; who = n; }
    }
    return this.looked = who;
  }

  /** How far to the side of the middle of the screen a spot is, in metres. */
  off(x, z) { const c = this.living?.camera?.position || this.r.p.position, f = this.tp.getForwardXZ(); return Math.abs((x - c.x) * f.z - (z - c.z) * f.x); }
  wanted(n) {
    const L = this.living, R = L?.run; if (this.r.travel?.some((a) => a.n === n)) return true; if (L?.mode !== 'live' || !R) return false;
    return n === L.cast?.ashworth && R.leadTriggered && !R.hasAshworthKey && !R.safeCracked || !!R.jobs?.some((j) => j.holder === n && j.stage !== 'done' && j.stage !== 'unknown');
  }
  /** What a tap of E is for right now. One answer, and every prompt on the screen goes by it: 'safe', 'boat', 'thing', 'person' or ''. */
  owner() {
    const L = this.living, r = this.r; let t = r.i.nearestPrompt; if (L?.mode !== 'live') return t ? t.kind === 'npc' ? 'person' : 'thing' : '';
    if (r.p.isHiding || t?.kind === 'slam') return 'thing';   // the door is behind you and they are in front: E is the door
    const at = t?.worldPos, far = at ? this.off(at[0], at[2]) : Infinity, way = t && (t.kind === 'door' || t.kind === 'ride' || t.kind === 'hide' || t.kind?.startsWith('lift'));   // a crowd in a doorway must not keep you from the door
    if (t && !way && far > 1.5 && t.dist > 1) t = null;
    const fixed = L._canInteractSafe?.() ? ['safe', L.strongboxPos] : L._canExtract?.() ? ['boat', null] : null;
    if (fixed) return fixed[1] && t && far + 0.35 < this.off(fixed[1].x, fixed[1].z) ? 'thing' : fixed[0];
    const n = this.target(), talk = n && L._canTalk(n), side = talk ? this.off(n.pos.x, n.pos.z) : Infinity;
    if (!t) return talk ? 'person' : '';
    if (!talk) return 'thing';
    return way ? (side < 0.3 && far > 0.9 ? 'person' : 'thing') : side + (this.wanted(n) ? -0.4 : 0) < far - 0.15 ? 'person' : 'thing';
  }

  tap() {
    if (this.living?.oneGlass?.press('KeyE')) return;   // her glass, the desk, the Red Room door
    const r = this.r, t = r.i.nearestPrompt;
    // Dragging a body: E hides it where there is somewhere to hide it, otherwise E still opens doors.
    if (this.living?.takedown?.drag && this.living.takedown._stowSpot()) { this.living.takedown._stow(); return; }
    if (r.p.isHiding || t?.kind === 'slam') return this.send('KeyE');
    if (this.living?.mode === 'live') {
      if (this.own === 'safe' || this.own === 'boat') return this.send('KeyE');
      if (this.own === 'person' && this.aim) return this.talk(this.aim);
      if (!this.own && t) return;   // nothing was offered: nothing happens
    }
    if (r.cross?.active) { this.pulse = 'KeyT'; this.keys.KeyT = true; return; }
    if (t?.kind === 'hide' && r.cover) {
      if (r.drag) this.send('KeyZ');
      else { this.pulse = 'KeyZ'; this.keys.KeyZ = true; }
      return;
    }
    if (t?.kind === 'door' || t?.kind?.startsWith('lift') || r.p.currentRoom?.id === 'A.club') {
      return this.send('KeyE');
    }
    if (r.cover && r.cover.kind !== 'serve' && (!t || t.kind === 'hide' || t.kind === 'npc' || t.marker?.kind === 'hide')) {
      if (r.drag) this.send('KeyZ');
      else { this.pulse = 'KeyZ'; this.keys.KeyZ = true; }
      return;
    }
    if (r.cases?.some(a => a.name === r.action)) { r.quick = r.action; return; }
    if (!t && this.target()) return this.talk(this.target());
    this.send('KeyE');
  }

  talk(n) {
    if (this.living?.mode === 'live' && this.living._openSocial) {
      if (n === this.living.heat?.chase?.n) { this.r.hud?.showToast?.('Not now · they are chasing you'); return; }
      this.living._openSocial(n);
      return;
    }
    const i = this.r.i;
    i.overrideTarget = { kind: 'npc', npc: n };
    try { this.send('KeyE'); } finally { i.overrideTarget = null; }
  }

  begin() {
    if (!this.down || !this.live() || this.open) return;
    const r = this.r;
    const n = this.aim; this.n = n && !n.down && n.deck === r.p.currentDeck && n.pos.distanceTo(r.p.position) < 3.6 ? n : this.target();
    if (!this.n) return;
    this.a = r.travel?.find(a => a.n === this.n) || null;
    this.list = this.slots();
    this.saved = this.tp.yaw;
    this.open = true;
    this.x = 0;
    this.y = 0;
    this.sel = -1;
    document.body.classList.add('sight');
  }

  observers() {
    if (this.living?.mode === 'live') return this.observersOf(this.n);
    const r = this.r;
    return r.npcs.npcs.filter(n =>
      n.deck === r.p.currentDeck &&
      !n.down &&
      !n.stashed &&
      r.sees(n, n === r.hunter ? 8 : ['guard', 'officer'].includes(n.role) ? 6 : 4) &&
      r.c.sight(n.deck, up(n.pos, 1.45), this.key.position, 0.02) === 1
    );
  }

  _alreadyPicked(n) {
    return !!n.picked || !!this.living?.run?.pickpocketedIds?.has(n.id);
  }

  reason() {
    const { r, a, n, living } = this;
    if (!n) return 'NO TARGET';
    // Living Ship: the same rule K uses, so the wheel can never lift what K can't.
    if (living?.mode === 'live' && living.liftBlock) return living.liftBlock(n);
    if (a) {
      if (r.i.keysHeld.has(a.key)) return 'KEY ACQUIRED';
    } else if (this._alreadyPicked(n)) return 'EMPTY POCKETS';
    const p = r.p.position, d = p.distanceTo(n.pos);
    if (d > 2.35) return 'MOVE CLOSER';
    if (r.p.isSeated || r.p.isRunning || n.flight) return 'WAIT FOR AN OPENING';
    const dot = ((p.x - n.pos.x) * Math.sin(n.facing) + (p.z - n.pos.z) * Math.cos(n.facing)) / Math.max(0.001, d);
    if (dot >= 0.25) return 'GET BEHIND THEM';
    return '';
  }

  valid() {
    const { r, n } = this;
    return !!(n && !n.down && n.deck === r.p.currentDeck && r.p.position.distanceTo(n.pos) < 3.6 && r.clear(r.p.position, n.pos));
  }

  commit() {
    const { r, n, a, living } = this;
    const slot = this.list[this.sel];
    const toast = m => r.hud.showToast(m);
    if (!slot || !this.valid()) return;
    const why = this.block(slot);
    if (why) return toast(why);

    if (['choke', 'strike', 'kill'].includes(slot.id)) { this.living?.takedown?.begin(slot.id, n); return; }
    if (slot.id === 'ko' && living.fists?.front?.(n) === '') { living.fists.smack(n); return; }
    if (['ko', 'slay'].includes(slot.id)) { living.force.begin(slot.id, n); return; }
    if (slot.id === 'accuse') { living.hunter.accuse(n); return; }
    if (slot.id === 'poison') { living.evening.step.poison(n); return; }
    if (slot.id === 'talk') {
      if (r.cross?.active && living?.mode !== 'live') this.tap();
      else this.talk(n);
      return;
    }

    if (slot.id === 'study') {
      r.scans.add(n.id);
      if (n === r.quarry) r.known = true;
      r.audio.playCardSnap();
      // Studying a job's key holder tells you the job outright.
      const job = living?.mode === 'live' && living.jobFor?.(n);
      if (job) {
        living.revealJob(job);
        return toast(job.holderName + '  /  Key to ' + cabinName(job.room) + '  /  ' + prizeName(job) + ' inside');
      }
      const isAsh = living?.mode === 'live' && n === living.cast?.ashworth;
      const roleTag = n === r.quarry ? 'Vesper courier'
        : n === r.hunter ? 'Pursuer'
        : isAsh ? n.name + '  /  Strongbox key & $350'
        : (n.name || n.role) + (a ? '  /  Cabin ' + a.code + (r.i.keysHeld.has(a.key) ? ' (key taken)' : ' key') : (this._alreadyPicked(n) ? '  /  Empty pockets' : '  /  Pocketable purse'));
      toast(roleTag + (living?.mode === 'live' && living.evening?.step.hint(n) || living?.mode === 'live' && living.hunter?.hint(n) || ''));
      return;
    }

    if (slot.id === 'lift') {
      // Living Ship: the wheel hands over to the same timing ring K opens. One pickpocket, one rule.
      if (living?.mode === 'live' && living._openPickpocket) {
        living._openPickpocket(n);
        return;
      }
      const w = this.observers();
      this.result = { people: w.map(x => x.name), loot: a?.code || 'purse' };
      if (a) {
        r.i.keysHeld.add(a.key);
        a.stolen = a.owned = r.pinned = true;
        r.tracked = a;
      } else {
        n.picked = true;
        r.bag.push({ name: 'Silver purse', value: 45 });
      }
      r.crime(8, w);
      r.audio.playChipClink();
      toast((a ? a.code + ' key' : 'Silver purse +45') + '  /  ' + (w.length ? 'Reported by ' + w.length : 'Unseen'));
      return;
    }

    if (slot.id === 'track') {
      r.pinned = !(r.pinned && r.tracked === a);
      r.tracked = r.pinned ? a : null;
      toast(r.pinned ? 'Tracking ' + a.code : 'Tracking off');
    }
  }

  state() {
    const n = this.open ? this.n : this.target();
    const a = this.open ? this.a : this.r.travel?.find(x => x.n === n);
    return {
      last: this.result,
      open: this.open,
      selected: this.sel,
      simScale: this.open ? 0.14 : 1,
      focus: n?.name || null,
      bag: this.r.value,
      haul: this.living?.run?.haul ?? 0,
      alert: this.r.alert,
      heat: this.r.heat,
      suspicion: this.living?.npcManager?.suspicion ?? 0,
      report: this.r.witnesses?.length ?? 0,
      cabin: a?.code || null,
      reason: this.open ? this.reason() : false,
      witnesses: this.watch.map(x => x.name),
      keys: [...this.r.i.keysHeld],
      action: this.r.action,
      phase: this.r.phase,
      livingMode: this.living?.mode || null,
    };
  }

  render() {
    const ctx = this.ctx, el = ctx.canvas, w = innerWidth, h = innerHeight;
    if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
    ctx.clearRect(0, 0, w, h); this.hint = '';

    if (!this.live() || (this.open && !this.valid())) {
      this.cancel();
      return false;
    }

    if (!this.open) {
      const hasTarget = !!this.target();
      const hasCase = !!this.r.cases?.some(a => a.name === this.r.action);
      if (hasTarget || this.r.cover || this.r.p.isHiding || hasCase) {
        const msg = this.r.p.isHiding ? (this.living?.mode === 'live' ? this.living.hiding?.line() || '' : 'TAP  E   /   LEAVE COVER')
          : this.r.cover && this.r.cover.kind !== 'serve' && (!this.r.i.nearestPrompt || ['npc', 'hide'].includes(this.r.i.nearestPrompt.kind)) ? 'TAP  E   /   HIDE'
          : hasCase ? 'TAP  E   /   TAKE ' + this.r.action.toUpperCase()
          : hasTarget ? this.living?.mode === 'live' ? '' : 'TAP  E   /   INTERACT     HOLD  E   /   ACTIONS  ·  ' + ((this.target().name || this.target().role || '').toUpperCase())
          : '';
        if (this.living?.mode === 'live') this.hint = msg;   // drawn by LitHud.js, and people get a card beside them
        else if (msg) {
          ctx.font = 'bold 14px monospace';
          ctx.textAlign = 'center';
          ctx.shadowColor = 'black';
          ctx.shadowBlur = 5;
          ctx.fillStyle = mint;
          ctx.fillText(say(msg), w / 2, h * 0.74);
        }
      }
      return false;
    }

    const { n, c, key, a, r, living } = this;
    key.position.copy(up(n.pos, 0.91));
    key.position.x += 0.205 * Math.cos(n.facing) - 0.13 * Math.sin(n.facing);
    key.position.z -= 0.205 * Math.sin(n.facing) + 0.13 * Math.cos(n.facing);
    key.quaternion.copy(c.quaternion);
    const showKeyMesh = (!!a && !r.i.keysHeld.has(a.key)) || (living?.mode === 'live' && n === living.cast?.ashworth && !living.run.hasAshworthKey);
    key.visible = showKeyMesh;

    this.watch = this.list[this.sel]?.id === 'lift' && !this.reason() || this.list[this.sel]?.id === 'poison' && !this.block(this.list[this.sel]) ? this.observers() : [];
    this.glass.draw(this.g, this.s, c, this.watch, c.position.distanceTo(up(n.pos, 1.2)));
    this.paint(ctx, w, h);
    return true;
  }

  paint(b, w, h) {
    const project = p => {
      const q = p.clone().project(this.c);
      return [(1 + q.x) * w / 2, (1 - q.y) * h / 2, q.z];
    };
    const [x, y] = project(this.key.position);
    const s = Math.min(w / 1280, h / 720);
    const k = this.sel;

    function line(points, color, width = 1) {
      b.strokeStyle = color;
      b.lineWidth = width;
      b.beginPath();
      for (const p of points) b.lineTo(...p);
      b.stroke();
    }
    function icon(i, ix, iy, col, z = 1) {
      b.save();
      b.translate(ix, iy);
      b.scale(z, z);
      b.strokeStyle = col;
      b.lineWidth = 2;
      b.stroke(icons[i]);
      b.restore();
    }
    function txt(str, tx, ty, font, col = white) {
      b.font = font;
      b.fillStyle = col;
      b.fillText(say(String(str)), tx, ty);
    }

    b.save();
    b.textAlign = 'left';
    b.shadowColor = '#05080b';
    b.shadowBlur = 6;
    b.lineCap = 'round';

    const edges = [0, 0];
    for (const wn of this.watch) {
      let [u, v, z] = project(up(wn.pos, 1.95));
      const [i, j] = project(up(wn.pos, 1.56));
      if (z > 1 || u < 15 || u > w - 15 || v < 10 || v > h) {
        u = z > 1 ? (u > w / 2 ? 24 : w - 24) : Math.max(24, Math.min(w - 24, u));
        v = Math.max(32, Math.min(h - 32, v));
        edges[+(u > w / 2)]++;
        continue;
      }
      line([[i, j], [x, y]], '#e2523cc9', 1.3 * s);
      icon(1, u, v, red, 1.1 * s);
    }
    edges.forEach((count, j) => {
      if (count) {
        const xx = j ? w - 42 : 42;
        icon(1, xx, h / 2, red, 1);
        txt('+' + count, xx - 10, h / 2 + 29, 'bold 16px monospace', red);
      }
    });

    // Mint target corner brackets around pocket/key point
    for (const i of [-1, 1]) {
      for (const j of [-1, 1]) {
        line([
          [x + i * 9 * s, y + j * 19 * s],
          [x + i * 19 * s, y + j * 19 * s],
          [x + i * 19 * s, y + j * 9 * s],
        ], mint, 2);
      }
    }

    const l = Math.max(202 * s, Math.min(w - 260 * s, x - 368 * s));
    const t = Math.max(180 * s, Math.min(h - 184 * s, y - 76 * s));
    line([[l + 149 * s, t + 6 * s], [l + 192 * s, t + 6 * s], [x - 21 * s, y]], '#dcead8c0');

    if (this.list[k]?.id === 'lift' && !this.key.visible && !this.reason()) {
      const sym = this.living?.mode === 'live' ? '$' : '£';
      txt(sym, x - 7 * s, y + 8 * s, 'bold ' + (24 * s) + 'px Segoe UI', '#e2523c');
    }

    b.translate(l, t);
    b.scale(s, s);
    const shade = b.createRadialGradient(-12, 0, 8, -12, 0, 218);
    shade.addColorStop(0, '#0f100ea3');
    shade.addColorStop(1, '#06101a00');
    b.fillStyle = shade;
    b.fillRect(-240, -220, 460, 440);

    for (let i = -40; i <= 40; i++) {
      const a = i * 0.022;
      const active = k >= 0 && Math.abs(a - this.slotAngle(k)) < 0.2;
      const pt = d => [52 - Math.cos(a) * d, Math.sin(a) * d];
      line([pt(202), pt(202 + (i % 5 ? 4 : 11))], active ? mint : '#fff8eaad', active ? 2 : 1);
    }

    const dim = '#8d8a83';
    this.list.forEach((slot, i) => {
      const a = this.slotAngle(i), ix = 52 - 166 * Math.cos(a), iy = 166 * Math.sin(a);
      const off = !!this.block(slot), on = i === k;
      const col = on ? (off ? '#ffb48c' : '#e2523c') : off ? dim : white;
      b.shadowColor = on ? col : '#000';
      b.shadowBlur = on ? 15 : 6;
      icon(slot.icon, ix, iy, col, on ? 1.45 : 1);
      b.textAlign = 'center';
      txt(slot.label, ix, iy + (on ? 32 : 26), 'bold ' + (on ? 12 : 11) + "px 'Segoe UI Variable Text','Segoe UI', sans-serif", col);
      b.textAlign = 'left';
    });

    b.shadowColor = '#000';
    b.shadowBlur = 9;
    const slot = this.list[k];
    const why = this.block(slot);
    txt((this.n.name || this.n.role).toUpperCase(), -9, -44, "600 14px 'Segoe UI Variable Text','Segoe UI', sans-serif", mint);
    txt(slot ? slot.label : 'CHOOSE', -12, -5, "700 40px 'Segoe UI Variable Display','Segoe UI',sans-serif", why ? '#ffb48c' : white);
    txt(!slot ? 'MOVE MOUSE  ·  WHEEL' : why ? why : 'RELEASE  [E]', -9, 23, "600 15px 'Segoe UI Variable Text','Segoe UI', sans-serif", why ? '#ffb48c' : white);

    const count = this.watch.length;
    if (['lift', 'poison'].includes(slot?.id) && !why) {
      const color = count ? red : mint;
      icon(1, 3, 51, color, 0.79);
      txt(count ? count + ' WITNESS' + (count === 1 ? '' : 'ES') : 'UNSEEN', 24, 56, "600 15px 'Segoe UI Variable Text','Segoe UI', sans-serif", color);
    }
    b.restore();

    // The wheel hides the HUD, so keep the voyage clock and haul on screen: the clock does not stop.
    const clock = this.living?.mode === 'live' ? this.living.dom?.clockVal?.textContent : '';
    if (clock) {
      b.save();
      b.textAlign = 'right';
      b.shadowColor = '#000';
      b.shadowBlur = 6;
      txt(clock, w - 24, 38, "600 17px 'Segoe UI Variable Display','Segoe UI',sans-serif", '#f4f6f0');
      txt('HAUL $' + Math.round(this.living.run?.haul || 0).toLocaleString('en-US'), w - 24, 60, "600 14px 'Segoe UI Variable Text','Segoe UI', sans-serif", white);
      b.restore();
    }
  }
}
