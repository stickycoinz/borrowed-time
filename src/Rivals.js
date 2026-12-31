// Borrowed Time · THE OTHER THIEVES: what players can do to each other, and how it ends.
//
//   A player looks and is spoken to like anybody else aboard. The wheel offers the same things on them, and says the same.
//   LIFT     A fifth of what they are carrying, and a hard ring to hit. They feel your hand as it goes in: if they turn round or step
//            away before you take it, you get nothing. They know at once when the money goes. If your hand slips they see which one you are.
//   ACCUSE   Right: the crew come for them, and you are paid for it. Wrong: you have made a scene.
//   POISON   The same two doses. After five seconds they feel it, and see who did it. They have half a minute to kill that
//            player and live. The poisoner is told they are coming, and cannot sit it out in a wardrobe: they can be dragged out.
//   A body keeps what it carried until somebody searches it. Nobody else is told who did it before the results.
//   The page of the player it happens to decides whether it happened: that is where they really stood.
const HUNT = 30, FELT = 5, SHARE = 0.2, DEEP = 0.3, NEAR = 3.2, DRAG = 2.2, HID = 1, NAMED = 300, RICH = 1000, REACH = 4.2, NOTICE = 6000, CARRY = 45;
const money = (n) => '$' + Math.round(n).toLocaleString('en-US'), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const BACK = 5, SAFE = 4;   // seconds on the floor, and seconds nobody can touch you afterwards
import { FAIR } from './Place.js?v=20261223-wheel1';
const HOW = { escaped: 'Escaped', caught: 'Caught', sunk: FAIR ? 'Left behind in the fire' : 'Went down with the ship', killed: 'Killed', left: 'Left' };
const SEAT = [[0, 0], [0.42, 0], [-0.42, 0], [0.2, 0.45], [-0.2, -0.45], [0, 0.9]];
import { Spectate } from './Spectate.js?v=20261223-wheel1';
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };

const DEATHS = { neck_break: 'Your neck was broken', rear_stab_blend: 'Stabbed in the back', front_hug_stab: 'Stabbed', rail_garrote: 'Strangled', rear_chokehold: 'Strangled', chloroform_takedown: 'Smothered', elevator_ambush_takedown_v1: 'Stabbed' };
export class Rivals {
  constructor(M) {
    Object.assign(this, { M, L: M.L, finished: null, sick: null, named: new Set(), robbed: new Map(), boats: {}, kills: [] });
    document.head.append(el('style', { textContent: '#btSick{position:fixed;inset:0;z-index:25;pointer-events:none;opacity:0;transition:opacity .6s;background:radial-gradient(ellipse at center,#0000 28%,#1d2b12c4 78%,#0a1206f2)}#btEnd{margin:0 0 14px;padding:0;list-style:none;display:grid;gap:5px;text-align:left}#btEnd li{display:grid;grid-template-columns:1fr auto;gap:2px 14px;padding:8px 12px;border:1px solid #ffffff22;border-radius:6px;background:#ffffff0a;font-size:15px}#btEnd li.me{border-color:#c9a35c}#btEnd small{grid-column:1/-1;color:#c3d5da;font-size:13px}#btEndSay{margin:0 0 8px;color:#ffd890;font-size:14px}' }));
    this.hunt = new Hunt(this); this.deals = new Contracts(this); this.contest = new Contest(this); this.L.watch = new Spectate(M);   // once you are out
    document.body.append(this.shade = el('div', { id: 'btSick' }));
    document.head.append(el('style', { textContent: '#btFall{position:fixed;inset:0;z-index:46;display:grid;place-content:center;justify-items:center;gap:6px;pointer-events:none;text-align:center;color:#f6ecd6;font:600 16px/1.4 "Segoe UI",system-ui,sans-serif;background:radial-gradient(ellipse at center,#0a060699 0,#0a0606d9 75%);opacity:0;transition:opacity .5s}#btFall.on{opacity:1}#btFall h2{margin:0;font:400 34px/1.15 Georgia,serif;color:#fff5df}#btFall b{font:400 84px/1 Georgia,serif;color:#e8c66a;font-variant-numeric:tabular-nums}#btFall p{margin:0;max-width:440px}' }));
    document.body.append(this.fall = el('div', { id: 'btFall' }, el('h2'), el('p', { textContent: 'You are back in' }), el('b'), el('p', { className: 'w' })));
  }
  get list() { return this.M.rivals; }
  of(n) { return this.list.get(n.remote); }
  to(seat, k, d = {}) { this.M.net.ev(k, d, seat); }
  begin() { this.deals.begin(); this.contest.begin(); this.paid = new Set(); this.kills = []; this.ended = false; this.finished = this.dying = null; this.safeUntil = 0; this.fall.classList.remove('on'); this.t0 = performance.now(); this.sick = null; this.shade.style.opacity = 0; this.hunt.clear(); this.hunted = null; this.hands = new Map(); }
  hidden(r) { return !!((r.flags || 0) & HID); }

