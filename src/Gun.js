// Borrowed Time · YOUR GUN. Hold to draw it and aim, press to fire.
//
//   You can only walk slowly while it is up, and it takes a moment to level. A shot goes where the ring points, as far as that gun carries, and not through walls.
//   Whoever is hit dies. Every gun but the quiet one is heard all over that part of the deck: people turn, and the crew come for you.
//   In a match the page of the player who was hit decides whether they were (for a guest, the page that runs the ship), as with a knife (Force.js).
import { THREE as T } from './three.js?v=20261223-wheel1';
import { pistolOf } from './Pistol.js?v=20261223-wheel1';
import { keyFor } from './Keys.js?v=20261223-wheel1';

export const GUNS = {
  WEAPON_DERRINGER: { name: 'Derringer', shots: 2, far: 9, draw: 0.35, wait: 0.7 },
  WEAPON_SNUB_REVOLVER: { name: 'Snub revolver', shots: 3, far: 13, draw: 0.45, wait: 0.8 },
  WEAPON_POCKET_PISTOL: { name: 'Pocket pistol', shots: 4, far: 13, draw: 0.28, wait: 0.5 },
  WEAPON_SUPPRESSED_PISTOL: { name: 'Quiet pistol', shots: 2, far: 15, draw: 0.5, wait: 0.9, quiet: true },
  WEAPON_FILIGREE_REVOLVER: { name: 'Engraved revolver', shots: 5, far: 17, draw: 0.45, wait: 0.75 },
  // Two from the owner's kitbash pack (assets/props/treasure).
  WEAPON_SUNDOWN: { name: 'Sundown six-shooter', shots: 6, far: 17, draw: 0.55, wait: 0.8 },
  WEAPON_MOTH: { name: 'The Moth', shots: 4, far: 13, draw: 0.45, wait: 0.75, quiet: true },
};
export const STARTER = 'WEAPON_DERRINGER';
export const gunWords = (g) => g.shots + ' shots a voyage · Good to ' + g.far + ' metres' + (g.quiet ? ' · Only people close by hear it' : ' · Loud');
const WALK = 1.25, ARMED_IN = 9, HEARD = 20, QUIET = 4, CREW = ['steward', 'officer', 'guard'], V = T.Vector3, UP = new V(0, 1, 0);
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, r2 = (x) => Math.round(x * 100) / 100;

export class Gun {
  constructor(L) {
    Object.assign(this, { L, f: 0, kick: 0, cool: 0, left: 0, used: 0, pitch: 0, on: false, shots: [], refused: 0, others: new Map(), killed: new Set() });
    const css = document.createElement('style'); css.textContent = '#gunSight{position:fixed;left:50%;top:50%;z-index:26;transform:translate(-50%,-50%);width:30px;height:30px;pointer-events:none;opacity:0;transition:opacity .12s}#gunSight i{position:absolute;inset:0;border:2px solid #fff;border-radius:50%;box-shadow:0 0 3px #000c,inset 0 0 3px #000c;transition:transform .12s,border-color .12s}#gunSight b{position:absolute;left:13px;top:13px;width:4px;height:4px;border-radius:50%;background:#fff;box-shadow:0 0 2px #000}#gunSight.up{opacity:1}#gunSight.hit i{border-color:#ff6a4d;transform:scale(.72)}#gunSight.no i{border-style:dashed;opacity:.7}#gunSight span{position:absolute;left:50%;top:40px;transform:translateX(-50%);white-space:nowrap;font:600 15px/1.3 "Segoe UI",system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000,0 0 6px #000}#gunSight.bang i{transform:scale(1.7)}';
    document.head.append(css); this.ui = document.createElement('div'); this.ui.id = 'gunSight'; this.ui.innerHTML = '<i></i><b></b><span></span>'; document.body.append(this.ui); this.say = this.ui.querySelector('span');
  }
  get id() { const w = this.L.profile?.equippedWeapon; return GUNS[w] ? w : STARTER; }
  get spec() { return GUNS[this.id]; }
  get p() { return this.L.player; }
  get match() { const M = this.L.match; return M?.on ? M : null; }
  reset() { this.used = 0; this.killed.clear(); this.shown = null; this.armed = null; this.waiting = null; this.tally = null; this.sent = ''; this.cool = this.f = this.kick = 0; this.on = this.told = false; this.shots.length = 0; this.p.anim?.bt29?.pistol?.aim(0); for (const o of this.others.values()) o.n.bt29?.pistol?.aim(0); this.others.clear(); this.ui.className = ''; }
  get total() { return this.spec.shots + (this.L.skills?.has('spare') ? 1 : 0); }
  get shotsLeft() { return Math.max(0, this.total - this.used); }

