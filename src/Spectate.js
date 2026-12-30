// Borrowed Time · WATCHING. You are out, and the others are not: ride along with one of them until everybody is accounted for.
//
//   The match goes on on your page as it did (Match.js). Your own body is put away and stands, unseen, where the one you are watching
//   stands; the decks, the lamps, the crowd and the camera all follow it as they always have. Nobody else is told, and nothing you do
//   here reaches them. Another player: left and right. Drag to look round; leave it alone and it comes back behind them.
import { keyFor, onChange } from './Keys.js?v=20261223-wheel1';

const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), LET_GO = 2500, SLOW = 4000;
const CSS = `#btWatch{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:44;display:flex;align-items:stretch;gap:8px;max-width:94vw;font:500 14px/1.35 "Segoe UI",system-ui,sans-serif;color:#e6e0d2}#btWatch[hidden]{display:none}
#btWatch>div{min-width:290px;padding:8px 18px;text-align:center;border-radius:10px;border:1px solid rgba(222,190,122,.4);background:rgba(13,19,23,.86)}#btWatch small{display:block;font-size:12px;color:#d9ccac}#btWatch b{display:block;font-size:18px;line-height:1.25;color:#fff}
#btWatch button{display:flex;align-items:center;gap:8px;padding:0 14px;border-radius:10px;border:1px solid rgba(222,190,122,.4);background:rgba(13,19,23,.86);color:#f2e6cc;font:inherit;cursor:pointer}#btWatch button:hover{background:rgba(60,48,26,.92);border-color:#f0d79b}#btWatch button:focus-visible{outline:2px solid #ffe9b4;outline-offset:2px}#btWatch button:disabled{opacity:.4;cursor:default}
#btWatch kbd{font:600 12px/1 inherit;padding:4px 6px;border-radius:4px;background:#e5c98d;color:#221a0c}
body.bt-watching #arHud,body.bt-watching #lens{visibility:hidden!important}#btnWatch{display:block;width:100%;margin:0 0 14px}
#btWatchDim{position:fixed;inset:0;z-index:43;pointer-events:none;background:#0a0d10;opacity:0;transition:opacity .22s}#btWatchDim.on{opacity:1}
@media(max-width:620px){#btWatch{bottom:12px;gap:5px}#btWatch>div{min-width:130px;padding:6px 10px}#btWatch button{padding:0 9px}#btWatch kbd{display:none}}`;