  // ---------------------------------------------------------------- the wheel, on one of them
  hint(n) { return this.of(n)?.rich ? '  /  Keeps one hand on a pocket' : this.L.evening.book?.stray?.(n) || ''; }
  liftBlock(n) { return performance.now() - (this.robbed.get(n.remote) || -1e9) < 90000 ? 'EMPTY POCKETS' : ''; }
  lifted(n, hit) {
    const L = this.L, seen = L.lens?.observersOf?.(n) || []; this.robbed.set(n.remote, performance.now()); L.audio?.playPickpocket?.(hit);
    if (hit) { L.raid?.crime?.(8, seen); /* they decide on their own page what you got */ L.style.theft(150, seen, { target: n }); L.heat.theft(seen); this.to(n.remote, 'v.lift', { deep: L.skills?.has('deep') ? 1 : 0, light: L.skills?.has('light') ? 1 : 0 }); return; }
    L.run.mistakes++; L.style.fumble(); L.run.pickpocketCooldown = 3; L.heat.theft(seen, 0.6); this.to(n.remote, 'v.felt'); L.hud?.showToast?.(n.name + ' caught your hand! Get away from here.');
  }
  /** The ring is open and your hand is on its way. */
  reaching(n) { this.to(n.remote, 'v.near', { light: this.L.skills?.has('light') ? 1 : 0 }); }
  poison(n, step) {
    const L = this.L, seen = L.lens?.observersOf?.(n) || []; step.doses--; L.audio?.playPickpocket?.(true); if (seen.length) L.heat.theft(seen);
    step.toast((seen.length ? (seen[0].name || 'Someone') + ' saw your hand · It works in a quarter of a minute' : 'Nobody saw · It works in a quarter of a minute. Be somewhere else · ' + left(step.doses)));
    this.deals.poisoned(n.remote, seen.length); this.to(n.remote, 'v.poison', { slow: L.skills?.has('slow') ? 1 : 0 });
  }
  /** You point at somebody and shout. Hunter.accuse has dealt with the noise. True: it was one of the others. */
  accused(n) {
    const L = this.L, seat = n.remote;
    if (this.named.has(seat)) { L.hud?.showToast?.('Nobody is listening · You have said that already'); return; }
    this.named.add(seat); this.to(seat, 'v.named');
    L.hud?.showSubtitle?.('You', 'Thief! That is a thief!', 3); L._awardHaul(NAMED, '+' + money(NAMED) + ' · You named a thief'); L.hud?.showToast?.('You were right · ' + (FAIR ? 'The Guard are' : 'The crew are') + ' after them');
    L.audio?.playLeadTriggered?.();
  }

  /** Whoever poisoned you is dead, so you are not going to be. */
  _cured(mine) {
    this.sick = null; this.shade.style.opacity = 0; if (mine) this.L.goals.tally.cured++; this.L.audio?.playLeadTriggered?.();
    this.L.hud?.showToast?.(mine ? 'They had the cure on them · You will live' : 'Somebody else got to them first · The cure is yours. You will live');
  }

