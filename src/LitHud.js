// The in-game screen: thin gold lines round small dark plates, quiet enough to let the ship be the picture.
// One place decides what is on screen while you are aboard:
//   top left      where you are            top right   clock, haul, one objective, one key to the notes
//   beside people their name and what E does            by your shoulder  what else you can do here
//   bottom left   the deck plan round you             bottom right     your tools
// Everything it shows is read from the parts that already know it, so nothing here changes the rules.
// Gold for lines, labels and what you can press; white for words; red only for danger.
import { FAIR } from './Place.js?v=20261223-wheel1';
import { treads, tag, liftTag, stairsOn, liftOn, nearest, stamp } from './Stairs.js?v=20261223-wheel1';
import { placePanels } from './Panels.js?v=20261223-wheel1';
const FONT = "'Segoe UI Variable Text','Segoe UI Variable','Segoe UI','Helvetica Neue',system-ui,sans-serif";
const BIG = "'Segoe UI Variable Display','Segoe UI Variable','Segoe UI','Helvetica Neue',system-ui,sans-serif";
const PLACE = /^(D|Lower|Boat|[A-G]) ?(Deck|deck)?(, starboard)?$/;
const OR = '#e8c67c', MINT = '#d3b577', INK = '#17130b', RED = '#e2523c';
const GRID = 'linear-gradient(transparent,transparent)';
const GLASS = 'background:linear-gradient(180deg,rgba(20,29,34,.80),rgba(9,14,18,.84));border:1px solid rgba(222,190,122,.52);border-radius:9px;' +
  'box-shadow:0 2px 14px rgba(0,0,0,.38),inset 0 0 14px rgba(222,190,122,.07)';
const LIT = 'color:#f7f3e9;letter-spacing:0;text-shadow:0 1px 2px rgba(0,0,0,.7)';
const HOT = 'background:linear-gradient(180deg,rgba(48,16,12,.88),rgba(24,9,8,.9));border-color:' + RED + ';color:#fff;box-shadow:0 0 18px rgba(226,82,60,.35)';
const KEY = 'display:inline-block;min-width:22px;height:21px;box-sizing:border-box;text-align:center;font:700 12px/20px ' + FONT + ';color:' + INK + ';background:' + OR + ';border:0;border-radius:4px;padding:0 6px;box-shadow:none;text-shadow:none;letter-spacing:0';
const CAP = 'font:600 12px/1.35 ' + FONT + ';letter-spacing:.05em;text-transform:uppercase;color:' + MINT;
const slab = (e, r = 9) => `${e}{${GLASS};border-radius:${r}px}`;
const EAR = "url(\"data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='#f7f3e9' stroke-width='1.6' stroke-linecap='round'><path d='M7 9.5a5 5 0 0 1 10 0c0 3.5-3.2 4-3.2 7a2.7 2.7 0 0 1-5 1.4'/><path d='M9.8 9.6a2.2 2.2 0 0 1 4.4 0c0 1.6-1.6 1.9-1.6 3.3'/></svg>") + "\")";

