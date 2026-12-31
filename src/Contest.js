// Borrowed Time · WHO IS IN FRONT, AND THE LAST FOUR MINUTES of a match.
//
//   IN FRONT     Everybody is told the lobby name of whoever would get out with the most money now. Never how much, nor where they are, nor
//                which of these people it is. Nobody is named until one of them is clearly ahead, and not again for a while once they have
//                been killed. Killing them pays, and pays better still if you are last.
//   THE END      For the last four minutes contracts pay double, the ways out close at the times they always have, with a clock on the next
//                one, and one big prize lies where everybody can see it. One of them has it at a time. Killed, they drop it where they fell.
//                It counts once you are out with it.
//   The host works out all of it and says so in one message with everything in it, which reaches every page in the same place among the
//   deaths. So a page can tell what a death was worth without asking, and whoever hosts next can go on from the last one.
import { THREE as T } from './three.js?v=20261223-wheel1';
import { FAIR, STACK, floorName } from './Place.js?v=20261223-wheel1';
import { LAUNCH } from './Sinking.js?v=20261223-wheel1';
import { floodDepth } from './ShipTilt.js?v=20261223-wheel1';
import { burnt } from './FairMatch.js?v=20261223-wheel1';
import { treasure } from './Treasure.js?v=20261223-wheel1';

export const LEAD = { pay: 500, last: 250, least: 800, by: 250, sure: 4000, rest: 45000 };
export const PRIZE = 2500, CLOCK = FAIR ? { from: 840, end: 1080, pace: 1 } : { from: 280, end: 360, pace: 1 / 3 };   // both fourteen minutes in
const WHAT = 'gold galleon', OPEN = 30, REACH = 2.1;   // it can be taken half a minute after everybody has been told
/** Where it may be put out: dry and unburnt to the end, open to everybody, with room all round it and no stair beside it. */
const PLACES = FAIR ? [['Fair', 24, -24], ['Fair', 64, 12], ['Fair', -18, 24], ['Fair', 84, -2]] : [['A', 0, -8], ['A', -1.5, 14], ['B', 0, -8], ['A', 4.5, 0], ['Boat', 0, 8]];
const now = () => performance.now(), money = (n) => '$' + Math.round(n).toLocaleString('en-US'), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const CSS = `#btStand{position:fixed;left:50%;top:45px;transform:translateX(-50%);z-index:28;display:flex;justify-content:center;pointer-events:none;box-sizing:border-box;max-width:min(670px,calc(100vw - 600px));padding:4px 4px;font:500 13px/1.35 "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;color:#e6e0d2;background:linear-gradient(180deg,rgba(20,29,34,.74),rgba(9,14,18,.78));border:1px solid rgba(222,190,122,.42);border-radius:8px;text-shadow:0 1px 2px rgba(0,0,0,.7)}
#btStand[hidden]{display:none}#btStand span{padding:0 11px;text-align:center}#btStand span+span{border-left:1px solid rgba(222,190,122,.3)}#btStand b{font-weight:600;color:#ffe2a6;overflow-wrap:anywhere}#btStand .soon b{color:#ffb3a4}
body.gl:has(#btStand:not([hidden])) .ar-toast{top:calc(56px + var(--stand,27px))}body.bt-take #btStand,body.gl-menu #btStand,body.gl-off #btStand{visibility:hidden}
@media(max-width:1150px){#btStand{flex-direction:column;max-width:min(300px,calc(100vw - 460px));font-size:12px;padding:3px 0}#btStand span+span{border-left:0}}
@media(max-width:700px){#btStand{max-width:44vw}}`;

export class Contest {
  constructor(R) {
    Object.assign(this, { R, M: R.M, L: R.L }); document.head.append(el('style', { textContent: CSS }));
    this.bar = el('section', { id: 'btStand', hidden: true, ariaLabel: 'How the match stands' }); document.body.append(this.bar); this.begin();
  }
  begin() {
    Object.assign(this, { st: { n: 0, lead: null, last: null, final: false, prize: null }, want: null, sums: new Map(), t: 0, tSum: 0, sent: null, host: null, quiet: 0, think: null, cashed: false, warned: new Set(), key: '', asked: 0 });
    this.bar.hidden = true; if (this.prop) { this.prop.g.visible = false; this.prop.box.active = false; } if (this.pin) this.pin.hidden = true;
  }
  get me() { return this.M.me; }
  get clock() { return this.M.world.time; }
  name(seat) { return this.M.deal?.seats.find((s) => s.seat === seat)?.name || 'Somebody'; }
  get holding() { return this.st.prize?.by === this.me; }
  /** What this player would be paid for getting out now: the same sum as in the results. */
  sum() {
    const L = this.L, r = L.run; if (!r) return 0; let goal = 0; try { if (L.goals.look().done) goal = L.goals.goal.pay || 0; } catch { /* a goal that cannot be read yet */ }
    return Math.max(0, Math.round((r.haul || 0) + (!r.mistakes && r.haul > 0 ? 300 : 0) + goal + (this.holding ? PRIZE : 0)));
  }
  /** You are out, and it is with you. Once. */
  cash() { if (!this.holding || this.cashed) return 0; this.cashed = true; return PRIZE; }

