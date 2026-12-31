// Borrowed Time · THE OPENING: a short silent film, taken inside the game, that says why it is called that. It plays while the ship loads.
// The first time, you see it to the end unless you skip it. After that it gives way as soon as the ship is ready.
// Going back into a match that is still on never waits for it. "Watch the opening" on the first screen plays it again.
const KEY = 'bt.opening', el = document.getElementById('bootOverlay'), film = document.getElementById('btFilm'), skip = document.getElementById('btSkip'), bar = document.querySelector('#btLoad i'), say = document.getElementById('bootStatus');
// At the World's Fair the film would be about the wrong night. A picture of the grounds and three lines stand there instead, while it loads.
const fair = new URLSearchParams(location.search).get('place') === 'fair';
if (fair) {
  film.removeAttribute('autoplay'); film.removeAttribute('src'); film.load(); film.poster = './assets/film/fair.jpg'; film.className = 'dim';
  const p = document.getElementById('btFilmSays'); p.className = 'boot-tale'; p.replaceChildren(...['Chicago, 1893. The World’s Fair, after dark.', 'You are a thief from 2074, and everybody here is carrying something.', 'At 8:11 a fire starts. Be on the last ride out.'].map((t) => Object.assign(document.createElement('span'), { textContent: t })));
  if (say) say.textContent = 'Getting the Fair ready';
}
const get = (s, k) => { try { return s.getItem(k); } catch { return null; } };
const seen = !!get(localStorage, KEY), back = !!(get(sessionStorage, 'bt.match.go') || get(sessionStorage, 'bt.match.mine') || get(sessionStorage, 'bt.match.seat')), still = fair || matchMedia('(prefers-reduced-motion:reduce)').matches;
let ready = false, open = true, again = false;
const playing = () => film && !film.error && film.readyState > 1 && !film.ended;
function close() {
  if (!open || !ready) return; open = false; if (!fair && !back) try { localStorage.setItem(KEY, '1'); } catch { /* private window */ }
  el.classList.add('gone'); setTimeout(() => { if (!open) { el.hidden = true; film.pause(); if (again) document.getElementById('btAgain')?.focus(); } }, 450);
}
if (still || back) { film.removeAttribute('autoplay'); film.pause(); } else film.play?.().catch(() => {});
film.addEventListener('ended', close);
skip.addEventListener('click', close);
addEventListener('keydown', (e) => { if (!open) return; if (['Escape', 'Enter', 'Space', 'KeyE'].includes(e.code)) { if (!e.repeat) close(); e.preventDefault(); } if (e.code !== 'Tab') e.stopImmediatePropagation(); }, true);
window.__opening = {
  /** How far the loading has got, 0 to 1. */
  step(k, text) { if (bar) bar.style.transform = `scaleX(${k})`; if (text && say) say.textContent = fair ? { 'Getting the ship ready': 'Getting the Fair ready', 'Lighting the decks': 'Lighting the lamps', 'Letting the passengers on': 'Opening the gates' }[text] || text : text; },
  ready() {
    ready = true; el.classList.add('ready'); if (still || back || seen || !playing()) return close();
    skip.hidden = false; const t = setInterval(() => { if (!open) return clearInterval(t); if (film.error || film.paused && !film.ended) { film.play?.().catch(close); } }, 1000);
  },
  /** A match is setting out: nobody plays behind a film. */
  done() { ready = true; close(); },
  failed(text) { el.classList.remove('ready'); film.pause(); if (say) say.textContent = text; },
  play() { again = open = true; el.hidden = false; el.classList.remove('gone'); skip.hidden = false; skip.focus(); film.load(); film.play?.().catch(close); },
};
