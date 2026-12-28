import { THREE } from './three.js?v=20261223-wheel1';

const CELL_SIZE = 4.0;

/**
 * Spatial-hashed AABB CollisionWorld over all 3,939 ship.json v11 colliders,
 * 20 continuous authored stair ramps, dynamic doors, sliding lift gates, and moving lift cab.
 */
export class CollisionWorld {
  constructor(shipLoader) {
    this.shipLoader = shipLoader;
    this.allColliders = [];
    this.collidersById = new Map();
    this.blockingGrid = new Map(); // "deck|cx|cz" -> collider[]
    this.floorGrid = new Map();    // "deck|cx|cz" -> collider[]
    this.dynamicColliders = [];
    this.liftCabColliders = [];
    this.stairs = [];

    this.debugGroup = new THREE.Group();
    this.debugGroup.name = 'CollisionDebug';
    this.debugGroup.visible = false;
    this._debugDeck = null;

    this._init();
  }

  _init() {
    const data = this.shipLoader.data;
    this.stairs = (data.stairs || []).map((st) => {
      const bx = st.bottom[0], by = st.bottom[1], bz = st.bottom[2];
      const tx = st.top[0], ty = st.top[1], tz = st.top[2];
      const dx = tx - bx, dz = tz - bz;
      const runLen = Math.hypot(dx, dz) || 1;
      const dirX = dx / runLen;
      const dirZ = dz / runLen;
      const perpX = -dirZ;
      const perpZ = dirX;
      return {
        ...st,
        bx, by, bz, tx, ty, tz,
        runLen, dirX, dirZ, perpX, perpZ,
        halfW: (st.width || 2.0) * 0.5,
      };
    });

    for (const raw of data.colliders || []) {
      const c = {
        ...raw,
        minX: raw.center[0] - raw.size[0] * 0.5,
        maxX: raw.center[0] + raw.size[0] * 0.5,
        minY: raw.center[1] - raw.size[1] * 0.5,
        maxY: raw.center[1] + raw.size[1] * 0.5,
        minZ: raw.center[2] - raw.size[2] * 0.5,
        maxZ: raw.center[2] + raw.size[2] * 0.5,
        baseCenter: [...raw.center],
        active: true,
        // Structural occluder flag: only tall walls, closed doors, and full-height bulkheads/columns
        // should block the third-person camera — NOT low chairs, tables, or railings!
        occludesCamera: raw.type === 'wall' || raw.type === 'dynamic' || (raw.type === 'solid' && raw.size[1] >= 1.45),
      };
      this.allColliders.push(c);
      this.collidersById.set(c.id, c);

      if (c.moves_with === 'lift.forward.cab') {
        this.liftCabColliders.push(c);
        continue;
      }

      if (c.type === 'dynamic') {
        this.dynamicColliders.push(c);
        this._insertGrid(this.blockingGrid, c);
      } else if (c.type === 'floor') {
        this._insertGrid(this.floorGrid, c);
      } else if (c.type === 'wall' || c.type === 'solid' || c.type === 'railing') {
        this._insertGrid(this.blockingGrid, c);
      }
    }
  }

  /** Add a solid box after load (set dressing). Same shape as a ship.json collider. */
  addSolid(raw) {
    const c = { ...raw,
      minX: raw.center[0] - raw.size[0] * 0.5, maxX: raw.center[0] + raw.size[0] * 0.5,
      minY: raw.center[1] - raw.size[1] * 0.5, maxY: raw.center[1] + raw.size[1] * 0.5,
      minZ: raw.center[2] - raw.size[2] * 0.5, maxZ: raw.center[2] + raw.size[2] * 0.5,
      baseCenter: [...raw.center], active: true, occludesCamera: raw.size[1] >= 1.45 };
    this.allColliders.push(c);
    this.collidersById.set(c.id, c);
    this._insertGrid(this.blockingGrid, c);
    return c;
  }

