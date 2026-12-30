import { detail } from './FarBody.js?v=20261223-wheel1';
import { ranks } from './CrowdPerf.js?v=20261223-wheel1';

/**
 * How hard the game may work a computer. One choice of picture, a limit on frames, and it all takes effect at once.
 * No level hides a guest, a player or anything you could take cover behind: a slow computer sees the same evening.
 */
const KEY = 'bt.graphics';
// px: the most pixels drawn, however big the screen. far: metres at which people get their light body (FarBody.js).
const LEVELS = {
  low: { fx: 1, shadows: false, px: 1.0e6, dpr: 1, map: 1024, far: 7, shadowFull: 4, shadowFar: 9, full: 6, mid: 16 },
  medium: { fx: 2, shadows: true, px: 2.1e6, dpr: 1, map: 1024, far: 8, shadowFull: 4, shadowFar: 10, full: 9, mid: 20 },
  high: { fx: 3, shadows: true, px: 5.0e6, dpr: 1.5, map: 2048, far: 10, shadowFull: 6, shadowFar: 15, full: 12, mid: 24 },
};
const BELOW = { high: 'medium', medium: 'low' }, SAY = { auto: 'Automatic', low: 'Low', medium: 'Medium', high: 'High' };
const REST = 30;   // menus, pauses and another window in front