  // ---------------------------------------------------------------- it happens to you
  get safe() { return performance.now() < (this.safeUntil || 0); }
  reachable(seat, far = REACH) { if (this.dying || this.safe) return false; const r = this.list.get(seat), p = this.L.player; if (!r || r.dead || r.done) return false; const b = r.n.buf.at(-1); return !!b && b.deck === p.currentDeck && Math.min(flat(b, p.position), flat(r.n.pos, p.position)) < far; }
  /** You are facing them: no hand gets into a pocket like that. */
  _facing(seat) { const n = this.list.get(seat).n.pos, p = this.L.player, d = flat(n, p.position); return d > 0.2 && ((n.x - p.position.x) * Math.sin(p.facing) + (n.z - p.position.z) * Math.cos(p.facing)) / d > 0.35; }
  heard(from, k, d) {
    const L = this.L, r = this.list.get(from), me = this.M.me;
    if (k === 'p.deal' || k === 'p.slip') return this.deals.heard(from, k, d);
    if (k === 'p.sum' || k === 'p.want' || k === 'c.st') return this.contest.heard(from, k, d); if (k === 'p.out') this.contest.out(from);
    if (k === 'v.near') {
      if (this.finished || !this.reachable(from) || performance.now() - (this.hands?.get(from) || -1e9) < 12000) return; this.hands.set(from, performance.now());
      setTimeout(() => { if (this.finished || L.mode !== 'live' || !this.reachable(from)) return; L.audio?.playLocked?.(); L.hud?.showToast?.('There is a hand at your pocket · Turn round or step away'); if (L.skills?.has('eyes')) this.hunt.glimpse(from); }, d.light ? 1800 : 300); return;
    }
    if (k === 'v.lift') {
      const turned = this.reachable(from, NEAR) && this._facing(from);
      if (this.finished || turned || !this.reachable(from, NEAR)) { if (turned) L.hud?.showToast?.('You turned round in time · They got nothing'); this.refused = (this.refused || 0) + 1; return this.to(from, 'v.got', { n: 0, miss: turned ? 2 : 1 }); }
      const n = Math.round(Math.min(L.run.haul, L.run.haul * (d.deep ? DEEP : SHARE)) / 10) * 10; if (n) { L.run.haul -= n; setTimeout(() => { if (!this.finished) { L._updateLiveHudText?.(); L.audio?.playLocked?.(); L.hud?.showToast?.('Somebody has been in your pocket · ' + money(n) + ' gone'); } }, d.light ? NOTICE : 400); }
      return this.to(from, 'v.got', { n });
    }
    if (k === 'v.got') { if (!this.robbed.has(from) || performance.now() - this.robbed.get(from) > 8000) return; const n = Math.max(0, Math.min(1e6, +d.n || 0)); if (d.miss) L.hud?.showToast?.(d.miss === 2 ? 'They turned round before you had it' : 'They had moved off'); else if (n) { L.goals.tally.pockets++; L._awardHaul(n, '+' + money(n) + ' · Out of a thief’s pocket'); } else L.hud?.showToast?.('Nothing in it worth having'); return; }
    if (k === 'v.felt') { if (this.reachable(from) && !this.finished) { L.audio?.playLocked?.(); L.hud?.showToast?.('You caught a hand in your pocket · That is the one'); this.hunt.glimpse(from); } return; }
    if (k === 'v.poison') {
      if (this.finished || this.sick || L.boarding || !this.reachable(from)) { this.refused = (this.refused || 0) + 1; return this.to(from, 'v.spilt'); }
      const felt = d.slow ? FELT + 4 : FELT; this.sick = { by: from, t: HUNT + felt + (L.skills?.has('stomach') ? 10 : 0), felt }; return;
    }
    if (k === 'v.knows') { this.hunted = { by: from, until: performance.now() + Math.min(45, +d.t || 0) * 1000 }; L.audio?.playDiscoverySting?.('high'); L.hud?.showToast?.('They have felt the poison, and they know it was you · Stay alive for ' + Math.round(Math.min(45, +d.t || 0)) + ' seconds'); return; }
    if (k === 'v.out') { if (this.hunted?.by === from && performance.now() < this.hunted.until + 2000 && L.player.isHiding && this.reachable(from, DRAG + 1)) { L.hiding?.leave?.(); L.hud?.showToast?.('They have dragged you out'); } return; }
    if (k === 'v.spilt') { L.evening.step.doses = Math.min(L.skills?.has('third') ? 3 : 2, L.evening.step.doses + 1); L.hud?.showToast?.('They never drank it · You still have the dose'); return; }
    if (k === 'v.named') { if (this.finished || !this.reachable(from)) return; L.heat?.add?.(60); L.audio?.playDiscoverySting?.('high'); L.hud?.showToast?.('Somebody has called you a thief · Get away from the ' + (FAIR ? 'Guard' : 'crew')); return; }
    if (k === 'p.rich') { if (r) r.rich = !!d.on; return; }
    if (k === 'p.dead') {
      if (!r) { this.deals.dead(from, d); this.contest.dead(from, d); return; } Object.assign(r, { dead: true, rich: false, body: { haul: +d.haul || 0, open: !!d.sea, t: 0 } }); r.n.sunk = !!d.sea; this.kills.push([d.by, from]); r.n.deck = d.at[0]; const b = { t: 1e15, deck: d.at[0], f: 0, act: 'Down', h: d.at[4], s: 0, x: d.at[1], y: d.at[2], z: d.at[3] }; r.n.buf = [{ ...b, t: 0 }, b];
      if (this.sick?.by === from) this._cured(d.by === me);
      this.deals.dead(from, d); this.contest.dead(from, d); if (d.by === me && from !== me) { L.hud?.showToast?.(d.sea ? 'It is done · What they were carrying went with them' : 'It is done · Whatever they were carrying is still on them'); } return;
    }
    if (k === 'p.back') { if (!r) return; Object.assign(r, { dead: false, gone: false, body: null, backAt: performance.now() }); const n = r.n; n.sunk = n.dead = false; n.down = 0; n.act = null; n.stashed = true; n.buf = []; if (n.bt29) { n.bt29.act = null; n.bt29.update(2, 0); } this.L.force?._rise(n, true); return; }
    if (k === 'p.rob') {
      const v = this.list.get(d.s); if (d.s === me) { if (this.dying) this.dying.robbed = true; return; } if (!v?.body || v.body.open) { if (from === me) L.hud?.showToast?.('Somebody has been through the pockets already'); return; }
      v.body.open = true; if (from === me) { L.audio?.playPickpocket?.(true); if (v.body.haul) L.goals.tally.bodies++, L._awardHaul(v.body.haul, '+' + money(v.body.haul) + ' · What they were carrying'); else L.hud?.showToast?.('Nothing on them'); } return;
    }
    if (k === 'p.carry') { const v = this.list.get(d.s); if (v && from === this.M.net.host) v.gone = true; return; }
    if (k === 'p.out') { if (!r) return; r.done = d.how; r.boat = d.boat || null; if (r.boat) { r.place = this._place(r.boat); L.hud?.showToast?.('Somebody has got away ' + (FAIR ? 'by ' : 'in ') + r.boat); } }
  }
  _place(boat) { const i = this.boats[boat] = (this.boats[boat] || 0) + 1; return SEAT[i - 1] || SEAT[5]; }
  /** Where the next to buy a seat in this boat sits. */
  seatAt(boat) { return SEAT[this.boats[boat] || 0] || SEAT[5]; }

