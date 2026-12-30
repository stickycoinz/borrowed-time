import './Keys.js?v=20261223-wheel1';
import { Settings } from './Settings.js?v=20261223-wheel1';
import { Gun } from './Gun.js?v=20261223-wheel1';
import { Fists } from './Fists.js?v=20261223-wheel1';
import { Hands } from './Hands.js?v=20261223-wheel1';
import { Roll } from './Roll.js?v=20261223-wheel1';
import { Blows } from './Blows.js?v=20261223-wheel1';
import { installRetarget, everybody } from './BT29.js?v=20261223-wheel1';
import { ghost, makeBodies } from './FarBody.js?v=20261223-wheel1';
import { Graphics } from './Graphics.js?v=20261223-wheel1';
import { rehearse } from './Rehearse.js?v=20261223-wheel1';
import { Lens } from './Lens.js?v=20261223-wheel1';
let settings=null,lens,match=null,litHud=null;
import {crowdMixer,earshot} from './Crowds.js?v=20261223-wheel1';
import {deckMusic} from './DeckMusic.js?v=20261223-wheel1';
import {toggleDrag,stow,dragPose} from './Bodies.js?v=20261223-wheel1'
import {hands,grab,GRAB_ENABLED} from './Ambush.js?v=20261223-wheel1'
import {animateCabinets} from './Inspection.js?v=20261223-wheel1'
import {departures,trailHUD,register,showRegister} from './Departures.js?v=20261223-wheel1'
import {animateGuests,storyPose} from './Salon.js?v=20261223-wheel1'
import {club} from './Club.js?v=20261223-wheel1'
import {Raid} from './Raid.js?v=20261223-wheel1'
import {Takedown} from './Takedown.js?v=20261223-wheel1'
import { Force } from './Force.js?v=20261223-wheel1';
import {panel} from './RaidUI.js?v=20261223-wheel1'
let raid,drawRaid;
import {trial} from './Trial.js?v=20261223-wheel1'
import { voyage } from './Voyage.js?v=20261223-wheel1';
let stories;
import { FAIR, HOME } from './Place.js?v=20261223-wheel1';
import { installFair } from './FairGame.js?v=20261223-wheel1';
import { THREE, loadGLB, settled, fetchGLBBuffer } from './three.js?v=20261223-wheel1';
import { showCabins } from './Cabins.js?v=20261223-wheel1';
import { oneOfEach } from './Treasure.js?v=20261223-wheel1';
import { showUnderworld, furnishUnderworld } from './UnderworldRooms.js?v=20261223-wheel1';
import { PropPlacer } from './PropPlacer.js?v=20261223-wheel1';
import { PropSwap } from './PropSwap.js?v=20261223-wheel1';
import { ShipLoader } from './ShipLoader.js?v=20261223-wheel1';
import { DeckManager } from './DeckManager.js?v=20261223-wheel1';
import { CollisionWorld } from './CollisionWorld.js?v=20261223-wheel1';
import { CharacterController } from './CharacterController.js?v=20261223-wheel1';
import { ThirdPersonCamera } from './ThirdPersonCamera.js?v=20261223-wheel1';
import { HAND_RIGS_CATALOG } from './AnimationController.js?v=20261223-wheel1';
import { NavigationSystem } from './NavigationSystem.js?v=20261223-wheel1';
import { NPCManager } from './NPCManager.js?v=20261223-wheel1';
import { InteractionManager } from './InteractionManager.js?v=20261223-wheel1';
import { LightingManager } from './LightingManager.js?v=20261223-wheel1';
import { AudioManager } from './AudioManager.js?v=20261223-wheel1';
import { HUD } from './HUD.js?v=20261223-wheel1';
import { PerformanceMonitor } from './PerformanceMonitor.js?v=20261223-wheel1';
import { CrowdPerf } from './CrowdPerf.js?v=20261223-wheel1';
import { ARA_ENABLED } from './AraCharacters.js?v=20261223-wheel1';
import { Match } from './Match.js?v=20261223-wheel1';
import { LivingSlice } from './LivingSlice.js?v=20261223-wheel1';
import { LitHud } from './LitHud.js?v=20261223-wheel1';
import { drawDeck } from './Panels.js?v=20261223-wheel1';
import { createTilt } from './ShipTilt.js?v=20261223-wheel1';
import { Cinema } from './Cinema.js?v=20261223-wheel1';
import { warmRooms } from './Cabins.js?v=20261223-wheel1';
import { fitMask, spareMask } from './RedRoom.js?v=20261223-wheel1';
import { rush } from './Kit.js?v=20261223-wheel1';
import { warmCabins } from './Saloon.js?v=20261223-wheel1';
let tilt = null;

const canvas = document.getElementById('viewport');
const loadingEl = document.getElementById('bootOverlay');
const loadingText = document.getElementById('bootStatus');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: new URLSearchParams(location.search).get('fx') === '0', powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.12, 600);
installRetarget(scene, camera, () => graphics.casting);   // Build 29: old-rig poses -> new skeletons, right before each draw

const keys = {};
let isDragging = false;
let lastMouseX = 0;
let lastMouseY = 0;
let pointerLockWarmupFrames = 0;
let lastTime = performance.now();
let manualRender = false;

const shipLoader = new ShipLoader(scene); shipLoader.renderer = renderer;
const deckManager = new DeckManager(shipLoader);
const lighting = new LightingManager(scene, renderer);
// Told about a fault in a shader only by ?debug: asking after every one stops the game until the graphics card answers.
renderer.debug.checkShaderErrors = new URLSearchParams(location.search).has('debug');
/** A deck's shaders are built beside the game before anybody can walk on to it, not in the middle of a step. */
shipLoader.warm = (g) => {
  if (!graphics?.running) return null;   // while the game is loading they are all built together
  if (fx.quality) fx.begin();
  const done = renderer.compileAsync(g, camera, scene); renderer.setRenderTarget(null);
  return Promise.race([done, new Promise((r) => setTimeout(r, 6000))]).catch(() => {}).then(() => hand(g));
};
/** Its pictures go to the graphics card one a frame. */
const handed = new WeakSet();
async function hand(g, lot = 1) {
  let n = 0;
  const list = new Set(); g.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k in m) if (m[k]?.isTexture && m[k].image && !handed.has(m[k])) list.add(m[k]); });
  for (const t of list) { handed.add(t); if (t.isRenderTargetTexture || t.image.complete === false) continue; try { await t.image.decode?.(); renderer.initTexture(t); } catch { /* drawn when it is ready */ } if (++n % lot === 0 && !document.hidden) await new Promise((r) => setTimeout(r, 8)); }
}
/**
 * Stories dress rooms, set tables and hang masks after the ship is built. Whatever is new gets its shaders and pictures here, a few
 * things at a time, wherever it is and seen or not, so that nothing is built in the middle of a step the first time you see it.
 */
const built = new WeakMap();
/**
 * The graphics card only finishes a thing the first time it is really drawn, and until it has, the whole picture waits. So everything is
 * drawn once where nobody sees it: four dots wide, in the corner of the picture that is wiped before the next frame.
 */
