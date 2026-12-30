// Borrowed Time · STEPPING IN: what you can do to a story that would otherwise run by itself.
//
//   WATCH    Hear a handover and you know both of them: their real names show, and you can lie to them.
//            Hold E · Study tells you who is guarding a pocket or waiting for somebody.
//   STEAL    Lift it from whoever has it (hold E, from behind). Or F while it is changing hands: quick, and everybody sees.
//   LIE      E on somebody you know. Call it off, send them to the wrong place, make them hide it, or say you came for it.
//   SELL     The people it was meant for pay more than 2074 does.
//   POISON   Hold E, from behind. No struggle: they walk on for a quarter of a minute, then fall. F searches them.
//            Two doses a voyage. A body that is found is carried off, and what it carried goes with it.
//
//   The rules of each story live with the story (Play.js, TwelfthShare.js). Everything here goes through its take(), talk(), study().
import { FAIR } from './Place.js?v=20261223-wheel1';
import { sees } from './Social.js?v=20261223-wheel1';

export const left = (n) => ['no doses', 'one dose', 'two doses', 'three doses'][n] + ' left';
export const DOSES = 2, SLOW = 14;            // real seconds from the drink to the floor
const REACH = 1.7, GRAB = 2.3, FOUND_AT = 8, CARRY_AFTER = 24, ELSEWHERE = 60;   // CARRY_AFTER, ELSEWHERE: real seconds
const CREW = ['steward', 'officer', 'guard', 'sailor'];
const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const V = (k) => ({ k }), T = (who, text) => ({ who, text });

export class StepIn {
  constructor(E) {
    this.E = E; this.L = E.L; this.bodies = []; this.dosed = []; this.doses = DOSES; this.extra = [];   // extra: anything else that can offer something on F
    this.ui = document.createElement('div'); this.ui.id = 'evPrompt'; this.ui.hidden = true;
    const css = document.createElement('style');
    css.textContent = '#evPrompt{position:fixed;left:50%;bottom:36vh;transform:translateX(-50%);z-index:30;pointer-events:none;padding:8px 16px;background:#0b1519e0;border:1px solid #c9a35c;color:#ffe2a6;font:700 15px system-ui,sans-serif;letter-spacing:.02em;white-space:nowrap}#evPrompt[hidden]{display:none}#evPrompt kbd{font:inherit;color:#14110b;background:#ffe2a6;padding:1px 8px;margin-right:10px;border:0;border-radius:3px}';
    document.head.append(css); document.body.append(this.ui);
  }

  /** Whose story somebody is in, if any. */
  of(n) { return this.E.on.find((s) => s.find(n)); }
  toast(s) { this.L.hud?.showToast?.(s); }

  reset() {
    this._endTalk();
    for (const b of this.bodies) {
      const n = b.n;
      n.dead = n.stashed = false; n.down = 0; if (n.bt29) n.bt29.act = null;
      if (b.hunter) this.L.hunter._home(b.hunter, true);
      else if (!n.part) { Object.assign(n, b.was); n.pos.copy(b.at); n._leg = null; }
    }
    this.bodies = []; this.dosed = []; this.doses = DOSES + (this.L.skills?.has('third') ? 1 : 0); this.ui.hidden = true; this.hold = 0;
  }