  // ---------------------------------------------------------------- every frame
  after(dt) {
    const L = this.L, r = L.run;
    if (this.sick && !this.finished && !this.dying) {
      const s = this.sick, them = this.list.get(s.by); if (!L.force?.busy) s.t -= dt;   // while you have your hands on them it waits
      if (!s.told && (s.felt -= dt) <= 0) { s.told = true; s.of = s.t; L.audio?.playDiscoverySting?.('high'); L.hud?.showToast?.('You have been poisoned · They have the cure'); this.to(s.by, 'v.knows', { t: Math.round(s.t) }); }
      if (s.told) this.shade.style.opacity = Math.min(0.85, 0.75 * (1 - s.t / s.of) + 0.1);
      if (them?.left) { this.sick = null; this.shade.style.opacity = 0; L.hud?.showToast?.('Whoever poisoned you has gone · It wears off'); }
      else if (s.t <= 0 && !L.force?.busy && !L.player.activeStair && !L.player.inLift) { this.sick = null; this.die(s.by); }
    }
    this.hunt.after(); this.deals.after(dt); this.contest.after(dt);
    if (this.dying && !this.finished) {
      const d = this.dying; d.t -= dt; if (!d.going && !L.force?.laid.has('me')) L.player.anim.actBT29?.(dt, 'Down'); const s = String(Math.max(1, Math.ceil(d.t))), b = this.fall.querySelector('b'); if (b.textContent !== s) b.textContent = s; if (d.t < BACK - 0.7) this.fall.classList.add('on');
      if (d.t <= 0 && !d.going) { d.going = true; this._back(); }
    }
    if (!this.finished && r) { const rich = r.haul >= RICH; if (rich !== !!this.rich) { this.rich = rich; this.M.net.ev('p.rich', { on: rich ? 1 : 0 }); } }
    if (this.M.isHost) for (const v of this.list.values()) if (v.dead && !v.gone && (v.body.t += dt) > CARRY && !this.M.world.anyoneNear(v.n, 6)) { v.gone = true; this.M.net.ev('p.carry', { s: v.seat }); }
    for (const v of this.list.values()) if (v.boat) { if (FAIR) v.n.stashed = true; else this._rowed(v); }
  }
  /** Sitting in the boat they paid for, until it is gone. */
  _rowed(v) {
    const b = this.L.muster?.boats.find((q) => q.name === v.boat), n = v.n, h = b?.hull?.center || this.L.boats.find((q) => q.name === v.boat)?.hull?.center;
    if (!h || b?.state === 'away') { n.stashed = true; return; }
    const o = b?.group?.userData.off; n.stashed = false; n.deck = 'Boat'; n.seated = true; n.seatHipFixed = 0.51; n.huntSpeed = 0; if (n.bt29) { n.bt29.seatStyle = 'SitRest'; n.bt29.seatHip = 0.51; } n.aboard = { rival: true };
    n.pos.set(h[0] + v.place[0] + (o?.x || 0), h[1] + (o?.y || 0), h[2] + v.place[1]); n.facing = n.model.rotation.y = -Math.PI / 2;
  }
  /** A body lies 1.6 m back from where it stood and half a metre forward. The least turn that keeps it out of the walls. */
  _fallWay(p) {
    const N = this.M.M, { x, y, z } = p.position, room = (h) => { const s = Math.sin(h), c = Math.cos(h); let d = 0; while (d < 1.6 && N._free(x - s * (d + 0.2), y, z - c * (d + 0.2))) d += 0.2; return d + (N._free(x + s * 0.4, y, z + c * 0.4) ? 0.3 : 0); };
    let best = p.facing, most = room(best);
    for (let i = 1; i <= 12 && most < 1.85; i++) for (const k of [i, -i]) { const h = p.facing + k * Math.PI / 12, r = room(h); if (r > most + 0.05) { most = r; best = h; } }
    return best;
  }
  die(by, how = 'poison', words = '') {
    const L = this.L, p = L.player, r = L.run; if (this.finished || this.dying) return; let worth = 0; const sea = how === 'rail_push_takedown';
    L._closeSocial?.(); L._closeSafe?.(); L._closePickpocket?.(); L.lens?.cancel?.(); L.mingle?.leave?.(true); if (p.isHiding) L.hiding?.leave?.(); L.clearInputs?.(); L.takedown?._endStruggle?.();
    for (const S of L.evening.on) for (const x of S.things) if (x.holder === 'you') { worth += x.value || 0; Object.assign(x, { holder: 'hidden', stage: 'hidden', owner: null, fetching: false, pick: 'Take ' + x.what + (sea ? ' from beside the rail' : ' from the body'), spot: { deck: p.currentDeck, x: +p.position.x.toFixed(2), z: +p.position.z.toFixed(2) } }); }
    const cut = how !== 'poison' && how !== 'shot'; if (!cut) p.facing = this._fallWay(p);
    const W = this.M.world, O = L.oneGlass; if (W.glassSeat === this.M.me && O) { W.leaveGlass(); Object.assign(O, { stage: 'gone', held: false, talk: null }); O.fade.style.opacity = 0; O._sober?.(); }
    this.M.world.flush(); this.M.net.ev('p.dead', { by, how, sea: sea ? 1 : 0, haul: Math.max(0, Math.round(r.haul - worth)), at: [p.currentDeck, +p.position.x.toFixed(2), +p.position.y.toFixed(2), +p.position.z.toFixed(2), +p.facing.toFixed(2)] });
    this.dying = { t: BACK, by, how }; this.killer = by; L.hud?.showToast?.(''); L.heat?.reset?.(); L.hunter?.stop?.(); this.sick = null; this.shade.style.opacity = 0;
    this.fall.querySelector('h2').textContent = words || (how === 'poison' ? 'Poisoned by one of the others' : how === 'shot' ? 'Shot by one of the others' : sea ? 'Thrown overboard by one of the others' : (DEATHS[how] || 'Killed') + ' by one of the others');
    this.fall.querySelector('.w').textContent = sea ? '' : r.haul > worth ? 'You keep your ' + money(r.haul - worth) + ', unless somebody searches your body first.' : '';
  }
  /** The ship did it: an officer's bullet, or Celia. In a match that is five seconds on the floor, like anything else. */
  fallen(by, opts = {}) {
    if (this.finished || this.dying) return !!this.dying; this.die(null, 'ship', opts.title || 'Caught by ' + by); return true;
  }
  /** Back on your feet, somewhere else, with the crew none the wiser. */
  async _back() {
    const L = this.L, p = L.player, r = L.run, d = this.dying, td = L.takedown, [x, y, z, h, deck] = this.M.again();
    if (d.robbed) { r.haul = 0; L._updateLiveHudText?.(); }
    L.force?._rise('me', true); if (td) { td._lockBrig(false); Object.assign(td.brig, { inside: false, moving: false, guard: null }); td.gun = td.dead = null; td.marked = null; }
    L.heat?.reset?.(); L.heat?.forget?.(); L.gun?.reset(); L.fists?.reset(); L.hands?.reset(); L.roll?.reset(); const b29 = p.anim?.bt29, up = () => { if (b29) { b29.act = null; b29.update(2, 0); } }; up();
    try { await td?.teleport?.(x, y, z, h, deck); } catch (e) { console.warn('[Rivals] coming back', e); }
    if (this.dying !== d || this.finished) return;
    if (L.force) L.force.overside = false; p.modelSlot.visible = true; up(); this.dying = null; this.safeUntil = performance.now() + SAFE * 1000; L.heat._calm = 10; this.fall.classList.remove('on'); this.M.net.ev('p.back', {});
    L.hud?.showToast?.(d.robbed ? 'You are back · Somebody went through your pockets' : 'You are back');
  }
  /** F, beside the body of one of the others. */
  reach(p) {
    const s = this.sick, h = s?.told ? this.list.get(s.by) : null; if (h && this.hidden(h) && !h.dead && h.n.deck === p.currentDeck && flat(h.n.pos, p.position) < DRAG && Math.abs(h.n.pos.y - p.position.y) < 1.5) return { say: 'Drag them out', go: () => { this.L.audio?.playPickpocket?.(true); this.to(s.by, 'v.out'); } };
    const prize = this.contest.reach(p); if (prize) return prize;   // it lies beside whoever had it: first of all
    for (const v of this.list.values()) if (v.dead && !v.gone && !v.body.open && v.n.deck === p.currentDeck && flat(v.n.pos, p.position) < 2) return { say: 'Search the body', body: v.n, go: () => { const seen = this.L.lens?.observersOf?.(v.n) || []; if (seen.length) this.L.heat.theft(seen); this.M.net.ev('p.rob', { s: v.seat }); } };
    return null;
  }

