// Borrowed Time · Living Ship: the three powers you carry (keys 1, 2, 3), each with a cooldown. Six to choose from, on the
// Skills and powers page: these three, and Smoke, Copycats and Decoy (Powers.js).
//
//      COINS         thrown where you look. Everyone near where they land looks that way for a few seconds and sees
//                    nothing else: purses are open, and a man hunting you goes to the noise. Closer than 3 m to you
//                    he is not fooled.
//      QUICK CHANGE  about a second and a half standing still. You copy a real guest on this deck (coat, dye, hair),
//                    so you have a new set of twins. Crew forget your face; the detective loses his case against you.
//                    Not while crew are watching. If the detective saw you do it, it did not fool him, and you are
//                    told only that somebody saw. Used again, you are back in your own clothes.
//      SNUFF         a pinch in the eyes of whoever is in reach: blind and reeling for five seconds. A steward after
//                    you, or the guest you are facing. Do it to the wrong guest and people shout.
import { THREE as T } from './three.js?v=20261223-wheel1';
import { sees } from './Social.js?v=20261223-wheel1';
import { postPose, isFemaleBody, bt29For } from './BT29.js?v=20261223-wheel1';
import { HAND_RIGS_CATALOG } from './AnimationController.js?v=20261223-wheel1';
import { reach, lean } from './Grip.js?v=20261223-wheel1';
import { Powers, POWERS, savedPowers } from './Powers.js?v=20261223-wheel1';

const V = T.Vector3, Q = T.Quaternion;
const COOL = { coins: 35, change: 90, snuff: 60, smoke: 60, copycats: 80, decoy: 70 };
const THROW = 8, HEARD = 8, HEARD_HUNTER = 20, LURE = 5.5, LURE_HUNTER = 3.5, NOT_FOOLED = 3;
const CHANGE_SEC = 1.6, SWAP_AT = 1.0, CHANGE_SEEN = 11;
const SNUFF_REACH = 2.5, REEL = 5, WRONG_HEAT = 20;
const THROW_SEC = 0.55, LET_GO = 0.24;
const CREW = ['steward', 'officer', 'guard'];
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const COINS = 7, PUFFS = 14;
export const ICON = {
  smoke: '<path d="M9 25c-3.500 0-5-2-5-4.200S6 17 8 17c-.5-4 2-6.500 5-6.500 2.500 0 4.300 1.500 5 3.500 1-.7 2-1 3.200-1 3 0 4.800 2 4.800 4.500 1.500.4 2.500 1.700 2.500 3.500 0 2.500-1.800 4-4.500 4z"/><path d="M12 6.500c0-2 1.500-3 3-3M20 9c0-1.600 1.200-2.500 2.500-2.500"/>',
  copycats: '<circle cx="16" cy="10" r="3.600"/><path d="M9.500 26c0-6 2.500-9 6.500-9s6.500 3 6.500 9"/><path d="M8.500 8.500a3 3 0 1 0 0 5.600M3.500 23c0-4 1.200-6.300 3.800-6.900M23.500 8.500a3 3 0 1 1 0 5.600M28.500 23c0-4-1.200-6.300-3.800-6.900"/>',
  decoy: '<circle cx="18.500" cy="6.500" r="3"/><path d="M17 12l-4 6 5 3-1 7M13 18l-3 4-5 .5M17 12l5 4 4-1M16.500 12l-5 .5-2.500 4M3 9h5M2 13h4"/>',
  coins: '<ellipse cx="10" cy="20" rx="7" ry="3"/><path d="M3 20v3.5c0 1.7 3.1 3 7 3s7-1.300 7-3V20"/><ellipse cx="21" cy="9" rx="6" ry="6"/><path d="M21 6v6M13 14l-2-3M16 16l-1-1"/>',
  change: '<path d="M4 13h24M8.500 13c0-6 2.500-9 7.500-9s7.500 3 7.500 9M4 13c1 2 6 3 12 3s11-1 12-3"/><path d="M16 22c-2-2.500-5-2-6.500.5C8.500 24 7 24 6 23.500 8 27.500 13.500 27 16 24.500c2.500 2.500 8 3 10-1-1 .5-2.500.5-3.500-1C21 20 18 19.500 16 22z"/>',
  snuff: '<path d="M5 18h15v7c0 1.500-3.500 3-7.500 3S5 26.500 5 25z"/><ellipse cx="12.500" cy="18" rx="7.500" ry="2.600"/><path d="M17 13c0-2 2-3 3.500-2 .5-3 5-3 5.500 0 3 0 3 4 .5 4.500M22 19.500h.1M26 18.500h.1M24 22h.1"/>',
};
const LABEL = Object.fromEntries(Object.entries(POWERS).map(([k, v]) => [k, v[0]]));

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const at = (o) => { o.updateWorldMatrix(true, false); return new V().setFromMatrixPosition(o.matrixWorld); };
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** The throwing arm: out of the pocket, forward from the elbow, and back down. */
class Fling {
  constructor(actor, low) { this.actor = actor; this.low = low; this.t = 0; }
  apply() {
    const A = this.actor, u = this.t / THROW_SEC, k = smooth(u / 0.18) * (1 - smooth((u - 0.62) / 0.38)), s = smooth((u - 0.14) / 0.34);
    if (k <= 0 || !A.bones.RightHand) return;
    const q = A.model.getWorldQuaternion(new Q()), chest = at(A.bones.Spine2);
    const from = new V(-0.27, -0.3, 0.1), to = new V(this.low ? -0.12 : -0.2, this.low ? 0.16 : 0.1, 0.52);
    reach(A, 'Right', chest.add(from.lerp(to, s).applyQuaternion(q)), k);
  }
}

