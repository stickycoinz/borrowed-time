// Borrowed Time · Picking a passenger's cabin lock without the key.
//
//   Hold F at a locked cabin door. Three picks a voyage; each lock you open uses one up.
//   Standing it takes 4.5 s and the bolt snaps back loudly: the nearest crewman on the deck comes to look.
//   Crouched (C) it takes 8 s and nobody hears it.
//   Anyone who sees you at the lock treats it as theft (Heat.js). Let go and the progress slips back.
export const PICKS = 3;
const LOUD = 4.5, QUIET = 8, HEAR = 26, SEEN_AT = 0.7;
const isCabin = (d) => d && d.leaf && d.locked && (d.roles || []).includes('occupant');

export class LockPick {
  constructor(living) {
    this.L = living; this.v = 0; this.door = null; this.told = new Set();
    this.ui = document.createElement('div');
    this.ui.id = 'lsPick'; this.ui.hidden = true;
    this.ui.innerHTML = '<div class="pk-t"></div><div class="pk-b"><i></i></div>';
    const css = document.createElement('style');
    css.textContent = '#lsPick{position:fixed;left:50%;bottom:23%;transform:translateX(-50%);width:260px;text-align:center;color:#fff4dc;font:600 12px/1.3 system-ui,sans-serif;letter-spacing:.12em;text-shadow:0 1px 3px #000;z-index:40;pointer-events:none}' +
      '#lsPick[hidden]{display:none}#lsPick .pk-b{height:8px;margin-top:7px;border:1px solid #d9b56b;background:rgba(20,10,6,.7)}#lsPick i{display:block;height:100%;width:0;background:#e0a64b}#lsPick.seen .pk-t{color:#ff8a78}';
    document.head.append(css); document.body.append(this.ui);
  }

  get left() { return PICKS - (this.L.run?.picksUsed || 0); }

  reset() { this.v = 0; this.door = null; this.told.clear(); this.ui.hidden = true; }

  /** The locked cabin door in reach, or null. */
  at() {
    const L = this.L, p = L.player, i = L.interaction, d = i?.nearestPrompt?.portal;
    if (L.mode !== 'live' || !isCabin(d) || i.keysHeld.has(d.key || d.id) || i.doorStates.get(d.id) || p.isHiding || p.isSeated || L.isModalOpen() || L.takedown?.struggle || L.takedown?.drag || L.takedown?.brig?.inside) return null;
    return Math.hypot(d.pos[0] - p.position.x, d.pos[2] - p.position.z) < 1.7 ? d : null;
  }

  // For the line at the bottom of the screen.
  prompt() {
    const d = this.at();
    if (!d) return '';
    if (!this.left) return '<span>Locked · No picks left · Lift the key on D Deck</span>';
    const w = this.L.heat.witnesses(5).length;
    return `<kbd>Hold F</kbd><span>Pick the lock · ${this.left} pick${this.left > 1 ? 's' : ''} left · ${this.L.player.isCrouching ? 'Quiet' : 'Loud (C to crouch and do it quietly)'}</span><span style="margin-left:10px;color:${w ? '#ff8a78' : '#8bffe6'}">${w ? w + ' watching' : 'Unseen'}</span>`;
  }

  update(dt, keys) {
    const L = this.L, p = L.player, d = this.at();
    if (d !== this.door) { this.door = d; this.v = 0; this.told.clear(); }
    const on = d && keys?.KeyF && this.left > 0 && p.speed < 0.4 && !(L.heat.chase && L.heat.chase.grab > 0);
    if (!on) { this.v = Math.max(0, this.v - dt * 0.4); this.held = 0; this.ui.hidden = true; return; }
    const quiet = p.isCrouching;
    this.held = (this.held || 0) + dt;
    this.v += dt / (quiet ? QUIET : LOUD);
    p.facing = Math.atan2(d.pos[0] - p.position.x, d.pos[2] - p.position.z);
    if ((this.tick = (this.tick || 0) + dt) > (quiet ? 0.6 : 0.35)) { this.tick = 0; L.audio?.playDialTick?.(); }
    if (this.held > SEEN_AT && (this.look = (this.look || 0) - dt) <= 0) {
      this.look = 0.4;
      const w = L.heat.witnesses(5).filter(n => !this.told.has(n));
      for (const n of w) this.told.add(n);
      if (w.length) L.heat.theft(w);
    }
    this.ui.hidden = false;
    this.ui.classList.toggle('seen', this.told.size > 0);
    this.ui.firstChild.textContent = this.told.size ? 'SOMEONE SAW YOU' : quiet ? 'PICKING · QUIET' : 'PICKING · LOUD';
    this.ui.querySelector('i').style.width = Math.min(100, this.v * 100).toFixed(0) + '%';
    if (this.v < 1) return;
    this.v = 0; this.ui.hidden = true;
    L.run.picksUsed = (L.run.picksUsed || 0) + 1;
    L.interaction.keysHeld.add(d.key || d.id);
    L.interaction.setDoorOpen(d.id, true);
    L.audio?.playTumblerLock?.();
    const room = d.key || d.b;
    if (!quiet && L.heat.noise(p.position, HEAR, room)) return;
    L.hud?.showToast?.(`Lock open · ${this.left} pick${this.left === 1 ? '' : 's'} left`);
  }
}
