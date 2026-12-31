import { THREE as T } from './three.js?v=20261223-wheel1';
import { fairMade } from './FairLook.js?v=20261223-wheel1';
import { fairTalk } from './FairTalk.js?v=20261223-wheel1';
import { BLAZE, HEAT, kindle } from './FairFire.js?v=20261223-wheel1';

/**
 * The evening. Eighteen minutes on your own watch, an hour on the Fair's: the lights come on, then the Electricity
 * Building burns, then the wind takes the fire west and the ways out go one at a time. What you carry through one of them is yours.
 */
import { FIRE } from './Place.js?v=20261223-wheel1';
export { FIRE };
export const SPREAD = 840, END = 1080;
const DAYBREAK = 19 * 60 + 45;   // the lamps are lit at a quarter to eight
export const watch = (sec) => { const m = DAYBREAK + Math.floor(sec / 18), h = Math.floor(m / 60); return `${h > 12 ? h - 12 : h}:${String(m % 60).padStart(2, '0')} PM`; };
const money = (v) => '$' + Math.round(v).toLocaleString('en-US'), ease = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** The three ways out. `wait`: where people gather for it. */
export const WAYS = [
  { id: 'cabs', by: 'cab', name: 'Cab rank', full: 'the cabs on Cottage Grove', act: 'Take a cab into the city', on: 'cab', pos: [-249, 0, -50], shut: 930, wait: [-250.6, -60, -241, -40], eye: [-245, 2.7, -51, -120, 13, -45], out: 'You are away down Cottage Grove', gone: 'The cabs have bolted. The fire is on the Midway.' },
  { id: 'train', by: 'the evening train', name: 'Evening train', full: 'the evening train', act: 'Board the evening train', on: 'train', pos: [-131.5, 0, -7], shut: 1005, wait: [-132.6, -12, -127, 12], eye: [-168, 9, 24, -86, 15, -20], out: 'The evening train takes you out', gone: 'The train has pulled out. The station is alight.' },
  { id: 'steamer', by: 'the lake steamer', name: 'Lake steamer', full: 'the lake steamer', act: 'Board the lake steamer', on: 'steamer', pos: [96, 0, 0], shut: END, wait: [52, -28, 94, 28], eye: [138, 11, 30, -40, 13, -20], out: 'The lake steamer carries you off', gone: '' },
];
const EVENTS = [
  [0, 'Evening', 'The lights are coming on. The last rides out leave after dark, so fill your pockets while you can.'],
  [432, 'Smoke', 'Somebody has seen smoke over the Electricity Building.'],
  [FIRE, 'Fire', 'The Electricity Building is alight and the power is gone. There are three ways out.'],
  [600, 'The roof has caught', 'Nobody can get inside now. The crowd is making for the cabs, the train and the steamer.'],
  [SPREAD, 'The fire spreads', 'The wind is off the lake and carrying it west. The ways out will close one at a time.'],
  [930, 'The cabs are gone', 'The fire is on the Midway. The train and the steamer are still taking people.'],
  [1005, 'The train is gone', 'The station is alight. Only the lake steamer is left, at the end of the pier.'],
];
const NOTES = [[870, 'The cabs leave in one minute'], [945, 'The evening train leaves in one minute'], [1020, 'The lake steamer casts off in one minute'], [1055, 'The steamer is taking in her lines · Run']];