/** Snuff in the eyes: bent over, both hands at the face. */
class Reel {
  constructor(n) { this.n = n; this.t = 0; }
  apply() {
    const A = this.n.bt29, left = this.n.stagger || 0, k = smooth(this.t / 0.22) * smooth(left / 0.7), head = A?.bones.Head;
    if (!head || k <= 0) return;
    const w = Math.sin(this.t * 7), sway = Math.sin(this.t * 2.3);
    lean(A, (0.3 + 0.05 * w) * k, 0.09 * sway * k, 0.1 * sway * k);
    const q = A.model.getWorldQuaternion(new Q()), eyes = at(head);
    for (const [side, s] of [['Left', 1], ['Right', -1]])
      reach(A, side, eyes.clone().add(new V(s * (0.075 + 0.012 * w), 0.0 + 0.012 * w * s, 0.17).applyQuaternion(q)), k);
  }
}

export function dustTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  for (let i = 0; i < 46; i++) {      // soft clumps, not one round ball
    const a = Math.random() * 6.283, d = Math.pow(Math.random(), 0.7) * 38, r = 8 + Math.random() * 17, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d;
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, 'rgba(255,255,255,.17)'); f.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return new T.CanvasTexture(c);
}

export class Tools {
  constructor(L) {
    this.L = L;
    this.cd = Object.fromEntries(Object.keys(COOL).map((k) => [k, 0]));
    this.fling = null; this.changing = null; this.toss = null; this.cloud = null; this.own = null;
    this.reels = new Set(); this.lured = new Set();
    this._build();
    const css = document.createElement('style');
    css.textContent = '#tools{position:fixed;right:20px;bottom:20px;z-index:27;display:flex;gap:9px;pointer-events:none;transition:opacity .3s}#tools[hidden]{display:none}' +
      '#tools .t{position:relative;width:88px;height:88px;background:#0b1519d9;border:1px solid #c9a35c99;color:#f3e3c2;text-align:center;overflow:hidden}' +
      '#tools svg{width:42px;height:42px;margin-top:14px;fill:none;stroke:#e5c98d;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}' +
      '#tools b{position:absolute;left:6px;top:4px;font:700 15px Georgia,serif;color:#fff4dc}' +
      '#tools small{position:absolute;left:0;right:0;bottom:6px;font:600 13px system-ui,sans-serif;color:#e2ddd0}' +
      '#tools u{position:absolute;inset:0;text-decoration:none;background:conic-gradient(#05090b80 var(--p,0%),transparent 0)}' +
      '#tools i{position:absolute;right:6px;top:4px;font:700 15px system-ui,sans-serif;color:#ffd890;font-style:normal}' +
      '#tools .cool svg{opacity:.7}#tools .hot{border-color:#ffd890;box-shadow:0 0 0 1px #ffd890,0 0 16px #e8b04c66}#tools .worn{border-color:#8bffe6bb}';
    this.ui = document.createElement('div');
    this.ui.id = 'tools'; this.ui.hidden = true;
    document.head.append(css); document.body.append(this.ui); this.powers = new Powers(this, this.dust.children[0].material.map); this.fill();
  }
  /** The three in your pockets, as they were chosen. */
  fill() {
    const ids = savedPowers(this.L.profile?.powers); if (ids.join() === this.ids?.join()) return; this.ids = ids;
    this.ui.innerHTML = ids.map((id, i) => `<div class="t" data-id="${id}"><svg viewBox="0 0 32 32">${ICON[id]}</svg><u></u><b>${i + 1}</b><i></i><small>${LABEL[id]}</small></div>`).join('');
    this.slots = Object.fromEntries([...this.ui.children].map((e) => [e.dataset.id, { el: e, cool: e.querySelector('u'), sec: e.querySelector('i'), name: e.querySelector('small') }]));
  }