const drawn1 = new WeakSet(), ONCE = 30, dots = new THREE.Vector4(), nobody = () => {}; let eye1 = null;
function drawOnce(list) {
  const undo = [], S = renderer.shadowMap, was = [S.autoUpdate, S.needsUpdate, scene.matrixWorldAutoUpdate, scene.onBeforeRender], lit = [];
  scene.traverseVisible((o) => { if (o.isLight) lit.push(o); }); const on = (o, k, v) => { if (o[k] !== v) { const w = o[k]; undo.push(() => { o[k] = w; }); o[k] = v; } };
  for (const o of [...lit, ...list]) on(o.layers, 'mask', o.layers.mask | 1 << ONCE);
  for (const o of list) { on(o, 'frustumCulled', false); if (o.userData.cast) on(o, 'castShadow', true); for (let q = o; q; q = q.parent) on(q, 'visible', true); }
  eye1 ||= camera.clone(); eye1.matrixWorldAutoUpdate = false; eye1.matrixWorld.copy(camera.matrixWorld); eye1.matrixWorldInverse.copy(camera.matrixWorldInverse); eye1.projectionMatrix.copy(camera.projectionMatrix); eye1.projectionMatrixInverse.copy(camera.projectionMatrixInverse); eye1.layers.set(ONCE);
  scene.matrixWorldAutoUpdate = false; scene.onBeforeRender = nobody; S.needsUpdate = !!graphics?.casting; if (fx.quality) fx.begin(); const to = renderer.getRenderTarget(), port = to ? to.viewport : renderer.getViewport(new THREE.Vector4()); dots.copy(port); const auto = renderer.autoClear;
  try { if (to) port.set(0, 0, 4, 4); else { renderer.setViewport(0, 0, 4, 4); renderer.autoClear = false; } if (to) renderer.setRenderTarget(to); renderer.render(scene, eye1); } catch (e) { console.warn('[Ready]', e); }
  if (to) port.copy(dots); else renderer.setViewport(dots); renderer.autoClear = auto; renderer.setRenderTarget(null); for (const f of undo.reverse()) f();
  [S.autoUpdate, , scene.matrixWorldAutoUpdate, scene.onBeforeRender] = was; S.needsUpdate = was[1] || !!graphics?.casting;
}
async function sweep(batch = 8, rest = 40, more = []) {
  const fresh = more.filter(Boolean), first = []; scene.traverse((o) => {
    if (!o.material || !o.geometry && !o.isSprite) return; const g = o.geometry?.attributes, k = (o.isInstancedMesh ? 1 : 0) + (o.isSkinnedMesh ? 2 : 0) + (o.receiveShadow ? 4 : 0) + (o.instanceColor ? 8 : 0) + (g?.color ? 16 : 0) + (g?.tangent ? 32 : 0) + (o.geometry?.morphAttributes.position ? 64 : 0) + (g?.uv1 ? 128 : 0);
    let isNew = false; for (const m of [].concat(o.material)) { if (!m) continue; let s = built.get(m); if (!s) built.set(m, s = new Set()); if (!s.has(k)) { s.add(k); isNew = true; } } if (isNew) fresh.push(o);
    if (o.isMesh && o.name !== 'Far body' && (isNew || !drawn1.has(o.geometry)) && !Object.hasOwn(o, 'onBeforeRender')) { drawn1.add(o.geometry); first.push(o); }
  });
  for (let i = 0; i < fresh.length; i += batch) {
    const some = fresh.slice(i, i + batch), all = { traverse: (f) => some.forEach(f), traverseVisible: () => {} };
    if (fx.quality) fx.begin(); const job = renderer.compileAsync(all, camera, scene); renderer.setRenderTarget(null);
    await Promise.race([job, new Promise((r) => setTimeout(r, 6000))]).catch(() => {}); await hand(all, batch > 99 ? 12 : 1); if (!document.hidden) await new Promise((r) => setTimeout(r, rest));
  }
  const lot = Math.min(48, batch * 2); for (let i = 0; i < first.length; i += lot) { drawOnce(first.slice(i, i + lot)); await new Promise((r) => { if (!document.hidden) requestAnimationFrame(() => setTimeout(r, rest / 4)); setTimeout(r, document.hidden ? 0 : 120); }); }   // also when the tab is left halfway
  return fresh.length + first.length;
}
/** The last thing before anybody comes aboard: the back rooms, the treasures and the masks, which used to arrive as you did. */
shipLoader.finish = async () => {
  await furnishUnderworld(shipLoader); shipLoader.strong?.dress(); const spare = oneOfEach(), one = !FAIR && npcManager?.npcs.find((n) => n.bt29); scene.add(spare); await settled(); await chairs(0);
  await sweep(240, 8, [one && spareMask(one)]); spare.removeFromParent(); fx.warm();
  await rehearse(player ? [...litHud ? [[litHud.plan.width, litHud.plan.height, (c, i) => litHud.trial(c, i)]] : [], [1840, 700, (c) => drawDeck(c, shipLoader, player.currentDeck, player, null, null)]] : []);
};
/** How high every taken chair is: measured one at a time, not a tableful as you walk in. */
const asked = new Set();
async function chairs(rest) {
  if (!rest) for (const { pos: [x, y, z] } of shipLoader.data.markers.filter((m) => m.kind === 'seat')) { npcManager?._seatHip({ pos: { x, y, z } }); await new Promise((r) => setTimeout(r, 0)); }   // and the chairs nobody takes until we come aboard
  for (const n of [...npcManager?.npcs || []]) if (n.seated && n.bt29 && n.seatHipFixed == null && !n.bt29.seatStyle) { const at = npcManager._seatKey(n); if (asked.has(at)) continue; asked.add(at); npcManager._seatHip(n); await new Promise((r) => setTimeout(r, rest)); }
}
/** The whole ship is put together behind the menu and the opening, so that climbing a stair never has to wait for a deck. */
async function wholeShip() {
  if (living?.mode === 'staging') rush.on = true;
  for (const f of ['Meridian', 'Specie']) loadGLB('./assets/ship13/' + f + '.glb').catch(() => {});   // on their way before their decks are
  const all = ['C', 'E', 'B', 'A', 'Boat', 'F', 'Lower'];
  for (const deck of all) { await shipLoader.prepare([deck]).catch((e) => console.warn('[Ship]', deck, e)); shipLoader.wholeAt = (all.indexOf(deck) + 1) / (all.length + 1); await new Promise((r) => setTimeout(r, document.hidden ? 0 : 20)); }
  await warmPeople(); await shipLoader.finish(); rush.on = false; keepUp();
}
let keeping = false;
function keepUp() { if (keeping) return; keeping = true; const next = () => chairs(60).then(() => sweep()).catch(() => {}).then(() => setTimeout(next, 2500)); setTimeout(next, 2500); }
shipLoader.keepUp = keepUp;
/** One of every kind of cloth, skin and hair, solid and see-through (you, when the camera is close), so that nobody new stops the game as they come near. */
async function warmPeople() {
  const seen = new Set(), list = [], kinds = [player?.anim.bt29, ...npcManager.npcs.map((n) => n.bt29)];
  for (const a of kinds) a?.model.traverse((o) => { if (!o.isMesh || Array.isArray(o.material)) return; const m = o.material, k = [m.type, m.customProgramCacheKey(), !!m.map, !!m.normalMap, !!m.alphaTest, m.side, !!o.isSkinnedMesh, o.receiveShadow, Object.keys(o.geometry.attributes).length, m.vertexColors].join('|'); if (!seen.has(k)) { seen.add(k); list.push(o); } });
  for (const a of kinds) if (a && !FAIR) { fitMask(a); }
  for (const clear of [true, false]) {
    const was = list.map((o) => o.material.alphaHash); if (clear) for (const o of list) o.material.alphaHash = true;
    if (fx.quality) fx.begin(); const job = renderer.compileAsync({ traverse: (f) => list.forEach(f), traverseVisible: () => {} }, camera, scene); renderer.setRenderTarget(null);
    list.forEach((o, i) => { o.material.alphaHash = was[i]; }); await Promise.race([job, new Promise((r) => setTimeout(r, 6000))]).catch(() => {});
    // And drawn. In a stairwell the camera comes up behind you and you turn see-through: the first time, that stopped the game for half a second.
    for (let i = 0; i < list.length; i += 6) {
      const some = list.slice(i, i + 6), mats = [...new Set(some.map((o) => o.material))], had = mats.map((m) => m.alphaHash); const put = (f) => mats.forEach((m, j) => { const v = f(j); if (m.alphaHash !== v) { m.alphaHash = v; m.needsUpdate = true; } });
      if (clear) put(() => true); drawOnce(some); put((j) => had[j]); await new Promise((r) => setTimeout(r, 12));
    }
  }
  // The light bodies people wear far off, and their shadows.
  const far = kinds.map((a) => a?.far).filter((f) => f?.mesh && f.mat);
  for (let i = 0; i < far.length; i += 12) {
    const some = far.slice(i, i + 12), had = some.map((f) => [f.mesh.material, f.mesh.castShadow]); for (const f of some) { f.mesh.material = f.mat; f.mesh.castShadow = true; }
    drawOnce(some.map((f) => f.mesh)); for (const f of some) f.mesh.material = ghost; if (!i) some[0].mesh.customDepthMaterial.needsUpdate = true; drawOnce(some.map((f) => f.mesh));   // once as a body, once as the shadow alone (its own program: three keeps the first side it met until told to look again)
    some.forEach((f, j) => { [f.mesh.material, f.mesh.castShadow] = had[j]; }); await new Promise((r) => setTimeout(r, 12));
  }
}
shipLoader.warmPeople = warmPeople; shipLoader.rush = rush;
shipLoader.whole = () => (shipLoader.wholeJob ??= wholeShip().catch((e) => console.warn('[Ship]', e)).then(() => { shipLoader.wholeAt = 1; }));
const fx = new Cinema(renderer); lighting.look = fx.look;
lighting.setShadows(fx.quality >= 2);
const graphics = new Graphics({ renderer, fx, lighting });   // Settings: how hard the game may work the computer
shipLoader.practicals = lighting.practicalDefs;
const audio = new AudioManager();
const updateCrowds=crowdMixer(audio);
// People within earshot of the player, for the crowd beds (Crowds.js), by the open doorways between you. Recounted 4 times a second.
let crowdHeardAt=0,crowdHeardVal={scene:'',heard:0,dull:0,all:0};
function crowdHeard(){
  const now=performance.now();
  if(now-crowdHeardAt<250)return crowdHeardVal;
  crowdHeardAt=now;const near=[];
  const p=player?.position;
  if(p&&npcManager)for(const n of npcManager.npcs){
    if(!n.visible||n.stashed||n.down)continue;
    if(!n.deck||n.deck===player.currentDeck)near.push(n.pos);
  }
  if(!p)return crowdHeardVal;
  const deck=player.currentDeck;
  return crowdHeardVal=earshot({room:player.currentRoom?.id,x:p.x,z:p.z,portals:shipLoader.portalsByDeck.get(deck)||[],isOpen:id=>!!interaction?.doorStates.get(id),roomAt:(x,z)=>shipLoader.getRoomAt(deck,x,z)?.id,people:near});
}
const updateScore=deckMusic(audio);
const perf = new PerformanceMonitor(renderer);
const crowdPerf = new CrowdPerf();

