import { THREE, loadGLB, cloneSkinnedScene } from './three.js?v=20261223-wheel1';

/**
 * AraCharacters — Ara 3D Gen test characters (BT-6 character swap test).
 *  - ara_gentleman.glb : player character (baked Idle / Walk / Run)
 *  - ara_lady.glb      : featured NPC (baked Idle / Walk / Run)
 * Both: 69-joint Mixamo-named skeleton, +Z forward (same convention as Hand-Rigs),
 * metres, soles at Y ≈ 0, 34 ARKit/viseme face morphs (Idle clip blinks).
 * Default player is Hand-Rigs 0-Dinner-jacket; ?ara=1 opts into the Ara Gentleman player.
 */

const _araParams = new URLSearchParams(window.location.search);
export const ARA_ENABLED = _araParams.get('ara') === '1';
export const ARA_HI_RES = _araParams.get('hiRes') === '1';

export const ARA_SPECS = {
  gentleman: {
    id: 'ara-gentleman',
    label: 'Ara Gentleman (Suit)',
    role: 'passenger',
    url: './assets/ara-test/ara_gentleman_opt.glb',
  },
  lady: {
    id: 'ara-lady',
    label: 'Ara Lady (Red Dress)',
    role: 'passenger',
    url: './assets/ara-test/ara_lady_opt.glb',
  },
};

// Native stride length per full cycle (two steps), estimated from baked foot travel.
const STRIDE = { Walk: 1.42, Run: 2.30 };

const templateCache = new Map();

function prepMaterials(model, store) {
  model.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.frustumCulled = false;
    obj.castShadow = true;
    obj.receiveShadow = true;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const cloned = mats.map((m) => {
      const cm = m.clone();
      cm.userData._baseTransparent = !!cm.transparent;
      cm.userData._baseOpacity = cm.opacity ?? 1;
      // Alpha-blended face cards (brows, lashes, skin detail) must not write depth,
      // otherwise they punch holes in hair cards / skin behind them.
      if (cm.transparent && cm.alphaTest === 0) cm.depthWrite = false;
      if (store) store.push(cm);
      return cm;
    });
    obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
  });
}

async function loadTemplate(key) {
  if (templateCache.has(key)) return templateCache.get(key);
  const p = (async () => {
    const gltf = await loadGLB(ARA_SPECS[key].url);
    const clips = {};
    for (const c of gltf.animations || []) clips[c.name] = c;
    for (const need of ['Idle', 'Walk', 'Run']) {
      if (!clips[need]) console.warn(`[Ara] ${key} missing clip ${need}`);
    }
    // Ground offset: lift so the lowest Idle vertex rests on the floor.
    const probe = cloneSkinnedScene(gltf.scene);
    const mixer = new THREE.AnimationMixer(probe);
    if (clips.Idle) { mixer.clipAction(clips.Idle).play(); mixer.update(0); }
    probe.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(probe, true);
    mixer.stopAllAction();
    mixer.uncacheRoot(probe);
    return { gltf, clips, groundLift: -box.min.y + 0.002, idleHeight: box.max.y - box.min.y };
  })();
  templateCache.set(key, p);
  return p;
}

function makeInstance(tpl, materials) {
  const model = cloneSkinnedScene(tpl.gltf.scene);
  model.position.y = tpl.groundLift;
  prepMaterials(model, materials);
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const [name, clip] of Object.entries(tpl.clips)) {
    const a = mixer.clipAction(clip);
    a.setLoop(THREE.LoopRepeat, Infinity);
    actions[name] = a;
  }
  return { model, mixer, actions };
}

/** Player-side controller with the same surface AnimationController exposes to the game. */
export class AraPlayerController {
  constructor(modelSlot, legacyFactory) {
    this.modelSlot = modelSlot;
    this.legacyFactory = legacyFactory; // () => AnimationController, for HUD rig switching back
    this.legacy = null;
    this.currentSpec = ARA_SPECS.gentleman;
    this.model = null;
    this.mixer = null;
    this.actions = {};
    this.currentState = 'Idle';
    this.modelHeight = 1.78;
    this.turnLean = 0;
    this.opacity = 1.0;
    this._materials = [];
    this._stepPhase = 0;
    this._lastStepHalf = -1;
  }

  async loadRig(rigId = 'ara-gentleman') {
    const isAra = rigId === undefined || rigId === null || String(rigId).startsWith('ara');
    if (!isAra) {
      if (!this.legacy) this.legacy = this.legacyFactory();
      const spec = await this.legacy.loadRig(rigId);
      this.usingLegacy = true;
      this.currentSpec = spec;
      this.model = this.legacy.model;
      this.mixer = this.legacy.mixer;
      this.modelHeight = this.legacy.modelHeight;
      this.opacity = this.legacy.opacity;
      return spec;
    }
    this.usingLegacy = false;
    const key = rigId === 'ara-lady' ? 'lady' : 'gentleman';
    const tpl = await loadTemplate(key);
    while (this.modelSlot.children.length) this.modelSlot.remove(this.modelSlot.children[0]);
    this._materials = [];
    const inst = makeInstance(tpl, this._materials);
    this.model = inst.model;
    this.mixer = inst.mixer;
    this.actions = inst.actions;
    this.modelSlot.add(this.model);
    this.modelHeight = tpl.idleHeight;
    this.currentSpec = ARA_SPECS[key];
    this.currentState = 'Idle';
    if (this.actions.Idle) this.actions.Idle.reset().play();
    this.mixer.update(0);
    return this.currentSpec;
  }