  // The hall carpet lies 16 mm above the deck: coins land on top of it. Crown pieces, so they show.
  // Coins and dust exist from the start (off), so nothing compiles the first time you use them.
  _build() {
    const r = 0.021, h = 0.0014, pts = [[0, h], [r * 0.84, h], [r * 0.88, h * 1.7], [r * 0.98, h * 1.7], [r, h], [r, -h], [r * 0.98, -h * 1.7], [r * 0.88, -h * 1.7], [r * 0.84, -h], [0, -h]].map(([x, y]) => new T.Vector2(x, y));
    this.coins = new T.InstancedMesh(new T.LatheGeometry(pts, 24), new T.MeshStandardMaterial({ color: 0xd2a04a, metalness: 1, roughness: 0.3 }), COINS);
    this.coins.name = 'Thrown coins'; this.coins.visible = false; this.coins.frustumCulled = false; this.coins.castShadow = false;
    this.dust = new T.Group(); this.dust.name = 'Snuff'; this.dust.visible = false;
    const map = dustTexture();
    for (let i = 0; i < PUFFS; i++) this.dust.add(new T.Sprite(new T.SpriteMaterial({ map, color: 0x7d5a38, transparent: true, depthWrite: false, opacity: 0 })));
    for (const o of [this.coins, ...this.dust.children]) o.raycast = () => {};     // nobody sits on them, and sprites need a camera
    this.L.propGroup.add(this.coins, this.dust);
  }

  /** New voyage, or back to the hideout: full pockets, your own clothes. */
  reset() {
    for (const id in this.cd) this.cd[id] = 0; this.powers.reset(); this.L.slams?.reset(); this.fill();
    for (const n of this.lured) n.lured = 0;
    this.lured.clear();
    for (const r of this.reels) { r.n.stagger = 0; postPose.delete(r); }
    this.reels.clear();
    if (this.fling) postPose.delete(this.fling);
    this.fling = this.changing = this.toss = this.cloud = null;
    this.coins.visible = this.dust.visible = false;
    this.ui.hidden = true;
    if (this.own) { const id = this.own; this.forgetWorn(); this.L.player.anim.loadRig(id); }
  }
  /** You put on something else (LivingSlice.changeClothes): the borrowed look is gone. */
  forgetWorn() { this.own = null; this.L.player.anim.worn = null; }

