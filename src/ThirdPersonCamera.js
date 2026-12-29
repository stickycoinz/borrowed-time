import { prefs } from './Keys.js?v=20261223-wheel1';
import {peek} from './Conceal.js?v=20261223-wheel1'
import { THREE } from './three.js?v=20261223-wheel1';

/**
 * Grounded AAA social-stealth third-person camera:
 * - True spherical orbit around shoulder pivot (mouse right = turn right, mouse up = look up)
 * - Structural-only raycast occlusion (chairs/tables never slam camera into player's head)
 * - Floor & ceiling height clamps (never clips under floor or above deck ceiling)
 * - Smooth corridor tightening without whipsaw
 * - Clean character opacity fade (< 1.15 m -> hidden < 0.52 m so collar/head never clips)
 */
export class ThirdPersonCamera {
  constructor(camera, collisionWorld) {
    this.camera = camera;
    this.collisionWorld = collisionWorld;

    this.camera.fov = 55;
    this.camera.updateProjectionMatrix();

    this.yaw = 0; // 0 = looking toward Bow (-Z)
    this.pitch = 0.16; // gentle downward over-the-shoulder framing
    this.freeLookYawOffset = 0;
    this.isFreeLook = false;

    this.desiredDistance = 2.4;
    this.minDistance = 0.45;
    this.maxDistance = 4.0;
    this.currentDistance = 2.4;

    this.shoulderSide = 1; // +1 right shoulder, -1 left shoulder
    this.baseShoulderOffset = 0.42;
    this.currentShoulder = 0.42;

    this.baseTargetHeight = 1.52;
    this.crouchTargetHeight = 1.10;
    this.currentTargetHeight = 1.52;

    this.smoothPivot = new THREE.Vector3();
    this._smoothNarrow = 1.0;
    this._initialized = false;
  }

  snapTo(playerPos, camYaw = 0) {
    this.yaw = camYaw;
    this.pitch = 0.16;
    this.freeLookYawOffset = 0;
    this.currentDistance = this.desiredDistance;
    this._smoothNarrow = 1.0;
    this.smoothPivot.set(playerPos.x, playerPos.y + this.baseTargetHeight, playerPos.z);
    this._initialized = false;
  }

  toggleShoulder() {
    this.shoulderSide = -this.shoulderSide;
    return this.shoulderSide;
  }

  adjustDistance(deltaWheel) {
    // Scroll UP (deltaY < 0) = zoom IN (smaller distance); scroll DOWN (deltaY > 0) = zoom OUT
    this.desiredDistance = Math.max(
      this.minDistance,
      Math.min(this.maxDistance, this.desiredDistance + Math.sign(deltaWheel) * 0.22)
    );
  }

  rotate(deltaX, deltaY, freeLook = false) {
    // Chrome on Windows now and then reports a leap the hand never made. A quick turn is not one: it is judged by how long it
    // took, and by whether the hand was already going that way, or a fast flick on a slow frame would be thrown away.
    const now = performance.now(), far = Math.hypot(deltaX, deltaY), took = Math.min(80, now - (this.moved || 0)), was = this.swing || [0, 0]; this.moved = now;
    const same = took < 80 && deltaX * was[0] + deltaY * was[1] > 0 && far < 5 * Math.hypot(...was); this.swing = [deltaX, deltaY];
    if (far > Math.max(160, took * 20) && !same) { this.swing = was; return; }
    const sens = 0.0024 * prefs.look; if (prefs.invertX) deltaX = -deltaX; if (prefs.invertY) deltaY = -deltaY;
    if (freeLook) {
      this.freeLookYawOffset -= deltaX * sens;
      this.freeLookYawOffset = Math.max(-2.4, Math.min(2.4, this.freeLookYawOffset));
    } else {
      this.yaw -= deltaX * sens;
    }
    // Mouse UP (deltaY < 0) -> lower pitch -> camera tilts UP; Mouse DOWN (deltaY > 0) -> higher pitch -> camera tilts DOWN
    this.pitch = Math.max(-0.62, Math.min(0.92, this.pitch + deltaY * sens));
  }

  getSteeringYaw() {
    return this.yaw;
  }

  getForwardXZ() {
    const activeYaw = this.yaw + this.freeLookYawOffset;
    return { x: -Math.sin(activeYaw), z: -Math.cos(activeYaw) };
  }

