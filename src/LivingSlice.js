import { FAIR, HOME } from './Place.js?v=20261223-wheel1';
import { FAIR_FROM } from './FairGame.js?v=20261223-wheel1';
import { GUNS, STARTER, gunWords } from './Gun.js?v=20261223-wheel1';
import { seeded, stage } from './Seed.js?v=20261223-wheel1';
import { FirstJob } from './FirstJob.js?v=20261223-wheel1';
import { engravedRing } from './BoatDeck.js?v=20261223-wheel1';
import {sit} from './Sit.js?v=20261223-wheel1';
import {patrons} from './Salon.js?v=20261223-wheel1';
import {club} from './Club.js?v=20261223-wheel1';
import {showCabins} from './Cabins.js?v=20261223-wheel1';
import { THREE } from './three.js?v=20261223-wheel1';
import { aaaMetal } from './ShipTextures.js?v=20261223-wheel1';

const PROFILE_KEY = 'bt_living_profile_v1';
const FREEDOM_GOAL = 50000;   // about ten good voyages after the officer's cut
// D Deck forward gallery, about 3.5 m behind the gossip pair, facing them.
// A wrong tumbler drop resets the dial. This many wrong drops jams it for SAFE_JAM_SEC (the clock keeps running).
const SAFE_SLIPS_TO_JAM = 3;
const SAFE_JAM_SEC = 13;
// Unremarkable caches (crates, savings tins, trunks). Jobs pay $700-$2,000 each.
const GENERIC_CACHE = 150;

// A fresh three-number combination for each run. Numbers are 0-59 and at least 8 apart,
// so the sweet spots never overlap.
export function rollCombo(rand = Math.random) {
  const out = [];
  while (out.length < 3) {
    const n = Math.floor(rand() * 60);
    if (out.every(m => Math.min(Math.abs(n - m), 60 - Math.abs(n - m)) >= 8)) out.push(n);
  }
  return out;
}


export const STAGING_OUTFITS = [
  { id: '0-Dinner-jacket',   label: 'Dinner Jacket',   role: '1st-Class Guest', perk: 'Guest cover',          cost: 0,    bonus: null },
  { id: '6-Bellhop',         label: 'Bellhop Steward', role: 'Ship Crew',       perk: 'Steward cover', cost: 0,    bonus: null },
  { id: '11-Promenade-suit', label: 'Promenade Suit',  role: 'Wealthy Patron',  perk: 'Guest cover',          cost: 0,    bonus: null },
  { id: '2-Officer',         label: 'Ship Officer',    role: 'Command Crew',    perk: 'Officer cover',         cost: 1200, bonus: null },
  { id: '12-Velvet-robe',    label: 'Velvet Robe',     role: 'VIP Suite',       perk: 'Guest · Easier lifts', cost: 2000, bonus: 'vip' },
  // Build 30: women's clothes and the staff uniforms. Cover is the outfit's role, as for every outfit.
  { id: '5-Trench-coat',     label: 'Pea Coat',        role: 'Second-Class Guest', perk: 'Guest cover',      cost: 400,  bonus: null },
  { id: '9-Tea-dress',       label: 'Travelling Dress', role: '1st-Class Guest', perk: 'Guest cover',         cost: 600,  bonus: null },
  { id: '3-Evening-gown',    label: 'Evening Gown',    role: '1st-Class Guest', perk: 'Guest cover',          cost: 900,  bonus: null },
  { id: '4-Stewardess',      label: 'Cabin Stewardess', role: 'Ship Crew',      perk: 'Steward cover',        cost: 1000, bonus: null },
  { id: '1-Casino-dealer',   label: 'Dining Stewardess', role: 'Saloon Staff',  perk: 'Waiter cover',         cost: 1000, bonus: null },
];

export const STAGING_UPGRADES = [
  {
    id: 'quickfingers',
    label: 'Quick Fingers Gloves',
    cost: 600,
    icon: '🧤',
    desc: 'Slower pickpocket needle & wider lift sweet spot.',
  },
  {
    id: 'stethoscope',
    label: 'Brass Stethoscope',
    cost: 800,
    icon: '🩺',
    desc: 'Wider sweet spots, and the dial glows gold on the right number.',
  },
];

export const CORE_TOOLS = [
  { icon: '👂', name: 'Eavesdrop',          key: 'Stand near guests', desc: 'Overhear rumours that lead to bigger scores.' },
  { icon: '🤏', name: 'Sleight of Hand',    key: 'Hold E behind a mark', desc: 'Get behind a mark. Time the lift for cash or a key.' },
  { icon: '💬', name: 'Silver Tongue',      key: 'Tap E on a passenger', desc: 'Match your story to your clothes. Use what you overhear.' },
  { icon: '🔐', name: 'Lockpick & Safe Dial', key: 'E safe · F door',      desc: 'Safes: turn slowly and listen for the heavier clunk. Cabin doors: hold F, three picks a voyage. Crouch to do it quietly.' },
];

import {Muster} from './Muster.js?v=20261223-wheel1';
import {phase,cover,dialogue,numberWord} from './HeistTalk.js?v=20261223-wheel1';
import {rollTale,tell,overheard,boxLine,Casting,stockShip,unstockShip} from './Tale.js?v=20261223-wheel1';
import {rollJobs,clearJobs,rumour,jobLine,cabinName,prizeName} from './Jobs.js?v=20261223-wheel1';
import {Heat} from './Heat.js?v=20261223-wheel1';
import {Skills} from './Skills.js?v=20261223-wheel1';
import {Hiding} from './Hiding.js?v=20261223-wheel1';
import { LockPick } from './LockPick.js?v=20261223-wheel1';
import {Mingle} from './Mingle.js?v=20261223-wheel1';
import { Hunter } from './Hunter.js?v=20261223-wheel1';
import { Tools } from './Tools.js?v=20261223-wheel1';
import { Slams } from './Slams.js?v=20261223-wheel1';
import { Style } from './Style.js?v=20261223-wheel1';
import { Reception } from './Reception.js?v=20261223-wheel1';
import { OneGlass } from './OneGlass.js?v=20261223-wheel1';
import { Evening } from './Evening.js?v=20261223-wheel1';
import { Goals, progress } from './Goals.js?v=20261223-wheel1';
export const CLOCK_RATE=1/3;   // voyage seconds per real second: 360 of them are 18 real minutes (see update)
import {FLOOD,floodDepth,floodEdge,wetAt} from './ShipTilt.js?v=20261223-wheel1';
import {seatStep,seatNext,LAST_BOATS,LAST_MIN,sinkPhase,boardBlock,boatLeft,clockAt,LAUNCH,BOATS_OPEN} from './Sinking.js?v=20261223-wheel1';
import { Title, HIDEOUT_WEAPONS, HIDEOUT_TROPHIES } from './Title.js?v=20261223-wheel1';
import { renderTailor } from './Tailor.js?v=20261223-wheel1';
import { getLook, saveLook } from './Look.js?v=20261223-wheel1';
import { asBefore, PLAYER_PACE } from './Knots.js?v=20261223-wheel1';