const ROWS = [
  ['level', 'Picture', [['auto', 'Automatic'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]],
  ['cap', 'Frames a second', [[30, '30'], [60, '60'], [120, '120'], [0, 'No limit']]],
  ['sharp', 'Sharpness', [[0.6, '60%'], [0.8, '80%'], [1, '100%']]],
  ['shadows', 'Shadows', [[true, 'On'], [false, 'Off']]],
  ['meter', 'Show frame rate', [[true, 'On'], [false, 'Off']]],
];
const WHY = {
  level: { auto: 'Starts at what suits your computer and steps down if it struggles.', low: 'Coolest and quietest. No shadows, softer picture.', medium: 'Shadows, at up to 1080p sharpness.', high: 'Everything on. For a good graphics card.' },
  cap: { 30: 'Coolest. Good on a laptop battery.', 60: 'Smooth, without wasted heat.', 120: 'For fast screens. Runs hotter.', 0: 'As many as your screen can show. Runs hottest.' },
};

export class Graphics {
  constructor({ renderer, fx, lighting }) {
    Object.assign(this, { renderer, fx, lighting, fixed: fx.locked, casting: lighting.shadowsEnabled, running: false, away: false, drew: 0, gaps: [], was: 0, hz: 1000 / 60, slow: 0, warm: 0, next: 0, panels: [], shown: 0, since: 0, rate: 0 });
    this.set = { level: 'auto', auto: null, cap: 60, sharp: 1, shadows: null, meter: false };
    try { const s = JSON.parse(localStorage.getItem(KEY)) || {}; for (const k in this.set) if (s[k] !== undefined) this.set[k] = s[k]; } catch { /* private window */ }
    if (!SAY[this.set.level]) this.set.level = 'auto'; if (!LEVELS[this.set.auto]) this.set.auto = this.guess();
    if (![0, 30, 60, 120].includes(this.set.cap)) this.set.cap = 60; if (!(this.set.sharp >= 0.5 && this.set.sharp <= 1)) this.set.sharp = 1;
    addEventListener('blur', () => { this.away = true; }); for (const e of ['focus', 'pointerdown', 'keydown']) addEventListener(e, () => { this.away = false; }, true);
    this.apply();
  }

  /** A first guess from the graphics chip's name: built-in ones start in the middle. */
  guess() {
    const gl = this.renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), n = String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    if (/swiftshader|llvmpipe|basic render|software/i.test(n)) return 'low';
    return /intel(?!.*arc)|radeon\(tm\) (?:rx )?(?:vega|graphics)|radeon graphics|mali|adreno|powervr|apple/i.test(n) ? 'medium' : 'high';
  }

  get name() { return this.set.level === 'auto' ? this.set.auto : this.set.level; }
  get level() { return LEVELS[this.name]; }
  get shadows() { return this.set.shadows ?? this.level.shadows; }

  apply() {
    const L = this.level; this.slow = this.warm = 0;
    if (!this.fixed) {
      this.fx.quality = L.fx;
      const sh = this.lighting.moonLight.shadow;
      if (sh.mapSize.x !== L.map) { sh.mapSize.set(L.map, L.map); sh.map?.dispose(); sh.map = null; }
      this.shade(this.shadows, sh);
    }
    Object.assign(detail, { far: L.far, shadowFull: L.shadowFull, shadowFar: L.shadowFar }); Object.assign(ranks, { full: L.full, mid: L.mid });
    this.fit(); this.draw();
  }

  /**
   * Taking the shadow light out of the shaders means building every one of them again, which stops the game for seconds on
   * just the computer that can least afford it. So in play the shadows are only left undrawn; the next start does without.
   */
  shade(on, sh) {
    const L = this.lighting; if (L.shadowsEnabled !== on && (on || !this.running)) L.setShadows(on);
    this.casting = on; this.renderer.shadowMap.autoUpdate = on; if (on) this.renderer.shadowMap.needsUpdate = true; sh.intensity = on ? 0.85 : 0;
  }

  /** Everybody's shadow is drawn into the shadow picture on every second frame: they move by a hand's breadth between two, and a crowd costs less to draw. */
  cast() { if (!this.casting) return; const S = this.renderer.shadowMap; S.autoUpdate = false; if ((this.odd = !this.odd)) S.needsUpdate = true; }

  /** The size of the picture for this window. Text and menus are the browser's own and stay sharp. */
  fit() {
    const L = this.level, w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), dpr = Math.min(devicePixelRatio || 1, L.dpr);
    const k = Math.min(dpr, Math.sqrt(L.px / (w * h))) * this.set.sharp;
    if (Math.abs(this.renderer.getPixelRatio() - k) > 0.001) this.renderer.setPixelRatio(k);
  }

  choose(key, val) {
    this.set[key] = val;
    if (key === 'level') { this.set.shadows = null; if (val === 'auto') this.set.auto = this.guess(); }
    this.save(); this.apply();
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.set)); } catch { /* storage full */ } }

  /** Is it time for another picture? Keeps an even beat on any screen. */
  due(now, resting) {
    const cap = resting || this.away ? Math.min(REST, this.set.cap || REST) : this.set.cap; this.resting = resting || this.away;
    if (!cap) return true;
    // A 144 Hz screen cannot show 60 evenly: some frames stay up longer than others, and everything seems to skip. So every
    // second, third or fourth beat of this screen, whichever gives at least the frames asked for.
    const beat = this.beat(now), step = Math.max(1, Math.floor(1000 / cap / beat + 0.12));
    if (Math.round((now - this.drew) / beat) < step) return false; this.drew = now; return true;
  }

  /** Milliseconds between this screen's beats: the usual shortest gap, so slow frames do not pass for a slow screen. */
  beat(now) {
    const g = now - (this.was || now), G = this.gaps; this.was = now;
    if (g > 1 && g < 60) { G.push(g); if (G.length >= 90) { G.sort((a, b) => a - b); this.hz = G[9]; G.length = 0; } }
    return this.hz;
  }

  /** After each picture: the frame rate, and Automatic steps down when frames stay slow in play. */
  watch(sec) {
    this.shown++; this.since += sec;
    if (this.since >= 0.5) { this.rate = Math.round(this.shown / this.since); this.shown = this.since = 0; this.tell(); }
    if (this.fixed || this.set.level !== 'auto' || !BELOW[this.name] || this.resting || document.hidden || sec > 0.5) return;
    if ((this.warm += sec) < 6) return;
    const late = this.set.cap === 30 ? 1 / 24 : 1 / 45;
    this.slow = Math.max(0, this.slow + (sec > late ? sec : -sec * 1.5));
    if (this.slow > 3) { this.set.auto = BELOW[this.name]; this.save(); this.apply(); }
  }

  tell() {
    if (this.set.meter) { if (!this.box) { this.box = Object.assign(document.createElement('div'), { id: 'gfxRate' }); document.body.append(this.box); } this.box.textContent = this.rate + ' fps'; }
    if (this.box) this.box.hidden = !this.set.meter;
  }

  /** The same few choices on the menu's Settings page and in the pause. */
  panel(host) {
    if (!host) return; host.classList.add('gfx');
    host.innerHTML = ROWS.map(([k, label, opts]) => `<div class="gfx-row" role="group" aria-label="${label}"><span>${label}</span><div>${opts.map(([, t], i) => `<button type="button" class="ar-chip-btn" data-k="${k}" data-i="${i}">${t}</button>`).join('')}</div><small data-why="${k}"></small></div>`).join('');
    host.addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (b) this.choose(b.dataset.k, ROWS.find((r) => r[0] === b.dataset.k)[2][b.dataset.i][0]); });
    this.panels.push(host); this.draw();
  }
  draw() {
    const now = { ...this.set, shadows: this.shadows };
    for (const p of this.panels) {
      for (const b of p.querySelectorAll('button')) { const on = ROWS.find((r) => r[0] === b.dataset.k)[2][b.dataset.i][0] === now[b.dataset.k]; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); }
      for (const s of p.querySelectorAll('small')) { const k = s.dataset.why; s.textContent = (WHY[k]?.[now[k]] || '') + (k === 'level' && now.level === 'auto' ? ` Now: ${SAY[now.auto]}.` : ''); s.hidden = !s.textContent; }
    }
    this.tell();
  }
}