export class Spectate {
  constructor(M) {
    Object.assign(this, { M, L: M.L, seat: null, out: false, looked: -1e9, turn: {}, since: 0, said: '' });
    document.head.append(el('style', { textContent: CSS }));
    const b = (name, code, f) => { const k = el('kbd'), n = el('button', { type: 'button', onclick: f }, k, name); (this.caps ||= []).push([k, code]); return n; };
    this.name = el('b'); this.line = el('small'); this.back = b('Back', 'KeyA', () => this.step(-1)); this.next = b('Next', 'KeyD', () => this.step(1));
    document.body.append(this.dim = el('div', { id: 'btWatchDim' }), this.bar = el('section', { id: 'btWatch', hidden: true, ariaLabel: 'Watching the others' }, this.back, el('div', {}, this.place = el('small'), this.name, this.line), this.next, b('Results', 'Escape', () => this.show(false))));
    this.go = el('button', { id: 'btnWatch', type: 'button', className: 'ls-primary-btn', textContent: 'Watch the others', onclick: () => this.show(true) });
    const caps = () => { for (const [k, code] of this.caps) k.textContent = keyFor(code); }; caps(); onChange(caps);
    addEventListener('keydown', (e) => {
      if (!this.out) return; const c = e.code;
      if (c === 'KeyA' || c === 'KeyD' || c === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (c === 'Escape') this.show(false); else this.step(c === 'KeyA' ? -1 : 1); }
      else if (c.startsWith('Arrow')) { e.preventDefault(); this.turn[c] = 1; }
    }, true);
    addEventListener('keyup', (e) => { delete this.turn[e.code]; }, true); addEventListener('blur', () => { this.turn = {}; this.drag = false; });
    addEventListener('pointerdown', (e) => { this.drag = this.out && !e.target.closest?.('button,#btWatch,.ls-modal'); }); addEventListener('pointerup', () => { this.drag = false; });
    addEventListener('pointermove', (e) => { if (!this.out || !this.drag) return; this.looked = performance.now(); this.L.tpCam.rotate(e.movementX, e.movementY, false); });
    addEventListener('wheel', (e) => { if (this.out) this.L.tpCam.adjustDistance(e.deltaY); }, { passive: true });
  }
  get R() { return this.M.pvp; }
  /** Those who are still about. */
  who() { return [...this.M.rivals.values()].filter((r) => !r.done && !r.left).sort((a, b) => a.seat - b.seat); }
  /** Following somebody, whether or not the results are over the picture. */
  get on() { return this.seat != null && this.M.on && !!this.R.finished; }
  /** The results have been written again (Rivals.table): is there still anybody to watch? */
  card() {
    const home = this.L.dom?.btnReturnStaging, list = document.getElementById('btEnd'), some = this.R.finished && !this.R.ended && this.who().length > 0;
    if (!some) { if (this.go.isConnected && home) home.className = 'ls-primary-btn'; this.go.remove(); if (this.out) this.show(false); return; }
    if (home && list && list.nextSibling !== this.go) { list.after(this.go); home.className = 'ls-ghost-btn'; if (!this.out) this.go.focus({ preventScroll: true }); }
  }
  show(on) {
    const L = this.L; if (on && !this.who().length) return; if (on && this.seat == null) { this.pick(this.who()[0].seat); }
    this.out = on; this.turn = {}; this.drag = false; this.bar.hidden = !on; document.body.classList.toggle('bt-watching', on); L.dom.payoutModal.hidden = on; document.activeElement?.blur?.();
    if (!on) { this.dim.classList.remove('on'); (this.go.isConnected ? this.go : L.dom.btnReturnStaging)?.focus({ preventScroll: true }); }
  }
  step(k) { const w = this.who(), i = w.findIndex((r) => r.seat === this.seat); if (w.length) this.pick(w[(i + k + w.length) % w.length].seat); }
  pick(seat) { if (seat === this.seat) return; this.seat = seat; this.fresh = true; this.since = performance.now(); this.looked = -1e9; }
  /** Before anybody moves: your unseen self goes where they are. True when there is somebody to follow. */
  pre(dt) {
    const L = this.L, cam = L.tpCam, p = L.player; if (!this.on) { if (this.high) { cam.baseTargetHeight = this.high; this.high = 0; } return false; }
    let r = this.M.rivals.get(this.seat); if (!r || r.done || r.left) { const w = this.who(); if (!w.length) { this.seat = null; if (this.out) this.show(false); return false; } this.pick(w[0].seat); r = w[0]; }
    const n = r.n, deck = n.deck, far = p.position.distanceTo(n.pos) > 6;
    p.root.visible = false; p.isSeated = p.isHiding = p.isCrouching = p.inLift = false; p.shelter = undefined; p.speed = 0; p.velocity?.set(0, 0, 0); p.slope = null; L.npcManager.suspicion = 0;   // nobody on guard minds somebody who is not there
   
    p.position.copy(n.pos); p.facing = n.facing;
    if (p.currentDeck !== deck || this.fresh) { p.currentDeck = deck; p.deckManager.activateDeck(deck); }
    p.currentRoom = L.shipLoader.getRoomAt(deck, n.pos.x, n.pos.z); p.activeStair = n.onStair ? this._stair(deck, n.pos) : null;
    const fov = L.gun?.fov0 || 60; if (L.camera.fov !== fov) { L.camera.fov = fov; L.camera.updateProjectionMatrix(); }
    this.high ||= cam.baseTargetHeight; cam.baseTargetHeight = r.dead ? 0.35 : this.high;
    const t = performance.now(), k = 2 * dt, T = this.turn, turned = (T.ArrowLeft || 0) - (T.ArrowRight || 0), nod = (T.ArrowDown || 0) - (T.ArrowUp || 0); if (turned || nod) { this.looked = t; cam.yaw += turned * k; cam.pitch = Math.max(-0.62, Math.min(0.92, cam.pitch + nod * k * 0.65)); }
    if (this.fresh || far) { cam.snapTo(n.pos, n.facing + Math.PI); this.fresh = false; }
    else if (t - this.looked > LET_GO && !this.drag) { const e = 1 - Math.exp(-dt * (n.huntSpeed > 0.3 ? 2.4 : 0.9)); cam.yaw += wrap(n.facing + Math.PI - cam.yaw) * e; cam.pitch += ((r.dead ? 0.62 : 0.16) - cam.pitch) * e * (r.dead ? 2 : 1); }   // a body on the floor is looked down at
    this.dim.classList.toggle('on', this.out && p.deckManager.displayDeck !== deck && t - this.since < SLOW); this._say(r); return true;
  }
  get clock() { if (this.L.night) return this.L.night.clock(); const m = 1420 + Math.floor(this.L.run.clockSec / 6); const h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; }
  _stair(deck, q) { let best = null, d = 9; for (const s of this.L.shipLoader.data.stairs || []) if (s.from_deck === deck || s.to_deck === deck) for (const a of [s.top, s.bottom]) { const k = a ? Math.hypot(a[0] - q.x, a[2] - q.z) : 9; if (k < d) { d = k; best = s; } } return best; }
  _say(r) {
    const at = 'Watching · ' + this.clock + ' · ' + (this.L.player.currentRoom?.name || 'Between decks'); if (this.place.textContent !== at) this.place.textContent = at;
    const of = (s) => s === this.M.me ? 'you' : this.M.deal?.seats.find((q) => q.seat === s)?.name || 'Player ' + (s + 1), D = this.R.deals, to = D.map.get(r.seat)?.t, k = this.R.kills.filter(([by, who]) => by === r.seat && who !== r.seat).length;
    const line = [r.dead ? 'Dead · Back in a moment' : r.n.stashed ? 'Out of sight' : to != null ? 'Hunting ' + of(to) : 'Waiting for a contract', k ? k + ' killed' : ''].filter(Boolean).join(' · '), s = r.seat + line + this.who().length; if (s === this.said) return; this.said = s;
    this.name.textContent = of(r.seat); this.line.textContent = line; this.back.disabled = this.next.disabled = this.who().length < 2;
  }
  /** After the camera has had its say: it shows your own body whenever it is far enough away. */
  after() { if (!this.on) return; this.L.player.root.visible = false; if (this.L.interaction?.reticle) this.L.interaction.reticle.visible = false; }
  state() { return { on: this.on, out: this.out, seat: this.seat, who: this.who().map((r) => r.seat), deck: this.L.player.currentDeck, shown: this.L.player.deckManager?.displayDeck }; }
}