const CSS = `
#gl{position:fixed;inset:0;z-index:29;pointer-events:none;font:500 14px/1.4 ${FONT};${LIT}}
#gl[hidden],#gl [hidden]{display:none!important}
#gl kbd,body.gl #mingleTip kbd,body.gl #lsActionPrompt kbd,body.gl #arPrompt kbd,body.gl #evPrompt kbd{${KEY}}
#glLine{position:absolute;top:39px;left:50%;width:min(380px,52vw);height:1px;margin-left:calc(min(380px,52vw)/-2);background:linear-gradient(90deg,transparent,rgba(222,190,122,.75) 12%,rgba(222,190,122,.75) 88%,transparent)}
#glLine i{position:absolute;left:12%;top:-1px;height:3px;border-radius:2px;background:linear-gradient(90deg,#b88f45,#ffe9b4);box-shadow:0 0 8px rgba(255,221,150,.55)}#glLine.late i{background:${RED};box-shadow:0 0 8px rgba(226,82,60,.7)}
#glMap{position:absolute;left:22px;bottom:22px;width:176px;height:176px;border-radius:50%;border:1px solid rgba(240,214,150,.85);box-shadow:0 0 18px rgba(0,0,0,.45),0 0 12px rgba(240,214,150,.18)}#glMap canvas{position:absolute;inset:6px;width:162px;height:162px;border-radius:50%;box-shadow:0 0 0 1px rgba(255,236,190,.95),inset 0 0 16px #000}
#glObj{position:absolute;top:66px;right:26px;width:min(280px,38vw);box-sizing:border-box;padding:13px 16px 12px}
${slab('#glObj')}
#glObj small{display:block;margin-bottom:5px;${CAP}}
#glObj p{margin:0;font:600 17px/1.28 ${BIG}}
#glObj p span{display:block;font:500 14px/1.4 ${FONT};color:#e6e0d2;margin-top:3px}
#glObj footer{display:flex;gap:9px;align-items:center;margin-top:11px;padding-top:9px;border-top:1px solid rgba(222,190,122,.22);font-size:13px;color:#e6e0d2}
#glObj.danger{${HOT}}#glObj.danger small{color:#ffb3a4}
#glNews{position:absolute;top:0;right:26px;width:min(280px,38vw);display:flex;flex-direction:column;gap:12px}
#glNews div{box-sizing:border-box;padding:9px 16px;${GLASS};border-left:3px solid ${OR};transition:opacity .5s;animation:glIn .3s ease-out}
#glNews div.done{border-left-color:${MINT}}#glNews div.out{opacity:0}
#glNews b{display:block;${CAP}}#glNews i{font-style:normal;display:block;color:#e6e0d2}
@keyframes glIn{from{opacity:0;transform:translateX(14px)}}
#glWho{position:absolute;left:0;top:0;padding:11px 15px 12px;width:max-content;max-width:310px;will-change:transform}
${slab('#glWho')}

#glSide{position:absolute;left:0;top:0;width:max-content;transform-style:preserve-3d;will-change:transform}
#glSide #mingleTip{position:static;transform:none;transform-style:preserve-3d;background:none;border:0;box-shadow:none;padding:0;width:auto;max-width:none;display:flex;flex-direction:column;align-items:flex-end;gap:9px}#glSide.right #mingleTip{align-items:flex-start}#glSide [hidden]{display:none!important}
#glSide #mingleTip{margin-bottom:9px;white-space:normal;text-align:left}
#glSide .row{position:relative;box-sizing:border-box;display:flex;align-items:center;gap:10px;width:max-content;min-width:158px;max-width:270px;height:auto;min-height:36px;padding:6px 11px;text-align:left;border:0;font:500 14px/1.25 ${FONT};${LIT}}
${slab('#glSide .row',7)}
#glSide .row span{flex:1}#glSide .row kbd{order:4;flex:none}#glSide.right kbd{order:-1!important}
#glWho h5{margin:0 0 7px;font:600 18px/1.2 ${BIG}}
#glWho p{margin:6px 0 0;display:flex;gap:9px;align-items:center;white-space:nowrap}#glWho kbd{flex:none}
#glWho p+p kbd{background:transparent;color:${MINT};border:1px solid rgba(222,190,122,.6);line-height:18px}
#glWho .eyes{margin-top:10px;font-size:13px;display:flex;flex-wrap:wrap}#glWho .eyes span{color:${MINT}!important}#glWho .eyes span:first-child{margin-left:0!important}
body.gl #tools{right:22px;bottom:22px;gap:9px;z-index:29}body.gl #tools .t{box-sizing:border-box;width:84px;height:68px;padding:0;overflow:hidden;${GLASS};border-color:rgba(222,190,122,.42)}
body.gl #tools svg{position:absolute;left:50%;top:11px;width:27px;height:27px;margin:0 0 0 -13.5px;stroke:#f1e6cb;stroke-width:1.5}body.gl #tools small{position:absolute;left:0;right:0;bottom:8px;font:500 12px/1 ${FONT};white-space:nowrap;text-align:center;${LIT}}
body.gl #tools b{position:absolute;left:7px;top:6px;font:600 11px/1 ${FONT};color:${MINT}}body.gl #tools i{position:absolute;right:7px;top:6px;font:600 11px/1 ${FONT};color:#fff}
body.gl #tools .cool svg,body.gl #tools .cool small{opacity:.5}body.gl #tools .hot,body.gl #tools .worn{background:linear-gradient(180deg,rgba(116,96,48,.86),rgba(72,58,28,.88));border-color:#f0d79b;box-shadow:0 0 16px rgba(240,215,155,.28)}body.gl #tools .hot svg,body.gl #tools .worn svg{stroke:#ffe9b4}body.gl #tools .hot small,body.gl #tools .worn small{color:#ffe9b4}
body.gl .ar-suspicion{bottom:26px;width:240px;height:5px;border-radius:0;background:rgba(222,190,122,.32);box-shadow:0 0 10px rgba(0,0,0,.5)}body.gl .ar-suspicion-fill,body.gl .ar-suspicion.wanted .ar-suspicion-fill{border-radius:0;background:linear-gradient(90deg,${OR},${RED});box-shadow:0 0 12px rgba(232,198,124,.7)}
body.gl .ar-suspicion::before{${CAP};line-height:1;text-shadow:0 1px 3px #000}body.gl .ar-suspicion::after{background:#fff}
body.gl .ar-suspicion.wanted::before{animation:none;left:0;padding:4px 8px;border-radius:5px;background:${RED};color:#fff;font-weight:700;text-shadow:none}
body.gl .ar-top-left{top:14px;left:22px;height:36px;box-sizing:border-box;justify-content:center;padding:0 14px;${GLASS};backdrop-filter:none}
body.gl .ar-tag{${CAP}}body.gl .ar-room{font:600 14px/1.3 ${BIG};${LIT}}
body.gl .ar-sound-badge{top:58px;left:22px;right:auto;font:500 13px/1.4 ${FONT};${GLASS};${LIT}}
body.gl .ar-compass{background:none;border:0;box-shadow:none;-webkit-mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent);mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent)}
body.gl .compass-mark{font:500 12px/1 ${FONT};letter-spacing:.04em;color:${MINT};text-shadow:0 1px 3px #000}body.gl .compass-mark.major{font-weight:700;font-size:13px;color:#fff}
body.gl .compass-pip{background:${OR};box-shadow:0 0 9px rgba(232,198,124,.8)}
body.gl .ls-live-hud{top:14px;right:22px}body.gl .ls-clock-strip{gap:9px;align-items:center}
body.gl .ls-clock-pill,body.gl .ls-haul-pill{height:36px;box-sizing:border-box;padding:0 14px;align-items:center;gap:8px;font:600 14px/1 ${FONT};${GLASS};${LIT}}
body.gl .ls-clock-dot{width:6px;height:6px;border-radius:50%;background:${MINT};box-shadow:none;animation:none}body.gl .danger .ls-clock-dot{background:${RED};box-shadow:0 0 8px ${RED}}
body.gl .ls-haul-pill span{${CAP}}body.gl .ls-haul-pill strong{font:600 15px/1 ${FONT};color:${OR}}
body.gl .ls-clock-pill.danger{border-color:${RED};box-shadow:0 0 16px rgba(226,82,60,.32)}
body.gl #lsLeadChip,body.gl #lsJobs,body.gl #btGoal{display:none!important}
body.gl .ls-haul-pop{top:52px;right:32px;padding:3px 10px;border-radius:4px;font:700 15px/1.3 ${FONT};${HOT}}
body.gl .ar-toast{top:62px;padding:10px 18px;width:max-content;max-width:min(460px,44vw);box-sizing:border-box;text-align:center;text-wrap:balance;text-transform:none;font:500 15px/1.4 ${FONT};${GLASS};${LIT}}
body.gl .ar-toast.alert{font-weight:700;${HOT}}
body.gl #tdStruggle{top:80%;transform:translate(-50%,-50%);box-sizing:border-box;padding:12px 18px 13px;font:500 15px/1.35 ${FONT};${GLASS};${LIT}}body.gl #tdStruggle .td-title{font:700 24px/1.1 ${BIG};letter-spacing:-.01em;text-transform:capitalize;text-align:left}body.gl #tdStruggle .td-hint{font-size:14px;letter-spacing:0;opacity:1;text-align:left}
body.gl #tdStruggle .td-bar{height:16px;border:1px solid rgba(222,190,122,.55);border-radius:3px;overflow:hidden;background:rgba(16,16,15,.7)}body.gl #tdStruggle .td-bar i{background:${OR}}
body.gl.td-busy #glSide,body.gl.td-busy #glWho{visibility:hidden}
body.gl .ar-prompt{padding:7px 12px;font:500 14px/1.5 ${FONT};text-transform:none;${GLASS};${LIT}}
body.gl.gl-fight :is(#glSide,#glWho,#glNews,.ls-whisper-bar,#arPrompt,.ls-world-pin:not(.hunt):not(.extract)){visibility:hidden!important}
body.gl.gl-fight #glObj footer{display:none}
body.gl:not(.gl-teach):not(.gl-fight) #arms:not(.up) .k{display:none!important}
body.gl.gl-first:not(.gl-fight) :is(#tools,#arms:not(.up)){display:none!important}
body.gl #evPrompt{bottom:28vh;padding:9px 15px;font:500 15px/1.5 ${FONT};${GLASS};${LIT}}
body.gl .ls-bottom-stack{width:min(620px,56vw);bottom:62px;max-height:calc(100vh - 240px)}
body.gl .ls-bottom-stack .ls-action-prompt,body.gl .ls-bottom-stack .ls-whisper-bar{font:500 15px/1.45 ${FONT};${GLASS};${LIT}}
body.gl .ls-bottom-stack .ls-action-prompt{white-space:normal;text-align:center}
body.gl .ls-bottom-stack .ls-whisper-tag{background:none;padding:0;${CAP}}
body.gl .ls-bottom-stack .ls-whisper-line{font:600 16px/1.4 ${BIG};color:#fff}
body.gl .ls-whisper-prog{border:0;height:5px;border-radius:0;background:rgba(222,190,122,.25)}body.gl .ls-whisper-prog i{background:${OR};border-radius:0;box-shadow:none}
body.gl .ls-world-pin .ls-pin-label,body.gl .ls-world-pin.whisper .ls-pin-label{font:500 13px/1.4 ${FONT};padding:3px 10px;${GLASS};backdrop-filter:none;background:rgba(20,21,19,.62);border-radius:4px;${LIT}}
body.gl .ls-world-pin .ls-pin-diamond{background:rgba(20,21,19,.6);border-color:rgba(222,190,122,.6);color:${OR};box-shadow:none}
body.gl .ls-world-pin .ls-ring-icon{font-size:0;width:24px;height:24px;background:${EAR} center/contain no-repeat}
body.gl .ls-world-pin.whisper .ls-ring-wrap{animation:none;border:1px solid rgba(222,190,122,.6);background:rgba(20,21,19,.62);box-shadow:0 0 14px rgba(222,190,122,.25)}body.gl .ls-ring-fg{stroke:${OR}}
body.gl .ls-world-pin.hunt .ls-pin-label{font-weight:700;${HOT}}body.gl .ls-world-pin.hunt .ls-pin-diamond{color:${OR};border-color:${OR}}
body.gl .ls-phase-banner.show{animation:glPhase 5.2s ease both}@keyframes glPhase{0%{opacity:0;transform:translate(-50%,-14px)}8%,82%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,-6px)}}
body.gl #storyKey{display:none}
body.gl .ar-subtitle{bottom:122px;padding:9px 16px;font:500 15px/1.4 ${FONT};${GLASS};${LIT}}body.gl .ar-sub-speaker{${CAP};background:none}
body.gl .ls-phase-banner{top:128px;width:min(520px,44vw);box-sizing:border-box;padding:14px 22px 16px;font-family:${FONT};${GLASS};${LIT};}body.gl .ls-phase-banner b{font:600 23px/1.1 ${BIG};letter-spacing:.02em;color:${OR}}body.gl .ls-phase-banner span{margin-top:6px;font:500 15px/1.45 ${FONT};color:#f7f3e9}
body.gl #stylePay{top:236px;right:26px;font:500 14px/1.6 ${FONT};${GLASS};${LIT};border-left:3px solid ${OR}}body.gl #stylePay h4{font:700 20px/1.3 ${BIG};color:#fff}body.gl #stylePay p i{color:${MINT}}
body.gl #hunterSense div{font:700 18px/1.3 ${BIG};${GLASS};${LIT}}body.gl #hunterSense.l3 div{${HOT}}body.gl #hunterSense small{font:500 14px/1.35 ${FONT};letter-spacing:0;color:inherit}
body.gl-menu #gl,body.gl-menu #tools,body.gl-menu .ls-world-pin,body.gl-menu #mingleTip,body.gl-menu #arPrompt,body.gl-menu #lsBottomStack,body.gl-menu #evPrompt,body.gl-menu #arToast{visibility:hidden!important}
body.gl-off #gl,body.gl-off #mingleTip,body.gl-off #evPrompt,body.gl-off .ls-world-pin,body.gl-off #lsLiveHud,body.gl-off #tools,body.gl-off #lsBottomStack{visibility:hidden!important}
body.gl #casebook{font-family:${FONT};${GLASS};background:${GRID},rgba(20,21,19,.8);backdrop-filter:blur(12px);outline:0}
body.gl #casebook h2{font:700 30px/1.1 ${BIG};letter-spacing:-.02em;color:${MINT}}body.gl #casebook h3{font:600 15px/1.4 ${FONT};color:${OR}}body.gl #casebook small,body.gl #casebook strong{font-family:${FONT};color:${MINT}}
body.gl #casebook button{font-family:${FONT};background:rgba(222,190,122,.07);border-color:rgba(222,190,122,.3)}body.gl #casebook button.dismiss{background:none;border:0}body.gl #casebook button:hover:enabled,body.gl #casebook button:focus-visible,body.gl #casebook button.available{color:#f3dba4;border-color:${OR}}
@media(max-width:1000px),(max-height:620px){#glObj,#glNews{width:min(240px,36vw)}#glObj p{font-size:15px}body.gl .ar-compass{width:30vw}body.gl:has(.ls-phase-banner.show:not([hidden])) #glWho{visibility:hidden}body.gl .ls-phase-banner{width:42vw}#glSide .row{min-width:140px;max-width:220px}#glSide .row{min-height:32px;padding:4px 9px;font-size:13px}}
@media(max-height:470px){#glObj footer{display:none}#glObj{top:58px;padding:8px 12px}#glObj p span{font-size:13px}#glSide .row{min-width:118px;max-width:180px}#glSide .row{min-height:26px;padding:2px 8px;font-size:12px}#glSide #mingleTip{gap:5px}#glMap{width:112px;height:112px;left:12px;bottom:12px}#glMap canvas{width:98px;height:98px}body.gl #tools .t{width:58px;height:46px}body.gl #tools svg{width:17px;height:17px}body.gl #tools small{font-size:12px}body.gl .ar-suspicion{bottom:14px}body.gl .ls-bottom-stack{bottom:42px}body.gl .ar-toast{top:58px}body.gl .ls-phase-banner{top:62px;width:38vw;padding:8px 14px 9px}body.gl .ls-phase-banner b{font-size:18px}body.gl .ls-phase-banner span{font-size:13px;margin-top:2px}}
@media(prefers-reduced-motion:reduce){#glNews div{animation:none}}
@supports not (backdrop-filter:blur(1px)){#glObj,#glWho,#glNews div{background:rgba(20,21,19,.88)}}`;