let collisionWorld = null;
let player = null;
let tpCam = null;
let navSystem = null;
let npcManager = null;
let interaction = null;
let hud = null;
let living = null;
let propPlacer = null;

function clearAllInputs() {
  for (const k of Object.keys(keys)) keys[k] = false;
  isDragging = false;
}

/** The line under the name, while the ship is fetched. */
const fill = (k) => { const l = document.getElementById('bootLine'); if (l) l.style.transform = `scaleX(${k})`; };
async function boot() {
  try {
    window.__opening?.step(0.08, 'Getting the ship ready');
    // Everybody's clothes and movements set off now, beside the ship, not once she is here.
    for (const n of ['Chesterfield', 'Travel', 'Casino', 'Peacoat', 'Cabin', 'Dining', 'Porter', 'Officer']) fetchGLBBuffer('./assets/bt29/' + n + '.glb').catch(() => {});
    for (const n of ['Idle_Mixamo', 'ual1_core', 'Destiny_SittingPlayingCards_HUMANIK_769', 'SittingTalking_Gossip_mixamo', 'Typing_UsingMouse_mixamo', 'ual2_core']) fetchGLBBuffer('./assets/anims/mixamo/' + n + '.glb').catch(() => {});
    await shipLoader.loadManifest();
    if (!FAIR) {
    // Mapped furniture: draw the prop pack's models where the ship's boxes were mapped (PropSwap.js).
    shipLoader.propSwap = new PropSwap(shipLoader);
    shipLoader.propSwapReady = shipLoader.propSwap.init().then(st => { shipLoader.propSwap.ready = true; return st; })
      .catch(e => { console.warn('[PropSwap] off:', e.message); shipLoader.propSwap = null; });
    }

    collisionWorld = new CollisionWorld(shipLoader);
    shipLoader.propSwap?.attach(collisionWorld);   // set-dressing colliders
    scene.add(collisionWorld.debugGroup);

    window.__opening?.step(0.2, 'Lighting the decks');
    await deckManager.activateDeck(HOME, false, false);

    // PropPlacer scattered random props by room type, with no collision, ignoring the mapping. Off:
    // PropSwap now puts the pack's models where the furniture was mapped. ?scatter=1 brings it back.
    if (new URLSearchParams(location.search).has('scatter')) {
      propPlacer = new PropPlacer(shipLoader);
      propPlacer.init().then(() => propPlacer.setActiveDeck(player?.currentDeck || 'D')).catch((e) => console.warn('[PropPlacer] init err', e));
    }

    const initialRig = ARA_ENABLED ? 'ara-gentleman' : '0-Dinner-jacket';
    window.__opening?.step(0.45, 'Finding you a coat');
    player = new CharacterController(shipLoader.shipRoot, shipLoader, collisionWorld, deckManager);
    await player.init(initialRig);

    tpCam = new ThirdPersonCamera(camera, collisionWorld);
    tpCam.snapTo(player.position, 0);

    navSystem = new NavigationSystem(shipLoader);
    interaction = new InteractionManager(shipLoader, collisionWorld, audio, scene);

    window.__opening?.step(0.6, 'Letting the passengers on');
    npcManager = new NPCManager(shipLoader.shipRoot, shipLoader, collisionWorld, navSystem);
    await npcManager.init(location.hash==="#trial"?25:120);

    hud = new HUD({
      onSelectRig: async (rigId) => {
        const spec = await player.anim.loadRig(rigId);
        hud.setActiveRigUI(spec.id);
        hud.showToast(`Rig: ${spec.label}`);
      },
      onSetNpcCount: async (cnt) => {
        await npcManager.setPopulation(cnt);
        hud.setActiveNpcCountUI(cnt);
        hud.showToast(`NPC Population: ${cnt}`);
      },
      onJump: async (j) => {
        await deckManager.activateDeck(j.deck);
        player.teleport(j.pos[0], j.pos[1], j.pos[2], j.h ?? Math.PI, j.deck);
        tpCam.snapTo(player.position, 0);
        hud.showToast(j.label);
      },
      onDispatchLift: (deck) => {
        interaction.dispatchLiftToDeck(deck);
        hud.showToast(`Lift → ${deck === 'Boat' ? 'Boat Deck' : 'Deck ' + deck}`);
      },
      onToggleMute: () => {
        const m = audio.toggleMute();
        hud.showToast(m ? 'Audio Muted' : 'Audio Active');
      },
      onSetVolume: (v) => {
        audio.unlock();
        audio.setVolume(v);
      },
      onUnlockAudio: () => {
        audio.unlock();
        audio.setMuted(false);
        audio.playCluePing();
        hud.showToast('Audio Active');
      },
      onToggleShadows: () => {
        graphics.choose('shadows', !graphics.shadows); const s = graphics.casting;
        hud.showToast(s ? 'Shadows Enabled' : 'Shadows Disabled');
      },
      onToggleCeilings: () => {
        deckManager.setShowCeilings(!deckManager.showCeilings);
        hud.showToast(deckManager.showCeilings ? 'Ceilings Visible' : 'Ceilings Hidden');
      },
      onToggleColliders: () => {
        const v = collisionWorld.toggleDebug(player.currentDeck);
        hud.showToast(v ? 'Colliders Visible' : 'Colliders Hidden');
      },
      onGrantVaultKey: () => {
        interaction.grantVaultKey();
        hud.showToast('Purser Vault Key Granted');
      },
      onToggleBreak: () => {
        deckManager.setBreakActive(!deckManager.breakActive);
        hud.showToast(deckManager.breakActive ? 'Break Line z=18.5 Active' : 'Hull Restored');
      },
      onBjAction: (action) => {
        audio.unlock();
        let bj = interaction.blackjack;
        if (action === 'deal') bj = interaction.blackjackDeal();
        else if (action === 'hit') bj = interaction.blackjackHit();
        else if (action === 'stand') bj = interaction.blackjackStand();
        hud.renderBlackjack(bj);
      },
    });
    hud.setActiveRigUI(initialRig);
    hud.setActiveNpcCountUI(npcManager.npcs.length);

    interaction.notify=t=>hud.showToast(t);stories=await voyage({getLiving:()=>living,audio,hud,player,interaction,clear:clearAllInputs});
    if(location.hash!=='#trial'){
      raid=new Raid(player,npcManager,interaction,hud,audio,scene)
      document.getElementById('arHud').hidden=true
      tpCam.update(.05,player,keys);shipLoader.refreshLights(player.position,player.currentDeck);drawRaid=panel(raid,clearAllInputs,camera);
      living = new LivingSlice({ scene, camera, tpCam, player, npcManager, interaction, hud, audio, raid, shipLoader, clearInputs: clearAllInputs });
      living.force = new Force(living); living.gun = new Gun(living); living.blows = new Blows(living); living.fists = new Fists(living); living.hands = new Hands(living); living.roll = new Roll(living); living.takedown = new Takedown(living, { teleport: (x,y,z,h,d)=>window.__BT_DEBUG__?.teleport?.(x,y,z,h,d) });
      tilt = living.tilt = createTilt({ shipLoader, camera, renderer, audio, npcs: () => npcManager?.npcs });
      if (FAIR) installFair({ living, shipLoader, lighting, npcManager, player, hud, tpCam, scene, camera, fx });
      interaction.living=living;living.ocean=lighting.ocean;living.lighting=lighting;
    }
    bindInputs();
    graphics.panel(document.getElementById('lsGraphics')); graphics.panel(document.getElementById('pauseGraphics'));
    if (raid) lens = new Lens(raid, renderer, scene, camera, tpCam, keys, () => !register.open && !club.open && !stories.open && !hud.pauseOpen && !hud.blackjackOpen && !hud.mapOpen && !hud.devOpen && !interaction.lift.selectorOpen && (!living || (!living.isModalOpen() && !living.oneGlass?.busy && living.mode !== 'transition')), living);
    if (living) { living.lens = lens; if (lens) litHud = new LitHud(living, hud, lens, raid); }
    if (living) {
      match = new Match({ living, npcs: npcManager, player, interaction, raid, hud, scene, renderer, camera, clear: clearAllInputs });
      settings = window.__settings = new Settings({ hud, living, match, clear: clearAllInputs });
      match.onTick = () => { if (!manualRender) frame(performance.now(), true); };   // a tab nobody is looking at still keeps its place aboard
    }
    exposeDebugAPI();if(location.hash==='#trial')trial(player,shipLoader,deckManager,interaction,tpCam,keys,renderer);

    // Warm up PBR/triplanar & skinned shaders in all 4 cardinal directions before revealing gameplay
    window.__opening?.step(0.92, 'Nearly there');
    await makeBodies(everybody, () => new Promise((r) => setTimeout(r)));
    graphics.running = true;
    const warmed2 = warmRooms(raid), warmed = warmCabins(shipLoader, scene, player.position);
    scene.updateMatrixWorld(true);
    if (fx.quality) fx.begin();
    renderer.compile(scene, camera);
    renderer.setRenderTarget(null);
    const savedCamPos = camera.position.clone();
    const savedCamQuat = camera.quaternion.clone();
    const lookTarget = new THREE.Vector3();
    for (const yaw of [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5]) {
      camera.position.set(player.position.x, player.position.y + 1.55, player.position.z);
      lookTarget.set(player.position.x + Math.sin(yaw) * 6, player.position.y + 1.45, player.position.z + Math.cos(yaw) * 6);
      camera.lookAt(lookTarget);
      fx.render(scene, camera);
    }
    camera.position.copy(savedCamPos);
    camera.quaternion.copy(savedCamQuat);
    warmed(); warmed2();
    fx.render(scene, camera);

    if (window.__opening) window.__opening.ready(); else if (loadingEl) loadingEl.hidden = true;

    lastTime = performance.now();
    requestAnimationFrame(loop);
    setTimeout(() => shipLoader.whole(), 600);
  } catch (err) {
    console.error('Boot error:', err);
    window.__opening?.failed('The ship did not load. Refresh the page to try again.');
  }
}