  _toast(s) { this.L.hud?.showToast?.(s); }

  // ---------------------------------------------------------------- keys
  press(code) {
    const id = this.ids[['Digit1', 'Digit2', 'Digit3'].indexOf(code)];
    if (!id) return false;
    const L = this.L, td = L.takedown;
    if (L.lens?.open || L.isModalOpen() || td?.busy || this.changing || this.fling) return true;
    const why = td?.brig?.inside ? 'They have emptied your pockets' : L.player.isHiding ? 'Get out first' : this.cd[id] > 0 ? LABEL[id] + ' · ready in ' + Math.ceil(this.cd[id]) + ' s' : '';
    if (why) { this._toast(why); L.audio?.playLocked?.(); return true; }
    if (id === 'coins') this._throwCoins(); else if (id === 'change') this._startChange(); else if (id === 'snuff') this._throwSnuff(); else this._power(id);
    return true;
  }

  _arm(low, yaw, act) {
    const p = this.L.player;
    if (!p.isSeated && yaw != null && p.speed < 0.3) p.facing = p.modelSlot.rotation.y = yaw;
    const f = this.fling = new Fling(p.anim.bt29, low);
    f.act = act;
    if (f.actor) postPose.add(f);
  }

  _power(id) {
    const L = this.L, p = L.player; if (L._rigBusy || L.force?.busy || p.activeStair || p.inLift || p.isSeated && id === 'smoke') { this._toast('Not here'); L.audio?.playLocked?.(); return; }
    if (id === 'smoke') this._arm(true, null, () => this.powers.throwSmoke()); else if (!this.powers[id]()) { this._toast('Nobody near enough who could pass for you'); L.audio?.playLocked?.(); return; }
    this.cd[id] = COOL[id];
  }

  // ---------------------------------------------------------------- 1 coins
  _landing() {
    const L = this.L, p = L.player, b = p.position, f = L.tpCam.getForwardXZ(), deck = p.currentDeck;
    const u = L.raid.c.sight(deck, { x: b.x, y: b.y + 1.3, z: b.z }, { x: b.x + f.x * THROW, y: b.y + 1.3, z: b.z + f.z * THROW }, 0.02);
    let d = Math.max(0.8, THROW * u - (u < 1 ? 0.45 : 0));
    while (d > 1 && !L.shipLoader.getRoomAt(deck, b.x + f.x * d, b.z + f.z * d)) d -= 0.4;     // not over the side
    return { x: b.x + f.x * d, y: b.y, z: b.z + f.z * d, yaw: Math.atan2(f.x, f.z), d };
  }
  _throwCoins() {
    const s = this._landing();
    this.cd.coins = COOL.coins;
    this._arm(false, s.yaw, () => this._tossAt(s));
  }

  _tossAt(s) {
    const p = this.L.player, A = p.anim.bt29, from = A?.bones.RightHand ? at(A.bones.RightHand) : p.position.clone().setY(p.position.y + 1.2);
    this.toss = { t: 0, fly: 0.28 + s.d * 0.045, deck: p.currentDeck, spot: s, rung: 0, bits: [] };
    const inv = this.L.propGroup.matrixWorld.clone().invert();
    for (let i = 0; i < COINS; i++) {
      const a = Math.random() * 6.283, r = 0.08 + Math.random() * 0.55;
      this.toss.bits.push({ from: from.clone().applyMatrix4(inv), to: new V(s.x + Math.cos(a) * r, s.y + 0.0185, s.z + Math.sin(a) * r).applyMatrix4(inv), roll: new V(Math.cos(a), 0, Math.sin(a)), spin: 18 + Math.random() * 16, late: Math.random() * 0.12, slide: 0.12 + Math.random() * 0.4 });
    }
    this.coins.visible = true;
  }

