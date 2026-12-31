// Borrowed Time · A MATCH: up to six players on one ship.
//
//   One page runs the ship (the host): the crowd, the stories, the boats and the clock. The others see what it sees. Each page runs its own
//   player, and whoever is after that player: a steward in pursuit and the detective belong to the page of the person they are chasing.
//   If the host goes, the next page takes the ship over from the last state it was told (MatchWorld.js).
//   Nobody is ever told which of the people aboard are players. Their names are in the lobby and in the results, nowhere else.
import { showRoom } from './Room.js?v=20261223-wheel1';
import { THREE as T } from './three.js?v=20261223-wheel1';
import { wetAt } from './ShipTilt.js?v=20261223-wheel1';
import { Net, Offset, between, now } from './Net.js?v=20261223-wheel1';
import { Lobby } from './Lobby.js?v=20261223-wheel1';
import { BT29Actor, loadBT29, isFemaleBody } from './BT29.js?v=20261223-wheel1';
import { dealing, dice, hashOf, seeded } from './Seed.js?v=20261223-wheel1';
import { FAIR, FLOORS, HOME, farOff, placeUrl } from './Place.js?v=20261223-wheel1';
import { placeLink } from './FairGame.js?v=20261223-wheel1';
import { START as GROUNDS, burnt } from './FairMatch.js?v=20261223-wheel1';
import { evenPace, gatherRound, Mixer } from './Knots.js?v=20261223-wheel1';
import { apart, coatName, unlike } from './Wardrobe.js?v=20261223-wheel1';
import { World } from './MatchWorld.js?v=20261223-wheel1';
import { Series } from './Series.js?v=20261223-wheel1';
import { Rivals } from './Rivals.js?v=20261223-wheel1';