  // ---------------------------------------------------------------- what a death is worth, on the killer's own page
  /** sum: what the contract itself pays. mine: they were your target. */
  worth(from, mine, sum) {
    const S = this.st, out = []; if (mine && S.final && sum) out.push(['The last minutes · Pay doubled', sum]);
    if (S.lead === from) { out.push(['They were in front', LEAD.pay]); if (S.last === this.me) out.push(['You were last', LEAD.last]); } return out;
  }

  // ---------------------------------------------------------------- the host works it out
  _say(change) { this.want = { ...(this.want || this.st), ...change }; this.want.n = Math.max(this.want.n, this.st.n) + 1; this.M.net.ev('c.st', this.want); }
  _count() {
    const W = this.want || this.st, on = this.R.deals.active(), t = now(); this.sums.set(this.me, this.sum()); let lead = W.lead, last = null;
    const row = on.filter((s) => this.sums.has(s)).map((s) => [s, this.sums.get(s)]).sort((a, b) => b[1] - a[1]);
    if (row.length < 2 || t < this.quiet) lead = null;
    else { const [[a, x], [, y]] = row, mine = row.find((r) => r[0] === lead); if (x >= LEAD.least && x - y >= LEAD.by) lead = a; else if (!mine || mine[1] < x || x < LEAD.least) lead = null; }   // whoever is named already stays so until somebody has passed them
    if (row.length > 2 && row.length === on.length) { const [a, b] = row.slice(-2); if (a[1] > b[1]) last = b[0]; }
    if (lead === W.lead && last === W.last) { this.think = null; return; }
    if (!on.includes(W.lead) && W.lead != null) { this.think = null; return this._say({ lead: null, last }); }   // they have left: at once
    if (!same(this.think?.v, [lead, last])) { this.think = { v: [lead, last], t }; return; }
    if (t - this.think.t >= LEAD.sure) { this.think = null; this._say({ lead, last }); }
  }
  _wet([deck, x, , z]) { return FAIR ? burnt(x, z, this.clock) : floodDepth(deck, this.clock, z) > 0.5; }
  _stand() {
    const list = PLACES.filter(([deck, x, z]) => FAIR ? !burnt(x, z, CLOCK.end) : floodDepth(deck, CLOCK.end, z) < 0.05), [deck, x, z] = (list.length ? list : PLACES)[this.M.deal.seed % (list.length || PLACES.length)];
    const y = this.L.shipLoader.getDeckFloor(deck), q = this.M.M._nearestFree(x, y, z); return [deck, +q[0].toFixed(2), +y.toFixed(2), +q[1].toFixed(2)];
  }
  /** Down it goes: beside whoever had it, or back where it was put out if that is under water, on fire or over the side. */
  _drop(at, sea) {
    const p = (this.want || this.st).prize; let to = p.home;
    if (at && !sea && !this._wet(at)) { const q = this.M.M._nearestFree(at[1] + 0.8, at[2], at[3]); to = [at[0], +q[0].toFixed(2), at[2], +q[1].toFixed(2)]; }
    this._say({ prize: { ...p, by: null, at: to } });
  }
  _where(seat) { if (seat === this.me) { const p = this.L.player; return [p.currentDeck, p.position.x, p.position.y, p.position.z]; } const n = this.R.list.get(seat)?.n, b = n?.buf.at(-1); return b && b.t < 1e14 ? [b.deck, b.x, b.y, b.z] : n ? [n.deck, n.pos.x, n.pos.y, n.pos.z] : null; }
  _run(dt) {
    const W = this.want || this.st, c = this.clock;
    if (c >= CLOCK.from && !W.final) { const home = this._stand(); return this._say({ final: true, prize: { home, at: home, by: null, gone: false, open: CLOCK.from + OPEN * CLOCK.pace } }); }
    const p = W.prize; if (p && !p.gone) {
      if (p.by != null) { const r = this.R.list.get(p.by); if (p.by !== this.me && (!r || r.left || performance.now() - (r.at - performance.timeOrigin || 0) > 20000 && !r.dead)) this._drop(this._where(p.by)); }
      else if (!same(p.at, p.home) && this._wet(p.at)) this._drop(null);
    }
    this._count();
  }

