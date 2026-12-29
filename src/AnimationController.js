import { THREE, loadGLB, cloneSkinnedScene } from './three.js?v=20261223-wheel1';
import { BT29_ENABLED, BT29Actor, loadBT29, wearFor, proxyClip } from './BT29.js?v=20261223-wheel1';
import { getLook, skinHex, outfitTint } from './Look.js?v=20261223-wheel1';

export const HAND_RIGS_CATALOG = [
  { id: '0-Dinner-jacket',  label: 'Dinner Jacket',   role: 'passenger', glb: '0-Dinner-jacket.glb',  category: 'Guest' },
  { id: '1-Casino-dealer',  label: 'Casino Dealer',   role: 'waiter',    glb: '1-Casino-dealer.glb',  category: 'Staff' },
  { id: '2-Officer',        label: 'Ship Officer',    role: 'officer',   glb: '2-Officer.glb',        category: 'Officer' },
  { id: '3-Evening-gown',   label: 'Evening Gown',    role: 'passenger', glb: '3-Evening-gown.glb',   category: 'Guest' },
  { id: '4-Stewardess',           label: 'Stewardess',  role: 'steward',   glb: '4-Stewardess.glb',           category: 'Staff' },
  { id: '5-Trench-coat',    label: 'Trench Coat',     role: 'passenger', glb: '5-Trench-coat.glb',    category: 'Guest' },
  { id: '6-Bellhop',        label: 'Bellhop Steward', role: 'steward',   glb: '6-Bellhop.glb',        category: 'Staff' },
  { id: '7-Chef',           label: 'Galley Chef',     role: 'cook',      glb: '7-Chef.glb',           category: 'Crew' },
  { id: '8-Sailor',         label: 'Deck Sailor',     role: 'guard',     glb: '8-Sailor.glb',         category: 'Crew' },
  { id: '9-Tea-dress',     label: 'Tea Dress',      role: 'passenger', glb: '9-Tea-dress.glb',     category: 'Guest' },
  { id: '10-Beaded-dress',  label: 'Beaded Dress',    role: 'passenger', glb: '10-Beaded-dress.glb',  category: 'Guest' },
  { id: '11-Promenade-suit',   label: 'Promenade Suit',     role: 'passenger', glb: '11-Promenade-suit.glb',   category: 'Guest' },
  { id: '12-Velvet-robe',   label: 'Velvet Robe',     role: 'passenger', glb: '12-Velvet-robe.glb',   category: 'Guest' },
];

const TARGET_HEIGHT = 1.72;
const WALK_STRIDE_METERS = 1.48;
const RUN_STRIDE_METERS = 2.45;
const CROUCH_STRIDE_METERS = 1.15;

let _bankPromise = null;
let _sharedClips = null;

/**
 * Loads the offline-baked Mixamo -> Hand-Rigs 19-joint animation bank ONCE
 * and builds shared THREE.AnimationClip objects reused by player + all NPCs.
 */
export async function loadAnimationBank(url = './assets/anims/locomotion.json') {
  if (_sharedClips) return _sharedClips;
  if (!_bankPromise) {
    _bankPromise = (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const bank = await res.json();
        const clips = {};
        for (const [key, data] of Object.entries(bank.clips || {})) {
          const tracks = [];
          const times = new Float32Array(data.times);
          if (data.hipPos && data.hipPos.length === times.length * 3) {
            tracks.push(new THREE.VectorKeyframeTrack('Hips.position', times, new Float32Array(data.hipPos)));
          }
          for (const [boneName, vals] of Object.entries(data.rot || {})) {
            if (vals.length === times.length * 4) {
              tracks.push(new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, new Float32Array(vals)));
            }
          }
          clips[key] = new THREE.AnimationClip(key, data.duration, tracks);
        }
        _sharedClips = clips;
        return clips;
      } catch (err) {
        console.warn('Animation bank unavailable, falling back to embedded walk:', err);
        return null;
      }
    })();
  }
  return _bankPromise;
}

export class AnimationController {
  constructor(modelSlot) {
    this.modelSlot = modelSlot;
    this.currentSpec = HAND_RIGS_CATALOG[0];
    this.model = null;
    this.mixer = null;
    this.actions = {};
    this.currentState = 'idle';
    this.modelHeight = TARGET_HEIGHT;

    this.turnLean = 0;
    this.opacity = 1.0;
    this._materials = [];
    this._stepPhase = 0;
    this._lastStepHalf = -1;
    this._hasBank = false;
  }

