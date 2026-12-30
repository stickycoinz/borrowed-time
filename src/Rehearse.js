/**
 * A dress rehearsal for everything written on the screen: the clock, the markers, the banners, the cards.
 *
 * The browser works out how to draw each kind of shadow, glass and lettering the first time it meets it, and the whole picture waits
 * while it does: a third of a second when the Fair's lights went out, for a red clock and three new markers. So before anybody comes
 * aboard, a copy of every card and marker is drawn once in every state the style sheets know, in a page of its own laid over this
 * one, so faint that nobody sees it. Nothing here touches the real ones.
 */
const SKIP = 'script,style,link,video,audio,canvas,iframe,option,template,#bootOverlay,#contract,#devDrawer,#livingStage';
const frames = (n) => new Promise((done) => { const go = () => (n-- > 0 ? requestAnimationFrame(go) : done()); go(); });
/** A selector cut into its steps: ".a .b > .c" is ".a", " .b", ">.c". Null for anything too clever to cut. */
const steps = (s) => { if (/[()[\]\\]/.test(s)) return null; return s.replace(/\s*([>+~])\s*/g, ' $1').split(/\s+/).filter(Boolean); };

/** Pieces the sheets describe that are not on the page yet, the wedge round a tool that is not to be had for one: made and put where they would be. */
function missing(sheets, d) {
  let made = 0; const read = (rules) => {
    for (const r of rules) {
      if (r.cssRules && !r.selectorText) { read(r.cssRules); continue; } if (!r.selectorText || !/background|shadow|border|filter|mask|color|font/.test(r.cssText)) continue;
      for (const one of r.selectorText.replace(/::?(before|after|hover|focus-visible|focus|active|first-child|last-child)/g, '').split(',')) {
        const cut = steps(one.trim()); if (!cut || cut.length < 2 || made > 400 || /^[+~]/.test(cut.at(-1))) continue;
        const m = /^>?([a-z][\w]*)?(#[\w-]+)?((?:\.[\w-]+)*)$/.exec(cut.at(-1)); if (!m || !(m[1] || m[2] || m[3]) || /^(script|style|link|iframe|video|audio|canvas|option|dialog)$/.test(m[1])) continue;
        try {
          if (d.querySelector(cut.join(' '))) continue; const home = d.querySelector(cut.slice(0, -1).join(' ')); if (!home || /^(img|input|br|hr|i|svg|path|select|button)$/.test(home.localName)) continue;
          const e = d.createElement(m[1] || 'div'); if (m[2]) e.id = m[2].slice(1); if (m[3]) e.className = m[3].slice(1).replace(/\./g, ' '); home.append(e); made++;
        } catch { /* a selector this browser does not know */ }
      }
    }
  };
  for (const s of sheets) { try { read(s.cssRules); } catch { /* somebody else's sheet */ } }
  return made;
}

/** Every class a style sheet waits for, and who would wear it: element → [class]. */
function states(sheets, d) {
  const wear = new Map(), done = new Set();
  const read = (rules) => {
    for (const r of rules) {
      if (r.cssRules && !r.selectorText) { read(r.cssRules); continue; } if (!r.selectorText) continue;
      for (const one of r.selectorText.replace(/::?(before|after|hover|focus-visible|focus|active|first-child|last-child)/g, '').split(',')) {
        const cut = steps(one.trim()); if (!cut) continue;
        cut.forEach((step, i) => {
          for (const [, c] of step.matchAll(/\.([\w-]+)/g)) {
            const bare = step.replace('.' + c, ''), sel = [...cut.slice(0, i), /^[>+~]?$/.test(bare) ? null : bare]; if (sel.includes(null)) continue;
            const ask = sel.join(' ') + '|' + c; if (done.has(ask)) continue; done.add(ask); let el = null; try { el = d.querySelector(sel.join(' ')); } catch { continue; }
            if (!el || el === d.body || el.classList.contains(c)) continue; const l = wear.get(el) || []; if (!l.includes(c)) l.push(c); wear.set(el, l);
          }
        });
      }
    }
  };
  for (const s of sheets) { try { read(s.cssRules); } catch { /* somebody else's sheet */ } }
  return wear;
}

const aboard = () => document.body.classList.contains('livingLive');
let job = null, drawn = [];
/** Resolves when it is over: about a second. With the page out of sight nothing is drawn, so it waits for the player to come back. */
export function rehearse(maps = []) { drawn = maps; return job ||= document.hidden ? later() : run().catch((e) => console.warn('[Rehearsal]', e)); }
async function later() {   // not held up: they may never look
  const go = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', go); if (!aboard()) run().catch(() => {}); };
  document.addEventListener('visibilitychange', go);
}
async function run() {
  if (aboard()) return;   // too late to be any use: they are playing
  const began = performance.now();
  const f = document.createElement('iframe'); f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.title = '';
  f.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;border:0;opacity:.004;pointer-events:none;z-index:2147483000;background:none;color-scheme:normal';
  document.body.append(f);
  try {
    const d = f.contentDocument, base = d.createElement('base'); base.href = document.baseURI; d.head.append(base);
    for (const s of document.styleSheets) { let css = ''; try { css = [...s.cssRules].map((r) => r.cssText).join('\n'); } catch { continue; } const e = d.createElement('style'); e.textContent = css; d.head.append(e); }
    const last = d.createElement('style'); last.textContent = 'html,body{background:none!important}*,*::before,*::after{animation:none!important;transition:none!important;visibility:visible!important;opacity:1!important}'; d.head.append(last);
    d.body.className = document.body.className + ' livingLive gl';
    for (const e of document.body.children) if (!e.matches(SKIP) && e !== f) d.body.append(d.importNode(e, true));
    for (const e of [...d.body.querySelectorAll(SKIP)]) e.remove();
    const made = missing(document.styleSheets, d); d.body.style.setProperty('--p', '34%');
    for (const e of d.body.querySelectorAll('*')) {
      e.removeAttribute('hidden'); if (e.localName === 'dialog') e.setAttribute('open', ''); if (e.style?.display === 'none') e.style.display = '';
      if (!e.firstChild && e.namespaceURI === 'http://www.w3.org/1999/xhtml' && !/^(i|img|input|br|hr)$/.test(e.localName)) e.textContent = 'Aa 1';
    }
    await Promise.race([d.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); await frames(3);
    // One more thing each at a time: a clock that is red, then one that is gone; a marker that is hunted, then one that is won.
    const wear = [...states(document.styleSheets, d)], most = Math.min(16, Math.max(0, ...wear.map(([, l]) => l.length)));
    for (let i = 0; i < most && !aboard(); i++) { for (const [e, l] of wear) { if (i) e.classList.remove(l[i - 1]); if (l[i]) e.classList.add(l[i]); } await frames(2); }
    // The maps are drawn with another set of brushes: each a few times over on a sheet of its own, since the second drawing is not done like the first.
    const tag = d.createElement('canvas'); tag.width = tag.height = 34; tag.getContext('2d').fillText('N', 9, 20);
    for (const [w, h, draw] of drawn) {
      const c = d.createElement('canvas'); c.width = w; c.height = h; c.style.cssText = 'position:fixed;left:0;top:0;display:block'; d.body.append(c);
      try { for (let i = 0; i < 4 && !aboard(); i++) { draw(c, i); const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(tag, 8, 8 + i); await frames(1); } } catch (e) { console.warn('[Rehearsal]', e); } c.remove();
    }
    // And half gone, the way they come and go.
    last.textContent = last.textContent.replace('opacity:1!', 'opacity:.6!'); await frames(3);
    let ready = false;
    // The picture is still being caught up with: over when a fifth of a second has gone by without a hitch. A slow machine gets the time it needs, within reason.
    for (let calm = 0, t = performance.now(), end = t + 7000; (ready = calm >= 12) === false && t < end && !aboard();) { await frames(1); const n = performance.now(); calm = n - t < 45 ? calm + 1 : 0; t = n; }
    rehearse.last = { states: wear.length, passes: most, made, ready, ms: Math.round(performance.now() - began) };
  } finally { f.remove(); }
}
