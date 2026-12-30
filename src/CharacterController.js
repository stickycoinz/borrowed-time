import {zone} from './ShipSound.js?v=20261223-wheel1';
import { FAIR, HOME } from './Place.js?v=20261223-wheel1';
import { THREE } from './three.js?v=20261223-wheel1';
import { AnimationController } from './AnimationController.js?v=20261223-wheel1';
import { ARA_ENABLED, AraPlayerController } from './AraCharacters.js?v=20261223-wheel1';

// Clear wide red-carpeted aisle at the Dining Saloon arcade entrance (avoids Fluted pier.002 & Chair.001 at raw D.saloon.entry)
export const CLEAR_SPAWN_POS = FAIR ? [-66, 0, 3] : [0.95, 0, 6.40];

export class CharacterController {
  constructor(parentGroup, shipLoader, collisionWorld, deckManager) {
    this.shipLoader = shipLoader;
    this.collisionWorld = collisionWorld;
    this.deckManager = deckManager;

    this.root = new THREE.Group();
    this.root.name = 'PlayerRoot';
    parentGroup.add(this.root);

    this.modelSlot = new THREE.Group();
    this.root.add(this.modelSlot);

    this.anim = ARA_ENABLED ? new AraPlayerController(this.modelSlot, () => new AnimationController(this.modelSlot)) : new AnimationController(this.modelSlot);

    const shadowGeo = new THREE.CircleGeometry(0.36, 20);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x050709,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.position.y = 0.015;
    this.root.add(this.contactShadow);

    this.walkSpeed = 1.6;
    this.briskSpeed = 2.0;   // the walk clip covers ~1.48 m a cycle: 2.4 m/s played it at its 1.6x cap (shuffling)
    this.runSpeed = 4.9;
    this.crouchSpeed = 1.0;
    this.capsuleRadius = 0.28;

    this.velocity = new THREE.Vector3();
    this.speed = 0;
    this.facing = Math.PI; // Hand-Rigs +Z forward -> Math.PI faces Bow (-Z)
    this.isCrouching = false;
    this.isRunning = false;
    this.isWalkingSlow = false;
    this.isHiding = false;
    this.activeStair = null;
    this.inLift = false;

    this.currentDeck = HOME;
    this.currentRoom = null;
  }

  async init(rigId = (ARA_ENABLED ? 'ara-gentleman' : '0-Dinner-jacket')) {
    await this.anim.loadRig(rigId);
    // Spawn in the clear wide aisle overlooking both the Dining Saloon and Grand Staircase
    this.teleport(CLEAR_SPAWN_POS[0], CLEAR_SPAWN_POS[1], CLEAR_SPAWN_POS[2], Math.PI, HOME);
  }

  get role() {
    return this.anim.currentSpec?.role || 'passenger';
  }

  get position() {
    return this.root.position;
  }

  get height() {
    return this.anim.modelHeight;
  }

  teleport(x, y, z, heading = Math.PI, deckId = null) {
    this.shelter=undefined;this.root.position.set(x, y, z);
    this.velocity.set(0, 0, 0);
    this.speed = 0;
    this.facing = heading;
    this.modelSlot.rotation.y = heading;
    this.activeStair = null;
    this.isHiding = false;
    this.modelSlot.visible = true;
    this.contactShadow.visible = true;
    this.currentDeck = deckId || this.shipLoader.getDeckAtY(y);
    this.currentRoom = this.shipLoader.getRoomAt(this.currentDeck, x, z);
    this.deckManager.activateDeck(this.currentDeck);
  }

  setHiding(flag) {
    if(!flag&&this.shelter){this.position.copy(this.shelter.exit);this.shelter=undefined}
    this.isHiding = flag;
    this.modelSlot.visible = !flag;
    this.contactShadow.visible = !flag;
    if (flag) {
      this.velocity.set(0, 0, 0);
      this.speed = 0;
    }
  }

