// Borrowed Time · THE TOP OF THE ROOM. When the last player is off the ship: who got out with the most money, who held the most at any
// one moment, and who killed the most people. Then everybody, in order. Shown in the results, or on its own to somebody who left early.
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const money = (n) => '$' + Math.round(n).toLocaleString('en-US'), num = (n) => Math.max(0, Math.round(+n || 0));
import { FAIR } from './Place.js?v=20261223-wheel1';
const ONE = FAIR ? ['visitor', 'visitors'] : ['passenger', 'passengers'];
const HOW = { escaped: 'Escaped', caught: 'Caught', sunk: FAIR ? 'Left behind in the fire' : 'Went down with the ship', killed: 'Killed', left: 'Left' };
const ICON = {
  out: '<path d="M4 15.5c5 3.6 19 3.6 24 0l-2.6 6.3c-4 2.6-14.8 2.6-18.8 0zM16 4v10M16 5l7 6.500h-7" />',
  held: '<path d="M11.5 9h9l-1.5 3.500c4.5 2 6.5 5.5 6.5 9 0 4-3.5 5.5-9.5 5.500S6.5 25.5 6.5 21.500c0-3.5 2-7 6.5-9zM11.5 9 9.5 5h13l-2 4"/>',
  kills: '<path d="M22 4 25 7 13 21l-4-1-1-4zM9 20l-4.5 6.500M6.5 15.500l8 8"/>',
};
document.head.append(el('style', { id: 'room-style', textContent: `
.bt-top{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 12px;padding:0;list-style:none}
.bt-top li{display:grid;justify-items:center;align-content:start;gap:3px;padding:12px 8px 11px;text-align:center;border:1px solid rgba(222,190,122,.45);border-radius:9px;background:linear-gradient(180deg,rgba(222,190,122,.15),rgba(222,190,122,.03));color:#f3ead6;animation:btTop .5s both}
.bt-top li:nth-child(2){animation-delay:.25s}.bt-top li:nth-child(3){animation-delay:.5s}.bt-top li.me{border-color:#ffe2a6;box-shadow:0 0 0 1px #ffe2a6 inset}
.bt-top svg{width:30px;height:30px;fill:none;stroke:#e5c98d;stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round}
.bt-top small{font-size:12px;line-height:1.25;color:#d9ccac;min-height:2.500em;display:grid;place-items:center}.bt-top b{font-size:16px;line-height:1.2;color:#fff;overflow-wrap:anywhere}.bt-top strong{font-size:19px;color:#ffe2a6}
.bt-top span{font-size:12px;color:#d9ccac}
.bt-room{width:100%;border-collapse:collapse;margin:0 0 14px;font-size:14px;color:#e6e0d2}.bt-room th{font-weight:600;font-size:12px;color:#d9ccac;text-align:right;padding:4px 6px}.bt-room td{padding:7px 6px;text-align:right;border-top:1px solid rgba(222,190,122,.2);white-space:nowrap}
.bt-room :is(th,td):first-child{text-align:left;white-space:normal}.bt-room td small{display:block;color:#bfb497;font-size:12px}.bt-room tr.me td{color:#ffe2a6}
#btRoom{position:fixed;inset:0;z-index:2147483640;display:grid;place-items:center;background:rgba(5,8,10,.72)}#btRoom section{width:min(560px,94vw);max-height:94vh;overflow:auto;box-sizing:border-box;padding:22px 24px;border-radius:14px;border:1px solid rgba(222,190,122,.4);background:rgba(13,19,23,.96);font-family:"Segoe UI",system-ui,sans-serif}#btRoom h2{margin:0 0 12px;font:600 26px/1.15 "Segoe UI Variable Display","Segoe UI",sans-serif;color:#ffe2a6}
#lsPayout:has(.bt-top) .ls-payout-card{width:min(560px,94vw)}
@keyframes btTop{from{transform:translateY(8px)}}@media(prefers-reduced-motion:reduce){.bt-top li{animation:none}}@media(max-width:460px){.bt-top{grid-template-columns:1fr}.bt-top small{min-height:0}}` }));