  _switchState(next, fade = 0.2) {
    if (next === this.currentState) return;
    const prev = this.actions[this.currentState];
    const act = this.actions[next];
    if (!act) return;
    act.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
    if (prev) {
      // Keep gait phase roughly continuous when switching Walk <-> Run
      if (prev.getClip().duration > 0) {
        act.time = ((prev.time / prev.getClip().duration) % 1) * act.getClip().duration;
      }
      prev.crossFadeTo(act, fade, false);
    }
    this.currentState = next;
  }

  setDebugPose(stateName, timeSec = 0) {
    if (this.usingLegacy) return this.legacy.setDebugPose(stateName, timeSec);
    const map = { idle: 'Idle', walk: 'Walk', run: 'Run', crouch_idle: 'Idle', crouch_walk: 'Walk' };
    const target = map[stateName] || stateName;
    if (!this.actions[target]) return false;
    for (const [k, a] of Object.entries(this.actions)) {
      if (k === target) { a.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play(); a.time = timeSec % a.getClip().duration; }
      else a.stop();
    }
    this.currentState = target;
    this.mixer.update(0);
    this.model?.updateMatrixWorld(true);
    return true;
  }

  update(dt, speed, isCrouching, isRunning = false, turnRate = 0) {
    if (this.usingLegacy) return this.legacy.update(dt, speed, isCrouching, isRunning, turnRate);
    let footstep = false;
    if (this.mixer) {
      const moving = speed > 0.10;
      let desired = 'Idle';
      if (moving) desired = (!isCrouching && (isRunning || speed > 3.3)) ? 'Run' : 'Walk';
      this._switchState(desired);
      const act = this.actions[this.currentState];
      if (act) {
        if (desired === 'Idle') {
          act.timeScale = 1;
        } else {
          const stride = isCrouching ? STRIDE.Walk * 0.7 : STRIDE[desired];
          const cycles = speed / stride;
          act.timeScale = Math.max(0.4, Math.min(1.9, cycles * act.getClip().duration));
          this._stepPhase += cycles * dt;
          const half = Math.floor(this._stepPhase * 2);
          if (half !== this._lastStepHalf) { this._lastStepHalf = half; footstep = true; }
        }
      }
      this.mixer.update(dt);
    }
    const targetLean = Math.max(-0.08, Math.min(0.08, -turnRate * 0.03));
    this.turnLean += (targetLean - this.turnLean) * Math.min(1, dt * 8);
    this.modelSlot.rotation.z = this.turnLean;
    this.modelSlot.rotation.x = 0;
    return footstep;
  }

  setOpacity(alpha) {
    if (this.usingLegacy) { this.legacy.setOpacity(alpha); this.opacity = this.legacy.opacity; return; }
    const clamped = Math.max(0, Math.min(1, alpha));
    if (Math.abs(clamped - this.opacity) < 0.01) return;
    this.opacity = clamped;
    const faded = clamped < 0.99;
    for (const m of this._materials) {
      const baseT = m.userData._baseTransparent;
      m.transparent = faded || baseT;
      m.opacity = m.userData._baseOpacity * clamped;
      m.depthWrite = faded ? false : !(baseT && m.alphaTest === 0);
    }
  }

  getState() {
    return { spec: this.currentSpec.id, legacy: !!this.usingLegacy, state: this.usingLegacy ? this.legacy.currentState : this.currentState, clips: Object.keys(this.actions) };
  }
}

/**
 * Featured Ara NPCs standing / strolling near the D-Deck spawn.
 * mode: 'auto' (idle, then stroll along a short path), 'idle', 'walk' (walk in place).
 */
export class AraFeaturedNPCs {
  constructor(parentGroup) {
    this.group = new THREE.Group();
    this.group.name = 'AraFeaturedNPCs';
    parentGroup.add(this.group);
    this.list = [];
    this.mode = 'auto';
    this._shadowGeo = new THREE.CircleGeometry(0.32, 18);
    this._shadowGeo.rotateX(-Math.PI / 2);
    this._shadowMat = new THREE.MeshBasicMaterial({ color: 0x050709, transparent: true, opacity: 0.32, depthWrite: false });
  }