export function installNight({ living: L, shipLoader: s, lighting, npcManager: M, player, hud, scene }) {
  const fire = kindle(); scene.add(fire.group); let idx = 0, note = 0, dark = null, boarding = null, air = 1, ember = 0, tick = 0, fled = 0, last = -1;
  const now = () => L.run.fairSec || 0, open = (w, t = now()) => t >= FIRE && t < w.shut, left = (w) => Math.max(0, Math.ceil(w.shut - now()));

  // ---- lamps --------------------------------------------------------------------------------------------------
  const lamps = s.fairLamps.fair, blaze = BLAZE.map(([x, y, z, reach, born]) => Object.assign(['Fair.scenery', [x, y, z], [1, 0.42, 0.12], 900, reach], { fire: true, born, out: true }));
  // Oil lamps at the ways out: they burn whether there is power or not.
  const oil = [[96, 2.6, -1.8, 13], [99, 3.6, 7, 15], [-132, 3, -7, 13], [-132, 3, 8, 13], [-251.2, 2.6, -53, 13], [-251.2, 2.6, -45, 13]].map(([x, y, z, r]) => ['Fair.scenery', [x, y, z], [1, 0.66, 0.34], 60, r]); lamps.push(...oil, ...blaze);
  const rig = lighting.rigs, c = (v) => new T.Color(v), TINTS = ['sky', 'ground', 'key', 'fog'], SUMS = ['hemi', 'keyI', 'fill', 'env', 'fogD'];
  const own = (r) => { const q = {}; for (const f of TINTS) q[f] = r[f].clone(); for (const f of SUMS) q[f] = r[f]; return q; }, base = { out: own(rig.out), in: own(rig.in) }, mid = own(rig.out);
  /** One light's settings between two others; what they leave out stays as it is by day. */
  const mix = (r, a, b, k, of) => { for (const f of TINTS) r[f].copy(a[f] || of[f]).lerp(b[f] || of[f], k); for (const f of SUMS) { const x = a[f] ?? of[f]; r[f] = x + ((b[f] ?? of[f]) - x) * k; } };
  for (const r of [rig.out, rig.in]) for (const f of TINTS) r[f] = r[f].clone();
  const DUSK = { hemi: 1.15, sky: c(0x8c97c4), ground: c(0x8f8290), keyI: 0.95, key: c(0xb7bde0), fill: 0.7, fog: c(0x1b2032), fogD: 0.0034 };
  const BLACK = { hemi: 0.62, sky: c(0x6d7da6), ground: c(0x6a4a3c), keyI: 0.85, key: c(0xa8b6d8), fill: 0.55, fog: c(0x0f1018), fogD: 0.0036 }, BURN = { hemi: 0.86, sky: c(0x7e7480), ground: c(0xe0702c), keyI: 0.95, key: c(0xe2a482), fill: 0.6, fog: c(0x1f0f0a), fogD: 0.0034 };
  const INDARK = { hemi: 0.5, sky: c(0x8b93ac), ground: c(0x9a6442), keyI: 0.95, key: c(0xb4bcd4), env: 0.26, fogD: 0.006 };
  const glowOf = { bulb: 3.2, glow_blue: 0.9, glow_rose: 0.9, lamp_glow: 2.6 }, court = [], jets = [];
  function lights(t) {
    if (!court.length) { court.push(...lamps.filter((l) => l.circuit === 'court.lamps')); court.sort((a, b) => a[1][0] - b[1][0]); for (const g of s.loadedChunks.values()) g.traverse((o) => { if (/^(Electric fountain|Searchlight beam)$/.test(o.name)) jets.push(o); }); }
    const cut = t >= FIRE, fail = t > FIRE - 2.2 && !cut ? (Math.sin(t * 41) * Math.sin(t * 17.3) > -0.2 ? 1 : 0.25) : 1, here = s.district === 'fair';
    let turned = false; const put = (l, out) => { if (!!l.out !== out) { l.out = out; turned = true; } };
    court.forEach((l, i) => put(l, cut || t < 6 + i * 1.3)); for (const l of lamps) if (l.circuit === 'court.illumination') put(l, cut || t < 34); for (const l of blaze) put(l, t < l.born);
    const bulbs = cut ? 0 : ease(32, 46, t) * fail, globes = cut ? 0 : ease(5, 32, t) * fail; for (const k in glowOf) { const m = fairMade.get(k); if (m) m.emissiveIntensity = glowOf[k] * (!here ? 1 : k === 'lamp_glow' ? globes : bulbs) + (cut && here ? 0.02 : 0); }
    for (const j of jets) j.visible = !cut && t > 40; s.powerOff = cut;
    const out = rig.out, inn = rig.in; if (!cut || !here) { mix(out, DUSK, base.out, here ? ease(8, 60, t) : 1, base.out); mix(inn, base.in, base.in, 0, base.in); } else { mix(mid, BLACK, BURN, ease(FIRE + 25, 640, t) * 0.75 + ease(SPREAD, 960, t) * 0.25, base.out); mix(out, mid, mid, 0, base.out); mix(inn, INDARK, INDARK, 0, base.in); }
    if (turned) s.refreshLights(player.position, player.currentDeck);
    for (const l of s.pool) if (l.userData.lamp?.fire) l.intensity = Math.min(l.intensity, l.userData.full) * (0.84 + 0.1 * Math.sin(t * 9 + l.position.x) + 0.08 * Math.sin(t * 23 + l.position.z)) ;
  }

  // ---- the crowd ----------------------------------------------------------------------------------------------
  const pre = new Map(), rnd = (a, b) => a + Math.random() * (b - a), inside = (w, p) => p.x > w.wait[0] - 2 && p.x < w.wait[2] + 2 && p.z > w.wait[1] - 2 && p.z < w.wait[3] + 2, law = (n) => ['guard', 'officer'].includes(n.role);
  const spot = (w) => { for (let i = 0; i < 12; i++) { const x = rnd(w.wait[0], w.wait[2]), z = rnd(w.wait[1], w.wait[3]); if (s.getRoomAt('Fair', x, z) && M._free(x, 0, z)) return { pos: [x, 0, z], wait: rnd(4, 11), heading: Math.atan2(w.pos[0] - x, w.pos[2] - z) }; } return { pos: [...w.pos], wait: 6, heading: 0 }; };
  const burning = (x, z) => x > -101 && x < -63 && z > -59 && z < -33;
  // Two in five stop at a safe distance and watch it burn, until it comes for them too.
  const WATCH = [[-76, -30, -52, 30], [-44, 19, 46, 32], [-44, -32, 46, -19], [-196, -55, -142, -45]].map((wait) => ({ wait, pos: [-82, 0, -46], shut: SPREAD }));
  /** Everybody picks the nearest way out they still have time for, and runs. */
  function send(n, t, first) {
    const far = (w) => Math.hypot(w.pos[0] - n.pos.x, w.pos[2] - n.pos.z) * (w.id === 'train' ? 1.45 : 1), gap = (w) => Math.max(0, w.wait[0] - n.pos.x, n.pos.x - w.wait[2]) + Math.max(0, w.wait[1] - n.pos.z, n.pos.z - w.wait[3]), can = WAYS.filter((w) => w.shut > t + far(w) / 2.3 + 8), w = can.sort((a, b) => far(a) * (0.8 + ((n.id * 7 + a.shut) % 5) / 10) - far(b) * (0.8 + ((n.id * 7 + b.shut) % 5) / 10))[0] || WAYS[2], stay = first && n.id % 5 < 2;
    if (n.seated || n.isStaticCrowd) { n.seated = n.isStaticCrowd = false; n.party = null; const [x, z] = M._nearestFree(n.pos.x, n.pos.y, n.pos.z) || [n.pos.x, n.pos.z]; n.pos.x = x; n.pos.z = z; }
    const to = stay ? { ...[...WATCH].sort((a, b) => gap(a) - gap(b))[0], shut: SPREAD + n.id * 13 % 60 } : w; n.way = to; n.routine = [spot(to), spot(to), spot(to), spot(to)]; n.stopIdx = 0; n._leg = null; n.speed = 2.35 + (n.id % 6) * 0.14; n.waitTimer = first ? 0.6 + Math.hypot(n.pos.x + 82, n.pos.z + 46) * 0.055 + (n.id % 7) * 0.5 : rnd(0, 2);
  }
  const mine = (n) => n.deck === 'Fair' && !n.down && !n.puppet && !n.stashed && !n.custody && !n.part;
  function flee(t) {
    for (const n of M.npcs) {
      if (!mine(n)) continue;
      if (!pre.has(n)) pre.set(n, { speed: n.speed, routine: n.routine, stopIdx: n.stopIdx, pos: n.pos.clone(), deck: n.deck });
      if (law(n)) { const keep = n.routine.filter((r) => !burning(r.pos[0], r.pos[2]) && !(r.pos[0] < -100 && r.pos[2] < -34)); if (keep.length !== n.routine.length) { n.routine = keep.length > 1 ? keep : [spot(WAYS[2]), { pos: [-56, 0, 10], wait: 5, heading: 0 }, { pos: [-56, 0, -14], wait: 5, heading: 0 }]; n.stopIdx = 0; n._leg = null; } continue; }
      send(n, t, true);
    }
  }
  function crowd(t) {
    for (const n of M.npcs) {
      if (L.match?.on && !n.way && !pre.has(n) && mine(n) && !law(n)) { pre.set(n, { speed: 1.3, routine: n.routine, stopIdx: 0, pos: n.pos.clone(), deck: n.deck }); send(n, t, false); continue; }   // somebody else was moving them until now
      if (!n.way || !mine(n) || law(n)) continue; const p = pre.get(n);
      if (inside(n.way, n.pos)) { if (n.speed > 2 && p) n.speed = p.speed * 1.1; }
      if (t >= n.way.shut && n.way !== WAYS[2]) { const seen = L.evening.players().some((q) => q.deck === 'Fair' && Math.hypot(q.x - n.pos.x, q.z - n.pos.z) < 45); if (n.way.id && inside(n.way, n.pos) && !seen && n.id % 3) { n.stashed = true; n.way = null; } else send(n, t, false); }
    }
  }
  function calm() {
    for (const [n, p] of pre) { n.speed = p.speed; n.routine = p.routine; n.stopIdx = p.stopIdx; n.pos.copy(p.pos); n.root.position.copy(n.pos); n.deck = p.deck; n.stashed = false; n.way = null; n._leg = null; n.waitTimer = 1; } pre.clear();
  }

  // ---- the ways out -------------------------------------------------------------------------------------------
  const pins = WAYS.map((w) => { const el = L.dom.pinExtract.cloneNode(true); el.id = 'lsPinWay' + w.id; el.hidden = true; L.dom.pinExtract.parentElement.append(el); return { w, el, label: el.querySelector('.ls-pin-label'), at: new T.Vector3(...w.pos) }; });
  const hide = L._hideAllWorldPins.bind(L); L._hideAllWorldPins = () => { hide(); for (const p of pins) p.el.hidden = true; };
  const near = () => player.currentDeck === 'Fair' && WAYS.find((w) => Math.hypot(player.position.x - w.pos[0], player.position.z - w.pos[2]) < 2.6);
  const ground = s.ground, offers = ground.offers, take = ground.take; const railDead = (b) => s.powerOff && b.deck === 'Intramural' || s.powerOff && /^Intramural/.test(b.to);
  ground.offers = (p, consider) => {
    offers(p, (q, d, pos) => {
      if (q.ride && railDead(q.ride)) return consider({ ...q, label: 'The elevated is dead · No power', ride: { dead: 'The current is off. Walk down the stairs.' } }, d, pos);
      if (now() >= WAYS[1].shut && q.ride?.to === 'Englewood.station.board') return consider({ ...q, label: 'The last train has gone', ride: { dead: 'The station is burning. Get to the steamer.' } }, d, pos);
      if (now() >= WAYS[1].shut && q.ride?.to === 'Fair.platform.board') return consider({ ...q, label: 'Ride the relief train to the Court of Honor', ride: { relief: true } }, d, pos); consider(q, d, pos);
    });
    if (p.currentDeck !== 'Fair') return;
    for (const w of WAYS) { const d = Math.hypot(w.pos[0] - p.position.x, w.pos[2] - p.position.z); if (d > 2.6) continue; const why = block(w); consider({ kind: 'ride', ride: { way: w }, label: why || w.act + (L.run.haul > 0 ? ' with ' + money(L.run.haul) : '') }, d, [w.pos[0], 1.2, w.pos[2]]); }
  };
  const block = (w) => { const t = now(); return t < FIRE ? w.name + ' · Not before ' + watch(FIRE) : t >= w.shut ? w.name + ' · Gone' : L.heat?.chase ? 'Lose the Guard first · They will stop you getting on' : boarding ? 'Getting aboard' : ''; };
  ground.take = (q) => {
    if (q.dead) { hud.showToast(q.dead); return { ok: false }; }
    if (q.relief) { s.travel({ x: -58, y: 0, z: 22, h: Math.PI / 2, deck: 'Fair', type: 'train', to: 'the Court of Honor' }); return { ok: true }; }
    if (!q.way) return take(q);
    const why = block(q.way); if (why) { if (!boarding) hud.showToast(why); L.audio?.playLocked?.(); return { ok: false }; }
    boarding = { w: q.way, t: 0 }; hud.showToast('Getting aboard · Stay where you are'); return { ok: true };
  };
  function aboard(dt) {
    if (!boarding) return; const w = boarding.w; boarding.t += dt;
    if (near() !== w || L.heat?.chase || player.isHiding || L.takedown?.dead || L.match?.pvp?.dying || !open(w, now() - boarding.t)) { boarding = null; hud.showToast('You did not get on'); return; }
    if (boarding.t > 2.4) { boarding = null; finish(w); }
  }
  /** Out, with what you carry; or, with no way given, not out at all. */
  function finish(w) {
    if (L.mode !== 'live' || L.run.outcome) return; const r = L.run, d = L.dom, kept = !!w, m = d.payoutModal, at = watch(Math.min(END, now()));
    L.heat.reset(); if (L.raid) L.raid.wardrobes = () => L.hiding.doors(); L.hiding.reset(); L.hunter.stop(); L.tools.ui.hidden = true; L.boarding = null; r.exit = w?.name || null; if (L.wheel.riders.has('you')) { L.wheel.leave('you'); L.wheel.ask?.('f.leave', {}); player.isSeated = false; } r.outcome = kept ? 'escaped' : 'burned'; L.mode = 'payout'; L.clearInputs?.(); document.exitPointerLock?.();
    L._closeSocial(); L._closeSafe(); L._closePickpocket(); L._hideAllWorldPins(); d.actionPrompt.hidden = d.liveHud.hidden = d.haulPop.hidden = true; if (d.phaseBanner) d.phaseBanner.hidden = true; L.interaction.reticle.visible = false;
    if (kept && L.match?.on) r.haul += L.match.pvp.contest.cash();   // the big prize counts once you are out with it
    const carried = r.haul + (kept ? 0 : r.confiscated || 0), bonus = kept && r.mistakes === 0 && carried > 0 ? 300 : 0, pay = (r.carried = carried, L.goals.finish(kept ? 'escaped' : 'burned')), total = kept ? carried + bonus + pay : 0;
    r.banked = total; L._payStyle(kept); if (!kept) r.haul = 0; L.profile.bank += total; if (kept) L.profile.bestHaul = Math.max(L.profile.bestHaul, carried); L.profile.runs++; L._saveProfile();
    m.querySelector('.ls-eyebrow').textContent = (kept ? 'Out by ' + w.on : 'Left behind') + ' · ' + at; m.querySelector('.ls-payout-title').textContent = kept ? w.out : 'The fire has the fair';
    d.payHaul.previousElementSibling.textContent = kept ? 'Haul carried out' : 'Haul lost in the fire'; d.payHaul.textContent = money(carried); d.payBonus.previousElementSibling.textContent = kept ? 'Nobody the wiser' : 'Escape bonus'; d.payBonus.textContent = bonus ? '+' + money(bonus) : '$0'; d.payTotal.textContent = money(total); d.payBank.textContent = L._debtText(); d.payFill.style.width = L._debtPct();
    d.btnPayDebt2.hidden = true; d.btnReturnStaging.className = 'ls-primary-btn'; d.btnReturnStaging.textContent = L.match?.on ? 'Back to the lobby' : 'Back to the menu'; if (L.match?.on) L.match.pvp.finish(kept ? 'escaped' : 'sunk', total, w?.by);
    const cur = L.hideout.curtain; cur.className = 'down'; shade(0); setTimeout(async () => { if (s.district !== 'fair' || player.currentDeck !== 'Fair') await L.takedown.teleport(-56, 0, 14, 0, 'Fair'); view = { eye: w ? w.eye : [-30, 3.2, 24, -84, 13, -30], t: 0 }; player.root.visible = false; scene.fog.density = 0.002; cur.className = 'up'; m.classList.add('escaped'); m.hidden = false; L.audio?.[kept ? 'playSafeOpen' : 'playLocked']?.(); d.btnReturnStaging.focus({ preventScroll: true }); }, 900);
  }
  L.dom.payTotal.previousElementSibling.textContent = 'Banked tonight'; let view = null;
  function look(dt) {   // the last sight of it, from whatever is carrying you off
    if (!view) return; view.t += dt; const [x, y, z, a, b, e] = view.eye, cam = L.camera, k = 10 * (1 - Math.exp(-view.t * 0.035)); cam.position.set(x + k * Math.sign(x + 30) * 0.6, y + k * 0.05, z); cam.lookAt(a, b, e); if (cam.fov !== 58) { cam.fov = 58; cam.updateProjectionMatrix(); }
    if (s.rides && view.eye === WAYS[1].eye) s.rides.train.visible = true;
  }

  // ---- heat and smoke -----------------------------------------------------------------------------------------
  const veil = Object.assign(document.createElement('div'), { id: 'smokeVeil' }); veil.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:6;opacity:0;transition:opacity .4s;background:radial-gradient(ellipse at 50% 55%,rgba(38,20,12,.25),rgba(14,8,6,.97) 78%)'; document.body.append(veil); const shade = (v) => { veil.style.opacity = v.toFixed(2); };
  function heat(dt, t) {
    if (player.currentDeck !== 'Fair' || L.takedown?.brig?.inside || L.match?.pvp?.dying) { air = 1; shade(0); return; } const p = player.position; let hot = 0;
    for (const [x, z, r, born] of HEAT) { if (t < born + 4) continue; const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 0.01; if (d < r + 2.2) hot = Math.max(hot, 1 - (d - r) / 2.2); if (d < r && p.y < 2) { const q = player.collisionWorld.resolveCapsuleXZ(x + dx / d * r, p.y, z + dz / d * r, player.capsuleRadius, player.height, null, true); p.x = q.x; p.z = q.z; } }
    const choke = burning(p.x, p.z) && t > 545 ? (t > 610 ? 0.09 : 0.035) : 0; air = Math.max(0, Math.min(1, air + (choke ? -choke : 0.25) * dt)); shade(Math.min(0.96, (1 - air) * 1.05 + Math.min(1, hot) * 0.22));
    if (choke && ember <= 0) { ember = 4; hud.showToast(air < 0.45 ? 'You cannot breathe · Get out now' : 'The smoke is getting into your lungs · Get out'); } ember -= dt;
    if (air <= 0 && L.mode === 'live') { const w = 'the smoke'; shade(0); L._caught(w, { eyebrow: 'Lost in the fire', title: 'The smoke got you', killed: 'smoke' }); }
  }
  function leave(t) {   // what carries people off does go
    const R = s.rides; if (!R) return; const a = Math.max(0, t - WAYS[1].shut); R.train.position.z = -4 + Math.min(200, a * a * 0.22); R.train.visible = a < 32 ;
    const b = Math.max(0, t - WAYS[0].shut); R.cabs.visible = b < 14; R.cabs.position.z = Math.min(60, b * 0.6 * Math.min(b, 6)); R.cabs.children.forEach((k, i) => { k.position.y = b ? Math.abs(Math.sin(t * 7 + i)) * 0.035 : 0; });
    if (view?.eye === WAYS[2].eye) R.steamer.visible = false;
  }

  // ---- what the screen says -----------------------------------------------------------------------------------
  L._updateLiveHudText = () => {
    rows();
    const d = L.dom, t = now(), room = s.roomsById.get(player.currentRoom?.id)?.name || (s.district === 'englewood' ? 'Englewood' : 'The fairgrounds'), alight = t >= FIRE;
    d.clockVal.textContent = watch(t) + (alight ? t >= SPREAD ? ' · Closing' : ' · Fire' : ''); d.clockPill.classList.toggle('danger', alight); d.haulVal.textContent = money(L.run.haul);
    let say = room + ' · Rides out from ' + watch(FIRE); const late = WAYS.filter((w) => open(w)), next = late[0];
    if (alight && next) { const n = left(next), soon = n <= 90; say = boarding ? 'Getting aboard ' + boarding.w.full + '…' : soon ? next.name + ' leaves in ' + n + 's · ' + (late.length > 1 ? 'Then only ' + late.slice(1).map((w) => w.full).join(' and ') : 'It is the last way out') : 'Get out · ' + late.map((w) => w.name + ' until ' + watch(w.shut)).join(' · '); }
    d.leadChip.classList.toggle('danger', alight && !!next && left(next) <= 90); if (d.leadChip.textContent !== say) d.leadChip.textContent = say;
  };
  const rows = () => { const html = [...(L.vault ? [L.vault.row()] : []), ...L.evening.step.rows()].slice(0, 5).map(([done, text], i) => '<div class="ls-job' + (done ? ' done' : '') + '"><b>' + (i + 1) + '</b>' + text + '</div>').join(''); if (L.dom.jobs.innerHTML !== html) L.dom.jobs.innerHTML = html; };
  L._talkInfo = (n) => { const w = n.way?.id && open(n.way) ? n.way : WAYS.find((q) => open(q)); return fairTalk(n, s.getRoomAt(n.deck, n.pos.x, n.pos.z), { rumour: now() < FIRE && n.role === 'passenger' && !n.part ? L.evening.book.rumour(L.evening, Number(n.id)) : null, fire: now() >= FIRE, home: s.districtOf(n.deck) === 'englewood', role: player.role, way: w ? { cabs: 'The cabs, at the far end of the Midway. Go while there are any left!', train: 'The evening train, at the platform behind the station. Hurry!', steamer: 'The steamer, out on the pier, past the big columns. Run!' }[w.id] : 'I do not know. The water, anywhere, only go!' }); };
  s.goals = () => [...(now() >= FIRE ? WAYS.filter((w) => open(w)) : WAYS).map((w) => ({ pos: w.pos, name: w.name })), { pos: [-81, 0, 8], name: 'Treasury vault' }, { pos: [-214, 0, -52], name: 'Shooting stall' }];
  function signs() {
    const p = player.position; for (const q of pins) { const show = open(q.w) && player.currentDeck === 'Fair' && near() !== q.w; if (show) { const n = left(q.w), t = q.w.name + ' · ' + Math.round(p.distanceTo(q.at)) + ' m' + (n <= 60 ? ' · ' + n + 's' : ''); if (q.label.textContent !== t) q.label.textContent = t; } L._placePin(q.el, q.at, 2.4, show, 'Fair'); }
    // Two ways out in one line of sight: one sign over the other.
    const up = pins.filter((q) => !q.el.hidden).map((q) => ({ q, x: parseFloat(q.el.style.left), y: parseFloat(q.el.style.top) })); up.forEach((a, i) => { for (const b of up.slice(0, i)) if (Math.abs(a.x - b.x) < 150 && Math.abs(a.y - b.y) < 46) a.y = b.y - 48; a.q.el.style.top = a.y + 'px'; });
  }

  /** Every yard of the grounds belongs to some place on the map. Whoever is standing on none of them has got outside the railings: back to where they last were. */
  let astray = 0, lastIn = null;
  function astrayed(dt) {
    const p = player.position; if (L.mode !== 'live' || player.currentDeck !== 'Fair' || L.wheel.riders.has('you') || L.takedown?.busy || L.match?.pvp?.dying) { astray = 0; return; }
    if (s.getRoomAt('Fair', p.x, p.z)) { astray = 0; (lastIn ||= new T.Vector3()).copy(p); return; }
    if ((astray += dt) > 1.5 && lastIn) { astray = 0; L.takedown.teleport(lastIn.x, 0, lastIn.z, player.facing, 'Fair'); }
  }

  // ---- one evening ------------------------------------------------------------------------------------------------
  function begin() { calm(); idx = note = fled = 0; air = 1; last = -1; boarding = null; view = null; shade(0); player.root.visible = true; L.dom.payoutModal.classList.remove('escaped'); if (s.rides) { s.rides.steamer.visible = s.rides.train.visible = s.rides.cabs.visible = true; } fire.set(0); lights(0); leave(0); }
  /** What goes on whether or not this player is still about. */
  function world(dt) { const t = L.run.fairSec = Math.min(END, L.run.fairSec + dt); if (t >= FIRE && !fled) { fled = 1; flee(t); } if (fled && (tick -= dt) <= 0) { tick = 0.5; crowd(t); } return t; }
  function step(dt) {
    const t = world(dt);
    lights(t); leave(t); fire.set(s.district === 'fair' ? t : 0);
    let e = null; while (idx < EVENTS.length && t >= EVENTS[idx][0]) e = EVENTS[idx++]; if (e) L._phaseBanner({ name: e[1] + ' · ' + watch(t), at: null, say: e[2] });
    while (note < NOTES.length && t >= NOTES[note][0]) { if (t < NOTES[note][0] + 5) hud.showToast(NOTES[note][1]); note++; }
    heat(dt, t); aboard(dt); astrayed(dt); if (L.mode === 'live') signs(); if (t >= END && L.mode === 'live') finish(boarding?.w || null);   // one foot on it already
  }
  /** Ours to move from now on (Match.js). */
  const wake = (n) => { if (now() >= FIRE && !n.way) { n.stopIdx = 0; n._leg = null; } };
  return { begin, step, world, wake, look, ways: WAYS, clock: () => watch(now()), after(dt) { if (L.mode === 'staging' && now() > 0) { L.run.fairSec = 0; begin(); lights(300); }   // back at the menu: a new evening
    if (L.mode === 'payout') { lights(now()); fire.set(now()); leave(now()); if (!L.watch?.on) look(dt); } }, finish, get away() { return !!view; }, get state() { return { t: now(), air, boarding: boarding?.t, fled, watching: M.npcs.filter((n) => n.way && !n.way.id).length, at: Object.fromEntries(WAYS.map((w) => [w.id, M.npcs.filter((n) => n.way === w && inside(w, n.pos)).length])), stashed: M.npcs.filter((n) => n.stashed).length }; } };
}