  _tossTick(dt) {
    const c = this.toss; if (!c) return;
    c.t += dt;
    if (c.t > 14 || this.L.player.currentDeck !== c.deck) { this.toss = null; this.coins.visible = false; return; }
    if (c.t < c.fly + 1.2) {
      const m = new T.Matrix4(), q = new Q(), one = new V(1, 1, 1), pos = new V();
      c.bits.forEach((b, i) => {
        const u = Math.min(1, Math.max(0, (c.t - b.late) / c.fly)), g = Math.max(0, c.t - b.late - c.fly), roll = Math.min(1, g / 0.8);
        pos.lerpVectors(b.from, b.to, u); pos.y += Math.sin(u * Math.PI) * 0.45;
        if (g > 0) { pos.y = b.to.y + Math.abs(Math.sin(g * 14)) * 0.09 * Math.exp(-g * 6); pos.addScaledVector(b.roll, b.slide * (1 - (1 - roll) ** 2)); }
        q.setFromAxisAngle(b.roll, b.spin * (u < 1 ? c.t : c.fly) * (1 - roll));
        this.coins.setMatrixAt(i, m.compose(pos, q, one));
      });
      this.coins.instanceMatrix.needsUpdate = true;
    }
    if (c.rung < 3 && c.t > c.fly + c.rung * 0.13) { if (!c.rung++) this._draw(c.spot); this.L.audio?.playChipClink?.(); }
  }

  // Heads turn. Nobody who is looking at the coins is looking at you (Social.sees, Heat.noticesLift).
  _draw(s) {
    const L = this.L, p = L.player, H = L.hunter, C = L.heat?.chase;
    let crowd = 0, off = '';
    for (const n of L.npcManager.npcs) {
      if (!n.visible || n.down || n.stashed || n.grappling || n.stagger > 0 || n.flight || n.climbing || n.post || n.deck !== p.currentDeck || Math.abs(n.pos.y - s.y) > 1.25) continue;
      const d = flat(n.pos, s), after = n === C?.n || (n === H?.n && H.closing);
      if (d > (after ? HEARD_HUNTER : HEARD)) continue;
      if (after) {
        if (flat(n.pos, p.position) < NOT_FOOLED) continue;
        if (n === C?.n) { C.last.set(s.x, C.last.y, s.z); C.grab = 0; off = n.name; if (C.searching) C.scene?.set(s.x, C.scene.y, s.z); } else { H.last = { x: s.x, z: s.z }; H.grab = 0; }
      }
      this._blind(n, after ? LURE_HUNTER : LURE + Math.random() * 0.8);
      n.lureH = Math.atan2(s.x - n.pos.x, s.z - n.pos.z);
      if (!after && !n.seated) { n.waitTimer = Math.max(n.waitTimer || 0, n.lured); n.lookLure = true; }
      crowd++;
    }
    this._toast(off ? off + ' goes to the noise' : crowd ? crowd + (crowd > 1 ? ' people look' : ' person looks') + ' at the coins' : 'Nobody was near enough to hear');
  }

  _blind(n, sec) { n.lured = Math.max(n.lured || 0, sec); this.lured.add(n); }

  // ---------------------------------------------------------------- 2 quick change
  // A guest on this deck of your sex who does not look like you do now. The commoner the look, the better.
  _model() {
    const L = this.L, A = L.player.anim.bt29, p = L.player;
    if (!A) return null;
    const woman = isFemaleBody(A.tpl.name), key = (n) => n.bt29.tpl.name + JSON.stringify(n.bt29.tint ?? null);
    const pool = L.npcManager.npcs.filter((n) => n.role === 'passenger' && n.bt29 && !n.down && !n.stashed && isFemaleBody(n.bt29.tpl.name) === woman && this._spec(n.bt29.tpl.name));
    const differs = pool.filter((n) => n.bt29.tpl.name !== A.tpl.name || !same(n.bt29.tint, A.tint));
    const here = differs.filter((n) => n.deck === p.currentDeck), list = here.length ? here : differs;
    const many = (n) => list.filter((o) => key(o) === key(n)).length;
    return list.sort((a, b) => many(b) - many(a) || flat(a.pos, p.position) - flat(b.pos, p.position))[0] || null;
  }
  _spec(body) { return HAND_RIGS_CATALOG.find((r) => r.role === 'passenger' && bt29For(r.id)[0] === body && !bt29For(r.id)[1]); }

