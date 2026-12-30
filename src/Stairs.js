// Borrowed Time · WHERE THE STAIRS ARE. One set of marks for the corner map (LitHud.js) and the deck plan (Panels.js):
// a flight is drawn as treads, with a red tag "▲ B" where it starts up and a blue tag "▼ D" where it goes down.
// Grey treads are the crew's stairs. The corner map also points at the nearest way up and down when neither is in view.
import { FLOORS } from './Place.js?v=20261223-wheel1';
const INK = '#3a3222', UP = '#8a2a1b', DOWN = '#1f3350', PALE = '#fff6da';
const cache = new WeakMap();

/** Every end of a flight on a deck: { x, z, up, to, crew, st }. */
export function stairsOn(ship, deck) {
  let all = cache.get(ship.data.stairs); if (!all) { cache.set(ship.data.stairs, all = {});
    for (const st of ship.data.stairs) { const crew = !(st.roles || ['any']).includes('any'), e = (d, p, up, to) => (all[d] ||= []).push({ x: p[0], z: p[2], up, to, crew, st }); e(st.from_deck, st.bottom, true, st.to_deck); e(st.to_deck, st.top, false, st.from_deck); } }
  return all[deck] || [];
}
/** The lift's door on a deck, or null. */
export const liftOn = (ship, deck) => { const m = (ship.data.markers || []).find((q) => q.kind === 'lift_board' && q.deck === deck); return m ? { x: m.pos[0], z: m.pos[2] } : null; };

/** The treads, in the ship's own metres: `at(x, z)` gives the canvas point, `k` is pixels to the metre. */
export function treads(c, ship, deck, at, k) {
  const done = new Set();
  for (const e of stairsOn(ship, deck)) {
    const { bottom: b, top: t, width } = e.st, w = (width || 2) / 2, id = b[0] + ':' + Math.min(b[2], t[2]); if (done.has(id)) continue; done.add(id);
    const z0 = Math.min(b[2], t[2]), z1 = Math.max(b[2], t[2]), box = [[b[0] - w, z0], [b[0] + w, z0], [b[0] + w, z1], [b[0] - w, z1]];
    c.beginPath(); box.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...at(...p))); c.closePath(); c.fillStyle = e.crew ? '#a79c79' : '#f6edcd'; c.fill(); c.strokeStyle = INK; c.lineWidth = .2 * k; c.stroke();
    c.lineWidth = .09 * k; for (let z = z0 + .5; z < z1 - .2; z += .5) { c.beginPath(); c.moveTo(...at(b[0] - w, z)); c.lineTo(...at(b[0] + w, z)); c.stroke(); }
  }
}
/** A tag, always upright: an arrow and the deck it takes you to. */
const drawn = new Map();
export function tag(c, X, Y, e, size, font, more = '') {
  // Drawn once and kept: setting out the same few words fifteen times a second was a tenth of a slow computer's evening.
  const key = [e.up, e.to, e.crew, size, more].join(); let k = drawn.get(key);
  if (!k) {
    const p = document.createElement('canvas'), q = p.getContext('2d'); p.width = 8; p.height = 8; q.font = '700 ' + size + 'px ' + font;
    p.width = Math.ceil(q.measureText('▲ ' + (FLOORS[e.to]?.[0] || e.to) + more).width + size * 1.6); p.height = Math.ceil(size * 2.2);
    k = { p, w: ink(q, p.width / 2, p.height / 2, e, size, font, more) }; if (document.fonts?.status !== 'loading') drawn.set(key, k);
  }
  c.drawImage(k.p, X - k.p.width / 2, Y - k.p.height / 2); return k.w;
}
function ink(c, X, Y, e, size, font, more) {
  const text = (e.up ? '▲ ' : '▼ ') + (FLOORS[e.to]?.[0] || e.to) + more; c.font = '700 ' + size + 'px ' + font; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(text).width + size * .8, h = size * 1.5; c.beginPath(); c.roundRect(X - w / 2, Y - h / 2, w, h, size * .35); c.fillStyle = e.up ? UP : DOWN; c.fill(); c.lineWidth = size * .11; c.strokeStyle = PALE; c.stroke(); c.fillStyle = PALE; c.fillText(text, X, Y + size * .06);
  return w;
}
export function liftTag(c, X, Y, size, font) { return stamp(c, X, Y, 'lift' + size, size * 5, size * 2.2, (q, x, y) => liftInk(q, x, y, size, font)); }
/** Words on the corner map are set once and kept. Choosing a typeface makes the browser go over the whole page again. */
export function stamp(c, X, Y, key, w, h, ink) {
  let p = drawn.get(key); if (!p) { p = document.createElement('canvas'); p.width = Math.ceil(w); p.height = Math.ceil(h); ink(p.getContext('2d'), p.width / 2, p.height / 2); if (document.fonts?.status !== 'loading') drawn.set(key, p); }
  c.drawImage(p, X - p.width / 2, Y - p.height / 2);
}
function liftInk(c, X, Y, size, font) { c.font = '700 ' + size + 'px ' + font; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText('LIFT').width + size * .8, h = size * 1.5; c.beginPath(); c.roundRect(X - w / 2, Y - h / 2, w, h, size * .35); c.fillStyle = PALE; c.fill(); c.lineWidth = size * .11; c.strokeStyle = INK; c.stroke(); c.fillStyle = INK; c.fillText('LIFT', X, Y + size * .06); }

/** The nearest way up and the nearest way down, for somebody who is not crew if there is a choice. */
export function nearest(ship, deck, p) {
  const best = {}; for (const e of stairsOn(ship, deck)) { const d = Math.hypot(e.x - p.x, e.z - p.z), s = d + (e.crew ? 14 : 0), k = e.up ? 'up' : 'down'; if (!best[k] || s < best[k].s) best[k] = { ...e, d, s }; }
  return [best.up, best.down].filter(Boolean);
}