  /** Why it cannot come out now. */
  block() {
    const L = this.L, p = this.p, td = L.takedown;
    if (L.mode !== 'live' || L.isModalOpen() || L.boarding || L.lens?.open || L.oneGlass?.busy || L.match?.pvp?.dying || L.match?.pvp?.finished || !p.anim?.bt29) return 'busy';
    if (L.force?.busy || td?.struggle || td?.dead || td?.act || td?.brig?.moving || L.tools?.changing) return 'busy';
    if (L.tools?.powers?.choked) return 'You cannot see'; if (td?.brig?.inside) return 'They took your gun'; if (p.isHiding) return 'Get out first'; if (p.isSeated) return 'Stand up first'; if (p.activeStair) return 'Not on the stairs'; if (L.roll?.on || L.hands?.busy) return 'busy'; if (p.dragging) return 'Put them down first';
    return '';
  }
  /** GunFire, from the keyboard. */
  press(code) {
    if (code === 'GunAim') { const why = this.block(); if (why && why !== 'busy') this.L.hud?.showToast?.(why); return false; }
    if (code !== 'GunFire' || !this.on) return false;
    if (this.f < 0.97 || this.cool > 0) { this.eager = performance.now(); return true; }   // pressed a moment early: it goes off as soon as it can
    if (!this.shotsLeft) { this.L.audio?.playLocked?.(); this.L.hud?.showToast?.('Empty'); this.cool = 0.3; return true; }
    this._fire(); return true;
  }
  /** True: your legs are not yours this frame. Before the ship moves. */
  pre(dt, keys) {
    const want = !!keys.GunAim && !this.block(); if (want !== this.on) { this.on = want; this._tell(); if (want) { this.seenOut = 0; this.p.velocity?.set(0, 0, 0); } }
    const tc = this.L.tpCam; if (tc) tc.baseShoulderOffset = want ? 0.6 : 0.42;   // a step further out while it is up, so you see the gun and whoever is in front of it
    this.cool = Math.max(0, this.cool - dt); this.f = Math.max(0, Math.min(1, this.f + dt / (want ? this.spec.draw : -0.3)));
    this.dt = dt; if (!want) return false; const p = this.p, was = p.autoSpeed, face = p.facing; p.autoSpeed = WALK;
    p.update(dt, { KeyW: keys.KeyW, KeyA: keys.KeyA, KeyS: keys.KeyS, KeyD: keys.KeyD }, tc?.yaw ?? 0, this.L.interaction?.lift, this.L.audio); p.autoSpeed = was; p.facing = p.modelSlot.rotation.y = face; return true;   // a slow walk, whichever way, with your eyes where they were
  }

