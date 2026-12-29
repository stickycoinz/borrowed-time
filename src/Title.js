import { FAIR } from './Place.js?v=20261223-wheel1';
import { THREE } from './three.js?v=20261223-wheel1';

/**
 * The way into the game: the ship itself. The camera hangs in the D-deck hall, where every voyage starts, while the
 * guests go about their evening, and the menu (Panels.js) lies over it. For the wardrobe it comes down to where you
 * stand. Nothing here has to be loaded: it is the deck you are about to play on.
 */
export const HIDEOUT_WEAPONS = [
  { id: 'WEAPON_LEATHER_SAP', tier: 1, label: 'Leather Sap', cost: 0, desc: 'Silent leather blackjack for close-quarters takedowns.' },
  { id: 'WEAPON_BRASS_KNUCKLES', tier: 1, label: 'Brass Knuckles', cost: 400, desc: 'Cast-brass knuckles. Fast stun, zero coat bulk.' },
  { id: 'WEAPON_DERRINGER', tier: 1, label: 'Pocket Derringer', cost: 0, desc: 'Two-shot pocket derringer. Conceals in any dinner jacket.' },
  { id: 'WEAPON_SNUB_REVOLVER', tier: 2, label: 'Snub-Nose .38', cost: 1600, desc: 'Compact .38 revolver. Reliable stopping power.' },
  { id: 'WEAPON_POCKET_PISTOL', tier: 2, label: 'Pocket Automatic', cost: 2100, desc: 'Slim 1912 automatic pistol. Quick draw under pressure.' },
  { id: 'WEAPON_CANE_SWORD', tier: 2, label: 'Concealed Cane Sword', cost: 2400, desc: 'First-class walking cane concealing a forged steel blade.' },
  { id: 'WEAPON_SUPPRESSED_PISTOL', tier: 3, label: 'Suppressed Pistol', cost: 3500, desc: 'Engraved suppressed pistol. Whisper-quiet precision.' },
  { id: 'WEAPON_FILIGREE_REVOLVER', tier: 3, label: 'Pearl-Handle Revolver', cost: 4200, desc: 'Filigree pearl-grip revolver. High-roller deterrent.' },
  { id: 'WEAPON_CHRONO_STUN', tier: 3, label: 'Chrono-Stun Torch', cost: 5000, desc: '2074 disguised chrono-stun torch. Non-lethal future tech.' },
  { id: 'WEAPON_SUNDOWN', tier: 3, label: 'Sundown Six-Shooter', cost: 5200, desc: 'Ivory grip, gold guard, six rounds. Everybody will hear it.' },
  { id: 'WEAPON_MOTH', tier: 3, label: 'The Moth', cost: 6500, desc: 'Brought back from 2074. Four shots, and hardly a sound.' },
];

export const HIDEOUT_TROPHIES = [
  { id: 'TROPHY_SHIP_BOTTLE', label: 'Titanic Ship-in-a-Bottle', rule: 'Yours from the start' },
  { id: 'TROPHY_GENTLEMAN_BUST', label: 'Gentleman Thief Bust', rule: 'Complete 1 crossing' },
  { id: 'TROPHY_GOLD_SAFE', label: 'Miniature Solid-Gold Safe', rule: 'Crack the Reception Strongbox' },
  { id: 'TROPHY_WANTED_PLAQUE', label: 'Framed Brass Wanted Plaque', rule: 'Escape with $2,000 or more in one crossing' },
  { id: 'TROPHY_CHRONO_HOURGLASS', label: 'Glowing Chrono-Hourglass', rule: 'Escape after the 12:05 AM warning' },
  { id: 'TROPHY_SILVER_SKULL', label: 'Silver Skull & Pocket Watch', rule: 'Hold $25,000 towards the debt' },
  { id: 'TROPHY_ACE_CARD', label: 'Ruby-Inlaid Ace Card', rule: 'Win a casino hand or pay the $50,000 debt' },
];

const HALL = FAIR ? { pos: [-71, 2.2, 10], look: [20, 5.2, -6], fov: 46, shift: 0 } : { pos: [0.6, 1.98, 11], look: [-0.6, 0.95, -4], fov: 48, shift: 0 };
const YOU = FAIR ? { pos: [-65.6, 1.42, 6.7], look: [-66, 0.98, 3], fov: 40, shift: 0.13 } : { pos: [-2.2, 1.42, 9.5], look: [-2.6, 0.98, 5.8], fov: 40, shift: 0.13 };
const STAND = FAIR ? new THREE.Vector3(-66, 0, 3) : new THREE.Vector3(-2.6, 0, 5.8);
const WALK = ['facing', 'stopIdx', 'waitTimer', '_leg', 'simAccum', 'animAccum', 'stuckTimer', 'path', 'walkWeight'];   // what strolling changes
const V = (a) => new THREE.Vector3(...a);