/** One line for each player from what the ship was told: { seat, name, how, haul, most, kills, guests, boat, by }. */
export function lines(seats, names = null, deaths = []) {
  const all = names ? [...names].map(([seat, name]) => ({ seat, name })) : seats.map((s) => ({ seat: s.seat, name: s.name }));
  return all.map(({ seat, name }) => {
    const s = seats?.find((q) => q.seat === seat), r = s?.res, seen = deaths.filter(([by, who]) => by === seat && who !== seat).length;
    return { seat, name, on: !!s && !r, how: r?.how || (s ? null : 'left'), haul: r?.how === 'escaped' ? num(r.haul) : 0, most: Math.max(num(r?.most), num(r?.haul))   /* what you are paid for getting out counts as held */, kills: Math.max(num(r?.k), seen), guests: num(r?.g), boat: r?.boat, by: r?.by };
  });
}
/** The three prizes. A draw is shared. Nobody wins with nothing. */
export function prizes(rows) {
  const best = (f) => { const top = Math.max(0, ...rows.map(f)); return top > 0 ? { top, who: rows.filter((o) => f(o) === top) } : { top: 0, who: [] }; };
  return { out: best((o) => o.haul), held: best((o) => o.most), kills: best((o) => o.kills) };   // players only: a passenger never saw you coming
}
const people = (n, one, many) => (n ? n + ' ' + (n > 1 ? many : one) : '');
export function board(rows, me) {
  const P = prizes(rows), name = (w) => (w.length ? w.map((o) => o.name).join(' and ') : 'Nobody');
  const card = (k, title, what, more = '') => { const li = el('li', { className: P[k].who.some((o) => o.seat === me) ? 'me' : '', innerHTML: '<svg viewBox="0 0 32 32" aria-hidden="true">' + ICON[k] + '</svg>' }); li.append(el('small', { textContent: title }), el('b', { textContent: name(P[k].who) }), el('strong', { textContent: what })); if (more) li.append(el('span', { textContent: more })); return li; };
  const k = P.kills.who.length === 1 ? P.kills.who[0] : null, top = el('ol', { className: 'bt-top', ariaLabel: 'The top of the room' },
    card('out', 'Got out with the most money', money(P.out.top)), card('held', 'Had the most money at any time', money(P.held.top)), card('kills', 'Killed the most players', String(P.kills.top), k ? [people(k.kills, 'player', 'players'), people(k.guests, ...ONE)].filter(Boolean).join(', ') : ''));
  const who = new Map(rows.map((o) => [o.seat, o.name])), body = el('tbody');
  for (const o of [...rows].sort((a, b) => b.haul - a.haul || b.most - a.most || b.kills - a.kills)) {
    const how = o.how === 'escaped' ? 'Escaped' + (o.boat ? (FAIR ? ' by ' : ' in ') + o.boat : '') : o.how === 'killed' && who.get(o.by) ? 'Killed by ' + who.get(o.by) : HOW[o.how] || (FAIR ? 'Still at the Fair' : 'Still aboard');
    body.append(el('tr', { className: o.seat === me ? 'me' : '' }, el('td', {}, o.name + (o.seat === me ? ' (you)' : ''), el('small', { textContent: how })), el('td', { textContent: money(o.haul) }), el('td', { textContent: money(o.most) }), el('td', {}, String(o.kills), ...(o.guests ? [el('small', { textContent: '+ ' + people(o.guests, ...ONE) })] : []))));
  }
  return [top, el('table', { className: 'bt-room' }, el('thead', {}, el('tr', {}, el('th', { textContent: 'Player' }), el('th', { textContent: 'Got out with' }), el('th', { textContent: 'Most held' }), el('th', { textContent: 'Players killed' }))), body)];
}
/** For somebody who had already gone back to the lobby. */
export function showRoom(seats, me) {
  const rows = lines(seats || []); if (rows.length < 2 || !rows.some((o) => o.how)) return; document.getElementById('btRoom')?.remove();
  const go = el('button', { className: 'ls-primary-btn', textContent: 'Back to the lobby' }), box = el('div', { id: 'btRoom', role: 'dialog', ariaLabel: 'The top of the room' }, el('section', {}, el('h2', { textContent: 'The top of the room' }), ...board(rows, me), go));
  go.style.width = '100%'; go.onclick = () => box.remove(); document.body.append(box); go.focus();
  const P = prizes(rows), has = (k) => P[k].who.some((o) => o.seat === me); return { out: has('out'), held: has('held'), kills: has('kills') };
}