  update(dt, keys, cameraYaw, liftState, audioManager) {
    if (this.isHiding) {
      this.anim.update(dt, 0, false, 0);
      return;
    }

    let fwd = 0;
    let strafe = 0;
    if (keys['KeyW']) fwd += 1;
    if (keys['KeyS']) fwd -= 1;
    if (keys['KeyA']) strafe -= 1;
    if (keys['KeyD']) strafe += 1;

    this.isCrouching = !!keys['KeyC'];
    this.isRunning = !this.isCrouching && !!(keys['ShiftLeft'] || keys['ShiftRight']);

    this.isWalkingSlow=!!keys.Space&&!this.isRunning;
    let targetSpeed = 0;
    let desiredX = 0;
    let desiredZ = 0;

    if (fwd !== 0 || strafe !== 0) {
      const len = Math.hypot(fwd, strafe);
      fwd /= len;
      strafe /= len;

      targetSpeed = this.isCrouching
        ? this.crouchSpeed
        : (this.isRunning ? this.runSpeed : (this.isWalkingSlow ? this.walkSpeed : this.pace ?? this.briskSpeed));

      if(this.dragging){targetSpeed=Math.min(targetSpeed,1.14);this.isRunning=false}
      // Camera-relative movement: yaw=0 faces -Z (bow), right is +X
      const sinY = Math.sin(cameraYaw);
      const cosY = Math.cos(cameraYaw);
      if(this.autoSpeed)targetSpeed=this.autoSpeed;else if(keys.KeyK&&this.kSlow!==false&&!this.isRunning)targetSpeed=Math.min(1.47,targetSpeed);
      if(this.smoked){targetSpeed=Math.min(targetSpeed,1.3);this.isRunning=false}   // coughing (Powers.js)
      targetSpeed *= this.wade ?? 1;   // flooded decks (ShipTilt)
      desiredX = (-sinY * fwd + cosY * strafe) * targetSpeed;
      desiredZ = (-cosY * fwd - sinY * strafe) * targetSpeed;
    }
    // A sinking ship slopes: downhill is pushed, standing still you creep (ShipTilt sets slope).
    // Walking, the part of the push along your path speeds you downhill in full and slows you uphill by half;
    // the sideways part is cut to 30% so it no longer pins you against lifeboats and rails. Standing, you
    // creep at 35%. (Before, the full push applied whenever you were sliding faster than 0.2 m/s, so you
    // could never stand still and walking uphill lost up to half your speed.)
    if (this.slope) {
      const sx = this.slope.x, sz = this.slope.z, m = Math.hypot(desiredX, desiredZ);
      if (m > 0.01) {
        const ux = desiredX / m, uz = desiredZ / m, along = sx * ux + sz * uz;
        const a = along > 0 ? along : along * 0.5, px = sx - along * ux, pz = sz - along * uz;
        desiredX += ux * a + px * 0.3; desiredZ += uz * a + pz * 0.3;
      } else { desiredX += sx * 0.35; desiredZ += sz * 0.35; }
    }

    // Crisp, grounded acceleration & deceleration
    const accel = (fwd !== 0 || strafe !== 0) ? 16.0 : 18.0;
    const blend = Math.min(1, dt * accel);
    this.velocity.x += (desiredX - this.velocity.x) * blend;
    this.velocity.z += (desiredZ - this.velocity.z) * blend;

    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (horizSpeed < 0.025 && targetSpeed === 0) {
      this.velocity.x = 0;
      this.velocity.z = 0;
    }

    const pos = this.root.position;
    const oldX = pos.x;
    const oldZ = pos.z;

    this.inLift = liftState ? liftState.isPointInCab(pos.x, pos.y, pos.z) : false;
    if (this.inLift && liftState && liftState.moving) {
      pos.y = liftState.cabY;
    }

    let nextX = pos.x + this.velocity.x * dt;
    let nextZ = pos.z + this.velocity.z * dt;

    if(this.inLift && (liftState.moving||liftState.waiting)){nextX=pos.x;nextZ=pos.z}
    let stairSample = this.collisionWorld.sampleStairHeight(nextX, pos.y, nextZ, 0.24);
    if(stairSample){
      const other=stairSample.stair.from_deck===this.currentDeck?stairSample.stair.to_deck:stairSample.stair.from_deck
      if(!this.shipLoader.floors.get(other).every(id=>this.shipLoader.loadedChunks.has(id))){
        nextX=pos.x;nextZ=pos.z;stairSample=null
      }
    }
    this.activeStair = stairSample ? stairSample.stair : null;

    const resolved = this.collisionWorld.resolveCapsuleXZ(
      nextX,
      pos.y,
      nextZ,
      this.capsuleRadius,
      this.height,
      this.activeStair,
      false
    );
    pos.x = resolved.x;
    pos.z = resolved.z;

    // Actual realized speed (prevents walking-in-place animation when pushing into a wall)
    const realizedDisp = Math.hypot(pos.x - oldX, pos.z - oldZ);
    this.speed = dt > 0.0001 ? Math.min(Math.hypot(this.velocity.x, this.velocity.z), realizedDisp / dt) : 0;

    if (this.inLift && liftState) {
      pos.y = liftState.cabY;
    } else if (stairSample) {
      pos.y += (stairSample.y - pos.y) * Math.min(1, dt * 24);
    } else {
      const nearestDeck = this.shipLoader.getDeckAtY(pos.y);
      const deckFloor = this.shipLoader.getDeckFloor(nearestDeck);
      pos.y += (deckFloor - pos.y) * Math.min(1, dt * 18);
    }

    const newDeck = this.shipLoader.getDeckAtY(pos.y);
    if (newDeck !== this.currentDeck) {
      this.currentDeck = newDeck;
      this.deckManager.activateDeck(newDeck);
    }
    this.currentRoom = this.shipLoader.getRoomAt(this.currentDeck, pos.x, pos.z);

    // Smooth character facing toward desired movement direction
    let turnRate = 0;
    if (horizSpeed > 0.14) {
      const targetAngle = Math.atan2(this.velocity.x, this.velocity.z);
      let diff = targetAngle - this.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const step = diff * Math.min(1, dt * 13);
      turnRate = step / Math.max(dt, 0.001);
      this.facing += step;
      this.modelSlot.rotation.y = this.facing;
    }

    const footstep = this.rolling && this.anim.actBT29(dt, 'Roll') ? false : this.anim.update(dt, this.speed, this.isCrouching, this.isRunning, turnRate);
    if (footstep && audioManager) {
      const {surface}=zone(this.currentDeck,this.currentRoom,this.activeStair,this.inLift);
      const intensity = this.isRunning ? 1.0 : (this.isCrouching ? 0.35 : 0.65);
      audioManager.playFootstep(intensity, surface);
    }
  }
}