  async spawn(defs) {
    for (const d of defs) {
      const tpl = await loadTemplate(d.key);
      const inst = makeInstance(tpl, null);
      const root = new THREE.Group();
      root.name = `AraNPC_${d.key}`;
      root.position.set(d.pos[0], d.pos[1] ?? 0, d.pos[2]);
      root.rotation.y = d.heading ?? 0;
      root.add(inst.model);
      const shadow = new THREE.Mesh(this._shadowGeo, this._shadowMat);
      shadow.position.y = 0.015;
      shadow.userData._isGroundBlob = true;
      root.add(shadow);
      this.group.add(root);
      const idx = this.list.length;
      const n = {
        id: `ara_${idx}`, idx,
        key: d.key, name: d.name || ARA_SPECS[d.key].label, root, model: inst.model, mixer: inst.mixer, actions: inst.actions,
        home: root.position.clone(), heading: d.heading ?? 0,
        path: d.path || null, speed: d.speed ?? 1.15,
        state: 'Idle', phase: 'idle', timer: d.idleFirst ?? 2.0, target: null, dir: 1,
        facing: d.heading ?? 0, current: null, frozen: false,
      };
      this._play(n, 'Idle', 0.0);
      if (n.actions.Idle) n.actions.Idle.time = (d.phase || 0) * n.actions.Idle.getClip().duration;
      n.mixer.update(0);
      this.list.push(n);
    }
    return this.list.length;
  }

  _play(n, name, fade = 0.25) {
    const next = n.actions[name];
    if (!next || n.current === name) return;
    next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();
    if (n.current && n.actions[n.current]) n.actions[n.current].crossFadeTo(next, fade, false);
    n.current = name;
  }

  setMode(mode) { this.mode = mode; for (const n of this.list) { n.frozen = false; } }

  place(key, x, z, heading, clip = null, time = null) {
    const n = this.list.find((e) => e.key === key);
    if (!n) return false;
    n.root.position.x = x; n.root.position.z = z;
    if (heading !== null && heading !== undefined) { n.facing = heading; n.root.rotation.y = heading; }
    if (clip) {
      for (const a of Object.values(n.actions)) a.stop();
      const a = n.actions[clip];
      if (a) { a.reset().setEffectiveWeight(1).play(); if (time !== null) a.time = time % a.getClip().duration; n.current = clip; }
      n.mixer.update(0);
      n.frozen = true;
    }
    n.root.updateMatrixWorld(true);
    return true;
  }

  getPerfActors(onD = true) {
    return this.list.map((n) => ({
      id: n.id,
      kind: 'guest',
      pos: n.root.position,
      model: n.model,
      visible: onD && n.root.visible,
      priority: false,
      ref: n,
    }));
  }

  update(dt, crowdPerf = null) {
    for (const n of this.list) {
      if (n.frozen) continue;
      let moving = false;
      if (this.mode === 'walk') {
        this._play(n, 'Walk');
      } else if (this.mode === 'idle' || !n.path) {
        this._play(n, 'Idle');
        // ease back to home heading
        let d = n.heading - n.facing;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        n.facing += d * Math.min(1, dt * 3);
        n.root.rotation.y = n.facing;
      } else {
        // auto: idle at home, stroll to the far path point, idle, stroll back
        if (n.phase === 'idle') {
          this._play(n, 'Idle');
          n.timer -= dt;
          let d = n.heading - n.facing;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d < -Math.PI) d += Math.PI * 2;
          n.facing += d * Math.min(1, dt * 3);
          n.root.rotation.y = n.facing;
          if (n.timer <= 0) {
            n.dir = -n.dir;
            const p = n.dir > 0 ? n.path[1] : n.path[0];
            n.target = new THREE.Vector3(p[0], n.root.position.y, p[1]);
            n.phase = 'walk';
          }
        } else {
          const dx = n.target.x - n.root.position.x;
          const dz = n.target.z - n.root.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.08) {
            n.phase = 'idle';
            n.timer = 2.5 + Math.random() * 2.0;
            this._play(n, 'Idle');
          } else {
            moving = true;
            this._play(n, 'Walk');
            const step = Math.min(dist, n.speed * dt);
            n.root.position.x += (dx / dist) * step;
            n.root.position.z += (dz / dist) * step;
            const want = Math.atan2(dx, dz);
            let d = want - n.facing;
            while (d > Math.PI) d -= Math.PI * 2;
            while (d < -Math.PI) d += Math.PI * 2;
            n.facing += d * Math.min(1, dt * 5);
            n.root.rotation.y = n.facing;
            const wa = n.actions.Walk;
            if (wa) wa.timeScale = Math.max(0.5, Math.min(1.5, (n.speed / STRIDE.Walk) * wa.getClip().duration));
          }
        }
      }
      if (crowdPerf) {
        const animStep = crowdPerf.shouldStepAnim(n.id, dt);
        if (animStep.run) n.mixer.update(animStep.dt);
      } else {
        n.mixer.update(dt);
      }
    }
  }

  info() {
    return this.list.map((n) => {
      n.root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(n.model, true);
      return {
        key: n.key, name: n.name, mode: this.mode, clip: n.current, frozen: n.frozen,
        pos: [n.root.position.x, n.root.position.y, n.root.position.z].map((v) => +v.toFixed(3)),
        facing: +n.facing.toFixed(3),
        clipTime: n.current ? +n.actions[n.current].time.toFixed(3) : null,
        soleOffset: +(box.min.y - n.root.position.y).toFixed(4),
        height: +(box.max.y - box.min.y).toFixed(3),
      };
    });
  }
}
