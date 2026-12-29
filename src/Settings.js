// Borrowed Time · the settings, on Esc: sound, how the mouse looks round, every key, and the way out of a game.
import { GROUPS, ACTIONS, prefs, save, reset, bind, ask, nameOf, onChange } from './Keys.js?v=20261223-wheel1';

const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const CSS = `
body:has(#seaHud)>#pauseOverlay#pauseOverlay#pauseOverlay#pauseOverlay:not([hidden]){visibility:visible!important;z-index:2147483646}
.ar-pause-card{width:min(900px,95vw)!important}.ar-pause-grid{grid-template-columns:260px minmax(0,1fr)!important}
.ar-pause-card{background:#0c1419!important}.ar-field label.set-check{display:flex;gap:10px;align-items:center;font:500 14px/1.4 "Segoe UI",system-ui,sans-serif;color:#f1ebdd;padding:5px 0;cursor:pointer;letter-spacing:0;text-transform:none}.set-check input{width:18px;height:18px;accent-color:#debe7a;margin:0!important;flex:none}
.set-keys{max-height:min(58vh,560px);overflow:auto;padding-right:8px;scrollbar-width:thin;scrollbar-color:#b8995c transparent}
.set-keys h4{margin:16px 0 4px;font:600 15px/1.3 "Segoe UI",system-ui,sans-serif;color:#efd59a;letter-spacing:0}.set-keys h4:first-child{margin-top:0}
.set-row{display:grid;grid-template-columns:minmax(0,1fr) 104px 104px;gap:8px;align-items:center;padding:4px 0;border-top:1px solid rgba(222,190,122,.16);font:500 14px/1.35 "Segoe UI",system-ui,sans-serif;color:#f1ebdd}
.set-key{min-height:30px;padding:4px 6px;border:1px solid rgba(222,190,122,.5);border-radius:6px;background:rgba(4,7,9,.5);color:#fff;font:600 13px/1.2 "Segoe UI",system-ui,sans-serif;cursor:pointer;letter-spacing:0}
.set-key:hover{border-color:#f0d79b;background:rgba(222,190,122,.14)}.set-key:focus-visible{outline:2px solid #ffe9b4}.set-key.none{color:#a59a80;border-style:dashed}.set-key.ask{background:#e2bd6d;color:#1b1408;border-color:#ffe9b4}
.set-note{min-height:20px;margin:10px 0 0;font:500 13px/1.45 "Segoe UI",system-ui,sans-serif;color:#e6d3a4}
.set-leave{margin-top:6px;padding-top:14px;border-top:1px solid rgba(222,190,122,.25);display:grid;gap:8px}.set-leave p{margin:0;font:500 14px/1.45 "Segoe UI",system-ui,sans-serif;color:#f1ebdd}
.set-leave button{min-height:38px;border-radius:7px;cursor:pointer;font:600 14px/1.2 "Segoe UI",system-ui,sans-serif;letter-spacing:0;background:transparent;color:#fff;border:1px solid rgba(222,190,122,.5)}.set-leave button:hover{border-color:#f0d79b}.set-leave .go{background:#8d2a1e;border-color:#c9614f}.set-leave button:focus-visible{outline:2px solid #ffe9b4}
#pauseGraphics .gfx-row{grid-template-columns:1fr;gap:6px}#pauseGraphics .gfx-row small{grid-column:1}#pauseGraphics button{padding:5px 9px;font-size:13px}#btnSettings.ls-ghost-btn{white-space:nowrap}@media(max-width:760px){.ar-pause-grid{grid-template-columns:1fr!important}.set-row{grid-template-columns:minmax(0,1fr) 84px 84px}}`;

