import { THREE } from './three.js?v=20261223-wheel1';

/**
 * CrowdPerf — DREADING-inspired crowd & AI performance layer for Borrowed Time.
 * Flag-gated via URL query params:
 *   ?perf=0   -> disables all optimizations (baseline for A/B benchmarking)
 *   ?perf=1   -> enables Animation LOD, 6m spatial grid, 250ms LOS cache,
 *                staggered 20Hz AI ticks, and near-only dynamic shadows (default)
 *   ?crowd=N  -> target D-Deck character population (default 40, range 6..80)
 */

const _params = new URLSearchParams(window.location.search);
export const PERF_ENABLED = _params.get('perf') !== '0';
const _rawCrowd = parseInt(_params.get('crowd') || '40', 10);
export const CROWD_TARGET = Number.isFinite(_rawCrowd) ? Math.max(6, Math.min(80, _rawCrowd)) : 40;

const CELL_SIZE = 6.0;
const RANK_INTERVAL = 0.10;       // 10 Hz rank & frustum classification
const GRID_INTERVAL = 0.20;       // 5 Hz spatial hash rebuild
const LOS_TTL_MS = 250;           // 250 ms LOS raycast cache
const AI_TICK_INTERVAL = 0.05;    // 20 Hz staggered AI decision tick
const NEAR_SHADOW_DIST = 14.0;    // dynamic castShadow cutoff (metres)
export const ranks = { full: 12, mid: 24 };   // the closest this many move at every frame, the next ones at 15 Hz (Graphics.js)
const MID_ANIM_DIST = 25.0;
const MID_ANIM_INTERVAL = 1 / 15; // ~66.7 ms
const FAR_ANIM_INTERVAL = 0.20;   // 5 Hz (200 ms)

export class CrowdPerf {
  constructor({ enabled = PERF_ENABLED, crowdTarget = CROWD_TARGET } = {}) {
    this.enabled = !!enabled;
    this.crowdTarget = crowdTarget;

    // Frustum helpers (reused, zero per-frame allocations)
    this._frustum = new THREE.Frustum();
    this._projScreen = new THREE.Matrix4();
    this._sphere = new THREE.Sphere(new THREE.Vector3(), 2.2);

    // Ranking & Animation LOD state
    this._rankAccum = RANK_INTERVAL; // force immediate rank on first frame
    this._animState = new Map();     // actorId -> { tier, interval, accum, castShadow }
    this._shadowCache = new WeakMap(); // Object3D -> Mesh[]
    this._lastShadowFlag = new WeakMap(); // Object3D -> boolean

    // Spatial perception grid (6m cells, rebuilt at 5 Hz)
    this._gridAccum = GRID_INTERVAL;
    this._grid = new Map(); // "cx,cz" -> Array<entity>
    this._gridEntityCount = 0;

    // 250 ms LOS cache
    this._losCache = new Map(); // key -> { v: boolean, t: number }
    this.losHits = 0;
    this.losMisses = 0;
    this.losDirect = 0;

    // Staggered 20 Hz AI buckets
    this._aiFrame = 0;
    this._aiAccum = new Map(); // key -> accumulated dt

    // Live telemetry
    this.tiers = { full: 0, mid: 0, far: 0, culled: 0 };
    this.totalTracked = 0;
    this.shadowCasters = 0;
  }

  _getMeshes(root) {
    if (!root) return null;
    let list = this._shadowCache.get(root);
    if (!list) {
      list = [];
      root.traverse((obj) => {
        if (obj.isMesh && obj.material && !obj.userData?._isGroundBlob) {
          list.push(obj);
        }
      });
      this._shadowCache.set(root, list);
    }
    return list;
  }

  _setCastShadow(root, want) {
    if (!root) return;
    if (this._lastShadowFlag.get(root) === want) return;
    this._lastShadowFlag.set(root, want);
    const meshes = this._getMeshes(root);
    if (!meshes) return;
    for (let i = 0; i < meshes.length; i++) {
      meshes[i].castShadow = want;
    }
  }

