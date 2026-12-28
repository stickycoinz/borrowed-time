// Borrowed Time · WHAT YOU DID TONIGHT, counted. Achievements (Goals.js) and the top of the room (Room.js) read it. It only watches.
export class Tally {
  constructor(L) { Object.assign(this, { L, most: 0, decks: new Set(), hid: 0, blended: 0, jailed: 0, out: 0, wriggled: 0, lost: 0, deaths: 0, floored: 0, over: 0, shot: 0, pockets: 0, bodies: 0, cured: 0, sold: 0, took: [], was: {} }); }
  /** Several times a second while you are aboard. */
  look(dt) {
    const L = this.L, r = L.run, p = L.player, td = L.takedown, w = this.was, v = L.match?.on ? L.match.pvp : null; if (!r || !p) return;
    this.most = Math.max(this.most, r.haul || 0); if (p.currentDeck) this.decks.add(p.currentDeck);
    if (p.isHiding) this.hid += dt; if (L.mingle?.mode) this.blended += dt;
    const jail = !!td?.brig?.inside, held = !!td?.struggle, dying = !!v?.dying;
    if (jail && !w.jail) this.jailed++; if (!jail && w.jail && !dying && !td.brig.freed) this.out++;
    if (w.held && !held && !jail && !dying && !td.brig?.moving) this.wriggled++;
    if (dying && !w.dying) this.deaths++;
    Object.assign(w, { jail, held, dying });
  }
  /** Passengers and crew, however you did it. Never another player: those are `players`. */
  get guests() { const L = this.L, ids = new Set([...(L.force?.cut || []), ...(L.gun?.killed || [])]); for (const b of L.evening?.step?.bodies || []) if (b.mine) ids.add(b.n.id); let k = 0; for (const n of L.npcManager?.npcs || []) if (ids.has(n.id) && n.remote == null) k++; return k; }
  get players() { const M = this.L.match; return M?.on ? M.pvp.kills.filter(([by]) => by === M.me).length : 0; }
  take(m) { this.took.push(m.lootStyle || m.style || (m.job ? 'job' : 'cache')); }
}