const DECK = FAIR ? Object.keys(FLOORS) : ['Lower', 'F', 'E', 'D', 'C', 'B', 'A', 'Boat'], ACT = [null, 'Down', 'Struggle', 'Stagger', 'Search', 'SearchLow', 'Punch', 'Rise', 'GetUp', 'Crouch', 'Jab', 'Heavy', 'Shove', 'HitHead', 'Reel', 'Roll'];
const POSE_MS = 66, PEOPLE_MS = 100, ALL_MS = 2000, BEHIND = 110, BEHIND_CROWD = 200, FAR = 150, ME = 26, ONE = 11;
const HID = 1, SAT = 2, LOW = 4, LIFT = 8, AWAY = 16, STAIR = 32, FISTS = 64, READY = 128;
const START = FAIR ? GROUNDS : [['D', 0.1, 7.6], ['C', -1.2, 8.4], ['B', -3.1, 6], ['A', -1.5, 5.2], ['D', -7.3, 19.5], ['C', -7.3, -25.4], ['B', 6.9, 12], ['A', -7.9, -10], ['D', -3.9, -5.2]];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clampB = (v) => Math.max(0, Math.min(255, Math.round(v)));
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export class Match {
  constructor({ living, npcs, player, interaction, raid, hud, scene, renderer, camera, clear }) {
    Object.assign(this, { L: living, M: npcs, P: player, I: interaction, raid, hud, scene, renderer, camera, clear });
    living.match = npcs.match = interaction.match = this;
    this.net = new Net(); this.on = false; this.rivals = new Map(); this.phase = 'none'; this.owned = new Set(); this.sent = new Map(); this.tPose = this.tPeople = this.tAll = 0; this.offs = new Map(); this.seq = 0;
    this.lobby = new Lobby({
      name: () => { try { return localStorage.getItem('bt.match.name') || ''; } catch { return ''; } },
      create: (n) => this.enter(n, { create: true }), join: (code, n) => this.enter(n, { code }), ready: (on) => this.net.text({ t: 'ready', on }), start: () => this.start(), leave: () => this.leave(), skills: (box) => this.L.skills.render(box),
    });
    this.world = new World(this); this.pvp = new Rivals(this); this.series = new Series(this);
    this.net.hear({
      welcome: (m) => this._welcome(m), no: (m) => { if (this.on || this.phase === 'loading') { this.on = false; try { sessionStorage.removeItem('bt.match.mine'); sessionStorage.setItem('bt.match.say', m.say); } catch { /* private window */ } location.reload(); return; } this.watching = false; this.lobby.counting(''); this.lobby.door(m.say, true); this.phase = 'none'; }, room: (m) => this._room(m), deal: (m) => this._deal(m.deal), loading: (m) => { if (this.phase === 'loading') this.lobby.counting(m.got < m.of ? (FAIR ? 'Waiting for everybody to come in · ' : 'Waiting for everybody to come aboard · ') + m.got + ' of ' + m.of : 'Casting off'); },
      go: (m) => this._go(m.in), host: (m) => this._host(m), ev: (m) => this.world.heard(m), snap: (m) => this.world.snap(m), past: () => { this.catching = true; }, caught: () => { this.catching = false; this.world.caughtUp(); }, gone: (m) => this._gone(m.seat),
      over: (m) => { if (this.watching) { this.watching = false; this.phase = 'lobby'; this.L.goals.absent(showRoom(m.seats, this.net.seat)); this.lobby.counting(''); this.net.text({ t: 'again' }); return; } this.series.over(m); this.pvp.over(m.seats); }, cast: () => { if (!this.on && this.isFirst) this.start(); }, lost: (m) => this.world.lost(m), bin: (seat, kind, v, at) => this._bin(seat, kind, v, at), down: (m) => this._down(m), tick: () => { if (document.hidden) this.onTick?.(); }, unsent: (o) => this.world.unsent(o),
    });
    document.addEventListener('visibilitychange', () => { if (this.on) this.net.tick(document.hidden ? 33 : 0); });
    window.addEventListener('pagehide', () => this.world.keepMine());
    this._button(); this._return();
  }

  get me() { return this.net.seat; }
  /** Whoever starts matches from the lobby. */
  get isFirst() { return this.net.isHost; }
  get isHost() { return this.on && this.net.isHost; }
  get guest() { return this.on && !this.net.isHost; }
  /** Another player, or somebody who has their hands full with one. */
  theirs(n) { return this.on && (n.remote != null || n.owner != null && n.owner !== this.me); }
  /** Out of the results, into the lobby again. The page starts afresh: everybody aboard has to be who they were to begin with. */
  back2() { try { sessionStorage.removeItem('bt.match.mine'); } catch { /* private window */ } location.reload(); }
  /** Out of a match before it is over. This tab forgets its seat, so that it is not put back in it. */
  quit() { if (this.net.up) this.net.text({ t: 'leave' }); this.on = false; this.net.forget(); try { sessionStorage.removeItem('bt.match.mine'); } catch { /* private window */ } setTimeout(() => this.net.close(), 150); }
  /** This page is the one that moves n and decides for them. */
  mine(n) { return n.remote != null ? false : n.owner != null ? n.owner === this.me : this.net.isHost; }

  // ---------------------------------------------------------------- the lobby
  _button() {
    placeLink(FAIR);
    const row = document.getElementById('btnStepAboard')?.parentElement; if (!row) return;
    const b = Object.assign(document.createElement('button'), { id: 'btnTogether', className: 'ls-ghost-btn', textContent: 'Play together', type: 'button' }); b.onclick = () => this.lobby.door(); row.append(b);
  }
  _return() {
    const code = new URLSearchParams(location.search).get('join'), kept = Net.kept();
    if (kept && kept.place && kept.place !== (FAIR ? 'fair' : 'ship')) { this._elsewhere(kept.place === 'fair'); return; }
    if (kept) { this.back = true; this.lobby.counting('Going back to your match'); this.net.open(this.who(), kept); return; }
    try { const go = JSON.parse(sessionStorage.getItem('bt.match.go') || 'null'); sessionStorage.removeItem('bt.match.go'); if (go) { this.lobby.door(''); this.enter(...go); return; } } catch { /* start from the door */ }
    try { const s = sessionStorage.getItem('bt.match.say'); if (s) { sessionStorage.removeItem('bt.match.say'); this.lobby.door(s, true); return; } } catch { /* nothing to tell */ }
    try { const d = sessionStorage.getItem('bt.match.door'); if (d) { sessionStorage.removeItem('bt.match.door'); this.lobby.door('', false, d === '1' ? '' : d); return; } } catch { /* nothing to open */ }
    if (code) this.lobby.door('', false, code.toUpperCase().slice(0, 6));
  }
  /** What the others will see of you: the body, its cloth, skin and hair. */
  look() {
    const A = this.P.anim, b = A.bt29, h = b?.hair || {}, s = A.currentSpec || {};
    return { ...(FAIR ? { p: 'fair' } : {}), o: s.id, r: s.role, b: b?.tpl?.name, t: b?.tint ?? null, s: b?.skin ?? null, h: { style: h.style, face: h.face || 'none', color: h.color } };
  }
  /** The match is at the other place: over there, and straight in. */
  _elsewhere(fair, go) { try { if (go) { this.net.forget(); sessionStorage.setItem('bt.match.go', JSON.stringify(go)); } } catch { /* private window */ } this.net.w?.postMessage({ k: 'close' }); this.lobby.counting(fair ? 'Going to the World’s Fair' : 'Going to the Titanic'); location.replace(placeUrl(fair)); }
  who(name) { try { if (name) localStorage.setItem('bt.match.name', name); name ||= localStorage.getItem('bt.match.name'); } catch { /* private window */ } return { name: name || 'Guest', look: this.look() }; }
  enter(name, how) {
    if (this.L.mode !== 'staging' || this.L._rigBusy) return;
    if (this.stale) { try { sessionStorage.setItem('bt.match.go', JSON.stringify([name, how])); } catch { /* private window */ } location.reload(); return; }   // the crowd was dressed for your last voyage
    this.L.audio?.unlock?.(); this.lobby.say('Connecting'); this.net.open(this.who(name), how);
  }
  leave() { if (this.net.up) this.net.text({ t: 'leave' }); this.net.close(); this.phase = 'none'; this.lobby.hide(); }
  start() { this.net.text({ t: 'start', tale: Math.floor(Math.random() * 1000), set: this.set || null }); }

  _welcome(m) {
    this.lobby.lan = m.lan || null;
    if (m.phase === 'next' && m.next) {   // on the way to the next match of a set
      const there = m.next.place === 'fair'; if (this.on || there !== FAIR) return this.series.go(m.next.place);
      this.phase = 'next'; this.standing = m.state; this.offs.clear(); this.net.text({ t: 'here' }); this.series.gather(m); return;
    }
    const first = m.deal?.seats?.[0]?.look || m.seats?.find((s) => s.seat === m.host)?.look, fair = first?.p === 'fair'; if (!this.on && first && fair !== FAIR) { this._elsewhere(fair, [this.net.me?.name, { code: m.code, token: m.token }]); return; }   // whoever runs it is somewhere else
    this.lobby.counting(''); this.standing = m.state; this.phase = this.phase === 'play' ? 'play' : m.phase; this.offs.clear();
    if (!this.on && m.phase === 'play' && m.seats?.find((s) => s.seat === m.seat)?.res) { this.watching = true; this.lobby.counting('Your evening is over · Waiting for the others to finish theirs'); return; }
    if (m.phase === 'over' && !this.on) { if (m.seats?.find((s) => s.seat === m.seat)?.res) this.L.goals.absent(showRoom(m.seats, m.seat)); this.net.text({ t: 'again' }); this.phase = 'lobby'; this.series.room(m); return; }
    if (this.on) { if (m.deal?.round === this.deal?.round) { this.net.text({ t: 'loaded', round: m.deal.round }); this.hud?.showToast?.('You are back'); } return; }   // the line was away; the ship here never stopped
    if ((m.phase === 'play' || m.phase === 'loading') && m.deal) { if (m.state === 'watch') { this.lobby.door('That match has set out without you.', true); this.net.close(); return; } this.late = m.phase === 'play'; this._deal(m.deal); }
  }
  _room(m) {
    this.room = m; if (this.series.room(m)) return;
    if (this.phase === 'next' && m.phase === 'lobby') { this.phase = 'lobby'; if (m.seats.length > 1) { this.lobby.counting('Setting out'); return; } this.lobby.counting(''); }   // they are cast off at once
    if (m.phase === 'lobby' && !this.on) { this.phase = 'lobby'; this.lobby.show(m, this.me); }
    this.pvp.room(m);
  }
  _down(m) {
    if (!this.on && this.phase !== 'loading') { if (!m.up && (m.tries || 0) > 2) { this.lobby.counting(''); this.net.close(); this.lobby.door('There is no match server here. You can still play alone: go back and ' + (FAIR ? 'walk in.' : 'step aboard.'), true); this.phase = 'none'; } else this.lobby.say('The connection was lost. Trying again', true); return; }
    if (!this.saidDown) { this.saidDown = true; this.hud?.showToast?.('The connection was lost · Trying again'); setTimeout(() => { this.saidDown = false; }, 5000); }
  }

  // ---------------------------------------------------------------- setting out
  async _deal(deal) {
    if (!deal.seats.some((s) => s.seat === this.me)) { this.lobby.door('That match has set out without you. You were not ready.', true); this.net.forget(); this.net.close(); this.phase = 'none'; return; }   // they stay behind
    if (this.phase === 'dealing' || this.on) return;
    const looks = unlike(deal.seats.map((s) => s.look)); deal = { ...deal, seats: deal.seats.map((s, i) => ({ ...s, look: looks[i] })) };   // no two players alike
    window.__opening?.done?.(); this.phase = 'dealing'; this.deal = deal; this.lobby.hide(); this.lobby.counting(FAIR ? 'Coming in' : 'Coming aboard');
    try {
      await this.L.shipLoader.propSwapReady; this.L.shipLoader.propSwap?.solids?.();
      await this._mine(looks[deal.seats.findIndex((s) => s.seat === this.me)]); await this.dress(looks);
      for (const s of deal.seats) if (s.seat !== this.me) { await this._body(s); await this.pvp.deals.shoot(s.seat, s.look); }
      this.L.hideout?.setActive?.(false);
      this.dealt = true; const [x, z, h, deck, y] = this.spawn(); this.dealt = false; await this.L.takedown?.teleport?.(x, y, z, h, deck);   // that deck, ready before the others are kept waiting
      // Nobody sets out before their whole ship is standing: decks put together under your feet are what made the first minutes stutter.
      const S = this.L.shipLoader; if (S.rush) S.rush.on = S.wholeAt !== 1; const say = setInterval(() => { if (this.phase === 'dealing') this.lobby.counting((FAIR ? 'Coming in · ' : 'Coming aboard · ') + Math.round((S.wholeAt || 0) * 100) + '%'); }, 250);
      try { await Promise.race([S.whole?.(), new Promise((r) => setTimeout(r, 90000))]); } finally { clearInterval(say); }
      await S.warm?.(this.scene);
      this.phase = 'loading'; this.net.text({ t: 'loaded', round: deal.round });
      if (this.late) this._go(0);
    } catch (e) { console.error('[Match] could not come aboard', e); this.lobby.counting('This page could not load the match. Reload to try again.'); }
  }
  /** Everybody back where the ship was built with them. */
  _home() {
    for (const n of this.M.npcs) if (n.first && !n.seated && !n.isStaticCrowd && !n.transit) { n.pos.copy(n.first.pos); n.root.position.copy(n.pos); Object.assign(n, { routine: n.first.routine, deck: n.first.deck, stopIdx: 0, waitTimer: 0, _leg: null }); }
  }
  /** Your own coat and hair, if somebody else came in the same. Whatever you change into later is told apart too. */
  async _mine(k) {
    const A = this.P.anim, was = this.look(); if (!k || !A.bt29) return;
    A.unlike = (spec, q) => (spec.id === k.o && q.b === k.b ? { t: k.t, h: { ...k.h } } : apart(q, [...this.rivals.values()].map((r) => ({ b: r.n.base.body, t: r.n.base.tint, s: r.n.base.skin, h: r.n.base.hair })), k));
    if (same(was.t, k.t) && same(was.h, k.h)) return;
    this.recoat = same(was.t, k.t) ? '' : coatName(k.b, k.t); await A.loadRig(k.o);
  }
  /** The crowd copies every player, by the same rule on every page. */
  async dress(looks) {
    const players = looks.map((k) => ({ body: k.b, female: isFemaleBody(k.b), guest: (k.r || 'passenger') === 'passenger', tint: k.t, skin: k.s, hair: { ...k.h } }));
    for (const n of new Set([...this.M.npcs, ...this.M.reserve])) if (n.base0) { n.base = { ...n.base0, hair: { ...n.base0.hair } }; n.echo = null; }   // whoever this page had given a part to before
    const C = this.L.casting; C.release(); C.played.clear(); this.raid.quarry = this.M.npcs[1]; this.raid.hunter = this.M.npcs[25];
    this._home();
    await this.M.applyCrowdLook(null, players);
  }
  async _body(s) {
    const k = s.look, tpl = await loadBT29(k.b), id = 200 + s.seat, roll = dice(this.deal.seed ^ (id * 7919));
    const actor = seeded(id, () => new BT29Actor(tpl, k.t, { ...k.h }, k.s)), root = new T.Group(); root.name = 'NPC_' + id;
    const shadow = new T.Mesh(this.M._shadowGeo, this.M._shadowMat); shadow.position.y = 0.015; root.add(shadow, actor.model); root.visible = false; this.M.group.add(root);
    const crowd = this.M.npcs.filter((n) => n.role === (k.r || 'passenger')), like = crowd[Math.floor(roll() * crowd.length)];
    const n = { bt29: actor, base: { body: k.b, tint: k.t, skin: k.s, hair: { ...k.h }, female: tpl.female, guest: true, locked: true }, id, remote: s.seat, puppet: true, part: true, isStaticCrowd: true, stashed: true,
      rig: k.o, name: like?.name || 'First-Class Guest', role: k.r || 'passenger', deck: HOME, root, model: actor.model, pos: root.position, facing: 0, speed: 1.3, routine: [], stopIdx: 0, waitTimer: 0, mixer: null, idleAction: null, walkAction: null, walkWeight: 0,
      visible: false, animAccum: 0, simAccum: 0, stuckTimer: 0, buf: [] };
    this.rivals.set(s.seat, { seat: s.seat, n, live: true, flags: 0, haul: 0 });
  }
  /** Somebody changed clothes. */
  async redress(seat, k) {
    const r = this.rivals.get(seat); if (!r || !k?.b) return; const n = r.n, a = n.bt29;
    n.rig = k.o; n.role = k.r || 'passenger'; n.base = { ...n.base, body: k.b, tint: k.t, skin: k.s, hair: { ...k.h } };
    if (a.tpl.name !== k.b) await this.M._swapBody(n, k.b, k.t, { ...k.h }, k.s); else { if (!same(a.tint, k.t)) a.setTint(k.t); if (a.skin !== k.s) a.setSkin(k.s); if (!same({ style: a.hair?.style, face: a.hair?.face || 'none', color: a.hair?.color }, k.h)) a.setHair({ ...k.h }); }
  }

  /** Where you come back: as far from the others as may be. */
  again() {
    const far = ([deck, x, z]) => Math.min(60, ...[...this.rivals.values()].filter((r) => r.live && !r.dead && !r.done).map((r) => Math.hypot(r.n.pos.x - x, r.n.pos.z - z) + (r.n.deck === deck ? 0 : 25))) + Math.random() * 6 - (deck === this.P.currentDeck && Math.hypot(this.P.position.x - x, this.P.position.z - z) < 15 ? 100 : 0);
    const dry = FAIR ? (d) => !burnt(d[1], d[2], this.L.run.fairSec || 0) : (d) => { const w = wetAt(d[0], d[2]); return w == null || w - this.L.run.clockSec > 60; }, list = START.filter(dry), [deck, x, z] = (list.length ? list : START).map((s) => [far(s), s]).sort((a, b) => b[0] - a[0]).slice(0, 3)[Math.floor(Math.random() * 3)][1], y = this.L.shipLoader.getDeckFloor(deck), q = this.M._nearestFree(x, y, z);
    return [q[0], y, q[1], Math.atan2(-q[0], -q[1]), deck];
  }
  /** Everybody somewhere else, and nobody told where the others are. */
  spawn() {
    if (!this.dealt) return null;
    const list = seeded(this.deal.seed ^ hashOf('start'), () => { const a = START.slice(0, 6); for (let i = 5; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; });
    const [deck, x, z] = list[this.me], y = this.L.shipLoader.getDeckFloor(deck), q = this.M._nearestFree(x, y, z);
    return [q[0], q[1], Math.atan2(-q[0], -q[1]), deck, y];
  }
  _go(ms) {
    const at = performance.now() + ms, step = () => {
      const left = Math.ceil((at - performance.now()) / 1000); if (left > 0) { this.lobby.counting((FAIR ? 'The gates open in ' : 'Aboard in ') + left); return setTimeout(step, 100); }
      this.lobby.counting(''); this._aboard();
    }; if (this.phase === 'loading') { this.phase = 'going'; step(); }
  }
  _aboard() {
    if (this.L.mode !== 'staging') return;
    this._home();   // they went on strolling while we waited, further on one page than on another, and who gets a part must not hang on that
    this.dealt = true; dealing(this.deal.seed, () => this.L.stepAboard(this.deal.tale)); this.dealt = false;
    this.phase = 'play'; this.on = true; this.lookSent = JSON.stringify(this.look());
    if (this.recoat) setTimeout(() => this.hud?.showToast?.('Somebody else has your coat on · Tonight you are in the ' + this.recoat, 6), 5000);
    for (const r of this.rivals.values()) this.M.npcs.push(r.n);
    if (FAIR) evenPace(this.M); else gatherRound(this.M, (n) => this._part(n)); this.mixer = new Mixer(this);
    this._puppets(); this.world.begin(this.late); this.pvp.begin();
    if (this.late) this.net.text({ t: 'loaded', round: this.deal.round });
    if (document.hidden) this.net.tick(33);
  }
  /** Has something to do this evening, and is not there to make up a group. */
  _part(n) { const L = this.L; return !!(n.part || n.errand || n.talking || n.base?.locked || L.casting?.kept.has(n) || L.evening?.cast?.has?.(n) || Object.values(L.cast || {}).flat().includes(n) || (L.run?.jobs || []).some((j) => j.holder === n) || n === this.raid?.quarry || n === this.raid?.hunter); }
  _puppets() {
    const all = new Set([...this.M.npcs, ...this.M.reserve]);
    for (const n of all) { const was = n.puppet; n.puppet = !this.mine(n); if (was && !n.puppet && n.remote == null) this._wake(n); if (!was && n.puppet) n.buf = []; }
  }
  /** Mine to move from now on: start from where they stand. */
  _wake(n) { n.buf = []; this.L.night?.wake?.(n); n.huntSpeed = 0; n._leg = null; if (n.stagger < 0.3) n.stagger = 0; const left = ((n.flooredTill || 0) - performance.now()) / 1000; if (left > 0 && !n.dead && !(n.down > left)) { n.down = n.waitTimer = left; n.ko = true; n.stagger = 0; } if (this.M.evacuating && !FAIR) { if (n.deck === "Boat") n.out = true; if (n.climbing) { n.climbing = false; n.leaveAt = 0; } } }

  _host(m) {
    const was = this.net.host; this.net.host = m.host; if (!this.on) { if (this.room) { this.room.host = m.host; if (this.phase === 'lobby') this.lobby.show(this.room, this.me); } return; }
    if (m.host === this.me) { this._puppets(); this.world.takeOver(); } else { this._puppets(); this.world.newHost(was); }
    this.sent.clear();
  }
  _gone(seat) {
    const r = this.rivals.get(seat); if (r) { r.live = false; r.left = true; r.n.stashed = true; }
    for (const n of this.M.npcs) if (n.owner === seat) n.owner = null;
    if (this.on) { this._puppets(); this.world.goneSeat(seat); }
  }

  // ---------------------------------------------------------------- who moves whom
  /** People this page's own trouble is moving. The first to ask has them. */
  _wants() {
    const L = this.L, H = L.heat, td = L.takedown, out = new Set(), add = (n) => { if (n && n.remote == null) out.add(n); };
    add(H?.chase?.n); for (const b of H?.pursuit?.back || []) add(b.n || b); if (H?.pursuit?.n) add(H.pursuit.n);
    add(L.hunter?.n); for (const g of L.hunter?.leaving || []) add(g.n); add(td?.struggle?.n); add(td?.brig?.guard);
    for (const n of L.fists?.company?.people || []) add(n);
    add(L.tools?.powers?.run?.n); this.world.wants(add); return out;
  }
  _claims() {
    if (L_over(this.L)) { for (const n of this.owned) this._letGo(n); return; }
    const want = this._wants();
    for (const n of want) if (!this.owned.has(n)) {
      this.owned.add(n);
      if (n.owner == null || n.owner === this.me) { n.owner = this.me; n.puppet = false; n.asked = now(); this.net.ev('p.own', { n: n.id, on: 1 }); }
    }
    for (const n of [...this.owned]) if (!want.has(n)) this._letGo(n);
  }
  _letGo(n) { this.owned.delete(n); if (n.owner === this.me) { n.owner = null; n.puppet = !this.net.isHost; n.buf = []; this.net.ev('p.own', { n: n.id, on: 0, s: n.stopIdx | 0 }); } }
  own(from, d) {
    const n = this.world.npc(d.n); if (!n) return;
    if (d.on) {
      if (n.asked && from !== this.me && n.owner === this.me && !n.sure) { this.world.refuse(n); this.owned.delete(n); n.owner = from; n.puppet = true; n.buf = []; }   // somebody else asked first
      else if (n.owner == null || n.owner === from) { n.owner = from; n.puppet = from !== this.me; }
      if (from === this.me) n.sure = n.owner === this.me;
    } else if (n.owner === from && from !== this.me) { n.owner = null; const w = n.puppet; n.puppet = !this.net.isHost; if (w && !n.puppet) this._wake(n); }
    if (from === this.me && !d.on) n.sure = n.asked = false;
  }

  // ---------------------------------------------------------------- the line
  _bin(seat, kind, v, at) {
    if (!this.on) return;
    if (kind === 1) {
      const r = this.rivals.get(seat); if (!r) return; const o = 2, t = v.getFloat64(o); r.at = at; r.last = t;
      (this.offs.get('p' + seat) || this.offs.set('p' + seat, new Offset()).get('p' + seat)).add(t, at);
      const s = { t, deck: DECK[v.getUint8(o + 8)], f: v.getUint8(o + 9), act: ACT[v.getUint8(o + 10)], h: v.getInt16(o + 11) / 10000, s: v.getUint8(o + 13) / 25, hip: v.getUint8(o + 14) / 100, x: v.getInt16(o + 15) / 100, y: v.getInt16(o + 17) / 100, z: v.getInt16(o + 19) / 100 }; s.z += farOff(s.deck);
      this._push(r.n, s); return;
    }
    if (kind === 2) {
      const t = v.getFloat64(2), key = 'c' + seat; (this.offs.get(key) || this.offs.set(key, new Offset()).get(key)).add(t, at);
      if (seat === this.net.host) this.world.clock(v.getFloat32(10), t, this.offs.get(key).off);
      for (let o = 14; o + ONE <= v.byteLength; o += ONE) {
        const n = this.world.npc(v.getUint8(o)); if (!n || this.mine(n) || (n.owner ?? this.net.host) !== seat) continue;
        const b = v.getUint8(o + 1);
        this._push(n, { t, from: seat, deck: DECK[b & 7], f: b >> 3, act: v.getUint8(o + 2), h: v.getUint8(o + 3) / 255 * Math.PI * 2 - Math.PI, s: v.getUint8(o + 4) / 25, x: v.getInt16(o + 5) / 100, y: v.getInt16(o + 7) / 100, z: v.getInt16(o + 9) / 100 + farOff(DECK[b & 7]) });
      }
    }
  }
  _push(n, s) {
    const b = n.buf ||= [], a = b.at(-1);
    if (a) {
      if (s.t <= a.t) return;
      if (s.t - a.t > 260) b.push({ ...a, t: s.t - 100, s: 0 });   // they stood still: they set off now, not then
      s.jump = Math.hypot(s.x - a.x, s.z - a.z) > 3 || Math.abs(s.y - a.y) > 2.2; const k = Math.max(0.05, (s.t - a.t) / 1000); s.v = s.jump ? null : [(s.x - a.x) / k, (s.y - a.y) / k, (s.z - a.z) / k];
    }
    b.push(s); if (b.length > 40) b.shift();
  }

  /** Before the ship moves: everybody somebody else is moving goes where they were a moment ago. */
  before(dt) {
    if (!this.on) return;
    const t = now(), out = {};
    for (const n of this.M.npcs) {
      if (n.remote != null) { this._rival(n, t, out); continue; }
      if (!n.puppet || !n.buf?.length) continue;
      const last = n.buf.at(-1), off = this.offs.get('c' + last.from)?.off; if (off == null) continue;
      if (!between(n.buf, t - off - BEHIND_CROWD, FAR, out)) continue; const a = out.a;
      n.pos.set(out.x, out.y, out.z); n.facing = n.model.rotation.y = n.turn != null && n.turnUntil > t ? n.turn : out.h; n.deck = a.deck; n.huntSpeed = out.s;
      n.seated = !!(a.f & 1); n.stashed = !!(a.f & 2); n.lookTalk = !!(a.f & 4); n.isStaticCrowd = !!(a.f & 8); n.climbing = !!(a.f & 16);
      const act = a.act; n.down = act === 1 ? Math.max(n.down || 0, 0.4) : act === 2 ? Infinity : n.down === Infinity || n.down > 0.4 ? 0 : n.down;
      n.dead = act === 2; if (act === 3) n.stagger = 0.25; n.gesture = act === 4 ? 0.25 : 0; n.inspection = act === 5 ? { net: true } : n.inspection?.net ? null : n.inspection; n.swing = act === 6 ? 0.3 : 0; n.squared = act === 7; n.jab = act === 8;
      if (n.deck === this.P.currentDeck && n.huntSpeed > 0.2 && !n.seated) this.quietly(() => this.I.npcTouchNearbyDoors?.(n.deck, n.pos.x, n.pos.z));
    }
  }
  _rival(n, t, out) {
    const r = this.rivals.get(n.remote), off = this.offs.get('p' + n.remote)?.off; if (r?.boat) return;   // Rivals._rowed has them
    if (!r || r.left || off == null || !between(n.buf, t - off - BEHIND, FAR, out)) { n.stashed = true; return; }
    const a = out.a; r.flags = a.f; n.pos.set(out.x, out.y, out.z); n.facing = n.model.rotation.y = out.h; n.deck = a.deck; n.huntSpeed = out.s;
    n.stashed = !!(a.f & (HID | LIFT | AWAY)) || r.gone || t - r.at > 8000; n.seated = !!(a.f & SAT); n.crouch = !!(a.f & LOW); n.act = a.act; n.onStair = !!(a.f & STAIR); n.squared = !!(a.f & FISTS); n.ready = !!(a.f & READY); if (!n.squared && !n.ready && n.bt29) n.bt29.back = false;
    if (n.seated) { n.seatHipFixed = a.hip || null; if (n.bt29 && a.hip) { n.bt29.seatStyle ||= 'SitTalk'; n.bt29.seatHip = a.hip; } }
    if (!r.dead && !n.stashed) this.L.wheel?.carry(n, 'p' + n.remote);
    if (r.dead) { n.down = Infinity; n.dead = true; n.act = null; n.stashed = !!r.gone; }
    else if (n.deck === this.P.currentDeck && out.s > 0.2 && !n.seated) this.quietly(() => this.I.npcTouchNearbyDoors?.(n.deck, n.pos.x, n.pos.z));
  }
  /** Doors opened by somebody who opens the same door on every page. */
  quietly(f) { const w = this.hush; this.hush = true; try { return f(); } finally { this.hush = w; } }

  // ---------------------------------------------------------------- after the ship has moved
  after(dt) {
    if (!this.on) return;
    const t = now(); this._claims(); this.world.after(dt); this.pvp.after(dt); if (this.net.isHost) this.mixer.after(dt);
    if (t - this.tPose >= POSE_MS) { this.tPose = t; this._sendMe(t); }
    if (t - this.tPeople >= PEOPLE_MS) { this.tPeople = t; this._sendPeople(t); }
  }
  _sendMe(t) {
    const p = this.P, L = this.L, A = p.anim, act = A.bt29?.act, v = new DataView(new ArrayBuffer(22)), away = this.pvp.finished;
    let y = p.position.y, f = (p.isHiding ? HID : 0) | (p.isSeated ? SAT : 0) | (p.isCrouching ? LOW : 0) | (p.inLift ? LIFT : 0) | (away ? AWAY : 0) | (p.activeStair ? STAIR : 0) | (L.fists?.guarding ? FISTS : 0) | (L.fists?.ring.on ? READY : 0);
    v.setUint8(0, 1); v.setFloat64(1, t); v.setUint8(9, Math.max(0, DECK.indexOf(p.currentDeck))); v.setUint8(10, f); v.setUint8(11, Math.max(0, ACT.indexOf(act || null)));
    v.setInt16(12, wrap(p.facing) * 10000); v.setUint8(14, clampB((p.isSeated || L.isModalOpen() ? 0 : p.speed || 0) * 25)); v.setUint8(15, clampB((A.bt29?.seatHip || 0) * 100)); v.setInt16(16, p.position.x * 100); v.setInt16(18, y * 100); v.setInt16(20, (p.position.z - farOff(p.currentDeck)) * 100);
    this.net.bin(v);
    const look = JSON.stringify(this.look()); if (look !== this.lookSent && A.bt29) { this.lookSent = look; this.net.ev('p.look', this.look()); }
  }
  _sendPeople(t) {
    const full = t - this.tAll > ALL_MS, list = []; if (full) this.tAll = t;
    if (!this.net.isHost && !this.owned.size) return;
    for (const n of this.M.npcs) {
      if (n.remote != null || !this.mine(n)) continue;
      const act = n.dead ? 2 : n.down > 0 || n.fallen ? 1 : n.stagger > 0 ? 3 : n.gesture > 0 ? 4 : n.inspection && n.check ? 5 : n.swing > 0.02 ? 6 : n.jab ? 8 : n.squared ? 7 : 0;
      const sp = this._speed(n, t), rec = [n.id, Math.max(0, DECK.indexOf(n.deck)) | (n.seated ? 8 : 0) | (n.stashed ? 16 : 0) | (n.talking ? 32 : 0) | (n.isStaticCrowd ? 64 : 0) | (n.climbing ? 128 : 0), act, clampB((wrap(n.facing) + Math.PI) / (Math.PI * 2) * 255), clampB(sp * 25), Math.round(n.pos.x * 100), Math.round(n.pos.y * 100), Math.round((n.pos.z - farOff(n.deck)) * 100)];
      const key = rec.join(); if (!full && this.sent.get(n) === key) continue; this.sent.set(n, key); list.push(rec);
    }
    if (!list.length && !this.net.isHost) return;
    const v = new DataView(new ArrayBuffer(13 + list.length * ONE)); v.setUint8(0, 2); v.setFloat64(1, t); v.setFloat32(9, this.world.time); let o = 13;
    for (const r of list) { for (let i = 0; i < 5; i++) v.setUint8(o + i, r[i]); for (let i = 5; i < 8; i++) v.setInt16(o + 5 + (i - 5) * 2, Math.max(-32767, Math.min(32767, r[i]))); o += ONE; }
    this.net.bin(v);
  }
  /** From where they were a moment ago: whoever moved them, however they did it. */
  _speed(n, t) {
    const w = n.was2 ||= { t, x: n.pos.x, z: n.pos.z, s: 0, d: n.deck }, dt = (t - w.t) / 1000; if (dt < 0.05) return w.s;
    const d = Math.hypot(n.pos.x - w.x, n.pos.z - w.z); w.s = w.d !== n.deck || d > 3 ? 0 : d / dt < 0.08 ? 0 : d / dt; w.t = t; w.x = n.pos.x; w.z = n.pos.z; w.d = n.deck; return w.s;
  }
  state() { return { on: this.on, phase: this.phase, seat: this.me, host: this.net.host, stats: this.net.stats, errors: this.net.errors || 0, owned: [...this.owned].map((n) => n.id), rivals: [...this.rivals.values()].map((r) => [r.seat, r.n.deck, +r.n.pos.x.toFixed(2), +r.n.pos.z.toFixed(2), !!r.n.stashed, !!r.dead]), world: this.world.state(), pvp: this.pvp.state() }; }
}
const L_over = (L) => !['live', 'transition'].includes(L.mode);
