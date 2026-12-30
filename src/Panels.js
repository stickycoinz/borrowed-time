// Every screen that opens over the game, in the same thin gold as the in-game screen (LitHud.js):
// talk and pickpocket hang beside the person, the safe stands to one side so you can watch the room,
// and the map, the pause screen, the menu, the lobby and the count use the same plates and type.
// Looks only: what the buttons do is still decided where it always was.
import { FAIR, FLOORS, floorName } from './Place.js?v=20261223-wheel1';
import { treads, tag, liftTag, stairsOn, liftOn } from './Stairs.js?v=20261223-wheel1';
const FONT = "'Segoe UI Variable Text','Segoe UI Variable','Segoe UI','Helvetica Neue',system-ui,sans-serif";
const BIG = "'Segoe UI Variable Display','Segoe UI Variable','Segoe UI','Helvetica Neue',system-ui,sans-serif";
const GOLD = '#e8c67c', DIM = '#d3b577', INK = '#17130b', RED = '#ff8f7e', LINE = 'rgba(222,190,122,.52)', SOFT = 'rgba(222,190,122,.24)';
const PLATE = `background:linear-gradient(180deg,rgba(20,29,34,.90),rgba(9,14,18,.93));border:1px solid ${LINE};border-radius:11px;box-shadow:0 10px 40px rgba(0,0,0,.45),inset 0 0 22px rgba(222,190,122,.06)`;
const CAP = `font:600 12px/1.35 ${FONT};letter-spacing:.05em;text-transform:uppercase;color:${DIM}`;
const TITLE = `font:600 25px/1.15 ${BIG};letter-spacing:0;color:#fbf7ec`;
const ROW = `background:rgba(222,190,122,.06);border:1px solid ${SOFT};border-radius:8px;color:#f7f3e9`;
const ON = `background:linear-gradient(180deg,rgba(116,96,48,.62),rgba(72,58,28,.66));border-color:#f0d79b`;
const KEY = `display:inline-block;min-width:22px;box-sizing:border-box;padding:0 6px;border:0;border-radius:4px;background:${GOLD};color:${INK};font:700 12px/20px ${FONT};letter-spacing:0;text-align:center;text-transform:none;box-shadow:none`;
const MAIN = `padding:12px 18px;border:1px solid #ffe6ae;border-radius:8px;background:linear-gradient(180deg,#f0d18b,#cfa352);color:${INK};font:700 15px/1.2 ${FONT};letter-spacing:0;text-transform:none;text-shadow:none;cursor:pointer`;
const SIDE = `padding:11px 15px;border:1px solid ${LINE};border-radius:8px;background:rgba(12,18,22,.72);color:#f3ead4;font:600 14px/1.2 ${FONT};letter-spacing:0;text-transform:none;cursor:pointer`;
const BAR = `scrollbar-width:thin;scrollbar-color:${LINE} transparent`;

