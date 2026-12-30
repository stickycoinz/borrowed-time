// Borrowed Time · YOUR KEYS. The one place that knows which key does what.
//
//   The game's code only ever hears the name of an ACTION (the names are the old key codes: KeyE is "use", whatever key you press for it).
//   A key press is turned into its action here, before anything else hears it. Everything written on the screen goes back the other way:
//   "Hold E" is shown as whatever key you chose. Loaded first of all (main.js), so that its listener is the first.
const STORE = 'bt.controls.1';

/** Every action: its name in the code, what it says in the settings, and the keys it starts with (two places each). */
export const GROUPS = [
  ['Moving', [
    ['KeyW', 'Forward', ['KeyW']], ['KeyS', 'Back', ['KeyS']], ['KeyA', 'Left', ['KeyA']], ['KeyD', 'Right', ['KeyD']],
    ['ShiftLeft', 'Run', ['ShiftLeft', 'ShiftRight']], ['KeyC', 'Crouch', ['KeyC']], ['Space', 'Walk slowly and blend in, or stop the needle. In a fight: step out of the way. Running, or with a gun on you: roll', ['Space']], ['Roll', 'Roll', ['Mouse4']],
  ]],
  ['Looking', [
    ['KeyQ', 'Look over the other shoulder', ['KeyQ']], ['AltLeft', 'Look round without turning', ['AltLeft', 'AltRight']],
    ['ArrowLeft', 'Look left', ['ArrowLeft']], ['ArrowRight', 'Look right', ['ArrowRight']], ['ArrowUp', 'Look up', ['ArrowUp']], ['ArrowDown', 'Look down', ['ArrowDown']],
  ]],
  ['People and things', [
    ['KeyE', 'Talk, take, open, hide, board. Hold: more with a person', ['KeyE']], ['KeyF', 'Pick a pocket, search a body. Hold: pick a lock', ['KeyF']],
    ['KeyZ', 'Hide a body you are dragging', ['KeyZ']], ['KeyB', 'Follow somebody', ['KeyB']], ['KeyL', 'Sit down', ['KeyL']], ['KeyT', 'Talk at the table', ['KeyT']],
    ['Digit1', 'First power, or first answer', ['Digit1']], ['Digit2', 'Second power, or second answer', ['Digit2']], ['Digit3', 'Third power, or third answer', ['Digit3']],
    ['KeyY', 'Swap your goal', ['KeyY']], ['KeyX', 'Shove somebody away. In the water: give up', ['KeyX']],
  ]],
  ['Fighting', [['Kill', 'Kill, up close', ['KeyV']], ['GunAim', 'Hold: draw and aim', ['Mouse2', 'KeyG']], ['GunFire', 'Punch. Hold: a heavy one. While aiming: fire', ['Mouse0']], ['Guard', 'Hold: put your fists up', ['KeyR', 'Mouse3']]]],
  ['The screen', [
    ['KeyJ', 'Notes', ['KeyJ']], ['KeyM', 'Deck plan', ['KeyM']], ['KeyV', 'Mute', ['KeyN']], ['KeyH', 'Hide the screen', ['KeyH']],
    ['Enter', 'Step aboard, from the menu', ['Enter']], ['Escape', 'This menu, or go back', ['Escape']],
  ]],
];
export const ACTIONS = new Map(GROUPS.flatMap(([, list]) => list.map(([id, what, keys]) => [id, { id, what, first: [keys[0] || '', keys[1] || ''] }])));
/** The browser keeps these for itself: Ctrl and W would close the game. */
const KEPT = /^(Control|Meta|OS)|^F(5|11|12)$/;
const NAMES = { Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', AltLeft: 'Alt', AltRight: 'Right Alt', Escape: 'Esc', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5',
  Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', CapsLock: 'Caps Lock', PageUp: 'Page Up', PageDown: 'Page Down' };

const fresh = () => ({ binds: Object.fromEntries([...ACTIONS].map(([id, a]) => [id, [...a.first]])), invertY: false, invertX: false, look: 1 });
export const prefs = fresh();
let table = new Map(), layout = null, asking = null, plain = true;
const changed = new Set(), held = new Map();
export const onChange = (f) => { changed.add(f); };

(function load() {
  let o; try { o = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch { /* start with the usual keys */ }
  if (!o || typeof o !== 'object') return;
  prefs.invertY = o.invertY === true; prefs.invertX = o.invertX === true; if (o.look >= 0.2 && o.look <= 3) prefs.look = +o.look;
  if (o.binds && !o.binds.Kill && o.binds.KeyV?.[0] === 'KeyV' && !Object.values(o.binds).flat().includes('KeyN')) o.binds.KeyV = ['KeyN', o.binds.KeyV[1] || ''];   // the sound moved to N when V became the knife
  for (const id of ACTIONS.keys()) { const b = o.binds?.[id]; if (!b) { const taken = Object.values(o.binds || {}).flat(); prefs.binds[id] = prefs.binds[id].map((k) => (taken.includes(k) ? '' : k)); }   // a new action never takes a key you had given to something else
    if (Array.isArray(b)) prefs.binds[id] = [0, 1].map((i) => (typeof b[i] === 'string' && !KEPT.test(b[i]) ? b[i].slice(0, 24) : '')); }
})();

export const nameOf = (code) => {
  if (!code) return '';
  if (NAMES[code]) return NAMES[code];
  const k = /^Key|^Digit|^Intl/.test(code) && layout?.get(code); if (k) return k.toUpperCase();
  return code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Pad ').replace(/([a-z])([A-Z])/g, '$1 $2');
};
/** What to press for this action, in words. */
export const keyFor = (id) => { const b = prefs.binds[id]; return b ? nameOf(b[0] || b[1]) || 'no key' : id; };

function build() {
  table = new Map(); for (const [id, a] of ACTIONS) for (const k of a.first) if (k) table.set(k, '');      // a key that has lost its job does nothing
  for (const [id, b] of Object.entries(prefs.binds)) for (const k of b) if (k) table.set(k, id);
  table.set('Escape', 'Escape');                                                                            // there is always a way to this menu
  for (const k of ['ControlLeft', 'ControlRight']) table.set(k, '');
  plain = Object.keys(prefs.binds).every((id) => (TOKEN[keyFor(id)] || '') === id || !SHOWN.has(id));
}
export function save() { try { localStorage.setItem(STORE, JSON.stringify(prefs)); } catch { /* private window */ } build(); again(); for (const f of changed) f(); }
export function reset() { Object.assign(prefs, fresh()); save(); }
/** Give an action a key. Whoever had that key takes the old one, so nothing is left without. Returns who that was. */
export function bind(id, slot, code) {
  const old = prefs.binds[id][slot]; let other = null;
  for (const [o, b] of Object.entries(prefs.binds)) for (const i of [0, 1]) if (b[i] === code && code && !(o === id && i === slot)) { b[i] = old; if (o !== id) other = o; }
  prefs.binds[id][slot] = code; save(); return other;
}
/** The next key or button pressed goes to f (null: they thought better of it). */
export function ask(f) { asking?.(null); asking = f; }

const writing = (e) => { const t = e.target; return t?.tagName === 'TEXTAREA' || t?.isContentEditable || t?.tagName === 'INPUT' && !/^(range|checkbox|button)$/.test(t.type); };
function heard(e) {
  if (!e.isTrusted) return;                       // the game talking to itself, in actions already
  const code = e.code, down = e.type === 'keydown';
  if (asking) {
    e.preventDefault(); e.stopImmediatePropagation(); if (!down || e.repeat) return; const f = asking;
    if (KEPT.test(code)) { f(null, nameOf(code).replace(/ (Left|Right)$/, '') + ' belongs to the browser'); return; }
    asking = null; f(code === 'Escape' ? null : code === 'Delete' || code === 'Backspace' ? '' : code); return;
  }
  if (writing(e)) return;
  if (e.ctrlKey && down && !/^Control/.test(code) || e.metaKey) return void e.stopImmediatePropagation();   // a shortcut of the browser's, not a move
  let id = held.get(code);
  if (down && id === undefined) { id = table.has(code) ? table.get(code) : code; held.set(code, id); }
  if (!down) { if (id === undefined) id = table.has(code) ? table.get(code) : code; held.delete(code); }
  if (id !== code && table.has(code) && !e.target?.closest?.('button,select,input,a')) e.preventDefault();
  if (id !== code) Object.defineProperty(e, 'code', { value: id || 'None' });
}
function mouse(e) {
  const code = 'Mouse' + e.button, down = e.type === 'mousedown';
  if (asking && down) { e.preventDefault(); e.stopImmediatePropagation(); const f = asking; asking = null; swallow = true; f(code); return; }
  if (down) { if (!document.pointerLockElement || !table.get(code)) return; held.set(code, table.get(code)); if (e.button > 1) e.preventDefault(); }
  const id = held.get(code); if (!id) return; if (!down) held.delete(code);
  window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: id, bubbles: true, cancelable: true }));
}
let swallow = false;
window.addEventListener('keydown', heard, true); window.addEventListener('keyup', heard, true);
window.addEventListener('mousedown', mouse, true); window.addEventListener('mouseup', mouse, true);
for (const k of ['click', 'auxclick', 'contextmenu']) window.addEventListener(k, (e) => { if (swallow) { e.preventDefault(); e.stopImmediatePropagation(); setTimeout(() => { swallow = false; }, 0); } }, true);
window.addEventListener('blur', () => { for (const [code, id] of held) if (code.startsWith('Mouse')) window.dispatchEvent(new KeyboardEvent('keyup', { code: id })); held.clear(); });

