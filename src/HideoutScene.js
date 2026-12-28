import { THREE, loadGLB } from './three.js?v=20261223-wheel1';

const V11_BASE = './assets/props/v1.1.0/hideout-weapons-trophies/';
export const HIDEOUT_Y = 120;

export const HIDEOUT_WEAPONS = [
  { id: 'WEAPON_LEATHER_SAP', file: 'weapon_leather_sap.glb', tier: 1, label: 'T1 Leather Sap', cost: 0, desc: 'Silent leather blackjack for close-quarters takedowns.' },
  { id: 'WEAPON_BRASS_KNUCKLES', file: 'weapon_brass_knuckles.glb', tier: 1, label: 'T1 Brass Knuckles', cost: 400, desc: 'Cast-brass knuckles. Fast stun, zero coat bulk.' },
  { id: 'WEAPON_DERRINGER', file: 'weapon_derringer.glb', tier: 1, label: 'T1 Pocket Derringer', cost: 0, desc: 'Two-shot pocket derringer. Conceals in any dinner jacket.' },
  { id: 'WEAPON_SNUB_REVOLVER', file: 'weapon_snub_revolver.glb', tier: 2, label: 'T2 Snub-Nose .38', cost: 1600, desc: 'Compact .38 revolver. Reliable stopping power.' },
  { id: 'WEAPON_POCKET_PISTOL', file: 'weapon_pocket_pistol.glb', tier: 2, label: 'T2 Pocket Automatic', cost: 2100, desc: 'Slim 1912 automatic pistol. Quick draw under pressure.' },
  { id: 'WEAPON_CANE_SWORD', file: 'weapon_cane_sword.glb', tier: 2, label: 'T2 Concealed Cane Sword', cost: 2400, desc: 'First-class walking cane concealing a forged steel blade.' },
  { id: 'WEAPON_SUPPRESSED_PISTOL', file: 'weapon_suppressed_pistol.glb', tier: 3, label: 'T3 Suppressed Pistol', cost: 3500, desc: 'Engraved suppressed pistol. Whisper-quiet precision.' },
  { id: 'WEAPON_FILIGREE_REVOLVER', file: 'weapon_filigree_revolver.glb', tier: 3, label: 'T3 Pearl-Handle Revolver', cost: 4200, desc: 'Filigree pearl-grip revolver. High-roller deterrent.' },
  { id: 'WEAPON_CHRONO_STUN', file: 'weapon_chrono_stun.glb', tier: 3, label: 'T3 Chrono-Stun Torch', cost: 5000, desc: '2074 disguised chrono-stun torch. Non-lethal future tech.' },
  { id: 'WEAPON_SUNDOWN', file: '../../treasure/gun_sundown.glb', tier: 3, label: 'T3 Sundown Six-Shooter', cost: 5200, desc: 'Ivory grip, gold guard, six rounds. Everybody will hear it.' },
  { id: 'WEAPON_MOTH', file: '../../treasure/gun_moth.glb', tier: 3, label: 'T3 The Moth', cost: 6500, desc: 'Brought back from 2074. Four shots, and hardly a sound.' },
];

export const HIDEOUT_TROPHIES = [
  { id: 'TROPHY_SHIP_BOTTLE', file: 'trophy_ship_bottle.glb', label: 'Titanic Ship-in-a-Bottle', rule: 'Syndicate Boarding Pass (Starter)', starter: true },
  { id: 'TROPHY_GENTLEMAN_BUST', file: 'trophy_gentleman_bust.glb', label: 'Gentleman Thief Bust', rule: 'Complete 1 crossing' },
  { id: 'TROPHY_GOLD_SAFE', file: 'trophy_gold_safe.glb', label: 'Miniature Solid-Gold Safe', rule: 'Crack the Reception Strongbox' },
  { id: 'TROPHY_WANTED_PLAQUE', file: 'trophy_wanted_plaque.glb', label: 'Framed Brass Wanted Plaque', rule: 'Extract with $2,000+ in one crossing' },
  { id: 'TROPHY_CHRONO_HOURGLASS', file: 'trophy_chrono_hourglass.glb', label: 'Glowing Chrono-Hourglass', rule: 'Escape after the 12:05 AM warning' },
  { id: 'TROPHY_SILVER_SKULL', file: 'trophy_silver_skull.glb', label: 'Silver Skull & Pocket Watch', rule: 'Hold $25,000 towards the debt' },
  { id: 'TROPHY_ACE_CARD', file: 'trophy_ace_card.glb', label: 'Ruby-Inlaid Ace Card', rule: 'Win a casino hand or pay the $50,000 debt' },
];