  _crewWatching() {
    const L = this.L, c = L.heat?.chase?.n;
    return c && c.visible && sees(L.raid, c, 16) ? c : L.heat?.witnesses(8).find((n) => CREW.includes(n.role)) || null;
  }

  _startChange() {
    const L = this.L, p = L.player, c = L.heat?.chase?.n, crew = this._crewWatching();
    if (crew) { this._toast('Not while ' + crew.name + ' is ' + (crew === c ? 'after you' : 'watching') + ' · Get out of sight first'); L.audio?.playLocked?.(); return; }
    if (L._rigBusy || p.activeStair || p.inLift) { this._toast('Not here'); return; }
    if (!this.own && !this._model()) { this._toast('Nobody aboard to copy'); return; }
    L.mingle?.leave(true);
    this.changing = { t: 0, done: false, seen: false };
  }

  /** Before the player moves. True: standing still, changing. */
  pre(dt, keys) {
    const c = this.changing, L = this.L, p = L.player;
    if (!c) return false;
    if (L.mode !== 'live' || L.takedown?.busy) { this.changing = null; return false; }
    if (!c.done && MOVE.some((k) => keys[k])) { this.changing = null; this._toast('Stand still to change'); return false; }
    c.t += dt;
    const H = L.hunter;
    if (H?.n && H.same && sees(L.raid, H.n, CHANGE_SEEN)) c.seen = true;
    p.velocity?.set(0, 0, 0); p.speed = 0; p.isRunning = false;
    if (!p.anim.actBT29(dt, 'Search')) p.anim.update?.(dt, 0, false, false, 0);
    if (!c.done && c.t >= SWAP_AT) {
      const crew = this._crewWatching();
      if (crew) { this.changing = null; this._toast(crew.name + ' has seen you · No time to change'); return false; }
      c.done = true; this._swap(c);
    }
    if (c.t >= CHANGE_SEC && !L._rigBusy) this.changing = null;
    return true;
  }

  _swap(c) {
    const L = this.L, an = L.player.anim, back = this.own, n = back ? null : this._model();
    if (!back && !n) return;
    let id;
    if (back) { id = back; this.forgetWorn(); }
    else {
      const b = n.bt29, h = b.hair || {};
      this.own = an.currentSpec.id;
      id = this._spec(b.tpl.name).id;
      an.worn = { body: b.tpl.name, tint: b.tint, hair: { style: h.style, face: h.face, color: h.color } };
    }
    this.cd.change = COOL.change;
    L._rigBusy = true;
    an.loadRig(id).catch((e) => console.warn('[Tools] quick change', e)).finally(() => { L._rigBusy = false; });
    L.audio?.playCardSnap?.();
    const lost = L.heat?.chase?.n;
    if (lost) L.heat._escape(lost.name + ' is looking for somebody else now.');
    L.heat?.forget();
    if (L.heat) L.heat.value = Math.min(30, Math.max(0, L.heat.value - 25));
    if (L.takedown) L.takedown.lastFree = null;     // the man you shook off can only describe your old coat
    const fooled = L.hunter?.changed(c.seen) !== false;
    const twins = n ? L.npcManager.npcs.filter((o) => o.visible && o.role === 'passenger' && o.bt29?.tpl.name === n.bt29.tpl.name && same(o.bt29.tint, n.bt29.tint)).length : 0;
    this._toast((back ? 'Back in your own clothes' : 'A new coat and new hair · ' + (twins > 1 ? twins + ' guests here look like that' : 'One guest here looks like that')) +
      (fooled ? '' : ' · But somebody saw you change'));
  }