  // ---------------------------------------------------------------- what is heard
  heard(from, k, d) {
    if (k === 'p.sum') { if (this.M.isHost && Number.isFinite(d.n)) this.sums.set(from, Math.max(0, Math.min(1e7, d.n))); return; }
    if (k === 'p.want') {
      if (!this.M.isHost) return; const p = (this.want || this.st).prize, at = this._where(from), r = this.R.list.get(from);
      if (!p || p.gone || p.by != null || this.clock < p.open - 0.5 || !at || at[0] !== p.at[0] || Math.hypot(at[1] - p.at[1], at[3] - p.at[3]) > REACH + 2.5 || (from === this.me ? this.R.dying || this.R.finished : !r || r.dead || r.done)) return;
      return this._say({ prize: { ...p, by: from } });
    }
    if (k === 'c.st' && from === this.M.net.host) this.told(d);
  }
  /** Somebody is dead, on every page, after the killer has been paid. */
  dead(from, d) { if (!this.M.isHost) return; const W = this.want || this.st; if (W.lead === from) { this.quiet = now() + LEAD.rest; this.think = null; this._say({ lead: null }); } if (W.prize?.by === from) this._drop(d.at, d.sea); }
  /** Somebody is out of the match, one way or the other, and took it along. */
  out(from) { if (!this.M.isHost) return; const p = (this.want || this.st).prize; if (p?.by === from) this._say({ prize: { ...p, gone: true } }); }
  share() { return this.st; }
  told(d, late) {
    if (!d || !(d.n > this.st.n)) return; const was = this.st, L = this.L, say = (t) => L.hud?.showToast?.(t), on = !this.R.finished; this.st = d; if (this.want && this.want.n <= d.n) this.want = null;
    if (!on) return; const p = d.prize, q = was.prize;
    if (d.final && !was.final) {
      const [deck] = p.home; L.audio?.playDiscoverySting?.('medium');
      L._phaseBanner({ name: 'THE LAST FOUR MINUTES', at: null, say: 'Contracts pay double, and the ways out close one at a time. The ' + WHAT + ' is ' + (FAIR ? 'out in the open' : 'on ' + floorName(deck)) + ', worth ' + money(PRIZE) + ' to whoever gets away with it.' });
    } else if (d.lead !== was.lead && d.lead != null) say(d.lead === this.me ? 'You are in front · Everybody knows your name, nobody knows which one you are' : this.name(d.lead) + ' is in front · ' + money(LEAD.pay) + ' for whoever kills them');
    if (q && p && p.by !== q.by && !p.gone) {
      if (p.by === this.me) { L.audio?.playLeadTriggered?.(); say('You have the ' + WHAT + ' · Everybody knows it. Get out alive and it is worth ' + money(PRIZE)); }
      else if (p.by != null) say(this.name(p.by) + ' has the ' + WHAT); else say(q.by === this.me ? 'You have dropped the ' + WHAT : 'The ' + WHAT + ' has been dropped' + (FAIR ? '' : ' · ' + floorName(p.at[0])));
    }
    if (p?.gone && !q?.gone && p.by !== this.me) say('The ' + WHAT + ' has gone with ' + this.name(p.by));
  }