const CSS = `
#livingRoot,#btLobby{font-family:${FONT}}
.ls-modal .ls-eyebrow,.ls-stage .ls-eyebrow{${CAP}}
.ls-primary-btn{${MAIN}}.ls-ghost-btn,.ls-gold-key-btn{${SIDE}}.ls-ghost-btn:hover{background:rgba(222,190,122,.16)}
.ls-gold-key-btn{border-color:#f0d79b;color:#ffe9b4}
.ls-primary-btn kbd,.ls-ghost-btn kbd,.ar-gold-btn kbd{${KEY};margin-left:9px}.ls-primary-btn kbd,.ar-gold-btn kbd{background:rgba(23,19,11,.86);color:#ffe9b4}.ls-ghost-btn kbd{background:transparent;color:${DIM};border:1px solid ${LINE};line-height:18px}
:is(.ls-primary-btn,.ls-ghost-btn,.ls-gold-key-btn,.ls-outfit-btn,.ls-upg-btn,.ls-soc-btn,.ls-chip,.ls-sw,.ls-htab,.ar-chip-btn,.ar-gold-btn,#ogTalk button):focus-visible{outline:2px solid #ffe9b4;outline-offset:2px}

/* over the game: no blur, so you can still read the room */
.ls-modal{background:radial-gradient(ellipse at center,rgba(4,7,9,.12),rgba(4,7,9,.52));backdrop-filter:none}
.ls-mini-card{${PLATE};box-sizing:border-box;padding:18px 20px 18px;color:#f7f3e9}
.ls-mini-card h3{${TITLE};margin:4px 0 6px}
.ls-mini-sub{font:500 14px/1.45 ${FONT};color:#e6e0d2;margin:6px 0 8px}.ls-mini-sub kbd{${KEY}}
.ls-mini-actions{gap:9px}
#lsPickpocket,#lsSocial{display:block;background:radial-gradient(ellipse at center,rgba(4,7,9,0) 40%,rgba(4,7,9,.42))}
#lsPickpocket .ls-mini-card,#lsSocial .ls-mini-card{position:absolute;left:0;top:0;will-change:transform}
#lsPickpocket .ls-mini-card{width:min(318px,94vw);text-align:left}
#lsPpWatch,#lsSafeWatch{font:600 14px/1.4 ${FONT}!important;letter-spacing:0!important;text-align:left!important;margin:0!important;color:#cfe3b8!important}#lsPpWatch.seen,#lsSafeWatch.seen{color:${RED}!important}
#lsPpStyle{text-align:left!important;font:500 13px/1.4 ${FONT};color:${DIM}}
.ls-pp-dial{margin:0}.ls-pp-dial svg{width:190px;height:190px}
.ls-pp-track{stroke:rgba(222,190,122,.17);stroke-width:12}.ls-pp-sweet{stroke:#f3d58e;stroke-width:14;filter:drop-shadow(0 0 6px rgba(255,221,150,.6))}.ls-pp-needle{stroke:#fff;stroke-width:3}.ls-pp-hub{fill:${GOLD};stroke:#10171b}
#lsSocial .ls-social-card{width:min(430px,94vw);min-width:0;padding:16px 18px}
.ls-social-quote{font:500 17px/1.45 ${FONT};color:#fff;background:none;border:0;border-radius:0;padding:0;margin:6px 0 13px}
.ls-social-opts{gap:7px}
.ls-social-card .ls-soc-btn{${ROW};grid-template-columns:auto 1fr;align-items:center;column-gap:11px;padding:9px 12px;font:500 15px/1.35 ${FONT}}
.ls-soc-btn:hover:not(:disabled){${ON}}.ls-soc-btn kbd{${KEY};grid-row:1/3}.ls-social-card .ls-soc-btn strong{font-weight:600}.ls-social-card .ls-soc-btn small{grid-column:2;margin:0;font-size:13px;color:${DIM};opacity:1}
.ls-social-res{font:500 16px/1.45 ${FONT};border-radius:8px}.ls-social-res.ok{background:rgba(222,190,122,.1);border:1px solid ${LINE};color:#fff}.ls-social-res.fail{background:rgba(48,16,12,.8);border:1px solid #e2523c;color:#ffe3dc}.ls-social-res small{display:block;margin-top:7px;color:${GOLD}}.ls-social-res.fail small{color:#ffb3a4}
#lsSafe{place-items:center end;padding-right:max(3vw,22px);background:linear-gradient(90deg,rgba(4,7,9,0) 45%,rgba(4,7,9,.5))}
#lsSafe .ls-safe-card{width:min(390px,94vw);max-height:96vh;overflow:auto;text-align:left;${BAR}}
.ls-tumblers{justify-content:flex-start;margin:10px 0 2px}#lsTumblers .ls-tumb{width:auto!important;flex:1;height:27px!important;border:0!important;border-bottom:2px solid ${SOFT}!important;border-radius:0!important;background:none!important;color:#a59a80!important;font:600 13px/1 ${FONT}!important}#lsTumblers .ls-tumb.active{border-color:${GOLD}!important;color:#fff!important}#lsTumblers .ls-tumb.locked{border-color:#cfe3b8!important;color:#cfe3b8!important}
.ls-safe-dial-wrap svg{width:226px;height:226px}
.ls-safe-outer{fill:#0c1114;stroke:#c7a25a;stroke-width:3}.ls-safe-disc{fill:url(#plBrass);stroke:#6f5526}.ls-safe-core{fill:#12181b;stroke:#c7a25a;stroke-width:2}.ls-tick-major,.ls-tick-minor{stroke:#2a1f0d}.ls-tick-minor{opacity:.65}.ls-dial-num{fill:#241a0b;font-size:13px}.ls-safe-pointer{fill:#fff}.ls-dial-hint{fill:#fff;stroke:#2a1f0d}
.ls-safe-readout{font:600 27px/1 ${BIG};color:#fff}.ls-safe-readout.sweet{color:${GOLD};text-shadow:0 0 12px rgba(232,198,124,.8)}
.ls-safe-tip{font:500 14px/1.45 ${FONT};color:#e6e0d2;min-height:41px;margin-top:8px}

/* the stories' own talk, along the bottom */
#ogTalk{${PLATE};color:#fff;font:500 17px/1.45 ${FONT};padding:14px 18px;${BAR}}
#ogTalk .og-who{${CAP};margin-bottom:5px}#ogTalk .og-skip{font:500 13px/1 ${FONT};color:${DIM};letter-spacing:0}
#ogTalk button{${ROW};font:500 15px/1.35 ${FONT};align-items:center;padding:9px 12px}#ogTalk button:hover,#ogTalk button:focus-visible{${ON}}#ogTalk button kbd{${KEY};flex:none}
#ogTalk .og-bar{background:${SOFT};height:3px}#ogTalk .og-bar i{background:${GOLD}}
#evHeard{font:500 17px/1.4 ${FONT}}
#lsPick{letter-spacing:0;font:600 14px/1.35 ${FONT}}#tdPrompt{font-family:${FONT}!important;letter-spacing:0!important;text-transform:none!important}

/* map, pause, lift, cards */
.ar-modal{background:radial-gradient(ellipse at center,rgba(4,7,9,.42),rgba(4,7,9,.72));backdrop-filter:none;z-index:52}
.ar-modal .ar-stripe,.ar-map-card .ar-stripe{display:none}
.ar-map-card,.ar-pause-card,.ar-bj-card{${PLATE};box-sizing:border-box;padding:18px 22px;color:#f7f3e9}
.ar-map-card{width:min(1120px,95vw)}
.ar-modal-title,.ar-pause-title{${TITLE}}.ar-pause-title{margin:0 0 16px}
.ar-chip-btn{${SIDE};padding:7px 12px;font-size:13px}.ar-chip-btn:hover{background:rgba(222,190,122,.16);border-color:#f0d79b}.ar-chip-btn.active{${ON};color:#fff}
#deckMapCanvas{width:100%;height:auto;max-height:62vh;object-fit:contain;border:1px solid #f0dcab;border-radius:6px;background:#b3a985}
.ar-map-legend{font:500 13px/1.4 ${FONT};color:#e6e0d2;letter-spacing:0;text-transform:none;gap:18px}.leg-dot.white{background:#a3301f}.leg-dot.gold{background:${GOLD}}.leg-dot.cyan{background:repeating-linear-gradient(0deg,#cfc6a4 0 1px,#3a3222 1px 3px)}.leg-dot.coral{background:#8f835f;border:1px solid #cfc6a4;box-sizing:border-box}
.ar-pause-card{width:min(860px,94vw);max-height:94vh;overflow:auto;${BAR}}.ar-pause-grid{grid-template-columns:.8fr 1.2fr;gap:26px}
.ar-gold-btn{${MAIN};text-align:left}.ar-gold-btn b{font:inherit;float:none}.ar-gold-btn:hover{background:linear-gradient(180deg,#f7dda0,#d8ad5c)}
.ar-field label,.ar-field-title{${CAP};margin-bottom:6px}.ar-field label+input,.ar-field input+label{margin-top:4px}
.ar-slider{accent-color:${GOLD};display:block;margin:0 0 12px}
.ar-field:has(#pauseRigSelect),.ar-field:has(#pauseNpcBtns),#btnPauseDev{display:none}
.ar-controls-list{font:500 14px/1.45 ${FONT};color:#e6e0d2;border-color:${SOFT};padding-left:24px;gap:6px}
#plKeys{display:grid;grid-template-columns:auto 1fr;gap:7px 13px;align-items:baseline}#plKeys dt{display:flex;gap:4px;justify-content:flex-end}#plKeys dd{margin:0}#plKeys kbd{${KEY};background:transparent;color:${GOLD};border:1px solid ${LINE};line-height:19px}
.ar-lift-pop{${PLATE}}.ar-pop-title{${CAP}}
body:has(#pauseOverlay:not([hidden]),#deckMapOverlay:not([hidden])) :is(#lsPhaseBanner,#lsLiveHud,#hunterSense,#stylePay,.ar-top-left,.ar-compass,.ar-sound-badge,.ar-suspicion,.ar-subtitle,#gl,#tools){visibility:hidden}
body:has(.ls-modal:not([hidden])) :is(#lsPhaseBanner,.ar-subtitle),body:has(#lsPayout:not([hidden])) :is(.ar-top-left,.ar-compass,.ar-suspicion,.ar-toast,.ar-prompt,.ar-subtitle,#stylePay){visibility:hidden!important}

/* the way in: the ship, its name and a short menu; pages open over it */
#btCurtain{position:fixed;inset:0;z-index:40;background:#0b0806;opacity:0;pointer-events:none}#btCurtain.down{opacity:1}#btCurtain.up{transition:opacity 1.1s ease .15s}#btCurtain.up.quick{transition:opacity .45s ease}
.ls-stage{display:block;background:linear-gradient(90deg,rgba(7,6,5,.86),rgba(7,6,5,.5) 34%,transparent 62%)}.ls-stage[data-page=disguises]{background:linear-gradient(270deg,rgba(7,6,5,.72),transparent 60%)}
.ls-front{position:absolute;left:max(28px,6vw);top:17vh;pointer-events:auto}.ls-stage:not([data-page=title]) .ls-front{display:none}
.ls-title{font:600 clamp(38px,5vw,76px)/1.02 ${BIG};letter-spacing:-.01em;color:${GOLD};margin:0}.ls-when{font:500 17px/1.4 ${BIG};color:#efe6d2;margin:10px 0 30px}
.ls-menu{display:flex;flex-direction:column;align-items:flex-start;margin-left:-14px}.ls-menu button{order:2;background:none;border:0;border-left:2px solid transparent;border-radius:0;padding:7px 14px;color:#f3ead8;font:500 20px/1.3 ${BIG};letter-spacing:0;text-align:left;text-transform:none;cursor:pointer;transition:color .12s,border-color .12s}
.ls-menu #btnStepAboard{order:0;font-size:28px;font-weight:600}.ls-menu #btnTogether{order:1;font-size:20px;margin-bottom:12px}.ls-menu button:hover,.ls-menu button:focus-visible{color:${GOLD};border-color:${GOLD};background:none;outline:0}.ls-menu button:disabled{opacity:.5}
.ls-panel{position:absolute;box-sizing:border-box;left:max(28px,6vw);top:50%;transform:translateY(-50%);height:auto;max-height:86vh;width:min(520px,calc(100vw - 56px));padding:20px 22px;overflow:hidden;gap:14px;${PLATE}}.ls-stage[data-page=title] .ls-panel{display:none}
.ls-stage[data-page=disguises] .ls-panel{left:51%;width:min(470px,46vw)}
.ls-stage[data-page=briefing] .ls-panel{width:min(680px,92vw)}
.ls-panel>*{flex:none}.ls-panel>.ls-tab-pane{flex:0 1 auto;min-height:0;overflow:auto;padding-right:8px;margin-right:-8px;${BAR}}
.ls-stage:is([data-page=overview],[data-page=trophies],[data-page=settings]) .ls-debt-card,#lsWeaponBadge{display:none}
.ls-page-head{display:flex;align-items:center;justify-content:space-between}.ls-page-head h2{margin:0;${TITLE};font-size:28px}#btnPageBack{${SIDE};padding:7px 12px}#btnPageBack kbd{background:none;border:1px solid ${LINE};border-radius:4px;padding:1px 6px;margin-left:6px;font:600 12px/1.3 ${FONT};color:${GOLD}}
.ls-why{font:500 15px/1.45 ${FONT};color:#eee7d8;margin:0}
.ls-debt-card{background:none;border:0;border-radius:0;padding:0}
.ls-debt-row{font:500 14px/1.4 ${FONT};letter-spacing:0;color:#e6e0d2}.ls-debt-row strong{font:600 16px/1.3 ${FONT};letter-spacing:0;color:${GOLD}}
.ls-debt-track{height:3px;border-radius:2px;overflow:visible;background:${SOFT}}.ls-debt-fill{background:linear-gradient(90deg,#b88f45,#ffe9b4)}.ls-debt-sub{font:500 13px/1.4 ${FONT};color:#c9bea4}
.ls-sec-title{font:600 16px/1.3 ${BIG};letter-spacing:0;color:#fff}.ls-section{gap:9px;margin-bottom:18px}
.ls-outfit-btn,.ls-upg-btn,.ls-trophy-row,.ls-tool-card{${ROW};padding:10px 12px}.ls-outfit-btn:hover:not(:disabled),.ls-upg-btn:hover:not(:disabled){background:rgba(222,190,122,.14);border-color:#f0d79b}
.ls-outfit-btn.active,.ls-upg-btn.owned,.ls-trophy-row.earned{${ON}}.ls-outfit-btn.locked:disabled,.ls-upg-btn:disabled:not(.owned),.ls-trophy-row{opacity:.72}.ls-upg-btn.owned,.ls-trophy-row.earned{opacity:1}
.ls-ob-top{font:600 14px/1.3 ${FONT}}.ls-ob-tag{font:600 12px/1.3 ${FONT};letter-spacing:0;background:none;padding:0;color:${GOLD}}
.ls-outfit-btn small,.ls-upg-btn small,.ls-trophy-row small{font:500 13px/1.35 ${FONT};color:#d9d0bb}
.ls-weapons-grid,.ls-trophies-grid{max-height:none;overflow:visible}.ls-trophies-grid h4{font:600 15px/1.3 ${BIG}!important;letter-spacing:0!important;color:#fff!important;text-transform:none!important;margin:12px 0 2px}
.ls-tool-top strong{font:600 14px/1.3 ${FONT};color:#fff}.ls-tool-top kbd{background:none;border:0;padding:0;font:500 13px/1.3 ${FONT};color:${GOLD}}.ls-tools-grid{grid-template-columns:1fr;gap:0}.ls-tool-card{background:none;border:0;border-top:1px solid ${SOFT};border-radius:0;padding:9px 0;opacity:1}.ls-tool-card p{font:500 13px/1.4 ${FONT};color:#d9d0bb}
.ls-terminal-card{background:none;border:0;padding:0;gap:0}.ls-term-row{font:500 14px/1.4 ${FONT};color:#d3b577;border-bottom:1px solid ${SOFT};padding:8px 0}.ls-term-row:last-child{border:0;padding:8px 0}.ls-term-row strong{color:#fff;text-align:right}
.ls-tailor-row>span{font:500 13px/1.3 ${FONT};letter-spacing:0;text-transform:none;color:#d3b577}.ls-chip{${ROW};font:500 13px/1.3 ${FONT};padding:5px 10px}.ls-chip:hover:not(:disabled){background:rgba(222,190,122,.14);border-color:#f0d79b}.ls-chip.on{${ON}}.ls-chip em{font:600 12px/1 ${FONT};letter-spacing:0;color:${GOLD}}.ls-sw{border-color:rgba(222,190,122,.35)}.ls-sw.on{border-color:#fff;box-shadow:0 0 0 2px ${GOLD}}.ls-tailor-note,.ls-crowd-note,.ls-crowd-note small{font:500 13px/1.45 ${FONT};color:#d9d0bb}.ls-crowd-note{background:none;border:0;padding:0}

/* graphics */
.gfx-row{display:grid;grid-template-columns:118px 1fr;gap:5px 12px;align-items:center;padding:9px 0;border-top:1px solid ${SOFT}}.gfx-row:first-child{border-top:0}.gfx-row>span{font:500 14px/1.3 ${FONT};color:#e6e0d2}.gfx-row>div{display:flex;flex-wrap:wrap;gap:6px}.gfx-row small{grid-column:2;font:500 13px/1.4 ${FONT};color:#d3b577}
#gfxRate{position:fixed;right:10px;bottom:8px;z-index:60;font:600 13px/1 ${FONT};color:#fff;text-shadow:0 1px 2px #000,0 0 6px #000;pointer-events:none}#pauseGraphics{margin-bottom:12px}

/* the lobby and the count */
#btLobby .bx{${PLATE};${BAR}}#btLobby h2{${TITLE};font-size:28px}#btLobby p{font:500 15px/1.45 ${FONT};color:#e6e0d2}#btLobby label{font:500 13px/1.3 ${FONT};letter-spacing:0;color:${DIM}}
#btLobby input{border-color:${LINE};background:rgba(4,7,9,.6);border-radius:8px;font:600 16px/1.3 ${FONT}}#btLobby input:focus-visible,#btLobby button:focus-visible{outline:2px solid #ffe9b4}
#btLobby .code{font:600 40px/1 ${BIG};color:${GOLD}}#btLobby li{${ROW}}#btLobby li.me{${ON}}#btLobby li.empty{color:#a59a80}#btLobby .say{color:${GOLD}}#btLobby .bad{color:${RED}}
#btCount{${PLATE};font:600 20px/1.3 ${BIG};color:${GOLD}}
.ls-payout-card{width:min(440px,94vw);max-height:96vh;overflow:auto;padding:22px 24px;${BAR}}.ls-payout-title{font:600 30px/1.12 ${BIG};color:#fff;margin:5px 0 12px}
.ls-payout-rows{gap:0;font:500 15px/1.4 ${FONT};color:#e6e0d2}.ls-payout-rows>div{gap:18px;padding:9px 0;border-bottom:1px solid ${SOFT}}.ls-payout-rows strong{font-weight:600;color:#fff;white-space:nowrap}
.ls-payout-rows .ls-pay-total{align-items:baseline;font:600 16px/1.3 ${FONT};color:#fff;padding-top:13px}.ls-pay-total strong{font:600 32px/1 ${BIG};color:${GOLD}}

/* the water, the escape, the dawn */
#seaHud{font-family:${FONT}!important}#seaHud header,#seaHud footer{${PLATE};padding:10px 18px}#seaHud header{color:${GOLD};letter-spacing:0;font-weight:600}#seaHud small{color:#e6e0d2;font-family:${FONT}}#seaHud label{background:rgba(9,14,18,.8);border:1px solid ${LINE};color:#fff}#seaHud .skip{font-family:${FONT};letter-spacing:0;color:#e6e0d2}#seaHud h1{font-family:${BIG};font-weight:600;color:${GOLD}}

@media(max-width:1000px),(max-height:640px){.ls-panel{padding:14px 16px;gap:10px;max-height:94vh}.ls-front{top:9vh}.ls-when{margin-bottom:16px}.ls-menu button{padding:5px 14px;font-size:18px}.ls-pp-dial svg{width:150px;height:150px}.ls-safe-dial-wrap svg{width:180px;height:180px}.ls-social-quote{font-size:15px}#plKeys{gap:4px 10px;font-size:13px}.ls-payout-card{padding:16px 18px}.ls-payout-rows>div{padding:6px 0}}
@media(max-width:760px){.ls-stage .ls-panel,.ls-stage[data-page=disguises] .ls-panel{left:10px;right:10px;width:auto;top:auto;bottom:10px;transform:none;max-height:58vh}.ar-pause-grid{grid-template-columns:1fr}.ar-controls-list{border:0;padding:0}#lsSafe{place-items:end center;padding:0 0 2vh}}`;