  _insertGrid(grid, c) {
    const deck = c.deck || 'D';
    const x0 = Math.floor(c.minX / CELL_SIZE);
    const x1 = Math.floor(c.maxX / CELL_SIZE);
    const z0 = Math.floor(c.minZ / CELL_SIZE);
    const z1 = Math.floor(c.maxZ / CELL_SIZE);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const key = `${deck}|${cx}|${cz}`;
        let arr = grid.get(key);
        if (!arr) { arr = []; grid.set(key, arr); }
        arr.push(c);
      }
    }
  }

  _queryGrid(grid, deck, x, z, radius) {
    const x0 = Math.floor((x - radius) / CELL_SIZE);
    const x1 = Math.floor((x + radius) / CELL_SIZE);
    const z0 = Math.floor((z - radius) / CELL_SIZE);
    const z1 = Math.floor((z + radius) / CELL_SIZE);
    const out = [];
    const seen = new Set();
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const arr = grid.get(`${deck}|${cx}|${cz}`);
        if (!arr) continue;
        for (const c of arr) {
          if (!seen.has(c)) {
            seen.add(c);
            out.push(c);
          }
        }
      }
    }
    return out;
  }

  // Exact segment vs structural boxes, also used by eyes, reach checks and the camera.
  sight(deck,a,b,pad=0,ignore=null){
    let first=1
    const dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y
    for(const c of this._queryGrid(this.blockingGrid,deck,(a.x+b.x)/2,(a.z+b.z)/2,Math.max(Math.abs(dx),Math.abs(dz))/2+pad+.01)){
      if(!c.active||!c.occludesCamera||ignore&&(c.id==='col.'+ignore.leaf||c.id==='col.'+ignore.leaf2))continue
      let near=0,far=1
      for(const [p,v,min,max] of [[a.x,dx,c.minX,c.maxX],[a.z,dz,c.minZ,c.maxZ],[a.y,dy,c.minY,c.maxY]]){
        if(Math.abs(v)<1e-7){if(p<min-pad||p>max+pad){far=-1;break}}
        else{const u=(min-pad-p)/v,w=(max+pad-p)/v;near=Math.max(near,Math.min(u,w));far=Math.min(far,Math.max(u,w))}
        if(far<near)break
      }
      if(far>=near)first=Math.min(first,near)
    }
    return first
  }
  setDoorColliderOpen(portalId, isOpen) {
    const portal = this.shipLoader.portalsById.get(portalId);
    if (!portal) return;
    const names = [
      portal.leaf ? `col.${portal.leaf}` : null,
      portal.leaf2 ? `col.${portal.leaf2}` : null,
      `col.Door ${portalId}`,
    ].filter(Boolean);
    for (const n of names) {
      const c = this.collidersById.get(n);
      if (c) c.active = !isOpen;
    }
  }

  setLiftGateOpen(deckId, isOpen) {
    const c = this.collidersById.get(`col.Lift gate ${deckId}`);
    if (c) c.active = !isOpen;
  }

  updateLiftCabY(cabY) {
    for (const c of this.liftCabColliders) {
      c.center[1] = c.baseCenter[1] + cabY;
      c.minY = c.center[1] - c.size[1] * 0.5;
      c.maxY = c.center[1] + c.size[1] * 0.5;
    }
  }

  sampleStairHeight(x, y, z, margin = 0.22) {
    let best = null;
    let bestErr = Infinity;
    for (const st of this.stairs) {
      if (y < st.by - 1.1 || y > st.ty + 1.1) continue;
      const vx = x - st.bx;
      const vz = z - st.bz;
      const along = vx * st.dirX + vz * st.dirZ;
      const across = Math.abs(vx * st.perpX + vz * st.perpZ);
      if (across > st.halfW - 0.05) continue;
      if (along < -margin || along > st.runLen + margin) continue;

      const t = Math.max(0, Math.min(1, along / st.runLen));
      const rampY = st.by + (st.ty - st.by) * t;
      const err = Math.abs(rampY - y);
      if (err < 1.15 && err < bestErr) {
        bestErr = err;
        best = { stair: st, y: rampY, t };
      }
    }
    return best;
  }

  resolveCapsuleXZ(x, y, z, radius = 0.30, height = 1.72, onStair = null, ignoreLiftCab = false) {
    let rx = x;
    let rz = z;
    const capBottom = y + 0.28;
    const capTop = y + height - 0.08;

    const decks = new Set([this.shipLoader.getDeckAtY(y)]);
    if (onStair) {
      decks.add(onStair.from_deck);
      decks.add(onStair.to_deck);
    }

    const candidates = [];
    for (const d of decks) {
      const list = this._queryGrid(this.blockingGrid, d, rx, rz, radius + 0.35);
      for (const c of list) candidates.push(c);
    }
    if (!ignoreLiftCab) {
      for (const c of this.liftCabColliders) {
        if (c.id !== 'col.Lift cab floor' && c.id !== 'col.Lift cab roof') {
          candidates.push(c);
        }
      }
    }

    for (let iter = 0; iter < 3; iter++) {
      for (const c of candidates) {
        if (!c.active) continue;
        if (capTop <= c.minY || capBottom >= c.maxY) continue;

        const closestX = Math.max(c.minX, Math.min(rx, c.maxX));
        const closestZ = Math.max(c.minZ, Math.min(rz, c.maxZ));
        const dx = rx - closestX;
        const dz = rz - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            rx += (dx / dist) * push;
            rz += (dz / dist) * push;
          } else {
            const penLeft = Math.abs(rx - c.minX);
            const penRight = Math.abs(c.maxX - rx);
            const penBack = Math.abs(rz - c.minZ);
            const penFront = Math.abs(c.maxZ - rz);
            const minPen = Math.min(penLeft, penRight, penBack, penFront);
            if (minPen === penLeft) rx = c.minX - radius;
            else if (minPen === penRight) rx = c.maxX + radius;
            else if (minPen === penBack) rz = c.minZ - radius;
            else rz = c.maxZ + radius;
          }
        }
      }
    }

    return { x: rx, z: rz };
  }

  /**
   * Sphere-cast for ThirdPersonCamera occlusion against STRUCTURAL occluders only
   * (walls, closed doors, tall bulkheads >= 1.45 m). Ignores low chairs, tables, and railings
   * so dining furniture never violently slams the camera into the player's head.
   */
  castCameraRay(origin, target, sphereRadius = 0.16, structuralOnly = true) {
    const dir = new THREE.Vector3().subVectors(target, origin);
    const totalLen = dir.length();
    if (totalLen < 0.05) return 1.0;

    const deckA = this.shipLoader.getDeckAtY(origin.y);
    const deckB = this.shipLoader.getDeckAtY(target.y);
    const decks = deckA === deckB ? [deckA] : [deckA, deckB];

    const midX = (origin.x + target.x) * 0.5;
    const midZ = (origin.z + target.z) * 0.5;
    const queryR = totalLen * 0.5 + sphereRadius + 0.5;

    const cols = [];
    for (const d of decks) {
      for (const c of this._queryGrid(this.blockingGrid, d, midX, midZ, queryR)) {
        if (!c.active) continue;
        if (structuralOnly && !c.occludesCamera) continue;
        cols.push(c);
      }
    }

    const steps = Math.max(8, Math.ceil(totalLen / 0.14));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const px = origin.x + dir.x * t;
      const py = origin.y + dir.y * t;
      const pz = origin.z + dir.z * t;

      for (const c of cols) {
        if (py + sphereRadius < c.minY || py - sphereRadius > c.maxY) continue;
        if (px + sphereRadius > c.minX && px - sphereRadius < c.maxX &&
            pz + sphereRadius > c.minZ && pz - sphereRadius < c.maxZ) {
          return Math.max(0.12, (i - 1) / steps);
        }
      }
    }
    return 1.0;
  }

  /**
   * Measures lateral structural wall clearance (ignoring chairs/tables/columns) for smooth corridor tightening.
   */
  measureLateralClearance(pos, rightVec, maxDist = 2.4) {
    const pLeft = pos.clone().addScaledVector(rightVec, -maxDist);
    const pRight = pos.clone().addScaledVector(rightVec, maxDist);
    const leftT = this.castCameraRay(pos, pLeft, 0.14, true);
    const rightT = this.castCameraRay(pos, pRight, 0.14, true);
    return {
      left: leftT * maxDist,
      right: rightT * maxDist,
      width: (leftT + rightT) * maxDist,
    };
  }

  toggleDebug(deckId) {
    this.debugGroup.visible = !this.debugGroup.visible;
    if (this.debugGroup.visible) this.rebuildDebugForDeck(deckId);
    return this.debugGroup.visible;
  }

  rebuildDebugForDeck(deckId) {
    if (!this.debugGroup.visible && this._debugDeck === deckId) return;
    this._debugDeck = deckId;
    while (this.debugGroup.children.length) {
      const ch = this.debugGroup.children.pop();
      if (ch.geometry) ch.geometry.dispose();
    }
    const mat = new THREE.MeshBasicMaterial({ color: 0x79eee0, wireframe: true, transparent: true, opacity: 0.25 });
    for (const c of this.allColliders) {
      if (c.deck !== deckId || c.type === 'floor' || !c.active) continue;
      const geo = new THREE.BoxGeometry(c.size[0], c.size[1], c.size[2]);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(c.center[0], c.center[1], c.center[2]);
      this.debugGroup.add(m);
    }
  }
}