export class Settings {
  constructor({ hud, living, match, clear }) {
    Object.assign(this, { hud, L: living, match, clear }); const root = this.root = document.getElementById('pauseOverlay'); if (!root) return;
    document.head.append(el('style', { textContent: CSS })); root.querySelector('.ar-pause-title').textContent = 'Settings';
    const cols = root.querySelectorAll('.ar-pause-col'), left = cols[0], right = cols[1];

    // Looking round.
    const look = el('div', { className: 'ar-field' }), slide = this.slide = el('input', { type: 'range', min: 0.2, max: 3, step: 0.05, className: 'ar-slider', id: 'setLook' });
    const check = (key, text) => { const i = this[key] = el('input', { type: 'checkbox', id: 'set-' + key }); i.onchange = () => { prefs[key] = i.checked; save(); }; return el('label', { className: 'set-check' }, i, text); };
    slide.oninput = () => { prefs.look = +slide.value; save(); };
    look.append(el('label', { htmlFor: 'setLook', textContent: 'Mouse speed' }), slide, check('invertY', 'Invert up and down'), check('invertX', 'Invert left and right')); left.append(look);
    const g = document.getElementById('pauseGraphics'); if (g) left.append(el('div', { className: 'ar-field-title', textContent: 'Graphics' }), g);   // Graphics.js fills it

    // The way out.
    this.out = el('div', { className: 'set-leave' }); left.append(this.out);

    // The keys.
    this.keys = el('div', { className: 'set-keys' }); this.keys.dataset.keys = 'own'; this.note = el('p', { className: 'set-note' }); this.note.dataset.keys = 'own'; this.note.setAttribute('role', 'status');
    const usual = el('button', { type: 'button', className: 'ar-chip-btn', id: 'setReset', textContent: 'Put everything back' }); usual.onclick = () => { ask(null); reset(); this.say('Every key is back to how it started.'); };
    right.replaceChildren(el('div', { className: 'ar-field-title', textContent: 'Keys' }), this.keys, this.note, el('div', { className: 'ar-btn-row' }, usual));
    onChange(() => this.fill()); this.fill();

    const was = hud.setPauseOpen.bind(hud);
    hud.setPauseOpen = (on) => { was(on); if (on) { this.opened = performance.now(); this.say(''); this.fill(); this.door(); if (document.pointerLockElement) document.exitPointerLock(); } else ask(null); };
    const row = document.getElementById('btnStepAboard')?.parentElement;
    if (row) { const b = el('button', { id: 'btnSettings', className: 'ls-ghost-btn', type: 'button', textContent: 'Settings' }); b.onclick = () => hud.setPauseOpen(true); row.append(b); }
    // Outside a voyage nothing else listens for Esc.
    window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && hud.pauseOpen && this.L.mode !== 'live') { e.preventDefault(); e.stopImmediatePropagation(); hud.setPauseOpen(false); }
      else if (e.code === 'Escape' && !e.repeat && this.atSea) { e.preventDefault(); e.stopImmediatePropagation(); hud.setPauseOpen(true); } }, true);
    // The browser takes the first Esc to give the mouse back, and tells nobody. That press opens this menu too.
    const free = document.exitPointerLock.bind(document); let ours = false; document.exitPointerLock = () => { ours = true; free(); };
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement) { ours = false; return; }
      if (!ours && document.hasFocus() && (this.L.mode === 'live' && !this.L.isModalOpen() || this.atSea) && !hud.pauseOpen && !hud.mapOpen && !hud.blackjackOpen && !this.L.lens?.open) { clear?.(); hud.setPauseOpen(true); }
      ours = false;
    });
  }
  /** On the last deck or in the water: not in one of the films, which Esc skips. */
  get atSea() { return this.L.mode === 'foundering' && ['deck', 'swim', 'trapped'].includes(this.L.sea?.status?.().stage); }
  /** True just after the menu came up by itself: the same Esc must not shut it again. */
  get justOpened() { return performance.now() - (this.opened || -1e9) < 300; }
  say(t) { this.note.textContent = t || 'Choose a box, then press a key or a mouse button. Delete leaves it empty.'; }

  fill() {
    this.slide.value = prefs.look; this.invertY.checked = prefs.invertY; this.invertX.checked = prefs.invertX; const at = this.keys.scrollTop, focus = document.activeElement?.dataset?.slot, kids = [];
    for (const [title, list] of GROUPS) {
      kids.push(el('h4', { textContent: title }));
      for (const [id, what] of list) {
        const row = el('div', { className: 'set-row' }, el('span', { textContent: what }));
        for (const slot of [0, 1]) {
          const code = prefs.binds[id][slot], b = el('button', { type: 'button', className: 'set-key' + (code ? '' : ' none'), textContent: nameOf(code) || 'None' }); b.dataset.slot = id + slot; b.setAttribute('aria-label', what + ', ' + (slot ? 'second' : 'first') + ' key: ' + (nameOf(code) || 'none'));
          b.onclick = (e) => { if (e.detail === 0 && b.classList.contains('ask')) return; this.ask(b, id, slot); }; row.append(b);
        }
        kids.push(row);
      }
    }
    this.keys.replaceChildren(...kids); this.keys.scrollTop = at; if (focus) this.keys.querySelector(`[data-slot="${focus}"]`)?.focus({ preventScroll: true });
  }
  ask(b, id, slot) {
    for (const o of this.keys.querySelectorAll('.ask')) { o.classList.remove('ask'); o.textContent = nameOf(prefs.binds[o.dataset.slot.slice(0, -1)][+o.dataset.slot.slice(-1)]) || 'None'; }
    this.say('Press the key you want. Esc leaves it as it was.');
    ask((code, why) => {
      if (why) { this.say(why + '. Choose another key.'); return; }
      if (code == null) { this.fill(); this.say(''); return; }
      const other = bind(id, slot, code); b = null;
      this.say(other ? nameOf(code) + ' was “' + ACTIONS.get(other).what + '”. That is now ' + (prefs.binds[other].filter(Boolean).map(nameOf).join(' or ') || 'without a key') + '.' : code ? 'Done.' : 'That one is empty now.');
    });
    b.classList.add('ask'); b.textContent = 'Press a key';
  }

  /** Leaving: only from a voyage, and never by one stray click. */
  door(sure) {
    const L = this.L, M = this.match, on = !!M?.on, live = on || ['live', 'transition', 'foundering'].includes(L.mode); this.out.hidden = !live; if (!live) return this.out.replaceChildren();
    const b = (text, go, cls = '') => { const e = el('button', { type: 'button', textContent: text, className: cls }); e.onclick = go; return e; };
    if (!sure) { const e = b('Leave this game', () => this.door(true)), f = L.first?.on && b('Skip the first job', () => { L.first.skip(); this.hud.setPauseOpen(false); }); e.id = 'btnLeave'; return this.out.replaceChildren(...(f ? [f] : []), e); }
    const over = M?.pvp?.finished, yes = b('Leave', () => this.leave(), 'go'); yes.id = 'btnLeaveYes';
    this.out.replaceChildren(el('p', { textContent: over ? 'Leave before the others have finished?' : 'You lose what you are carrying.' + (on ? ' The others play on without you.' : '') }), yes, b('Stay', () => { this.door(); }));
    yes.focus();
  }
  leave() {
    if (this.going) return; const M = this.match, on = !!M?.on; this.clear?.();
    if (!on && this.L.mode === 'live') { this.hud.setPauseOpen(false); this.L.returnToStaging(); return; }
    this.going = true; this.out.replaceChildren(el('p', { textContent: 'Leaving' }));
    if (on) M.quit(); setTimeout(() => location.replace(location.pathname + (new URLSearchParams(location.search).get('place') === 'fair' ? '?place=fair' : '')), 250);      // the page starts afresh, so everybody aboard is who they were to begin with
  }
}