  update(dt, player, keys) {
    this.isFreeLook = !!(keys['AltLeft'] || keys['AltRight']);
    if (!this.isFreeLook && Math.abs(this.freeLookYawOffset) > 0.001) {
      this.freeLookYawOffset += (0 - this.freeLookYawOffset) * Math.min(1, dt * 8);
    }

    // Keyboard look fallback (accessibility & headless tests)
    if (keys['ArrowLeft']) this.yaw += 2.0 * dt;
    if (keys['ArrowRight']) this.yaw -= 2.0 * dt;
    if (keys['ArrowUp']) this.pitch = Math.max(-0.62, this.pitch - 1.3 * dt);
    if (keys['ArrowDown']) this.pitch = Math.min(0.92, this.pitch + 1.3 * dt);

    if(peek(this,player))return;
    const activeYaw = this.yaw + this.freeLookYawOffset;
    const sinY = Math.sin(activeYaw);
    const cosY = Math.cos(activeYaw);
    const cosP = Math.cos(this.pitch);
    const sinP = Math.sin(this.pitch);

    const targetH = player.dragging?.74:player.isCrouching
      ? this.crouchTargetHeight
      : (player.activeStair ? 1.44 : this.baseTargetHeight);
    this.currentTargetHeight += (targetH - this.currentTargetHeight) * Math.min(1, dt * 9);

    const rawPivot = new THREE.Vector3(
      player.position.x,
      player.position.y + this.currentTargetHeight,
      player.position.z
    );

    const two = this.pair;   // a fight: the picture is of both of them (Ring.js)
    if (two) rawPivot.lerp(new THREE.Vector3(two.at.x, player.position.y + 1.26, two.at.z), two.k);

    if (!this._initialized) {
      this.smoothPivot.copy(rawPivot);
      this._initialized = true;
    } else {
      this.smoothPivot.lerp(rawPivot, Math.min(1, dt * 18));
    }

    const rightVec = new THREE.Vector3(cosY, 0, -sinY);

    // Shoulder offset that never puts the boom inside a wall: probe sideways (plus the camera's own radius)
    // and ease the offset toward what's free, before the camera gets there. Shrinks quickly, grows back
    // slowly, so walking past a doorway doesn't make the view sway.
    const side = this.shoulderSide;
    const probe = this.baseShoulderOffset + 0.34;
    const sideGoal = this.smoothPivot.clone().addScaledVector(rightVec, side * probe);
    const freeSide = probe * this.collisionWorld.castCameraRay(this.smoothPivot, sideGoal, 0.14, true);
    const allowed = Math.max(0, Math.min(this.baseShoulderOffset, freeSide - 0.30));
    const targetShoulder = side * allowed * (1 - (two?.k || 0));
    const shrinking = Math.abs(targetShoulder) < Math.abs(this.currentShoulder);
    this.currentShoulder += (targetShoulder - this.currentShoulder) * Math.min(1, dt * (shrinking ? 14 : 4));
    const shoulderOrigin = this.smoothPivot.clone().addScaledVector(rightVec, this.currentShoulder);

    const corridorMaxDist = player.inLift ? 1.05 : two ? this.desiredDistance + (Math.max(two.far, this.desiredDistance) - this.desiredDistance) * two.k : this.desiredDistance;

    // Spherical orbit vector behind shoulderOrigin
    const backDir = new THREE.Vector3(sinY * cosP, sinP, cosY * cosP);
    const desiredCamPos = shoulderOrigin.clone().addScaledVector(backDir, corridorMaxDist);

    const deckFloor = player.shipLoader.getDeckFloor(player.currentDeck);
    if (!player.activeStair) {
      desiredCamPos.y = Math.max(deckFloor + 0.42, desiredCamPos.y);
      if (player.currentDeck !== 'Boat') {
        desiredCamPos.y = Math.min(desiredCamPos.y, deckFloor + 2.80);
      }
    }

    // Structural-only sphere-cast occlusion. The probe sphere is wider than the camera so the boom starts
    // pulling in a little before contact; in fast (~60 ms), out slowly (~0.5 s), never in one frame.
    const hitT = this.collisionWorld.castCameraRay(shoulderOrigin, desiredCamPos, 0.24, true);
    const safeDist = Math.max(this.minDistance, corridorMaxDist * hitT - (hitT < 0.99 ? 0.06 : 0));

    const distRate = safeDist < this.currentDistance ? Math.min(1, dt * 16) : Math.min(1, dt * 2.6);
    this.currentDistance += (safeDist - this.currentDistance) * distRate;

    const finalCamPos = shoulderOrigin.clone().addScaledVector(backDir, this.currentDistance);
    if (!player.activeStair) {
      finalCamPos.y = Math.max(deckFloor + 0.42, finalCamPos.y);
      if (player.currentDeck !== 'Boat') {
        finalCamPos.y = Math.min(finalCamPos.y, deckFloor + 2.82);
      }
    }

    const limit=this.collisionWorld.sight(player.currentDeck,rawPivot,finalCamPos,.175)
    if(limit<1)finalCamPos.lerpVectors(rawPivot,finalCamPos,Math.max(0,limit-.012))
    this.currentDistance=Math.min(this.currentDistance,rawPivot.distanceTo(finalCamPos))
    this.camera.position.copy(finalCamPos);

    // True spherical look target along forward aim vector so pitching up/down feels natural and crisp
    const fwdDir = new THREE.Vector3(-sinY * cosP, -sinP, -cosY * cosP);
    const lookTarget = shoulderOrigin.clone().addScaledVector(fwdDir, 6.0);
    this.camera.lookAt(lookTarget);

    // Smooth character fade (< 0.86 m starts fading; hidden below 0.52 m so lift/wall camera never clips neck)
    if (this.currentDistance < 0.52) {
      player.anim.setOpacity(0.0);
      player.modelSlot.visible = false;
    } else {
      if (!player.isHiding) player.modelSlot.visible = true;
      const fadeAlpha = this.currentDistance < 0.86   // nearer than this he is in the way; any farther a dithered fade is only white pinholes all over him
        ? Math.max(0.12, (this.currentDistance - 0.52) / (0.86 - 0.52))
        : 1.0;
      player.anim.setOpacity(fadeAlpha);
    }
  }
}