  /**
   * Called once per simulation step before NPC/Ara/HybridGameLoop updates.
   * actors: Array<{ id, kind, pos, model, visible, priority, ref }>
   */
  update(dt, camera, playerPos, actors) {
    this._aiFrame++;
    this.totalTracked = actors.length;

    // 1. Spatial perception grid (5 Hz rebuild when enabled)
    this._gridAccum += dt;
    if (this.enabled && this._gridAccum >= GRID_INTERVAL) {
      this._gridAccum = 0;
      this._rebuildGrid(actors);
    }

    // 2. Animation LOD + frustum visibility + near-only shadows (10 Hz)
    this._rankAccum += dt;
    if (this._rankAccum < RANK_INTERVAL) return;
    this._rankAccum = 0;

    if (!this.enabled) {
      // Baseline mode: every visible actor runs at 60 Hz with shadows enabled
      let full = 0;
      let casters = 0;
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        let st = this._animState.get(a.id);
        if (!st) {
          st = { tier: 'full', interval: 0, accum: 0, castShadow: true };
          this._animState.set(a.id, st);
        }
        st.tier = 'full';
        st.interval = 0;
        st.castShadow = true;
        if (a.visible) {
          full++;
          if (a.model) {
            a.model.visible = true;
            this._setCastShadow(a.model, true);
            casters++;
          }
        }
      }
      this.tiers = { full, mid: 0, far: 0, culled: 0 };
      this.shadowCasters = casters;
      return;
    }

    // Build camera frustum
    camera.updateMatrixWorld();
    this._projScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this._frustum.setFromProjectionMatrix(this._projScreen);

    const camPos = camera.position;
    const px = playerPos.x;
    const pz = playerPos.z;

    const visibleList = [];
    let culledCount = 0;
    let casters = 0;

    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      if (!a.visible) continue;

      const dxP = a.pos.x - px;
      const dzP = a.pos.z - pz;
      const distPlayer = Math.hypot(dxP, dzP);

      const dxC = a.pos.x - camPos.x;
      const dzC = a.pos.z - camPos.z;
      const distCam = Math.hypot(dxC, dzC);

      this._sphere.center.set(a.pos.x, (a.pos.y || 0) + 0.9, a.pos.z);
      const inFrustum = a.priority || distPlayer < 4.5 || this._frustum.intersectsSphere(this._sphere);

      if (!inFrustum) {
        culledCount++;
        let st = this._animState.get(a.id);
        if (!st) {
          st = { tier: 'culled', interval: Infinity, accum: 0, castShadow: false };
          this._animState.set(a.id, st);
        } else {
          st.tier = 'culled';
          st.interval = Infinity;
          st.accum = 0;
          st.castShadow = false;
        }
        if (a.model) {
          a.model.visible = false;
          if (!a.ref?.bt29) this._setCastShadow(a.model, false);
        }
        continue;
      }

