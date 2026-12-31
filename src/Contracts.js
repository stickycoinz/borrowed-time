// Borrowed Time · CONTRACTS: in a match, everybody aboard has been paid to kill one of the others.
//
//   YOUR TARGET  Their picture, and a ring that points the way. The nearer you are the wider it points, and close to them it only says
//                that they are here: which of these people it is, you have to see for yourself. The picture is the one taken when the
//                contract was given out, so changing your clothes makes it wrong.
//   PAY          $400, and more for doing it well: nobody saw, no running first, poison, and somebody who killed you before.
//   THE CLIENT   Wants it done one way: a blade, bare hands from behind, poison or a pistol. Do it so for $350 more. The next one wants another.
//   ON A RUN     Contracts without dying pay more at three, five and seven, a way of killing you have not used yet pays once, and so does
//                putting an end to somebody else's run.
//   LOST         Kill a passenger who has nothing to do with anything, or let your target get the better of you.
//   YOUR HUNTER  One who runs at you gives themselves away. One who walks up quietly does not: only if they hang about you too long are
//                you told that somebody may be watching. Never who. Throw them off, or hit them hard from in
//                front, and they lose the contract and you are paid.
//   The host gives the contracts out and ends them; every page keeps the whole list, so whoever hosts next can go on with it.
import { THREE as T } from './three.js?v=20261223-wheel1';
import { loadBT29, BT29Actor } from './BT29.js?v=20261223-wheel1';

import { FAIR, STACK as DECKS, floorName } from './Place.js?v=20261223-wheel1';
const RUN = 2.2, FIRST = 15000;
export const PAY = { contract: 400, unseen: 200, patient: 150, poison: 250, revenge: 200, other: 100, hunter: 200, stopped: 250, lost: 100, way: 350, fresh: 100, three: 200, five: 400, ended: 250 };
const WAYS = { blade: 'With a blade', hands: 'Bare hands, from behind', poison: 'With poison', shot: 'With a pistol' }, HANDS = new Set(['rail_garrote', 'neck_break', 'rear_chokehold']);
/** Which of the four a death was; over the side is none of them. */
const wayOf = (how) => (WAYS[how] ? how : HANDS.has(how) ? 'hands' : /stab|elevator|barstool|chloroform/.test(how) ? 'blade' : how);
const REST = { done: 12000, taken: 6000, stopped: 15000, innocent: 20000, left: 4000 };
const SAY = { taken: 'Somebody else got to your target first', stopped: 'Your target got the better of you · Contract lost', innocent: 'That was not your target · Contract lost', left: (FAIR ? 'Your target has left the Fair' : 'Your target is off the ship') + ' · Another contract is coming' };
const SITTING = 14;   // somebody at a table: the ring is full, and says no more, for the whole room
const NEAR = 8, HEARD = 14, WARN = 6, LONG = 10, SHOUT = 14, DASH = 0.35, STUN = new Set(['heavy', 'bottle', 'tray']);
const now = () => performance.now(), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), money = (n) => '$' + n.toLocaleString('en-US');
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const PLATE = 'background:linear-gradient(180deg,rgba(20,29,34,.80),rgba(9,14,18,.84));border:1px solid rgba(222,190,122,.52);border-radius:9px;box-shadow:0 2px 14px rgba(0,0,0,.38),inset 0 0 14px rgba(222,190,122,.07);color:#f7f3e9;text-shadow:0 1px 2px rgba(0,0,0,.7)';
const CSS = `#btDeal{position:absolute;left:22px;top:62px;width:228px;box-sizing:border-box;padding:9px;display:grid;grid-template-columns:62px 1fr 50px;gap:4px 11px;align-items:center;${PLATE}}
#btDeal canvas{width:62px;height:78px;border-radius:6px;border:1px solid rgba(222,190,122,.6);background:#1b1713}
#btDeal small{display:block;font:600 12px/1.3 inherit;color:#d3b577}#btDeal b{display:block;font-weight:600;font-size:15px;line-height:1.25}#btDeal svg{width:50px;height:50px;overflow:visible}
#btDeal .want{grid-column:1/-1;font-size:13px;line-height:1.35;color:#f2e6cc}#btDeal .want i{font-style:normal;color:#ffe2a6}#btDeal .want span{display:block}
#btDeal p{grid-column:1/-1;margin:3px 0 0;padding:6px 9px;border-radius:6px;background:rgba(120,30,20,.62);border:1px solid #e2523c;font-size:13px;font-weight:600;line-height:1.3}
#btNear{position:fixed;inset:0;z-index:27;pointer-events:none;opacity:0;transition:opacity .7s;box-shadow:inset 0 0 90px 6px rgba(120,22,12,.42)}#btNear.on{opacity:.75}#btNear.run{opacity:1}
#btPaid{position:absolute;top:236px;right:26px;min-width:206px;box-sizing:border-box;padding:10px 14px 11px;font-size:14px;line-height:1.55;opacity:0;transition:opacity .3s;${PLATE};border-left:3px solid #e8c67c}#btPaid.on{opacity:1}
#btPaid h4{margin:0 0 3px;display:flex;justify-content:space-between;gap:20px;font-size:18px;font-weight:700;color:#fff}#btPaid p{margin:0;display:flex;justify-content:space-between;gap:20px}#btPaid i{font-style:normal;color:#e8c67c}
body.gl:has(#btDeal:not([hidden])) .ar-sound-badge{top:176px}body.gl:has(#btDeal:not([hidden])) #btMedal#btMedal{top:236px}body.bt-take :is(#btDeal,#btPaid){visibility:hidden}body.gl:has(#btPaid.on) #stylePay{margin-top:128px}@media(max-height:760px){body:has(#btPaid.on) #arms{visibility:hidden}}
@media(max-height:470px){#btDeal{top:56px;padding:6px;grid-template-columns:44px 1fr 42px}#btDeal canvas{width:44px;height:55px}#btDeal svg{width:42px;height:42px}#btPaid{top:180px}}`;