const STATION_SPECS = [
  {
    id: 'CONTRACT_CORKBOARD',
    tab: 'briefing',
    file: 'contract_corkboard.glb',
    pivot: 'WALL',
    pos: [-2.45, 1.48, -1.95],
    rotY: 0.72,
    label: 'Contract & Evidence Corkboard',
  },
  {
    id: 'CASH_HAUL_TABLE',
    tab: 'briefing',
    file: 'cash_haul_table.glb',
    pivot: 'FLOOR',
    pos: [-1.05, 0, -2.65],
    rotY: 0.25,
    label: 'Cash & Haul Vault Table',
  },
  {
    id: 'CHRONO_TERMINAL',
    tab: 'launch',
    file: 'chrono_terminal.glb',
    pivot: 'FLOOR',
    pos: [1.05, 0, -2.65],
    rotY: -0.25,
    label: '2074 Chrono-Jump Syndicate Terminal',
  },
  {
    id: 'ARMORY_WORKBENCH',
    tab: 'armory',
    file: 'armory_workbench.glb',
    pivot: 'FLOOR',
    pos: [2.62, 0, -1.42],
    rotY: -0.95,
    label: 'Armory Gun Rack & Crafting Bench',
  },
  {
    id: 'TROPHY_DISPLAY_UNIT',
    tab: 'trophies',
    file: 'trophy_display_unit.glb',
    pivot: 'FLOOR',
    pos: [2.75, 0, 0.78],
    rotY: -1.72,
    label: 'Modular Trophy Display Case',
  },
  {
    id: 'DISGUISE_WARDROBE',
    tab: 'disguises',
    file: 'disguise_wardrobe.glb',
    pivot: 'FLOOR',
    pos: [-2.72, 0, 0.58],
    rotY: 1.48,
    label: 'Disguise Wardrobe & Tailor Mannequin',
  },
];

// Camera presets relative to hideout origin (0, HIDEOUT_Y, 0)
const CAMERA_PRESETS = {
  overview:  { pos: [0.0, 1.72, 4.15],  look: [0.0, 1.05, -0.65] },
  briefing:  { pos: [-0.35, 1.52, 0.85], look: [-1.75, 1.08, -2.30] },
  disguises: { pos: [0.15, 1.32, 3.15],  look: [-0.55, 1.0, 0.4] },
  armory:    { pos: [0.68, 1.42, 0.35],  look: [2.52, 1.08, -1.35] },
  trophies:  { pos: [0.78, 1.45, 1.08],  look: [2.72, 1.15, 0.78] },
  launch:    { pos: [0.45, 1.52, 0.55],  look: [1.05, 1.12, -2.55] },
};

// Local slots on ARMORY_WORKBENCH (width 1.64, height 1.83, depth 0.90)
const WEAPON_SLOTS = [
  // Benchtop front row (5 items)
  { pos: [-0.56, 0.91, 0.16], rot: [0, 0.12, 0], scale: 1.35 },
  { pos: [-0.26, 0.91, 0.18], rot: [0, -0.18, 0], scale: 1.55 },
  { pos: [0.02, 0.91, 0.18],  rot: [0, 0.25, 0], scale: 1.55 },
  { pos: [0.30, 0.91, 0.16],  rot: [0, -0.22, 0], scale: 1.45 },
  { pos: [0.58, 0.91, 0.15],  rot: [0, 0.15, 0], scale: 1.40 },
  // Upper rack / back shelf row (4 items)
  { pos: [-0.02, 0.93, -0.08], rot: [0, 0.04, 0], scale: 0.92 }, // Cane Sword laid across back bench
  { pos: [-0.45, 1.38, -0.14], rot: [0, 0.05, 0], scale: 1.35 },
  { pos: [0.0, 1.38, -0.14],   rot: [0, 0.0, 0], scale: 1.45 },
  { pos: [0.46, 1.38, -0.14],  rot: [0, -0.08, 0], scale: 1.45 },
  { pos: [-0.42, 0.93, -0.12], rot: [0, 0.1, 0], scale: 1.0 },
  { pos: [0.52, 0.93, -0.12], rot: [0, -0.1, 0], scale: 1.1 },
];