  // ---------------------------------------------------------------- 3 snuff
  _target() {
    const L = this.L, p = L.player, b = p.position, c = L.heat?.chase?.n, f = L.tpCam.getForwardXZ();
    const ok = (n) => n.visible && !n.down && !n.stashed && !n.seated && !n.flight && !n.aboard && !(n.stagger > 0) && n.deck === p.currentDeck && Math.abs(n.pos.y - b.y) < 1 && flat(n.pos, b) < SNUFF_REACH && L.raid.clear(b, n.pos);
    if (c && ok(c)) return c;
    let best = null, top = 0.72;
    for (const n of L.npcManager.npcs) {
      if (!ok(n)) continue;
      const d = flat(n.pos, b) || 1, dot = ((n.pos.x - b.x) * f.x + (n.pos.z - b.z) * f.z) / d;
      if (dot > top) { top = dot; best = n; }
    }
    return best;
  }

  _throwSnuff() {
    const n = this._target(), b = this.L.player.position;
    if (!n) { this._toast('Face someone within arm’s reach'); this.L.audio?.playLocked?.(); return; }
    this.cd.snuff = COOL.snuff;
    this._arm(true, Math.atan2(n.pos.x - b.x, n.pos.z - b.z), () => this._sting(n));
  }

  _sting(n) {
    const L = this.L, p = L.player, H = L.hunter;
    this._puff(n);
    if (n.down || flat(n.pos, p.position) > SNUFF_REACH + 0.9 || L.takedown?.struggle) { this._toast('Missed'); return; }
    const after = n === L.heat?.chase?.n, him = n === H?.n;
    n.stagger = REEL; n.huntSpeed = 0; n.waitTimer = Math.max(n.waitTimer || 0, REEL);
    this._blind(n, REEL);
    this.reel(n, REEL);
    L.audio?.playNpcVoice?.(n.bt29?.tpl?.female ? 360 : 240);
    if (after) { L.heat.chase.grab = 0; L.heat.chase.last.copy(p.position); }
    if (him) H.stung();
    if (CREW.includes(n.role)) L.heat?.remember(n);
    const seen = (L.heat?.witnesses(7) || []).filter((o) => o !== n);
    if (!after) {
      if (seen.length) L.heat?.theft(seen);
      if (!him) L.heat?.add(CREW.includes(n.role) ? 60 : WRONG_HEAT);
    }
    this._toast(him ? 'Got them · That is the detective · Run, or accuse them now' : after ? n.name + ' can’t see · Run' : CREW.includes(n.role) ? n.name + ' can’t see · They will want a word' : 'Wrong person · ' + (seen.length ? seen.length + ' saw you do it' : 'Nobody saw'));
  }

  /** Bent over, seeing nothing. */
  reel(n, sec) { n.stagger = Math.max(n.stagger || 0, sec); n.huntSpeed = 0; if (n.bt29 && ![...this.reels].some((r) => r.n === n)) { const r = new Reel(n); this.reels.add(r); postPose.add(r); } }

  _puff(n) {
    const inv = this.L.propGroup.matrixWorld.clone().invert(), p = this.L.player.position;
    const head = n.bt29?.bones.Head ? at(n.bt29.bones.Head) : n.pos.clone().setY(n.pos.y + 1.55);
    const dir = new V(p.x - n.pos.x, 0, p.z - n.pos.z).normalize();
    head.addScaledVector(dir, 0.17); head.y += 0.03;
    this.cloud = { t: 0, bits: this.dust.children.map(() => ({
      p: head.clone().addScaledVector(dir, Math.random() * 0.22).applyMatrix4(inv),
      v: new V((Math.random() - 0.5) * 0.7, (Math.random() - 0.35) * 0.45, (Math.random() - 0.5) * 0.7).addScaledVector(dir, -0.25), s: 0.12 + Math.random() * 0.12, r: Math.random() * 6 })) };
    this.dust.visible = true;
  }
  _dustTick(dt) {
    const c = this.cloud; if (!c) return;
    c.t += dt;
    if (c.t > 1.5) { this.cloud = null; this.dust.visible = false; return; }
    const drag = Math.exp(-dt * 3.2);
    c.bits.forEach((b, i) => {
      const s = this.dust.children[i];
      b.v.multiplyScalar(drag); b.v.y -= dt * 0.13; b.p.addScaledVector(b.v, dt);
      s.position.copy(b.p); s.scale.setScalar(b.s * (1 + 1.7 * smooth(c.t / 0.9))); s.material.rotation = b.r + c.t * 0.4;
      s.material.opacity = 0.8 * smooth(c.t / 0.05) * (1 - smooth((c.t - 0.25) / 1.25));
    });
  }