export class Title {
  constructor({ camera, player, npcs }) {
    Object.assign(this, { camera, player, npcs, active: false, you: false, t: 0 });
    this.eye = V(HALL.pos); this.look = V(HALL.look); this.fov = HALL.fov; this.shift = 0; this.near = new THREE.Vector3(); this.stand = STAND;
    this.curtain = Object.assign(document.createElement('div'), { id: 'btCurtain' }); document.body.append(this.curtain);
  }

  setActive(on) {
    on = !!on; if (on === this.active) return; this.active = on;
    const P = this.player;
    if (on) {
      this.baseFov = this.camera.fov;
      // The guests stroll about behind the menu. A voyage, and a match above all, starts them from where they were.
      this.kept = this.npcs().map((n) => [n, WALK.map((k) => n[k]), n.pos.clone()]);
      this.show(this.you, true);
    } else {
      for (const [n, was, pos] of this.kept || []) { WALK.forEach((k, i) => { n[k] = was[i]; }); n.pos.copy(pos); n.root.position.copy(pos); }
      this.kept = null; this.camera.fov = this.baseFov; this.camera.clearViewOffset(); this.camera.updateProjectionMatrix();
      P.root.visible = true; P.root.position.copy(P.position);
      const c = this.curtain; c.className = 'down'; requestAnimationFrame(() => requestAnimationFrame(() => { c.className = 'up'; }));   // you are in the hall when it lifts
    }
  }

  /** you: come down to where you stand, for the wardrobe. A cut behind the curtain, not a flight through the guests. */
  show(you, now = false) {
    if (!now && you === this.you) return; this.you = you;
    const s = you ? YOU : HALL; this.eye.set(...s.pos); this.look.set(...s.look); this.fov = s.fov; this.shift = s.shift;
    if (!now) { const c = this.curtain; c.className = 'down'; requestAnimationFrame(() => requestAnimationFrame(() => { c.className = 'up quick'; })); }
  }

  /** After the guests have moved. */
  update(dt) {
    if (!this.active) return; this.t += dt;
    const P = this.player, c = this.camera, t = this.t, k = this.you ? 0.3 : 1;
    P.root.visible = this.you; P.root.position.copy(this.you ? STAND : P.position);
    if (this.you) { P.anim?.update(dt, 0, false, false, 0); if (P.modelSlot) P.modelSlot.rotation.y = 0.1 + Math.sin(t * 0.5) * 0.16; }
    c.position.set(this.eye.x + Math.sin(t * 0.11) * 0.28 * k, this.eye.y + Math.sin(t * 0.17) * 0.03 * k, this.eye.z - (1 - Math.cos(t * 0.07)) * 0.3 * k);
    c.lookAt(this.look); c.fov = this.fov; c.setViewOffset(innerWidth, innerHeight, innerWidth * this.shift, 0, innerWidth, innerHeight);
    // Nobody walks through the lens, or between you and the glass.
    for (const n of this.npcs()) {
      if (!n.root.visible) continue;
      if (this.you) { const u = Math.max(0, Math.min(1.25, (n.pos.z - STAND.z) / (c.position.z - STAND.z))); this.near.lerpVectors(STAND, c.position, u); if (n.pos.z > STAND.z - 0.7 && Math.hypot(n.pos.x - this.near.x, n.pos.z - this.near.z) < 1.1) n.root.visible = false; }
      else if (Math.hypot(n.pos.x - c.position.x, n.pos.z - c.position.z) < 1.4) n.root.visible = false;
    }
  }

  getEarnedTrophyIds(p = {}) {
    const has = new Set(Array.isArray(p.unlockedTrophies) ? p.unlockedTrophies : []); has.add('TROPHY_SHIP_BOTTLE');
    if ((p.runs || 0) >= 1) has.add('TROPHY_GENTLEMAN_BUST');
    if ((p.bank || 0) >= 25000) has.add('TROPHY_SILVER_SKULL');
    if (p.debtPaid) has.add('TROPHY_ACE_CARD');
    return [...has];
  }
}
