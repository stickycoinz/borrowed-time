// Borrowed Time · WHAT YOU ARE GOOD AT: nine skills in three lines, bought in order with points from voyages you finish.
// Kept small on purpose. A new player and an old one can still kill, rob and outrun each other.
const LINES = [
  ['Thief', [
    ['steady', 'Steady hands', 'The safe part of the ring is wider on people who watch their pockets, other players included.', 1],
    ['light', 'Light touch', 'Another player feels your hand later, and takes six seconds longer to miss the money.', 2],
    ['deep', 'Deep pockets', 'Take nearly a third of what another player carries, not a fifth.', 3]]],
  ['Killer', [
    ['third', 'A third dose', 'Go aboard with three doses of poison, not two.', 1],
    ['slow', 'Slow to taste', 'The player you poison feels it four seconds later. You get a longer start.', 2],
    ['spare', 'One in the sleeve', 'One extra shot in whichever gun you carry.', 3]]],
  ['Survivor', [
    ['stomach', 'Strong stomach', 'Poison takes ten seconds longer to kill you.', 1],
    ['slippery', 'Slippery', 'Whoever grabs you pulls a quarter less hard.', 2],
    ['eyes', 'Eyes in your back', 'When another player goes for your pocket, you see which one it is.', 3]]],
];
export const SKILLS = LINES.flatMap(([line, all]) => all.map(([id, name, what, cost], i) => ({ id, name, what, cost, line, after: i ? all[i - 1][0] : null })));
const CSS = `.bt-powers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px 12px;margin:0 0 20px}.bt-powers button{box-sizing:border-box;display:grid;grid-template-columns:34px 1fr;gap:2px 10px;align-content:start;padding:9px 11px;text-align:left;border-radius:8px;border:1px solid rgba(222,190,122,.3);background:rgba(13,19,23,.55);color:#e6e0d2;font:500 13px/1.35 "Segoe UI",system-ui,sans-serif;cursor:pointer}.bt-powers svg{grid-row:1/3;width:32px;height:32px;fill:none;stroke:#e5c98d;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}.bt-powers b{display:flex;justify-content:space-between;gap:8px;font-size:14px;color:#fff}.bt-powers i{font-style:normal;white-space:nowrap;color:#ffe2a6}.bt-powers button:hover{background:rgba(222,190,122,.14);border-color:#f0d79b}.bt-powers .own{border-color:#e5c98d;background:rgba(222,190,122,.17);cursor:default}.bt-powers button:focus-visible{outline:2px solid #ffe9b4;outline-offset:2px}.bt-pts.bt-sk{margin-bottom:4px}@media(max-width:620px){.bt-powers{grid-template-columns:1fr}}
.bt-tree{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 12px;text-align:left}.bt-tree h4{margin:0 0 4px;font:600 16px/1.3 Georgia,serif;color:#fff}
.bt-tree ol{list-style:none;margin:0;padding:0;display:grid;gap:14px;align-content:start}.bt-tree li{position:relative;border:0!important;background:none!important;padding:0!important;display:block!important}.bt-tree li+li::before{content:"";position:absolute;left:50%;top:-14px;height:14px;width:1px;background:rgba(222,190,122,.45)}
.bt-tree li button{box-sizing:border-box;width:100%;min-height:104px;height:100%;padding:9px 11px;text-align:left;border-radius:8px;border:1px solid rgba(222,190,122,.3);background:rgba(13,19,23,.55);color:#e6e0d2;font:500 13px/1.35 "Segoe UI",system-ui,sans-serif;cursor:pointer}
.bt-tree li button b{display:flex;justify-content:space-between;gap:8px;margin-bottom:3px;font-size:14px;color:#fff}.bt-tree li button i{font-style:normal;white-space:nowrap;color:#e5c98d}
.bt-tree li button:hover:not(:disabled){background:rgba(222,190,122,.14);border-color:#f0d79b}.bt-tree li button:disabled{cursor:default;opacity:.62}.bt-tree li.own button{opacity:1;border-color:#e5c98d;background:rgba(222,190,122,.17)}.bt-tree button:focus-visible{outline:2px solid #ffe9b4;outline-offset:2px}
.bt-pts{display:flex;justify-content:space-between;align-items:center;gap:14px;margin:0 0 12px;font:500 14px/1.4 "Segoe UI",system-ui,sans-serif;color:#e6e0d2}.bt-pts b{color:#ffe2a6}.bt-pts button{flex:none;padding:6px 11px;border-radius:7px;border:1px solid rgba(222,190,122,.35);background:none;color:#e6e0d2;font:inherit;font-size:13px;cursor:pointer}.bt-pts button:disabled{opacity:.45;cursor:default}
@media(max-width:620px){.bt-tree{grid-template-columns:1fr}.bt-tree li button{min-height:0}}`;

