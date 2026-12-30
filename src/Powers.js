// Borrowed Time · POWERS: three of six go in your pockets before you set out, on keys 1, 2 and 3 (Tools.js has the first three).
//
//   SMOKE      Breaks at your feet. Whoever else is in it coughs, crawls and cannot lift a hand against anybody; crew and guests see
//              nothing; and the ring of whoever hunts you says only that you are somewhere in there.
//   COPYCATS   Up to five guests near you look exactly like you, on every page, until nobody is watching them change back.
//   DECOY      One guest near you is dressed as you and runs for it. Your hunter's ring follows them, and so does a steward.
import { THREE as T } from './three.js?v=20261223-wheel1';
import { walk } from './Social.js?v=20261223-wheel1';
import { isFemaleBody } from './BT29.js?v=20261223-wheel1';
import { inView } from './Knots.js?v=20261223-wheel1';

export const POWERS = {
  coins: ['Coins', 'Thrown where you look. People there turn to the noise, and a steward after you goes to it.'],
  change: ['Quick change', 'A second and a half, and you are dressed like somebody else here. The crew forget your face.'],
  snuff: ['Snuff', 'A pinch in the eyes of whoever is in reach. A steward sees nothing for five seconds.'],
  smoke: ['Smoke', 'Breaks at your feet. For five seconds nobody else in it can see, run or strike.'],
  copycats: ['Copycats', 'Up to five guests around you look exactly like you for a while.'],
  decoy: ['Decoy', 'A guest dressed as you runs for it, and your hunter’s ring follows them.'],
};
const FIRST = ['coins', 'change', 'snuff'];
/** What an old or damaged save holds: three different ones, always. */
export function savedPowers(a) { const out = [...new Set(Array.isArray(a) ? a : [])].filter((k) => Object.hasOwn(POWERS, k)).slice(-3); for (const k of FIRST) if (out.length < 3 && !out.includes(k)) out.push(k); return out; }

const V = T.Vector3, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const WIDE = 3.3, THICK = 5, GONE = 7.5, PUFFS = 26, CLOUDS = 3, NEAR = 24, MOST = 5, LIKE = 15, LONGEST = 45, RUNS = 8, PACE = 4.6;
const CREW = ['steward', 'officer', 'guard'];

export class Powers {
  constructor(tools, dust) {
    Object.assign(this, { tools, L: tools.L, clouds: [], mimics: new Map(), jobs: [], lures: new Map(), run: null, choke: 0, wait: 0, slow: 0 });
    this.pool = []; this.group = new T.Group(); this.group.name = 'Smoke';
    for (let i = 0; i < CLOUDS; i++) { const g = new T.Group(); g.visible = false; for (let k = 0; k < PUFFS; k++) { const s = new T.Sprite(new T.SpriteMaterial({ map: dust, color: 0xb9b4a8, transparent: true, depthWrite: false, opacity: 0 })); s.raycast = () => {}; g.add(s); } this.pool.push(g); this.group.add(g); }
    this.L.propGroup.add(this.group);
    this.veil = Object.assign(document.createElement('div'), { id: 'btSmoke' }); this.veil.style.cssText = 'position:fixed;inset:0;z-index:24;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(168,162,150,.62),rgba(120,115,106,.93) 75%)'; document.body.append(this.veil);
  }
  get match() { const M = this.L.match; return M?.on ? M : null; }
  get me() { return this.match ? this.match.me : 0; }
  /** Told to everybody, and done on every page when it comes back in its turn. */
  _say(k, d) { if (this.match) this.match.net.ev(k, d); else this.heard(0, k, d); }
  heard(from, k, d) {
    if (k === 'p.smoke') return this._smoke(from, d);
    if (k === 'p.copy') { for (const id of d.ids || []) this._like(id, d.look); return; }
    if (k === 'p.unlike') { for (const id of d.ids || []) this._unlike(id); return; }
    if (k === 'p.decoy') { const n = this._npc(d.n); if (!n) return; this._like(d.n, d.look, true); this.lures.set(from, { n, until: performance.now() + RUNS * 1000 }); if (from === this.me) this.run = { n, t: 0, was: n.isStaticCrowd, route: [], hop: 0 }; }
  }
  _npc(id) { return this.L.npcManager.npcs.find((n) => n.id === id && n.remote == null); }

