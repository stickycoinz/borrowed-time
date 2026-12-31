// Borrowed Time · ANOTHER ONE: the same people, best of three, the Titanic and the World's Fair by turns.
//
//   When the last player is out everybody is asked. One button. Once all of them have pressed it every page goes to the other place by
//   itself and the next match sets out, with nobody typing a code. Whoever has not said yet is named. The room keeps the score
//   (Rooms.mjs), so it does not matter whose page is whose. A match goes to whoever got out with the most money. Two wins take the set.
//   Everybody starts every match as they start any other: no money, a full set of powers, their own skills.
import { FAIR, placeUrl } from './Place.js?v=20261223-wheel1';
import { standing } from './Rooms.mjs';
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const NAME = { ship: 'the Titanic', fair: 'the World’s Fair' }, AT = { ship: 'on the Titanic', fair: 'at the World’s Fair' }, NTH = ['first', 'second', 'third'], money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const list = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] || '');
const CSS = `.bt-set{margin:0 0 14px;padding:14px 16px 15px;text-align:left;border:1px solid rgba(222,190,122,.5);border-radius:10px;background:linear-gradient(180deg,rgba(222,190,122,.12),rgba(222,190,122,.03));color:#e6e0d2;font:500 14px/1.4 "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif}
.bt-set h3{margin:0 0 2px;font:600 19px/1.25 "Segoe UI Variable Display","Segoe UI",sans-serif;color:#ffe2a6;overflow-wrap:anywhere}.bt-set p{margin:0;color:#d9ccac}
.bt-set ol{display:flex;flex-wrap:wrap;gap:4px 20px;margin:9px 0 0;padding:0;list-style:none}.bt-set li{display:flex;align-items:center;gap:7px;color:#fff;overflow-wrap:anywhere}.bt-set li.me{color:#ffe2a6}
.bt-set i{width:10px;height:10px;box-sizing:border-box;border-radius:50%;border:1.5px solid #d3b577;margin-left:-3px}.bt-set i.w{background:#e8c67c}
.bt-set .go{display:flex;gap:8px;margin-top:12px}.bt-set .go button{flex:1;margin:0}.bt-set button[aria-pressed=true]{box-shadow:0 0 0 2px #ffe2a6}.bt-set .wait{margin-top:9px;color:#ffe2a6}.bt-set .wait:empty{display:none}
#btLobby .bt-set{margin:14px 0 0}#btLobby .bt-set ol{margin-top:9px;gap:4px 20px}#btLobby .bt-set li{padding:0;border:0;background:none;justify-content:flex-start;font-size:14px}`;

export class Series {
  constructor(M) { Object.assign(this, { M, m: null, box: null, going: false }); document.head.append(el('style', { textContent: CSS })); }
  /** A word from the room. True when it was about this and nothing else. */
  room(m) {
    if (m.phase === 'next' && m.next) { if (this.M.on || m.next.place !== (FAIR ? 'fair' : 'ship') || this.M.phase !== 'next') this.go(m.next.place); else this.gather(m); return true; }
    if (m.phase !== 'over') { this.m = null; if (this.box?.isConnected && this.M.on) { this.box.remove(); } return false; }
    this.m = m; this.at ||= performance.now(); if (this.M.on) { if (this.M.pvp.ended) this.card(); return false; }
    if (this.M.phase === 'lobby') { this.lobby(); return true; } return false;
  }
  over(m) { this.m = { ...m, phase: 'over' }; this.at = performance.now(); }
  /** Off to the next match. The seat is kept for this page while it loads. */
  go(place) {
    if (this.going) return; this.going = true; try { const k = JSON.parse(sessionStorage.getItem('bt.match.seat') || 'null'); if (k) sessionStorage.setItem('bt.match.seat', JSON.stringify({ ...k, place })); sessionStorage.removeItem('bt.match.mine'); } catch { /* private window */ }
    this.M.on = false; this.M.lobby.counting('Going ' + (place === 'fair' ? 'to the World’s Fair' : 'to the Titanic')); this.M.net.w?.postMessage({ k: 'close' });
    if ((place === 'fair') === FAIR) location.reload(); else location.replace(placeUrl(place === 'fair'));
  }
  /** Here already, and some of the others are not. */
  gather(m) { const late = (m.seats || []).filter((s) => !s.here && s.seat !== this.M.me).map((s) => s.name), no = (m.set?.games.length || 0) + 1; this.M.lobby.counting('Match ' + no + ' of 3 · ' + (late.length ? 'Waiting for ' + list(late) : 'Setting out')); }

