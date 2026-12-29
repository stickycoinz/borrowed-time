// Borrowed Time · WHO DID THIS TO YOU: a gold mark on another player, for as long as you have a reason to look for them.
// Poisoned: until one of you is dead. A hand in your pocket: a few seconds. Everybody else still sees an ordinary passenger.
import { THREE as T } from './three.js?v=20261223-wheel1';
import { FAIR, STACK as DECKS, floorName } from './Place.js?v=20261223-wheel1';
const v = new T.Vector3();
export class Hunt {
  constructor(P) {
    Object.assign(this, { P, L: P.L, seat: null, until: 0 });
    document.head.append(Object.assign(document.createElement('style'), { textContent: '#btHunt{position:fixed;left:0;top:0;z-index:31;pointer-events:none;color:#ffe2a6;font:600 13px/1.2 "Segoe UI",system-ui,sans-serif;text-align:center;text-shadow:0 1px 3px #000,0 0 8px #000;white-space:nowrap}#btHunt[hidden],#btDose[hidden]{display:none}#btHunt i{display:block;width:13px;height:13px;margin:0 auto 5px;border:1.5px solid #ffe2a6;transform:rotate(45deg);box-shadow:0 0 8px #000a}body:has(#btDose:not([hidden])) .ls-phase-banner.ls-phase-banner{top:208px}@media(max-height:560px){#btDose{top:62px!important;transform:translateX(-50%) scale(.8)!important}body:has(#btDose:not([hidden])) .ls-phase-banner.ls-phase-banner{top:112px}}#btDose{position:fixed;left:50%;top:138px;transform:translateX(-50%);z-index:31;pointer-events:none;display:grid;grid-template-columns:auto auto;gap:0 14px;align-items:center;padding:8px 18px 9px 14px;border-radius:10px;border:1px solid rgba(255,226,166,.6);background:rgba(13,19,23,.88);color:#e6e0d2;font:500 14px/1.35 "Segoe UI",system-ui,sans-serif}#btDose b{grid-row:span 2;font:400 36px/1 Georgia,serif;color:#ffe2a6;font-variant-numeric:tabular-nums;min-width:1.2em;text-align:center}#btDose strong{font:600 15px/1.3 Georgia,serif;color:#fff}' }));
    const el = (id, html) => { const e = document.createElement('div'); e.id = id; e.hidden = true; e.innerHTML = html; document.body.append(e); return e; };
    this.mark = el('btHunt', '<i></i><span></span>'); this.box = el('btDose', '<b></b><strong>Kill whoever poisoned you</strong><span></span>');
  }
  glimpse(seat, secs = 6) { this.seat = seat; this.until = performance.now() + secs * 1000; }
  clear() { this.seat = null; this.mark.hidden = this.box.hidden = true; }
  /** Which way, for somebody on another deck. */
  where(n) {
    const p = this.L.player, a = DECKS.indexOf(n.deck), b = DECKS.indexOf(p.currentDeck), name = FAIR ? floorName(n.deck) : n.deck === 'Boat' ? 'Boat Deck' : n.deck === 'Lower' ? 'Lower deck' : n.deck + ' Deck';
    if (n.deck !== p.currentDeck) return name + (a < 0 || b < 0 ? '' : a > b ? ' · above you' : ' · below you');
    return Math.max(1, Math.round(Math.hypot(n.pos.x - p.position.x, n.pos.z - p.position.z))) + ' m away';
  }
  after() {
    const s = this.P.sick, live = this.L.mode === 'live' && !this.P.finished && !this.P.dying, told = live && s?.told, seat = told ? s.by : live && performance.now() < this.until ? this.seat : null, r = seat == null ? null : this.P.list.get(seat);
    this.box.hidden = !told; if (!r || r.dead || r.left || r.done) { this.mark.hidden = true; if (told) this.box.querySelector('span').textContent = ''; if (!told) return; }
    if (told) { const t = String(Math.max(1, Math.ceil(s.t))), b = this.box.querySelector('b'), w = !r || r.done ? (FAIR ? 'They have left the Fair' : 'They have left the ship') : (this.P.hidden(r) ? 'Hiding · ' : '') + this.where(r.n), e = this.box.querySelector('span'); if (b.textContent !== t) b.textContent = t; if (e.textContent !== w) e.textContent = w; }
    if (!r || r.dead || r.left || r.done) return;
    if (r.n.deck !== this.L.player.currentDeck) { this.mark.hidden = true; return; }
    const W = innerWidth, H = innerHeight; v.copy(r.n.pos); v.y += 1.95; v.project(this.L.camera); let x = v.x, y = v.y; const behind = v.z > 1; if (behind) { x = -x; y = -1; }
    if (behind && Math.abs(x) < 0.9) x = x < 0 ? -1 : 1;
    const X = Math.max(54, Math.min(W - 54, (x + 1) / 2 * W)), Y = Math.max(230, Math.min(H - (x < -0.6 ? 270 : 150), (1 - y) / 2 * H)), d = this.where(r.n).replace(' away', '');
    this.mark.hidden = false; this.mark.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`; const e = this.mark.querySelector('span'); if (e.textContent !== d) e.textContent = d;
  }
}