  async loadRig(rigIdOrIndex = '0-Dinner-jacket') {
    const spec = typeof rigIdOrIndex === 'number'
      ? (HAND_RIGS_CATALOG[rigIdOrIndex] || HAND_RIGS_CATALOG[0])
      : (HAND_RIGS_CATALOG.find(r => r.id === rigIdOrIndex || r.glb === rigIdOrIndex) || HAND_RIGS_CATALOG[0]);

    const serial = this.serial = (this.serial||0)+1;
    if (BT29_ENABLED) {
      try { return await this._loadBT29(spec, serial); }
      catch (err) { console.warn('[BT29] player keeps the old character', err); }
    }
    const [gltf, bankClips] = await Promise.all([
      loadGLB(`./assets/hand-rigs/${spec.glb}`),
      loadAnimationBank(),
    ]);

    if(serial!==this.serial)return this.currentSpec;this.currentSpec=spec;this._materials.forEach(m=>m.dispose()); while (this.modelSlot.children.length) {
      this.modelSlot.remove(this.modelSlot.children[0]);
    }

    const model = cloneSkinnedScene(gltf.scene);

    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const rawHeight = Math.max(0.5, box.max.y - box.min.y);
    const scale = TARGET_HEIGHT / rawHeight;
    model.scale.setScalar(scale);
    model.position.y = -box.min.y * scale;
    this.modelHeight = TARGET_HEIGHT;

    this._materials = [];
    model.traverse((obj) => {
      if (obj.isMesh) {
        obj.frustumCulled = false;
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          const clonedMats = mats.map((m) => {
            const cm = m.clone();
            cm.userData._baseTransparent = !!cm.transparent;
            cm.userData._baseOpacity = cm.opacity ?? 1;
            this._materials.push(cm);
            return cm;
          });
          obj.material = Array.isArray(obj.material) ? clonedMats : clonedMats[0];
        }
      }
    });

    this.model = model;
    this.modelSlot.add(model);

    if (this.mixer) this.mixer.stopAllAction();
    this.mixer = new THREE.AnimationMixer(model);
    this.actions = {};

    if (bankClips && bankClips.idle && bankClips.walk) {
      this._hasBank = true;
      for (const key of ['idle', 'idle_2', 'idle_3', 'walk', 'run', 'crouch_idle', 'crouch_walk']) {
        if (bankClips[key]) {
          const act = this.mixer.clipAction(key==='walk' ? gltf.animations[0] || bankClips.walk : bankClips[key]);
          act.setLoop(THREE.LoopRepeat, Infinity);
          this.actions[key] = act;
        }
      }
      this.currentState = 'idle';
      this.actions.idle.reset().play();
      this.mixer.update(0);
    } else {
      this._hasBank = false;
      const clip = (gltf.animations || []).find(a => /walk/i.test(a.name)) || (gltf.animations || [])[0];
      if (clip) {
        const act = this.mixer.clipAction(clip);
        act.play();
        act.setEffectiveWeight(0);
        this.actions.walk = act;
      }
    }