  /** After the camera has settled: turn to where it looks, bring it in close, and find who the ring is on. */
  camera(cam) {
    const L = this.L, p = this.p, k = ease(this.f), A = p.anim?.bt29, dt = this.dt || 1 / 60;
    this.kick *= Math.pow(0.86, dt * 60); const base = this.fov0 ??= cam.fov, fov = base - 14 * k; if (Math.abs(cam.fov - fov) > 0.02) { cam.fov = fov; cam.updateProjectionMatrix(); }
    if (this.on && this.block()) { this.on = false; this._tell(); }
    this.ui.classList.toggle('up', this.on && k > 0.5); if (!this.f && !this.was) return; this.was = this.f > 0;
    if (A) pistolOf(A).hold(this.id);
    if (!this.on) { if (A?.pistol) A.pistol.aim(k, this.pitch); return; }
    const d = cam.getWorldDirection(new V()), eye = cam.position.clone(); this.target = this._find(eye, d); const chest = p.position.clone(); chest.y += 1.42;
    const to = this.target ? this.target.at.clone() : eye.clone().addScaledVector(d, Math.max(6, this.spec.far)), yaw = Math.atan2(to.x - chest.x, to.z - chest.z); let turn = yaw - p.facing; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    p.facing += turn * (1 - Math.exp(-dt * 24)); p.modelSlot.rotation.y = p.facing; this.pitch = Math.max(-0.7, Math.min(0.7, Math.atan2(to.y - chest.y, Math.hypot(to.x - chest.x, to.z - chest.z))));
    const v = p.velocity || { x: 0, z: 0 }; A.pistol.aim(k, this.pitch + this.kick, L.fists?.ring.legs(A, p.modelSlot, p.facing, v.x, v.z, dt) || 0);
    if (this.eager && this.f >= 0.97 && this.cool <= 0) { const late = performance.now() - this.eager; this.eager = 0; if (late < 700) this.press('GunFire'); }
    this.ui.classList.toggle('hit', !!this.target && !this.target.no); this.ui.classList.toggle('no', !!this.target?.no); const n = this.shotsLeft; this.say.textContent = this.target?.no || (n ? n + (n === 1 ? ' shot left' : ' shots left') : 'Empty');
    const t = performance.now(); if (t - (this.told2 || 0) > 180) { this.told2 = t; this._tell(); }
    if (this.f > 0.9 && !this.seenOut) { this.seenOut = 1; if (t - (this.shown || -1e9) < 12000) return; this.shown = t; const seen = L.heat?.witnesses?.(7) || []; if (seen.length) { L.heat.add?.(seen.some((w) => CREW.includes(w.role)) ? 32 : 10); L.hud?.showToast?.((seen[0].name || 'Somebody') + ' has seen your gun'); } }
  }
  _tell() { const M = this.match; if (!M) return; const s = [this.on ? 1 : 0, this.id, r2(this.pitch)], j = s.join(); if (j === this.sent) return; this.sent = j; M.net.ev('p.aim', { on: s[0], g: s[1], p: s[2] }); }

  /** The first person the ring is on. */
  _find(eye, d) {
    const L = this.L, p = this.p, far = this.spec.far, step = L.evening?.step, chest = p.position.clone(); chest.y += 1.45; let best = null;
    const facing = new V(d.x, 0, d.z).normalize();
    for (const n of L.npcManager.npcs) {
      if (n.stashed || n.dead || n.down || n.taken || !n.bt29 || n.deck !== p.currentDeck || n.flight || !n.root.visible && n.remote == null) continue;
      const dist = flat(n.pos, p.position); if (dist > far + 12 || (n.pos.x - p.position.x) * facing.x + (n.pos.z - p.position.z) * facing.z < 0.15) continue;
      const top = n.seated ? 1.32 : n.crouch ? 1.2 : 1.72, along = Math.max(0.1, ((n.pos.x - eye.x) * d.x + (n.pos.z - eye.z) * d.z) / Math.max(1e-4, d.x * d.x + d.z * d.z)), q = eye.clone().addScaledVector(d, along);
      const side = Math.hypot(q.x - n.pos.x, q.z - n.pos.z), h = q.y - n.pos.y; const near = Math.max(0, Math.min(1, (6 - dist) / 3.5)), wide = 0.3 + 0.46 * near;
      // The view is over your shoulder, so facing somebody close puts the ring beside them. Close up, beside them is good enough. Further off, whoever the ring is square on comes first.
      if (side > wide || h < 0.05 - 0.3 * near || h > top + 0.08 + 0.3 * near) continue; const cost = dist + (side <= 0.3 ? 0 : dist < 1.5 ? 1.2 + side : 50 + side); if (best && cost > best.cost) continue;
      const at = new V(n.pos.x, n.pos.y + Math.max(0.5, Math.min(top - 0.1, h)), n.pos.z); if (L.raid.c.sight(p.currentDeck, chest, at, 0.02) !== 1) continue;
      best = { n, at, cost, dist, no: dist > far ? 'Too far away' : step?._protected(n) ? 'You still need them' : n.remote == null && step?.of(n)?.immune?.(n) ? 'Not this one' : '' };
    }
    return best;
  }