const node = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const sentence = (s) => (s === s.toUpperCase() && /[A-Z]{3}/.test(s) ? s.toLowerCase().replace(/(^\s*|· )[a-z]/g, (c) => c.toUpperCase()) : s);

/** "Hold SPACE  Blend in   ·   B  Follow" as keys and words. */
export function keyed(el, text) {
  if (el._said === text) return; el._said = text;
  const out = [];
  for (const part of text.split(/\s{3,}(?:[·/]\s{3,})?/)) {
    const m = /^(?:(TAP|HOLD|Hold)\s+)?(SPACE|[A-Z])(?:\s{2,}|$)(.*)$/.exec(part.trim());
    if (m) { const row = node('div', 'row'); out.push(row); row.append(node('kbd', '', (/hold/i.test(m[1] || '') ? 'Hold ' : '') + (m[2] === 'SPACE' ? 'Space' : m[2]))); if (m[3]) row.append(node('span', '', sentence(m[3].replace(/^\/\s*/, '')))); }
    else if (part.trim() && part.trim() !== '/') { const row = node('div', 'row'); row.append(node('span', '', sentence(part.trim()))); out.push(row); }
  }

  el.replaceChildren(...out);
}

export class LitHud {
  constructor(living, hud, lens, raid) {
    Object.assign(this, { L: living, hud, lens, raid, rows: null, goal: null, news: [], x: 0, y: 0, last: null });
    const css = node('style'); css.id = 'glass-style'; css.textContent = CSS + 'body.bt-take :is(#tools,#glSide,#glWho,#glObj,#glNews,#arToast,#lsPhaseBanner,#lsBottomStack,#arPrompt,#evPrompt,#btMedal,#mingleTip,.ar-subtitle,.ls-world-pin){opacity:0!important;transition:opacity .2s}body.gl.bt-take :is(#arms,#stylePay,.ls-haul-pop),body.gl:is(.bt-take,.bt-fight) #hunterSense div,body.gl.bt-fight :is(.ar-subtitle,#btMedal,#stylePay){visibility:hidden!important}body.gl #hunterSense div{top:max(19%,136px)}body.gl:has(.ls-phase-banner.show:not([hidden])) #hunterSense:not(.l3) div,body.gl:has(#hunterSense.l3) .ls-phase-banner{visibility:hidden}'; document.head.append(css);
    this.ui = node('div'); this.ui.id = 'gl'; this.ui.hidden = true;
    this.obj = node('section'); this.obj.id = 'glObj'; this.place = node('small'); this.say = node('p'); this.foot = node('footer');
    this.count = node('span'); this.foot.append(node('kbd', '', 'J'), this.count); this.obj.append(this.place, this.say, this.foot);
    this.feed = node('div'); this.feed.id = 'glNews';
    this.who = node('section'); this.who.id = 'glWho'; this.who.hidden = true;
    this.line = node('div'); this.line.id = 'glLine'; this.line.append(node('i'));
    this.disc = node('div'); this.disc.id = 'glMap'; this.plan = node('canvas'); this.plan.width = this.plan.height = 324; this.disc.append(this.plan);
    this.side = node('div'); this.side.id = 'glSide'; this.side.append(living.mingle.tip);   // your options float beside you
    this.still = matchMedia('(prefers-reduced-motion:reduce)').matches; this.sway = 0;
    hud.hulls = (s) => { const h = this._hulls(s); return h.length ? h : (living.boats || []).filter((b) => b.state !== 'away').map((b) => (b.hull ? [b.hull.center[0], b.hull.center[2]] : [b.pos.x, b.pos.z])); };   // the plan knows the two starboard boats before you have been up there
    this.ui.append(this.line, this.disc, this.obj, this.feed, this.who, this.side); document.body.append(this.ui);
  }