// ---------------------------------------------------------------- what is written on the screen
const TOKEN = { Space: 'Space', SPACE: 'Space', Shift: 'ShiftLeft', Alt: 'AltLeft', Esc: 'Escape', Enter: 'Enter', 1: 'Digit1', 2: 'Digit2', 3: 'Digit3' };
for (const id of ACTIONS.keys()) if (id.startsWith('Key')) TOKEN[id.slice(3)] = id;
TOKEN.V = 'Kill'; TOKEN.N = 'KeyV';   // the knife has V, and the sound has N
const SHOWN = new Set(Object.values(TOKEN)), T = "(Space|SPACE|Shift|Alt|Esc|Enter|[A-Z](?![A-Za-z'’]))";
const PROSE = new RegExp("\\b([Hh]old|HOLD|[Tt]ap|TAP|[Pp]ress|PRESS)(\\s+)" + T + "(?:( and | or | ?/ ?)" + T + ")?", 'g'), RAW = new RegExp("(^|\\s{2,}|· )" + T + "(?=\\s{2,})", 'g'), TO = new RegExp("(^|[ (])" + T + "(?= to [a-z])", 'g'), BOX = new RegExp('([(\\[])' + T + '(?=[)\\]])', 'g'), CAP = new RegExp('^((?:Hold |Tap )?)(' + T.slice(1, -1) + '|[123])$');
const put = (t) => (TOKEN[t] ? keyFor(TOKEN[t]) : t);
/** Words for the screen, written with the usual keys, with yours put in. */
export const say = (s) => (plain || !s ? s : s.replace(PROSE, (m, v, gap, a, and, b) => v + gap + put(a) + (and ? and + put(b) : '')).replace(RAW, (m, p, a) => p + put(a)).replace(BOX, (m, p, a) => p + put(a)).replace(TO, (m, p, a) => p + put(a)));
const done = new WeakMap();
function fix(node) {
  const p = node.parentElement; if (!p || p.closest('script,style,[data-keys]')) return;
  const was = done.get(node), raw = was && node.data === was.out ? was.raw : node.data; if (!raw || !raw.trim()) return;
  const cap = (p.tagName === 'KBD' || p.tagName === 'B' && p.closest('#tools')) && CAP.test(raw), out = cap ? raw.replace(CAP, (m, h, t) => h + put(t)) : say(raw);
  if (out !== raw || was) done.set(node, { raw, out }); if (node.data !== out) node.data = out;
}
const sweep = (root) => { if (root.nodeType === 3) return fix(root); if (root.nodeType !== 1) return; const w = document.createTreeWalker(root, 4); while (w.nextNode()) fix(w.currentNode); };
let dressed = false;
function again() { if (plain && !dressed) return; dressed = true; if (document.body) sweep(document.body); }
new MutationObserver((list) => { if (plain) return; for (const m of list) if (m.type === 'characterData') fix(m.target); else for (const n of m.addedNodes) sweep(n); }).observe(document.documentElement, { subtree: true, childList: true, characterData: true });

build(); again();
navigator.keyboard?.getLayoutMap?.().then((m) => { layout = m; build(); again(); for (const f of changed) f(); }).catch(() => { /* the letters on an English keyboard */ });