  // ---------------------------------------------------------------- the end of it
  /** how: escaped, caught, sunk, killed. */
  finish(how, haul, boat) {
    if (this.finished) return; this.dying = null; this.fall.classList.remove('on'); this.M.world.leaveGlass(); const T = this.L.goals.tally; T.look(0); this.finished = { how, haul: Math.round(haul || 0), boat, by: how === 'killed' ? this.killer : null, most: Math.round(Math.max(T.most, how === 'escaped' ? this.L.run.carried || 0 : 0)), k: T.players, g: T.guests }; this.sick = null; this.shade.style.opacity = 0; if (boat) this._place(boat);
    if (how !== 'killed') { let any = false; for (const S of this.L.evening.on) for (const x of S.things) if (x.holder === 'you' && how === 'caught') { S.seized(x, 'you are searched'); any = true; } if (any) this.M.world.flush(); this.M.net.ev('p.out', { how, boat }); }
    this.M.net.text({ t: 'out', res: this.finished }); this.L.player.modelSlot.visible = false; this.table();
  }
  gone(seat) { return this.list.get(seat)?.left; }
  room(m) { if (this.ended) return; this.seats = m.seats; if (this.finished) this.table(); }   // once it is over the list stands, whoever opens the next lobby
  over(seats) { this.seats = seats; this.ended = true; if (!this.finished && this.M.on && this.L.mode === 'live') this.L._finishVoyage(false); this.table(); if (this.M.waiting) this.M.waiting(); }
  table() {
    const box = this.L.dom?.payoutModal?.querySelector('.ls-payout-rows'); if (!box || !this.M.deal) return;
    const who = new Map(this.M.deal.seats.map((s) => [s.seat, s.name])), rows = [...who].map(([seat, name]) => { const s = this.seats?.find((q) => q.seat === seat), res = seat === this.M.me ? this.finished : s?.res; return { seat, name, res: res || (s ? null : { how: 'left', haul: 0 }) }; });
    const paid = (o) => o.res?.how === 'escaped' ? o.res.haul : -1; rows.sort((a, b) => paid(b) - paid(a)); const still = rows.filter((o) => !o.res).length;
    if (this.ended) this.L.watch.card(); if (this.ended && rows.length > 1) return this._top(box, who);
    const list = el('ol', { id: 'btEnd' });
    for (const o of rows) { const li = el('li', { className: o.seat === this.M.me ? 'me' : '' }, el('b', { textContent: o.name + (o.seat === this.M.me ? ' (you)' : '') }), el('span', { textContent: !o.res ? (FAIR ? 'Still at the Fair' : 'Still aboard') : HOW[o.res.how] + (o.res.how === 'escaped' ? ' · ' + money(o.res.haul) : '') })); const s = o.res?.how === 'killed' ? (this.ended ? 'Killed by ' + (who.get(o.res.by) || 'somebody') : 'Killed') : o.res?.boat ? o.res.boat : ''; if (s) li.append(el('small', { textContent: s })); list.append(li); }
    for (const id of ['btEnd', 'btEndSay', 'btTop']) document.getElementById(id)?.remove();
    box.before(el('p', { id: 'btEndSay', textContent: this.ended ? 'Everybody is accounted for.' : still ? still + (still > 1 ? ' are' : ' is') + (FAIR ? ' still at the Fair.' : ' still aboard.') + ' Who did what is told when they are done.' : '' }), list); this.L.watch.card();
  }
  /** Everybody is off the ship: the top of the room (Room.js), and what it earned you. */
  _top(box, who) {
    const rows = lines((this.seats || []).map((s) => (s.seat === this.M.me ? { ...s, res: this.finished || s.res } : s)), who, this.kills), P = prizes(rows), has = (k) => P[k].who.some((o) => o.seat === this.M.me);
    for (const id of ['btEnd', 'btEndSay', 'btTop']) document.getElementById(id)?.remove();
    box.before(el('div', { id: 'btTop' }, ...board(rows, this.M.me))); const card = box.closest('.ls-payout-card'); if (card) card.scrollTop = 0;   // the top of the room is what everybody waited for
    this.M.series.card(); this.L.goals.room({ out: has('out'), held: has('held'), kills: has('kills'), of: rows.length });
  }
  share() { return [...this.list.values()].filter((v) => v.dead || v.done).map((v) => [v.seat, v.dead ? 1 : 0, v.done || null, v.boat || null, v.body ? [v.body.haul, v.body.open ? 1 : 0] : null, v.gone ? 1 : 0, v.n.deck, v.n.pos.x, v.n.pos.y, v.n.pos.z]); }
  told(d) { for (const [seat, dead, done, boat, body, gone, deck, x, y, z] of d || []) { const v = this.list.get(seat); if (!v) continue; if (dead && !v.dead && !(performance.now() - v.backAt < 5000)) { v.dead = true; v.body = { haul: body[0], open: !!body[1], t: 0 }; const b = { t: 1e15, deck, f: 0, act: 'Down', h: 0, s: 0, x, y, z }; v.n.buf = [{ ...b, t: 0 }, b]; } if (body && v.body && body[1]) v.body.open = true; if (gone) v.gone = true; if (done && !v.done) { v.done = done; v.boat = boat; if (boat) v.place = this._place(boat); } } }
  mine() { return { sick: this.sick ? { ...this.sick } : null, named: [...this.named] }; }
  back(o) { if (!o) return; if (o.sick) this.sick = { ...o.sick }; this.named = new Set(o.named || []); }
  state() { return { finished: this.finished, sick: this.sick && +this.sick.t.toFixed(1), refused: this.refused || 0, kills: this.kills, dead: [...this.list.values()].filter((v) => v.dead).map((v) => [v.seat, v.body.haul, v.body.open, !!v.gone]) }; }
}
import { lines, prizes, board } from './Room.js?v=20261223-wheel1';
import { Hunt } from './Hunt.js?v=20261223-wheel1';
import { Contracts } from './Contracts.js?v=20261223-wheel1';
import { Contest } from './Contest.js?v=20261223-wheel1';
import { left } from './StepIn.js?v=20261223-wheel1';