  // ---------------------------------------------------------------- the wheel (Lens.js)
  _protected(n) {
    const L = this.L, o = L.oneGlass, c = Object.values(L.cast || {}).flat();
    return c.includes(n) || !!L.jobFor?.(n) || [o?.stage === 'theirs' ? null : o?.celia, o?.frank, o?.helper].includes(n);
  }
  slot(n) { return n && (n.role === 'passenger' || this.L.match?.on) && !n.seated && !n.casinoGuest && !n.down ? { id: 'poison', label: 'POISON', icon: 8 } : null; }
  block(n) {
    if (!this.doses) return 'NO DOSES LEFT';
    if (this._protected(n)) return 'YOU STILL NEED THEM';
    if (this.dosed.some((d) => d.n === n)) return 'ALREADY DONE';
    const p = this.L.player, d = p.position.distanceTo(n.pos);
    if (d > REACH) return 'MOVE CLOSER';
    if (p.isSeated || p.isRunning || n.flight) return 'WAIT FOR AN OPENING';
    if (((p.position.x - n.pos.x) * Math.sin(n.facing) + (p.position.z - n.pos.z) * Math.cos(n.facing)) / Math.max(0.001, d) >= 0.25) return 'GET BEHIND THEM';
    return '';
  }
  hint(n) { if (n.remote != null) return this.L.match.pvp.hint(n); return this.of(n)?.study(n) || (this.wary(n) ? '  /  Keeps one hand on a pocket' : this.E.book?.stray?.(n, this.of(n)) || ''); }
  /** In a match, other players and one ordinary passenger in four watch their pockets. So a hard ring is never proof that you have found a player. */
  wary(n) {
    const L = this.L; if (!L.match?.on || !n) return false; if (n.remote != null) return true;
    if (n.role !== 'passenger' || n === L.cast?.ashworth || L.jobFor?.(n) || this.worth(n)) return false;
    let h = 7; for (const c of String(n.id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 4 === 0;
  }

  poison(n) {
    if (n.remote != null) return this.L.match.pvp.poison(n, this);
    const L = this.L, seen = L.lens?.observersOf?.(n) || [];
    this.doses--; this.dosed.push({ n, t: SLOW, done: false, who: L.match?.me });
    L.audio?.playPickpocket?.(true);
    if (seen.length) { L.heat.theft(seen); this.toast((seen[0].name || 'Someone') + ' saw your hand · It works in a quarter of a minute'); }
    else this.toast('Nobody saw · It works in a quarter of a minute. Be somewhere else · ' + left(this.doses));
  }

  _fall(n, who = this.L.match?.me) {
    const L = this.L, H = L.hunter;
    const b = { n, t: 0, mine: who === L.match?.me, who, found: false, searched: false, at: n.pos.clone(), was: { deck: n.deck, routine: n.routine, stopIdx: n.stopIdx, speed: n.speed, isStaticCrowd: n.isStaticCrowd, waitTimer: 1, facing: n.facing } };
    if (H?.n === n) { const saved = H.saved; H._release(75); H.leaving = H.leaving.filter((g) => g.n !== n); b.hunter = { n, saved }; this.toast('That was the detective'); }
    n.dead = true; n.down = Infinity; n.isStaticCrowd = true; n.huntSpeed = 0; n.leaveAt = undefined; n.climbing = false; n.talking = false; n._leg = null;
    this.bodies.push(b);
    if (this.with === n) this._endTalk();
    this.of(n)?.died(n);
  }

  /** Somebody a story killed (Play.kill). Not your doing, unless you are found beside them. */
  lay(n, by) {
    n.dead = true; n.down = Infinity; n.isStaticCrowd = true; n.huntSpeed = 0; n.climbing = n.talking = false; n._leg = null;
    this.bodies.push({ n, t: 0, mine: false, found: false, searched: false, by, at: n.pos.clone(), was: {} });
  }

  _bodies(dt) {
    const L = this.L, p = L.player, td = L.takedown;
    for (const b of this.bodies) {
      const n = b.n; if (b.gone || this.of(n)?.keeps?.(n)) continue;
      b.t += dt;
      const here = n.deck === p.currentDeck, M = L.match?.on ? L.match : null, about = M ? this.E.players().some((q) => q.live && q.deck === n.deck) : here;
      if (!b.found && b.t > 1.5) {
        const w = here ? (L.npcManager?.npcs || []).find((o) => o !== n && o !== b.by && o.remote == null && !o.down && !o.seated && o.visible && o.deck === n.deck && o.pos.distanceTo(n.pos) < FOUND_AT && td?._looks(o, n.pos) &&
          L.raid.c.sight(n.deck, { x: o.pos.x, y: o.pos.y + 1.45, z: o.pos.z }, { x: n.pos.x, y: n.pos.y + 0.4, z: n.pos.z }, 0.02) === 1) : null;
        if (w || !about && b.t > ELSEWHERE && !M?.guest) { b.found = true; b.foundT = 0; b.w = w?.id ?? null; this._found(b, w); }
      } else if (b.found && !M?.guest && (b.foundT += dt) > CARRY_AFTER && (M ? !M.world.anyoneNear(n, 6) : !here || flat(n.pos, p.position) > 6)) {
        b.gone = true; n.stashed = true; n.root.visible = false; this.of(n)?.carriedOff(n);
      }
    }
  }

  _found(b, w) {
    const L = this.L, n = b.n, stranger = !this.of(n) && !b.hunter, p = L.player;
    if (L.match?.on && !b.mine && n.deck !== p.currentDeck) return;
    if (!w) { if (b.mine) L.heat.value = Math.min(49, L.heat.value + 8); return; }
    w.waitTimer = Math.max(w.waitTimer || 0, 3); w.facing = w.model.rotation.y = Math.atan2(n.pos.x - w.pos.x, n.pos.z - w.pos.z);
    L.hud?.showSubtitle?.(w.name || 'Guest', 'Somebody fetch the doctor. They are not breathing.', 3);
    const caught = flat(p.position, n.pos) < 5 && !p.isHiding && sees(L.raid, w, 9);
    if (!b.mine) { L.heat.value = Math.max(L.heat.value, Math.min(49, L.heat.value + (caught ? 30 : 0))); this.toast((w.name || 'Someone') + ' found a body' + (caught ? ', and you beside it' : '')); return; }
    if (caught) { L.heat.add(60, n.deck, n.pos); this.toast((w.name || 'Someone') + ' found the body, and you beside it'); }
    else { L.heat.value = Math.max(L.heat.value, Math.min(49, L.heat.value + (stranger ? 30 : 15))); this.toast((w.name || 'Someone') + ' found a body'); }
    if (stranger) {   // somebody who had nothing to do with anything: the crew take that personally
      const crew = (L.npcManager?.npcs || []).filter((o) => CREW.includes(o.role) && o.remote == null && !o.down && o.deck === n.deck).sort((u, v) => flat(u.pos, n.pos) - flat(v.pos, n.pos)).slice(0, 2);
      crew.forEach((o) => L.heat.remember(o));
      if (crew.length && !caught) this.toast('A stranger is dead for nothing · ' + (FAIR ? 'The Guard' : 'The crew') + ' here will know your face. Change your clothes');
    }
  }

  // ---------------------------------------------------------------- F: snatch, search, pick up
  _reach() {
    const L = this.L, p = L.player;
    if (L.mode !== 'live' || L.isModalOpen() || L.oneGlass?.busy || L.pickpocket?.open || p.isHiding || p.isSeated && !L.wheel?.riders.has('you') || p.inLift || L.takedown?.busy || L.takedown?.brig?.inside) return null;
    for (const S of this.E.on) for (const x of S.things) {
      if (x.stage === 'passing' && x.holder !== 'you') {
        const [a, b] = S._pair(x).map((q) => q.n);
        if (a.deck === p.currentDeck && Math.min(flat(a.pos, p.position), flat(b.pos, p.position)) < GRAB && this.L.raid.clear(p.position, a.pos)) return { say: 'Snatch ' + x.what + ' · everybody will see', go: () => this._snatch(S, x, a, b) };
      }
      if (x.holder === 'hidden' && x.spot.deck === p.currentDeck && Math.hypot(x.spot.x - p.position.x, x.spot.z - p.position.z) < 1.9) return { say: x.pick || 'Take ' + x.what + ' from where it is hidden', go: () => this._gain(S, x, 0, 'You found ' + x.what) };
    }
    const b = this.bodies.find((q) => !q.gone && !q.searched && q.t > (q.mine ? 0 : 0.6) && q.n.deck === p.currentDeck && flat(q.n.pos, p.position) < 2 && Math.abs(q.n.pos.y - p.position.y) < 1);   // also from the foot of the stairs
    if (b) return { say: 'Search the body', body: b.n, go: () => this._search(b) };
    for (const S of [...this.E.on, ...this.extra]) { const r = S.reach?.(p); if (r) return r; }
    return (L.match?.on ? L.match.pvp.reach(p) : null) || L.fists?.moves.reach(p) || null;
  }

  press(code) {
    if (code !== 'KeyF') return false;
    const r = this._reach(); if (!r || r.hold) return false;   // held: see update()
    r.go(); return true;
  }

  _snatch(S, x, a, b) {
    const L = this.L, seen = L.lens?.observersOf?.(a) || [];
    this._gain(S, x, 0, 'You have ' + x.what + ' · Run');
    S.snatched(x);
    L.style?.theft(x.value, [a, b, ...seen], { target: a });
    L.hud?.showSubtitle?.(b.name, 'Stop them! Somebody stop them!', 3);
    L.heat.add(60);
  }

  _search(b) {
    const L = this.L, S = this.of(b.n), seen = L.lens?.observersOf?.(b.n) || [], got = (S?.things || []).filter((x) => S.find(b.n).key === x.holder);
    b.searched = true; L.audio?.playPickpocket?.(true);
    if (seen.length) L.heat.theft(seen);
    const card = S?.card(b.n) || '';
    if (got.length) got.forEach((x) => this._gain(S, x, 0, 'It was on them · ' + x.what + (card ? ' · ' + card : '')));
    else if (!L.run.pickpocketedIds.has(b.n.id) && !L.run.emptied?.has(b.n.id)) { L.run.pickpocketedIds.add(b.n.id); L._awardHaul(90, '+$90 · Their purse'); this.toast(card || 'A purse, and nothing that explains anything'); }
    else this.toast(card || 'Nothing left on them');
  }

  _gain(S, x, flair, say) {
    S.take(x);
    if (x.value + flair) this.L._awardHaul(x.value + flair, '+' + money(x.value + flair) + ' · ' + x.title);
    this.L.audio?.playLeadTriggered?.(); this.toast(say); this.L._updateLiveHudText?.();
  }

  // ---------------------------------------------------------------- lifting (LivingSlice._attemptPickpocket)
  /** What this person's pocket is worth, if there is a story in it. */
  worth(n) { const x = this.of(n)?.holding(n); return x ? x.value || 1 : 0; }
  guarded(n) { return this.of(n)?.guarded(n) || false; }
  lifted(n, flair) { const S = this.of(n), x = S?.holding(n); if (!x) return false; this._gain(S, x, flair, 'You have ' + x.what + (S.buyers(x).length ? ' · ' + S.names(x) + ' would pay more than 2074' : '')); return true; }
  fumbled(n) { this.of(n)?.alarm(n); }

  // ---------------------------------------------------------------- lying (E, LivingSlice._openSocial)
  speakTo(n) {
    const O = this.L.oneGlass, mine = this.of(n)?.talk(n) || null, talk = this.L.goals?.talk(n, mine) || mine;
    if (!talk || !O?.celia && !FAIR || O.busy) return false;
    this.with = n; O.other = n; n.talking = true;
    const end = () => this._endTalk(), who = talk.who;
    const key = (k) => this.E.voices?.['The-Twelfth-Share|' + k] ? 'The-Twelfth-Share|' + k : k;
    const line = (l) => l == null ? [] : Array.isArray(l) ? l.flatMap(line) : [l.k ? V(key(l.k)) : T(l.who || who, l.text || l)];
    const turn = (talk) => O.say(line(talk.open), () => O.ask([...talk.options.map((o) => ({
      ...(o.k ? { k: key(o.k) } : { text: '“' + o.text + '”' + (o.tag ? '   ' + o.tag : '') }),
      then: () => { const r = o.go(); O.say(line(r.say), () => { if (r.toast) this.toast(r.toast); if (r.heat) this.L.heat.value = Math.min(49, this.L.heat.value + r.heat); if (r.next && this.with === n) { turn(r.next); return; } end(); this.L._updateLiveHudText?.(); }); },
    })), { text: 'Say nothing and walk away', then: end }]));
    turn(talk);
    return true;
  }
  _endTalk() { if (!this.with) return; this.with.talking = false; this.with = null; const O = this.L.oneGlass; if (O) O.other = null; }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    const L = this.L;
    if (!L.match?.guest) for (const d of this.dosed) {
      if (d.done || (d.t -= dt) > 0) continue;
      if (d.n.flight || d.n.climbing) continue;                       // not on the stairs
      d.done = true; if (!d.n.dead && !d.n.stashed && !this.of(d.n)?.immune?.(d.n)) this._fall(d.n, d.who);
    }
    this._bodies(dt);
    if (this.with) {
      const n = this.with, p = L.player;
      if (!L.oneGlass.busy || n.deck !== p.currentDeck) this._endTalk();
      else { n.waitTimer = Math.max(n.waitTimer || 0, 0.5); const h = Math.atan2(p.position.x - n.pos.x, p.position.z - n.pos.z) - n.facing; n.facing += Math.atan2(Math.sin(h), Math.cos(h)) * Math.min(1, dt * 5); n.model.rotation.y = n.facing; }
    }
    if (L.takedown?.brig?.inside || L.takedown?.brig?.moving) for (const S of this.E.on) for (const x of S.things) if (x.holder === 'you') S.seized(x, 'you are searched');
    const r = L.hands?.busy ? null : this._reach();
    if (r?.hold && L.keys?.KeyF && L.player.speed < 0.5 && !this.spent) { this.hold += dt; if (this.hold >= r.hold) { this.hold = 0; this.spent = true; r.go(); } } else { this.hold = 0; if (!L.keys?.KeyF) this.spent = false; }
    const say = r ? (r.hold ? 'Hold · ' : '') + r.say + (this.hold ? ' ' + '▮'.repeat(1 + Math.floor(this.hold / r.hold * 5)) : '') : '';
    if (this.ui.hidden !== !r) this.ui.hidden = !r;
    if (r && this.said !== say) { this.said = say; const k = document.createElement('kbd'); k.textContent = 'F'; this.ui.replaceChildren(k, say); }
  }

  rows() { return this.E.on.flatMap((s) => s.rows()).slice(0, 5); }
  state() { return { doses: this.doses, dosed: this.dosed.map((d) => [d.n.id, +d.t.toFixed(1), !!d.done]), bodies: this.bodies.map((b) => [b.n.id, b.n.deck, +b.t.toFixed(1), b.found, !!b.gone, b.searched]), prompt: this.ui.hidden ? '' : this.ui.textContent }; }
}