// Local slots on TROPHY_DISPLAY_UNIT (width 1.18, height 2.10, depth 0.534)
const TROPHY_SLOTS = [
  // Top shelf (2 hero trophies)
  { pos: [-0.24, 1.54, 0.03], rotY: 0.12 },
  { pos: [0.24, 1.54, 0.03],  rotY: -0.12 },
  // Middle shelf (3 trophies)
  { pos: [-0.34, 1.07, 0.03], rotY: 0.15 },
  { pos: [0.0, 1.07, 0.03],   rotY: 0.0 },
  { pos: [0.34, 1.07, 0.03],  rotY: -0.15 },
  // Lower shelf (2 trophies)
  { pos: [-0.24, 0.59, 0.03], rotY: 0.12 },
  { pos: [0.24, 0.59, 0.03],  rotY: -0.12 },
];

function stripLightsAndCameras(root) {
  const toRemove = [];
  root.traverse((o) => {
    if (o.isLight || o.isCamera) toRemove.push(o);
    if (o.isMesh) {
      o.castShadow = false;
      o.receiveShadow = true;
    }
  });
  for (const n of toRemove) n.parent?.remove(n);
}

export class HideoutScene {
  constructor(scene, camera, player) {
    this.scene = scene;
    this.camera = camera;
    this.player = player;

    this.root = new THREE.Group();
    this.root.name = 'Hideout2074Scene';
    this.root.position.set(0, HIDEOUT_Y, 0);
    this.root.visible = false;
    this.scene.add(this.root);

    this.playerWorldPos = new THREE.Vector3(0, HIDEOUT_Y, 0.42);
    this.active = false;
    this.focusKey = 'overview';
    this.previewAllTrophies = false;
    this._time = 0;

    this._camPos = new THREE.Vector3(0, HIDEOUT_Y + 1.72, 4.15);
    this._camLook = new THREE.Vector3(0, HIDEOUT_Y + 1.05, -0.65);
    this._targetPos = this._camPos.clone();
    this._targetLook = this._camLook.clone();

    this.stations = new Map();       // id -> { group, tab, label, spec }
    this.weaponNodes = new Map();    // id -> { holder, ring, materials }
    this.trophyNodes = new Map();    // id -> { holder, originalMats, lockedMat }
    this.pickTargets = [];           // meshes tagged with userData.hideoutTab

    this._loaded = false;
    this._loadPromise = null;
    this._raycaster = new THREE.Raycaster();
    this._pointer = new THREE.Vector2();
    this._savedPlayerPos = null;

    this._buildRoomShell();
  }