function bindInputs() {
  const fit = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    graphics.fit();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener('resize', fit); fit();   // the window may have changed size while the ship was loading

  // Prevent stuck keys on Alt+Tab or clicking outside the browser window
  window.addEventListener('blur', clearAllInputs);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearAllInputs();
    // No sound from a page nobody can see.
    if (audio.ctx && audio.ctx.state !== 'closed') (document.hidden ? audio.ctx.suspend() : audio.ctx.resume()).catch(() => {});
  });
  window.addEventListener('pagehide', () => { audio.ctx?.suspend().catch(() => {}); });

  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) {
      // Skip first 2 mousemove events to absorb Windows Chromium pointer-lock entry spikes
      pointerLockWarmupFrames = 2;
      isDragging = false;
    } else {
      isDragging = false;
    }
  });

  window.addEventListener('keydown', (e) => {
    // CRITICAL on Windows: prevent Alt from trapping focus in Chrome's menu bar, and arrows/Space from scrolling
    if (
      e.code === 'AltLeft' || e.code === 'AltRight' ||
      e.code === 'ArrowUp' || e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' || e.code === 'ArrowRight' ||
      e.code === 'Space'
    ) {
      e.preventDefault();
    }

    if(['foundering','payout'].includes(living?.mode))return;
    if(register.open){if(e.code==='KeyP'&&!e.repeat)register.close();return}
    if(club.open)return
    audio.unlock();
    if (living && !stories.open && !hud.pauseOpen && !hud.mapOpen && !hud.blackjackOpen && living.handleKeyDown(e)) return;
    if(e.code==='KeyP'&&raid?.travel&&!e.repeat&&!stories.open&&!hud.pauseOpen&&!hud.mapOpen&&!hud.blackjackOpen&&['live','story'].includes(raid.phase)){clearAllInputs();showRegister(raid);return}
    if(raid&&!['live','story'].includes(raid.phase))return
    if(raid?.phase==='live'&&e.code==='F1'){e.preventDefault();return}
    if(raid?.phase==='live'&&!hud.pauseOpen&&!hud.mapOpen&&!stories.open&&!hud.blackjackOpen){
     if(e.code==='KeyY'&&!raid.cross.conversation&&(raid.drag||raid.nearBody)){
      if(!e.repeat)toggleDrag(raid)
      return
     }
     if(raid.drag&&e.code==='KeyZ'){if(!e.repeat)stow(raid);return}
     if(raid.drag&&['KeyX','KeyU','KeyB','KeyL','Space','KeyF'].includes(e.code))return
     if(raid.holdGuard&&['KeyZ','KeyE','KeyX'].includes(e.code))return
     if(GRAB_ENABLED&&player.isHiding&&e.code==='KeyX'){
      if(!e.repeat&&!grab(raid))hud.showToast('Wait until the guard is within reach')
      return
     }
    }
    if(e.code==='Space')e.preventDefault()
    if(!e.repeat&&!hud.pauseOpen&&!hud.mapOpen&&!hud.blackjackOpen&&club.key(player,e.code))return
    if(e.repeat&&['KeyT','KeyL'].includes(e.code))return
    keys[e.code] = true;
    audio.unlock();

    if (e.code === 'Escape') {
      if (settings?.justOpened) return;
      if (hud.blackjackOpen) { hud.setBlackjackOpen(false); return; }
      if (hud.mapOpen) { hud.setMapOpen(false); return; }
      if (hud.devOpen) { hud.setDevOpen(false); return; }
      hud.setPauseOpen(!hud.pauseOpen);
      if (hud.pauseOpen) {
        clearAllInputs();
        if (document.pointerLockElement) document.exitPointerLock();
      }
      return;
    }
    if (e.code === 'KeyV' && !hud.pauseOpen) {
      const m = audio.toggleMute();
      hud.showToast(m ? 'Audio Muted' : 'Audio Active');
      return;
    }
    if (e.code === 'KeyM' && !hud.pauseOpen && !hud.blackjackOpen) {
      hud.setMapOpen(!hud.mapOpen, player.currentDeck);
      if (hud.mapOpen) {
        clearAllInputs();
        if (document.pointerLockElement) document.exitPointerLock();
      }
      return;
    }
    if (e.code === 'KeyH' && !hud.pauseOpen) {
      hud.toggleHidden();
      return;
    }
    if (e.code === 'F1') {
      e.preventDefault();
      hud.setDevOpen(!hud.devOpen);
      if (hud.devOpen && document.pointerLockElement) document.exitPointerLock();
      return;
    }
    if (e.code === 'F3') {
      e.preventDefault();
      hud.setPerfOpen(!hud.perfOpen);
      return;
    }
    if (e.code === 'KeyQ' && !hud.pauseOpen && !hud.mapOpen && !hud.blackjackOpen) {
      tpCam.toggleShoulder();
      return;
    }
    if (e.code === 'KeyE' && !e.repeat && !hud.pauseOpen && !hud.mapOpen && !hud.blackjackOpen) {
      if(club.enter(player,audio,clearAllInputs))return
      if(raid?.cross?.active){hud.showToast('T to talk · Move to leave');return}
      const res = interaction.interact(player, npcManager, tpCam.getForwardXZ(), {
        onLiftSelector: (open) => {
          hud.setLiftSelectorOpen(open);
          if (open && document.pointerLockElement) document.exitPointerLock();
        },
        onCycleOutfit: async () => {
          const idx = (HAND_RIGS_CATALOG.findIndex(r => r.id === player.anim.currentSpec.id) + 1) % HAND_RIGS_CATALOG.length;
          const spec = await player.anim.loadRig(idx);
          hud.setActiveRigUI(spec.id);
        },
        onBlackjack: () => {
          clearAllInputs();
          if (document.pointerLockElement) document.exitPointerLock();
          hud.setBlackjackOpen(true, interaction.blackjack);
        },
      });
      if (res) {
        if (res.subtitle) hud.showSubtitle(res.speaker, res.subtitle);
        if (res.message) hud.showToast(res.message);
      }
      return;
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  // Clean mouse look: Left-click enters Pointer Lock (if no modal open); Right-drag or non-locked drag also orbits smoothly
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mousedown', (e) => {
    audio.unlock();
    if (hud.pauseOpen || hud.mapOpen || hud.blackjackOpen || living?.isModalOpen()) return;
    if (e.button === 2 || hud.devOpen) {
      isDragging = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      return;
    }
    if (e.button === 0 && document.pointerLockElement !== canvas) {
      isDragging = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      try {
        const res = canvas.requestPointerLock?.();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch (_) {}
    }
  });

  window.addEventListener('mouseup', () => { isDragging = false; });

  window.addEventListener('mousemove', (e) => {
    if (hud.pauseOpen || hud.mapOpen || hud.blackjackOpen || living?.isModalOpen()) return;
    const freeLook = !!(keys['AltLeft'] || keys['AltRight']);
    if (document.pointerLockElement === canvas) {
      if (pointerLockWarmupFrames > 0) {
        pointerLockWarmupFrames--;
        return;
      }
      tpCam.rotate(e.movementX, e.movementY, freeLook);
    } else if (isDragging) {
      const dx = e.clientX - lastMouseX;
      const dy = e.clientY - lastMouseY;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      tpCam.rotate(dx, dy, freeLook);
    }
  });

  window.addEventListener('wheel', (e) => {
    if (hud.pauseOpen || hud.mapOpen || hud.blackjackOpen || living?.isModalOpen()) return;
    tpCam.adjustDistance(e.deltaY);
  }, { passive: true });
}

const viewVolume=new THREE.Frustum(),vp=new THREE.Matrix4(),actorBounds=new THREE.Sphere(new THREE.Vector3(),1.29)
const perfActors = () => npcManager.npcs.map((n) => ({
    id: 'npc_' + n.id,
    kind: n.role,
    pos: n.pos,
    model: n.model,
    visible: n.visible && !n.stashed,
    priority: !!(n.inspection || n.gripped || n.fallen || n.swing || n.squared || n.jab || (n.mode && n.mode !== 'Patrol') || raid?.drag === n),
    ref: n,
  }));
function stepSim(dt) {
  const held=living?.watch?.pre(dt)||living?.takedown?.pre(dt,keys)||living?.oneGlass?.pre(dt)||living?.roll?.pre(dt)||living?.hands?.pre(dt,keys)||living?.fists?.pre(dt,keys)||living?.gun?.pre(dt,keys)
  if(!held&&!living?.tools?.pre(dt,keys)&&!storyPose(dt)&&!(raid?.phase==='live'&&raid.cross?.prepare(dt,keys,tpCam.getSteeringYaw()))&&!living?.mingle?.prepare(dt,keys))player.update(dt, keys, tpCam.getSteeringYaw(), interaction.lift, audio);
  departures(raid,dt,keys);interaction.update(dt, player, npcManager, tpCam.getForwardXZ());
  if(raid?.holdGuard||living?.watch?.on||living?.oneGlass?.owns||living?.fists?.ring.on&&interaction.nearestPrompt?.npc!==living.fists.ring.on)interaction.nearestPrompt=null
  if(raid?.phase==='live')raid.update(dt,keys,tpCam.getForwardXZ())
  crowdPerf.update(dt, camera, player.position, perfActors());
  npcManager.update(dt, player, player.currentDeck, interaction, crowdPerf);animateGuests(dt);animateCabinets(raid,dt);living?.takedown?.update(dt,keys);if(living?.mode==='live'||match?.on){living?.force?.update(dt);living?.fists?.update(dt)}
  deckManager.update(dt, player.position, player.activeStair, player.inLift, camera.position);shipLoader.tickLights(dt);
  showCabins({ s: shipLoader, p: player, i: interaction });
  showUnderworld(shipLoader, player, interaction, dt);
  if (propPlacer) propPlacer.setActiveDeck(player.currentDeck);
  lens?.afterStep();
  tpCam.update(dt, player, keys);living?.watch?.after();
  hands(raid,camera);dragPose(player);living?.force?.camera(camera);living?.takedown?.camera?.(camera,dt);if(living?.gun){living.gun.camera(camera);living.gun.after(dt);living.roll.after(dt);living.fists.card();living.blows.after(dt,camera)}
  // Keep the shoulder view clear when a passerby crosses the camera boom.
  const eye=player.position.clone();eye.y+=1.4
  const line=camera.position.clone().sub(eye),den=Math.max(.001,line.lengthSq())
  camera.updateMatrixWorld()
  viewVolume.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  deckManager.view(camera.position,viewVolume)
  for(const n of npcManager.npcs)if(n.visible){
    actorBounds.center.copy(n.pos);actorBounds.center.y+=.88
    if(!n.grappling&&!n.paired&&!viewVolume.intersectsSphere(actorBounds)){n.root.visible=false;continue}
    const w=n.pos.clone().sub(eye);w.y+=1.4
    const t=w.dot(line)/den
    n.root.visible=raid?.drag===n||n.grappling||n.paired||n.down>0||!!player.shelter||!living?.fists?.ring.hides(n,camera.position)&&(living?.fists?.ring.k>.3||!(t>.12&&t<1.12&&w.addScaledVector(line,-t).lengthSq()<.23))
  }
  shipLoader.ground?.update(dt, player);
  lighting.update(dt, player.position, player.currentDeck);
  const heat = raid?.phase === 'live' ? (raid.heat || 0) : (npcManager.suspicion || 0);
  const danger = raid?.catchTime > 0 ? 0.92 : (heat > 30 ? Math.min(1, (heat - 30) / 65) : 0);
  audio.updateHeartbeat(dt, Math.max(danger, living?.hunter?.danger || 0));
}

function loop(now) {
  requestAnimationFrame(loop);
  if (manualRender) return;
  if (graphics.due(now, living?.mode === 'staging' || living?.mode === 'payout' && !living.watch?.out || hud.pauseOpen || hud.mapOpen || register.open)) frame(now, false);
}
let drawn = 0;
/** The ship never waits for a menu in a match: your hands are off the keys, and everything else goes on. */
function onward(dt, voyageStep, busy) {
  const held = busy ? { ...keys } : null; if (held) for (const k in keys) keys[k] = false;
  match.before(dt); if (living.mode !== 'transition') stepSim(dt); living.keys = keys; living.update(dt, voyageStep); match.after(dt);
  if (held) for (const k in held) keys[k] = held[k];
}
function frame(now, unseen) {
  stories.update();
  const voyageStep=Math.max(0,(now-lastTime)/1000);
  const dt = Math.min(0.05, Math.max(0.001,voyageStep));
  lastTime = now;

  // Crowd Edition sound mix: ship sounds, crowd beds and deck score keep tracking pause/dialogue even while the sim is frozen.
  if(player&&interaction){
    const t=living?.mode==='live'?living.run.clockSec:0;
    const overboard=living?.mode==='foundering';
    audio.update(dt,player.currentDeck,player.currentRoom,interaction.lift.moving,player.activeStair,
      FAIR?0:t>=300?2:t>=150?1:0,!overboard&&(hud.pauseOpen||stories.open||living?.isModalOpen()&&!living.watch?.out||club.open),overboard);
  }
  if(player&&living)updateCrowds(living.mode,player.currentRoom?.id,living.mode==='live'?living.run.clockSec:0,
    living.mode!=='foundering'&&(hud.pauseOpen||stories.open||living.isModalOpen()&&!living.watch?.out||club.open||hud.blackjackOpen),living.mode==='foundering'&&['swim','trapped','epilogue'].includes(living.sea?.status().stage),living.mode==='foundering'?(living.sea?.status().heard??0):living.mode==='live'&&living.run.clockSec>=150?crowdHeard().all:crowdHeard().heard,living.mode==='foundering'?null:crowdHeard());
  updateScore(living && ['live','classic'].includes(living.mode) ? player.currentDeck : living?.mode==='foundering'&&living.sea?.ending() ? 'Boat' : living?.mode==='staging' ? 'A' : null,living?.mode==='staging'||hud.pauseOpen||stories.open||living?.isModalOpen()||club.open);
  const M=match?.on?match:null;
  if(!M&&(living?.mode==='foundering'||living?.mode==='payout'&&living.sea?.escape())){   // the results sit over your boat, still afloat
    living.sea?.tick(voyageStep);
    const below=living.sea?.status();
    if(below?.stage==='trapped'||below?.stage==='drowned'||!living.sea){   // drowning indoors: the same room, lamps and slope as in play
      lighting.update(dt,player.position,player.currentDeck);
      tilt.apply(living.run.clockSec);fx.render(scene,camera);tilt.restore();
      return;
    }
    if(!living.sea?.ending()?.dawn)lighting.aim(voyageStep,camera.position,true);
    fx.render(scene,camera);
    return;
  }
  const livingBlocksSim = living && (living.isModalOpen() && !living.safe.open || living.mode === 'transition');   // people keep moving while you work the dial (Reception.js)
  const menu = register.open || club.open || stories.open || hud.pauseOpen || hud.blackjackOpen || hud.mapOpen;
  if (M) for (let left = Math.min(voyageStep, 0.15), first = true; left > 0.0005; left -= 0.05, first = false) onward(Math.min(left, 0.05), first ? voyageStep : 0, menu || livingBlocksSim || living.mode === 'payout');
  else if (!register.open && !club.open && !stories.open && !hud.pauseOpen && !hud.blackjackOpen && !livingBlocksSim) {
    if(!raid||raid.phase==='story'||raid.phase==='live'&&!hud.mapOpen)stepSim(lens?.open?dt*0.14:dt);
  }

  if (!M && living && living.mode !== 'classic') {
    if(!register.open&&!stories.open&&!hud.pauseOpen&&!hud.mapOpen&&!hud.blackjackOpen){const sc=lens?.open?0.14:1;living.keys=keys;living.update(dt*sc,voyageStep);}
    if (living.mode === 'staging' && living.hideout?.active) {   // the hall behind the menu goes about its evening
      const t = living.hideout; crowdPerf.update(dt, camera, camera.position, perfActors()); npcManager.update(dt, player, HOME, interaction, crowdPerf);
      deckManager.update(dt, player.position, null, false); shipLoader.tickLights(dt); t.update(dt); lighting.update(dt, t.stand, HOME);
    }
  } else if (raid?.phase === 'brief') {
    raid.preview(dt);
  }
  const hideOverlayHints = register.open||club.open||stories.open||hud.pauseOpen||hud.blackjackOpen||hud.mapOpen||!!living?.isModalOpen();
  trailHUD(raid,camera,hideOverlayHints)
  club.hint(player,raid,stories.open||hud.pauseOpen||hud.blackjackOpen||hud.mapOpen||!!living?.isModalOpen())
  if(raid?.watch)raid.watch(renderer,now)
  // The ship goes down while you play (ShipTilt): tilt, flood, slope. LastWatch takes over at 12:40.
  const sinkingLive=!FAIR&&(living?.mode==='live'||living?.watch?.on)&&tilt;
  if(sinkingLive){
    tilt.update(dt,living.run.clockSec,living.isModalOpen()?null:player,()=>living._finishVoyage(false));
    if(living.isModalOpen())player.slope=null;
    tilt.apply(living.run.clockSec);
  }else if(player){player.slope=null;player.wade=1}
  if(!unseen){graphics.cast();fx.render(scene,camera,()=>lens?.render());drawn++;
  graphics.watch(voyageStep);}

  if(sinkingLive)tilt.restore()
  if(raid?.phase==="live"&&!stories.open)drawRaid?.();
  perf.record(dt, deckManager.getActiveChunkCount(), npcManager.visibleCount, npcManager.npcs.length);
  hud.update(dt, {
    player,
    camera,
    cameraYaw: tpCam.yaw + tpCam.freeLookYawOffset,
    interaction,
    suspicion: raid?.phase==="live"?0:npcManager.suspicion,
    perf,
    shipLoader,
    audio,
  });
  litHud?.update(voyageStep, hideOverlayHints);
}

function exposeDebugAPI() {
  window.__BT_DEBUG__ = {
    ready:true,match:()=>match,drawn:()=>drawn,frame:(unseen=true)=>frame(performance.now(),unseen),takedown:()=>living?.takedown?.state()||null,_td:()=>living?.takedown,lens:()=>lens?.state()||null,crowdHeard:()=>crowdHeard(),crowd:()=>updateCrowds.state(),audio,props:()=>propPlacer?propPlacer.getStats():null,propSwap:()=>shipLoader.propSwap?.stats||null,_fx:()=>({fx,lighting,graphics,ship:shipLoader}),_scene:()=>({scene,camera,renderer,ship:shipLoader,npcs:npcManager}),_player:()=>player,ensureDeckProps:(d)=>propPlacer?propPlacer.ensureDeckLoaded(d):Promise.resolve(0),living:living?living.getDebugAPI():null,bodies:()=>({drag:raid.drag?.id,near:raid.nearBody?.id,down:npcManager.npcs.filter(n=>n.down).map(n=>[n.id,n.pos.toArray(),n.stashed?.kind,n.down,n.reported,n.root.visible]),backup:raid.reserves?.C?.id,post:raid.posts?.C?.id,visitor:raid.travel?.find(a=>a.code==='C01')?.visit?.t?.kind}),ambush:()=>{const g=raid.posts?.[player.currentDeck];return {prompt:raid.prompt,ammo:raid.ammo,down:g?.down,grab:raid.holdGuard?.age,role:player.role,uniform:g?.rig,stripped:g?.stripped,progress:raid.changeTime,mode:g?.mode}}, hiding:()=>({moving:raid.travel?.filter(a=>raid.s.cabins.get(a.home.id)?.spots[1]?.parts).length,hidden:player.shelter?.spot.kind,can:raid.cover?.kind,spots:raid.s.cabins.get(player.currentRoom?.id)?.spots.map(({kind,x,z,front,swing})=>({kind,x,z,front,swing})),search:Object.values(raid.posts||{}).map(g=>[g.deck,g.mode,g.check?.t.kind,g.inspection,g.checked,g.pos.toArray()]),total:raid.travel?.filter(a=>raid.s.cabins.get(a.home.id)?.spots.length===2).length}), alarms:()=>({phase:raid.phase,wanted:raid.cross?.wanted,detain:raid.cross?.detain,rooms:raid.travel?.map(a=>[a.code,a.reaction,a.n.pos.toArray(),a.fighter,a.noticed?.size,a.hits,a.n.down,a.state,a.home.id,raid.s.cabins.get(a.home.id)?.desk,a.n.name,a.wait]),guards:Object.values(raid.posts||{}).map(n=>[n.deck,n.mode,n.pos.toArray(),n.caseOwner?.code,raid.cross.guards.includes(n)]),swing:raid.brawler?.code}), travelers:()=>raid?.travel?.map(a=>[a.n.name,a.state,a.step,a.n.pos.toArray(),a.stolen,a.wait,a.n.facing,a.code,a.home.id,a.to?.id||a.at?.id,a.visits]), cast:()=>npcManager.npcs.map(n=>[n.rig,n.deck,n.pos.toArray(),n.walkAction?.getClip().name]),
    getState: () => ({
      deck: player.currentDeck,
      room: player.currentRoom?.id || null,
      roomName: player.currentRoom?.name || null,
      pos: [Number(player.position.x.toFixed(3)), Number(player.position.y.toFixed(3)), Number(player.position.z.toFixed(3))],
      facing: Number(player.facing.toFixed(3)),
      speed: Number(player.speed.toFixed(3)),
      activeStair: player.activeStair?.id || null,
      inLift: player.inLift,
      liftDeck: interaction.lift.def?.stops[interaction.lift.currentStopIdx]?.deck || null,
      liftCabY: Number(interaction.lift.cabY.toFixed(3)),
      liftMoving: interaction.lift.moving,
      rig: player.anim.currentSpec.id,
      camYaw: Number(tpCam.yaw.toFixed(4)),
      camPitch: Number(tpCam.pitch.toFixed(4)),
      camDist: Number(tpCam.currentDistance.toFixed(3)),
      camPos: [Number(camera.position.x.toFixed(3)), Number(camera.position.y.toFixed(3)), Number(camera.position.z.toFixed(3))],
      camFwd: tpCam.getForwardXZ(),
      prompt: interaction.nearestPrompt ? { kind: interaction.nearestPrompt.kind, label: interaction.nearestPrompt.label, dist: Number(interaction.nearestPrompt.dist.toFixed(2)) } : null,
      keysHeld: Object.keys(keys).filter(k => keys[k]),
      audio: {
        state: audio.ctx ? audio.ctx.state : 'none',
        volume: audio.volume,
        muted: audio.muted,
        sfxCount: audio.sfxCount,
        peak: audio.getPeakLevel(),
      },
      clues: [...interaction.cluesDiscovered],
      blackjack: interaction.blackjack,
      perf: perf.snapshot(),
    }),
    teleport: async (x, y, z, heading = Math.PI, deckId = null) => {
      const d = deckId || shipLoader.getDeckAtY(y);
      await deckManager.activateDeck(d);
      if (propPlacer) propPlacer.setActiveDeck(d);
      player.teleport(x, y, z, heading, d);
      interaction.nearestPrompt = null;
      if (interaction.reticle) interaction.reticle.visible = false;
      tpCam.snapTo(player.position, 0);
      tpCam.update(0.016, player, {});
      hud.update(0.016, {
        player,
        camera,
        cameraYaw: tpCam.yaw + tpCam.freeLookYawOffset,
        interaction,
        suspicion: npcManager.suspicion,
        perf,
        shipLoader,
        audio,
      });
      fx.render(scene, camera);
    },
    setDebugPose: (stateName, timeSec = 0) => {
      if (player.anim && player.anim.setDebugPose) player.anim.setDebugPose(stateName, timeSec);
      fx.render(scene, camera);
    },
    setCamera: (yaw, pitch = 0.16, dist = 2.4) => {
      tpCam.yaw = yaw;
      tpCam.pitch = pitch;
      tpCam.desiredDistance = dist;
      tpCam.currentDistance = dist;
      tpCam.update(0.016, player, {});
      fx.render(scene, camera);
    },
    rotateCamera: (dx, dy, freeLook = false) => {
      tpCam.rotate(dx, dy, freeLook);
      tpCam.update(0.016, player, {});
      fx.render(scene, camera);
      return { yaw: tpCam.yaw, pitch: tpCam.pitch, camPos: [camera.position.x, camera.position.y, camera.position.z] };
    },
    setKey: (code, down) => { keys[code] = !!down; },
    triggerBlur: () => { window.dispatchEvent(new Event('blur')); },
    unlockAudio: () => { audio.unlock(); return audio.ctx ? audio.ctx.state : 'none'; },
    testAudioBurst: () => {
      audio.unlock();
      audio.playFootstep(0.9, 'wood');
      audio.playDoor(true);
      audio.playLiftChime();
      audio.playNpcVoice(200);
      audio.playCluePing();
      audio.playPickpocket(true);
      audio.playPickpocket(false);
      audio.playKnockout();
      audio.playDiscoverySting('high');
      audio.playHeartbeat(0.75);
      audio.playDialTick(true);
      audio.playTumblerLock();
      audio.playSafeOpen();
      audio.playLeadTriggered();
      audio.playSocialCue(true);
      return { state: audio.ctx?.state, sfxCount: audio.sfxCount, volume: audio.volume, peak: audio.getPeakLevel() };
    },
    interact: () => {
      const res = interaction.interact(player, npcManager, tpCam.getForwardXZ(), {
        onLiftSelector: (o) => hud.setLiftSelectorOpen(o),
        onBlackjack: () => hud.setBlackjackOpen(true, interaction.blackjack),
      });
      if (res) {
        if (res.subtitle) hud.showSubtitle(res.speaker, res.subtitle);
        if (res.message) hud.showToast(res.message);
      }
      return res;
    },
    bjAction: (act) => {
      let bj = interaction.blackjack;
      if (act === 'open') { bj.open = true; hud.setBlackjackOpen(true, bj); return bj; }
      if (act === 'deal') bj = interaction.blackjackDeal();
      if (act === 'hit') bj = interaction.blackjackHit();
      if (act === 'stand') bj = interaction.blackjackStand();
      if (act === 'close') { bj.open = false; hud.setBlackjackOpen(false); return bj; }
      hud.renderBlackjack(bj);
      return bj;
    },
    setRig: async (id) => {
      const s = await player.anim.loadRig(id);
      hud.setActiveRigUI(s.id);
      fx.render(scene, camera);
      return s.id;
    },
    setNpcCount: async (n) => {
      await npcManager.setPopulation(n);
      hud.setActiveNpcCountUI(n);
      fx.render(scene, camera);
      return npcManager.npcs.length;
    },
    dispatchLift: (deck) => interaction.dispatchLiftToDeck(deck),
    grantVaultKey: () => interaction.grantVaultKey(),
    setMapOpen: (f) => hud.setMapOpen(f, player.currentDeck),
    setHudHidden: (f) => { if (hud.hudHidden !== f) hud.toggleHidden(); },
    setManualRender: (flag) => { manualRender = !!flag; },
    step: (frames = 10, dt = 0.04) => {
      for (let i = 0; i < frames; i++) stepSim(dt);
      fx.render(scene, camera);
      hud.update(dt, {
        player,
        camera,
        cameraYaw: tpCam.yaw + tpCam.freeLookYawOffset,
        interaction,
        suspicion: npcManager.suspicion,
        perf,
        shipLoader,
        audio,
      });
      return window.__BT_DEBUG__.getState();
    },
    getRenderStats: () => {
      let activePointLights = 0;
      let totalPointLights = 0;
      scene.traverse((o) => {
        if (o.isPointLight) {
          totalPointLights++;
          let vis = true;
          let cur = o;
          while (cur) { if (!cur.visible) { vis = false; break; } cur = cur.parent; }
          if (vis) activePointLights++;
        }
      });
      return {
        activePointLights,
        totalPointLights,
        programs: renderer.info.programs ? renderer.info.programs.length : 0,
        textures: renderer.info.memory.textures,
        geometries: renderer.info.memory.geometries,
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        crowdPerf: crowdPerf.getStats(),
        araEnabled: ARA_ENABLED,
        playerRig: player.anim.currentSpec?.id,
      };
    },
    getOpenDoors: () => [...interaction.doorStates.entries()].filter(([, v]) => v).map(([k]) => k),
    getNpcPositions: () => npcManager.npcs.filter(n => n.visible).slice(0, 20).map(n => ({ id: n.id, role: n.role, name: n.name, x: Number(n.pos.x.toFixed(2)), z: Number(n.pos.z.toFixed(2)) })),
  };
}

boot();