  update(dt, menu) {
    const L = this.L, on = L.mode === 'live', b = document.body.classList;
    b.toggle('gl', on); b.toggle('gl-menu', on && menu); b.toggle('gl-off', on && !!this.hud.hudHidden);
    this.ui.hidden = !on || L.dom.liveHud.hidden;
    placePanels(L);
    if (!on) { this.rows = this.goal = this.last = null; for (const n of this.news.splice(0)) n.el.remove(); b.remove('gl-fight', 'gl-teach', 'gl-first'); this.hot = 0; L.cardBox = null; return; }
    const toast = this.hud.el.toast; if (toast) toast.classList.toggle('alert', /^WANTED|poisoned/.test(toast.textContent));
    // A fight clears the air: only what helps you out of it stays. One hint at a time at the start: first blending in, then your gun. They come back when somebody is on to you.
    const F = L.fists; if (F?.swing) this.hot = 1.5; else this.hot = Math.max(0, (this.hot || 0) - dt);
    const fight = !!(L.gun?.on || L.match?.on && L.match.pvp.sick?.told || this.hot > 0 || L.heat?.chase && !L.heat.chase.searching || L.hunter?.level === 3 || L.takedown?.struggle); b.toggle('gl-fight', fight);
    const F1 = L.first, was = (this.taught ||= 0), teach = F1?.on ? F1.step === 'blend' : was > 10 && was < 32; if (F1?.on) this.taught = 31; else if (was < 60 && !menu) this.taught += dt; b.toggle('gl-first', !!F1?.bare); b.toggle('gl-teach', !F1?.on && was >= 32 && was < 58); const wary = L.hunter?.level > 0 || (L.heat?.value || L.heat?.level || 0) > 12;
    this._objective(); this._news(dt); this._person(dt, menu); const say = this.lens.hint || (L.oneGlass?.busy || !teach && !wary && /^(Hold SPACE|B {2}Follow|L {2}Sit)/.test(L.mingle.tip._raw || '') ? '' : L.mingle.tip._raw) || ''; keyed(L.mingle.tip, say); L.mingle.tip.hidden = !say; this._beside(dt); this._map(dt);
  }

