// Borrowed Time · THE LOBBY: up to six people on one ship, joined by a short code or a link.
import { shell } from './Net.js?v=20261223-wheel1';
import { FAIR, placeUrl } from './Place.js?v=20261223-wheel1';
const CSS = `
#btLobby{position:fixed;inset:0;z-index:240;display:grid;place-items:center;background:rgba(3,9,13,.74);font-family:system-ui,sans-serif;color:#e9f0f1}
#btLobby[hidden]{display:none}
#btLobby .bx{width:min(560px,94vw);max-height:94vh;overflow:auto;overflow-wrap:anywhere;color-scheme:dark;padding:24px 28px;background:linear-gradient(160deg,rgba(11,26,35,.98),rgba(6,15,21,.98));border:1px solid rgba(222,184,120,.4);border-radius:10px;box-shadow:0 24px 70px #000a}
#btLobby h2{margin:0 0 4px;font:400 30px/1.1 Georgia,serif;color:#fff5df}#btLobby p{margin:6px 0;font-size:14px;line-height:1.45;color:#d3dfe2}
#btLobby label{display:block;margin:14px 0 5px;font-size:12px;letter-spacing:.06em;color:#e4be78}
#btLobby input{box-sizing:border-box;width:100%;padding:11px 12px;border-radius:6px;border:1px solid #5b7078;background:#07131a;color:#fff;font:600 16px system-ui}
#btLobby input:focus-visible,#btLobby button:focus-visible{outline:3px solid #ffe2a6;outline-offset:2px}
#btLobby .row{display:flex;gap:10px;margin-top:14px}#btLobby .row>*{flex:1}
#btLobby .code{font:700 40px/1 ui-monospace,Consolas,monospace;letter-spacing:.2em;color:#ffe2a6;margin:8px 0}
#btLobby ol{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:6px}
#btLobby li{display:flex;justify-content:space-between;gap:12px;padding:9px 12px;border:1px solid #ffffff1f;border-radius:6px;background:#ffffff08;font-size:15px}
#btLobby li.me{border-color:#c9a35c}#btLobby li.empty{color:#8fa3aa}#btLobby li b{font-weight:600}
#btLobby .bt-pts{margin-top:14px}#btLobby .bx:has(.bt-tree){width:min(860px,94vw)}#btLobby .bt-tree li{border:0}
#btLobby .say{min-height:20px;margin-top:12px;color:#ffd890}#btLobby .bad{color:#ffb4a4}
#btCount{position:fixed;left:50%;top:24vh;transform:translateX(-50%);z-index:241;padding:14px 26px;background:#0b1519e8;border:1px solid #c9a35c;color:#ffe2a6;font:600 20px Georgia,serif;text-align:center}#btCount[hidden]{display:none}`;
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };

export class Lobby {
  /** act: { create(name), join(code,name), ready(on), start(), leave(), name } */
  constructor(act) {
    this.act = act; document.head.append(el('style', { textContent: CSS }));
    this.box = el('div', { className: 'bx' }); this.root = el('div', { id: 'btLobby', hidden: true }, this.box); this.root.setAttribute('role', 'dialog'); this.root.setAttribute('aria-label', 'Play together');
    this.count = el('div', { id: 'btCount', hidden: true }); this.count.setAttribute('aria-live', 'polite'); document.body.append(this.root, this.count);
    for (const k of ['keydown', 'keyup']) this.root.addEventListener(k, (e) => { e.stopPropagation(); if (k === 'keydown' && e.key === 'Escape' && !this.room) this.hide(); });
  }
  get open() { return !this.root.hidden; }
  button(id, text, cls, go) { const b = el('button', { id, className: cls, textContent: text, type: 'button' }); b.onclick = go; return b; }
  hide() { this.root.hidden = true; this.tree = false; }