const KEYS = [
  [['W', 'A', 'S', 'D'], 'Move'], [['Shift'], 'Run'], [['C'], 'Crouch'], [['Mouse'], 'Look round'], [['Q'], 'Look over the other shoulder'],
  [['E'], 'Talk, take, open, hide, board'], [['F'], 'Pick a pocket, search a body'], [['V'], 'Kill, up close'],
  [['Hold E'], 'More with a person: study, poison, knock out, accuse'], [['Space'], 'Roll, while you run or with a gun on you'],
  [['1', '2', '3'], 'The three powers you carry'], [['B'], 'Follow somebody'], [['Hold F'], 'Pick a lock'], [['A', 'D'], 'In turn, to struggle free'],
  [['J'], 'Notes'], [['M'], 'Deck plan'], [['N'], 'Mute'], [['H'], 'Hide the screen'],
];
const node = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };

export function dressPanels() {
  const css = node('style', CSS.replace(/(^|[},(]\s*)(#(?:ogTalk|btLobby|btCount|evHeard|lsPick|seaHud)\b)/gm, '$1body $2'));   // these bring their own styles later on
   css.id = 'panel-style'; document.head.append(css);
  const list = document.querySelector('.ar-controls-living');
  if (list) { const dl = node('dl'); dl.id = 'plKeys'; dl.style.margin = 0; for (const [keys, what] of KEYS) { const dt = node('dt'); dt.append(...keys.map((k) => node('kbd', k))); dl.append(dt, node('dd', what)); } list.replaceChildren(dl); }
  document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="plBrass"><stop offset=".45" stop-color="#a98643"/><stop offset=".8" stop-color="#dfc07c"/><stop offset="1" stop-color="#9a7738"/></radialGradient></defs></svg>');
}

/** Talk and pickpocket stand beside whoever they are about, turned a little towards you. Called every frame. */
export function placePanels(L) {
  const who = L.social.open ? [L.social.target, L.dom.socialModal] : L.pickpocket.open ? [L.pickpocket.target, L.dom.ppModal] : null;
  if (!who) { placePanels.x = null; return; }
  const [n, modal] = who, card = modal.firstElementChild, W = innerWidth, H = innerHeight, w = card.offsetWidth, h = card.offsetHeight, v = (placePanels.v ||= L.camera.position.clone());
  v.copy(n?.root?.position || n?.pos || L.player.position); v.y += 1.45; v.project(L.camera);
  const seen = v.z < 1 && Math.abs(v.x) < 1, px = seen ? (v.x + 1) * W / 2 : W * .5, far = L.camera.position.distanceTo(n?.root?.position || L.player.position), gap = Math.min(W * .16, Math.max(70, H * .42 / Math.max(1, far)));
  const right = px + gap + w < W - 14 || px < W / 2, x = Math.max(14, Math.min(W - w - 14, right ? px + gap : px - gap - w)), y = Math.max(14, Math.min(H - h - 14, H * .46 - h / 2));
  if (placePanels.x == null || Math.abs(x - placePanels.x) > 220) placePanels.x = x; else placePanels.x += (x - placePanels.x) * .15;
  card.style.transformOrigin = right ? '0 50%' : '100% 50%';
  card.style.transform = `translate(${placePanels.x.toFixed(1)}px,${y.toFixed(1)}px) perspective(1100px) rotateY(${right ? -6 : 6}deg)`;
}

const NAMES = { hall: 0, service: 0, stores: 0, lift_lobby: 0, cabins: 0 };
/** The whole deck, ink on parchment, bow to the left. Rooms, stairs, boats, your goal and you: never people. */
export function drawDeck(canvas, ship, deck, player, goal, boats) {
  if (canvas.width !== 1840) { canvas.width = 1840; canvas.height = 700; }
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, rooms = (ship.roomsByDeck.get(deck) || []).filter((r) => r.polygon?.length > 2);
  c.setTransform(1, 0, 0, 1, 0, 0); const g = c.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, W * .6); g.addColorStop(0, '#d6cdac'); g.addColorStop(.75, '#bdb38f'); g.addColorStop(1, '#8f8564'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (!rooms.length) return;
  let a = Infinity, b = -Infinity, l = Infinity, r = -Infinity; for (const q of rooms) for (const [x, z] of q.polygon) { a = Math.min(a, z); b = Math.max(b, z); l = Math.min(l, x); r = Math.max(r, x); }
  if (deck === 'Boat') { l -= 2; r += 2; }
  if (FAIR) [a, b, l, r] = [l, r, -b, -a];   // the grounds run east and west: north is up
  const K = Math.min((W - 150) / (b - a), (H - 120) / (r - l)), ox = W / 2 - (a + b) / 2 * K, oy = H / 2 + (l + r) / 2 * K, at = FAIR ? (x, z) => [ox + x * K, oy + z * K] : (x, z) => [ox + z * K, oy - x * K];
  c.lineJoin = 'round'; c.strokeStyle = '#3a3222';
  for (const q of rooms) { c.beginPath(); q.polygon.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](...at(x, z))); c.closePath(); c.fillStyle = q.id === player.currentRoom?.id && deck === player.currentDeck ? '#f1e8c6' : q.access === 'crew' ? '#9b8f6b' : '#cbc19c'; c.fill(); c.lineWidth = 2.4; c.stroke(); }
  c.strokeStyle = '#ded4b0'; c.lineWidth = 5;
  for (const q of ship.portalsByDeck.get(deck) || []) { const w = Math.min(q.width || 1, 20) / 2, f = q.facing || 0, x = Math.cos(f) * w, z = -Math.sin(f) * w; c.beginPath(); c.moveTo(...at(q.pos[0] - x, q.pos[2] - z)); c.lineTo(...at(q.pos[0] + x, q.pos[2] + z)); c.stroke(); }
  c.strokeStyle = '#3a3222'; c.lineWidth = 2;
  treads(c, ship, deck, at, K);
  if (deck === 'Boat') for (const [x, z] of boats || []) { const [X, Y] = at(x, z); c.beginPath(); c.ellipse(X, Y, 3.7 * K, 1.15 * K, 0, 0, 7); c.fillStyle = '#efe6c6'; c.fill(); c.stroke(); }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const q of rooms) {                                        // names only where they fit
    if (q.kind in NAMES) continue; const zs = q.polygon.map((p) => p[1]), xs = q.polygon.map((p) => p[0]), dz = (Math.max(...zs) - Math.min(...zs)) * K, dx = (Math.max(...xs) - Math.min(...xs)) * K, w = (FAIR ? dx : dz) - 14, h = FAIR ? dz : dx;
    const words = q.name.split(' · ')[0].split(',')[deck === 'Boat' && /^Boat deck,/.test(q.name) ? 1 : 0].trim().replace(/^(First|Second|Third)-class /, '').replace(/^./, (s) => s.toUpperCase()).split(' '); c.font = '600 21px ' + FONT;
    const rows = []; for (const t of words) { const s = rows.length ? rows[rows.length - 1] + ' ' + t : t; if (rows.length && c.measureText(s).width <= w) rows[rows.length - 1] = s; else rows.push(t); }
    if (rows.some((t) => c.measureText(t).width > w) || rows.length * 24 > h - 8) continue;
    const [X, Y] = at((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...zs) + Math.min(...zs)) / 2); c.fillStyle = '#2f2616'; rows.forEach((t, i) => c.fillText(t, X, Y + (i - (rows.length - 1) / 2) * 24));
  }
  c.font = '600 22px ' + FONT; c.fillStyle = '#3a2a14'; c.textAlign = 'left'; c.fillText(FAIR ? '▴ North' : '◂ Bow', 22, H - 26); c.textAlign = 'right'; c.fillText(FAIR ? 'Lake Michigan ▸' : 'Stern ▸', W - 22, H - 26);
  const lift = liftOn(ship, deck); if (lift) liftTag(c, ...at(lift.x, lift.z), 17, FONT);
  for (const e of stairsOn(ship, deck)) tag(c, ...at(e.x, e.z), e, 24, FONT);
  c.font = '600 20px ' + FONT; c.textAlign = 'center'; c.fillStyle = '#3a2a14'; c.fillText('▲ stairs up   ·   ▼ stairs down   ·   ' + (FAIR ? 'the tag names where they take you' : 'the letter is the deck they take you to') + '   ·   darker steps are the crew’s', W / 2, H - 26);
  if (FAIR && deck === 'Fair') for (const q of ship.goals?.() || []) { const [X, Y] = at(q.pos[0], q.pos[2]); c.font = '700 20px ' + FONT; const w = c.measureText(q.name).width + 20, x0 = Math.max(8, Math.min(W - w - 8, X - w / 2)); c.fillStyle = '#7d2317'; c.fillRect(x0, Y + 13, w, 28); c.beginPath(); c.arc(X, Y, 9, 0, 7); c.fill(); c.fillStyle = '#fff3d0'; c.textAlign = 'center'; c.fillText(q.name, x0 + w / 2, Y + 28); }
  if (goal?.deck === deck) { const [X, Y] = at(goal.pos[0], goal.pos[2]); c.beginPath(); c.arc(X, Y, 11, 0, 7); c.fillStyle = GOLD; c.fill(); c.lineWidth = 3; c.strokeStyle = '#3a2a14'; c.stroke(); }
  if (player.currentDeck === deck) { const f = player.facing || 0; c.save(); c.translate(...at(player.position.x, player.position.z)); c.rotate(FAIR ? Math.atan2(Math.sin(f), -Math.cos(f)) : Math.atan2(-Math.sin(f), Math.cos(f)) + Math.PI / 2); c.beginPath(); c.moveTo(0, -20); c.lineTo(14, 14); c.lineTo(0, 6); c.lineTo(-14, 14); c.closePath(); c.lineWidth = 5; c.strokeStyle = '#fff3d0'; c.stroke(); c.fillStyle = '#a3301f'; c.fill(); c.restore(); }
}