  // ---------------------------------------------------------------- smoke
  throwSmoke() { const p = this.L.player; this._say('p.smoke', { d: p.currentDeck, at: [p.position.x, p.position.y, p.position.z].map((v) => +v.toFixed(2)) }); this.L.hud?.showToast?.('Smoke · Go now'); }
  _smoke(from, d) {
    const L = this.L, [x, y, z] = d.at, old = this.clouds.length >= CLOUDS ? this.clouds.shift() : null, g = old?.g || this.pool.find((q) => !this.clouds.some((c) => c.g === q));
    const c = { from, deck: d.d, at: new V(x, y, z), t: 0, g, bits: g.children.map((_, i) => { const a = i * 2.4 + Math.random(), r = WIDE * Math.sqrt((i + 0.5) / PUFFS); return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.75 + Math.random() * 1.1, s: 1.5 + Math.random() * 0.9, r: Math.random() * 6, w: (Math.random() - 0.5) * 0.5, late: Math.random() * 0.25 + r * 0.09 }; }) };
    this.clouds.push(c); g.visible = this.group.visible = true;   /* the menu puts away whatever was built before the doors opened */ if (L.player.currentDeck === d.d && flat(L.player.position, c.at) < 25) L.audio?.playPickpocket?.(true);
  }
  _in(c, deck, p, room = 0) { return c.t > 0.2 && c.t < THICK && c.deck === deck && Math.abs(c.at.y - p.y) < 1.8 && flat(c.at, p) < WIDE + room; }
  /** Somewhere in the smoke: a ring cannot say where. */
  smoked(n) { return this.clouds.some((c) => this._in(c, n.deck, n.pos, 0.6)); }
  /** You are in somebody else's, or have only just got out: your hands are over your eyes. */
  get choked() { return this.choke > 0; }
  _clouds(dt) {
    const L = this.L, p = L.player; let thick = 0; this.choke = Math.max(0, this.choke - dt);
    for (const c of [...this.clouds]) {
      const was = c.t; c.t += dt; if (c.t > GONE) { c.g.visible = false; this.clouds.splice(this.clouds.indexOf(c), 1); continue; }
      c.g.visible = c.deck === p.currentDeck; const out = 1 - ease((c.t - THICK) / (GONE - THICK));
      c.bits.forEach((b, i) => { const s = c.g.children[i], u = ease((c.t - b.late) / 0.55); s.position.set(c.at.x + b.x * u, c.at.y + b.y * (0.35 + 0.65 * u) + c.t * 0.05, c.at.z + b.z * u); s.scale.setScalar(b.s * (0.3 + 0.7 * u) * (1 + c.t * 0.05)); s.material.rotation = b.r + c.t * b.w; s.material.opacity = 0.85 * u * out; });
      if (this._in(c, p.currentDeck, p.position)) { thick = Math.max(thick, c.from === this.me ? 0.3 : 0.9); if (c.from !== this.me && !L.match?.pvp?.safe) this.choke = 0.7; }
      if (was <= 0.25 && c.t > 0.25) for (const n of L.npcManager.npcs) {
        if (n.remote != null || n.down || n.dead || n.stashed || !this._in(c, n.deck, n.pos)) continue; this.tools._blind(n, THICK - 0.5);
        if (CREW.includes(n.role) && !n.seated && !n.flight && (!this.match || this.match.mine(n))) this.tools.reel(n, 3);
      }
    }
    const v = thick || (this.choke > 0 ? 0.45 : 0), o = +this.veil.style.opacity; if (Math.abs(o - v) > 0.01) this.veil.style.opacity = (o + (v - o) * Math.min(1, dt * 5)).toFixed(3);
    p.smoked = this.choke > 0;
  }

  // ---------------------------------------------------------------- people who look like you
  /** Guests on their feet, of your sex, with nothing to do in any story. */
  _near(far, like = false) {
    const L = this.L, p = L.player, A = p.anim.bt29, M = this.match, k = this._look(), woman = isFemaleBody(A.tpl.name);
    return L.npcManager.npcs.filter((n) => n.remote == null && n.role === 'passenger' && n.bt29 && n.base?.guest && !n.base.locked && isFemaleBody(n.bt29.tpl.name) === woman && n.visible && !n.seated && !n.down && !n.dead && !n.stashed && !n.talking && !n.grappling && !n.paired && !n.taken && !n.flight && !n.onStair && !(n.stagger > 0) && (like || !this.mimics.has(n.id)) && n !== L.hunter?.n && !L.evening?.step?.of?.(n) && !M?.theirs(n)
      && n.deck === p.currentDeck && Math.abs(n.pos.y - p.position.y) < 1.5 && flat(n.pos, p.position) < far && (like || !this._already(n, k))).sort((a, b) => flat(a.pos, p.position) - flat(b.pos, p.position));
  }
  _look() { const b = this.L.player.anim.bt29, h = b.hair || {}; return { b: b.tpl.name, t: b.tint ?? null, s: b.skin ?? null, h: { style: h.style, face: h.face || 'none', color: h.color } }; }
  _of(n) { const a = n.bt29, h = a.hair || {}; return { b: a.tpl.name, t: a.tint ?? null, s: a.skin ?? null, h: { style: h.style, face: h.face || 'none', color: h.color } }; }
  _already(n, k) { return same(this._of(n), k); }
  copycats() {
    const list = this._near(NEAR).slice(0, MOST); if (!list.length) return false;
    this._say('p.copy', { ids: list.map((n) => n.id), look: this._look() }); this.L.hud?.showToast?.((list.length > 1 ? list.length + ' people here look' : 'One person here looks') + ' just like you · Walk among them'); this._fool(list[list.length - 1], 3); return true;
  }
  _like(id, look, first) { const n = this._npc(id); if (!n?.bt29 || !look?.b) return; const m = this.mimics.get(id); this.mimics.set(id, { was: m?.was || this._of(n), at: performance.now() }); this.jobs[first ? 'unshift' : 'push']([id, look]); if (first) this.wait = 0; }
  _unlike(id) { const m = this.mimics.get(id); if (!m) return; this.mimics.delete(id); this.jobs.push([id, m.was]); }
  /** One coat at a time, a moment apart: five at once would be felt. */
  _dress(dt) {
    if ((this.wait -= dt) > 0 || this.busy || !this.jobs.length) return; this.wait = 0.12; const [id, k] = this.jobs.shift(), n = this._npc(id), a = n?.bt29; if (!a || n.dead || n.down > 0 || n.paired || n.grappling) return;
    if (a.tpl.name !== k.b) { this.busy = true; this.L.npcManager._swapBody(n, k.b, k.t, { ...k.h }, k.s).catch((e) => console.warn('[Powers] coat', e)).finally(() => { this.busy = false; }); return; }
    if (!same(a.tint, k.t)) a.setTint(k.t); if (a.skin !== k.s) a.setSkin(k.s); if (!same(this._of(n).h, k.h)) a.setHair({ ...k.h });
  }
  /** Back in their own clothes, when nobody would see it happen. The page that runs the ship says when. */
  _undress(dt) {
    if ((this.slow -= dt) > 0 || !this.mimics.size || this.match && !this.match.isHost) return; this.slow = 0.7; const t = performance.now(), p = this.L.player, ids = [];
    for (const [id, m] of this.mimics) { const n = this._npc(id), s = (t - m.at) / 1000; if (s < LIKE) continue; const seen = n && (this.match ? inView(this.match, n.deck, n.pos) : n.visible && n.deck === p.currentDeck && flat(n.pos, p.position) < 30); if (!seen || s > LONGEST) ids.push(id); }
    if (ids.length) this._say('p.unlike', { ids });
  }
  /** Whoever of the crew is after you goes for this one instead. */
  _fool(n, sec) { const c = this.L.heat?.chase, b = this.L.player.position; if (!c || flat(c.n.pos, b) < 2.2) return; c.last.set(n.pos.x, c.last.y, n.pos.z); c.grab = 0; this.tools._blind(c.n, sec); }

  // ---------------------------------------------------------------- the one who runs
  decoy() {
    const k = this._look(), all = this._near(20, true), n = all.find((q) => this._already(q, k)) || all[0]; if (!n) return false; this._say('p.decoy', { n: n.id, look: this._look() }); this.L.hud?.showToast?.('There goes somebody dressed as you · Walk the other way'); this._fool(n, 4); return true;
  }
  /** Whom a ring that looks for this player follows, if it is not them. */
  lure(seat) { const l = this.lures.get(seat); if (!l) return null; if (performance.now() > l.until || l.n.down > 0 || l.n.dead || l.n.stashed) { this.lures.delete(seat); return null; } return l.n; }
  _goal(n) {
    const L = this.L, R = L.raid, b = L.player.position, f = L.tpCam.getForwardXZ(), run = this.run, from = run.way ?? Math.atan2(n.pos.x - b.x || f.x, n.pos.z - b.z || f.z);
    for (const far of [15, 8]) for (const k of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2]) {
      const h = from + k, x = n.pos.x + Math.sin(h) * far, z = n.pos.z + Math.cos(h) * far; if (!L.npcManager._free(x, n.pos.y, z) || !L.shipLoader.getRoomAt(n.deck, x, z)) continue;
      const to = new V(x, n.pos.y, z), route = R.path(n.pos, to, n.deck), end = route.at(-1); if (end && flat(end, to) < 1.2 && route.length * 0.5 < far * 1.8) { run.way = h; return route; }
    }
    return [];
  }
  _runs(dt) {
    const r = this.run; if (!r) return; const n = r.n, L = this.L; r.t += dt;
    if (r.t > RUNS || n.down > 0 || n.dead || n.stashed || n.paired || n.grappling || L.mode !== 'live' || this.match?.theirs(n)) { this.run = null; n.isStaticCrowd = r.was; n.huntSpeed = 0; n._leg = null; n.waitTimer = Math.max(n.waitTimer || 0, 3); return; }
    n.isStaticCrowd = true; if (r.t < 0.25 || n.stagger > 0) { n.huntSpeed = 0; return; }   // the coat first
    while (r.route.length && flat(r.route[0], n.pos) < 0.35) r.route.shift();
    if (!r.route.length && (r.hop -= dt) <= 0) { r.route = this._goal(n); r.hop = r.route.length ? 0 : 0.4; }
    if (r.route.length) { walk(L.raid, n, r.route[0], dt, PACE); L.interaction?.npcTouchNearbyDoors?.(n.deck, n.pos.x, n.pos.z); } else n.huntSpeed = 0; n.root.position.copy(n.pos);
    const c = L.heat?.chase; if (c?.n.lured > 0 && r.t < 4) c.last.set(n.pos.x, c.last.y, n.pos.z);
  }

  update(dt) { this._clouds(dt); this._dress(dt); this._undress(dt); this._runs(dt); }
  reset() {
    for (const c of this.clouds) c.g.visible = false; this.clouds.length = 0; if (this.run) this.run.n.isStaticCrowd = this.run.was; this.run = null; this.lures.clear(); this.choke = 0; this.veil.style.opacity = 0; if (this.L.player) this.L.player.smoked = false;
    for (const id of [...this.mimics.keys()]) this._unlike(id); while (this.jobs.length) { this.wait = 0; const n = this.jobs.length; this._dress(1); if (this.jobs.length === n) break; }
  }
  state() { return { clouds: this.clouds.map((c) => [c.from, +c.t.toFixed(1)]), like: [...this.mimics.keys()], run: this.run?.n.id ?? null, lures: [...this.lures].map(([s, l]) => [s, l.n.id]), choked: this.choked }; }
}