  /** Your options hang in the air by your shoulder, bent round you, on the side away from whoever you face. */
  _beside(dt) {
    const L = this.L, W = innerWidth, H = innerHeight, cam = L.camera, a = (this.a ||= cam.position.clone()), d = (this.d ||= cam.position.clone());
    cam.getWorldDirection(d); const yaw = Math.atan2(d.x, d.z); let turn = yaw - (this.yaw ?? yaw); this.yaw = yaw; if (turn > Math.PI) turn -= 2 * Math.PI; else if (turn < -Math.PI) turn += 2 * Math.PI;
    if (Math.abs(turn) > 0.6 || this.still) turn = 0;                 // a cut, not a turn
    this.sway += turn * 60; this.sway = Math.max(-14, Math.min(14, this.sway * Math.exp(-dt * 5)));
    a.copy(L.player.position); a.y += 0.6; a.project(cam); const low = (1 - a.y) * H / 2; a.copy(L.player.position); a.y += 1.5; a.project(cam);
    const seen = a.z < 1, sx = seen ? (a.x + 1) * W / 2 : W / 2, sy = seen ? (1 - a.y) * H / 2 : H * 0.4, perM = Math.max(60, (low - sy) / 0.9), [w, h] = this._size();
    const right = !this.who.hidden && this.who.classList.contains('left') || sx - perM * 0.36 - w < 10, gap = Math.min(perM * 0.36, W * 0.12) + 14;
    const x = Math.max(12, Math.min(W - w - 12, right ? sx + gap : sx - gap - w)), y = Math.max(H * 0.2, Math.min(H - h - 44, sy + perM * 0.12));
    const k = this.sx == null || Math.abs(x - this.sx) > 260 ? 1 : 1 - Math.exp(-dt * 11); this.sx = k === 1 ? x : this.sx + (x - this.sx) * k; this.sy = k === 1 ? y : this.sy + (y - this.sy) * k;
    this.side.classList.toggle('right', right); this.side.style.transformOrigin = right ? '0 40%' : '100% 40%';
    this.side.style.transform = `translate(${(this.sx + this.sway * 1.6).toFixed(1)}px,${this.sy.toFixed(1)}px) perspective(620px) rotateY(${((right ? -16 : 16) + this.sway).toFixed(2)}deg) rotateX(${(d.y * -12).toFixed(1)}deg)`;
    const rows = L.mingle.tip.hidden ? [] : [...L.mingle.tip.children], sig = rows.length + (right ? 'r' : 'l') + (L.mingle.tip._said || '');
    if (sig !== this._bend) { this._bend = sig; rows.forEach((e, i) => { const t = rows.length > 1 ? i / (rows.length - 1) * 2 - 1 : 0; e.style.transform = `translate3d(${((right ? -1 : 1) * 20 * t * t).toFixed(1)}px,0,${(46 * t * t).toFixed(1)}px) rotateX(${(-15 * t).toFixed(1)}deg)`; }); }
  }