import { choose } from './Powers.js?v=20261223-wheel1';
import { ICON } from './Tools.js?v=20261223-wheel1';
export class Skills {
  constructor(L) { this.L = L; document.head.append(Object.assign(document.createElement('style'), { textContent: CSS })); }
  get p() { return this.L.profile; }
  get own() { return this.p.skills ||= []; }
  /** One to begin with, one for every voyage seen through to its end, and one more for every escape. */
  get earned() { return 1 + (this.p.runs || 0) + (this.p.stats?.escapes || 0); }
  get points() { return this.earned - SKILLS.reduce((k, s) => k + (this.own.includes(s.id) ? s.cost : 0), 0); }
  has(id) { return this.own.includes(id); }
  why(s) { return this.has(s.id) ? 'Yours' : s.after && !this.has(s.after) ? 'Locked' : ''; }
  buy(id) { const s = SKILLS.find((q) => q.id === id); if (!s || this.why(s) || this.points < s.cost) return false; this.own.push(id); this.L._saveProfile(); return true; }
  forget() { this.p.skills = []; this.L._saveProfile(); }
  /** The tree, drawn into box: the Skills page of the menu, and the lobby. */
  render(box) {
    const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; }, n = this.points;
    const again = (id) => { this.render(box); (box.querySelector(`[data-skill="${id}"]:not(:disabled)`) || box.querySelector('.bt-tree button:not(:disabled)') || box.querySelector('.bt-pts button'))?.focus(); };
    const left = SKILLS.length > this.own.length, head = el('div', { className: 'bt-pts' }, el('span', {}, el('b', { textContent: n + (n === 1 ? ' point' : ' points') + ' to spend' }), left ? ' · One for each voyage you finish, one more if you escape.' : ' · You have learned everything.'),
      Object.assign(el('button', { type: 'button', textContent: 'Start over', title: 'Get every point back', disabled: !this.own.length }), { onclick: () => { this.forget(); again(''); } }));
    const tree = el('div', { className: 'bt-tree' });
    for (const [line, all] of LINES) tree.append(el('div', {}, el('h4', { textContent: line }), el('ol', {}, ...all.map(([id]) => {
      const s = SKILLS.find((q) => q.id === id), why = this.why(s), b = el('button', { type: 'button', disabled: !!why || n < s.cost }, el('b', {}, s.name, el('i', { textContent: why || s.cost + (s.cost > 1 ? ' points' : ' point') })), s.what);
      b.dataset.skill = id; b.onclick = () => { if (this.buy(id)) { this.L.audio?.unlock?.(); this.L.audio?.playLeadTriggered?.(); again(id); } }; return el('li', { className: this.has(id) ? 'own' : '' }, b);
    }))));
    box.replaceChildren(head, tree); choose(this.L, box, ICON);
  }
}
/** What an old or damaged save holds: only real skills, each after the one before it. */
export function savedSkills(a) { const out = []; for (const s of SKILLS) if (Array.isArray(a) && a.includes(s.id) && (!s.after || out.includes(s.after))) out.push(s.id); return out; }