const plain = (s) => s.replace(/^T\d /, '');
function money(n) {
  return '$' + Math.max(0, Math.round(n)).toLocaleString('en-US');
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export class LivingSlice {
  constructor({ scene, camera, tpCam, player, npcManager, interaction, hud, audio, raid, shipLoader, clearInputs }) {
    this.scene = scene;
    this.camera = camera;
    this.tpCam = tpCam;
    this.player = player;
    this.npcManager = npcManager;
    this.interaction = interaction;
    if (this.interaction) this.interaction.living = this;
    this.hud = hud;
    this.audio = audio;
    this.raid = raid;
    this.shipLoader = shipLoader;
    this.clearInputs = clearInputs;

    this.profile = this._loadProfile();
    this.mode = 'staging';
    document.body.classList.remove('livingLive'); // 'staging' | 'transition' | 'live' | 'payout' | 'classic'
    this.activeRigId = player.anim?.currentSpec?.id || '0-Dinner-jacket';
    this._rigBusy = false;

    // Camera transition state (front staging -> behind shoulder)
    this._transT = 0;
    this._transDur = 0.85;
    this._transStartPos = new THREE.Vector3();
    this._transStartLook = new THREE.Vector3();
    this._transEndPos = new THREE.Vector3();
    this._transEndLook = new THREE.Vector3();

    // Run state (player-triggered Westworld loop)
    this.run = this._freshRun();
    this.heat = new Heat(this); if (npcManager) npcManager.pursuit = this.heat.pursuit;
    this.hiding = new Hiding(this);   // cabin wardrobes and beds
    this.lockpick = new LockPick(this);   // cabin doors without the key
    this.hunter = new Hunter(this);   // a detective among the guests
    this.reception = new Reception(this);   // the steward at the strongbox, and a mark who notices you
    this.evening = new Evening(this);     // stories that run by themselves
    this.oneGlass = new OneGlass(this);   // Celia Venn, one glass, a cage and the word for the Red Room
    this.mingle = new Mingle(this);   // blend in / follow a guest / sit down (back from Classic Raid)

    // 3D world props (NO PointLights — emissive PBR only!)
    this.propGroup = new THREE.Group();
    this.propGroup.name = 'LivingSliceProps';
    this.strongboxPos = new THREE.Vector3(-8.35, 0, -8.0);
    this.boarding = null;
    this.gossipMidPos = new THREE.Vector3(0.55, 0, 0.9);   // moves with each voyage's opening (_assignCast)
    this.casting = new Casting(this);
    this.safeRingMesh = null;
    this.extractRingMesh = null;
    this.strongboxLid = null;
    this.strongboxDial = null;

    // Cast references (reused existing D-Deck NPCs, 0 extra skinned meshes)
    this.cast = { gossipA: null, gossipB: null, ashworth: null };

    // Mini-game states
    this.pickpocket = { open: false, target: null, angle: 0, speed: 2.35, sweetStart: 0.7, sweetWidth: 0.56, isAshworth: false };
    this.social = { open: false, target: null, isAshworth: false, resultMsg: '' };
    this.safe = {
      open: false,
      dial: 0,
      tumblerIdx: 0,
      locked: [false, false, false],
      lastTickDial: -1,
      statusText: '',
      dragging: false,
      dragStartX: 0,
      dragStartDial: 0,
    };

    // Floating world-projected UI elements
    this.dom = {};
    this._tmpVec = new THREE.Vector3();
    this._stageTime = 0;

    this._installAudioUnlock();
    this._murmurTimer = 0;
    this._buildWorldProps();
    this.tools = new Tools(this);   // the three powers you carry (keys 1-3)
    this.slams = new Slams(this);   // doors and gates shut in somebody's face
    this.style = new Style(this);   // clean and clever thefts pay more
    this._assignCast();
    this._buildDOM();
    this.boats=this.shipLoader.data.markers.filter(m=>m.deck==='Boat'&&m.kind==='extraction').map(m=>{
      const pin=this.dom.pinExtract.cloneNode(true);
      pin.removeAttribute('id');
      const label=pin.querySelector('.ls-pin-label');
      label.removeAttribute('id');label.textContent=m.prop+' · [E] Board';
      this.dom.pinExtract.parentElement.append(pin);
      const pos=new THREE.Vector3(...m.pos),ring=this.extractRingMesh.clone();
      ring.material=this.extractRingMesh.material.clone();
      ring.position.copy(pos);ring.position.y+=.035;ring.visible=false;
      this.propGroup.add(ring);
      // The hull's footprint: you board anywhere along its side, not only at one point by its middle.
      const hull=this.shipLoader.data.colliders?.find(c=>c.id==='col.'+m.prop)||null;
      return {name:m.prop,pos,pin,ring,hull};
    });
    this.hideout = new Title({ camera: this.camera, player: this.player, npcs: () => this.npcManager?.npcs || [] });   // the way in: the hall itself (Title.js)
    this.activeHideoutTab = 'title';
    this.skills = new Skills(this);        // what you are good at
    this.first = new FirstJob(this);       // a newcomer's first job, and what the card in the corner says
    this.goals = new Goals(this);          // your goal, what you know about people, achievements
    this._enterStaging();
  }

  _installAudioUnlock() {
    const kick = () => {
      const a = this.audio;
      if (!a) return;
      a.unlock();
      if (a.ctx && a.ctx.state === 'suspended') a.ctx.resume().catch(() => {});
      if (a._pendingBoardChime && a.ctx) {
        const play = () => { if (a._pendingBoardChime && a.ctx.state === 'running') a.playBoardingChime(); };
        a.ctx.resume().then(play).catch(() => {});
        setTimeout(play, 120);
      }
    };
    for (const ev of ['pointerdown', 'mousedown', 'click', 'keydown', 'touchstart']) {
      window.addEventListener(ev, kick, { capture: true, passive: true });
    }
  }

  _freshRun() {
    return {
      clockSec: 0,             // 0..360 (18 real minutes: 11:40 PM -> 12:40 AM)
      icebergHit: false,
      phaseId: 'calm',         // sinking phase (Sinking.js); announced when it changes
      haul: 0,
      leadTriggered: false,
      overhearProgress: 0,
      overhearLineIdx: 0,
      hasAshworthKey: false,
      knowsPartialCombo: false,
      knowsFullCombo: false,
      combo: rollCombo(),      // this run's strongbox combination
      tale: rollTale(this._taleNo ?? 0),   // whose strongbox, who gossips, where it starts (Tale.js)
      overheard: false,
      jobs: [],                // cabin jobs, rolled in stepAboard (see Jobs.js)
      safeSet: 0,              // tumblers already dropped: they stay if you walk away, a slip loses them
      safeSlips: 0,            // wrong drops since the last jam
      safeJamUntil: 0,         // clockSec when a jammed dial frees up
      safeCracked: false,
      casinoNet:0, spentProfit:0, outcome:null,
      mistakes: 0,
      pickpocketedIds: new Set(),
      talkedIds: new Set(),
      pickpocketCooldown: 0,
      socialCooldown: 0,
    };
  }

  _loadProfile() {
    const fallback = {
      bank: 0, debtPaid: false, bestHaul: 0,
      freedomGoal: FREEDOM_GOAL,
      runs: 0,
      unlockedOutfits: ['0-Dinner-jacket', '6-Bellhop', '11-Promenade-suit'],
      unlockedGear: [],
      unlockedWeapons: ['WEAPON_LEATHER_SAP', STARTER],
      equippedWeapon: STARTER,
      unlockedTrophies: ['TROPHY_SHIP_BOTTLE'],
      ...progress(),
    };
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        bank: Math.max(0, Number(parsed.bank) || 0),
        debtPaid: parsed.debtPaid === true,
        bestHaul: Math.max(0, Number(parsed.bestHaul) || 0),
        freedomGoal: FREEDOM_GOAL,
        runs: Math.max(0, Number(parsed.runs) || 0),
        unlockedOutfits: Array.isArray(parsed.unlockedOutfits) && parsed.unlockedOutfits.length
          ? [...new Set([...fallback.unlockedOutfits, ...parsed.unlockedOutfits])]
          : fallback.unlockedOutfits,
        unlockedGear: Array.isArray(parsed.unlockedGear) ? [...new Set(parsed.unlockedGear)] : [],
        unlockedWeapons: Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length
          ? [...new Set(['WEAPON_LEATHER_SAP', STARTER, ...parsed.unlockedWeapons])]
          : fallback.unlockedWeapons,
        equippedWeapon: GUNS[parsed.equippedWeapon] ? parsed.equippedWeapon : STARTER,
        unlockedTrophies: Array.isArray(parsed.unlockedTrophies) && parsed.unlockedTrophies.length
          ? [...new Set(['TROPHY_SHIP_BOTTLE', ...parsed.unlockedTrophies])]
          : fallback.unlockedTrophies,
        ...progress(parsed),
      };
    } catch {
      return fallback;
    }
  }

  _saveProfile() {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(this.profile));
    } catch { /* ignore storage quota errors */ }
  }

  hasGear(id) {
    return this.profile.unlockedGear.includes(id);
  }

  getActiveOutfit() {
    return STAGING_OUTFITS.find((o) => o.id === this.activeRigId) || STAGING_OUTFITS[0];
  }

  isModalOpen() {
    return this.mode==='foundering' || !!this.boarding || this.pickpocket.open || this.social.open || this.safe.open || this.mode === 'staging' || this.mode === 'payout';
  }

  // ---------------------------------------------------------------------------
  // 1. 3D World Props (Pre-built before renderer.compile — ZERO PointLights!)
  // ---------------------------------------------------------------------------
  _buildWorldProps() {
    const mahogany = new THREE.MeshStandardMaterial({ color: 0x3b1f14, roughness: 0.42, metalness: 0.08 });
    const iron = new THREE.MeshStandardMaterial({ color: 0x1e252b, roughness: 0.55, metalness: 0.72 });
    const brass = new THREE.MeshStandardMaterial({
      color: 0xd8b25c,
      roughness: 0.28,
      metalness: 0.88,
      emissive: 0x553b10,
      emissiveIntensity: 0.32,
    });
    aaaMetal(iron, 'iron'); aaaMetal(brass, 'brass');
    const ringMatSafe = new THREE.MeshBasicMaterial({
      color: 0xf4cf76,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // Strongbox assembly at D-Deck Reception Cloakroom alcove (-8.35, 0, -8.0)
    const boxGroup = new THREE.Group();
    boxGroup.position.copy(this.strongboxPos);
    boxGroup.rotation.y = Math.PI * 0.5; // faces +x toward D.hall

    // Pedestal table
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.76, 0.64), mahogany);
    ped.position.y = 0.38;
    boxGroup.add(ped);
    const pedTop = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.72), mahogany);
    pedTop.position.y = 0.79;
    boxGroup.add(pedTop);

    // Iron strongbox body
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.50), iron);
    body.position.y = 1.08;
    boxGroup.add(body);

    // Brass straps & frame
    for (const xOff of [-0.28, 0.28]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.54, 0.52), brass);
      strap.position.set(xOff, 1.08, 0);
      boxGroup.add(strap);
    }
    const facePlate = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.03), brass);
    facePlate.position.set(0, 1.08, 0.255);
    boxGroup.add(facePlate);

    // Rotary brass dial on front
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 18), brass);
    dial.rotation.x = Math.PI * 0.5;
    dial.position.set(0, 1.08, 0.28);
    boxGroup.add(dial);
    this.strongboxDial = dial;

    // Hinged lid (tilts open when cracked)
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 1.34, -0.25);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.07, 0.52), brass);
    lid.position.set(0, 0.035, 0.25);
    lidPivot.add(lid);
    boxGroup.add(lidPivot);
    this.strongboxLid = lidPivot;

    // Subtle floor ring under strongbox
    const safeRing = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.82, 28), ringMatSafe);
    safeRing.rotation.x = -Math.PI * 0.5;
    safeRing.position.set(0, 0.03, 0.15);
    boxGroup.add(safeRing);
    this.safeRingMesh = safeRing;

    this.propGroup.add(boxGroup);

    // Lifeboat boarding ring template
    const extRing = engravedRing();
    extRing.rotation.x = -Math.PI * 0.5;
    // Only the per-boat clones are attached to the ship.
    this.extractRingMesh = extRing;

    this.shipLoader.shipRoot.add(this.propGroup);
  }

  // ---------------------------------------------------------------------------
  // 2. Assign Existing D-Deck NPCs as the Living Westworld Cast (0 extra GLBs)
  // ---------------------------------------------------------------------------
  _assignCast() {
    if (FAIR) { this.cast = { gossipA: null, gossipB: null, ashworth: null, holders: [] }; return; }   // nobody at the Fair has a part of the ship's
    const tale = this.run.tale, o = tale.opening, C = this.casting;
    C.release();
    C.shuffle(tale);
    stage('parts');

    const place = (npc, x, z, heading, name, isStatic, routine) => {
      if (!npc) return null;
      npc.deck = 'D';
      if (name) npc.name = name;
      if (!isStatic) [x, z] = this.npcManager._nearestFree(x, 0, z);
      npc.pos.set(x, 0, z);
      npc.root.position.copy(npc.pos);
      npc.facing = heading;
      npc.model.rotation.y = heading;
      npc.isStaticCrowd = isStatic;
      npc.down = 0;
      npc.stashed = null;
      npc.visible = true;
      npc.root.visible = true;
      if (routine) {
        npc.routine = routine;
        npc.stopIdx = 1;
        npc.waitTimer = 2.5;
        npc.speed = 1.05;
      }
      return npc;
    };

    // The pair you overhear, a few steps ahead of where you come aboard.
    this.cast.gossipA = place(C.take(true), ...o.a, tale.lady, true, null);
    this.cast.gossipB = place(C.take(false), ...o.b, tale.gent, true, null);
    this.gossipMidPos.set((o.a[0] + o.b[0]) / 2, 0, (o.a[1] + o.b[1]) / 2);

    const stroll = ([a, b], wait) => [a, b].map(([x, z], i) => ({ pos: [x, 0, z], heading: Math.atan2(b[0] - a[0], b[1] - a[1]) + (i ? Math.PI : 0), wait }));
    // Tonight's mark, strolling. He carries the strongbox key.
    this.cast.ashworth = place(C.take(false), ...tale.walk[0], 0, tale.owner, false, stroll(tale.walk, 4.5));
    // Two passengers who will carry cabin keys for this run's jobs (named by rollJobs), each on a beat you can follow.
    this.cast.holders = tale.beats.map((beat) => place(C.take(), ...beat[0], 0, null, false, stroll(beat, 5.5))).filter(Boolean);
    // Build 29 test passengers go on these story parts (see NPCManager.castBT29).
    this.npcManager?.castBT29?.(this.cast);
  }

  // ---------------------------------------------------------------------------
  // 3. Build Clean, Sleek DOM Overlays
  // ---------------------------------------------------------------------------
  _buildDOM() {
    const root = document.createElement('div');
    root.id = 'livingRoot';
    root.innerHTML = `
      <!-- PRE-BOARDING STAGING SCREEN (Transparent left viewport for live 3D character!) -->
      <section id="livingStage" class="ls-stage" hidden>
        <div class="ls-front">
          <h1 class="ls-title">Borrowed Time</h1>
          <p class="ls-when">RMS Titanic · 14 April 1912</p>
          <nav id="lsHideoutTabs" class="ls-menu" aria-label="Menu">
            <button id="btnStepAboard" type="button">Step aboard</button>
            <button type="button" data-tab="disguises">Wardrobe</button>
            <button type="button" data-tab="armory">Guns</button>
            <button type="button" data-tab="briefing">Skills and powers</button>
            <button type="button" data-tab="trophies">Trophies</button>
            <button type="button" data-tab="overview">How to play</button>
            <button type="button" id="btAgain" onclick="window.__opening?.play()">Watch the opening</button>
            <button id="btnClassicContract" type="button">Classic Raid Menu</button>
          </nav>
        </div>

        <aside class="ls-panel">
          <div class="ls-page-head"><h2 id="lsStationEyebrow">Wardrobe</h2><button id="btnPageBack" type="button">Back <kbd>Esc</kbd></button></div>
          <div class="ls-debt-card">
            <div class="ls-debt-row">
              <span>Paid towards your debt</span>
              <strong id="lsBankText"></strong>
            </div>
            <div class="ls-debt-track"><div id="lsDebtFill" class="ls-debt-fill" style="width:0%"></div></div>
            <div class="ls-debt-sub">
              <span id="lsRunsText">No voyages yet</span>
              <span id="lsWeaponBadge">Leather sap</span>
            </div>
            <button id="btnPayDebt" class="ls-primary-btn" style="width:100%;margin-top:10px" hidden></button>
          </div>

          <div id="lsPaneOverview" class="ls-tab-pane">
            <div class="ls-section" data-on="overview">
              <p class="ls-why">${FAIR ? 'You’re a thief from 2074. Steal what you can, and get on a ride out once the fire starts at 8:11 PM. The notes say when each one leaves.' : 'You’re a thief from 2074. Steal what you can, and board a starboard lifeboat once the alarm sounds at 12:05. The last one lowers at 12:38.'}</p>
              <div class="ls-terminal-card">
                <div class="ls-term-row"><span>You arrive</span><strong>${FAIR ? '7:45 PM, off the Englewood train' : '11:40 PM, first-class reception, deck D'}</strong></div>
                <div class="ls-term-row"><span>You leave</span><strong>${FAIR ? 'By any ride still running, from 8:11 PM' : 'Boat deck, starboard lifeboats, 12:05 to 12:38 AM'}</strong></div>
                <div class="ls-term-row"><span>You wear</span><strong id="lsTermOutfit">Dinner Jacket</strong></div>
                <div class="ls-term-row"><span>You carry</span><strong id="lsTermWeapon">Leather sap</strong></div>
              </div>
            </div>
            <div class="ls-section" data-on="disguises">
              <div class="ls-sec-title">Outfit</div>
              <div id="lsOutfitGrid" class="ls-outfit-grid"></div>
            </div>
            <div class="ls-section" data-on="disguises">
              <div class="ls-sec-title">Tailor and barber</div>
              <div id="lsTailor" class="ls-tailor"></div>
            </div>
            <div class="ls-section" data-on="overview">
              <button id="btnFirstJob" class="ls-primary-btn" type="button" style="width:100%">Show me on a first job</button>
            </div>
            <div class="ls-section" data-on="overview">
              <div class="ls-sec-title">What you can do</div>
              <div id="lsToolsGrid" class="ls-tools-grid"></div>
            </div>
            <div class="ls-section" data-on="overview">
              <div class="ls-sec-title">Playing together</div>
              <p class="ls-why">You are paid to kill one of the others, and one of the others is paid to kill you. Follow the ring to your target and match the face. Killing them unseen, without running first, or with poison pays more. Kill a passer-by and you lose the contract. The crew cannot take what a contract paid you, even in jail.</p>
              <p class="ls-why">A hunter who runs at you gives themselves away. One who walks up quietly does not, so watch the people around you. Hit them hard from in front, or grab their arm when they come at you, and they lose the contract. Then you are paid.</p>
            </div>
            <div class="ls-section" data-on="briefing">
              <div id="lsSkills"></div>
              <div class="ls-sec-title" style="margin-top:10px">Tools you can buy</div>
              <div id="lsUpgradesGrid" class="ls-upgrades-grid"></div>
            </div>
          </div>

          <div id="lsPaneArmory" class="ls-tab-pane" hidden>
            <div class="ls-section">
              <div id="lsWeaponsGrid" class="ls-weapons-grid"></div>
            </div>
          </div>

          <div id="lsPaneTrophies" class="ls-tab-pane" hidden>
            <div class="ls-section">
              <div id="lsTrophiesGrid" class="ls-trophies-grid"></div>
            </div>
          </div>

        </aside>
      </section>

      <!-- LIVE TOP-RIGHT VOYAGE CLOCK + HAUL + MINIMAL STATUS -->
      <div id="lsLiveHud" class="ls-live-hud" hidden>
        <div class="ls-clock-strip">
          <div class="ls-clock-pill" id="lsClockPill">
            <span class="ls-clock-dot"></span>
            <span id="lsClockVal">11:40 PM</span>
          </div>
          <div class="ls-haul-pill">
            <span>HAUL</span>
            <strong id="lsHaulVal">$0</strong>
          </div>
        </div>
        <div id="lsLeadChip" class="ls-lead-chip">Blend in on D-Deck — listen for a lead</div>
        <div id="lsJobs" class="ls-jobs"></div>
      </div>
      <div id="lsPhaseBanner" class="ls-phase-banner" hidden><b></b><span></span>
      </div>

      <!-- DIEGETIC WORLD-PROJECTED MARKERS -->
      <div id="lsPinWhisper" class="ls-world-pin whisper" hidden>
        <div class="ls-ring-wrap">
          <svg viewBox="0 0 36 36" width="36" height="36">
            <circle cx="18" cy="18" r="15" class="ls-ring-bg" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="3"></circle>
            <circle id="lsOverhearArc" cx="18" cy="18" r="15" class="ls-ring-fg" fill="none" stroke="#f6d282" stroke-width="3.2" stroke-dasharray="94.25" stroke-dashoffset="94.25"></circle>
          </svg>
          <span class="ls-ring-icon">👂</span>
        </div>
        <span class="ls-pin-label" id="lsPinWhisperLabel">EAVESDROP · Chatting Guests</span>
      </div>

      <div id="lsPinAshworth" class="ls-world-pin mark" hidden>
        <span class="ls-pin-diamond">◆</span>
        <span id="lsPinAshworthLabel" class="ls-pin-label">Lord Ashworth · Hold E to lift</span>
      </div>

      <div id="lsPinSafe" class="ls-world-pin safe" hidden>
        <span class="ls-pin-diamond"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block"><rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>
        <span id="lsPinSafeLabel" class="ls-pin-label">Reception Strongbox · [E]</span>
      </div>

      <div id="lsPinExtract" class="ls-world-pin extract" hidden>
        <span class="ls-pin-diamond"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M3 14h18l-3 5H6zM12 14V4l6 7h-6"/></svg></span>
        <span id="lsPinExtractLabel" class="ls-pin-label">[E] Board lifeboat</span>
      </div>

      <!-- BOTTOM-CENTERED STACK: overheard caption on top, action prompts below (never overlap) -->
      <div id="lsBottomStack" class="ls-bottom-stack">
      <!-- DIEGETIC OVERHEAR WHISPER CAPTION BAR (Non-blocking!) -->
      <div id="lsWhisperBar" class="ls-whisper-bar" hidden>
        <span class="ls-whisper-tag">OVERHEARD</span>
        <span id="lsWhisperLine" class="ls-whisper-line"></span>
        <span class="ls-whisper-prog"><i id="lsWhisperProgFill"></i></span>
      </div>

      <!-- FLOATING CONTEXTUAL ACTION CHIP -->
      <div id="lsActionPrompt" class="ls-action-prompt" hidden></div>
      </div>

      <!-- FLOATING +$ HAUL POP -->
      <div id="lsHaulPop" class="ls-haul-pop" hidden></div>

      <!-- MINI-GAME A: INTERACTIVE RADIAL PICKPOCKET RING -->
      <div id="lsPickpocket" class="ls-modal" hidden>
        <div class="ls-mini-card ls-pp-card">
          <div class="ls-eyebrow">Coat pocket</div>
          <h3 id="lsPpTitle">Lord Ashworth</h3>
          <div id="lsPpWatch">Nobody is watching</div>
          <div id="lsPpStyle"></div>
          <p class="ls-mini-sub">Press <kbd>Space</kbd> or click when the needle is inside the gold.</p>
          <div class="ls-pp-dial">
            <svg viewBox="0 0 220 220" width="220" height="220">
              <circle cx="110" cy="110" r="84" class="ls-pp-track" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="16"></circle>
              <path id="lsPpSweetArc" class="ls-pp-sweet" d="" fill="none" stroke="#5fe2a9" stroke-width="16" stroke-linecap="round"></path>
              <line id="lsPpNeedle" x1="110" y1="110" x2="110" y2="22" class="ls-pp-needle" stroke="#f7d688" stroke-width="4.5" stroke-linecap="round"></line>
              <circle cx="110" cy="110" r="10" class="ls-pp-hub" fill="#f7d688" stroke="#0d1e28" stroke-width="3"></circle>
            </svg>
          </div>
          <div class="ls-mini-actions">
            <button id="btnPpLift" class="ls-primary-btn">Lift<kbd>Space</kbd></button>
            <button id="btnPpCancel" class="ls-ghost-btn">Back off<kbd>Esc</kbd></button>
          </div>
        </div>
      </div>

      <!-- MINI-GAME B: SOCIAL ENGINEERING / SWEET-TALK BANTER -->
      <div id="lsSocial" class="ls-modal" hidden>
        <div class="ls-mini-card ls-social-card">
          <div class="ls-eyebrow">Conversation</div>
          <h3 id="lsSocialTitle">Lord Ashworth</h3>
          <p id="lsSocialQuote" class="ls-social-quote"></p>
          <div id="lsSocialOpts" class="ls-social-opts"></div>
          <div id="lsSocialRes" class="ls-social-res" hidden></div>
          <div class="ls-mini-actions">
            <button id="btnSocialClose" class="ls-ghost-btn">Step away<kbd>Esc</kbd></button>
          </div>
        </div>
      </div>

      <!-- MINI-GAME C: 3-TUMBLER ROTARY SAFE DIAL -->
      <div id="lsSafe" class="ls-modal" hidden>
        <div class="ls-mini-card ls-safe-card">
          <div class="ls-eyebrow">Purser’s strongbox</div>
          <h3 id="lsSafeTitle">Reception Strongbox</h3>
          <div id="lsSafeWatch">No crew watching</div>
          <div class="ls-tumblers" id="lsTumblers">
            <span class="ls-tumb" data-i="0" style="display:inline-grid;place-items:center;width:42px;height:28px;border-radius:5px;border:1px solid rgba(200,170,110,0.55);color:#f2dcae;font-weight:800">I</span>
            <span class="ls-tumb" data-i="1" style="display:inline-grid;place-items:center;width:42px;height:28px;border-radius:5px;border:1px solid rgba(200,170,110,0.55);color:#f2dcae;font-weight:800">II</span>
            <span class="ls-tumb" data-i="2" style="display:inline-grid;place-items:center;width:42px;height:28px;border-radius:5px;border:1px solid rgba(200,170,110,0.55);color:#f2dcae;font-weight:800">III</span>
          </div>
          <div class="ls-safe-dial-wrap" id="lsSafeDialArea">
            <svg viewBox="0 0 240 240" width="230" height="230">
              <circle cx="120" cy="120" r="102" class="ls-safe-outer" fill="#0a141b" stroke="#c9a152" stroke-width="5"></circle>
              <g id="lsSafeWheel"></g>
              <circle cx="120" cy="120" r="46" class="ls-safe-core" fill="#0b161d" stroke="#c9a152" stroke-width="3"></circle>
              <polygon points="120,10 113,26 127,26" class="ls-safe-pointer" fill="#f7d688"></polygon>
            </svg>
            <div id="lsSafeReadout" class="ls-safe-readout">00</div>
          </div>
          <div id="lsSafeTip" class="ls-safe-tip">Turn it slowly with A and D. Listen for the heavier clunk.</div>
          <div class="ls-mini-actions">
            <button id="btnSafeLeft" class="ls-ghost-btn">◀ -1</button>
            <button id="btnSafeLock" class="ls-primary-btn">Drop tumbler<kbd>Space</kbd></button>
            <button id="btnSafeRight" class="ls-ghost-btn">+1 ▶</button>
          </div>
          <div class="ls-mini-actions" style="margin-top:8px">
            <button id="btnSafeUseKey" class="ls-gold-key-btn" hidden>Use the brass key <kbd>E</kbd></button>
            <button id="btnSafeClose" class="ls-ghost-btn">Leave<kbd>Esc</kbd></button>
          </div>
        </div>
      </div>

      <!-- ESCAPE / VOYAGE PAYOUT SUMMARY -->
      <div id="lsPayout" class="ls-modal" hidden>
        <div class="ls-mini-card ls-payout-card">
          <div class="ls-eyebrow">Voyage complete</div>
          <h2 class="ls-payout-title">Escaped the Sinking Ship</h2>
          <div class="ls-payout-rows">
            <div><span>Stolen Haul</span><strong id="lsPayHaul">$0</strong></div>
            <div><span>Style</span><strong id="lsPayStyle">$0</strong></div>
            <div><span>Clean getaway: never chased, no slips</span><strong id="lsPayBonus">$0</strong></div>
            <div class="ls-pay-total"><span>Banked this voyage</span><strong id="lsPayTotal">$0</strong></div>
          </div>
          <div class="ls-debt-card" style="margin:14px 0">
            <div class="ls-debt-row">
              <span>Paid towards your debt</span>
              <strong id="lsPayBank"></strong>
            </div>
            <div class="ls-debt-track"><div id="lsPayFill" class="ls-debt-fill" style="width:0%"></div></div>
          </div>
          <button id="btnPayDebt2" class="ls-primary-btn" style="width:100%;margin-bottom:8px" hidden></button>
          <button id="btnReturnStaging" class="ls-primary-btn" style="width:100%">Back to the menu</button>
        </div>
      </div>
    `;
    document.body.appendChild(root);

    const q = (id) => document.getElementById(id);
    this.dom = {
      root,
      stage: q('livingStage'),
      bankText: q('lsBankText'),
      debtFill: q('lsDebtFill'),
      runsText: q('lsRunsText'),
      stationEyebrow: q('lsStationEyebrow'),
      hideoutTabs: q('lsHideoutTabs'),
      weaponBadge: q('lsWeaponBadge'),
      paneOverview: q('lsPaneOverview'),
      paneArmory: q('lsPaneArmory'),
      paneTrophies: q('lsPaneTrophies'),
      outfitGrid: q('lsOutfitGrid'),
      toolsGrid: q('lsToolsGrid'),
      upgradesGrid: q('lsUpgradesGrid'),
      weaponsGrid: q('lsWeaponsGrid'),
      trophiesGrid: q('lsTrophiesGrid'),
      termOutfit: q('lsTermOutfit'),
      termWeapon: q('lsTermWeapon'),
      btnStepAboard: q('btnStepAboard'),
      btnClassicContract: q('btnClassicContract'),
      liveHud: q('lsLiveHud'),
      clockPill: q('lsClockPill'),
      clockVal: q('lsClockVal'),
      haulVal: q('lsHaulVal'),
      leadChip: q('lsLeadChip'),
      jobs: q('lsJobs'),
      phaseBanner: q('lsPhaseBanner'),
      pinWhisper: q('lsPinWhisper'),
      pinWhisperLabel: q('lsPinWhisperLabel'),
      whisperTag: document.querySelector('#lsWhisperBar .ls-whisper-tag'),
      overhearArc: q('lsOverhearArc'),
      pinAshworth: q('lsPinAshworth'),
      pinAshworthLabel: q('lsPinAshworthLabel'),
      pinSafe: q('lsPinSafe'),
      pinSafeLabel: q('lsPinSafeLabel'),
      pinExtract: q('lsPinExtract'),
      pinExtractLabel: q('lsPinExtractLabel'),
      whisperBar: q('lsWhisperBar'),
      whisperLine: q('lsWhisperLine'),
      whisperProgFill: q('lsWhisperProgFill'),
      actionPrompt: q('lsActionPrompt'),
      haulPop: q('lsHaulPop'),
      ppModal: q('lsPickpocket'),
      ppTitle: q('lsPpTitle'),
      ppWatch: q('lsPpWatch'),
      ppStyle: q('lsPpStyle'),
      payStyle: q('lsPayStyle'),
      ppSweetArc: q('lsPpSweetArc'),
      ppNeedle: q('lsPpNeedle'),
      btnPpLift: q('btnPpLift'),
      btnPpCancel: q('btnPpCancel'),
      socialModal: q('lsSocial'),
      socialTitle: q('lsSocialTitle'),
      socialQuote: q('lsSocialQuote'),
      socialOpts: q('lsSocialOpts'),
      socialRes: q('lsSocialRes'),
      btnSocialClose: q('btnSocialClose'),
      safeModal: q('lsSafe'),
      safeWheel: q('lsSafeWheel'),
      safeReadout: q('lsSafeReadout'),
      safeTip: q('lsSafeTip'),
      safeWatch: q('lsSafeWatch'),
      tumblers: q('lsTumblers'),
      safeDialArea: q('lsSafeDialArea'),
      btnSafeLeft: q('btnSafeLeft'),
      btnSafeRight: q('btnSafeRight'),
      btnSafeLock: q('btnSafeLock'),
      btnSafeUseKey: q('btnSafeUseKey'),
      btnSafeClose: q('btnSafeClose'),
      payoutModal: q('lsPayout'),
      payHaul: q('lsPayHaul'),
      payBonus: q('lsPayBonus'),
      payTotal: q('lsPayTotal'),
      payBank: q('lsPayBank'),
      payFill: q('lsPayFill'),
      btnReturnStaging: q('btnReturnStaging'),
      btnPayDebt: q('btnPayDebt'), btnPayDebt2: q('btnPayDebt2'),
    };

    q('btnFirstJob').onclick = () => { this.first.again(); this.boardWhenReady(); };
    this._renderToolsStatic();
    this._buildSafeWheelSVG();
    this._bindEvents();
  }

  _renderToolsStatic() {
    this.dom.toolsGrid.innerHTML = CORE_TOOLS.map((t) => `
      <div class="ls-tool-card">
        <div class="ls-tool-top">
          <strong>${t.name}</strong>
          <kbd>${t.key}</kbd>
        </div>
        <p>${t.desc}</p>
      </div>
    `).join('');
  }

  _buildSafeWheelSVG() {
    const g = this.dom.safeWheel;
    let html = '<circle cx="120" cy="120" r="90" class="ls-safe-disc" fill="#15232c" stroke="#796238" stroke-width="2"></circle>';
    for (let i = 0; i < 60; i++) {
      const deg = (i / 60) * 360;
      const rad = (deg - 90) * Math.PI / 180;
      const major = i % 5 === 0;
      const r1 = major ? 74 : 81;
      const r2 = 90;
      const x1 = 120 + Math.cos(rad) * r1;
      const y1 = 120 + Math.sin(rad) * r1;
      const x2 = 120 + Math.cos(rad) * r2;
      const y2 = 120 + Math.sin(rad) * r2;
      html += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="${major ? 'ls-tick-major' : 'ls-tick-minor'}" stroke="${major ? '#f2cf84' : 'rgba(226,206,165,0.5)'}" stroke-width="${major ? 2.2 : 1.2}"></line>`;
      if (i % 10 === 0) {
        const tx = 120 + Math.cos(rad) * 61;
        const ty = 120 + Math.sin(rad) * 61;
        html += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" class="ls-dial-num" fill="#f4e2bc" font-size="11" font-weight="700" text-anchor="middle" dominant-baseline="central">${i}</text>`;
      }
    }
    // Highlight dots for known combo numbers. Positioned per run by _placeSafeHints().
    for (let t = 0; t < 3; t++) {
      html += `<circle id="lsSafeHint${t}" cx="120" cy="25" r="4.5" class="ls-dial-hint" fill="#5fe2a9" stroke="#0a1c17" stroke-width="1.5" style="display:none"></circle>`;
    }
    g.innerHTML = html;
  }

  _placeSafeHints() {
    for (let t = 0; t < 3; t++) {
      const dot = document.getElementById('lsSafeHint' + t);
      if (!dot) continue;
      const rad = ((this.run.combo[t] / 60) * 360 - 90) * Math.PI / 180;
      dot.setAttribute('cx', (120 + Math.cos(rad) * 95).toFixed(1));
      dot.setAttribute('cy', (120 + Math.sin(rad) * 95).toFixed(1));
    }
  }

  _bindEvents() {
    this.dom.btnStepAboard.onclick = () => this.boardWhenReady();
    // One mode: Living Ship. Classic Raid and its sub-modes (Casino, Cargo, 2P, Original voyage)
    // are shelved, not deleted: open the page with ?classic=1 to get the button back.
    if (!new URLSearchParams(location.search).has('classic')) this.dom.btnClassicContract.hidden = true;
    this.dom.btnClassicContract.onclick = () => {
      this.hideout?.setActive(false);
      this.camera.clearViewOffset();
      this.mode = 'classic';
      this._setClassicControls(true);
      this.dom.stage.hidden = true;
      const contract = document.getElementById('contract');
      if (contract) contract.hidden = false;
    };

    // Hideout station tabs
    if (this.dom.hideoutTabs) {
      this.dom.hideoutTabs.querySelectorAll('button[data-tab]').forEach((btn) => {
        btn.onclick = () => this._setHideoutTab(btn.dataset.tab);
      });
    }

    document.getElementById('btnPageBack').onclick = () => this._setHideoutTab('title');

    // Also hook existing #board button so automation / classic flow stays seamless
    const origBoard = document.getElementById('board');
    if (origBoard) {
      origBoard.addEventListener('click', () => {
        if (this.mode === 'staging' || this.mode === 'classic') {
          this.hideout?.setActive(false);
          this.camera.clearViewOffset();
          this.dom.stage.hidden = true;
          this.mode = 'live';
          this.dom.liveHud.hidden = false;
        }
      });
    }

    this.dom.btnPpLift.onclick = () => this._attemptPickpocket();
    this.dom.btnPpCancel.onclick = () => this._closePickpocket();
    this.dom.btnSocialClose.onclick = () => this._closeSocial();

    this.dom.btnSafeLeft.onclick = () => this._rotateSafe(-1);
    this.dom.btnSafeRight.onclick = () => this._rotateSafe(1);
    this.dom.btnSafeLock.onclick = () => this._attemptSafeTumbler();
    this.dom.btnSafeUseKey.onclick = () => this._openSafeWithKey();
    this.dom.btnSafeClose.onclick = () => this._closeSafe();

    // Drag-to-spin on safe dial
    this.dom.safeDialArea.addEventListener('mousedown', (e) => {
      this.safe.dragging = true;
      this.safe.dragStartX = e.clientX;
      this.safe.dragStartDial = this.safe.dial;
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.safe.open || !this.safe.dragging) return;
      const delta = Math.round((e.clientX - this.safe.dragStartX) / 7);
      const next = ((this.safe.dragStartDial + delta) % 60 + 60) % 60;
      if (next !== this.safe.dial) {
        this.safe.dial = next;
        this._updateSafeVisuals(true);
      }
    });
    window.addEventListener('mouseup', () => { this.safe.dragging = false; });

    this.dom.btnReturnStaging.onclick = () => location.reload();
    this.dom.btnPayDebt.onclick = this.dom.btnPayDebt2.onclick = () => this.payDebt();
  }

  // ---- The debt and the ending (Ending.js) ----
  _debtText() {
    const p = this.profile;
    return p.debtPaid ? money(p.bank) + ' · DEBT PAID' : money(p.bank) + ' / ' + money(p.freedomGoal);
  }
  _debtPct() { const p = this.profile; return (p.debtPaid ? 100 : clamp(p.bank / p.freedomGoal * 100, 0, 100)).toFixed(1) + '%'; }
  _canPayDebt() { return !this.profile.debtPaid && this.profile.bank >= this.profile.freedomGoal; }

  // Pays it off (once) and plays the ending. Afterwards the hideout button plays the ending again.
  async payDebt() {
    if (!['staging', 'payout'].includes(this.mode) || this._rigBusy || this._ending) return;
    const p = this.profile, d = this.dom;
    if (!p.debtPaid && !this._canPayDebt()) return;
    this._ending = true;
    d.btnPayDebt.disabled = d.btnPayDebt2.disabled = d.btnReturnStaging.disabled = true;
    d.btnPayDebt.textContent = d.btnPayDebt2.textContent = 'One moment…';
    this.audio?.unlock?.();
    const facts = { voyages: p.runs, debt: money(p.freedomGoal), rows: [] };
    try {
      const sea = await this._prepareSea();
      this.muster?.handOver();
      if (!p.debtPaid) {
        p.bank -= p.freedomGoal; p.debtPaid = true;
        if (!p.unlockedTrophies.includes('TROPHY_ACE_CARD')) p.unlockedTrophies.push('TROPHY_ACE_CARD');
        this._saveProfile();
      }
      facts.rows = [['Voyages', String(p.runs)], ['Best haul carried out', money(p.bestHaul)], ['Cash you keep', money(p.bank)]];
      this.hideout?.setActive(false);
      this.camera.clearViewOffset();
      if (this.npcManager?.group) this.npcManager.group.visible = true;
      d.stage.hidden = d.payoutModal.hidden = d.liveHud.hidden = true;
      this._hideAllWorldPins();
      this.mode = 'foundering';
      sea.epilogue(facts, () => location.reload());
    } catch (err) { console.error(err); location.reload(); }
  }

  // ---------------------------------------------------------------------------
  // 4. Staging Screen & Live 3D Outfit Swapping
  // ---------------------------------------------------------------------------
  // Classic Raid keeps its keys: K stalks (slow walk) and the pause card lists its controls.
  // Living Ship turns the K slow-walk off and shows the short E-based card.
  _setClassicControls(on) {
    this.player.kSlow = on;
    document.body.classList.toggle('bt-classic', on);
  }

  _enterStaging() {
    this.mode = 'staging';
    this._setClassicControls(false);
    this.clearInputs?.();
    document.exitPointerLock?.();

    // Hide classic contract panel & live AR HUD while on our Living Ship Staging Screen
    const contract = document.getElementById('contract');
    if (contract) contract.hidden = true;
    const arHud = document.getElementById('arHud');
    if (arHud) arHud.hidden = true;

    this.dom.stage.hidden = false;
    this.dom.liveHud.hidden = true;
    this.dom.payoutModal.hidden = true;
    this._hideAllWorldPins();

    if (this.npcManager?.group) this.npcManager.group.visible = true;
    this.hideout.setActive(true);

    this._setHideoutTab('title');
    this._renderStagingShop();
    // Wear the outfit chosen last time (if it is still owned).
    const saved = STAGING_OUTFITS.find((o) => o.id === getLook().outfit);
    if (saved && saved.id !== this.activeRigId && this.profile.unlockedOutfits.includes(saved.id)) this._selectOrBuyOutfit(saved);
  }

  _renderStagingShop() {
    const p = this.profile;
    this.dom.bankText.textContent = this._debtText();
    this.dom.debtFill.style.width = this._debtPct();
    this.dom.btnPayDebt.hidden = !p.debtPaid && !this._canPayDebt();
    this.dom.btnPayDebt.className = p.debtPaid ? 'ls-ghost-btn' : 'ls-primary-btn';
    this.dom.btnPayDebt.textContent = p.debtPaid ? 'Watch the ending again' : 'Pay the debt · ' + money(p.freedomGoal);
    this.dom.runsText.textContent = p.runs ? p.runs + (p.runs > 1 ? ' voyages' : ' voyage') : 'No voyages yet';

    const activeOutfit = this.getActiveOutfit();

    // Outfits
    this.dom.outfitGrid.innerHTML = '';
    for (const o of STAGING_OUTFITS) {
      const unlocked = p.unlockedOutfits.includes(o.id);
      const selected = o.id === this.activeRigId;
      const canAfford = p.bank >= o.cost;
      const btn = document.createElement('button');
      btn.className = 'ls-outfit-btn' + (selected ? ' active' : '') + (!unlocked ? ' locked' : '');
      btn.disabled = this._rigBusy || (!unlocked && !canAfford);
      btn.innerHTML = `
        <div class="ls-ob-top">
          <strong>${o.label}</strong>
          <span class="ls-ob-tag">${selected ? 'Wearing' : unlocked ? 'Yours' : money(o.cost)}</span>
        </div>
        <small>${o.perk}</small>
      `;
      btn.onclick = () => this._selectOrBuyOutfit(o);
      this.dom.outfitGrid.appendChild(btn);
    }

    // Weapons (Armory Workbench)
    const activeWep = HIDEOUT_WEAPONS.find((w) => w.id === this.profile.equippedWeapon) || HIDEOUT_WEAPONS[0];
    if (this.dom.weaponBadge) this.dom.weaponBadge.textContent = plain(activeWep.label);
    if (this.dom.termOutfit) this.dom.termOutfit.textContent = activeOutfit.label;
    if (this.dom.termWeapon) this.dom.termWeapon.textContent = plain(activeWep.label);

    if (this.dom.weaponsGrid) {
      this.dom.weaponsGrid.innerHTML = '';
      for (const w of HIDEOUT_WEAPONS.filter((q) => GUNS[q.id])) {
        const owned = p.unlockedWeapons.includes(w.id);
        const equipped = p.equippedWeapon === w.id;
        const canAfford = p.bank >= w.cost;
        const btn = document.createElement('button');
        btn.className = 'ls-outfit-btn' + (equipped ? ' active' : '') + (!owned ? ' locked' : '');
        btn.disabled = !owned && !canAfford;
        btn.innerHTML = `
          <div class="ls-ob-top">
            <strong>${plain(w.label)}</strong>
            <span class="ls-ob-tag">${equipped ? 'Carrying' : owned ? 'Yours' : money(w.cost)}</span>
          </div>
          <small>${gunWords(GUNS[w.id])}</small>
        `;
        btn.onclick = () => this._selectOrBuyWeapon(w);
        this.dom.weaponsGrid.appendChild(btn);
      }
    }

    // Trophies (Modular Trophy Display Case)
    if (this.dom.trophiesGrid) {
      const earned = new Set(this.hideout ? this.hideout.getEarnedTrophyIds(p) : p.unlockedTrophies);
      this.dom.trophiesGrid.innerHTML = '';
      for (const tr of HIDEOUT_TROPHIES) {
        const isEarned = earned.has(tr.id);
        const card = document.createElement('div');
        card.className = 'ls-trophy-row' + (isEarned ? ' earned' : '');
        card.innerHTML = `
          <div class="ls-ob-top">
            <strong>${tr.label}</strong>
            <span class="ls-ob-tag">${isEarned ? 'Earned' : ''}</span>
          </div>
          <small>${tr.rule}</small>
        `;
        this.dom.trophiesGrid.appendChild(card);
      }
      this.goals?.render(this.dom.trophiesGrid);
    }

    renderTailor(this, document.getElementById('lsTailor'));

    this.skills?.render(document.getElementById('lsSkills'));
    // Upgrades
    this.dom.upgradesGrid.innerHTML = '';
    for (const u of STAGING_UPGRADES) {
      const owned = p.unlockedGear.includes(u.id);
      const canAfford = p.bank >= u.cost;
      const btn = document.createElement('button');
      btn.className = 'ls-upg-btn' + (owned ? ' owned' : '');
      btn.disabled = owned || !canAfford;
      btn.innerHTML = `
        <div class="ls-ob-top">
          <strong>${u.label}</strong>
          <span class="ls-ob-tag">${owned ? 'Yours' : money(u.cost)}</span>
        </div>
        <small>${u.desc}</small>
      `;
      btn.onclick = () => {
        if (owned || p.bank < u.cost) return;
        p.bank -= u.cost;
        p.unlockedGear.push(u.id);
        this._saveProfile();
        this.audio?.unlock();
        this.audio?.playLeadTriggered?.();
        this._renderStagingShop();
      };
      this.dom.upgradesGrid.appendChild(btn);
    }
  }

  // Aboard, at a uniform press or hidden in a cabin wardrobe (Hiding.js): the next outfit you own. Crew who knew your face lose it.
  changeClothes(hidden = false) {
    if (this._rigBusy) return { ok: false, message: 'Still changing' };
    const seen = hidden ? null : this.heat.chase && !this.heat.chase.searching ? this.heat.chase.n
      : this.heat.witnesses(7).find((n) => ['steward', 'officer', 'guard'].includes(n.role));
    if (seen) return { ok: false, message: 'Not while ' + seen.name + ' is ' + (this.heat.chase ? 'after you' : 'watching') };
    const own = STAGING_OUTFITS.filter((o) => this.profile.unlockedOutfits.includes(o.id));
    const next = own[(own.findIndex((o) => o.id === this.player.anim.currentSpec?.id) + 1) % own.length];
    const known = this.heat.faces.size;
    this._rigBusy = true;
    this.tools.forgetWorn();
    this.player.anim.loadRig(next.id).then((spec) => {
      this.activeRigId = spec?.id || next.id;
      this.hud?.setActiveRigUI?.(this.activeRigId);
      this.heat.forget();
    }).catch((e) => console.warn('[LivingSlice] change of clothes', e)).finally(() => { this._rigBusy = false; });
    this.audio?.playCluePing?.();
    return { ok: true, message: 'Changed into the ' + next.label + (known ? ' · The crew no longer know your face' : '') };
  }

  async _selectOrBuyOutfit(outfit) {
    if (this._rigBusy) return;
    const unlocked = this.profile.unlockedOutfits.includes(outfit.id);
    if (!unlocked) {
      if (this.profile.bank < outfit.cost) return;
      this.profile.bank -= outfit.cost;
      this.profile.unlockedOutfits.push(outfit.id);
      this._saveProfile();
      this.audio?.unlock();
      this.audio?.playLeadTriggered?.();
    }
    this._rigBusy = true;
    this.dom.btnStepAboard.disabled = true;
    try {
      const spec = await this.player.anim.loadRig(outfit.id);
      this.activeRigId = spec?.id || outfit.id;
      this.hud?.setActiveRigUI?.(this.activeRigId);
      // The outfit worn aboard is remembered, and the crowd picks it up (NPCManager.applyCrowdLook).
      getLook().outfit = this.activeRigId; saveLook();
      await this.npcManager?.applyCrowdLook?.(this.activeRigId);
    } finally {
      this._rigBusy = false;
      this.dom.btnStepAboard.disabled = false;
      this._renderStagingShop();
    }
  }

  /** 'title' is the ship and the menu; the others open a page over it, the wardrobe beside you. */
  _setHideoutTab(tab) {
    const names = { title: '', overview: 'How to play', briefing: 'Skills and powers', disguises: 'Wardrobe', armory: 'Guns', trophies: 'Trophies', settings: 'Settings' };
    const t = names[tab] != null ? tab : 'title', d = this.dom, from = this.activeHideoutTab;
    this.activeHideoutTab = t; d.stage.dataset.page = t; this.hideout?.show(t === 'disguises');
    for (const e of d.paneOverview.children) e.hidden = e.dataset.on !== t;
    d.paneOverview.hidden = !['overview', 'briefing', 'disguises', 'settings'].includes(t); d.paneOverview.scrollTop = 0;
    d.paneArmory.hidden = t !== 'armory'; d.paneTrophies.hidden = t !== 'trophies';
    if (t !== 'title') d.stationEyebrow.textContent = names[t]; else if (from !== 'title') d.hideoutTabs.querySelector(`[data-tab="${from}"]`)?.focus();
  }

  _selectOrBuyWeapon(w) {
    const p = this.profile;
    const owned = p.unlockedWeapons.includes(w.id);
    if (!owned) {
      if (p.bank < w.cost) return;
      p.bank -= w.cost;
      p.unlockedWeapons.push(w.id);
    }
    p.equippedWeapon = w.id;
    this._saveProfile();
    this.audio?.unlock();
    this.audio?.playLeadTriggered?.();
    this._renderStagingShop();
  }

  updateStagingCamera(dt) {
    if (this.mode !== 'staging') return;
    this._stageTime += dt;
    if (this.hideout?.active) return;   // moved with the guests (main.js)
    const a = this.player.position;
    this.player.anim?.update(dt, 0, false, false, 0);
    if (this.player.modelSlot) {
      this.player.modelSlot.rotation.y = -0.26 + Math.sin(this._stageTime * 0.65) * 0.16;
    }
    const swayX = Math.sin(this._stageTime * 0.4) * 0.06;
    const swayY = Math.cos(this._stageTime * 0.5) * 0.025;
    this.camera.position.set(a.x + swayX, a.y + 1.18 + swayY, a.z + 2.55);
    this.camera.lookAt(a.x, a.y + 0.88, a.z);
    this.camera.setViewOffset(innerWidth, innerHeight, innerWidth * 0.235, 0, innerWidth, innerHeight);
  }

  /** Not before the whole ship is standing: whoever pressed early waits here, with a count, and not on the first staircase. */
  async boardWhenReady() {
    const S = this.shipLoader, b = this.dom.btnStepAboard; if (this._boarding) return; if (!S?.whole || S.wholeAt === 1) return this.stepAboard();
    this._boarding = true; const was = b.textContent, say = () => { b.textContent = 'Getting ready · ' + Math.round((S.wholeAt || 0) * 100) + '%'; }; say(); const t = setInterval(say, 250);
    try { await Promise.race([S.whole(), new Promise((r) => setTimeout(r, 90000))]); } finally { clearInterval(t); b.textContent = was; this._boarding = false; if (S.rush) S.rush.on = false; }
    if (!document.querySelector('#btLobby:not([hidden])')) this.stepAboard();
  }

  /** taleNo: given in a match, where everybody is dealt the same evening (Match.js). */
  stepAboard(taleNo = null) {
    this._boatCover();
    if (this.mode !== 'staging' || this._rigBusy) return;
    this.clearInputs?.();
    this.audio?.unlock();
    if (this.audio?.ctx && this.audio.ctx.state === 'suspended') this.audio.ctx.resume().catch(() => {});
    this.audio?.playBoardingChime?.();
    if (this.audio?._pendingBoardChime && this.audio.ctx) {
      const a = this.audio;
      a.ctx.resume().then(() => { if (a._pendingBoardChime && !a.muted) a.playBoardingChime(); }).catch(() => {});
    }
    this.hideout?.setActive(false);
    this.camera.clearViewOffset();
    // Every run starts on D Deck, a few steps behind the gossip pair who give tonight's first job away (Tale.js).
    // The climb to the boats is the finale, not the tutorial.
    const match = taleNo != null ? this.match : null, start = match?.spawn();
    this._taleNo = match ? taleNo : Math.max(this.profile.runs, (this._taleNo ?? -1) + 1);   // the next story, even if the last voyage was abandoned
    const from = start || (FAIR ? FAIR_FROM : rollTale(this._taleNo).opening.spawn);
    this.player.teleport(from[0], start?.[4] ?? 0, from[1], from[2], start?.[3] || HOME);
    if (this.player?.root && this.player?.position) {
      this.player.root.position.copy(this.player.position);
    }
    this.dom.stage.hidden = true;
    if (this.npcManager?.group) this.npcManager.group.visible = true;

    // Reset per-voyage state. The player profile is separate.
    this.takedown?.reset?.(); this.force?.reset(); this.gun?.reset(); this.fists?.reset();
    club.resetLiving(this);
    const i=this.interaction;
    i.lootCollected.clear(); i.keysHeld.clear(); i.extractionCountdown=null;
    i.objectives.forEach(o=>o.done=false);
    Object.assign(i.blackjack,{bankroll:250,roundActive:false,beforeDeal:null,open:false,playerHand:[],dealerHand:[],status:'Place your bet or press Deal.'});
    for(const m of this.shipLoader.data.markers)if(m.kind==='loot'&&m.display)m.display.visible=true;
    this.npcManager.suspicion=0;
    this.muster?.reset();
    this.tools.reset();
    this.style.reset();
    this.evening.reset();
    this.hunter.reset();   // before resetVoyage: it puts his own routine back
    this.npcManager.resetVoyage?.(); asBefore(this.npcManager); this.player.pace = match ? PLAYER_PACE : null;   // in a match, players and guests walk alike (Knots.js)
    this.tilt?.reset?.();
    // Reset cast & run cleanly
    const lastRooms = new Set(match ? [] : (this.run?.jobs || []).map((j) => j.room));
    clearJobs(this.run?.jobs);
    unstockShip(this);
    this.lockpick.reset();
    this.heat.reset();if(this.raid)this.raid.wardrobes=()=>this.hiding.doors();this.hiding.reset();
    stage('run');
    this.run = this._freshRun();
    this.mingle.leave(true);
    this.mingle._restoreDiners();   // last voyage's diners stand up before anyone is given a part or a new walk
    stage('cast'); this._assignCast();
    stage('reception'); this.reception.newVoyage();
    stage('glass'); this.oneGlass.newVoyage();
    stage('evening'); this.evening.newVoyage();
    stage('jobs');
    this.run.jobs = rollJobs({
      markers: this.shipLoader.data.markers,
      portals: this.shipLoader.data.portals,
      holders: this.cast.holders || [],
      avoid: new Set([...lastRooms, ...this.evening.rooms()]),
    });
    stage('stock'); stockShip(this);
    stage('goals ' + (match?.me ?? '')); this.goals.newVoyage(); stage('after');
    this._buildJobPins();
    if (this.strongboxLid) this.strongboxLid.rotation.x = 0;
    if (this.extractRingMesh) this.extractRingMesh.material.opacity = 0;
    if (this.safeRingMesh) this.safeRingMesh.material.opacity = 0.45;

    // Put raid into 'story' (open living exploration, no forced raid rails)
    if (this.raid) {
      this.raid.phase = 'story';
      patrons(this.raid,false);
    }
    stage('diners'); this.mingle.newVoyage();   // after the club has taken its patrons
    this.first.begin(match); this._elbowRoom();
    document.body.classList.remove('contractLive');
    document.body.classList.add('livingLive');

    // Capture staging start camera, clear viewOffset, and compute shoulder destination
    this._transStartPos.copy(this.camera.position);
    this._transStartLook.set(this.player.position.x, this.player.position.y + 0.88, this.player.position.z);
    this.camera.clearViewOffset();
    if (this.player.modelSlot) this.player.modelSlot.rotation.y = this.player.facing;

    this.tpCam.snapTo(this.player.position, from[2] - Math.PI);
    this.tpCam.update(0.016, this.player, {});
    this._transEndPos.copy(this.camera.position);
    this._transEndLook.set(
      this.player.position.x + Math.sin(this.player.facing) * 3,
      this.player.position.y + 1.35,
      this.player.position.z + Math.cos(this.player.facing) * 3
    );

    this._transStartPos.copy(this._transEndPos); this._transStartLook.copy(this._transEndLook);   // no flight across the ship: the curtain lifts on you (Title.js)
    this._transT = 0;
    this._transLast = 0;
    this.mode = 'transition';

    const arHud = document.getElementById('arHud');
    if (arHud) arHud.hidden = false;
    this.dom.liveHud.hidden = false;
    this._updateLiveHudText();
    if (match) this.hud?.showToast?.((match.deal.seats.length > 1 ? match.deal.seats.length + (FAIR ? ' thieves are here' : ' thieves are aboard') + ', and they look like anybody' : FAIR ? 'You are the only thief here' : 'You are the only thief aboard') + (FAIR ? ' · The rides out start at 8:11 PM' : ' · The boats open at 12:05'));
    else if (this.first.on) { /* the card says it, once */ }
    else if (FAIR) this.hud?.showToast?.('The World’s Fair · Fill your pockets. The rides out start at 8:11 PM');
    else this.hud?.showToast?.('The two guests ahead are talking about ' + (this._gossipJob() ? this._gossipJob().holderName : this.run.tale.owner) + '. Stand beside them, out of their sight, and listen.');
  }

  /** Nobody starts the evening standing inside somebody else: a step or two to one side, where there is room. */
  _elbowRoom() {
    const p = this.player, M = this.npcManager, q = p.position, free = (x, z) => M.npcs.every((n) => n.deck !== p.currentDeck || n.dead || Math.abs(n.pos.y - q.y) > 1.5 || Math.hypot(n.pos.x - x, n.pos.z - z) > 1);
    if (!M || free(q.x, q.z)) return;
    for (let r = 0.5; r <= 3; r += 0.5) for (let a = 0; a < 12; a++) { const x = q.x + Math.cos(a * Math.PI / 6) * r, z = q.z + Math.sin(a * Math.PI / 6) * r; if (free(x, z) && M._free(x, q.y, z) && M._clear(q.y, q.x, q.z, x, z)) { q.x = x; q.z = z; p.root.position.copy(q); return; } }
  }

  returnToStaging() {
    if (this.match?.on) return this.match.back2();
    if (this.match) this.match.stale = true;
    this.mingle.leave(true);
    this.hunter.stop();
    this.tools.reset();
    this.style.reset();
    this.heat.reset();if(this.raid)this.raid.wardrobes=()=>this.hiding.doors();this.hiding.reset();
    this._closePickpocket();
    this._closeSocial();
    this._closeSafe();
    this.dom.payoutModal.hidden = true; if (this.dom.phaseBanner) this.dom.phaseBanner.hidden = true;
    // Teleport player back to the well-lit D-Deck staging spot
    if (FAIR) this.player.teleport(-66, 0, 3, Math.PI, HOME); else this.player.teleport(0.95, 0, 6.40, Math.PI, 'D');
    this._enterStaging();
  }

  // ---------------------------------------------------------------------------
  // 5. Key Handling for Tactile Mechanics (E, Space, A/D, Arrows, 1-3, Esc)
  // ---------------------------------------------------------------------------
  handleKeyDown(e) {
    if(this.boarding)return true;
    if(this.mode==='live'&&!e.repeat&&!this.oneGlass.busy&&(this.gun?.press(e.code)||this.fists?.press(e.code))){e.preventDefault();return true;}
    if(this.mode==='live'&&(e.repeat?this.oneGlass.busy&&e.code!=='Escape':this.oneGlass.press(e.code))){e.preventDefault();return true;}
    if(this.mode==='live'&&!e.repeat&&(this.evening.step.press(e.code)||this.goals.press(e.code))){e.preventDefault();return true;}
    // Active mini-game modal controls take priority
    if (this.pickpocket.open) {
      if (e.code === 'Space') { e.preventDefault(); this._attemptPickpocket(); return true; }
      if (e.code === 'Escape') { e.preventDefault(); this._closePickpocket(); return true; }
      return true;
    }
    if (this.social.open) {
      if(e.repeat)return true;
      if (e.code === 'Escape') { e.preventDefault(); this._closeSocial(); return true; }
      if (e.code === 'Digit1') { this._chooseSocialOption(0); return true; }
      if (e.code === 'Digit2') { this._chooseSocialOption(1); return true; }
      if (e.code === 'Digit3') { this._chooseSocialOption(2); return true; }
      return true;
    }
    if (this.safe.open) {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') { e.preventDefault(); this._rotateSafe(-1); return true; }
      if (e.code === 'KeyD' || e.code === 'ArrowRight') { e.preventDefault(); this._rotateSafe(1); return true; }
      if (e.code === 'KeyE' && !e.repeat && !this.dom.btnSafeUseKey.hidden) { e.preventDefault(); this._openSafeWithKey(); return true; }
      if (e.code === 'Space') { e.preventDefault(); this._attemptSafeTumbler(); return true; }
      if (e.code === 'Escape') { e.preventDefault(); this._closeSafe(); return true; }
      return true;
    }
    if (this.mode === 'staging' || this.mode === 'payout') {
      if (this.mode === 'staging' && !document.querySelector('#btLobby:not([hidden])')) {
        const on = document.activeElement, title = this.activeHideoutTab === 'title', step = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1 }[e.code];
        if (e.code === 'Escape' && !title) this._setHideoutTab('title');
        else if (e.code === 'Enter' && !e.repeat) { if (on?.tagName === 'BUTTON' && this.dom.stage.contains(on)) { e.preventDefault(); on.click(); } else if (title) this.boardWhenReady(); }
        else if (step && title) { const all = [...this.dom.hideoutTabs.querySelectorAll('button')].filter((b) => b.offsetParent).sort((a, b) => a.offsetTop - b.offsetTop); e.preventDefault(); const i = all.indexOf(on); all[i < 0 ? 0 : (i + step + all.length) % all.length].focus(); }
      }
      return true;
    }
    if (this.mode === 'live' && !e.repeat && this.tools.press(e.code)) return true;
    if (this.mode === 'live' && !e.repeat && !this.player.isHiding && this.mingle.press(e.code)) return true;
    if (this.mode !== 'live' || e.repeat || this.player.isHiding || this.player.isSeated) return false;

    // Live D-Deck interactions. Talk and lift live on E (tap / hold for the people wheel).
    if ((e.code === 'KeyK' || e.code === 'KeyT') && !this._toldAboutE) {
      this._toldAboutE = true;
      this.hud?.showToast?.('Talk and lift are on E now · Tap E to talk · Hold E for the wheel');
      return true;
    }
    if (e.code === 'KeyE' && !(this.lens?.pass && this.lens.own === 'thing')) {
      if (this._canInteractSafe()) {
        e.preventDefault();
        this._openSafe();
        return true;
      }
      if (this._canExtract()) {
        e.preventDefault();
        this.triggerExtract();
        return true;
      }
    }
    return false;
  }

  // ---------------------------------------------------------------------------
  // 6. Per-Frame Update (Camera Transition, Sinking Clock, Overhear, Pins, Mini-Games)
  // ---------------------------------------------------------------------------
  update(dt,voyageStep=dt) {
    if (this.mode === 'staging') {
      if (this.fists?.ui && !this.fists.ui.hidden) this.fists.ui.hidden = true;   // no gun card over the menu
      this.updateStagingCamera(dt);
      return;
    }

    if (this.mode === 'transition') {
      const wallNow = performance.now();
    const wallDt = this._transLast ? Math.min(0.5, (wallNow - this._transLast) / 1000) : dt;
    this._transLast = wallNow;
    this._transT = Math.min(1, this._transT + Math.max(dt, wallDt) / this._transDur);
      const u = 1 - Math.pow(1 - this._transT, 3); // smooth cubic ease-out
      this.camera.position.lerpVectors(this._transStartPos, this._transEndPos, u);
      const look = this._tmpVec.lerpVectors(this._transStartLook, this._transEndLook, u);
      this.camera.lookAt(look);
      if (this._transT >= 1) {
        this.mode = 'live';
      }
      return;
    }

    if (this.mode !== 'live') { if (this.match?.on) this._afterwards(dt, voyageStep); return; }
    showCabins(this.raid);

    // Cooldowns
    if (this.run.pickpocketCooldown > 0) this.run.pickpocketCooldown = Math.max(0, this.run.pickpocketCooldown - dt);
    if (this.run.socialCooldown > 0) this.run.socialCooldown = Math.max(0, this.run.socialCooldown - dt);

    // Sinking clock ("Borrowed Time") — ticks only while live
    if(this.run.clockSec>=300||this.boarding||this.run.clockSec>=BOATS_OPEN&&this.player.currentDeck==='Boat')this._prepareSea();   // the escape plays on it too
    // The voyage lasts 18 real minutes, 11:40 to 12:40 (it was 6, then 12: too fast to follow a story and still rob anybody).
    const left=(360-this.run.clockSec)/CLOCK_RATE;
    this.run.clockSec = Math.min(360, this.run.clockSec + voyageStep*CLOCK_RATE);
    if(this.boarding){
      if(this.run.clockSec>=360 && this.boarding.elapsed+left<=1.45)return this._finishVoyage(false);
      return this._board(voyageStep);
    }
    if(this.run.clockSec>=360){this._finishVoyage(false);return;}
    const ph = this.phase;
    if (ph.id !== this.run.phaseId) {
      this.run.phaseId = ph.id;
      if (ph.at >= BOATS_OPEN) this.run.icebergHit = true;
      this.audio?.playDiscoverySting?.(ph.at >= BOATS_OPEN ? 'high' : 'medium');
      this._phaseBanner(ph);
    }
    // The seat price just went up: say so.
    const seat = seatStep(this.run.clockSec);
    if (seat.at !== this.run.seatAt) {
      if (this.run.seatAt && this._seatAsk()) {
        this.audio?.playLocked?.();
        this.hud?.showToast?.('The boats are filling · A seat now costs ' + money(this._seatAsk()));
      }
      this.run.seatAt = seat.at;
    }
    this.tools.update(dt); this.slams.update(dt);
    this.style.update(dt);
    this.hunter.update(dt);   // before the evacuation, which copies everyone's routine
    if (this.mode !== 'live') return;
    this.mingle.update(BOATS_OPEN);   // diners stand up before the evacuation picks its stayers
    if(this.run.clockSec>=BOATS_OPEN)this.npcManager?.evacuate?.(this.shipLoader.data.markers.filter(m=>m.kind==='seat'),this.run.clockSec);
    (this.muster??=new Muster(this)).update(dt,this.run.clockSec);
    this._waterNews();
    // The sinking catches anyone indoors (LastWatch: inside at 12:40 = down with the ship). Say so once, early.
    if(this.run.clockSec>=318&&!this.run.sinkWarned&&this.player.currentRoom?.kind!=='promenade'){
      this.run.sinkWarned=true;
      this._phaseBanner({name:'GET OUTSIDE',at:this.run.clockSec,say:'The ship is going under. Anyone still indoors at 12:40 goes down with her. Get to an open deck.'});
    }

    // Heat and stewards (Heat.js). Being caught ends the voyage here.
    if (!this.dom.phaseBanner.hidden && /\bbt-(fight|take)\b/.test(document.body.className)) { this.dom.phaseBanner.hidden = true; this._phaseBanner(this._bannerNow); }   // it was up already: again when the fight is over
    this.heat.update(dt); this.fists?.company.late();
    this.hiding.update(dt);
    if (this.mode !== 'live') return;
    this.reception.update(dt);
    this.oneGlass.update(dt);
    this.evening.update(dt, voyageStep);
    this.first.update(voyageStep);
    this.goals.update(voyageStep);
    if (this.mode !== 'live') return;
    this.lockpick.update(dt, this.keys);

    if(this.social.open && (phase(this.run)!==this.social.info.stage || cover(this.player.role)!==this.social.info.mask)){
      if(this.social._options)this._openSocial(this.social.target);
      else this._closeSocial();
    }
    // Animate pickpocket needle if open
    if (this.pickpocket.open) {
      this.pickpocket.angle = (this.pickpocket.angle + dt * this.pickpocket.speed) % (Math.PI * 2);
      this._updatePickpocketNeedle();
    }

    // Keep chatting pair facing each other cleanly
    if (this.cast.gossipA && !this.cast.gossipA.climbing && !this.cast.gossipA.out) {
      const [x, z, h] = this.run.tale.opening.a, n = this.cast.gossipA;
      n.pos.set(x, 0, z);
      n.root.position.copy(n.pos);
      n.facing = n.model.rotation.y = h;
    }
    if (this.cast.gossipB && !this.cast.gossipB.climbing && !this.cast.gossipB.out) {
      const [x, z, h] = this.run.tale.opening.b, n = this.cast.gossipB;
      n.pos.set(x, 0, z);
      n.root.position.copy(n.pos);
      n.facing = n.model.rotation.y = h;
    }

    // Gentle pulse on strongbox & extraction floor rings (emissive/opacity only, 0 PointLights)
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.004);
    if (this.safeRingMesh) {
      this.safeRingMesh.material.opacity = this.run.safeCracked ? 0.0 : (this.run.leadTriggered ? 0.42 + pulse * 0.35 : 0.16);
    }


    // Living Lead 1: Proximity Overhearing near chatting pair
    this._updateOverhearing(dt);

    // Update live HUD clock, haul, contextual prompt, and world-projected markers
    this._updateLiveHudText();
    this._updateWorldPins();
    this._updateContextPrompt();
  }

  /** Your own evening is over, and the ship goes on: somebody else may be living on this page's account of it. */
  _afterwards(dt, voyageStep) {
    this.run.clockSec = Math.min(360, this.run.clockSec + voyageStep * CLOCK_RATE);
    if (this.run.clockSec >= BOATS_OPEN) this.npcManager?.evacuate?.(this.shipLoader.data.markers.filter((m) => m.kind === 'seat'), this.run.clockSec);
    (this.muster ??= new Muster(this)).update(dt, this.run.clockSec);
    if (this.match.isHost) { const O = this.oneGlass, met = O.has.has('met'); O.carded = false; O.update(dt); if (!met) O.near = 0; }
    this.evening.update(dt, voyageStep);
  }

  _gossipGone() { const a = this.cast.gossipA, b = this.cast.gossipB; return !!(a?.climbing || a?.out || b?.climbing || b?.out); }

  // The strongbox on D Deck is under water from about 12:35.
  get boxDrowned() { return this.run.clockSec >= wetAt('D', this.strongboxPos.z, 0.8); }

  // Say it once when the water reaches the deck you are on, and once when it reaches you.
  _waterNews() {
    const deck = this.player.currentDeck, t = this.run.clockSec, f = FLOOD[deck], told = this.run.waterTold ??= {};
    if (!f || t < f[0] || this.player.activeStair) return;
    const depth = floodDepth(deck, t, this.player.position.z), name = deck === 'Lower' ? 'THE LOWER DECK' : deck + ' DECK';
    if (!told[deck]) {
      told[deck] = 1;
      this._phaseBanner({ name: 'WATER ON ' + name, at: t, say: 'The sea is coming in at the bow and running aft along the floor. Get to the stairs before it does.' });
    } else if (depth > 0.7 && !told.deep) {
      told.deep = 1;
      this._phaseBanner({ name: 'GET UP THE STAIRS', at: t, say: 'The water is at your waist and rising. Over your head and you drown.' });
    }
  }

  // The one thing to do once she is going down, from the last boats or as soon as your deck is taking water.
  _escapeLine() {
    const deck = this.player.currentDeck, t = this.run.clockSec, edge = floodEdge(deck, t);
    if (deck === 'Boat' || (t < 300 && edge == null)) return '';
    const gap = edge == null ? 0 : Math.round(this.player.position.z - edge);
    const last = (this.boats || []).filter(b => (boatLeft(b, t) ?? 0) > 0).sort((a, b) => LAUNCH[b.name] - LAUNCH[a.name])[0];
    return (edge == null ? 'SHE IS GOING DOWN' : gap > 0 ? 'WATER ' + gap + ' m FROM YOU' : 'YOU ARE IN THE WATER') + ' · Climb to Boat Deck, starboard side · ' +
      (last ? last.name + ' lowers ' + clockAt(LAUNCH[last.name]) : 'every boat has gone, get outside');
  }

  /** The cabin job tonight's pair give away, when it is not the strongbox they are talking about. */
  _gossipJob() { return this.run.tale.about === 'cabin' ? this.run.jobs[0] || null : null; }
  /** Nothing left to learn from the pair. */
  _heardPair() {
    const r = this.run, j = this._gossipJob();
    return r.overheard || (j ? j.stage !== 'unknown' : r.knowsPartialCombo || r.hasAshworthKey || r.safeCracked);
  }

  _updateOverhearing(dt) {
    if((this._gossipJob()||!this.run.hasAshworthKey&&!this.run.safeCracked)&&this.run.captionUntil>performance.now()&&!this.isModalOpen()&&this.player.currentDeck==='D')return;
    if (this._heardPair() || this.player.currentDeck !== 'D' || this.isModalOpen() || this._gossipGone()) {
      this.dom.whisperBar.hidden = true;
      return;
    }
    const dist = this.player.position.distanceTo(this.gossipMidPos);
    const shy = dist <= 4.5 ? this._gossipShy(dt) : '';
    if (shy && this.first.on && !this.first.moved) { this.dom.whisperBar.hidden = true; if (this.player.speed > 0.6) this.first.moved = true; }   // they have not had a chance yet
    else if (shy && this.player.speed > 0.6 && !this.run.overhearProgress) { this.dom.whisperBar.hidden = true; }   // only walking past
    else if (shy) {
      this.dom.whisperBar.hidden = false;
      if (this.dom.whisperTag) this.dom.whisperTag.textContent = 'THEY HAVE STOPPED TALKING';
      this.dom.whisperLine.textContent = shy;
    } else if (dist <= 4.5) {
      this.run.overhearProgress = Math.min(1, this.run.overhearProgress + dt / 9);   // long enough to read what they say
      const lines = overheard(this.run.tale, phase(this.run), numberWord(this.run.combo[0]), this._gossipJob());
      const lineIdx = Math.min(lines.length - 1, Math.floor(this.run.overhearProgress * lines.length));
      this.dom.whisperBar.hidden = false;
      const pct = Math.round(this.run.overhearProgress * 100);
      if (this.dom.whisperTag) this.dom.whisperTag.textContent = 'OVERHEARING… ' + pct + '%';
      if (this.dom.whisperProgFill) this.dom.whisperProgFill.style.width = pct + '%';
      this.dom.whisperLine.textContent = lines[lineIdx] + '  — stay close';
      this._murmurTimer -= dt;
      if (this._murmurTimer <= 0) {
        this._murmurTimer = 0.55;
        this.audio?.unlock?.();
        this.audio?.playWhisperMurmur?.(0.45 + 0.55 * (1 - dist / 4.5));
      }
      if (this.run.overhearProgress >= 1) {
        this.completeOverhear();
      }
    } else {
      this.run.overhearProgress = Math.max(0, this.run.overhearProgress - dt * 0.35);
      this.dom.whisperBar.hidden = true;
    }
    // Update SVG ring stroke
    const circ = 94.25;
    this.dom.overhearArc.style.strokeDashoffset = (circ * (1 - this.run.overhearProgress)).toFixed(2);
  }

  /** Nobody tells a secret to a stranger's face. Why the pair will not talk just now, or ''. Blended into a group you are nobody. */
  _gossipShy(dt) {
    const p = this.player, P = p.position; let why = '';
    if (p.isRunning && p.speed > 2.6) why = 'You are making a noise. Stand still.';
    else if (!this.raid?.blending) for (const n of [this.cast.gossipA, this.cast.gossipB]) {
      if (!n) continue; const x = P.x - n.pos.x, z = P.z - n.pos.z, d = Math.hypot(x, z) || 1;
      if (d < 1.35) why = 'You are too close. Step back, and stay to one side of them.';
      else if ((x * Math.sin(n.facing) + z * Math.cos(n.facing)) / d > 0.55) why = 'They can see you. Move round to the side, out of their sight.';
      if (why) break;
    }
    this._shy = why ? 0.9 : Math.max(0, (this._shy || 0) - dt); if (why) this._shyWhy = why;
    return this._shy > 0 ? this._shyWhy : '';
  }

  completeOverhear() {
    if (this._heardPair()) return;
    const job = this._gossipJob();
    this.run.overheard = true;
    if (!job) this.run.leadTriggered = true;
    this.run.overhearProgress = 1;
    if (this.dom.whisperTag) this.dom.whisperTag.textContent = 'LEAD UNLOCKED';
    if (this.dom.whisperProgFill) this.dom.whisperProgFill.style.width = '100%';
    if (job) this.revealJob(job); else this.run.knowsPartialCombo = true;
    this.dom.whisperBar.hidden = false;
    this.dom.whisperLine.textContent = job ? job.holderName + ' carries the key to ' + cabinName(job.room) + '.' : this.run.tale.short + ' carries the Reception key. First dial turn · ' + this.run.combo[0] + '.';
    this.run.captionUntil=performance.now()+5200;
    this.audio?.playLeadTriggered?.();
    this.hud?.showToast?.(job ? prizeName(job).replace(/^./, (c) => c.toUpperCase()) + ' · ' + money(job.value) : this.run.tale.short + '’s ' + this.run.tale.one + ' ' + this.run.tale.piece + ' · ' + money(this.run.tale.value - 200));
  }

  // ---------------------------------------------------------------------------
  // 7. Target Finding & Contextual Prompt
  // ---------------------------------------------------------------------------
  // ---- Sinking phases (see Sinking.js) ----
  get phase() { return sinkPhase(this.run.clockSec); }

  // Why the boat you're standing at won't take you, or ''.
  _boardBlock() {
    const b = this._nearBoat();
    if (!b) return '';
    const why = boardBlock(b, this.run.clockSec, !!this.heat?.chase);
    if (why) return why;
    const price = this._seatPrice(b);
    if (this.run.haul < price) return 'Officer: “Women and children first.” ' + money(price) + ' would change his mind · you carry ' + money(this.run.haul)
      + (this.run.clockSec >= LAST_BOATS ? ' · he takes no less than ' + money(LAST_MIN) + ' now' : '');
    return '';
  }

  // Boarding used to be free: walk up, press E, leave with nothing stolen. A seat is now bought from the
  // officer out of what you stole, so you have to steal before you can leave. Crew covers do better:
  // an officer's uniform mans the oars for free, a steward's halves the price. It climbs as the boats
  // fill (Sinking.js SEATS). At LAST BOATS someone who is short pays all they have, so waiting never pays.
  _seatPrice(b) {
    const c = cover(this.player.role);
    if (c === 'Officer') return 0;
    const p = this._seatAsk(), h = this.run.haul;
    return this.run.clockSec >= LAST_BOATS && h >= LAST_MIN && h < p ? h : p;
  }
  // The going rate for you at a clock time, before he settles for less.
  _seatAsk(sec = this.run.clockSec) {
    const c = cover(this.player.role), p = (seatStep(sec).price + (this.match?.on ? 500 * this.match.world.seatsSold : 0)) * (this.run.halfSeat ? 0.5 : 1);   // every seat a thief buys makes the next one dearer
    return c === 'Officer' ? 0 : c === 'Steward' ? Math.round(p / 2) : p;
  }
  // 'Seat $2,000 · $2,500 at 12:25 AM'
  _seatLine() {
    const ask = this._seatAsk(), n = seatNext(this.run.clockSec);
    return ask ? 'Seat ' + money(ask) + (n ? ' · ' + money(this._seatAsk(n.at)) + ' at ' + clockAt(n.at) : '') : 'Crew row for free';
  }

  // Which lifeboats are still there, and when they go.
  _boatsChip() {
    const left = (this.boats || []).filter(b => (boatLeft(b, this.run.clockSec) ?? 1) > 0)
      .sort((a, b) => LAUNCH[a.name] - LAUNCH[b.name]);
    if (!left.length) return 'Every lifeboat has gone. Hold on to something.';
    return this._seatLine() + ' · ' + left.map(b => b.name + ' lowers ' + clockAt(LAUNCH[b.name])).join(' · ');
  }

  _phaseBanner(ph, late = 0) {
    const el = this.dom.phaseBanner;
    if (!el) return;
    this._bannerNow = ph;
    if (late < 25 && /\bbt-(fight|take)\b/.test(document.body.className)) { clearTimeout(this._bannerLate); this._bannerLate = setTimeout(() => this._phaseBanner(ph, late + 1), 1000); return; }   // not across the middle of a fight
    el.querySelector('b').textContent = ph.name + (ph.at == null ? '' : ' · ' + clockAt(ph.at));
    el.querySelector('span').textContent = ph.say;
    el.hidden = false;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(this._bannerT);
    this._bannerT = setTimeout(() => { el.hidden = true; }, 5200);
  }

  // ---- Jobs (see Jobs.js) ----
  jobFor(n) { return n ? this.run.jobs.find(j => j.holder === n && j.stage !== 'done') || null : null; }

  revealJob(job) {
    if (!job || job.stage !== 'unknown') return;
    job.stage = 'known';
    this.audio?.playLeadTriggered?.();
    this._updateLiveHudText();
  }

  _buildJobPins() {
    for (const el of this._jobPins || []) el.remove();
    this._jobPins = this.run.jobs.map(() => {
      const el = document.createElement('div');
      el.className = 'ls-world-pin mark';
      el.hidden = true;
      el.innerHTML = '<span class="ls-pin-diamond">◆</span><span class="ls-pin-label"></span>';
      this.dom.pinAshworth.parentNode.append(el);
      return el;
    });
  }

  _updateJobPins() {
    (this.run.jobs || []).forEach((job, i) => {
      const el = this._jobPins?.[i];
      if (!el) return;
      const label = el.lastChild;
      if (job.stage === 'known') {
        const t = job.holderName + ' · Hold E · Lift from behind';
        if (label.textContent !== t) label.textContent = t;
        this._placePin(el, job.holder.pos, 2.05, !job.holder.down, job.holder.deck);
      } else if (job.stage === 'key') {
        const t = 'Cabin · ' + prizeName(job) + ' · [E]';
        if (label.textContent !== t) label.textContent = t;
        this._doorVec = this._doorVec || new THREE.Vector3();
        this._doorVec.set(job.door.pos[0], job.door.pos[1], job.door.pos[2]);
        this._placePin(el, this._doorVec, 1.9, true, job.door.deck);
      } else el.hidden = true;
    });
  }

  _renderJobs() {
    const r = this.run;
    const sinking = r.clockSec >= BOATS_OPEN, wet = wetAt('D', this.strongboxPos.z, 0.8), lost = !r.safeCracked && (this.boxDrowned || r.boxEmpty);
    const until = sinking && !r.safeCracked ? ' · under water ' + clockAt(wet) : '';
    const who = r.tale.short + '’s', pay = ' · ' + money(r.tale.value), pair = this._gossipJob();
    const ash = lost ? (r.boxEmpty ? 'Gone · Somebody was quicker to ' : 'Lost to the sea · ') + who + ' strongbox' : r.safeCracked ? 'Done · ' + who + ' strongbox' + pay
      : r.hasAshworthKey ? who + ' key in hand · open the Reception box [E]' + pay + until
      : r.leadTriggered || r.knowsPartialCombo ? 'Reception box, D Deck · lift ' + who + ' key or crack it' + (r.knowsPartialCombo ? ' · first ' + r.combo[0] : '') + pay + until
      : (pair || this._gossipGone() ? 'Ask passengers about ' + who + ' ' + r.tale.gems : 'Listen to the gossip on D Deck') + pay + until;
    const lines = [[r.safeCracked || lost, ash], ...r.jobs.map(j => [j.stage === 'done' || j.stage === 'lost', j === pair && !this._heardPair() && !this._gossipGone() ? 'Listen to the gossip on D Deck · ' + money(j.value) : jobLine(j, sinking)])];
    lines.push(...this.oneGlass.rows(), ...this.evening.step.rows());
    const html = lines.map(([done, text], i) => '<div class="ls-job' + (done ? ' done' : '') + '"><b>' + (i + 1) + '</b>' + text + '</div>').join('');
    if (this.dom.jobs.innerHTML !== html) this.dom.jobs.innerHTML = html;
  }

  // The one lift rule. The people wheel and the bottom prompt both ask this.
  // Returns '' when the lift is possible, otherwise a short reason for the wheel.
  liftBlock(n) {
    if (!n || n.down || !n.visible) return 'NO TARGET';
    const isAsh = n === this.cast.ashworth;
    if (n.remote != null) { const why = this.match.pvp.liftBlock(n); if (why) return why; }
    if (this.run.emptied?.has(n.id) && !this.evening.step.worth(n)) return 'EMPTY POCKETS';
    if (isAsh ? this.run.hasAshworthKey : this.run.pickpocketedIds.has(n.id) && !this.evening.step.worth(n)) return 'EMPTY POCKETS';
    if (this.evening.step.guarded(n)) return 'ON THEIR GUARD';
    if (n === this.cast.gossipA || n === this.cast.gossipB) return 'TOO WATCHFUL';
    if (this.player.currentDeck !== n.deck || n.flight) return 'MOVE CLOSER';
    if (this.player.isSeated || this.player.isRunning || this.player.isHiding) return 'WAIT FOR AN OPENING';
    if (this.run.pickpocketCooldown > 0) return 'HANDS COOLING';
    const wary = this.reception.block(n);
    if (wary) return wary;
    const p = this.player.position;
    const d = p.distanceTo(n.pos);
    if (d >= 2.45) return 'MOVE CLOSER';
    // Behind or flanking the mark (dot < 0.25)
    const dot = ((p.x - n.pos.x) * Math.sin(n.facing) + (p.z - n.pos.z) * Math.cos(n.facing)) / Math.max(0.001, d);
    if (dot >= 0.25) return 'GET BEHIND THEM';
    return '';
  }

  _findPickpocketTarget() {
    const p = this.player.position;
    let best = null;
    let bestD = Infinity;
    const candidates = [this.cast.ashworth, ...(this.npcManager?.npcs || [])].filter(Boolean);
    for (const n of candidates) {
      if (this.liftBlock(n)) continue;
      const d = p.distanceTo(n.pos);
      if (d < bestD) { best = n; bestD = d; }
    }
    return best;
  }

  _heard(n) {
    const r=this.run;
    return [n.id,phase(r),cover(this.player.role),r.safeCracked,r.hasAshworthKey,r.knowsPartialCombo,r.leadTriggered].join('|');
  }

  _canTalk(n) {
    if (n && n === this.heat?.chase?.n) return false;   // no chatting with the steward chasing you
    return n && n.visible && !n.down && !n.casinoGuest && this.player.currentDeck===n.deck &&
      !this.player.isHiding && !this.player.isSeated && this.run.socialCooldown<=0 &&
      !this.run.talkedIds.has(this._heard(n)) && this.player.position.distanceTo(n.pos)<(n===this.cast.ashworth?3.2:2.65) &&
      (!this.raid?.clear || this.raid.clear(this.player.position,n.pos));
  }

  _findSocialTarget() {
    let nearest=null,dist=Infinity;
    for(const n of this.npcManager?.npcs||[]){
      if(!this._canTalk(n))continue;
      const d=this.player.position.distanceTo(n.pos);
      if(d<dist){dist=d;nearest=n;}
    }
    return nearest;
  }

  _canInteractSafe() {
    return this.player.currentDeck === 'D' && !this.run.safeCracked && !this.run.boxEmpty && !this.boxDrowned && this.player.position.distanceTo(this.strongboxPos) < 2.75;
  }

  _nearBoat() {
    // Boarding used to need you within 1.45 m of one point by the boat's middle. Once the deck lists the
    // slide carries you past that in about 2.5 s, so the prompt vanished before E landed. Now the whole
    // length of the hull counts, from the deck up to 1.8 m out from its side.
    const p=this.player.position;
    if(this.player.currentDeck!=='Boat'||this.player.inLift||this.player.activeStair)return undefined;
    return this.boats.find(b=>{
      if(Math.abs(p.y-b.pos.y)>1.2)return false;
      const h=b.hull;
      if(!h)return p.distanceTo(b.pos)<1.45;
      const [cx,,cz]=h.center,[sx,,sz]=h.size;
      return Math.abs(p.z-cz)<=sz/2+0.4&&Math.abs(p.x-cx)<=sx/2+1.8;
    });
  }

  _canExtract() {
    return !this.boarding && !this.isModalOpen() && !this.player.isHiding && !this.player.isSeated && !!this._nearBoat() && !this._boardBlock();
  }

  _earTricks() { return this.run.safeSlipped ? ['ear'] : ['ear', 'first']; }
  _watchPrompt(w) {
    const crew = w.some(n => ['steward', 'officer', 'guard'].includes(n.role));
    return `<span style="margin-left:10px;color:${w.length ? '#ff8a78' : '#8bffe6'}">${w.length ? w.length + ' watching' + (crew ? ' · crew' : '') : 'Unseen'}</span>`;
  }
  _stylePrompt(n, seen, base) {
    const s = this.style.preview(n, seen, base, base && !this.run.hasAshworthKey ? this._earTricks() : []);
    return s ? `<span style="margin-left:10px;color:#ffd890">${s.rank} +${money(s.pay)}</span>` : '';
  }

  _updateContextPrompt() {
    if (this.isModalOpen() || this.oneGlass.busy || this.player.isHiding || this.player.isSeated) {
      this.dom.actionPrompt.hidden = true;
      return;
    }
    let html = ''; this.whoHtml = '';
    const lock = this.oneGlass.prompt() || this.lockpick.prompt();
    if (lock) {
      html = lock;
    } else if (this._canInteractSafe() && this.lens?.owner() !== 'thing') {
      html = '<kbd>E</kbd><span>Crack Reception Strongbox' + (this.run.hasAshworthKey ? ' (Key Ready)' : '') + '</span>' + this._watchPrompt(this.reception.seen()) + this._stylePrompt(null, this.reception.seen(), this.run.tale.value);
    } else if(this._nearBoat()){
      const b=this._nearBoat(), why=this._boardBlock(), left=boatLeft(b,this.run.clockSec);
      const price=why?0:this._seatPrice(b);
      html=why?'<span>'+why+'</span>':'<kbd>E</kbd><span>Board '+b.name+(price?' · Officer takes '+(price<this._seatAsk()?'all you have, ':'')+money(price):' · Crew, no charge')+' · Bank '+money(this.run.haul-price)+(left!=null&&left<60?' · lowers in '+Math.ceil(left)+'s':'')+'</span>';
    } else {
      // Name the person the wheel will open on, and say who would see it.
      const pp = this.lens ? this.lens.target() : this._findPickpocketTarget();
      if (pp && !this.liftBlock(pp)) {
        const w = this.lens?.observersOf(pp) || [];
        this.whoHtml = this._watchPrompt(w) + this._stylePrompt(pp, w);   // on the card beside them (LitHud.js)
      }
    }
    if (html) {
      this.dom.actionPrompt.innerHTML = html;
      this.dom.actionPrompt.hidden = false;
    } else {
      this.dom.actionPrompt.hidden = true;
    }
  }

  // ---------------------------------------------------------------------------
  // 8. Mini-Game A: Interactive Radial Pickpocket Timing Ring
  // ---------------------------------------------------------------------------
  _openPickpocket(target) {
    this.clearInputs?.();
    document.exitPointerLock?.();
    const isAsh = target === this.cast.ashworth;
    const hasGloves = this.hasGear('quickfingers');
    const outfit = STAGING_OUTFITS.find(o=>o.id===this.player.anim?.currentSpec?.id)||{};
    const vipBonus = outfit.bonus === 'vip' ? 0.14 : 0;

    this.pickpocket.open = true;
    this.pickpocket.target = target;
    this.pickpocket.isAshworth = isAsh;
    this.pickpocket.angle = 0;
    this.pickpocket.speed = (hasGloves ? 1.85 : 2.55) * (isAsh ? 1.05 : 0.92);
    this.pickpocket.sweetWidth = ((hasGloves ? 0.88 : 0.62) + vipBonus) * (this.evening.step.worth(target) ? 0.8 : 1);
    if (this.evening.step.wary(target)) {   // other players, and guests who watch their pockets
      this.pickpocket.speed *= 1.25; this.pickpocket.sweetWidth *= this.skills.has('steady') ? 0.9 : 0.7;
    }
    this.pickpocket.sweetStart = 0.8 + Math.random() * 2.6;
    if (target.remote != null) this.match.pvp.reaching(target);

    this.dom.ppModal.querySelector('.ls-eyebrow').textContent = isAsh && !this.run.safeCracked ? 'Strongbox key' : 'Coat pocket';
    this.dom.ppTitle.textContent = isAsh && !this.run.safeCracked ? this.run.tale.owner : target.name;
    this._drawSweetArc();
    this._updatePickpocketNeedle();
    this.dom.ppModal.hidden = false;
    this.dom.actionPrompt.hidden = true;
    this._hideAllWorldPins();
  }

  _drawSweetArc() {
    const r = 84, cx = 110, cy = 110;
    const a1 = this.pickpocket.sweetStart - Math.PI / 2;
    const a2 = a1 + this.pickpocket.sweetWidth;
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
    this.dom.ppSweetArc.setAttribute('d', `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`);
  }

  _updatePickpocketNeedle() {
    // Who would see it if you pressed now: the same people Heat.js will act on.
    const w = this.lens?.observersOf?.(this.pickpocket.target) || [];
    const crew = w.find(n => ['steward', 'officer', 'guard'].includes(n.role));
    const s = w.length ? 'Watched by ' + (crew || w[0]).name + (w.length > 1 ? ' and ' + (w.length - 1) + ' more' : '') : this.hunter?.n && this.hunter.seen ? 'Somebody has an eye on you · Back off' : 'Nobody is watching';
    if (this.dom.ppWatch.textContent !== s) { this.dom.ppWatch.textContent = s; this.dom.ppWatch.classList.toggle('seen', s !== 'Nobody is watching'); }
    const st = this.style.preview(this.pickpocket.target, w), said = st ? st.rank + ' +' + money(st.pay) + ' · ' + st.rows.map(r => r.name).join(' · ') : 'Seen: no style pay';
    if (this.dom.ppStyle.textContent !== said) this.dom.ppStyle.textContent = said;
    const a = this.pickpocket.angle - Math.PI / 2;
    const x2 = 110 + 88 * Math.cos(a);
    const y2 = 110 + 88 * Math.sin(a);
    this.dom.ppNeedle.setAttribute('x2', x2.toFixed(1));
    this.dom.ppNeedle.setAttribute('y2', y2.toFixed(1));
  }

  _attemptPickpocket() {
    if (!this.pickpocket.open) return;
    const a = this.pickpocket.angle;
    const s = this.pickpocket.sweetStart;
    const e = s + this.pickpocket.sweetWidth;
    const hit = (a >= s && a <= e) || (a + Math.PI * 2 >= s && a + Math.PI * 2 <= e);

    const target = this.pickpocket.target;
    const isAsh = this.pickpocket.isAshworth;
    this._closePickpocket();
    if (target?.remote != null) return this.match.pvp.lifted(target, hit);
    if (this.hunter.lifted(target, hit)) return;   // that was the detective's pocket

    if (hit) {
      this.audio?.playPickpocket?.(true);
      // Anyone with a clear view of the pocket reports it, whether the lift came from K or the wheel.
      const seen = this.lens?.observersOf?.(target) || [];
      if (target) target.picked = true;
      const flair = this.style.theft(isAsh ? 350 : this.evening.step.worth(target), seen, { target });   // graded before anyone reacts
      this.raid?.crime?.(8, seen);
      this.heat.theft(seen);   // crew who saw it give chase; guests shout for one (Heat.js)
      if (isAsh) {
        this.run.hasAshworthKey = true;
        this.run.leadTriggered = true;
        this._awardHaul(350 + flair, '+$350 · '+this.run.tale.short+(this.run.safeCracked?'’s pocket':'’s strongbox key'));
        this.hud?.showToast?.(this.run.safeCracked?'Lifted $350 from '+this.run.tale.short+'. The box is already empty.':'Clean lift · '+this.run.tale.owner+'’s strongbox key and $350');
      } else if (this.jobFor(target)) {
        // A job holder's pocket holds the cabin key. Lifting it blind still works: it reveals the job.
        const job = this.jobFor(target);
        this.run.pickpocketedIds.add(target.id);
        this.interaction.keysHeld.add(job.room);
        job.stage = 'key';
        if (flair) this._awardHaul(flair, `+${money(flair)} · Style`);
        this.audio?.playLeadTriggered?.();
        this.hud?.showToast?.(`Lifted ${job.holderName}'s key · ${cabinName(job.room)} · ${prizeName(job)} inside`);
        this._updateLiveHudText();
      } else if (this.evening.step.lifted(target, flair)) {
        // it was somebody in a story (StepIn.js)
      } else if (target) {
        this.run.pickpocketedIds.add(target.id);
        const cash = 110 + Math.floor(Math.random() * 80);
        this._awardHaul(cash + flair, `+${money(cash)} · Pocket Cash`);
      }
    } else {
      this.run.mistakes++;
      this.style.fumble();
      this.evening.step.fumbled(target);
      this.run.pickpocketCooldown = 3.0;
      this.audio?.playPickpocket?.(false);
      this.heat.theft([target, ...(this.lens?.observersOf?.(target) || [])], 0.6);   // the mark always knows
      this.hud?.showToast?.(`${target?.name || 'Guest'} caught your hand! Get away from here.`);
    }
  }

  _closePickpocket() {
    this.pickpocket.open = false;
    this.dom.ppModal.hidden = true;
  }

  // ---------------------------------------------------------------------------
  // 9. Mini-Game B: Social Engineering / Sweet-Talk 3-Option Banter
  // ---------------------------------------------------------------------------
  _talkInfo(target) {
    const room=this.shipLoader.getRoomAt(target.deck,target.pos.x,target.pos.z);
    const info=dialogue({target,room,ash:target===this.cast.ashworth,run:this.run,
      role:this.player.role,canPay:this.run.haul+this.profile.bank>=50}), t=this.run.tale;
    info.opening=tell(info.opening,t);
    for(const o of info.options){o.line=tell(o.line,t);o.reply=tell(o.reply,t)}
    return info;
  }

  _openSocial(target) {
    if(!target || target.down || this.player.isHiding || this.player.isSeated)return;
    if(this.oneGlass.speakTo(target)||this.evening.step.speakTo(target))return;
    this.clearInputs?.();
    document.exitPointerLock?.();
    const info=this._talkInfo(target), d=this.dom;
    Object.assign(this.social,{open:true,target,isAshworth:target===this.cast.ashworth,info,_options:info.options});
    d.socialTitle.textContent=target.name;
    d.socialModal.querySelector('.ls-eyebrow').textContent=info.where+' · '+info.mask;
    d.socialQuote.textContent='“'+info.opening+'”';
    d.socialRes.hidden=true;
    d.socialOpts.replaceChildren();
    info.options.forEach((o,i)=>{
      const b=document.createElement('button'), line=document.createElement('strong'), tag=document.createElement('small');
      b.className='ls-soc-btn';
      line.textContent='“'+o.line+'”';const k=document.createElement('kbd');k.textContent=i+1;
      tag.textContent=o.tag+(o.cost>this.run.haul?' · $'+(o.cost-this.run.haul)+' from bank':'');
      b.append(k,line,tag);
      b.onclick=()=>{if(this.social.info===info)this._chooseSocialOption(i)};
      d.socialOpts.append(b);
    });
    d.socialModal.hidden=false;
    d.socialModal.querySelector('.ls-social-card').scrollTop=0;
    d.actionPrompt.hidden=d.whisperBar.hidden=true;
    this._hideAllWorldPins();
  }

  _chooseSocialOption(idx) {
    const s=this.social,o=s._options?.[idx],r=this.run,d=this.dom;
    if(!s.open||!o)return;
    if(JSON.stringify(this._talkInfo(s.target))!==JSON.stringify(s.info))return this._openSocial(s.target);
    s._options=null;
    const cash=Math.min(o.cost,r.haul);
    r.spentProfit+=Math.min(cash,this.casinoProfit());
    r.haul-=cash;
    if(o.cost>cash){this.profile.bank-=o.cost-cash;this._saveProfile();}
    this.audio?.playSocialCue?.(o.ok);
    let note='';
    if(o.ok){
      r.talkedIds.add(this._heard(s.target));
      if(o.effect==='dial')r.knowsPartialCombo=true;
      if(o.effect==='key'||o.effect==='dial')r.leadTriggered=true;
      note=o.effect==='dial'?'Reception strongbox · First turn ' + this.run.combo[0]:o.effect==='key'?'D Deck · Lift '+r.tale.short+'’s key from behind (hold E) or try the Reception dial.':'';
      // Any good conversation on D Deck also lets slip one job you don't know yet.
      const tip = (s.target?.deck === 'D' || r.clockSec >= BOATS_OPEN) && r.jobs.find(j => j.stage === 'unknown' && j.holder !== s.target);
      if (tip) { this.revealJob(tip); note = (note ? note + ' · ' : '') + 'Rumour · ' + rumour(tip); }
    }else{
      r.mistakes++;r.socialCooldown=4;
      if(this.npcManager)this.npcManager.suspicion=Math.min(100,(this.npcManager.suspicion||0)+18);
      note='Suspicion rose. Step away.';
    }
    d.socialOpts.replaceChildren();
    d.socialQuote.textContent='You · “'+o.line+'”';
    d.socialRes.hidden=false;
    d.socialRes.className='ls-social-res '+(o.ok?'ok':'fail');
    d.socialRes.textContent='“'+o.reply+'”';
    if(note){const n=document.createElement('small');n.textContent=note+(o.cost?' · −$50':'');d.socialRes.append(n);}
    this._updateLiveHudText();
  }

  _closeSocial() {
    if (this.mode !== 'live') this.oneGlass?.shut();
    this.social._options=null;
    this.social.open = false;
    this.dom.socialModal.hidden = true;
  }

  // ---------------------------------------------------------------------------
  // 10. Mini-Game C: Interactive 3-Tumbler Rotary Safe Dial
  // ---------------------------------------------------------------------------
  _openSafe() {
    const jam = Math.min(SAFE_JAM_SEC, Math.ceil(this.run.safeJamUntil - this.run.clockSec - 0.01));
    if (jam > 0) {
      this.hud?.showToast?.(`The dial is jammed. It frees up in ${jam}s.` + (this.run.hasAshworthKey ? '' : ' Or find ' + this.run.tale.short + '’s key.'));
      return;
    }
    if (this.reception.refuses()) return;
    this._placeSafeHints();
    this.clearInputs?.();
    document.exitPointerLock?.();
    this.safe.open = true;
    this.safe.dial = 0;
    this.safe.tumblerIdx = this.run.safeSet;
    this.safe.locked = [0, 1, 2].map((i) => i < this.run.safeSet);
    this.safe.lastTickDial = -1;
    this.dom.btnSafeUseKey.hidden = !this.run.hasAshworthKey;
    this._updateSafeVisuals(false);
    this.dom.safeModal.hidden = false;
    this.dom.actionPrompt.hidden = true;
    this._hideAllWorldPins();
  }

  _safeTolerance() {
    const base = this.hasGear('stethoscope') ? 3 : 2;
    return base;
  }

  _isDialOnSweetSpot() {
    const target = this.run.combo[this.safe.tumblerIdx];
    const diff = Math.min(Math.abs(this.safe.dial - target), 60 - Math.abs(this.safe.dial - target));
    return diff <= this._safeTolerance();
  }

  _rotateSafe(step) {
    if (!this.safe.open) return;
    this.safe.dial = ((this.safe.dial + step) % 60 + 60) % 60;
    this._updateSafeVisuals(true);
  }

  _updateSafeVisuals(playAudio) {
    const deg = -(this.safe.dial / 60) * 360;
    this.dom.safeWheel.setAttribute('transform', `rotate(${deg.toFixed(1)} 120 120)`);
    this.dom.safeReadout.textContent = String(this.safe.dial).padStart(2, '0');

    const onSweet = this._isDialOnSweetSpot();
    // The bright gold glow is the Brass Stethoscope's edge. Without it you feel for the number:
    // a heavier clunk and a small shudder of the readout.
    this.dom.safeReadout.classList.toggle('sweet', onSweet && this.hasGear('stethoscope'));

    if (playAudio && this.safe.dial !== this.safe.lastTickDial) {
      this.safe.lastTickDial = this.safe.dial;
      this.audio?.playDialTick?.(onSweet);
      if (onSweet) this.dom.safeReadout.animate?.(
        [{ transform: 'translateX(0)' }, { transform: 'translateX(-2px)' }, { transform: 'translateX(2px)' }, { transform: 'translateX(0)' }],
        { duration: 140 });
    }

    // Show known combo hints on wheel
    for (let i = 0; i < 3; i++) {
      const dot = document.getElementById('lsSafeHint' + i);
      if (dot) {
        const show = i === 0 && this.run.knowsPartialCombo;
        dot.style.display = show ? 'block' : 'none';
      }
    }

    // Update tumbler badges
    this.dom.tumblers.querySelectorAll('.ls-tumb').forEach((el, idx) => {
      el.classList.toggle('locked', this.safe.locked[idx]);
      el.classList.toggle('active', idx === this.safe.tumblerIdx && !this.safe.locked[idx]);
    });

    if (!this.dom.btnSafeUseKey.hidden) this.dom.safeTip.textContent = 'You have the key. Press E, and never mind the dial.';
    else if (this.run.knowsPartialCombo && this.safe.tumblerIdx === 0) {
      this.dom.safeTip.textContent = 'The first number is ' + this.run.combo[0] + '. Turn to it with A and D.';
    } else {
      const slips = this.run.safeSlips;
      this.dom.safeTip.textContent = 'Turn it slowly with A and D. Listen for the heavier clunk.' +
        (slips ? ` Slips: ${slips} of ${SAFE_SLIPS_TO_JAM}.` : '');
    }
  }

  _attemptSafeTumbler() {
    if (!this.safe.open) return;
    if (this._isDialOnSweetSpot()) {
      this.safe.locked[this.safe.tumblerIdx] = true;
      this.audio?.playTumblerLock?.();
      this.run.safeSet = ++this.safe.tumblerIdx;
      if (this.safe.tumblerIdx >= 3) {
        this._completeSafeCrack('Strongbox cracked by hand!');
      } else {
        this._updateSafeVisuals(false);
      }
    } else {
      // A wrong drop is loud and costs you: every tumbler falls back out.
      this.audio?.playPickpocket?.(false);
      this.run.safeSlips++; this.run.safeSlipped = true;
      this.run.mistakes++;
      if (this.npcManager) this.npcManager.suspicion = Math.min(100, (this.npcManager.suspicion || 0) + 15);
      this.run.safeSet = this.safe.tumblerIdx = 0;
      this.safe.locked = [false, false, false];
      const heard = this.reception.slip();
      if (this.run.safeSlips >= SAFE_SLIPS_TO_JAM) {
        this.run.safeSlips = 0;
        this.run.safeJamUntil = this.run.clockSec + SAFE_JAM_SEC;
        this._closeSafe();
        this.hud?.showToast?.(`The dial jams with a loud clack. It frees up in ${SAFE_JAM_SEC}s.` + (this.run.hasAshworthKey ? '' : ' Or find ' + this.run.tale.short + '’s key.'));
        return;
      }
      this._updateSafeVisuals(false);
      this.dom.safeTip.textContent = `Pin slipped · All tumblers dropped back · ${SAFE_SLIPS_TO_JAM - this.run.safeSlips} more slip${SAFE_SLIPS_TO_JAM - this.run.safeSlips === 1 ? '' : 's'} and it jams` + (heard ? ' · Somebody heard that' : '');
    }
  }

  _openSafeWithKey() {
    if (!this.safe.open || !this.run.hasAshworthKey) return;
    this._completeSafeCrack('Unlocked with ' + this.run.tale.owner + '’s brass key!', true);
  }

  _completeSafeCrack(msg, key = false) {
    if(this.mode!=='live'||this.run.safeCracked||!this.safe.open)return;
    this.run.safeCracked = true;
    if (!this.profile.unlockedTrophies.includes('TROPHY_GOLD_SAFE')) {
      this.profile.unlockedTrophies.push('TROPHY_GOLD_SAFE');
      this._saveProfile();
    }
    this._closeSafe();
    if (this.strongboxLid) this.strongboxLid.rotation.x = -1.15;
    this.audio?.playSafeOpen?.();
    const seen = this.reception.seen();
    const box = this.run.tale.value;
    this._awardHaul(box + this.style.theft(box, seen, { extra: key ? [] : this._earTricks() }), '+' + money(box) + ' · ' + boxLine(this.run.tale).split(' · ')[0] + ' and cash');
    this.heat.theft(seen);
    this.hud?.showToast?.(`${msg} ${boxLine(this.run.tale)} and $200 in bills — ` + (this.run.clockSec < BOATS_OPEN ? 'Lifeboats open at 12:05 AM.' : 'Get to a lifeboat on Boat Deck!'));
    this.audio?.playDiscoverySting?.('medium');
  }

  _closeSafe() {
    this.safe.open = false;
    this.safe.dragging = false;
    this.dom.safeModal.hidden = true;
  }

  // ---------------------------------------------------------------------------
  // 11. Haul, Extraction & Freedom Debt Payout
  // ---------------------------------------------------------------------------
  collectRoomLoot(marker, lead) {
    // Underworld room loot, cabin desk jewels and caches all land here (or via lootValue).
    // lootValue uses the authored marker value first, then Codex fallbacks ($2,400 vault / $350 cache),
    // and adds an accepted club job bonus once. Awarded exactly once per pickup.
    const val = this.lootValue(marker, lead); this.goals.tally.take(marker);
    const label = marker?.label || 'Valuable Loot';
    // Taking something in view of others raises heat.
    const seen = this.heat.witnesses(5), flair = this.style.theft(val, seen, { low: 0 });
    this.heat.theft(seen);
    if (marker?.job && marker.job.stage !== 'done') {
      marker.job.stage = 'done';
      setTimeout(() => this.hud?.showToast?.('Job done · ' + prizeName(marker.job) + ' · $' + marker.job.value.toLocaleString('en-US')), 1400);
      setTimeout(() => this._updateLiveHudText(), 0);
    }
    const msg = `+${money(val)} · ${label}` + (lead ? ` including $${lead.bonus} job bonus` : '');
    this._awardHaul(val + flair, msg);
    if (this.audio?.playPickpocketSuccess) this.audio.playPickpocketSuccess();
    else this.audio?.playCluePing?.();
    return { ok: true, amount: val, message: msg };
  }

  lootValue(marker,lead){
    return (marker.value??(marker.room==='Lower.vault'?2400:GENERIC_CACHE))+(lead?.bonus||0);
  }

  casinoProfit(){
    return Math.max(0,this.run.casinoNet-this.run.spentProfit);
  }

  settleCasino(delta){
    if(this.mode!=='live'||!Number.isFinite(delta)||!delta)return;
    const prior=this.casinoProfit();
    this.run.casinoNet+=delta;
    const change=this.casinoProfit()-prior;
    if(change)this._awardHaul(change,(change>0?'+':'−')+money(Math.abs(change))+' · Casino profit');
  }

  _awardHaul(amount, popText) {
    if(this.mode!=='live'||!Number.isFinite(amount))return;
    this.run.haul = Math.max(0,this.run.haul+amount); if (this.match?.on) this.match.world.won += amount;
    this.dom.haulVal.textContent = money(this.run.haul);
    this.dom.haulPop.textContent = popText;
    this.dom.haulPop.hidden = false;
    this.dom.haulPop.classList.remove('pop');
    void this.dom.haulPop.offsetWidth;
    this.dom.haulPop.classList.add('pop');
    clearTimeout(this._popTimer);
    this._popTimer = setTimeout(() => { this.dom.haulPop.hidden = true; }, 2600);
  }

  triggerExtract() {
    if(this.mode!=='live')return;
    if(this.run.clockSec>=360)return this._finishVoyage(false);
    if(!this._canExtract())return;
    const boat=this._nearBoat();
    const hull=this.shipLoader.data.colliders.find(c=>c.id==='col.'+boat.name);
    if(!hull)return;
    this.clearInputs?.();
    const price=this._seatPrice(boat);this.run.haul-=price;this.run.bribe=price;
    this.boarding={boat,from:this.player.position.clone(),seat:new THREE.Vector3(...hull.center),elapsed:0};
    if(this.match?.on){const [dx,dz]=this.match.pvp.seatAt(boat.name);this.boarding.seat.x+=dx;this.boarding.seat.z+=dz;this.match.net.ev('p.seat',{b:boat.name});}
    this._boatCover(hull.center);
    this.player.velocity.set(0,0,0);
    this._hideAllWorldPins();
    this.dom.actionPrompt.hidden=true;
    this.dom.leadChip.textContent='Boarding '+boat.name+(price?' · paid the officer '+money(price):'')+'…';
  }

  // Take the canvas (kit shape 43) off the boat you climb into; no argument puts it back.
  _boatCover(at) {
    const c=this._coverOff;
    if(c){c.mesh.setMatrixAt(c.i,c.m);c.mesh.instanceMatrix.needsUpdate=true;this._coverOff=null;}
    if(!at)return;
    const s=this.shipLoader,m=new THREE.Matrix4();
    for(const mesh of s.loadedChunks.get('Boat.main')?.children||[]){
      if(!mesh.isInstancedMesh||mesh.geometry!==s.shape(43))continue;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,m);
        if(Math.abs(m.elements[12]-at[0])>.3||Math.abs(m.elements[14]-at[2])>.3)continue;
        this._coverOff={mesh,i,m:m.clone()};
        mesh.setMatrixAt(i,new THREE.Matrix4().makeScale(0,0,0));mesh.instanceMatrix.needsUpdate=true;return;
      }
    }
  }

  _board(dt) {
    const b=this.boarding,p=this.player;
    b.elapsed+=dt;
    const u=Math.min(1,b.elapsed/1.45), t=u*u*(3-2*u);
    p.position.lerpVectors(b.from,b.seat,t);
    p.position.y+=Math.sin(Math.PI*u)*.88;
    p.modelSlot.rotation.y=p.facing=Math.PI/2;
    if(u<1||!p.anim.bt29)p.anim.update(Math.min(.05,dt),u<1?1.7:0,false,false,0);
    if(u===1){
      p.modelSlot.rotation.y=p.facing=-Math.PI/2;
      // Build 29 characters sit on the thwart with the seated rest clip at the measured height.
      b.hip??=this.npcManager?._seatHip?.({pos:p.position});
      if(!p.anim.seatBT29?.(Math.min(.05,dt),'SitRest',b.hip))sit(p.anim.model,0,1);
      p.isSeated=true;
    }
    this.tpCam.update(Math.min(.05,dt),p,{});
    if(b.elapsed>=1.95)this._finishVoyage(true);
  }

  // A steward got hold of you (Heat.js). The voyage ends here and the haul is confiscated.
  _caught(by, opts = {}) {
    if (this.mode !== 'live' || this.run.outcome) return;
    if (this.match?.on && this.match.pvp.fallen(by, opts)) return;   // in a match you come back (Rivals.js)
    const r = this.run, d = this.dom;
    this.heat.reset();if(this.raid)this.raid.wardrobes=()=>this.hiding.doors();this.hiding.reset();
    r.outcome = 'caught';
    this.hunter.stop();
    this.tools.ui.hidden = true;
    this.boarding = null;
    this.mode = 'payout';
    this.clearInputs?.();
    document.exitPointerLock?.();
    this._closeSocial(); this._closeSafe(); this._closePickpocket();
    this.lens?.cancel?.();
    this.hud?.setLiftSelectorOpen?.(false);
    club.resetLiving(null);
    this._hideAllWorldPins();
    d.actionPrompt.hidden = d.liveHud.hidden = d.haulPop.hidden = true;
    this.interaction.reticle.visible = false;
    const carried = r.haul + (r.confiscated || 0);
    r.carried = carried; r.banked = 0; r.haul = 0;
    this.goals.finish('caught');
    this._payStyle(false);
    this.profile.runs++;
    this._saveProfile();
    d.payoutModal.querySelector('.ls-eyebrow').textContent = (opts.eyebrow || 'Caught') + ' · ' + this.dom.clockVal.textContent.split(' · ')[0];
    d.payoutModal.querySelector('.ls-payout-title').textContent = opts.title || ('Caught by ' + by);
    d.payHaul.previousElementSibling.textContent = opts.killed != null ? 'Left on your body' : 'Haul confiscated';
    d.payHaul.textContent = money(carried);
    d.payBonus.previousElementSibling.textContent = 'Escape bonus';
    d.payBonus.textContent = '$0';
    d.payTotal.textContent = money(0);
    d.payBank.textContent = this._debtText();
    d.payFill.style.width = this._debtPct();
    d.btnReturnStaging.textContent = this.match?.on ? 'Back to the lobby' : 'Back to the menu';
    this.audio?.playLocked?.();
    d.payoutModal.hidden = false;
    this.match?.on && this.match.pvp.finish(opts.killed != null ? 'killed' : 'caught', 0);
  }

  // Load the sinking scene (LastWatch) once. Started at 12:30 in play; _finishVoyage also calls it,
  // because the clock runs on wall time: a tab hidden for a minute can jump it from before 12:30
  // straight to the end in one frame, and the ending used to crash on a missing seaReady.
  _prepareSea(){
    if(this.seaReady)return this.seaReady;
    this.seaReady=Promise.all([import('./LastWatch.js?v=20261223-wheel1'),this.shipLoader.prepare(['Boat','A']),this.shipLoader.loadChunk('ship.fore'),this.shipLoader.loadChunk('ship.aft')])
      .then(([m])=>this.sea=m.createSea(this));
    return this.seaReady;
  }

  _finishVoyage(escaped) {
    if(this.mode!=='live'||this.run.outcome)return;
    const r=this.run,d=this.dom;
    if(escaped&&(!this.boarding||!this.player.isSeated||this.player.position.distanceTo(this.boarding.seat)>.01))return;
    this.heat.reset();if(this.raid)this.raid.wardrobes=()=>this.hiding.doors();this.hiding.reset();
    r.exit=escaped?this.boarding.boat.name:null;
    this.hunter.stop();
    this.tools.ui.hidden = true;
    this.boarding=null;
    r.outcome=escaped?'escaped':'sunk';
    this.mode='payout';
    this.clearInputs?.();
    document.exitPointerLock?.();
    this._closeSocial();this._closeSafe();this._closePickpocket();
    this.hud?.setLiftSelectorOpen?.(false);
    club.resetLiving(null);
    this._hideAllWorldPins();
    d.actionPrompt.hidden=d.liveHud.hidden=d.haulPop.hidden=true;
    this.interaction.reticle.visible=false;
    const carried=r.haul,taken=escaped?0:r.confiscated||0;   // taken: what the crew took off you when you were locked up
    const bonus=escaped&&r.mistakes===0&&carried>0?300:0;
    r.carried=carried;
    const total=(escaped?carried+bonus:0)+this.goals.finish(escaped?'escaped':'sunk');
    r.banked=total;
    this._payStyle(escaped);
    if(!escaped)r.haul=0;
    this.profile.bank+=total;
    if(escaped)this.profile.bestHaul=Math.max(this.profile.bestHaul,carried);
    this.profile.runs++;
    const tr = this.profile.unlockedTrophies;
    const grantTrophy = (id) => { if (!tr.includes(id)) tr.push(id); };
    grantTrophy('TROPHY_GENTLEMAN_BUST');
    if (escaped && carried >= 2000) grantTrophy('TROPHY_WANTED_PLAQUE');
    if (escaped && r.clockSec >= 300) grantTrophy('TROPHY_CHRONO_HOURGLASS');   // escaped during LAST BOATS
    if (this.profile.bank >= FREEDOM_GOAL / 2) grantTrophy('TROPHY_SILVER_SKULL');
    if (r.casinoNet > 0) grantTrophy('TROPHY_ACE_CARD');
    this._saveProfile();
    d.payoutModal.querySelector('.ls-eyebrow').textContent=escaped?'Voyage complete':clockAt(r.clockSec)+' · Voyage ended';
    d.payoutModal.querySelector('.ls-payout-title').textContent=escaped?'Escaped · '+r.exit:'Titanic sank';
    d.payHaul.previousElementSibling.textContent=escaped?'Haul carried out'+(r.bribe?' · after a '+money(r.bribe)+' seat':'')+(r.torn?' · '+money(r.torn)+' torn away':'')+(r.unmasked?' · '+r.unmasked+(r.unmasked>1?' detectives':' detective')+' found out':''):taken?'Haul lost · '+money(taken)+' confiscated':'Haul lost aboard';
    d.payHaul.textContent=money(carried+taken);
    d.payBonus.textContent=bonus?'+'+money(bonus):'$0';
    d.payTotal.textContent=money(total);
    d.payBank.textContent=this._debtText();
    d.payFill.style.width=this._debtPct();
    const pay=escaped&&this._canPayDebt();   // you are already in the lifeboat: the ending carries on from here
    d.btnPayDebt2.hidden=!pay;d.btnPayDebt2.textContent='Pay the debt · '+money(this.profile.freedomGoal);
    d.btnReturnStaging.className=pay?'ls-ghost-btn':'ls-primary-btn';
    d.btnReturnStaging.textContent=pay?'Not yet, back to the menu':'Back to the menu';
    if(this.match?.on){      // the others are still aboard: straight to the count, and the ship goes on behind it
      d.btnPayDebt2.hidden=true;d.btnReturnStaging.className='ls-primary-btn';d.btnReturnStaging.textContent='Back to the lobby';d.payoutModal.hidden=false;
      this.audio?.[escaped?'playSafeOpen':'playLocked']?.();this.match.pvp.finish(escaped?'escaped':'sunk',total,r.exit);return;
    }
    if(escaped){
      // First you get away (Escape.js), then the count.
      const show=()=>{this.mode='payout';this._hideAllWorldPins();d.payoutModal.classList.add('escaped');d.payoutModal.hidden=false;this.audio?.playSafeOpen?.();d[pay?'btnPayDebt2':'btnReturnStaging'].focus()};
      const others=(this.boats||[]).some(b=>b.name!==r.exit&&LAUNCH[b.name]&&boatLeft(b,r.clockSec)===0);
      const line=carried>0?'You have '+money(carried)+' inside your coat. Nobody in the boat is looking at you.':'Empty pockets. But you are in a boat, and she is not going to need the room.';
      this.mode='foundering';
      this._prepareSea().then(sea=>{for(const b of this.muster?.boats||[])for(const n of b.aboard)n.rode=b.name;this.muster?.handOver();sea.away(r.clockSec,r.exit,others,line,show)}).catch(err=>{console.error(err);document.getElementById('seaHud')?.remove();show()});
      return;
    }
    this.audio?.playLocked?.();
    d.payBonus.previousElementSibling.textContent='Escape bonus';
    const finish=(result,title)=>{
      this.mode='payout';r.survival=result;
      d.payoutModal.querySelector('.ls-payout-title').textContent=title;
      d.payoutModal.hidden=false;
    };
    // The crossing is settled already. Survival never restores lost loot.
    this.mode='foundering';
    if(this.player.isHiding)this.player.setHiding(false);
    this.tpCam.hideView=undefined;document.getElementById('peekShade').hidden=true;
    this.muster?.handOver();
    this._prepareSea().then(sea=>sea.begin(finish,money(carried+taken),r.clockSec))
      .catch(err=>{console.error(err);document.getElementById('lastWatch')?.remove();finish('sunk','Titanic sank')});
  }

  _payStyle(kept) {
    const s = this.style.summary(), d = this.dom.payStyle;
    this.style.stop();
    d.previousElementSibling.textContent = 'Style · ' + s.title + (s.line ? ' · ' + s.line : '');
    d.textContent = s.paid ? money(s.paid) + (kept ? ' earned' : ' lost') : '$0';
  }

  _updateLiveHudText() {
    if (this.run?.jobs) this._renderJobs();
    // Clock: 11:40 PM + (clockSec / 6) minutes -> 18 real minutes (CLOCK_RATE) = 60 voyage minutes (11:40 PM -> 12:40 AM)
    const mins = Math.floor(this.run.clockSec / 6);
    const totalMin = 23 * 60 + 40 + mins;
    const h24 = Math.floor(totalMin / 60) % 24;
    const m = totalMin % 60;
    const h12 = h24 === 0 ? 12 : (h24 > 12 ? h24 - 12 : h24);
    const ampm = h24 >= 12 ? 'PM' : 'AM';
    const ph = this.phase;
    this.dom.clockVal.textContent = `${h12}:${String(m).padStart(2, '0')} ${ampm}` + (ph.id === 'calm' ? '' : ' · ' + ph.name);
    this.dom.clockPill.classList.toggle('danger', this.run.icebergHit);
    this.dom.haulVal.textContent = money(this.run.haul);

    const run=this._escapeLine();
    this.dom.leadChip.classList.toggle('danger',!!run);
    if(run){
      this.dom.leadChip.textContent=run;
    } else if(this.player.currentDeck==='Boat'){
      this.dom.leadChip.textContent=this.run.clockSec<BOATS_OPEN?'Boat Deck · Lifeboats lashed until 12:05 AM. Seats from '+money(this._seatAsk(BOATS_OPEN))+', dearer the longer you wait.':(this.player.currentRoom?.kind==='hall'?'Out by the starboard door · ':'')+this._boatsChip();
    } else if(this.run.haul>0 && this.run.icebergHit && !this.run.hasAshworthKey) {
      this.dom.leadChip.textContent='Boat Deck · Starboard lifeboats [E] · Bank '+money(this.run.haul);
    } else if (this.run.safeCracked) {
      this.dom.leadChip.textContent = 'Go up to Boat Deck · Board a starboard lifeboat [E].';
    } else if (this.run.leadTriggered && !this.boxDrowned) {
      const keyTag=this.run.hasAshworthKey?'Open with key [E] or climb to Boat Deck':'Lift ' + this.run.tale.short + '’s key (hold E) or crack the dial';
      this.dom.leadChip.textContent='D · Reception box · '+keyTag+(this.run.knowsPartialCombo&&!this.run.hasAshworthKey?' · First ' + this.run.combo[0]:'');
    } else if (!this.run.icebergHit && this.run.jobs?.some(j => j.stage === 'known' || j.stage === 'key')) {
      const j = this.run.jobs.find(j => j.stage === 'key') || this.run.jobs.find(j => j.stage === 'known');
      this.dom.leadChip.textContent = j.stage === 'key' ? cabinName(j.room).replace(/^./, c => c.toUpperCase()) + ' · Use the key and take ' + prizeName(j) : 'Lift ' + j.holderName + '’s key (hold E) · ' + cabinName(j.room);
    } else {
      this.dom.leadChip.textContent = this.run.icebergHit?'Boat Deck, starboard · ' + this._boatsChip():'D Deck · Listen by the gold marker or talk to guests (E) to find a score.';
    }
  }

  _projectToScreen(worldPos, yOffset = 1.9) {
    this._tmpVec.set(worldPos.x, worldPos.y + yOffset, worldPos.z);
    this._tmpVec.project(this.camera);
    if (this._tmpVec.z > 1) return null;
    const x = (this._tmpVec.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-this._tmpVec.y * 0.5 + 0.5) * window.innerHeight;
    if (x < 30 || x > window.innerWidth - 30 || y < 50 || y > window.innerHeight - 40) return null;
    return { x, y };
  }

  _placePin(el, worldPos, yOffset, show,deck='D') {
    if (!show || this.player.currentDeck !== deck || this.isModalOpen()) {
      el.hidden = true;
      return;
    }
    const pt = this._projectToScreen(worldPos, yOffset);
    if (!pt) { el.hidden = true; return; }
    // Whole on the screen, and beside the card in the corner instead of over it (LitHud.js says where that is).
    const card = this.cardBox, wide = 26 + (el.querySelector('.ls-pin-label')?.textContent.length || 0) * 3.6; pt.x = Math.max(wide, Math.min(innerWidth - wide, pt.x));
    const deal = this.dealBox; if (deal && pt.x - wide < deal.right && pt.y - 44 < deal.bottom) { if (pt.y > deal.bottom - 60) pt.y = deal.bottom + 52; else pt.x = deal.right + wide + 6; }   // never over the picture of your target
    if (card && pt.y < card.bottom + 44 && pt.x + wide > card.left) pt.x = card.left - wide;
    if (this.fists?.ring.on) pt.y = Math.max(pt.y, this.fists.company.top);   // the camera is close in a fight: what they are about to do must not slip off the top
    el.style.left = `${pt.x.toFixed(1)}px`;
    el.style.top = `${pt.y.toFixed(1)}px`;
    el.hidden = false;
  }

  _hideAllWorldPins() {
    if (this.mode !== 'live') this.mingle?._tip('');
    this.dom.pinWhisper.hidden = true;
    this.dom.pinAshworth.hidden = true;
    this.dom.pinSafe.hidden = true;
    this.dom.pinExtract.hidden = true;
    for (const el of this._jobPins || []) el.hidden = true;
    if (this.heat) this.heat.pin.hidden = true;
    for(const b of this.boats||[]){b.pin.hidden=true;b.ring.visible=false;}
    this.dom.whisperBar.hidden = true;
  }

  _updateWorldPins() {
    this._updateJobPins();
    const p = this.player.position;
    // 1. Overhear whisper pin (visible within 11m before lead triggered)
    for(const b of this.boats){
      b.ring.visible=this.player.currentDeck==='Boat';b.ring.material.opacity=.73;
      const left=boatLeft(b,this.run.clockSec), lbl=b.pin.querySelector('.ls-pin-label');
      const txt=this.run.clockSec<BOATS_OPEN?b.name+' · lashed until '+clockAt(BOATS_OPEN):left===0?b.name+' · lowered away':b.name+(left!=null?' · '+Math.ceil(left)+'s':'');
      if(lbl.textContent!==txt)lbl.textContent=txt;
      b.ring.visible=b.ring.visible&&left!==0&&this.run.clockSec>=BOATS_OPEN;
      this._placePin(b.pin,b.pos,1.65,this._nearBoat()!==b,'Boat');
    }
    const dWhisper = p.distanceTo(this.gossipMidPos);
    this._placePin(this.dom.pinWhisper, this.gossipMidPos, 2.15, !this._heardPair() && dWhisper < 26 && !this._gossipGone());
    if (this.dom.pinWhisperLabel) this.dom.pinWhisperLabel.textContent = 'EAVESDROP · Chatting Guests · ' + dWhisper.toFixed(1) + ' m';
    this.dom.pinAshworthLabel.textContent=this.run.tale.owner+' · '+(this.reception.mood()||'Lift from behind');
    this.dom.pinSafeLabel.textContent='Reception Strongbox · '+(this.reception.atDesk?'Steward on watch':'Nobody at the desk');
    this.dom.pinWhisper.classList.toggle('near', dWhisper <= 4.5);

    // 2. Lord Ashworth marker (after lead triggered, until key & combo both done)
    if (this.cast.ashworth) {
      const showAsh = this.run.leadTriggered && !this.run.safeCracked && !this.run.hasAshworthKey;
      this._placePin(this.dom.pinAshworth, this.cast.ashworth.pos, 2.05, showAsh && !this.boxDrowned, this.cast.ashworth.deck);
    }

    // 3. Strongbox marker (after lead triggered, until cracked)
    this._placePin(this.dom.pinSafe, this.strongboxPos, 1.65, this.run.leadTriggered && !this.run.safeCracked && !this.boxDrowned && !this._canInteractSafe());

  }

  // ---------------------------------------------------------------------------
  // 13. Clean Debug / Verification API
  // ---------------------------------------------------------------------------
  getDebugAPI() {
    return {
      heat: () => ({ value: this.heat.value, chaser: this.heat.chase?.n.name || null, lost: this.heat.chase?.lost || 0, grab: this.heat.chase?.grab || 0, at: this.heat.chase ? [+this.heat.chase.n.pos.x.toFixed(2), +this.heat.chase.n.pos.z.toFixed(2)] : null, route: this.heat.chase?.route.length ?? null, outcome: this.run.outcome || null }),
      addHeat: (v) => this.heat.add(v),
      setClock: (sec) => { this.run.clockSec = sec; },
      phase: () => ({ id: this.phase.id, block: this._boardBlock(), nearBoat: this._nearBoat()?.name || null, prompt: this.dom.actionPrompt.textContent, chip: this.dom.leadChip.textContent, clock: this.dom.clockVal.textContent, banner: this.dom.phaseBanner.hidden ? null : this.dom.phaseBanner.textContent }),
      reception: () => this.reception.state(),
      glass: () => this.oneGlass.state(),
      evening: () => this.evening.state(), _evening: this.evening,
      witnesses: () => this.heat.witnesses().map(n => n.name),
      getState: () => ({
        mode: this.mode,
        activeRigId: this.activeRigId,
        sea:this.sea?.status(),profile: { ...this.profile },
        run: {
          clockSec: Number(this.run.clockSec.toFixed(2)), survival:this.run.survival,outcome:this.run.outcome,casinoNet:this.run.casinoNet,banked:this.run.banked,carried:this.run.carried,
          icebergHit: this.run.icebergHit,
          haul: this.run.haul,
          leadTriggered: this.run.leadTriggered,
          overhearProgress: Number(this.run.overhearProgress.toFixed(2)),
          hasAshworthKey: this.run.hasAshworthKey,
          knowsPartialCombo: this.run.knowsPartialCombo,
          knowsFullCombo: this.run.knowsFullCombo,
          safeCracked: this.run.safeCracked,
        },
        modals: {
          pickpocket: this.pickpocket.open,
          social: this.social.open,
          safe: this.safe.open,
        },
      }),
      selectOutfit: (id) => {
        const o = STAGING_OUTFITS.find((x) => x.id === id);
        return o ? this._selectOrBuyOutfit(o) : null;
      },
      stepAboard: () => this.stepAboard(),
      finishTransition: () => { this._transT = 1; this.mode = 'live'; },
      completeOverhear: () => this.completeOverhear(),
      openPickpocketAshworth: () => this.cast.ashworth && this._openPickpocket(this.cast.ashworth),
      forcePickpocketHit: () => {
        this.pickpocket.angle = this.pickpocket.sweetStart + this.pickpocket.sweetWidth * 0.5;
        this._updatePickpocketNeedle();
        this._attemptPickpocket();
      },
      openSocialAshworth: () => this.cast.ashworth && this._openSocial(this.cast.ashworth),
      openSafe: () => this._openSafe(),
      setSafeDial: (n) => { this.safe.dial = ((n % 60) + 60) % 60; this._updateSafeVisuals(true); },
      dropSafeTumbler: () => this._attemptSafeTumbler(),
      triggerExtract: () => this.triggerExtract(),
      returnToStaging: () => this.returnToStaging(),
      setHideoutFocus: (tab) => this._setHideoutTab(tab),
      selectWeapon: (id) => {
        const w = HIDEOUT_WEAPONS.find((x) => x.id === id);
        if (w) this._selectOrBuyWeapon(w);
      },
      positions: {
        gossipMid: this.gossipMidPos.toArray(),
        strongbox: this.strongboxPos.toArray(),
        lifeboats: this.boats.map(b=>b.pos.toArray()),
        ashworth: () => this.cast.ashworth ? this.cast.ashworth.pos.toArray() : null,
      },
    };
  }
}