  /** Told by the browser when it changes: asking every frame makes it lay the whole page out again. */
  _size() {
    if (!this.sized) { this.box = [this.side.offsetWidth, this.side.offsetHeight]; this.sized = new ResizeObserver(() => { this.box = [this.side.offsetWidth, this.side.offsetHeight]; }); this.sized.observe(this.side); }
    return this.box;
  }

  /** The same plan on another sheet, turned a little more each time (Rehearse.js). */
  trial(sheet, i) {
    const had = [this.plan, this.mapYaw, this.d, this.mt, this._up]; this.plan = sheet; this.d = { x: Math.sin(i * .7 + .2), z: -Math.cos(i * .7 + .2) }; this.mt = 0;
    try { this._map(0); } finally { [this.plan, this.mapYaw, this.d, this.mt, this._up] = had; }
  }

  /** The deck plan round you, ink on parchment, turned the way you look. Rooms, stairs, the lift and the boats: never people. */
  _map(dt) {
    const L = this.L, s = L.shipLoader, run = L.run;
    if (run) { const k = Math.max(0, Math.min(1, run.fairSec != null ? run.fairSec / 1080 : (run.clockSec || 0) / 360)); this.line.firstChild.style.width = (76 * k).toFixed(1) + '%'; this.line.classList.toggle('late', L.dom.clockPill?.classList.contains('danger')); }
    if ((this.mt = (this.mt || 0) - dt) > 0) return; this.mt = 1 / 15;
    const c = this.plan.getContext('2d'), R = this.plan.width / 2, p = L.player.position, deck = L.player.currentDeck, K = R / 13, d = this.d;
    c.setTransform(1, 0, 0, 1, 0, 0); const g = c.createRadialGradient(R, R, R * .2, R, R, R); g.addColorStop(0, '#cfc6a4'); g.addColorStop(.8, '#b3a985'); g.addColorStop(1, '#847a5c'); c.fillStyle = g; c.fillRect(0, 0, 2 * R, 2 * R);
    c.translate(R, R); if (Math.hypot(d.x, d.z) > .05) this.mapYaw = Math.atan2(d.x, -d.z); c.rotate(-(this.mapYaw || 0)); c.scale(K, K); c.translate(-p.x, -p.z);
    c.lineJoin = 'round'; const here = L.player.currentRoom?.id, trace = (q) => { c.beginPath(); q.forEach((a, i) => (i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1]))); c.closePath(); };
    for (const r of s.roomsByDeck.get(deck) || []) { if (!(r.polygon?.length > 2)) continue; trace(r.polygon); c.fillStyle = r.id === here ? '#e9dfba' : r.access === 'crew' ? '#94876499' : '#c4ba9688'; c.fill(); c.strokeStyle = '#3a3222'; c.lineWidth = .16; c.stroke(); }
    c.lineWidth = .3; c.strokeStyle = '#d8cda8';                         // doorways: a gap in the ink
    for (const q of s.portalsByDeck.get(deck) || []) { if (Math.hypot(q.pos[0] - p.x, q.pos[2] - p.z) > 15) continue; const w = Math.min(q.width || 1, 20) / 2, a = q.facing || 0, x = Math.cos(a) * w, z = -Math.sin(a) * w; c.beginPath(); c.moveTo(q.pos[0] - x, q.pos[2] - z); c.lineTo(q.pos[0] + x, q.pos[2] + z); c.stroke(); }
    c.strokeStyle = '#3a3222'; c.lineWidth = .1;
    treads(c, s, deck, (x, z) => [x, z], 1); c.strokeStyle = '#3a3222'; c.lineWidth = .1;
    if (deck === 'Boat') for (const [x, z] of this._hulls(s)) { c.beginPath(); c.ellipse(x, z, 1.15, 3.7, 0, 0, 7); c.fillStyle = '#e6dcba'; c.fill(); c.stroke(); }
    // Which way each flight goes, upright whatever way you face; and at the rim, the nearest up and down that are out of sight.
    c.setTransform(1, 0, 0, 1, R, R); const n = this.mapYaw || 0, on = (x, z) => { const X = (x - p.x) * K, Z = (z - p.z) * K; return [X * Math.cos(n) + Z * Math.sin(n), Z * Math.cos(n) - X * Math.sin(n)]; }, rim = R - 34;
    const lift = liftOn(s, deck); if (lift) { const [X, Y] = on(lift.x, lift.z); if (Math.hypot(X, Y) < rim) liftTag(c, X, Y, 19, FONT); }
    const seen = new Set(); for (const e of stairsOn(s, deck)) { const [X, Y] = on(e.x, e.z); if (Math.hypot(X, Y) < rim) { tag(c, X, Y, e, 25, FONT); if (!e.crew) seen.add(e.up); } }
    for (const e of nearest(s, deck, p)) { if (seen.has(e.up)) continue; const [X, Y] = on(e.x, e.z), r = Math.hypot(X, Y) || 1; if (r < rim) continue; let a = Math.atan2(Y, X); if (this._up != null && !e.up) { const g = Math.atan2(Math.sin(a - this._up), Math.cos(a - this._up)); if (Math.abs(g) < .62) a = this._up + (g < 0 ? -.62 : .62); } if (e.up) this._up = a; tag(c, Math.cos(a) * rim, Math.sin(a) * rim, e, 25, FONT); }
    this._up = null; c.fillStyle = '#7d2317'; c.strokeStyle = '#fff3d0'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -15); c.lineTo(11, 11); c.lineTo(0, 5); c.lineTo(-11, 11); c.closePath(); c.stroke(); c.fill();
    stamp(c, -Math.sin(n) * (R - 18), -Math.cos(n) * (R - 18), 'north', 34, 34, (q, x, y) => { q.font = '700 22px ' + FONT; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#4a2a14'; q.fillText(FAIR ? 'N' : 'B', x, y); });
  }

  /** Boats still on deck: one that has been taken over by its crew is drawn where it hangs, one that has left is not. */
  _hulls(s) {
    if (performance.now() < (this.hullT || 0)) return this.hull; this.hullT = performance.now() + 1000; this.hull = [];
    const hull = s.shape(36), m = this.L.player.root.matrix.clone();
    for (const q of s.loadedChunks.get('Boat.main')?.children || []) if (q.isInstancedMesh && q.geometry === hull) for (let i = 0; i < q.count; i++) { q.getMatrixAt(i, m); if (m.elements[0] || m.elements[2]) this.hull.push([m.elements[12], m.elements[14]]); }
    for (const b of this.L.boats || []) if (b.group?.visible && b.state !== 'away') this.hull.push([b.hull.center[0], b.hull.center[2]]);
    return this.hull;
  }

  _objective() {
    const c = this.L.first?.card(), text = c ? 'card ' + c.at + c.head + c.how : this.L.dom.leadChip.textContent;
    this.foot.hidden = !!this.L.first?.on;
    this.obj.classList.toggle('danger', this.L.dom.leadChip.classList.contains('danger'));
    if (text !== this._text) {
      this._text = text; if (c) { this.place.hidden = false; this.place.textContent = c.at; this.say.replaceChildren(c.head, node('span', '', c.how)); return; }
      const bits = text.split(' · '), at = bits.length > 1 && PLACE.test(bits[0]) ? bits.shift() : text.startsWith('Seat ') ? 'Lifeboats' : '', box = bits[0] === 'Reception box' && bits.length > 1 && bits.shift();
      this.place.hidden = !at; this.place.textContent = (box ? box + ' · ' : '') + (at === 'D' ? 'D Deck' : at);
      const [head, ...rest] = bits.map((b) => b.replace(/^first (\d+)$/i, 'First number on the dial: $1').replace(/ ?[[(]?hold E[)\]]?/i, '').replace(/ ?[[(]E[)\]]/g, '').replace(/ (AM|PM)\b/g, '\u00a0$1'));
      this.say.replaceChildren(head, ...rest.map((b) => node('span', '', b)));
    }
  }

  /** Leads and the goal live in the notes (J). One comes up here for a few seconds when it changes. */
  _news(dt) {
    if ((this._due = (this._due || 0) + dt) < 0.12) return; dt = this._due; this._due = 0;   // reading the page back every frame costs a twentieth of it
    const L = this.L, g = L.goals?.ui, rows = [...L.dom.jobs.children].map((e) => [e.lastChild.textContent, e.classList.contains('done')]).filter(([t]) => !t.startsWith('???'));
    const goal = g && !g.hidden ? g.innerHTML : '', open = rows.filter(([, d]) => !d).length;
    const said = (open ? open + (open === 1 ? ' lead' : ' leads') + ', ' : '') + 'your goal'; if (said !== this._count) this.count.textContent = 'Notes · ' + (this._count = said);
    const key = (r) => r[0] + r[1], same = (r) => r[0].split(' · ')[0] + r[1];
    if (this.rows) for (const r of rows) if (!this.rows.has(key(r)) && !this.was.has(same(r)) && (r[1] || !/^Reception box/.test(r[0]))) this._post((r[1] ? '✓  ' : '') + r[0], r[1] ? 'done' : '');
    this.rows = new Set(rows.map(key)); this.was = new Set(rows.map(same));
    const asks = !!g?.querySelector('kbd') && !g.hidden;             // it wants a key pressed: stays until answered
    if (goal !== this.goal) { this.pin?.el.remove(); this.news = this.news.filter((n) => n !== this.pin); this.pin = goal && (asks || this.goal) ? this._post('', g.className, goal) : null; this.goal = goal; }
    if (this.pin && asks) this.pin.t = 1;
    for (const n of this.news) { n.t -= dt; n.el.classList.toggle('out', n.t < 0.5); if (n.t <= 0) n.el.remove(); }
    this.news = this.news.filter((n) => n.t > 0);
    const sig = this._text + this.foot.hidden + this.news.length + goal.length + innerWidth + innerHeight, t = performance.now();   // measured when it changes, and once a second in case
    if (sig !== this._box || t > (this._boxAt || 0)) { this._box = sig; this._boxAt = t + 1000; const under = this.obj.offsetTop + this.obj.offsetHeight; L.cardBox = { left: this.obj.offsetLeft - 8, bottom: under + this.feed.offsetHeight }; this.feed.style.top = under + 8 + 'px'; }
    this.feed.hidden = !L.style?.ui.hidden && !asks;                   // the pay card has that spot while it is up
  }
  _post(text, cls, html) {
    const el = node('div', cls, text); if (html) el.innerHTML = html;
    const n = { el, t: 7 }; this.news.push(n); this.feed.append(el);
    while (this.news.length > 3) this.news.shift().el.remove();
    return n;
  }

  _person(dt, menu) {
    const L = this.L, p = L.player, lens = this.lens, quiet = menu || L.match?.pvp?.dying || L.pickpocket.open || lens.open || p.isHiding || p.isSeated || L.oneGlass?.busy || L.takedown?.busy || !lens.live();
    const seen = quiet ? null : lens.target(), n = seen && (lens.wanted(seen) || seen.pos.distanceTo(p.position) < 1.7 || L._canTalk(seen) || !L.liftBlock(seen)) ? seen : null;   // nobody you can do nothing with
    const own = lens.owner(), thing = own !== 'person';
    this.who.hidden = !n; if (!n) { this.last = null; return; }
    const block = L.liftBlock(n), hold = 'More', t = performance.now(); if (n !== this.kn || t - this.kt > 160) { this.kn = n; this.kt = t; const w = L.force?.ready && L.force.slots(n).length ? L.force.block('slay', n) : 'no'; this.kill = !w || w === 'MOVE CLOSER'; }
    const eyes = block ? '' : L.whoHtml || '', sig = n.id + n.name + thing + !block + this.kill + eyes;
    if (sig !== this._sig) {
      this._sig = sig; const kids = [node('h5', '', n.name || n.role)], line = (k, s) => { const e = node('p'); e.append(node('kbd', '', k), s); return e; };
      if (!thing) kids.push(line('E', 'Talk'));
      if (!block) kids.push(line('F', 'Pick their pocket'));
      if (this.kill) kids.push(line('V', 'Kill'));
      kids.push(line('Hold E', hold));
      if (eyes) { const e = node('div', 'eyes'); e.innerHTML = eyes; kids.push(e); }
      this.who.replaceChildren(...kids); this.w = this.who.offsetWidth; this.h = this.who.offsetHeight;
    }
    // Beside their shoulder, on whichever side has room.
    const v = (this.v ||= n.pos.clone()), W = innerWidth, H = innerHeight;
    v.copy(n.pos); v.y += 1.45; const far = Math.max(1, v.distanceTo(L.camera.position)); v.project(L.camera);
    const sx = (v.x + 1) * W / 2, sy = (1 - v.y) * H / 2, off = Math.min(W * 0.16, H * 0.42 / far + 26);
    const left = sx + off + this.w > W - (sy < 250 ? 350 : 20); this.who.classList.toggle('left', left);
    const mine = Math.min(W * 0.1, 130);                               // never over your own back
    const x = Math.max(14, Math.min(W - this.w - 14, left ? Math.min(sx - off, W / 2 - mine) - this.w : Math.max(sx + off, W / 2 + mine))), y = Math.max(100, Math.min(H - this.h - 110, sy - (thing ? 60 : 20)));
    const k = this.last === n ? 1 - Math.exp(-dt * 14) : 1; this.last = n; this.x += (x - this.x) * k; this.y += (y - this.y) * k;
    this.who.style.transformOrigin = left ? '100% 40%' : '0 40%';
    this.who.style.transform = `translate(${(this.x + (this.sway || 0) * 1.2).toFixed(1)}px,${this.y.toFixed(1)}px) perspective(700px) rotateY(${((left ? 12 : -12) + (this.sway || 0)).toFixed(2)}deg)`;
  }
}