  // ---------------------------------------------------------------- what there is to press
  say(on, vote) { this.M.net.text({ t: 'rematch', on, ...(vote ? { vote } : {}) }); }
  panel() {
    const m = this.m, me = this.M.me, set = m.set, S = standing(set), mine = m.seats.find((s) => s.seat === me), box = el('section', { className: 'bt-set', ariaLabel: 'The set' }), n = set?.games.length || 0, last = set?.games.at(-1);
    const nm = (id) => { const s = m.seats.find((q) => q.id === id); return id === mine?.id ? 'You' : s?.name || set.names[id]; }, all = m.seats.filter((s) => s.on), alone = all.length < 2;
    const won = S?.won.map(nm) || [], have = won.length === 1 && won[0] !== 'You' ? ' has' : ' have', most = S?.won.length ? S.wins[S.won[0]] || 0 : 0, big = S?.done;
    box.append(el('h3', { textContent: !S ? 'Another one?' : big ? won.length ? list(won) + have + ' won the set' : 'Nobody has won the set' : 'Match ' + n + ' of 3 · ' + (last.win.length ? list(last.win.map(nm)) + (last.win.length === 1 && last.win[0] === mine?.id ? ' win it' : last.win.length > 1 ? ' share it' : ' wins it') : 'Nobody got out with anything') }),
      el('p', { textContent: !S ? 'The same people again, best of three.' : big ? won.length ? (won.length > 1 ? 'Level on matches and on money' : most + (most === 1 ? ' match' : ' matches') + ' won' + (Object.values(S.wins).filter((w) => w === most).length > 1 ? ', and the most money over the set · ' + money(S.got[S.won[0]] || 0) : '')) : 'Three matches, and not a dollar got off.' : 'Best of three. ' + (m.pick ? 'The last match goes where most of you want it.' : 'The next one is ' + AT[m.place] + '.') }));
    if (S) box.append(el('ol', {}, ...Object.keys(set.names).sort((a, b) => (S.wins[b] || 0) - (S.wins[a] || 0) || (S.got[b] || 0) - (S.got[a] || 0)).map((id) => el('li', { className: id === mine?.id ? 'me' : '' }, nm(id), ...[0, 1].map((k) => el('i', { className: (S.wins[id] || 0) > k ? 'w' : '' }))))));
    const yes = mine?.re === 1, b = (id, text, vote) => { const on = yes && (!vote || mine.vote === vote), q = el('button', { id, type: 'button', className: 'ls-primary-btn', textContent: on ? text + ' · Yes' : text, disabled: alone }); q.setAttribute('aria-pressed', String(on)); q.onclick = () => this.say(!on, vote); return q; };
    box.append(el('div', { className: 'go' }, ...(m.pick ? [b('btnReShip', 'Rematch on the Titanic', 'ship'), b('btnReFair', 'Rematch at the Fair', 'fair')] : [b('btnRematch', big ? 'New set of three' : 'Rematch')])));
    const late = all.filter((s) => !s.re && s.seat !== me).map((s) => s.name), off = all.filter((s) => s.re === 2 && s.seat !== me).map((s) => s.name), in2 = all.filter((s) => s.re === 1).length;
    box.append(el('p', { className: 'wait', role: 'status', textContent: alone ? 'Everybody else has gone.' : [late.length ? (yes ? 'Waiting for ' + list(late) : in2 ? list(all.filter((s) => s.re === 1).map((s) => s.name)) + ' want' + (in2 === 1 ? 's' : '') + ' another' : '') : '', off.length ? list(off) + (off.length > 1 ? ' are' : ' is') + ' back in the lobby' : ''].filter(Boolean).join(' · ') }));
    if (yes && in2 > 1 && late.length) { const wait = 20500 - (performance.now() - this.at); clearTimeout(this.soon); if (wait > 0) this.soon = setTimeout(() => this.draw?.(), wait); else box.append(el('div', { className: 'go' }, el('button', { id: 'btnReGo', type: 'button', className: 'ls-ghost-btn', textContent: 'Go without ' + list(late), onclick: () => this.M.net.text({ t: 'rematch', go: true }) }))); }
    return box;
  }
  put(place) { const f = document.activeElement?.id, was = this.box; this.box = this.panel(); if (was?.isConnected) was.replaceWith(this.box); else place(this.box); if (f && /^btnRe/.test(f)) document.getElementById(f)?.focus({ preventScroll: true }); }
  /** In the results, once everybody is out. */
  card() {
    const top = document.getElementById('btTop'), home = this.M.L.dom?.btnReturnStaging; if (!this.m || !top || !this.M.on) return; this.draw = () => this.card();
    this.put((b) => top.before(b)); if (home) { home.className = 'ls-ghost-btn'; home.textContent = 'Back to the lobby'; }
  }
  /** Back in the lobby while the others are still making up their minds. */
  lobby() {
    const L = this.M.lobby, m = this.m; this.draw = () => this.lobby(); L.room = m; L.root.hidden = false; this.box = this.panel();
    L.box.replaceChildren(el('h2', { textContent: 'Play together' }), el('p', { textContent: 'The others are still looking at the results. Say yes to go again with them, or wait here for the lobby.' }), this.box, el('div', { className: 'row' }, L.button('btnLeave', 'Leave', 'ls-ghost-btn', () => L.act.leave())));
  }
}