  _fire() {
    if (this.target?.no && this.target.no !== 'Too far away') { this.L.hud?.showToast?.(this.target.no); this.cool = 0.3; return; }   // no shot wasted on somebody it cannot touch
    const M = this.match, p = this.p, x = this.target && !this.target.no ? this.target : null, n = x?.n; this.used++; this.cool = this.spec.wait; this.kick = 0.32; this.ui.classList.add('bang'); setTimeout(() => this.ui.classList.remove('bang'), 90);
    const from = [r2(p.position.x), r2(p.position.y), r2(p.position.z)], d = { g: this.id, at: from, d: p.currentDeck, n: n && n.remote == null ? n.id : null, s: n?.remote ?? null };
    if (n) { this.waiting = { n, seen: this._seen(n), t: performance.now() }; }
    this._strike(x); if (!M) { this.bang(0, d); if (n) this.hit(0, d); else this._noise(null); return; }
    M.net.ev('p.shot', d);
    if (!n) return this._noise(null);
    if (n.remote != null) M.net.ev('v.shot', d, n.remote); else if (M.isHost) this._judge(M.me, d); else M.net.ev('v.shot', d, M.net.host);
  }
  /** Where it went: dust out of a coat, or plaster out of the wall behind, so you can see a miss. */
  _strike(x) {
    const L = this.L, W = L.blows, c = L.camera; if (!W || !c) return; W.jolt(0.8, -1); const d = c.getWorldDirection(new V());
    if (x) { const back = d.clone().setY(0).normalize(); W.flinch(x.n.bt29, back, 1.1, 0.4); W.puff(x.at.clone().addScaledVector(back, -0.2), back.multiplyScalar(-0.6), { size: 0.9 }); return; }
    const from = c.position.clone().addScaledVector(d, 2.2), to = from.clone().addScaledVector(d, 30), f = L.raid.c.sight(this.p.currentDeck, from, to, 0); if (f < 1) W.puff(from.lerp(to, f).addScaledVector(d, -0.08), d.multiplyScalar(-1), { size: 1.5, color: 0xb8ab97, n: 11 });
  }
  /** Who will know it was you: everybody near for a loud one, whoever is looking for a quiet one. */
  _seen(n) { const L = this.L, p = this.p, S = GUNS[this.id]; if (!S.quiet) return L.npcManager.npcs.filter((o) => o !== n && o.remote == null && !o.down && !o.dead && !o.stashed && o.deck === p.currentDeck && o.pos.distanceTo(p.position) < 14 && L.raid.c.sight(o.deck, { x: o.pos.x, y: o.pos.y + 1.45, z: o.pos.z }, { x: p.position.x, y: p.position.y + 1.45, z: p.position.z }, 0.02) === 1); return L.takedown._witnesses(n || {}).filter((o) => o.remote == null); }
  _noise(n, seen = this._seen(n), over = false) {
    const L = this.L, S = this.spec, crew = seen.filter((w) => CREW.includes(w.role)); if (S.quiet && !seen.length) { L.hud?.showToast?.(n ? 'They are dead · Nobody heard' : (over ? 'They rolled clear' : 'You missed') + ' · Nobody heard'); return; }
    crew.slice(0, 3).forEach((w) => L.heat?.remember?.(w)); L.heat?.add?.(crew.length ? 100 : seen.length ? 75 : 45); if (crew.length && n) this.armed ??= ARMED_IN;
    L.hud?.showToast?.((n ? 'They are dead' : over ? 'They rolled clear' : 'You missed') + ' · ' + (crew.length ? 'The crew saw you. Run' : seen.length ? (seen[0].name || 'Somebody') + ' saw you' : 'Everybody heard that. Get away'));
  }