      visibleList.push({ a, distPlayer, distCam });
    }

    // Sort visible actors: priority first, then closest to camera
    visibleList.sort((x, y) => {
      if (x.a.priority !== y.a.priority) return x.a.priority ? -1 : 1;
      return x.distCam - y.distCam;
    });

    let fullCount = 0;
    let midCount = 0;
    let farCount = 0;

    for (let rank = 0; rank < visibleList.length; rank++) {
      const { a, distPlayer, distCam } = visibleList[rank];
      let tier = 'far';
      let interval = FAR_ANIM_INTERVAL;

      if (a.priority || rank < ranks.full) {
        tier = 'full';
        interval = 0;
        fullCount++;
      } else if (distCam <= MID_ANIM_DIST && rank < ranks.mid) {
        tier = 'mid';
        interval = MID_ANIM_INTERVAL;
        midCount++;
      } else {
        tier = 'far';
        interval = FAR_ANIM_INTERVAL;
        farCount++;
      }

      const wantShadow = distPlayer <= NEAR_SHADOW_DIST;
      if (wantShadow && a.model) casters++;
      if (a.model) {
        a.model.visible = true;
        if (!a.ref?.bt29) this._setCastShadow(a.model, wantShadow);   // Build 29 people: FarBody.js
      }

      let st = this._animState.get(a.id);
      if (!st) {
        st = { tier, interval, accum: 0, castShadow: wantShadow };
        this._animState.set(a.id, st);
      } else {
        if (st.tier === 'culled' && tier !== 'culled') st.accum = 0;
        st.tier = tier;
        st.interval = interval;
        st.castShadow = wantShadow;
      }
    }

    this.tiers = { full: fullCount, mid: midCount, far: farCount, culled: culledCount };
    this.shadowCasters = casters;
  }

  /**
   * Animation LOD gate. Accumulates dt so throttled 15 Hz / 5 Hz mixers
   * advance at exact real-time speed with zero slow-motion drift.
   */
  shouldStepAnim(actorId, dt) {
    if (!this.enabled) return { run: true, dt, tier: 'full' };
    const st = this._animState.get(actorId);
    if (!st) return { run: true, dt, tier: 'full' };
    if (st.tier === 'culled') return { run: false, dt: 0, tier: 'culled' };
    if (st.interval <= 0) {
      const step = st.accum + dt;
      st.accum = 0;
      return { run: true, dt: step, tier: 'full' };
    }
    st.accum += dt;
    if (st.accum >= st.interval) {
      const step = st.accum;
      st.accum = 0;
      return { run: true, dt: step, tier: st.tier };
    }
    return { run: false, dt: 0, tier: st.tier };
  }

  /**
   * Staggered 20 Hz AI decision tick gate.
   * Spreads AI perception/steering across 3 frame buckets while accumulating exact dt.
   */
  shouldTickAI(key, bucketIndex, dt) {
    if (!this.enabled) return { tick: true, aiDt: dt };
    const prev = this._aiAccum.get(key) || 0;
    const acc = prev + dt;
    const inBucket = ((this._aiFrame + bucketIndex) % 3) === 0;
    if (acc >= AI_TICK_INTERVAL && inBucket) {
      this._aiAccum.set(key, 0);
      return { tick: true, aiDt: acc };
    }
    // Safety fallback if frame rate is low so AI never stalls
    if (acc >= AI_TICK_INTERVAL * 1.8) {
      this._aiAccum.set(key, 0);
      return { tick: true, aiDt: acc };
    }
    this._aiAccum.set(key, acc);
    return { tick: false, aiDt: 0 };
  }

  _rebuildGrid(actors) {
    this._grid.clear();
    let count = 0;
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      if (!a.visible) continue;
      const cx = Math.floor(a.pos.x / CELL_SIZE);
      const cz = Math.floor(a.pos.z / CELL_SIZE);
      const key = `${cx},${cz}`;
      let cell = this._grid.get(key);
      if (!cell) {
        cell = [];
        this._grid.set(key, cell);
      }
      cell.push(a);
      count++;
    }
    this._gridEntityCount = count;
  }

  /**
   * Fast 6m spatial hash radius query.
   */
  queryRadius(x, z, radius, kindFilter = null) {
    const out = [];
    const rSq = radius * radius;
    const minX = Math.floor((x - radius) / CELL_SIZE);
    const maxX = Math.floor((x + radius) / CELL_SIZE);
    const minZ = Math.floor((z - radius) / CELL_SIZE);
    const maxZ = Math.floor((z + radius) / CELL_SIZE);

    for (let cx = minX; cx <= maxX; cx++) {
      for (let cz = minZ; cz <= maxZ; cz++) {
        const cell = this._grid.get(`${cx},${cz}`);
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const a = cell[i];
          if (kindFilter && a.kind !== kindFilter) continue;
          const dx = a.pos.x - x;
          const dz = a.pos.z - z;
          if (dx * dx + dz * dz <= rSq) {
            out.push(a);
          }
        }
      }
    }
    return out;
  }

  /**
   * 250 ms quantised Line-of-Sight raycast cache.
   */
  hasLineOfSight(entityId, ax, az, bx, bz, raycastFn) {
    if (!this.enabled) {
      this.losDirect++;
      return raycastFn(ax, az, bx, bz);
    }
    const now = performance.now();
    const key = `${entityId}:${Math.round(ax * 2)},${Math.round(az * 2)}>${Math.round(bx * 2)},${Math.round(bz * 2)}`;
    const hit = this._losCache.get(key);
    if (hit && (now - hit.t) < LOS_TTL_MS) {
      this.losHits++;
      return hit.v;
    }
    const v = raycastFn(ax, az, bx, bz);
    this.losMisses++;
    if (this._losCache.size > 512) {
      this._losCache.clear();
    }
    this._losCache.set(key, { v, t: now });
    return v;
  }

  getStats() {
    return {
      enabled: this.enabled,
      crowdTarget: this.crowdTarget,
      totalTracked: this.totalTracked,
      tiers: { ...this.tiers },
      shadowCasters: this.shadowCasters,
      losHits: this.losHits,
      losMisses: this.losMisses,
      losDirect: this.losDirect,
      gridCells: this._grid.size,
      gridEntities: this._gridEntityCount,
    };
  }
}