export class Contracts {
  constructor(R) {
    Object.assign(this, { R, M: R.M, L: R.L, pics: new Map() }); document.head.append(el('style', { textContent: CSS }));
    this.pic = el('canvas', { width: 124, height: 156 }); this.what = el('b'); this.cap = el('small', { textContent: 'Your target' }); this.warn = el('p', { hidden: true });
    this.ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); this.ring.setAttribute('viewBox', '-25 -25 50 50'); this.ring.setAttribute('aria-hidden', 'true');
    this.ring.innerHTML = '<circle r="21" fill="rgba(9,14,18,.5)" stroke="rgba(222,190,122,.4)" stroke-width="1.5"/><path fill="none" stroke="#ffe2a6" stroke-width="5" stroke-linecap="round"/><path fill="#ffe2a6" d="M0-9 7 3H-7z" style="display:none"/><circle r="3" fill="#d3b577"/>';
    [this.arc, this.step] = this.ring.querySelectorAll('path');
    this.want = el('div', { className: 'want' }); this.box = el('section', { id: 'btDeal', hidden: true }, this.pic, el('div', {}, this.cap, this.what), this.ring, this.want, this.warn);
    this.card = el('section', { id: 'btPaid' }); this.edge = el('div', { id: 'btNear' }); document.body.append(this.edge); this.begin();
  }
  begin() { Object.assign(this, { map: new Map(), due: new Map(), last: new Map(), dosed: new Map(), ways: new Map(), uneasy: 0, owe: new Set(), serial: 0, t: 0, take: null, ran: now(), counted: null, close: 0, hot: null, paidLost: -1e9, near: 0, t0: now(), log: [], tally: [], used: new Set(), way: null, wasRun: 0 }); this.box.hidden = true; this.edge.className = ''; this.card.className = ''; }

  // ---------------------------------------------------------------- who has whom
  get me() { return this.M.me; }
  get target() { return this.map.get(this.me)?.t ?? null; }
  get hunters() { return [...this.map].filter(([s, c]) => c.t === this.me && s !== this.me).map(([s]) => s); }
  active() { const a = [...this.R.list.values()].filter((r) => r.live && !r.done && !r.left).map((r) => r.seat); if (!this.R.finished) a.push(this.me); return a.sort((x, y) => x - y); }
  /** The host, several times a second: whoever has no contract gets one. */
  _give() {
    const on = this.active(), t = now();
    for (const [s, c] of this.map) if (c.t != null && (!on.includes(s) || !on.includes(c.t))) this._end(s, 'left');
    if (on.length < 2) return;
    for (const s of on) {
      if (this.map.get(s)?.t != null) continue; if (!this.due.has(s)) this.due.set(s, Math.max(t + 1500, this.t0 + FIRST)); if (t < this.due.get(s)) continue;
      const free = on.filter((o) => o !== s && !this._dead(o)); if (!free.length) continue;
      const like = (o) => [...this.map].filter(([q, c]) => q !== s && c.t === o).length * 10 + (this.last.get(s) === o ? 5 : 0) + (this.map.get(o)?.t === s ? 2 : 0) + Math.random();
      const to = free.map((o) => [like(o), o]).sort((a, b) => a[0] - b[0])[0][1]; this.last.set(s, to); this.due.set(s, t + 3000); this.map.set(s, { t: to, n: ++this.serial, sent: true }); this.M.net.ev('p.deal', { s, t: to, n: this.serial });
    }
  }
  _dead(s) { return s === this.me ? !!this.R.dying : !!this.R.list.get(s)?.dead; }
  _end(s, why) { const c = this.map.get(s); if (c?.t == null) return; this.map.set(s, { t: null, n: ++this.serial, sent: true }); this.due.set(s, now() + (REST[why] || 6000)); this.M.net.ev('p.deal', { s, t: null, n: this.serial, w: why }); }
  heard(from, k, d) {
    if (k === 'p.slip') { if (this.M.isHost) this._end(from, 'innocent'); return; }
    if (k !== 'p.deal' || from !== this.M.net.host || !Number.isInteger(d?.s) || !(d.n > (this.map.get(d.s)?.n || 0) || this.map.get(d.s)?.sent)) return;
    this.serial = Math.max(this.serial, d.n); if (!this.map.get(d.s)?.sent || this.map.get(d.s).n === d.n) this.map.set(d.s, { t: Number.isInteger(d.t) ? d.t : null, n: d.n }); this.log.push([d.s, d.t, d.w]);
    if (d.s !== this.me) return; if (d.t == null) { if (SAY[d.w]) this.L.hud?.showToast?.(SAY[d.w]); return; }
    this._choose(); this._show(); this.given = (this.given || 0) + 1; this.L.audio?.playCardSnap?.();
    if (this.given < 3) this.L.hud?.showToast?.('You have a contract · Follow the ring, then find that face');
  }
  /** What this client wants. The first, a blade; after that something you still have the means for, and not what the last one wanted. */
  _choose() { const L = this.L; if (!this.way) { this.way = 'blade'; return; } const can = ['blade', 'hands', ...(L.evening?.step?.doses > 0 ? ['poison'] : []), ...(L.gun?.shotsLeft > 0 ? ['shot'] : [])].filter((w) => w !== this.way); this.way = can[Math.floor(Math.random() * can.length)]; }
  /** Force.js asks which movement to take first. */
  wants(n) { return n.remote != null && n.remote === this.target ? this.way : null; }
  /** Players this one has killed since they last died themselves. */
  run(seat) { let k = 0; for (const [by, from] of this.tally) if (from === seat) k = 0; else if (by === seat) k++; return k; }
  /** Somebody is dead, on every page. Before the host has ended anything. */
  dead(from, d) {
    this.wasRun = this.run(from); this.tally.push([d.by, from]);
    if (d.by === this.me && from !== this.me && !this.R.finished) this._pay(from, d); if (from === this.me && d.by != null) this.owe.add(d.by); this.hot = null;
    if (this.M.isHost) for (const [s, c] of [...this.map]) if (c.t === from) this._end(s, d.by === s ? 'done' : 'taken');
  }
  /** Would this blow put me down whatever I have left? I am hunting whoever threw it, and they saw me. */
  stuns(from, move) { const n = this.R.list.get(from)?.n.pos, p = this.L.player, q = n && flat(n, p.position); return STUN.has(move) && this.target === from && q > 0 && ((n.x - p.position.x) * Math.sin(p.facing) + (n.z - p.position.z) * Math.cos(p.facing)) / q > 0.2; }
  /** A hunter has been knocked down or thrown off by the one they were after. */
  stopped(hunter, prey) {
    const c = this.map.get(hunter); if (c?.t !== prey || c.over) return; c.over = true; this.hot = null;
    if (prey === this.me && !this.R.finished) this._card('You stopped your hunter', [['They lose their contract', PAY.stopped]]);
    if (this.M.isHost) this._end(hunter, 'stopped');
  }

  // ---------------------------------------------------------------- what it is worth
  poisoned(seat, seen) { this.dosed.set(seat, { seen, calm: this.calm, t: now() }); }
  get calm() { return now() - this.ran > 10000; }
  _pay(from, d) {
    const mine = this.target === from, dose = this.dosed.get(from), a = d.how === 'poison' ? dose : this.take?.s === from && now() - this.take.t < 9000 ? this.take : null, lines = []; this.dosed.delete(from);
    if (mine) {
      lines.push(['Contract', PAY.contract]); if (a && a.seen === 0 && d.how !== 'shot') lines.push(['Nobody saw', PAY.unseen]); if (a?.calm && d.how !== 'shot') lines.push(['Never ran', PAY.patient]); if (d.how === 'poison') lines.push(['Poison', PAY.poison]);
      if (this.owe.has(from)) lines.push(['Revenge', PAY.revenge]); const way = wayOf(d.how), row = this.run(this.me);
      if (way === this.way) lines.push(['As the client asked', PAY.way]); if (this.used.size && !this.used.has(d.how)) lines.push(['A new way to do it', PAY.fresh]); this.used.add(d.how);
      if (row === 3) lines.push(['Three in a row', PAY.three]); else if (row === 5 || row === 7) lines.push([(row === 5 ? 'Five' : 'Seven') + ' in a row', PAY.five]); if (this.wasRun >= 3) lines.push(['Ended a run of ' + this.wasRun, PAY.ended]);
    } else if (!this.R.paid.has(from)) lines.push(this.hunters.includes(from) ? ['Your hunter', PAY.hunter] : ['Not your target', PAY.other]);
    lines.push(...this.R.contest.worth(from, mine, lines.reduce((n, l) => n + l[1], 0)));
    this.owe.delete(from); this.R.paid.add(from); if (lines.length) this._card(mine ? 'Contract done' : 'One thief fewer', lines);
  }
  _card(title, lines) {
    const sum = lines.reduce((n, l) => n + l[1], 0); this.L._awardHaul(sum, '+' + money(sum)); this.L.run.fees = (this.L.run.fees || 0) + sum;   /* the crew cannot take it off you (Takedown.js) */ this.lines = [title, ...lines];
    this.card.replaceChildren(el('h4', {}, title, el('i', { textContent: money(sum) })), ...lines.map(([w, n]) => el('p', {}, w, el('i', { textContent: money(n) }))));
    clearTimeout(this.hide); this.card.className = 'on'; this.hide = setTimeout(() => { this.card.className = ''; }, 6500);
  }

  // ---------------------------------------------------------------- every frame
  after(dt) {
    const L = this.L, p = L.player, live = L.mode === 'live' && !this.R.finished, home = document.getElementById('gl'); if (home && this.box.parentElement !== home) home.append(this.box, this.card);
    if ((p.speed || 0) > RUN) this.ran = now(); const run = this.L.run; if (run?.fees > run?.haul) run.fees = run.haul;
    const t = L.force?.mine; if (t?.a.me && t.d.s != null) { if (this.take?.of !== t) this.take = { of: t, s: t.d.s, calm: this.calm }; this.take.seen = [...t.seen].filter((w) => w.remote == null).length; this.take.t = now(); }
    if ((this.t -= dt) > 0) return; const step = 0.1 - this.t; this.t = 0.1; if (this.M.isHost) this._give(); if (live) this._innocent();
    const r = this.R.list.get(this.target), show = live && !!r && !r.dead && !r.left && !this.R.dying; this.box.hidden = !(show || this.near && live); this.box.classList.toggle('none', !show);
    for (const e of [this.pic, this.cap, this.what, this.ring, this.want]) e.style.display = show ? '' : 'none'; if (this.box.hidden) L.dealBox = null; else if (!L.dealBox || now() > (this.boxAt || 0) || this.boxOf !== this.asked + show) { this.boxAt = now() + 1000; this.boxOf = this.asked + show; L.dealBox = { right: this.box.offsetLeft + this.box.offsetWidth + 6, bottom: this.box.offsetTop + this.box.offsetHeight + 6 }; } if (show) { this._point(L.tools?.powers?.lure(this.target) || r.n); this._ask(); } this._hunter(live && !this.R.dying && !this.R.safe, step);
  }
  _ask() {
    const theirs = this.run(this.target), mine = this.run(this.me), key = this.way + theirs + ',' + mine; if (key === this.asked) return; this.asked = key;
    this.want.replaceChildren(el('span', {}, WAYS[this.way] || 'Any way you like', this.way ? el('i', { textContent: ' · ' + money(PAY.way) + ' more' }) : ''), ...(theirs >= 3 ? [el('span', {}, 'On a run of ' + theirs, el('i', { textContent: ' · ' + money(PAY.ended) + ' to end it' }))] : []), ...(mine >= 2 ? [el('span', { textContent: 'You have done ' + mine + ' without dying' })] : []));
  }
  /** They are somewhere in the arc, and hardly ever in the middle of it: a line straight at them would undo every disguise. */
  _point(n) {
    const p = this.L.player, a = DECKS.indexOf(n.deck), b = DECKS.indexOf(p.currentDeck), d = flat(n.pos, p.position), near = this.L.tools?.powers?.smoked(n) ? 30 : n.seated ? SITTING : NEAR, f = this.L.tpCam.getForwardXZ(), x = n.pos.x - p.position.x, z = n.pos.z - p.position.z, other = n.deck !== p.currentDeck;
    const name = FAIR ? floorName(n.deck) : n.deck === 'Boat' ? 'Boat Deck' : n.deck === 'Lower' ? 'Lower deck' : n.deck === 'Fair' ? 'The Fair' : n.deck + ' Deck', say = other ? name + (a < 0 || b < 0 ? '' : a > b ? ', above' : ', below') : d < near ? 'Very close' : d < 20 ? 'Close' : d < 45 ? 'Not far' : 'A long way off';
    if (this.what.textContent !== say) this.what.textContent = say;
    const lift = other && a >= 0 && b >= 0; this.step.setAttribute('transform', a > b ? '' : 'rotate(180)'); this.step.style.display = lift ? '' : 'none';
    const turn = Math.atan2(x * -f.z + z * f.x, x * f.x + z * f.z), half = !other && d < near ? 3.13 : other ? 0.3 : Math.min(1.5, 0.24 + 7 / d), off = this.skew = other || d < near ? 0 : half * 0.8 * Math.sin(now() / 5300 + this.serial * 2.1 + (this.target ?? 0) * 1.7) * Math.cos(now() / 13700 + this.serial), at = (h) => (Math.sin(h + off) * 21).toFixed(3) + ' ' + (-Math.cos(h + off) * 21).toFixed(3);
    this.arc.setAttribute('d', 'M' + at(turn - half) + 'A21 21 0 ' + (half > Math.PI / 2 ? 1 : 0) + ' 1 ' + at(turn + half)); this.arc.style.opacity = other ? 0.55 : 1;
  }
  /** Is whoever is after me close by, and did I just get away from them? */
  _hunter(on, dt) {
    let level = 0; const L = this.L, p = L.player, t = now();
    for (const s of on ? this.hunters : []) {
      const r = this.R.list.get(s), n = r?.n; if (!r || r.dead || r.left || r.done || n.stashed) continue; const d = flat(n.pos, p.position), same = n.deck === p.currentDeck && Math.abs(n.pos.y - p.position.y) < 1.5, run = n.huntSpeed > RUN, clear = same && d < 18 && (d < 3 || L.raid?.clear?.(p.position, n.pos));
      const w = this.ways.get(s) || { ran: 0, by: 0, told: -1e9 }; this.ways.set(s, w); w.ran = run ? w.ran + dt : 0; w.by = clear && d < WARN && !run ? w.by + dt : Math.max(0, w.by - dt * 0.5);
      const was = w.d ?? d, nearer = was - d > 0.12; w.d = was + (d - was) * 0.2;   // running, and towards you
      if (clear && w.ran > DASH && d < SHOUT && (nearer || this.near === 2 || d < 2)) level = 2; else if (w.by > LONG && t - w.told > 45000) { w.told = t; w.by = 0; this.uneasy = t + 4000; }
      const h = this.hot?.s === s ? this.hot : null; if (clear && run && d < 12) { if (!h) this.hot = { s, chased: dt, gone: 0 }; else { h.chased += dt; h.gone = 0; } }
      else if (h) { h.gone = clear && d < 18 ? 0 : h.gone + dt; if (h.gone > 8) { this.hot = null; if (h.chased > 1.5 && t - this.paidLost > 45000 && !this.R.finished) { this.paidLost = t; this._card('You lost them', [['Got away from your hunter', PAY.lost]]); } } }
    }
    if (!on) this.uneasy = 0; if (!level && t < this.uneasy) level = 1; else if (level) this.seenAt = t; else if (this.near && t - this.seenAt < 1500) level = this.near;   // it does not flicker behind a pillar
    if (level && !this.near && t - (this.quiet || -1e9) > 6000) { this.beats = 3; this.beat = 0; } if (!level && this.near) this.quiet = t;
    if (level && this.beats > 0 && (this.beat -= dt) <= 0) { this.beats--; this.beat = 1.3; L.audio?.playHeartbeat?.(0.35); }   // three soft beats, never a loop
    this.near = level; const w = level === 2 ? 'Your hunter is running at you' : 'A hunter may be near you'; this.warn.hidden = !level; if (level && this.warn.textContent !== w) this.warn.textContent = w; this.edge.className = level ? level > 1 ? 'on run' : 'on' : '';
  }
  /** Killing somebody who has nothing to do with anything costs you the contract. */
  _innocent() {
    const L = this.L, ids = new Set([...(L.force?.cut || []), ...(L.gun?.killed || [])]); if (!this.counted) { this.counted = ids; return; }
    for (const id of ids) if (!this.counted.has(id)) { this.counted.add(id); const n = L.npcManager.npcs.find((q) => q.id === id); if (n && n.remote == null && n.role === 'passenger' && !L.evening?.step?.of(n) && n !== L.hunter?.n && !L.hunter?.leaving?.some((g) => g.n === n) && this.target != null) this.M.net.ev('p.slip', {}); }
  }

  // ---------------------------------------------------------------- the picture
  _show() { const s = this.target, c = this.pics.get(s), g = this.pic.getContext('2d'); g.clearRect(0, 0, 124, 156); if (c) g.drawImage(c, 0, 0); const b = this.R.list.get(s)?.n.base; if (b) this.shoot(s, { b: b.body, t: b.tint, s: b.skin, h: b.hair }).then(() => { const q = this.pics.get(s); if (q && this.target === s) { g.clearRect(0, 0, 124, 156); g.drawImage(q, 0, 0); } }); }
  /** Head and shoulders, drawn once on the same renderer: while the match loads, and again only if they have changed clothes since. */
  async shoot(seat, k) {
    const key = JSON.stringify([k.b, k.t, k.s, k.h]); if (this.pics.get(seat)?.key === key) return;
    try {
      const actor = new BT29Actor(await loadBT29(k.b), k.t, { ...k.h }, k.s), scene = new T.Scene(), g = this.M.renderer, W = 248, H = 312; actor.update(0.4, 0); actor.update(0.4, 0); scene.add(actor.model);
      const c0 = new T.Color(k.s ?? 0xd9a989), dark = Math.min(1, Math.max(0, 1 - (0.2126 * c0.r + 0.7152 * c0.g + 0.0722 * c0.b) / 0.3));   // a dark face is lit until it can be read as easily as a pale one
      const sun = new T.DirectionalLight('#ffe2b8', 1.15 + 3.2 * dark), rim = new T.DirectionalLight('#9fb6c8', 0.7); sun.position.set(-1.4, 2.6, 2.4); rim.position.set(2, 2, -1.5); scene.add(sun, rim, new T.HemisphereLight('#fff1dc', '#4a3a2c', 0.42 + 1.5 * dark)); scene.environment = this.M.scene.environment; scene.environmentIntensity = 0.45; scene.background = new T.Color('#4a3c2f');
      scene.updateMatrixWorld(true); const head = new T.Vector3().setFromMatrixPosition(actor.bones.Head.matrixWorld), cam = new T.PerspectiveCamera(22, W / H, 0.1, 10); cam.position.set(head.x + 0.42, head.y + 0.06, head.z + 1.75); cam.lookAt(head.x, head.y - 0.03, head.z);
      const rt = new T.WebGLRenderTarget(W, H, { colorSpace: T.SRGBColorSpace, samples: 4 }), was = g.getRenderTarget(), sh = g.shadowMap.autoUpdate; g.shadowMap.autoUpdate = false; g.setRenderTarget(rt); g.clear(); g.render(scene, cam); const px = new Uint8Array(W * H * 4); g.readRenderTargetPixels(rt, 0, 0, W, H, px); g.setRenderTarget(was); g.shadowMap.autoUpdate = sh;
      const big = el('canvas', { width: W, height: H }), c = big.getContext('2d'), im = c.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; c.putImageData(im, 0, 0);
      const out = el('canvas', { width: 124, height: 156 }), o = out.getContext('2d'); o.imageSmoothingQuality = 'high'; o.drawImage(big, 0, 0, 124, 156); out.key = key; this.pics.set(seat, out); actor.dispose?.(); rt.dispose();
    } catch (e) { console.warn('[Contracts] no picture', e); }
  }

  share() { return [...this.map].map(([s, c]) => [s, c.t, c.n]); }
  told(list) { for (const [s, t, n] of list || []) if (n > (this.map.get(s)?.n || 0)) { this.serial = Math.max(this.serial, n); this.map.set(s, { t, n }); if (s === this.me && t != null) { this._choose(); this._show(); } } }
  state() { return { way: this.way, run: this.run(this.me), map: this.share(), target: this.target, hunters: this.hunters, near: this.near, hot: this.hot, paid: this.lines, warn: this.warn.hidden ? '' : this.warn.textContent, say: this.what.textContent }; }
}