  // ---------------------------------------------------------------- on every page
  heard(from, k, d) {
    const M = this.match; if (!M || !d) return; const r = M.rivals.get(from);
    if (k === 'p.aim') { if (from !== M.me && r) this.others.set(from, { n: r.n, f: this.others.get(from)?.f || 0, on: !!d.on, g: GUNS[d.g] ? d.g : STARTER, p: Math.max(-0.8, Math.min(0.8, +d.p || 0)), k: 0 }); return; }
    if (k === 'p.shot') { if (GUNS[d.g] && Array.isArray(d.at)) this.bang(from, d); return; }
    if (k === 'v.shot') return this._judge(from, d);
    if (k === 'v.miss') { if (this.waiting) { const w = this.waiting; this.waiting = null; this._noise(null, w.seen, !!d.r); } return; }
    if (k === 'p.hit' && (d.s != null ? d.s === from : from === M.net.host)) this.hit(d.by, d);
  }
  _judge(from, d) {
    const M = this.match, L = this.L, no = (why) => { this.refused++; this.why = why; if (from === M.me) this.heard(from, 'v.miss', {}); else M.net.ev('v.miss', { r: why === 'rolled' ? 1 : 0 }, from); }, S = GUNS[d?.g], r = M.rivals.get(from), now = performance.now();
    if (!S || r && (r.dead || r.done || r.left)) return no('gone');
    const log = (this.tally ||= new Map()).get(from) || []; if (from !== M.me && (log.length >= 7 || now - (log.at(-1) || -1e9) < 350)) return no('too many');
    const last = r?.n.buf.at(-1), by = from === M.me ? { deck: this.p.currentDeck, pos: this.p.position } : last && { deck: last.deck, pos: last }; if (!by) return no('where');
    let him, deck, y;
    if (d.s != null) { const p = this.p; if (d.s !== M.me || M.pvp.finished || M.pvp.dying || M.pvp.safe || L.mode !== 'live' || L.boarding || p.isHiding || p.activeStair || L.force?.mine) return no('cannot'); if (L.roll?.slip()) { L.hud?.showToast?.('The shot went over you'); return no('rolled'); } him = p.position; deck = p.currentDeck; }
    else { const n = M.world.npc(d.n); if (!n || n.dead || n.stashed || n.taken || n.flight || L.evening?.step.of(n)?.immune?.(n)) return no('npc'); him = n.pos; deck = n.deck; }
    if (by.deck !== deck || flat(by.pos, him) > S.far + 2.5) return no('far');
    const eye = (q) => ({ x: q.x, y: q.y + 1.4, z: q.z }); if (L.raid.c.sight(deck, eye(by.pos), eye(him), 0.02) !== 1 && L.raid.c.sight(deck, { x: d.at[0], y: d.at[1] + 1.4, z: d.at[2] }, eye(him), 0.02) !== 1) return no('wall');
    log.push(now); this.tally.set(from, log); M.net.ev('p.hit', { g: d.g, n: d.n, s: d.s, by: from, d: deck });
  }
  /** The flash and the noise. */
  bang(from, d) {
    const L = this.L, M = this.match, mine = !M || from === M.me, p = this.p, S = GUNS[d.g], o = this.others.get(from), actor = mine ? p.anim?.bt29 : M.rivals.get(from)?.n.bt29, at = new V(...d.at), far = at.distanceTo(p.position);
    if (actor && (mine || d.d === p.currentDeck)) { const g = pistolOf(actor); g.hold(d.g); g.fire(S.quiet ? 0.05 : 0.09); const m = g.gun.muzzle; if (m && L.blows) { const v = m.getWorldPosition(new V()), f = m.getWorldPosition(new V()).sub(g.hand.getWorldPosition(new V())).normalize(); L.blows.puff(v.addScaledVector(f, 0.08), f.multiplyScalar(0.7), { size: 0.8, color: 0xb9b6ae, n: S.quiet ? 4 : 9 }); } if (o) { o.k = 0.32; o.f = 1; } }
    const same = d.d === p.currentDeck, loud = mine ? 1 : same ? Math.max(0, 1 - far / (S.quiet ? 9 : 55)) : S.quiet || far > 30 ? 0 : 0.12; if (loud > 0) this._sound(loud, S.quiet, same ? far : 40);
    // People turn towards it, on the page that moves them.
    for (const n of L.npcManager.npcs) if (n.remote == null && !n.puppet && !n.down && !n.dead && !n.stashed && n.deck === d.d && n.pos.distanceTo(at) < (S.quiet ? QUIET : HEARD)) { n.waitTimer = Math.max(n.waitTimer || 0, 2.2 + Math.random()); if (!n.seated && !n.taken) n.facing = n.model.rotation.y = Math.atan2(at.x - n.pos.x, at.z - n.pos.z); }
  }
  hit(by, d) {
    const L = this.L, M = this.match, me = M ? M.me : 0, mine = by === me;
    if (!mine && L.blows) { const s = M.rivals.get(by)?.n.pos, v = d.s === me ? { a: this.p.anim?.bt29, pos: this.p.position } : (() => { const n = d.s != null ? M.rivals.get(d.s)?.n : M.world.npc(d.n); return n && { a: n.bt29, pos: n.pos }; })(); if (s && v?.a) { L.blows.flinch(v.a, new V(v.pos.x - s.x, 0, v.pos.z - s.z), 1.1, 0.4); if (d.s === me) L.blows.jolt(1.8, 1); } } this.shots.push([by, d.s ?? 'n' + d.n]);
    if (d.s != null) { if (mine) L.goals.tally.shot++; if (d.s === me && !M.pvp.dying && !M.pvp.finished) { L.audio?.playKnockout?.(); M.pvp.die(by, 'shot'); } }
    else {
      const n = M ? M.world.npc(d.n) : L.npcManager.npcs.find((q) => q.id === d.n); if (!n) return;
      if (!M || M.isHost || n.owner === me) { if (!n.dead) M ? L.evening.step._fall(n, by) : L.evening.step._fall(n); if (n.seated) n.seated = false; } else n.down = Math.max(n.down || 0, 0.6);
      if (mine) { this.killed.add(n.id); L.goals.tally.shot++; }
    }
    if (mine) { const w = this.waiting; this.waiting = null; if (w) this._noise(w.n, w.seen); }
  }
  /** The others, with theirs up. */
  after(dt) {
    // An officer with a revolver of his own takes a while to come. Out of sight by then, and he has to look for you.
    if (this.armed != null && (this.armed -= dt) <= 0) { this.armed = null; if (this.L.mode === 'live' && this.L.heat?.chase) this.L.takedown?._dispatchGun?.(); }
    if (this.waiting && performance.now() - this.waiting.t > 2500) { const w = this.waiting; this.waiting = null; this._noise(null, w.seen); }
    for (const [seat, o] of this.others) {
      const r = this.match?.rivals.get(seat), a = o.n.bt29; if (!r || !a) { this.others.delete(seat); continue; } const on = o.on && !r.dead && !r.done && !r.left;
      o.f = Math.max(0, Math.min(1, o.f + dt / (on ? 0.32 : -0.3))); o.k *= Math.pow(0.86, dt * 60); if (!o.f && !o.up) continue; o.up = o.f > 0; const g = pistolOf(a); g.hold(o.g);
      const n = o.n, w = o.w ||= { x: n.pos.x, z: n.pos.z, vx: 0, vz: 0 }, q = Math.min(1, dt * 12); if (dt > 0) { w.vx += ((n.pos.x - w.x) / dt - w.vx) * q; w.vz += ((n.pos.z - w.z) / dt - w.vz) * q; } w.x = n.pos.x; w.z = n.pos.z;
      g.aim(ease(o.f), o.p + o.k, on && !n.act && !n.down && !n.taken && !n.squared && this.L.fists?.ring.legs(a, n.model, n.facing, w.vx, w.vz, dt) || 0);
    }
  }
  _sound(v, quiet, far) {
    const a = this.L.audio, c = a?.ctx; if (!c || a.muted || c.state !== 'running') return; const t = c.currentTime, len = quiet ? 0.16 : 0.75, b = this[quiet ? 'bufQ' : 'buf'] ||= (() => { const b = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) { const x = i / d.length; d[i] = (Math.random() * 2 - 1) * (quiet ? Math.pow(1 - x, 5) * 0.5 : Math.pow(1 - x, 16) + 0.16 * Math.pow(1 - x, 3)); } return b; })();
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; const top = (quiet ? 1500 : 5200) / (1 + far / 14); f.frequency.setValueAtTime(top, t); f.frequency.exponentialRampToValueAtTime(Math.max(180, top / 9), t + len * 0.6); g.gain.value = (quiet ? 0.28 : 0.6) * v;
    s.buffer = b; s.connect(f).connect(g).connect(a.compressor || c.destination); s.start(t);
    if (!quiet) { const o = c.createOscillator(), h = c.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16); h.gain.setValueAtTime(0.5 * v, t); h.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.connect(h).connect(a.compressor || c.destination); o.start(t); o.stop(t + 0.24); }
  }
  hint() { return keyFor('GunAim'); }
  state() { return { id: this.id, on: this.on, f: +this.f.toFixed(2), left: this.shotsLeft, target: this.target && [this.target.n.id, +this.target.dist.toFixed(1), this.target.no], shots: this.shots, refused: this.refused, why: this.why, others: [...this.others].map(([s, o]) => [s, o.on, +o.f.toFixed(2)]) }; }
}