  // ---------------------------------------------------------------- every frame
  after(dt) {
    if ((this.t -= dt) > 0) { this._see(); return; } this.t = 0.25;
    if (this.M.isHost) { if (this.host !== this.me) { this.want = null; this.think = null; } if (!this.M.world.ended) this._run(); }
    else if (!this.R.finished && this.L.mode === 'live' && (now() - this.tSum > 1000 || this.host !== this.M.net.host)) { this.tSum = now(); const n = this.sum(); if (n !== this.sent || this.host !== this.M.net.host) { this.sent = n; this.M.net.ev('p.sum', { n }, -1); } }
    this.host = this.M.net.host; this._see(); this._bar();
  }
  /** The ways out that still matter: [name, seconds left]. */
  exits() { const c = this.clock, list = FAIR ? (this.L.night?.ways || []).map((w) => [w.name, w.shut]) : Object.entries(LAUNCH); return list.map(([n, at]) => [n, (at - c) / CLOCK.pace]).filter((e) => e[1] > 0).sort((a, b) => a[1] - b[1]); }
  _bar() {
    const S = this.st, live = this.L.mode === 'live' && !this.R.finished && !this.R.dying, out = []; const both = S.lead != null && S.prize?.by === S.lead && !S.prize.gone; if (S.lead != null) out.push(both ? S.lead === this.me ? ['You are', 'in front, with the galleon'] : [this.name(S.lead), 'in front, with the galleon', 1] : S.lead === this.me ? ['You are', 'in front'] : [this.name(S.lead), 'in front', 1]);
    if (S.final) {
      out.push(['Double', 'pay', 1]); const p = S.prize, e = this.exits();
      if (p && !p.gone && !both) { const wait = Math.ceil((p.open - this.clock) / CLOCK.pace); out.push(p.by === this.me ? ['You', 'have the galleon', 1] : p.by != null ? [this.name(p.by), 'has the galleon', 1] : [FAIR ? 'Galleon' : floorName(p.at[0]), FAIR ? 'out in the open' : 'galleon' + (wait > 0 ? ' in ' + wait + 's' : ''), 1]); }
      if (e.length) { const [n, s] = e[0]; out.push([n, (e.length === 1 ? 'is the last, leaves in ' : 'leaves in ') + Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'), 1, s < 60]); if (!FAIR && s < 60 && live && !this.warned.has(n)) { this.warned.add(n); this.L.hud?.showToast?.(n + ' lowers in one minute' + (e.length === 1 ? ' · It is the last' : '')); } } else out.push(['Every way out', 'has closed']);
    }
    this.bar.hidden = !live || !out.length; const key = JSON.stringify(out); if (this.bar.hidden || key === this.key) return; this.key = key;
    this.bar.replaceChildren(...out.map(([b, t, , hot]) => el('span', { className: hot ? 'soon' : '' }, el('b', { textContent: b }), ' ' + t)));
    const shape = out.map((o) => (o[3] === undefined ? o[0] + o[1] : o[0])).join(); if (shape !== this.shape) { this.shape = shape; document.body.style.setProperty('--stand', this.bar.offsetHeight + 'px'); }   // what is said under it keeps clear of it
  }
  /** The prize itself, where it lies, on the deck you are on. */
  _see() {
    const p = this.st.prize, L = this.L, at = p && !p.gone && p.by == null ? p.at : null; if (!p) return;
    if (!this.prop) {
      const g = new T.Group(), chest = treasure('coffer'), ship = treasure('galleon'); g.name = 'The prize'; g.add(chest, ship); this.M.M.group.add(g);
      const pin = this.pin = L.dom.pinExtract.cloneNode(true); pin.removeAttribute('id'); pin.hidden = true; pin.querySelectorAll('[id]').forEach((q) => q.removeAttribute('id')); L.dom.pinExtract.parentElement.append(pin);
      this.prop = { g, chest, ship, box: L.raid.c.addSolid({ id: 'col.the prize', type: 'solid', deck: p.home[0], center: [p.home[1], p.home[2] + 0.25, p.home[3]], size: [0.7, 0.5, 0.5] }) }; this.vec = new T.Vector3();
    }
    const { g, chest, ship } = this.prop, home = p.home, deck = L.player.currentDeck, still = same(at, home); g.visible = true;
    chest.visible = deck === home[0]; chest.position.set(home[1], home[2], home[3]); ship.visible = !!at && deck === at[0]; if (at) ship.position.set(at[1], at[2] + (still ? this._lid() : 0), at[3]);
    const show = ship.visible && L.mode === 'live' && !this.R.finished && !this.reach(L.player); this.vec.set(at?.[1] || 0, at?.[2] || 0, at?.[3] || 0);
    if (show) { const wait = Math.ceil((p.open - this.clock) / CLOCK.pace), s = 'Gold galleon' + (wait > 0 ? ' · in ' + wait + 's' : ' · ' + money(PRIZE)), l = this.pin.querySelector('.ls-pin-label'); if (l.textContent !== s) l.textContent = s; }
    L._placePin(this.pin, this.vec, 1.1, show, at?.[0]);
  }
  /** The top of the chest it was put out on. */
  _lid() { if (this.lid) return this.lid; const c = this.prop.chest; if (!c.children.length) return 0.45; const b = new T.Box3().setFromObject(c); return this.lid = b.max.y - c.position.y; }
  /** F, beside it. */
  reach(p) {
    const q = this.st.prize; if (!q || q.gone || q.by != null || this.R.finished || this.R.dying || this.clock < q.open) return null; const at = q.at;
    if (at[0] !== p.currentDeck || Math.hypot(at[1] - p.position.x, at[3] - p.position.z) > REACH || Math.abs(at[2] - p.position.y) > 1.5) return null;
    return { say: 'Take the ' + WHAT, go: () => { if (now() - this.asked < 800) return; this.asked = now(); const seen = this.L.lens?.observersOf?.({ pos: p.position, deck: p.currentDeck, facing: p.facing }) || []; if (seen.length) this.L.heat.theft(seen); this.L.audio?.playPickpocket?.(true); if (this.M.isHost) this.heard(this.me, 'p.want', {}); else this.M.net.ev('p.want', {}, -1); } };
  }
  state() { return { ...this.st, sums: [...this.sums], sum: this.sum(), think: this.think, bar: this.bar.hidden ? '' : [...this.bar.children].map((q) => q.textContent) }; }
}
