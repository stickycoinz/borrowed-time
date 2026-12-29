// Borrowed Time · Living Ship: ONE GLASS. Celia Venn, a glassworks heiress, has a bet on you, and one glass.
//
//   THE BAR    A card reaches you soon after you come aboard: Palm Court, A Deck. Stand at the bar and she speaks first.
//              Frank Bell, the barman, will tell you about her if you ask for a minute, and send someone if you ask that too.
//   THE SUITE  B Deck. One glass on the table and it is poisoned. She watches you, then goes to listen at the door for
//              a few seconds, and back again. Make her pour herself one, swap the glasses behind her back, and drink:
//              she goes to sleep and the room is yours. Or take the diamond comb or the freight bill unseen and leave.
//              Dawdle, or be caught at it, and she stops being kind.
//   THE CAGE   Drink the wrong glass and you wake on the Lower Deck after the alarm, behind bars. She comes back to finish
//              it. Work the feeding hatch loose (F): a little and you fit without your haul, a lot and you keep it.
//              Whoever you warned, rang for or woke may come. Nobody comes, and you are still there: she kills you.
//   THE WORD   Her card, or Frank in exchange for the freight bill, gives you tonight's word for THE RED ROOM (E Deck,
//              Stewards' stores). It changes every voyage. Say the wrong one and the doorman knows your face.
//   Say no to her and she picks somebody else. He is down there from then on, and grateful if you get him out.
//
// The recorded lines are the old story's (assets/story, "nightcap"). Lines without a recording are text only: T('Name', '...').
import { THREE as THREE_, loadGLB } from './three.js?v=20261223-wheel1';
import { aaaSet } from './ShipTextures.js?v=20261223-wheel1';
import { walk } from './Social.js?v=20261223-wheel1';
import { RED_SOLIDS, wearMask } from './RedRoom.js?v=20261223-wheel1';
import { floodDepth } from './ShipTilt.js?v=20261223-wheel1';
import { BOATS_OPEN } from './Sinking.js?v=20261223-wheel1';