    return spec;
  }

  // Build 29 player: the outfit picked (or a disguise) maps to one of the four new characters.
  // Idle / Walk / Run are the character's own clips; crouching uses the old crouch clips through the proxy rig.
  async _loadBT29(spec, serial) {
    const worn = this.worn;   // quick change (Tools.js): somebody else's coat, dye and hair
    const [ch, tint] = worn ? [worn.body] : wearFor(spec.id);
    const [tpl, bank] = await Promise.all([loadBT29(ch), loadAnimationBank()]);
    if (serial !== this.serial) return this.currentSpec;
    this.currentSpec = spec;
    this.bt29?.dispose();
    while (this.modelSlot.children.length) this.modelSlot.remove(this.modelSlot.children[0]);
    // The player keeps one look (Look.js: skin tone, hair per sex, tailor's dyes) across outfit / disguise
    // swaps; it is saved, and the crowd copies part of it (NPCManager.applyCrowdLook).
    const L = getLook(), sexKey = tpl.female ? 'F' : 'M';
    const own = worn ? null : outfitTint(spec.id, tint, spec.role === 'passenger'), met = worn ? null : this.unlike?.(spec, { b: ch, t: own, s: skinHex(L.skin), h: L.hair[sexKey] });   // in a match: not the coat and head another player has (Match.js)
    const hairLook = worn ? { ...worn.hair } : met ? met.h : L.hair[sexKey];
    const actor = this.bt29 = new BT29Actor(tpl, worn ? worn.tint : met ? met.t : own, hairLook, skinHex(L.skin));
    if (actor.hair && actor.hair.style !== 'own') hairLook.style = actor.hair.style;
    this.model = actor.model;
    this.mixer = actor.mixer;
    this.modelSlot.add(actor.model);
    this.modelHeight = tpl.m.height;
    actor.alwaysFull = true;   // you are always close (FarBody.js)
    this._materials = actor.materials;
    for (const m of this._materials) { m.userData._baseTransparent = !!m.transparent; m.userData._baseOpacity = m.opacity ?? 1; }
    this.opacity = 1;
    this.actions = {};
    this.proxyMixer = new THREE.AnimationMixer(actor.proxy.root);
    this.crouch = {};
    for (const key of ['crouch_idle', 'crouch_walk']) if (bank?.[key]) {
      const a = this.proxyMixer.clipAction(proxyClip(tpl, bank[key], bank.idle));
      a.play(); a.setEffectiveWeight(0); this.crouch[key] = a;
    }
    this.crouchW = 0;
    this._hasBank = false;
    this.currentState = 'idle';
    actor.update(0, 0);
    return spec;
  }

  /** Seated player (casino stool, dining chair): the same seated clips and measured seat height as the crowd.
   *  Returns false for the old characters, whose callers keep the old procedural sit. */
  /** Player action clip (BT29Actor ACTS, e.g. 'Struggle') in place of walking. False for the old characters. */
  actBT29(dt, key) {
    const A = this.bt29;
    if (!A || !A.a[key]) return false;
    A.setAct(key);
    A.update(dt, 0);
    this.currentState = key;
    return true;
  }

  seatBT29(dt, style, hip) {
    const A = this.bt29;
    if (!A) return false;
    A.seatStyle = style; A.seatHip = hip ?? null;
    A.update(dt, 0, true);
    this.currentState = 'sit';
    return true;
  }

  _updateBT29(dt, speed, isCrouching, isRunning) {
    const A = this.bt29, moving = speed > 0.10;
    let footstep = false;
    if (A.act) A.setAct(null);   // back from an action (struggle) to walking
    // Crouch: the character's own retargeted crouch clips (Retarget.js); the old-rig proxy crouch only as a fallback.
    const own = !!A.a.CrouchWalk;
    const crouching = isCrouching && (own || this.crouch.crouch_walk);
    A.update(dt, crouching && !own ? 0 : (isRunning && !crouching ? Math.max(speed, 2.7) : speed), false, false, crouching && own);
    this.crouchW += ((crouching && !own ? 1 : 0) - this.crouchW) * Math.min(1, dt * 10);
    if (this.crouchW > 0.01) {
      const walkW = THREE.MathUtils.smoothstep(speed, 0.08, 0.3);
      this.crouch.crouch_walk.setEffectiveWeight(walkW);
      this.crouch.crouch_idle?.setEffectiveWeight(1 - walkW);
      this.crouch.crouch_walk.timeScale = Math.max(0.4, Math.min(1.25, speed / CROUCH_STRIDE_METERS * this.crouch.crouch_walk.getClip().duration));
      this.proxyMixer.update(dt);
    }
    this.currentState = crouching ? (moving ? 'crouch_walk' : 'crouch_idle') : moving ? (isRunning || speed > 2.6 ? 'run' : 'walk') : 'idle';
    if (moving) {
      const stride = crouching ? CROUCH_STRIDE_METERS : this.currentState === 'run' ? RUN_STRIDE_METERS : WALK_STRIDE_METERS;
      this._stepPhase += speed / stride * dt;
      const half = Math.floor(this._stepPhase * 2);
      if (half !== this._lastStepHalf) { this._lastStepHalf = half; footstep = true; }
    }
    return footstep;
  }

  _switchState(nextState, fadeSec = 0.22) {
    if (nextState === this.currentState) return;
    const prev = this.actions[this.currentState];
    const next = this.actions[nextState];
    if (!next) return;
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
    if (prev) {
      prev.crossFadeTo(next, fadeSec, false);
    }
    this.currentState = nextState;
  }

  /**
   * Forces a specific pose & clip time for deterministic visual inspection / contact sheets.
   */
  setDebugPose(stateName, timeSec = 0) {
    if (this.bt29) return false;
    if (!this.mixer || !this.actions[stateName]) return false;
    for (const [k, act] of Object.entries(this.actions)) {
      if (k === stateName) {
        act.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();
        act.time = timeSec;
      } else {
        act.stop();
      }
    }
    this.currentState = stateName;
    this.mixer.update(0);
    this.model?.updateMatrixWorld(true);
    return true;
  }

  update(dt, speed, isCrouching, isRunning = false, turnRate = 0) {
    let footstepFired = false;
    const moving = speed > 0.10;
    if (this.bt29) footstepFired = this._updateBT29(dt, speed, isCrouching, isRunning);
    else

    if (this._hasBank && this.mixer) {
      let desired = 'idle';
      if (isCrouching) {
        desired = moving ? 'crouch_walk' : 'crouch_idle';
      } else if (moving) {
        desired = (isRunning || speed > 3.3) ? 'run' : 'walk';
      } else {
        desired = 'idle';
      }

      this._switchState(desired, desired.startsWith('crouch') ? 0.20 : 0.22);

      const act = this.actions[this.currentState];
      if (act) {
        if (desired === 'walk') {
          const cyclesPerSec = speed / WALK_STRIDE_METERS;
          act.timeScale = Math.max(0.45, Math.min(1.6, cyclesPerSec * act.getClip().duration));
          this._stepPhase += cyclesPerSec * dt;
        } else if (desired === 'run') {
          const cyclesPerSec = speed / RUN_STRIDE_METERS;
          act.timeScale = Math.max(0.65, Math.min(1.5, cyclesPerSec * act.getClip().duration));
          this._stepPhase += cyclesPerSec * dt;
        } else if (desired === 'crouch_walk') {
          const cyclesPerSec = speed / CROUCH_STRIDE_METERS;
          act.timeScale = Math.max(0.40, Math.min(1.25, cyclesPerSec * act.getClip().duration));
          this._stepPhase += cyclesPerSec * dt;
        } else {
          act.timeScale = 1.0;
        }

        if (moving) {
          const half = Math.floor(this._stepPhase * 2);
          if (half !== this._lastStepHalf) {
            this._lastStepHalf = half;
            footstepFired = true;
          }
        }
      }
      this.mixer.update(dt);
    } else if (this.mixer && this.actions.walk) {
      const w = moving ? Math.min(1, speed / 1.2) : 0;
      this.actions.walk.setEffectiveWeight(w);
      this.actions.walk.timeScale = moving ? Math.max(0.3, speed / 1.32) : 0.25;
      this.mixer.update(dt);
    }

    // Subtle procedural banking lean while turning briskly
    const targetLean = Math.max(-0.08, Math.min(0.08, -turnRate * 0.03));
    this.turnLean += (targetLean - this.turnLean) * Math.min(1, dt * 8);
    this.modelSlot.rotation.z = this.turnLean;
    this.modelSlot.rotation.x = 0;

    return footstepFired;
  }

  setOpacity(alpha) {
    const clamped = alpha > 0.95 ? 1 : Math.max(0.0, alpha);   // all but solid is solid
    if (clamped === this.opacity || clamped < 1 && Math.abs(clamped - this.opacity) < 0.01) return;
    this.opacity = clamped;
    const isFaded = clamped < 0.99;
    if (this.bt29) {
      // Dithered fade: stays opaque with depth, so coat, body and face layers can't show through each other.
      for (const m of this._materials) {
        const hash = isFaded || !!m.userData.alwaysHash;
        if (m.alphaHash !== hash) { m.alphaHash = hash; m.needsUpdate = true; }
        m.opacity = m.userData._baseOpacity * clamped;
      }
      return;
    }
    for (const m of this._materials) {
      m.transparent = isFaded || m.userData._baseTransparent;
      m.opacity = m.userData._baseOpacity * clamped;
      m.depthWrite = !isFaded;
    }
  }
}