  /** Before there is a room. */
  door(say = '', bad = false, code = '') {
    this.room = null; this.tree = false; this.root.hidden = false;
    const name = el('input', { id: 'btName', maxLength: 18, value: this.act.name(), autocomplete: 'off' }), c = el('input', { id: 'btCode', maxLength: 6, value: code, autocomplete: 'off', spellcheck: false });
    c.oninput = () => { c.value = c.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); };
    const join = () => c.value && this.act.join(c.value, name.value); c.onkeydown = (e) => { if (e.key === 'Enter') join(); };
    this.box.replaceChildren(el('h2', { textContent: 'Play together' }), el('p', { textContent: FAIR ? 'Up to six thieves at one fair. Nobody is told who the others are.' : 'Up to six thieves on one ship. Nobody is told who the others are.' }),
      el('label', { htmlFor: 'btName', textContent: 'Your name, for the results' }), name,
      el('label', { textContent: 'Where a new match is' }), this.place(name),
      el('div', { className: 'row' }, this.button('btnHost', 'Start a new match', 'ls-primary-btn', () => this.act.create(name.value))),
      el('label', { htmlFor: 'btCode', textContent: 'Or join with a code' }), c,
      el('div', { className: 'row' }, this.button('btnJoin', 'Join', 'ls-ghost-btn', join), this.button('btnBack', 'Back', 'ls-ghost-btn', () => this.act.leave())),
      this.line = el('p', { className: 'say' + (bad ? ' bad' : ''), textContent: say }));
    (code ? c : name).focus();
  }
  /** The Titanic or the World's Fair: whoever starts the match says. The other place is another page, and the door is open when it comes. */
  place(name) {
    const to = (fair) => { if (fair === FAIR) return; try { if (name.value) localStorage.setItem('bt.match.name', name.value); sessionStorage.setItem('bt.match.door', '1'); } catch { /* private window */ } this.counting(fair ? 'Going to the World’s Fair' : 'Going to the Titanic'); location.href = placeUrl(fair); };
    const one = (id, text, fair) => { const b = this.button(id, text, FAIR === fair ? 'ls-primary-btn' : 'ls-ghost-btn', () => to(fair)); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(FAIR === fair)); return b; };
    const row = el('div', { className: 'row' }, one('btnAtShip', 'The Titanic', false), one('btnAtFair', 'The World’s Fair', true)); row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', 'Where the match is'); return row;
  }
  say(t, bad) { if (this.line) { this.line.textContent = t; this.line.className = 'say' + (bad ? ' bad' : ''); } }

  /** r: { code, host, seats }, me: seat */
  show(r, me) {
    this.room = r; this.root.hidden = false;
    if (this.tree) {   // your skills, over the list: whoever comes and goes meanwhile, it stays put
      if (this.box.querySelector('#btTreeIn')) return; const inner = el('div', { id: 'btTreeIn' }); this.box.replaceChildren(el('h2', { textContent: 'Skills and powers' }), inner, el('div', { className: 'row' }, this.button('btnTreeBack', 'Back to the lobby', 'ls-primary-btn', () => { this.tree = false; this.show(this.room, me); }))); this.act.skills(inner); document.getElementById('btnTreeBack').focus(); return;
    }
    const mine = r.seats.find((s) => s.seat === me), hosting = r.host === me, link = (shell ? shell.page : (this.lan && /^(127\.|localhost$)/.test(location.hostname) ? (/^https:/.test(this.lan) ? this.lan : 'http://' + this.lan + (location.port ? ':' + location.port : '')) : location.origin) + location.pathname) + (FAIR ? '?place=fair&join=' : '?join=') + r.code, ready = r.seats.filter((s) => s.on && (s.ready || s.seat === r.host)).length;
    const list = el('ol', { id: 'btSeats' });
    for (let i = 0; i < 6; i++) {
      const s = r.seats.find((q) => q.seat === i), li = el('li', { className: (s ? '' : 'empty') + (i === me ? ' me' : '') });
      li.append(el('b', { textContent: s ? s.name + (i === me ? ' (you)' : '') : 'Empty place' }), el('span', { textContent: !s ? '' : !s.on ? 'Connection lost' : i === r.host ? 'Starts the match' : s.ready ? 'Ready' : 'Not ready' })); list.append(li);
    }
    const copy = this.button('btnCopy', 'Copy the link', 'ls-ghost-btn', () => { const show = () => this.say('Send them this: ' + link); navigator.clipboard ? navigator.clipboard.writeText(link).then(() => this.say('Link copied · ' + link), show) : show(); });   // browsers keep the clipboard from plain network addresses
    const late = hosting ? r.seats.filter((s) => s.on && !s.ready && s.seat !== r.host) : [], who = late.map((s) => s.seat).join(); if (this.sure !== who) this.sure = null;
    const names = late.map((s) => s.name), list2 = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0], set = () => { if (!late.length || this.sure === who) { this.sure = null; this.act.start(); } else { this.sure = who; this.show(this.room, me); } };
    const focus = document.activeElement?.id;
    this.box.replaceChildren(el('h2', { textContent: 'Play together' }), el('p', { textContent: 'Tell the others this code, or send them the link.' }), el('div', { className: 'code', id: 'btCodeShown', textContent: r.code }), copy, list, this.line = el('p', { className: 'say', textContent: this.sure ? list2 + (late.length > 1 ? ' are' : ' is') + ' not ready. Ask them to press Ready, or go without them.' : hosting ? late.length ? 'Waiting for ' + list2 + ' to press Ready.' : 'Anybody who is not ready stays behind.' : 'Your clothes are what the others will see. Change them before you join.' }),
      el('div', { className: 'row' }, hosting ? this.button('btnStart', this.sure ? 'Leave them behind' : ready > 1 ? 'Set out with ' + ready + ' players' : 'Set out alone', 'ls-primary-btn', set) : this.button('btnReady', mine?.ready ? 'Not ready after all' : 'Ready', 'ls-primary-btn', () => this.act.ready(!mine?.ready)),
        ...(this.act.skills ? [this.button('btnSkills', 'Skills and powers', 'ls-ghost-btn', () => { this.tree = true; this.show(this.room, me); })] : []),
        this.button('btnLeave', 'Leave', 'ls-ghost-btn', () => this.act.leave())));
    if (focus) document.getElementById(focus)?.focus();
  }
  counting(text) { this.count.hidden = !text; if (text) this.count.textContent = text; }
}