// ---------------------------------------------------------------- choosing them
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
/** The six, above the skills: the menu's page and the lobby's. */
export function choose(L, box, icons) {
  const p = L.profile, own = p.powers = savedPowers(p.powers), grid = el('div', { className: 'bt-powers' });
  const draw = (focus) => {
    grid.replaceChildren(...Object.entries(POWERS).map(([id, [name, what]]) => {
      const i = own.indexOf(id), b = el('button', { type: 'button', className: i >= 0 ? 'own' : '' }); b.dataset.power = id; b.setAttribute('aria-pressed', String(i >= 0)); b.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true">${icons[id]}</svg>`; b.append(el('b', {}, name, el('i', { textContent: i >= 0 ? 'Key ' + (i + 1) : '' })), el('span', { textContent: what }));
      b.onclick = () => { if (own.includes(id)) return; own.push(id); own.shift(); L._saveProfile(); L.tools?.fill?.(); L.audio?.playCardSnap?.(); draw(id); }; return b;
    })); if (focus) grid.querySelector(`[data-power="${focus}"]`)?.focus();
  };
  draw(); box.prepend(el('div', { className: 'bt-pts' }, el('span', {}, el('b', { textContent: 'Powers' }), ' · You carry three. Pick another and it takes the place of the one you have had longest.')), grid, el('div', { className: 'bt-pts bt-sk' }, el('b', { textContent: 'Skills' })));
}