  // ---------------------------------------------------------------- every live frame
  update(dt) {
    const L = this.L;
    this.powers.update(dt); for (const id in this.cd) this.cd[id] = Math.max(0, this.cd[id] - dt);
    for (const n of this.lured) {
      n.lured = Math.max(0, n.lured - dt);
      if (n.lookLure && n.isStaticCrowd && !n.seated) { const d = n.lureH - n.facing; n.facing = n.model.rotation.y = n.facing + Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 4); }
      if (!n.lured) { n.lookLure = false; this.lured.delete(n); }
    }
    for (const r of this.reels) {
      r.t += dt;
      if (r.t < 0.4) { const n = r.n, b = L.player.position, d = Math.atan2(b.x - n.pos.x, b.z - n.pos.z) - n.facing; n.facing = n.model.rotation.y = n.facing + Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 11); n.lureH = n.facing; n.lookLure = true; }   // hit from behind, he whirls round
      if (!(r.n.stagger > 0) || r.n.grappling || r.n.down) { this.reels.delete(r); postPose.delete(r); }
    }
    const f = this.fling;
    if (f) {
      f.t += dt;
      if (f.act && f.t >= LET_GO) { const act = f.act; f.act = null; act(); }
      if (f.t >= THROW_SEC) { postPose.delete(f); this.fling = null; }
    }
    this._tossTick(dt); this._dustTick(dt); this._hud();
  }

  _hud() {
    const L = this.L, hide = L.mode !== 'live' || L.isModalOpen() || !!L.boarding || !!L.hud?.hudHidden || !!L.takedown?.dead || !!L.takedown?.brig?.moving;
    if (this.ui.hidden !== hide) this.ui.hidden = hide;
    if (hide) return;
    const off = L.takedown?.brig?.inside || L.takedown?.busy || L.player.isHiding;
    const chaser = L.heat?.chase && !L.heat.chase.searching ? L.heat.chase.n : null;
    for (const id of this.ids) {
      const s = this.slots[id], left = this.cd[id], ready = !left && !off;
      const hot = ready && id === 'snuff' && !!chaser && chaser.visible && flat(chaser.pos, L.player.position) < SNUFF_REACH;
      const cls = 't' + (left || off ? ' cool' : '') + (hot ? ' hot' : '') + (id === 'change' && this.own ? ' worn' : '');
      if (s.el.className !== cls) s.el.className = cls;
      const sec = left ? String(Math.ceil(left)) : '';
      if (s.sec.textContent !== sec) { s.sec.textContent = sec; s.cool.style.setProperty('--p', (left / COOL[id] * 100).toFixed(1) + '%'); }
      const name = id === 'change' && this.changing ? 'Changing…' : id === 'change' && this.own && !left ? 'Change back' : LABEL[id];
      if (s.name.textContent !== name) s.name.textContent = name;
    }
  }

  state() { return { powers: this.powers.state(), cd: this.ids.map((i) => Math.ceil(this.cd[i])).join(), own: this.own, changing: !!this.changing, lured: [...this.lured].map((n) => n.id), reel: [...this.reels].map((r) => r.n.id) }; }
}