  // Zero PointLights — stylized 2074 obsidian/brass bunker lit by existing scene Hemi + Dir + playerFill + emissive strips
  _buildRoomShell() {
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x161c24, roughness: 0.48, metalness: 0.35 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x1b232e, roughness: 0.65, metalness: 0.22 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xb89048, roughness: 0.32, metalness: 0.78 });
    const cyanStripMat = new THREE.MeshBasicMaterial({ color: 0x56d8e8 });
    const warmStripMat = new THREE.MeshBasicMaterial({ color: 0xf4c772 });
    const rugMat = new THREE.MeshStandardMaterial({ color: 0x3a1820, roughness: 0.85, metalness: 0.04 });

    // Circular/octagonal hideout floor
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.2, 32), floorMat);
    floor.position.y = -0.1; floor.receiveShadow = true;
    this.root.add(floor);

    // Central crimson-brass rug under player avatar
    const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.02, 28), rugMat);
    rug.position.set(0, 0.01, 0.35); rug.receiveShadow = true;
    this.root.add(rug);
    const rugRim = new THREE.Mesh(new THREE.TorusGeometry(1.76, 0.025, 8, 36), trimMat);
    rugRim.rotation.x = Math.PI * 0.5;
    rugRim.position.set(0, 0.025, 0.35);
    this.root.add(rugRim);

    // Subtle cyan 2074 chrono ring around outer floor perimeter
    const chronoRing = new THREE.Mesh(new THREE.TorusGeometry(3.65, 0.02, 8, 48), cyanStripMat);
    chronoRing.rotation.x = Math.PI * 0.5;
    chronoRing.position.set(0, 0.02, -0.35);
    this.root.add(chronoRing);

    // Curved back wall segments enclosing the semi-circle so the ship below is never seen
    const wallRadius = 4.6;
    const wallHeight = 3.8;
    const segCount = 12;
    for (let i = 0; i < segCount; i++) {
      const ang = (i / segCount) * Math.PI * 2;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2.55, wallHeight, 0.18), wallMat);
      wall.position.set(Math.sin(ang) * wallRadius, wallHeight * 0.5, Math.cos(ang) * wallRadius);
      wall.rotation.y = ang;
      this.root.add(wall);

      // Brass pillar rib between wall panels
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.14, wallHeight, 0.24), trimMat);
      const ribAng = ang + (Math.PI / segCount);
      rib.position.set(Math.sin(ribAng) * (wallRadius - 0.04), wallHeight * 0.5, Math.cos(ribAng) * (wallRadius - 0.04));
      rib.rotation.y = ribAng;
      this.root.add(rib);
    }

    // Structural mounting board behind the wall-mounted Contract Corkboard
    const corkMount = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.7, 0.14), wallMat);
    corkMount.position.set(-2.55, 1.35, -2.06);
    corkMount.rotation.y = 0.72;
    this.root.add(corkMount);

    // Ceiling & emissive skylight rings (ZERO PointLights)
    const ceiling = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.16, 24), wallMat);
    ceiling.position.y = wallHeight + 0.08;
    this.root.add(ceiling);

    const ceilWarm = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.04, 8, 36), warmStripMat);
    ceilWarm.rotation.x = Math.PI * 0.5;
    ceilWarm.position.set(0, wallHeight - 0.05, -0.4);
    this.root.add(ceilWarm);

    const ceilCyan = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.03, 8, 48), cyanStripMat);
    ceilCyan.rotation.x = Math.PI * 0.5;
    ceilCyan.position.set(0, wallHeight - 0.05, -0.4);
    this.root.add(ceilCyan);
  }

  async loadAssets() {
    if (this._loadPromise) return this._loadPromise;
    this._loadPromise = this._doLoadAssets();
    return this._loadPromise;
  }

  async _doLoadAssets() {
    // 1. Load all 6 hideout stations
    await Promise.all(STATION_SPECS.map(async (spec) => {
      try {
        const gltf = await loadGLB(V11_BASE + spec.file);
        const model = gltf.scene.clone(true);
        stripLightsAndCameras(model);
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);

        const holder = new THREE.Group();
        holder.name = 'Station_' + spec.id;
        holder.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
        holder.rotation.y = spec.rotY;

        if (spec.pivot === 'FLOOR') {
          model.position.y = -box.min.y;
        }
        holder.add(model);

        // Tag meshes for 3D click raycasting
        holder.traverse((o) => {
          if (o.isMesh) {
            o.userData.hideoutTab = spec.tab;
            o.userData.stationId = spec.id;
            this.pickTargets.push(o);
          }
        });

        this.root.add(holder);
        this.stations.set(spec.id, { group: holder, tab: spec.tab, label: spec.label, spec });
      } catch (err) {
        console.warn('[HideoutScene] Failed to load station', spec.id, err);
      }
    }));

    // 2. Load 9 weapon GLBs onto ARMORY_WORKBENCH
    const armory = this.stations.get('ARMORY_WORKBENCH');
    if (armory) {
      const ringGeo = new THREE.RingGeometry(0.06, 0.095, 20);
      await Promise.all(HIDEOUT_WEAPONS.map(async (w, idx) => {
        try {
          const gltf = await loadGLB(V11_BASE + w.file);
          const model = gltf.scene.clone(true);
          stripLightsAndCameras(model);
          model.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(model);

          const slot = WEAPON_SLOTS[idx] || { pos: [0, 0.92, 0], rot: [0, 0, 0], scale: 1.2 };
          const holder = new THREE.Group();
          holder.name = 'Weapon_' + w.id;
          holder.position.set(slot.pos[0], slot.pos[1], slot.pos[2]);
          holder.rotation.set(slot.rot[0], slot.rot[1], slot.rot[2]);

          model.scale.setScalar(slot.scale);
          model.position.y = -box.min.y * slot.scale;
          holder.add(model);

          // Emissive status ring underneath weapon (cyan = equipped, gold = owned, dim = locked)
          const ringMat = new THREE.MeshBasicMaterial({ color: 0x3b4858, side: THREE.DoubleSide, transparent: true, opacity: 0.7 });
          const ring = new THREE.Mesh(ringGeo, ringMat);
          ring.rotation.x = -Math.PI * 0.5;
          ring.position.y = 0.004;
          holder.add(ring);

          holder.traverse((o) => {
            if (o.isMesh) {
              o.userData.hideoutTab = 'armory';
              o.userData.weaponId = w.id;
              this.pickTargets.push(o);
            }
          });

          armory.group.add(holder);
          this.weaponNodes.set(w.id, { holder, ring, ringMat });
        } catch (err) {
          console.warn('[HideoutScene] Failed to load weapon', w.id, err);
        }
      }));
    }

    // 3. Load 7 trophy GLBs onto TROPHY_DISPLAY_UNIT
    const trophyCase = this.stations.get('TROPHY_DISPLAY_UNIT');
    if (trophyCase) {
      const lockedMat = new THREE.MeshStandardMaterial({
        color: 0x263848,
        emissive: 0x0e2538,
        emissiveIntensity: 0.45,
        roughness: 0.35,
        metalness: 0.65,
        transparent: true,
        opacity: 0.32,
      });

      await Promise.all(HIDEOUT_TROPHIES.map(async (tr, idx) => {
        try {
          const gltf = await loadGLB(V11_BASE + tr.file);
          const model = gltf.scene.clone(true);
          stripLightsAndCameras(model);
          model.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(model);

          const slot = TROPHY_SLOTS[idx] || { pos: [0, 1.07, 0.03], rotY: 0 };
          const holder = new THREE.Group();
          holder.name = 'Trophy_' + tr.id;
          holder.position.set(slot.pos[0], slot.pos[1], slot.pos[2]);
          holder.rotation.y = slot.rotY;
          model.position.y = -box.min.y;
          holder.add(model);

          const meshMats = [];
          model.traverse((o) => {
            if (o.isMesh) {
              meshMats.push({ mesh: o, orig: o.material });
              o.userData.hideoutTab = 'trophies';
              o.userData.trophyId = tr.id;
              this.pickTargets.push(o);
            }
          });

          trophyCase.group.add(holder);
          this.trophyNodes.set(tr.id, { holder, meshMats, lockedMat });
        } catch (err) {
          console.warn('[HideoutScene] Failed to load trophy', tr.id, err);
        }
      }));
    }

    this._loaded = true;
    return this.getStats();
  }

  setActive(active) {
    this.active = !!active;
    this.root.visible = this.active;
    if (this.active) {
      if (!this._savedPlayerPos && this.player?.position) {
        this._savedPlayerPos = this.player.position.clone();
      }
      if (this.player?.root) {
        this.player.root.position.copy(this.playerWorldPos);
        this.player.root.visible = true;
      }
      this.setFocus(this.focusKey || 'overview', true);
      this.loadAssets();
    } else {
      if (this.player?.root && this.player?.position) {
        this.player.root.position.copy(this.player.position);
      }
    }
  }

  setFocus(key, snap = false) {
    const k = CAMERA_PRESETS[key] ? key : 'overview';
    this.focusKey = k;
    const preset = CAMERA_PRESETS[k];
    this._targetPos.set(preset.pos[0], HIDEOUT_Y + preset.pos[1], preset.pos[2]);
    this._targetLook.set(preset.look[0], HIDEOUT_Y + preset.look[1], preset.look[2]);
    if (snap) {
      this._camPos.copy(this._targetPos);
      this._camLook.copy(this._targetLook);
    }
  }

  syncProfile(profile) {
    const unlockedWeapons = new Set(profile?.unlockedWeapons || ['WEAPON_LEATHER_SAP']);
    const equippedWeapon = profile?.equippedWeapon || 'WEAPON_LEATHER_SAP';
    for (const [id, node] of this.weaponNodes.entries()) {
      const isEquipped = id === equippedWeapon;
      const isOwned = unlockedWeapons.has(id);
      if (isEquipped) {
        node.ringMat.color.setHex(0x56f0d8);
        node.ringMat.opacity = 0.95;
      } else if (isOwned) {
        node.ringMat.color.setHex(0xf2c96b);
        node.ringMat.opacity = 0.72;
      } else {
        node.ringMat.color.setHex(0x3a4654);
        node.ringMat.opacity = 0.35;
      }
    }

    const earned = new Set(this.getEarnedTrophyIds(profile));
    for (const [id, node] of this.trophyNodes.entries()) {
      const showFull = this.previewAllTrophies || earned.has(id);
      for (const { mesh, orig } of node.meshMats) {
        mesh.material = showFull ? orig : node.lockedMat;
      }
    }
  }

  getEarnedTrophyIds(profile) {
    const p = profile || {};
    const unlocked = new Set(Array.isArray(p.unlockedTrophies) ? p.unlockedTrophies : []);
    unlocked.add('TROPHY_SHIP_BOTTLE'); // Starter trophy
    if ((p.runs || 0) >= 1) unlocked.add('TROPHY_GENTLEMAN_BUST');
    if ((p.bank || 0) >= 25000) unlocked.add('TROPHY_SILVER_SKULL');
    if (p.debtPaid) unlocked.add('TROPHY_ACE_CARD');
    return [...unlocked];
  }

  handleCanvasClick(clientX, clientY, domElement) {
    if (!this.active || !this.pickTargets.length) return null;
    const rect = domElement.getBoundingClientRect();
    this._pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this._pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this._raycaster.setFromCamera(this._pointer, this.camera);
    const hits = this._raycaster.intersectObjects(this.pickTargets, false);
    if (!hits.length) return null;
    return hits[0].object.userData?.hideoutTab || null;
  }

  update(dt) {
    if (!this.active) return;
    this._time += dt;

    // Keep player positioned at center of hideout with gentle idle animation
    if (this.player?.root) {
      this.player.root.position.copy(this.playerWorldPos);
    }
    this.player?.anim?.update(dt, 0, false, false, 0);
    if (this.player?.modelSlot) {
      this.player.modelSlot.rotation.y = -0.22 + Math.sin(this._time * 0.65) * 0.14;
    }

    const alpha = Math.min(1, dt * 4.8);
    this._camPos.lerp(this._targetPos, alpha);
    this._camLook.lerp(this._targetLook, alpha);

    const swayX = Math.sin(this._time * 0.42) * 0.045;
    const swayY = Math.cos(this._time * 0.52) * 0.018;
    this.camera.position.set(this._camPos.x + swayX, this._camPos.y + swayY, this._camPos.z);
    this.camera.lookAt(this._camLook.x, this._camLook.y, this._camLook.z);
    // Offset frustum so the 3D Hideout frames cleanly in the open left ~54% of the screen
    this.camera.setViewOffset(innerWidth, innerHeight, innerWidth * 0.21, 0, innerWidth, innerHeight);
  }

  getStats() {
    return {
      active: this.active,
      loaded: this._loaded,
      focusKey: this.focusKey,
      previewAllTrophies: this.previewAllTrophies,
      stationsLoaded: this.stations.size,
      weaponsLoaded: this.weaponNodes.size,
      trophiesLoaded: this.trophyNodes.size,
    };
  }
}