const THREE = THREE_;
const DIR = './assets/story/oneglass/';
const CARD_AT = 6, LAST_CALL = 132, LATE = 205;             // ship's clock (three real seconds each)
const BAR = { celia: [4.3, -8.5], frank: [6.35, -10.02], you: [3.45, -8.0] };
const SUITE = ['B.corridor', 'B.sitting', 'B.suite', 'B.bath', 'B.pantry'];
const DOOR = 'B.suite.entrance', INNER = 'B.corridor.sitting';
const TABLE = [6.45, -3.75], DESK = [7.5, -5.0], AT_DESK = [6.8, -5.0];
const WATCH = [6.45, -2.72], LISTEN = [4.72, -1.35], ARRIVE = [5.25, -1.95], BED = [7.25, -2.05];
const PATIENCE = 95, WATCH_SEC = [6.5, 9.5], AWAY_SEC = [5, 6.5];
const CAGE = [-5, 35], CHAIR = [-4.75, 37.35], STAIR = [-9.88, 39.1], WAKE = 176;
const BACK_IN = 38, SHAKEN = 20, SLIP = 12, WIDE = 44;      // real seconds: she returns; extra if you rattled her; hatch
const RED = 'E.stores.door', RED_ROOM = 'E.stores';
const WORDS = ['conservatory', 'magpie', 'candlewick', 'tourmaline', 'nightingale', 'half-crown', 'isinglass', 'pomegranate', 'larkspur', 'Tuesday'];
const V = (k) => ({ k });
const T = (who, text) => ({ who, text });
const money = (v) => '$' + Math.round(v).toLocaleString('en-US');
const rnd = (a, b) => a + Math.random() * (b - a);
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export class OneGlass {
  constructor(L) {
    this.L = L; this.voices = null; this.models = null; this.src = null;
    this.on = false;
    this._dom();
    this._clear();
    fetch('./assets/story/voice-by-key.json').then((r) => r.json()).then((v) => { this.voices = v; }).catch((e) => console.warn('[OneGlass] voices', e));
  }

  _clear() {
    this.bet = this.carded = true; this.cardAt = CARD_AT; this.vacant = this.held4 = this.quietly = false; this.pikeMan = null;   // set by Nightcap.js: is the bet on you, is the suite empty
    this.stage = 'off'; this.has = new Set(); this.talk = null; this.path = []; this.held = false;
    this.t = 0; this.patience = PATIENCE; this.mood = 'watch'; this.moodT = 6; this.hold = 0; this.holdId = null;
    this.hatch = 0; this.back = 0; this.helper = null; this.pike = null; this.near = 0; this.swapT = 0; this.haulWas = 0;
    this.knowsWord = false; this.refused = null; this.missed = 0; this.remark = 0; this.dizzy = 0; this.stuck = 0; this.nod = 0; this.toldSlip = false; this.first = 0;
  }

  // ---------------------------------------------------------------- screen
  _dom() {
    const css = document.createElement('style');
    css.textContent = `
#ogTalk{position:fixed;left:50%;bottom:5.5vh;transform:translateX(-50%);width:min(640px,92vw);z-index:47;color:#fff4dc;font:500 17px/1.45 Georgia,'Times New Roman',serif;background:linear-gradient(180deg,rgba(18,10,8,.80),rgba(18,10,8,.93));border:1px solid rgba(217,181,107,.55);padding:15px 20px 14px;box-sizing:border-box;max-height:62vh;overflow:auto}
#ogTalk[hidden],#ogNote[hidden]{display:none}
body:has(#ogTalk:not([hidden])) #mingleTip{visibility:hidden}
#ogTalk .og-who{font:600 11px/1 system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#d9b56b;margin-bottom:7px}
#ogTalk .og-line{min-height:1.45em}
#ogTalk .og-skip{font:500 11px/1 system-ui,sans-serif;color:#bfae8d;margin-top:8px;letter-spacing:.05em}
#ogTalk button{display:flex;gap:12px;align-items:baseline;width:100%;text-align:left;margin-top:7px;padding:9px 12px;background:rgba(217,181,107,.08);border:1px solid rgba(217,181,107,.35);color:#fff4dc;font:inherit;font-size:16px;cursor:pointer}
#ogTalk button:hover,#ogTalk button:focus-visible{background:rgba(217,181,107,.22);outline:none}
#ogTalk button kbd{font:600 12px/1 system-ui,sans-serif;color:#d9b56b}
#ogTalk .og-bar{height:4px;margin-top:11px;background:rgba(255,255,255,.12)}#ogTalk .og-bar i{display:block;height:100%;background:#e0674b;width:100%}
#ogFade{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:46;transition:opacity .7s}
#ogDrug{position:fixed;inset:0;pointer-events:none;z-index:44;opacity:0;background:radial-gradient(ellipse at center,rgba(10,0,4,0) 18%,rgba(10,0,4,.72) 62%,#000 100%)}
#ogNote{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-.6deg);width:min(430px,88vw);z-index:47;background:#eadfc4;color:#2a2018;padding:26px 30px 22px;font:500 16px/1.5 Georgia,serif;box-shadow:0 18px 60px rgba(0,0,0,.65);box-sizing:border-box}
#ogNote h3{font:700 19px/1.2 Georgia,serif;margin:0 0 4px;letter-spacing:.04em}#ogNote hr{border:0;border-top:1px solid #8d7a5a;margin:10px 0}#ogNote small{display:block;margin-top:14px;font:600 11px/1 system-ui,sans-serif;letter-spacing:.08em;color:#6b5a40}
#ogPin{z-index:20}`;
    document.head.append(css);
    const el = (id) => { const d = document.createElement('div'); d.id = id; document.body.append(d); return d; };
    this.fade = el('ogFade'); this.drug = el('ogDrug');
    this.note = el('ogNote'); this.note.hidden = true;
    this.ui = el('ogTalk'); this.ui.hidden = true; this.ui.setAttribute('role', 'dialog'); this.ui.setAttribute('aria-live', 'polite');
    this.ui.innerHTML = '<div class="og-who"></div><div class="og-line"></div><div class="og-opts"></div><div class="og-skip">E · next</div><div class="og-bar"><i></i></div>';
    this.u = { who: this.ui.children[0], line: this.ui.children[1], opts: this.ui.children[2], skip: this.ui.children[3], bar: this.ui.children[4] };
  }

  /** The player can't walk, use things or open the wheel. */
  get busy() { return this.held || !!this.talk && !this.talk.free || !this.note.hidden; }

  get caged() { return ['black', 'cage', 'trapped'].includes(this.stage); }

  /** E or F means something of ours here, so no other label may float over it. */
  get owns() { return this.busy || !!(this.stage !== 'off' && this.L.mode === 'live' && ((r) => r?.e || r?.f)(this._reach())); }

  // ---------------------------------------------------------------- talking
  _voice(k) { return this.voices?.['nightcap|' + k] || this.voices?.[k] || null; }

  /** Say lines one after another, then done(). free: a remark in passing, you keep walking. */
  say(lines, done, free = false) {
    this.talk = { lines, i: -1, done, free, opts: null };
    this._next();
  }

  _next() {
    const t = this.talk; if (!t) return;
    if (++t.i >= t.lines.length) { this.talk = null; this.ui.hidden = true; this._quiet(); t.done?.(); return; }
    const l = t.lines[t.i], v = l.k ? this._voice(l.k) : this.L.evening?.spoken(l.who, l.text) || null, text = v?.text || l.text || '';
    if (!(v?.speaker === 'Player' || l.k?.includes('|player|'))) this.last = [v?.speaker || l.who, text];
    t.left = v ? v.seconds + 0.45 : 1.3 + text.length * 0.052;
    this._show(v?.speaker === 'Player' || l.k?.includes('|player|') ? 'You' : v?.speaker || l.who, text);
    this.u.opts.replaceChildren(); this.u.skip.hidden = t.free; this.u.bar.hidden = true;
    this._play(v, t);
  }

  _show(who, text) { this.ui.hidden = false; this.u.who.textContent = who || ''; this.u.line.textContent = text ? '“' + text.replace(/^“|”$/g, '') + '”' : ''; }

  async _play(v, t) {
    this._quiet();
    const a = this.L.audio; if (!v || !a || a.muted) return;
    const at = t.i, no = this.playNo = (this.playNo || 0) + 1;
    try {
      a.unlock?.();
      const r = await fetch('./assets/story/audio/' + v.path.split('/').pop().replace('.wav', '.ogg'));
      if (!r.ok) throw Error('no recording');
      const buf = await a.ctx.decodeAudioData(await r.arrayBuffer());
      if (no !== this.playNo || this.talk !== t || t.i !== at) return;
      const s = a.ctx.createBufferSource(); s.buffer = buf; s.connect(a.compressor); s.start();
      this.src = s; t.left = buf.duration + 0.4;
    } catch (e) { console.warn('[OneGlass] reading instead', v.path, e.message); }
  }

  _quiet() { this.playNo = (this.playNo || 0) + 1; try { this.src?.stop(); } catch { /* already over */ } this.src = null; }

  /** opts: [{k or text, then}]. sec: a clock on the answer, late() when it runs out. */
  ask(opts, { sec = 0, late, who, line } = {}) {   // with nothing given, the last thing said to you stays up
    if (line == null) [who, line] = this.last || ['', ''];
    opts = opts.filter(Boolean);
    const t = this.talk = { opts, sec, all: sec, late, free: false };
    this._show(who, line);
    this.u.skip.hidden = true; this.u.bar.hidden = !sec;
    this.u.opts.replaceChildren(...opts.map((o, i) => {
      const b = document.createElement('button'), k = document.createElement('kbd'), s = document.createElement('span');
      k.textContent = i + 1; s.textContent = o.k ? '“' + (this._voice(o.k)?.text || '') + '”' : o.text;
      b.append(k, s); b.onclick = () => { if (this.talk === t) this._pick(i); };
      return b;
    }));
  }

  _pick(i) {
    const o = this.talk?.opts?.[i]; if (!o) return;
    this.talk = null; this.ui.hidden = true;
    if (o.k) this.say([V(o.k)], o.then); else o.then?.();
  }

  /** The panel goes away with the voyage (LivingSlice._closeSocial calls this). */
  shut() {
    this.talk = null; this.ui.hidden = true; this.note.hidden = true; this.held = false; this._quiet();
    this.fade.style.opacity = 0; this._sober();
  }

  _sober() { this.dizzy = 0; this.drug.style.opacity = 0; const c = document.querySelector('canvas'); if (c && this._blurred) { c.style.filter = ''; this._blurred = false; } }

  // ---------------------------------------------------------------- voyage
  newVoyage() {
    this.shut();
    this._freeCage();
    this._clear();
    const L = this.L, C = L.casting, M = L.npcManager;
    this._props();
    const word = Math.floor(Math.random() * WORDS.length), others = WORDS.filter((_, i) => i !== word).sort(() => Math.random() - 0.5).slice(0, 3);
    this.word = WORDS[word]; this.words = [this.word, ...others].sort(() => Math.random() - 0.5);
    this.worth = Math.round(rnd(2400, 3200) / 50) * 50;
    this.celia = C.take(true);
    if (!this.celia) return;
    if (!['Casino', 'Dining'].includes(this.celia.bt29?.tpl.name)) M.attachBT29(this.celia, 'Casino');
    this._put(this.celia, 'A', ...BAR.celia, -2.4);   // a guest like any other until she speaks (_bar, Nightcap.js)
    this.frank = M.npcs.find((n) => n.role === 'waiter' && n.id >= 13 && !n.transit && !n.casinoGuest && !n.seated && !n.hunting && !C.kept.has(n) && n.deck === 'A') ||
      M.npcs.find((n) => n.role === 'waiter' && n.id >= 13 && !n.transit && !n.casinoGuest && !n.seated && !n.hunting && !C.kept.has(n));
    if (this.frank) { this._keep(this.frank); M.attachBT29(this.frank, 'Porter'); this._put(this.frank, 'A', ...BAR.frank, 0, 'Bartender'); }
    this.jo = null;
    this._redRoom();
    this._dressSuite(false);
    L.interaction.keysHeld.delete('B.suite');
    this.stage = 'bar';
  }

  /** Remember who someone was; Casting.release gives it back before the next voyage. */
  _keep(n) {
    const C = this.L.casting; if (C.kept.has(n)) return;
    const p = n._pre || n;
    C.kept.set(n, { pos: p.pos.clone(), name: p.name, deck: p.deck, routine: p.routine, stopIdx: p.stopIdx, waitTimer: 0, speed: p.speed, isStaticCrowd: p.isStaticCrowd, facing: n.facing, seated: !!p.seated });
  }

  _put(n, deck, x, z, h, name) {
    n.deck = deck; n.pos.set(x, this.L.shipLoader.getDeckFloor(deck), z); n.root.position.copy(n.pos);
    n.facing = n.model.rotation.y = h; if (name) n.name = name;
    Object.assign(n, { isStaticCrowd: true, seated: false, seatHipFixed: undefined, down: 0, stashed: null, huntSpeed: 0, waitTimer: 0, _leg: null, climbing: false, out: false, leaveAt: undefined, stay: null, hold: null, held: false, lookLure: false });
  }

  _redRoom() {
    const L = this.L, S = L.shipLoader, d = S.portalsById.get(RED), room = S.roomsById.get(RED_ROOM);
    if (!d || !room) return;
    this.redRoles ??= d.roles;
    d.locked = true; d.key = 'redroom'; d.roles = [];
    room.access = 'crew';
    L.interaction.setDoorOpen?.(RED, false);
    // Three people already know the word.
    this.masks?.forEach((m) => m.removeFromParent()); this.masks = [];
    const y = S.getDeckFloor('E'), at = [[4.7, -9.4, 0.4], [5.6, -9.2, -1.2], [7.3, -5.6, 2.2]];
    this.members = at.map(([x, z, h], i) => {
      const n = L.casting.take(i === 1 ? true : i === 0 ? false : null); if (!n) return null;
      const [fx, fz] = L.npcManager._nearestFree(x, y, z);
      this._put(n, 'E', fx, fz, h, ['A Gentleman in a Mask', 'A Lady in a Mask', 'A Regular'][i]);
      const m = wearMask(n); if (m) this.masks.push(m);
      return n;
    });
    // Anybody whose round took them through the stores goes round the outside tonight.
    const inside = (s) => s.pos && (s.deck || 'E') === 'E' && s.pos[0] > 0.1 && s.pos[0] < 11 && s.pos[2] > -11 && s.pos[2] < -4;
    for (const n of L.npcManager.npcs) {
      if (n.deck !== 'E' || this.members.includes(n) || !n.routine?.some(inside)) continue;
      const rest = n.routine.filter((s) => !inside(s));
      this._keep(n);
      n.routine = rest.length > 1 ? rest : [{ pos: [-1, y, -3], heading: 0, wait: 6 }, { pos: [-1, y, 6], heading: Math.PI, wait: 6 }];
      n.stopIdx = 0; n._leg = null;
      if (inside({ pos: [n.pos.x, 0, n.pos.z] })) { n.pos.set(-1, y, -3); n.root.position.copy(n.pos); }
    }
  }

  // ---------------------------------------------------------------- things
  _props() {
    if (this.group) return;
    const L = this.L, g = this.group = new THREE.Group(); g.name = 'OneGlass'; L.scene.add(g);
    this.suiteG = new THREE.Group(); this.holdG = new THREE.Group(); g.add(this.suiteG, this.holdG);
    this.suiteG.visible = this.holdG.visible = false;
    const iron = new THREE.MeshStandardMaterial({ name: 'OneGlass iron', color: 0x8d8a86, metalness: 0.7, roughness: 0.9 });
    const wood = new THREE.MeshStandardMaterial({ name: 'OneGlass timber', color: 0x9a8468, roughness: 1 });
    const si = aaaSet('wrought_iron', { normal: true }), sw = aaaSet('oak_planks', { normal: true });
    Object.assign(iron, { map: si.map, roughnessMap: si.rough, normalMap: si.nrm }); Object.assign(wood, { map: sw.map, roughnessMap: sw.rough, normalMap: sw.nrm });
    const crystal = new THREE.MeshStandardMaterial({ name: 'OneGlass crystal', color: 0xeaf4f6, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 });
    const drink = new THREE.MeshStandardMaterial({ name: 'OneGlass drink', color: 0xb4581a, roughness: 0.12, transparent: true, opacity: 0.88 });
    const gold = new THREE.MeshStandardMaterial({ name: 'OneGlass gold', color: 0xe2b45e, metalness: 1, roughness: 0.3 });
    const stones = new THREE.MeshStandardMaterial({ name: 'OneGlass diamond', color: 0xffffff, metalness: 0.25, roughness: 0.03, envMapIntensity: 2.6, emissive: 0x9fb6c8, emissiveIntensity: 0.18 });
    const paint = (o, f) => { const c = o.clone(true); c.traverse((m) => { if (m.isMesh) { m.material = f(m.material?.name || m.name); m.castShadow = m.receiveShadow = true; } }); return c; };
    const cageMat = (s) => (/floor/i.test(s) ? wood : iron);
    const load = (f) => loadGLB(DIR + f).then((r) => r.scene);
    this.ready = Promise.all([load('cage.glb'), load('cage_door.glb'), load('cage_hatch.glb'), load('glass.glb'), load('comb.glb'), load('bag.glb'), loadGLB('./assets/props/v2/pack-b/aaa_dining_chair_velvet.glb').then((r) => r.scene)])
      .then(([cage, door, hatch, glass, comb, bag, chair]) => {
        const y = L.shipLoader.getDeckFloor('Lower');
        const c = this.cage = new THREE.Group(); c.position.set(CAGE[0], y - 0.108, CAGE[1]);
        c.add(paint(cage, cageMat));
        this.door = paint(door, cageMat); this.door.position.set(0.8, 0, 0.85);
        this.flap = paint(hatch, cageMat); this.flap.position.set(0, 0.74, -0.85);
        c.add(this.door, this.flap);
        this.chair = chair.clone(true); this.chair.position.set(CHAIR[0], y, CHAIR[1]); this.chair.rotation.y = Math.PI;
        this.holdG.add(c, this.chair);
        const mk = () => { const o = paint(glass, (s) => (/drink/i.test(s) ? drink : crystal)); o.traverse((m) => { if (m.isMesh && m.material === drink) o.userData.drink = m; m.castShadow = false; }); return o; };
        this.yours = mk(); this.hers = mk();
        this.comb = paint(comb, (s) => (/diamond/i.test(s) ? stones : gold)); this.comb.rotation.set(-1.25, 0.6, 0);
        this.comb.scale.setScalar(1.25);
        this.bill = this._paper();
        const silk = new THREE.MeshStandardMaterial({ name: 'OneGlass silk', color: 0x2a0a14, roughness: 0.62 }), beads = new THREE.MeshStandardMaterial({ name: 'OneGlass beads', color: 0xd9cfc0, metalness: 0.55, roughness: 0.25 });
        const purse = () => paint(bag, (s) => (/silk/i.test(s) ? silk : /bead/i.test(s) ? beads : gold));
        this.bag = purse(); this.bag.scale.setScalar(1.15); this.purse = purse(); this.purse.scale.setScalar(1.15); this.purse.rotation.y = 0.7;
        this.suiteG.add(this.purse, this.yours, this.hers, this.comb, this.bill); this.holdG.add(this.bag);
        this._dressSuite(this.stage === 'suite');
      }).catch((e) => console.warn('[OneGlass] props', e));
    // Cage walls. They don't stop the camera or anybody's eyes.
    const W = L.npcManager.collisionWorld, y = L.shipLoader.getDeckFloor('Lower') + 1.05, [cx, cz] = CAGE;
    const solid = (id, x, z, w, d) => { const s = W.addSolid({ id: 'oneglass.' + id, deck: 'Lower', type: 'solid', center: [x, y, z], size: [w, 2.1, d] }); s.occludesCamera = false; return s; };
    solid('left', cx - 0.95, cz, 0.06, 1.76); solid('right', cx + 0.95, cz, 0.06, 1.76); solid('back', cx, cz - 0.85, 1.96, 0.06);
    solid('front', cx - 0.535, cz + 0.85, 0.83, 0.06); solid('post', cx + 0.875, cz + 0.85, 0.15, 0.06);
    this.gate = solid('door', cx + 0.34, cz + 0.85, 0.92, 0.06);
    const ey = L.shipLoader.getDeckFloor('E');
    for (const r of RED_SOLIDS) W.addSolid({ id: r.id, deck: 'E', type: 'solid', center: [r.x, ey + r.h / 2, r.z], size: [r.w, r.h, r.d] }).occludesCamera = r.h > 1.2;
    const s = W.addSolid({ id: 'oneglass.chair', deck: 'Lower', type: 'solid', center: [CHAIR[0], y - 0.55, CHAIR[1]], size: [0.44, 1, 0.48] }); s.occludesCamera = false;
  }

  _paper() {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 340; const x = cv.getContext('2d');
    x.fillStyle = '#e3d6b6'; x.fillRect(0, 0, 256, 340); x.fillStyle = '#3a2c1f'; x.textAlign = 'center';
    { x.font = 'bold 21px Georgia'; x.fillText('FREIGHT', 128, 44); x.fillRect(24, 58, 208, 2); x.font = '14px Georgia'; for (let i = 0; i < 8; i++) { x.globalAlpha = 0.55; x.fillRect(28, 84 + i * 26, 120 + (i * 53) % 78, 2); } }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.252), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide }));
    m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, 0.35, 0); return m;
  }

  /** Height of whatever is drawn at x, z on this deck (a table top), looking down from chest height. */
  _top(x, z, floor, fallback) {
    const key = [x, z, floor].join(), had = (this._tops ||= new Map()).get(key); if (had != null) return had;   // tables do not move, and looking costs a tenth of a second
    const rc = this._ray ||= new THREE.Raycaster();
    rc.set(new THREE.Vector3(x, floor + 1.35, z), new THREE.Vector3(0, -1, 0)); rc.far = 1.2;
    const all = this.L.scene.children.filter((c) => c !== this.group && c !== this.L.npcManager.group && c.visible && !/player/i.test(c.name));
    const h = rc.intersectObjects(all, true).find((o) => o.object.isMesh && !o.object.isSkinnedMesh && o.point.y > floor + 0.2);
    if (h) this._tops.set(key, h.point.y);
    return h ? h.point.y : floor + fallback;
  }

  _dressSuite(on) {
    if (!this.yours) return;
    const f = this.L.shipLoader.getDeckFloor('B');
    if (on) {
      const ty = this._top(TABLE[0], TABLE[1], f, 0.45), dy = this._top(DESK[0], DESK[1] + 0.42, f, 0.76);
      this.spotA = new THREE.Vector3(TABLE[0] - 0.13, ty, TABLE[1] + 0.1); this.spotB = new THREE.Vector3(TABLE[0] + 0.13, ty, TABLE[1] - 0.12);
      this.yours.position.copy(this.spotA); this.hers.position.copy(this.spotB);
      this.comb.position.set(DESK[0] - 0.12, dy + 0.03, DESK[1] + 0.5); this.bill.position.set(DESK[0] - 0.06, dy + 0.004, DESK[1] + 0.32);
      this.purse.position.set(TABLE[0] + 0.02, ty, TABLE[1] - 0.29);
      this.yours.userData.drink.visible = this.hers.userData.drink.visible = true;
    }
    this.suiteG.visible = on;
    this.yours.visible = on; this.hers.visible = on && this.has.has('poured'); this.comb.visible = on && !this.has.has('comb'); this.bill.visible = on && !this.has.has('bill'); this.purse.visible = on && !this.has.has('bag');
  }

  /** Chin on her chest. Added on top of whatever the sitting clip did this frame. */
  _nod(dt) {
    const n = this.celia, b = n.headB ||= this._head(n); if (!b || !n.visible) return;
    this.nod = Math.min(0.62, (this.nod || 0) + dt * 0.25);
    if (this.nodQ && this.nodQ.angleTo(b.quaternion) < 1e-5) return;
    b.quaternion.multiply((this._nx ||= new THREE.Quaternion()).setFromEuler(new THREE.Euler(this.nod, 0, this.nod * 0.25)));
    (this.nodQ ||= new THREE.Quaternion()).copy(b.quaternion);
  }

  _head(n) { let h = null; n.root.traverse((o) => { if (o.isBone && /Head$/.test(o.name)) h = o; }); return h; }

  // ---------------------------------------------------------------- the bar
  _role() { return this.L.player.role !== 'passenger'; }

  _bar() {
    const M = this.L.match; if (M?.on && M.world.glassSeat !== M.me) return M.world.glassAsk();   // she has one of you at a time
    this.has.add('met'); this.celia.name = 'Celia Venn'; if (this.frank) this.frank.name = 'Frank Bell';
    const coat = this._role() ? 'coat:0' : 'coat:1';
    const invite = () => this.say([V('invite.turn.0|host|'), V('invite.turn.1|wine|'), V('invite.turn.2|host|')], asked);
    const no = () => this.say([V('decline.turn.0|host|'), V('decline.turn.1|host|')], () => this._declined());
    const go = () => this._lead();
    const asked = () => this.ask([{ k: 'invite.choice.0.0|player|', then: go }, { k: 'invite.choice.1.0|player|', then: () => this._warn(go) },
      { k: 'invite.choice.2.0|player|', then: () => { this._leaveWord(); this._meet(); } }, { k: 'invite.choice.3.0|player|', then: no }]);
    this.say([V('flirt.turn.0|wine|'), V('flirt.turn.1|host|'), V('flirt.turn.2|wine|'), V('flirt.turn.3|host|')], () => this.ask([
      { k: 'flirt.choice.0.0|player|', then: invite },
      { k: 'flirt.choice.1.0|player|', then: () => this.say([V('odds.turn.0|host|' + coat), V('odds.turn.1|host|')], () => this.ask([{ k: 'odds.choice.0.0|player|', then: invite }, { k: 'odds.choice.1.0|player|', then: no }])) },
      { k: 'flirt.choice.2.0|player|', then: no }]));
  }

  _warn(go) {
    this.has.add('warned');
    this.say([V('warning.turn.0|wine|'), V('warning.turn.1|wine|')], () => this.ask([
      { k: 'warning.choice.0.0|player|', then: () => this.say([V('witness.turn.0|wine|')], () => { this._leaveWord(true); this.ask([{ text: 'Go up with her.', then: go }, { text: 'Let her go up first.', then: () => this._meet() }]); }) },
      { text: 'Go up with her.', then: go },
      { text: 'Leave her to it.', then: () => this.say([V('decline.turn.0|host|')], () => this._declined()) }]));
  }

  _leaveWord(quiet) { this.has.add('word left'); if (!quiet) this.L.hud?.showToast?.('Frank Bell writes the cabin number on the back of a bar chit'); }

  _declined(told) {
    const M = this.L.match; if (M?.on && !told) { if (M.isHost) M.world.glassSeat = null; else { M.net.ev('glass.no', {}, -1); M.world.glassSeat = null; this.stage = 'going'; return; } }
    this.stage = 'declined'; this.remark = 14;
    this._walk([[3.2, -7.6], [2.7, -5.8], [-1.5, -5.8]], () => { this.celia.stashed = true; });
  }

  /** She goes ahead; the door is open for you. */
  _meet() {
    const L = this.L; this.stage = 'meet'; this.meetT = 14;
    L.interaction.keysHeld.add('B.suite');
    this._walk([[3.2, -7.6], [2.7, -5.8], [-1.5, -5.8]], () => { this.celia.stashed = true; });
    L.hud?.showToast?.('Celia Venn · “The suite on B Deck, starboard side. I’ll leave the door on the latch.”');
  }

  async _lead() {
    const L = this.L; this.stage = 'going';
    this.held = true; this.fade.style.opacity = 1; const run = L.run;
    await this._wait(0.9);
    if (L.run !== run || L.mode !== 'live') return;
    const y = L.shipLoader.getDeckFloor('B');
    L.interaction.keysHeld.add('B.suite');
    try { await L.takedown?.teleport?.(ARRIVE[0], y, ARRIVE[1], 2.4, 'B'); } catch (e) { console.warn('[OneGlass]', e); }
    L.tpCam.snapTo(L.player.position, 2.4 - Math.PI);
    this._startSuite();
    await this._wait(0.4);
    this.fade.style.opacity = 0; this.held = false;
  }

  _wait(sec) { return new Promise((r) => setTimeout(r, sec * 1000)); }

  // ---------------------------------------------------------------- the suite
  _startSuite(walkedIn) {
    const L = this.L; this.stage = 'suite';
    this.patience = PATIENCE; this.mood = 'watch'; this.moodT = 999; this.path = [];
    if (!walkedIn) L.interaction.setDoorOpen(INNER, false, true);
    this._put(this.celia, 'B', ...WATCH, Math.PI);
    this._dressSuite(true); this.haulWas = L.run.haul;
    this.first = 0.9;
  }

  _toast() {
    this.moodT = rnd(...WATCH_SEC);
    this.say([V('suite.turn.0|host|'), V('suite.turn.1|host|')], () => this.L.hud?.showToast?.('One glass on the table, and it is yours. Her comb is on the desk. Now and then she goes to listen at the door.'));
  }

  /** She can see what your hands are doing. */
  get watching() {
    const n = this.celia, p = this.L.player.position; if (!n || this.stage !== 'suite') return false;
    const d = Math.max(0.01, flat(n.pos, p)), dot = ((p.x - n.pos.x) * Math.sin(n.facing) + (p.z - n.pos.z) * Math.cos(n.facing)) / d;
    return dot > 0.12 && (!this.L.raid?.clear || this.L.raid.clear(p, n.pos));
  }

  _suite(dt) {
    const L = this.L, p = L.player, n = this.celia, room = p.currentRoom?.id;
    if (this.first > 0) { if ((this.first -= dt) <= 0) { this.first = 0; this._toast(); } return; }
    if (this.talk || this.held || !this.note.hidden) { if (!this.path.length) this._face(n, Math.atan2(p.position.x - n.pos.x, p.position.z - n.pos.z), dt); return; }
    if (!SUITE.includes(room) && p.currentDeck === 'B' || p.currentDeck !== 'B') return this._left();
    // Helping yourself in front of her.
    if (L.run.haul > this.haulWas && this.watching) this.patience -= 30;
    this.haulWas = L.run.haul;
    this.patience -= dt;
    if (this.patience <= 0) return this._refuse();
    if ((this.moodT -= dt) <= 0 && !this.path.length) {
      if (this.mood === 'watch') { this.mood = 'away'; this.moodT = 99; this._walk([[5.3, -1.9], LISTEN], () => { this.moodT = rnd(...AWAY_SEC); this.look = -Math.PI / 2; }); }
      else { this.mood = 'watch'; this.look = null; this.moodT = 99; this._walk([[5.3, -1.9], WATCH], () => { this.moodT = rnd(...WATCH_SEC); }); }
    }
    if (!this.path.length) this._face(n, this.mood === 'away' ? this.look ?? -Math.PI / 2 : Math.atan2(p.position.x - n.pos.x, p.position.z - n.pos.z), dt);
  }

  _pour() {
    this.has.add('stalled');
    this.say([V('suite.choice.1.0|player|'), T('Celia Venn', 'You are careful. Very well. If it will settle you.')], () => {
      this.has.add('poured'); this.hers.visible = true; this.patience = Math.max(this.patience, 55);
      this.L.audio?.playDialTick?.();
      this.L.hud?.showToast?.('Now there are two glasses, and they look exactly alike');
    });
  }

  _swap() {
    if (this.watching) return this._caughtAt();
    this.has.has('swapped') ? this.has.delete('swapped') : this.has.add('swapped');
    this.swapT = 0.8; this.swapFrom = [this.yours.position.clone(), this.hers.position.clone()];
    this.L.audio?.playDialTick?.();
    this.L.hud?.showToast?.(this.has.has('swapped') ? 'The glasses are the other way round. Drink, and she will too.' : 'The glasses are back where she put them.');
  }

  _caughtAt() { this.patience = 0; this._refuse(); }

  _readBill() {
    const seen = this.watching;
    this.note.innerHTML = '<h3>WHITE STAR LINE · FREIGHT</h3>Southampton to New York<hr>Shipper: Miss C. Venn, Venn &amp; Sons Glassworks<br>One (1) barred enclosure, large animal<br>One (1) chair<br>Animal: <i>none declared</i><hr>Stow at the foot of the cargo stairs, Lower Deck.<br>Consignee will attend to it herself.<small>E · fold it into your coat</small>';
    this.note.hidden = false;
    this.noteDone = () => {
      this.has.add('bill'); this.bill.visible = false;
      if (!seen && !this.watching) { this.L.hud?.showToast?.('She has not noticed. The barman’s brother works for the Venns: he may want to see this.'); return; }
      this.say([V('bill.turn.0|host|')], () => this.ask([
        { k: 'bill.choice.0.0|player|', then: () => this._refuse() },
        { text: 'Say nothing, and keep it.', then: () => { this.patience = Math.min(this.patience, 30); } },
        { text: 'Put it back.', then: () => { this.has.delete('bill'); this.bill.visible = true; this.patience -= 15; } }]));
    };
  }

  _takeComb() {
    if (this.watching) return this._caughtAt();
    this.has.add('comb'); this.comb.visible = false;
    this.L._awardHaul(this.worth, '+' + money(this.worth) + ' · Diamond comb'); this.haulWas = this.L.run.haul;
    this.L.audio?.playPickpocketSuccess?.();
  }

  _drink() {
    this.has.add('drunk');
    const sleep = this.has.has('swapped');
    this.yours.userData.drink.visible = false; if (sleep) this.hers.userData.drink.visible = false;
    const [a, b, c, d] = ['confess.turn.0|host|', 'confess.turn.1|host|', 'confess.turn.2|player|', 'confess.turn.3|host|'].map(V);
    if (sleep) { this.say([T('Celia Venn', 'To your five pounds, then.'), a, b, c, d, T('Celia Venn', 'Oh. Oh, that is clever.')], () => this._asleep()); return; }
    this.dizzy = 0.01;
    this.say([a, b, c, d], () => this.ask([
      { text: 'Pull the bell cord.', then: () => { this.has.add('rang'); this.L.audio?.playLiftChime?.(); this._black(); } },
      { text: 'Sweep the glasses off the table.', then: () => { this.has.add('noise'); this.yours.visible = this.hers.visible = false; this.L.audio?.playLocked?.(); this._black(); } },
      { text: 'Get to the door.', then: () => this._black() }],
      { sec: 8, late: () => this._black() }));
  }

  /** She drank yours. The room, and everything in it, is yours. */
  _asleep(quiet) {
    const L = this.L, n = this.celia, y = L.shipLoader.getDeckFloor('B');
    this.stage = 'asleep'; this.path = []; this.look = null;
    n.pos.set(BED[0], y, BED[1]); n.root.position.copy(n.pos); n.facing = n.model.rotation.y = -Math.PI / 2;
    n.seated = true; n.isStaticCrowd = true; n.huntSpeed = 0; if (n.bt29) { n.bt29.seatStyle = 'SitRest'; n.bt29.seatHip = this._top(BED[0] + 0.02, BED[1], y, 0.45) - y + 0.09; n.seatHipFixed = Math.min(0.62, Math.max(0.46, n.bt29.seatHip)); n.bt29.seatHip = n.seatHipFixed; }
    n.name = 'Celia Venn, asleep';
    this.quietly = !!quiet; if (quiet) return;
    L.audio?.playSocialCue?.(true);
    L.hud?.showToast?.('She sits down, and does not get up. Take your time · Her bag is on the tea table');
  }

  _openBag() {
    this.has.add('bag'); this.purse.visible = false;
    const cash = Math.round(rnd(350, 650) / 10) * 10;
    this.L._awardHaul(cash, '+' + money(cash) + ' · Her evening bag');
    this._learn('A card in Celia Venn’s bag');
  }

  _learn(from) {
    this.knowsWord = true;
    this.L.audio?.playDiscoverySting?.('medium');
    this.L.hud?.showToast?.(from + ' · THE RED ROOM · Stewards’ stores, E Deck · The word tonight is “' + this.word + '” · E Deck is for crew: borrow a uniform, or be quick');
  }

  _left() {
    this.stage = 'gone'; this.path = [];
    this.has.add('left');
    if (this.has.has('comb')) this.missed = 22;
    this.say([V('left.turn.0|host|')], null, true);
  }

  _refuse() {
    this.path = []; this.look = null;
    const L = this.L;
    const thief = () => this.say([T('Celia Venn', 'Steward! There is a thief in my room!')], () => {
      this.stage = 'gone'; L.interaction.setDoorOpen(DOOR, true); L.heat.add(75);
      L.hud?.showToast?.('Get out before anybody comes');
    });
    this.say([V('refuse.turn.0|host|'), V('refuse.turn.1|host|')], () => this.ask([
      this.has.has('word left') && { k: 'refuse.choice.1.0|player|', then: () => this.say([T('A knock at the door', 'Miss Venn? It’s Bell, from the bar. I’ve the master-at-arms with me.'), T('Celia Venn', 'Oh, Frank. You never could mind your own counter.')], () => this._arrested()) },
      { text: 'Drink it.', then: () => this._drink() },
      { text: 'Push past her to the door.', then: thief }],
      { sec: 10, late: thief, who: 'Celia Venn', line: 'You were going to have one glass with me.' }));
  }

  _arrested() {
    this.stage = 'asleep'; this.has.add('arrested');
    this.celia.stashed = true;
    this.L.interaction.setDoorOpen(DOOR, true);
    this.L.hud?.showToast?.('They take her along the corridor, and nobody remembers you are there · Her bag is on the tea table');
  }

  // ---------------------------------------------------------------- the cage
  async _black() {
    const L = this.L, run = L.run, n = this.celia;
    this.held = true; this.stage = 'black';
    this.fade.style.transition = 'opacity 1.6s'; this.fade.style.opacity = 1;
    await this._wait(1.7);
    if (L.run !== run || L.mode !== 'live') return;
    this.fade.style.transition = '';
    this._dressSuite(false); this._sober();
    L.heat.reset(); if (L.hunter?.target) L.hunter.stop?.();
    // You are out for a while. The rest of the voyage is that much shorter.
    if (!L.match?.on) run.clockSec = Math.max(run.clockSec, WAKE);   // the others were awake
    this._freeCage(); this.holdG.visible = true;
    const y = L.shipLoader.getDeckFloor('Lower');
    try { await L.takedown?.teleport?.(CAGE[0] - 0.25, y, CAGE[1] - 0.1, 0, 'Lower'); } catch (e) { console.warn('[OneGlass]', e); }
    if (L.run !== run) return;
    L.tpCam.snapTo(L.player.position, Math.PI);
    this._put(n, 'Lower', CHAIR[0], CHAIR[1] - 0.02, Math.PI);
    n.seated = true;
    if (n.bt29) { n.bt29.seatStyle = 'SitRest'; n.bt29.seatHip = n.seatHipFixed = 0.56; }
    this.say([V('black.turn.0|host|'), V('black.turn.1|host|'), V('black.turn.2|host|')], () => {
      this.stage = 'cage'; this.fade.style.opacity = 0; this.held = false;
      this.say([V('cage.turn.0|host|'), V('cage.turn.1|pa|'), V('cage.turn.2|host|')], () => this.ask([
        { k: 'cage.choice.0.0|player|', then: () => this._deal() }, { text: 'Say nothing. Look at the hatch behind you.', then: () => this._alone() }]));
    });
  }

  _deal() {
    const w = this.has;
    this.say([V('deal.turn.0|host|')], () => this.ask([
      { k: 'deal.choice.0.0|player|', then: () => this.say([V('pact.turn.0|host|')], () => this.ask([
        { text: '“She came back for me. I owe her my life.”', then: () => this._pact() }, { text: 'Not for the steward. Not for anyone.', then: () => this._alone() }])) },
      w.has('word left') && { k: 'deal.choice.1.0|player|', then: () => { w.add('soon'); this._alone(); } },
      w.has('warned') && { k: 'deal.choice.3.0|player|', then: () => this.say([V('priceBell.turn.0|host|'), V('priceBell.turn.1|player|'), V('priceBell.turn.2|host|')], () => { w.add('shaken'); this._alone(); }) },
      { text: 'Say nothing.', then: () => this._alone() }]));
  }

  /** You are her alibi. She lets you out, keeps what you were carrying, and gets away with it. */
  _pact() {
    const lost = this.L.run.haul;
    if (lost > 0 && !this.has.has('robbed')) {
      this.has.add('robbed');
      this.say([T('Celia Venn', 'Now turn out your pockets. Nobody I rescued would be carrying all that.')], () => { this.L._awardHaul(-lost, '−' + money(lost) + ' · Celia Venn'); this._pact(); });
      return;
    }
    this.has.add('pact');
    this.celia.seated = false; this._open();
    this.stage = 'out'; this.has.add('bagless');
    this._walk([[-7.2, 38.6], STAIR], () => { this.celia.stashed = true; });
    this.L.hud?.showToast?.('She lets you out, and keeps her story. The water is coming. The stairs are behind her chair.');
  }

  _alone() {
    const n = this.celia; n.seated = false;
    this.back = BACK_IN + (this.has.has('shaken') ? SHAKEN : 0);
    this.help = this.has.has('soon') ? 5 : this.has.has('word left') ? 13 : this.has.has('rang') ? 9 : this.has.has('noise') ? 9 : 0;
    this.say([T('Celia Venn', 'Stay there. I want to see how long we have.')], () => {
      this.stage = 'trapped';
      this._walk([[-7.2, 38.6], STAIR], () => { n.stashed = true; });
      this.L.hud?.showToast?.('She will be back. The feeding hatch behind you is only pinned · Hold F at the hatch');
    });
  }

  _trapped(dt) {
    const L = this.L, n = this.celia;
    if (this.talk && !this.talk.free) return;
    if (this.help > 0 && (this.help -= dt) <= 0) this._help();
    if (this.back > 0) {
      this.back -= dt;
      if (this.back <= 7 && n.stashed && !n.out && !this.returning) {
        if (floodDepth('Lower', L.run.clockSec, CAGE[1]) > 0.7) { this.back = 0; return; }   // she would rather live. The sea does it for her.
        this.returning = true;
        this._put(n, 'Lower', ...STAIR, 2); n.stashed = null;
        this._walk([[-7.2, 38.6], [CAGE[0] + 0.3, CAGE[1] + 1.5]], null);
        L.hud?.showToast?.('Heels on the stairs. She is coming back.');
        L.audio?.playDiscoverySting?.('high');
      }
      if (this.back <= 0) this._murder();
    }
  }

  async _murder() {
    const L = this.L, run = L.run; if (this.stage !== 'trapped') return;
    this.stage = 'dead'; this.held = true; this.helper = null;
    this.fade.style.opacity = 1;
    await this._wait(0.9);
    if (L.run !== run || L.mode !== 'live') return;
    this.say([V('confess.turn.1|host|'), T('Celia Venn', 'There. I didn’t stop.')], () => {
      L._caught('Celia Venn', { eyebrow: 'MURDERED', title: 'Poisoned, caged and killed by Celia Venn' });
    });
  }

  /** Someone you warned, rang for or woke. */
  _help() {
    const L = this.L, C = L.casting, w = this.has, pike = w.has('noise') && !w.has('word left') && !w.has('rang');
    const n = this.helper = this.jo = L.npcManager.npcs.find((o) => !C.kept.has(o) && !L.match?.theirs(o) && !o.hunting && !o.transit && !o.casinoGuest && o.id >= 13 && !o.stashed && !o.down && !o.seated && o.deck !== L.player.currentDeck && !o.bt29?.tpl.female &&
      (pike ? o.role === 'passenger' : ['guard', 'steward'].includes(o.role)));
    if (!n) { this._freed(); return; }
    this._keep(n);
    this._put(n, 'Lower', ...STAIR, 2, pike ? 'Arthur Pike' : 'Jo Rusk');
    this.helperGo = [[-7.2, 38.6], [CAGE[0] + 0.55, CAGE[1] + 1.45]]; this.helperSpeed = 1.9;
    if (pike) {
      const half = Math.round(L.run.haul / 2);
      this.say([V('help.turn.0|guest|')], () => this.ask([
        half >= 50 && { text: 'Pass him half of what you are carrying · ' + money(half), then: () => { L._awardHaul(-half, '−' + money(half) + ' · Arthur Pike'); this._coming(5); } },
        w.has('bill') && { k: 'help.choice.1.0|player|', then: () => this._coming(5) },
        { text: 'You have nothing for him.', then: () => { this.helperGo = [[-7.2, 38.6], STAIR]; L.hud?.showToast?.('He goes back up without you'); } }]));
    } else if (w.has('word left')) this._coming(4);
    else this.say([V('bell.turn.0|porter|')], () => this.ask([{ k: 'bell.choice.0.0|player|', then: () => this._coming(4) }, { k: 'bell.choice.1.0|player|', then: () => this._coming(7) }], { sec: 9, late: () => this._coming(11) }));
  }

  _coming(sec) { this.unlockIn = sec; }

  _freed() {
    this.unlockIn = 0; this._open(); this.stage = 'out';
    this.say([/Pike/.test(this.helper?.name || '') ? T('Arthur Pike', 'They’re coming down behind me. Go up, and don’t wait for me.') : V('rescued.turn.0|porter|')], null, true);
    if (this.helper) { this.helperGo = [[-7.2, 38.6], STAIR]; this.helperSpeed = 2.4; }
    this.L.hud?.showToast?.('The door is open and you still have your haul. Get up the stairs.');
  }

  _open() { this.gate.active = false; this.doorTo = 1.9; this.L.audio?.playTumblerLock?.(); }

  _freeCage() {
    if (this.gate) this.gate.active = true;
    this.doorTo = 0; this.returning = false; this.unlockIn = 0; this.help = 0;
    if (this.door) { this.door.rotation.y = 0; this.flap.rotation.x = 0; this.bag.position.set(CHAIR[0], (this.L.shipLoader.getDeckFloor('Lower')) + 0.53, CHAIR[1]); }
  }

  async _squeeze(keep) {
    const L = this.L, run = L.run;
    this.held = true; this.stage = 'out'; this.fade.style.opacity = 1;
    const lost = run.haul;
    await this._wait(0.75);
    if (L.run !== run || L.mode !== 'live') return;
    const y = L.shipLoader.getDeckFloor('Lower');
    await L.takedown?.teleport?.(CAGE[0], y, CAGE[1] - 1.45, Math.PI, 'Lower');
    L.tpCam.snapTo(L.player.position, 0);
    this.fade.style.opacity = 0; this.held = false; this.hatch = WIDE;
    if (!keep && lost) L._awardHaul(-lost, '−' + money(lost) + ' · Left in the cage');
    L.hud?.showToast?.(keep ? 'Out, with everything you came with. She left her bag on the chair.' : 'Out, without your coat and what was in it. She left her bag on the chair.');
    if (this.returning) { this.returning = false; this.path = []; this.say([V('rising.turn.0|host|')], () => this._walk([[-7.2, 38.6], STAIR], () => { this.celia.stashed = true; }), true); }
  }

  // ---------------------------------------------------------------- somebody else's glass
  _pikeDown() {
    const L = this.L, C = L.casting; this.remark = -1;
    const n = this.pike = this.pikeMan && !this.L.evening.gone(this.pikeMan) ? this.pikeMan : C.take(false); if (!n) return;
    n.errand?.free();
    this._put(n, 'Lower', CAGE[0], CAGE[1] + 0.1, 0, 'Arthur Pike'); this.pikeOut = false;
    this.say([V('watchHost.turn.0|porter|')], () => L.hud?.showToast?.('Overheard · The hold is on the Lower Deck, at the foot of the cargo stairs, aft'), true);
  }

  _freePike() {
    const L = this.L; this.pikeOut = true; if (L.match?.guest) L.match.net.ev('glass.pike', {}, -1); this.has.add('pike free'); this._open();
    const pay = Math.round(rnd(550, 850) / 10) * 10;
    this.say([V('npcRescue.turn.0|guest|'), T('Arthur Pike', 'Take this. All of it. She showed me her card, so I’ll give you that as well.')], () => {
      L._awardHaul(pay, '+' + money(pay) + ' · Arthur Pike’s pocketbook'); this._learn('Arthur Pike');
      this.helper = this.pike; this.helperGo = [[-4.6, 36.6], [-7.2, 38.6], STAIR]; this.helperSpeed = 2.2;
    });
  }

  // ---------------------------------------------------------------- the barman, afterwards
  /** E on Celia or Frank (LivingSlice._openSocial asks first). True: this was ours. */
  speakTo(n) {
    if (!this.celia || this.busy) return false;
    if (n === this.celia && this.stage !== 'theirs') {
      if (this.stage === 'bar') { this._bar(); return true; }
      if (this.stage === 'suite') { if (!this.has.has('stalled')) this._pour(); else this.L.hud?.showToast?.('Celia Venn · “Drink your drink.”'); return true; }
      return true;
    }
    if (n === this.pike && !this.pikeOut) { this.say([V('npcRescue.turn.0|guest|')], () => this.L.hud?.showToast?.('The door is bolted from this side · Hold F at the door')); return true; }
    if (n !== this.frank) return false;
    if (this.has.has('bill') && !this.has.has('sold')) {
      this.has.add('sold');
      this.say([T('Frank Bell', 'That’s George’s stamp. My brother packed that crate. He thought it was for a tiger.'), T('Frank Bell', 'I’ll see the right people read it. Here. And if you want a drink where nobody asks: Stewards’ stores, E Deck. Knock, and say “' + this.word + '”.')], () => {
        this.L._awardHaul(400, '+$400 · Frank Bell'); this._learn('Frank Bell');
      });
      return true;
    }
    if (this.stage === 'meet' && !this.has.has('warned')) { this._warnOnly(); return true; }
    if (this.has.has('left')) {
      this.say([T('Frank Bell', 'She won, did she. That’s five pounds I owe her, and you’re still walking. I’d call it even.'), T('Frank Bell', 'Bring me something with her name on it and I’ll do better than a drink.')], null);
      return true;
    }
    return false;
  }

  _warnOnly() {
    this.has.add('warned');
    this.say([V('warning.turn.0|wine|'), V('warning.turn.1|wine|')], () => this.ask([
      !this.has.has('word left') && { k: 'warning.choice.0.0|player|', then: () => this.say([V('witness.turn.0|wine|')], () => this._leaveWord(true)) }, { text: 'Thank him, and go.', then: null }]));
  }

  // ---------------------------------------------------------------- the Red Room door
  _atRed() {
    const p = this.L.player, d = this.L.shipLoader.portalsById.get(RED);
    return this.stage !== 'off' && p.currentDeck === 'E' && d?.locked && Math.hypot(p.position.x - d.pos[0], p.position.z - d.pos[2]) < 1.5 ? d : null;
  }

  get _face_() { return (this.L.player.anim?.currentSpec?.id || '') + (this.L.tools?.own ? '*' : ''); }

  _knock(d) {
    const L = this.L;
    const open = () => { L.shipLoader.roomsById.get(RED_ROOM).access = 'public'; d.locked = false;   // you were let in: nobody asks what you are doing here
      d.key = null; L.interaction.setDoorOpen(RED, true); L.audio?.playTumblerLock?.(); };
    if (L.player.position.x > d.pos[0] + 0.1) { open(); return; }
    if (this.refused === this._face_) { this.say([T('The doorman', 'I know your face. Good night.')], () => L.hud?.showToast?.('He won’t open to you dressed like that')); return; }
    if (L.heat.chase && !L.heat.chase.searching) { L.hud?.showToast?.('Nobody answers while there is a steward behind you'); return; }
    this.say([T('A panel slides back', 'The stores are shut. Unless you’ve a word for me.')], () => this.ask([
      ...this.words.map((w) => ({ text: '“' + w[0].toUpperCase() + w.slice(1) + '.”', then: () => {
        if (w === this.word) { this.say([T('The doorman', 'Mind the step. What you see in here, you didn’t.')], () => { open(); this.has.add('red'); L.hud?.showToast?.('THE RED ROOM · Everything worth taking has somebody looking at it'); }); return; }
        this.refused = this._face_;
        this.say([T('The doorman', 'No. I’ll remember you, though.')], () => L.heat.add(18) || L.hud?.showToast?.('Wrong word · He will know you again unless you change your clothes'));
      } }))], { who: 'The doorman', line: 'Well?' }));
  }

  // ---------------------------------------------------------------- hands and keys
  /** What is in reach: {id, e, f, sec, go}. e: line and action for E; f: line, seconds and action for holding F. */
  _reach() {
    const L = this.L, p = L.player.position, deck = L.player.currentDeck, w = this.has;
    if (this.busy || L.player.isHiding || L.player.isSeated || L.mode !== 'live') return null;
    const by = (x, z, r) => Math.hypot(p.x - x, p.z - z) < r;
    if (this.stage === 'suite' && deck === 'B') {
      const eye = this.watching ? '<span style="margin-left:10px;color:#ff8a78">She is watching</span>' : '<span style="margin-left:10px;color:#8bffe6">Her back is turned</span>';
      const near = [Math.hypot(p.x - TABLE[0], p.z - TABLE[1]) + (p.z < TABLE[1] - 0.6 ? 0.5 : 0), Math.hypot(p.x - DESK[0], p.z - DESK[1] - 0.3), flat(p, this.celia.pos) + 0.5], k = near.indexOf(Math.min(...near));
      if (k === 0 && near[0] < 1.45) return { id: 'glass', eye, e: ['Drink', () => this._drink()], f: w.has('poured') ? [w.has('swapped') ? 'Swap them back' : 'Swap the glasses', 1.1, () => this._swap()] : null };
      if (k === 1 && near[1] < 1.35 && !(w.has('bill') && w.has('comb'))) return { id: 'desk', eye, e: w.has('bill') ? null : ['Read the freight bill', () => this._readBill()], f: w.has('comb') ? null : ['Pocket the diamond comb · ' + money(this.worth), 0.9, () => this._takeComb()] };
      if (near[2] < 2.6 && !w.has('stalled') && !by(4.18, -1.3, 1.15)) return { id: 'celia', eye, e: ['“I’ll wait until you pour yourself one.”', () => this._pour()] };
      return { id: 'eye', eye };
    }
    if ((this.stage === 'asleep' || this.vacant) && deck === 'B') {
      if (!w.has('bag') && !this.lost?.has('bag') && by(...TABLE, 1.45)) return { id: 'bag', e: ['Go through her evening bag', () => this._openBag()] };
      if (!(w.has('comb') && w.has('bill')) && by(DESK[0], DESK[1] + 0.3, 1.35)) return { id: 'desk', e: w.has('bill') ? null : ['Take the freight bill', () => { w.add('bill'); this.bill.visible = false; L.hud?.showToast?.('A freight bill for a cage and a chair · The barman may want to see this'); }], f: w.has('comb') ? null : ['Pocket the diamond comb · ' + money(this.worth), 0.5, () => { w.add('comb'); this.comb.visible = false; L._awardHaul(this.worth, '+' + money(this.worth) + ' · Diamond comb'); L.audio?.playPickpocketSuccess?.(); }] };
    }
    if (this.stage === 'trapped' && deck === 'Lower') {
      const pct = Math.floor(this.hatch / WIDE * 100);
      if (this.hatch >= WIDE) return { id: 'hatch', e: ['Crawl out with everything', () => this._squeeze(true)] };
      return by(CAGE[0], CAGE[1] - 0.7, 0.85)
        ? { id: 'hatch', e: this.hatch >= SLIP ? ['Squeeze out and leave your haul', () => this._squeeze(false)] : null, f: ['Work the hatch loose · ' + pct + '%', 0, null] }
        : { id: 'cage', text: 'The hatch is at the back of the cage' };
    }
    if (deck === 'Lower' && this.stage === 'out' && !w.has('bagless') && !w.has('bag') && by(...CHAIR, 1.3)) return { id: 'bag', e: ['Take her bag off the chair', () => { this.bag.visible = false; this._openBag(); }] };
    if (deck === 'Lower' && this.pike && !this.pikeOut && by(CAGE[0] + 0.3, CAGE[1] + 1.2, 1.2)) return { id: 'pike', f: ['Draw the bolt', 2.2, () => this._freePike()] };
    const d = this._atRed();
    if (d) return { id: 'red', e: ['Knock', () => this._knock(d)] };
    return null;
  }

  prompt() {
    const r = this._reach(); if (!r) return '';
    let h = r.text ? '<span>' + r.text + '</span>' : '';
    if (r.e) h += '<kbd>E</kbd><span>' + r.e[0] + '</span>';
    if (r.f) h += '<kbd' + (r.e ? ' style="margin-left:14px"' : '') + '>Hold F</kbd><span>' + r.f[0] + (r.f[1] && this.holdId === r.id && this.hold > 0 ? ' · ' + '▮'.repeat(1 + Math.floor(this.hold / r.f[1] * 4)) : '') + '</span>';
    return h + (r.eye || '');
  }

  /** Keys, before anything else on the ship sees them. True: used. */
  press(code) {
    if (this.L.mode !== 'live') return false;
    if (!this.note.hidden) { if (['KeyE', 'Space', 'Escape'].includes(code)) { this.note.hidden = true; const f = this.noteDone; this.noteDone = null; f?.(); } return true; }
    const t = this.talk;
    if (t && !t.free) {
      if (t.opts) { const i = /^(Digit|Numpad)[1-6]$/.test(code) ? +code.at(-1) - 1 : -1; if (i >= 0) this._pick(i); return true; }
      if (code === 'KeyE' || code === 'Space') this._next();
      return code !== 'Escape';
    }
    if (this.held) return true;
    if (code !== 'KeyE') return false;
    const r = this._reach();
    if (!r?.e) return false;
    r.e[1](); return true;
  }

  /** While talking you stand still and look at whoever is speaking (main.js stepSim). */
  pre(dt) {
    if (!this.busy || this.L.mode !== 'live') return false;
    const p = this.L.player, n = this._who();
    p.velocity?.set(0, 0, 0); p.speed = 0; p.isRunning = false;
    if (n && n.visible && n.deck === p.currentDeck) {
      const h = Math.atan2(n.pos.x - p.position.x, n.pos.z - p.position.z);
      p.facing += turn(p.facing, h) * Math.min(1, dt * 6); p.modelSlot.rotation.y = p.facing;
      const cam = this.L.tpCam, want = h - Math.PI + 0.42; cam.yaw += turn(cam.yaw, want) * Math.min(1, dt * 2.6); cam.pitch += (0.1 - cam.pitch) * Math.min(1, dt * 2.6);
    }
    p.anim?.update?.(dt, 0, false, false, 0);
    return true;
  }

  _who() {
    if (this.other && this.talk) return this.other;   // somebody in another story (StepIn.js)
    const s = this.u.who.textContent;
    if (this.stage === 'trapped') return this.helper;
    if (this.pike && !this.pikeOut || /Pike/.test(s)) return this.pike || this.helper;
    if (/Frank/.test(s) && this.L.player.currentDeck === 'A') return this.frank;
    return ['bar', 'suite', 'cage', 'declined', 'meet'].includes(this.stage) ? this.celia : null;
  }

  // ---------------------------------------------------------------- people moving
  _walk(pts, then) { this.path = pts.map((q) => [...q]); this.then = then; this.stuck = 0; this.celia.seated = false; }

  _step(n, path, speed, dt) {
    if (!n.visible) { const q = path.pop(); path.length = 0; n.pos.set(q[0], n.pos.y, q[1]); n.root.position.copy(n.pos); n.huntSpeed = 0; return true; }   // nobody is there to watch
    const P = this._p ||= new THREE.Vector3(), q = path[0]; P.set(q[0], n.pos.y, q[1]);
    if (this.stage !== 'suite') this.L.interaction.npcTouchNearbyDoors?.(n.deck, n.pos.x, n.pos.z);   // she only listens at it
    walk({ c: this.L.npcManager.collisionWorld }, n, P, dt, speed);
    n.stuckG = (n.huntSpeed || 0) < 0.12 ? (n.stuckG || 0) + dt : 0;
    if (Math.hypot(q[0] - n.pos.x, q[1] - n.pos.z) < 0.14 || n.stuckG > 1.2) { n.stuckG = 0; path.shift(); }
    if (!path.length) { n.huntSpeed = 0; return true; }
    return false;
  }

  _face(n, h, dt) { n.facing += turn(n.facing, h) * Math.min(1, dt * 4.5); n.model.rotation.y = n.facing; }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    if (!this.celia || this.stage === 'off') return;
    const L = this.L, p = L.player, t = L.run.clockSec, n = this.celia;
    // Knocked out by you, or worse. That settles it, one way or the other.
    if ((n.down || n.stashed && this.stage === 'bar') && ['bar', 'meet', 'suite', 'declined'].includes(this.stage)) {
      const inSuite = this.stage === 'suite'; this.path = []; this.talk = null; this.ui.hidden = true; this._quiet();
      this.stage = inSuite ? 'asleep' : 'gone'; if (inSuite) this.has.add('arrested');
    }
    // Nobody grows more suspicious of you while you stand and talk: you can't walk away from it.
    if (this.busy) { if (this.calm == null) this.calm = L.heat.value; else if (L.heat.value > this.calm) L.heat.value = this.calm; } else this.calm = null;
    // Lines run on this clock, so the pause menu stops them moving on.
    const k = this.talk;
    if (k && !k.opts && (k.left -= dt) <= 0) this._next();
    else if (k?.sec > 0) { k.sec -= dt; this.u.bar.firstChild.style.width = Math.max(0, k.sec / k.all * 100) + '%'; if (k.sec <= 0) { this.talk = null; this.ui.hidden = true; k.late?.(); } }
    if (this.dizzy > 0) {
      this.dizzy = Math.min(1, this.dizzy + dt / 13); const c = document.querySelector('canvas');
      this.drug.style.opacity = this.dizzy; if (c) { c.style.filter = `blur(${(this.dizzy * 5 + Math.sin(performance.now() / 420) * this.dizzy * 2).toFixed(1)}px) saturate(${1 - this.dizzy * 0.5})`; this._blurred = true; }
    }
    if (!n.climbing && this.path.length && this._step(n, this.path, this.stage === 'trapped' && this.returning ? 1.45 : 1.3, dt)) { const f = this.then; this.then = null; f?.(); }
    else if (!this.path.length && n.isStaticCrowd && !n.climbing && !n.errand) n.huntSpeed = 0;
    if (this.helper && this.helperGo?.length && this._step(this.helper, this.helperGo, this.helperSpeed, dt)) {
      this.helperGo = null; if (this.stage === 'out' || this.pikeOut) { this.helper.stashed = true; }
    }
    if (this.unlockIn > 0 && this.stage === 'trapped' && (this.unlockIn -= dt) <= 0) this._freed();
    this.holdG.visible = p.currentDeck === 'Lower';
    if (this.bag) this.bag.visible = ['out', 'trapped', 'cage'].includes(this.stage) && !this.has.has('bag') && !this.has.has('bagless');
    if (this.door) { this.door.rotation.y += ((this.doorTo || 0) - this.door.rotation.y) * Math.min(1, dt * 3); this.flap.rotation.x += (Math.min(1, this.hatch / WIDE) * 1.35 * (this.hatch > 0 ? 1 : 0) - this.flap.rotation.x) * Math.min(1, dt * 6); }
    if (this.swapT > 0) {
      this.swapT = Math.max(0, this.swapT - dt); const u = 1 - this.swapT / 0.8, e = u * u * (3 - 2 * u), [a, b] = this.swapFrom;
      this.yours.position.lerpVectors(a, b, e); this.hers.position.lerpVectors(b, a, e);
      this.yours.position.x -= Math.sin(e * Math.PI) * 0.07; this.hers.position.x += Math.sin(e * Math.PI) * 0.07;
    }
    if (this.suiteG.visible && p.currentDeck !== 'B' && this.stage === 'gone') this.suiteG.visible = false;
    if (this.missed > 0 && (this.missed -= dt) <= 0) { L.heat.add(35); L.hud?.showToast?.('Celia Venn has missed her comb. The stewards have your description.'); }

    if (this.stage === 'bar') this._atBar(dt, t);
    else if (this.stage === 'meet') {
      if (this.meetT > 0 && !this.path.length) { this.meetT -= dt; if (this.meetT <= 0) { this._put(n, 'B', ...WATCH, Math.PI); } }
      if (p.currentRoom?.id === 'B.sitting') { this.meetT = 0; this._startSuite(true); this.first = 0.3; }
      else if (t > LATE) { this.stage = 'gone'; }
    } else if (this.stage === 'suite') this._suite(dt);
    else if (this.stage === 'trapped') this._trapped(dt);
    else if (this.stage === 'asleep' && !this.has.has('arrested')) this._nod(dt);
    else if (this.stage === 'declined' && this.remark > 0 && !this.talk && (this.remark -= dt) <= 0) this._pikeDown();
    if (this.pike && !this.pikeOut && this.pike.climbing && !this.pike.dead) this._put(this.pike, 'Lower', CAGE[0], CAGE[1] + 0.1, 0);   // nobody walks out through the bars
    if (this.frank && p.currentDeck === 'A' && !this.frank.climbing && this.frank.isStaticCrowd) this._face(this.frank, flat(this.frank.pos, p.position) < 5 ? Math.atan2(p.position.x - this.frank.pos.x, p.position.z - this.frank.pos.z) : 0, dt);
    this._holdF(dt);
    this._pin();
  }

  _atBar(dt, t) {
    const L = this.L, p = L.player, n = this.celia;
    if (!this.has.has('card') && !this.has.has('met') && this.carded && t >= this.cardAt && t < LAST_CALL - 20 && !L.isModalOpen() && !L.first?.on) {
      this.has.add('card'); L.audio?.playCluePing?.();
      L.hud?.showToast?.('A steward slips you a card · “Palm Court bar, A Deck. I have a bet on you. C. Venn”');
    }
    if (this.talk) { this._face(n, Math.atan2(p.position.x - n.pos.x, p.position.z - n.pos.z), dt); return; }
    if (t >= LAST_CALL && !this.held4) { this.stage = 'gone'; if (this.has.has('card') && !this.has.has('met')) L.hud?.showToast?.('The Palm Court bar has shut. Whoever C. Venn is, she found somebody else.'); return; }
    if (p.currentDeck !== 'A') { this.near = 0; return; }
    const d = flat(p.position, n.pos);
    this._face(n, d < 4.5 ? Math.atan2(p.position.x - n.pos.x, p.position.z - n.pos.z) : -2.4, dt);
    const calm = !p.isHiding && !p.isRunning && !L.isModalOpen() && !L.takedown?.busy && !(L.heat.chase && !L.heat.chase.searching);
    this.near = d < 2.1 && calm && !this.held4 ? this.near + dt : 0;
    if (this.near > 0.8) this._bar();
  }

  _holdF(dt) {
    const L = this.L, r = this._reach(), on = r?.f && L.keys?.KeyF && L.player.speed < 0.5;
    if (!on || r.id !== this.holdId) { this.holdId = r?.id || null; this.hold = 0; if (!on) { this.fDone = false; return; } }
    if (this.fDone) return;
    if (r.id === 'hatch') {
      this.hatch = Math.min(WIDE, this.hatch + dt);
      if ((this.tick = (this.tick || 0) - dt) <= 0) { this.tick = 0.55; L.audio?.playDialTick?.(); }
      if (this.hatch >= SLIP && !this.toldSlip) { this.toldSlip = true; L.hud?.showToast?.('Wide enough for you, not for a full coat · Keep at it to take your haul through'); }
      return;
    }
    this.hold += dt;
    if (this.hold >= r.f[1]) { this.hold = 0; this.fDone = true; r.f[2](); }
  }

  // ---------------------------------------------------------------- telling the player
  /** Rows under the jobs: [done, text]. */
  rows() {
    const w = this.has, out = [];
    if (this.stage === 'bar' && w.has('card')) out.push([false, 'Palm Court bar, A Deck · “I have a bet on you.” C. Venn']);
    if (this.stage === 'meet') out.push([false, 'Celia Venn’s suite, B Deck · she is expecting you']);
    if (this.stage === 'suite') out.push([false, 'Celia Venn’s suite · diamond comb ' + money(this.worth) + ' · one glass, already poured']);
    if (this.stage === 'asleep' && !this.quietly && !(w.has('comb') && w.has('bag'))) out.push([false, 'Celia Venn’s suite · ' + [!w.has('comb') && 'comb on the desk ' + money(this.worth), !w.has('bag') && 'bag on the tea table'].filter(Boolean).join(' · ')]);
    if (this.stage === 'trapped') out.push([false, 'Get out of the cage before she comes back']);
    if (this.pike && !this.pikeOut && !this.pike.dead && this.told !== false) out.push([false, 'Lower Deck, foot of the cargo stairs, aft · who sits down in a cargo hold?']);
    if (w.has('bill') && !w.has('sold') && this.L.run.clockSec < 330) out.push([false, 'Show the freight bill to Frank Bell · Palm Court bar, A Deck']);
    if (this.knowsWord) out.push([w.has('red'), 'The Red Room · Stewards’ stores, E Deck (crew only) · the word is “' + this.word + '”']);
    return out;
  }

  _pin() {
    const L = this.L, d = L.dom;
    if (!this.pinEl) { this.pinEl = d.pinAshworth.cloneNode(true); this.pinEl.removeAttribute('id'); this.pinEl.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id')); d.pinAshworth.after(this.pinEl); this.pinLbl = this.pinEl.querySelector('.ls-pin-label'); this.pv = new THREE.Vector3(); }
    let at = null, txt = '', deck = 'A', y = 2.05;
    const door = (id) => { const q = L.shipLoader.portalsById.get(id); return this.pv.set(q.pos[0], q.pos[1], q.pos[2]); };
    if (this.busy) at = null;
    else if (this.stage === 'bar' && this.has.has('card')) { at = this.celia.pos; txt = 'Someone at the bar is looking at you'; }
    else if (this.stage === 'meet') { at = door(DOOR); deck = 'B'; txt = 'Celia Venn’s suite'; }
    else if (this.has.has('bill') && !this.has.has('sold') && this.frank && L.player.currentDeck === 'A') { at = this.frank.pos; txt = 'Frank Bell · show him the bill'; }
    else if (this.pike && !this.pikeOut && L.player.currentDeck === 'Lower') { at = this.pike.pos; deck = 'Lower'; txt = 'Somebody is down here'; }
    else if (this.knowsWord && !this.has.has('red')) { at = door(RED); deck = 'E'; txt = 'The Red Room · Knock'; }
    if (!at) { this.pinEl.hidden = true; return; }
    if (this.pinLbl && this.pinLbl.textContent !== txt) this.pinLbl.textContent = txt;
    L._placePin(this.pinEl, at, y, true, deck);
  }

  state() { return { stage: this.stage, has: [...this.has], word: this.word, knows: this.knowsWord, patience: +this.patience.toFixed(1), mood: this.mood, watching: this.watching, back: +this.back.toFixed(1), help: this.help, unlockIn: this.unlockIn, hatch: +this.hatch.toFixed(1), talk: this.talk ? { who: this.u.who.textContent, line: this.u.line.textContent, opts: this.talk.opts?.map((o) => o.k ? this._voice(o.k)?.text : o.text) || null } : null, celia: this.celia && [this.celia.deck, +this.celia.pos.x.toFixed(2), +this.celia.pos.z.toFixed(2), !!this.celia.stashed], worth: this.worth }; }
}
