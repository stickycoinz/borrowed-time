import { FAIR } from './Place.js?v=20261223-wheel1';
import {bonusFor,pay} from './Salon.js?v=20261223-wheel1'
import {canEnter,cabinDoor,prizeValue} from './Wayfinder.js?v=20261223-wheel1'
import { THREE } from './three.js?v=20261223-wheel1';
import { pointInPoly } from './ShipLoader.js?v=20261223-wheel1';

const NPC_DIALOGUE_BY_ROLE = {
  passenger: [
    { speaker: 'First-Class Guest', line: '“Splendid supper tonight. I hear the Purser locked the bullion key in his C-Deck office.”', clue: 'purser' },
    { speaker: 'Society Patron',    line: '“Have you tried the Palm Court on A Deck? High-stakes cards start after nine.”', clue: 'blackjack' },
    { speaker: 'Promenade Guest',   line: '“The forward lift runs straight from D Deck up to the Boat Deck — saves the stairs.”', clue: null },
    { speaker: 'Evening Guest',     line: '“Keep your voice low near the officers; they’re checking credentials by the crew stairs.”', clue: null },
  ],
  steward: [
    { speaker: 'Deck Steward',  line: '“Evening, sir. Purser’s desk is one flight up the Grand Staircase on C Deck, starboard side.”', clue: 'purser' },
    { speaker: 'Maître d’',     line: '“Crew passages on E and F Decks require a staff uniform — spare outfits hang in E-Deck lockers.”', clue: null },
    { speaker: 'Bellhop',       line: '“The forward elevator cab stops at D, C, B, A, and Boat Deck. Never goes down to the Vault.”', clue: null },
  ],
  officer: [
    { speaker: 'Ship Officer',  line: '“Good evening. Everything is secure — though only Purser clearance opens the Lower Vault.”', clue: 'vault' },
    { speaker: 'Watch Officer', line: '“Boat Deck aft holds the signal post. Cold Atlantic air up there tonight.”', clue: null },
  ],
  guard: [
    { speaker: 'Deck Sailor',   line: '“Lower Deck vestibule’s watched tight. Nobody gets past that steel door without the Purser’s key.”', clue: 'vault' },
    { speaker: 'Security Hand', line: '“Keep to the public galleries unless you’ve got crew papers.”', clue: null },
  ],
  cook: [
    { speaker: 'Galley Chef',   line: '“Roast duck’s up at the plate pass! Crew stairs port side drop straight down to E, F, and Lower.”', clue: null },
  ],
  waiter: [
    { speaker: 'Card Dealer',   line: '“Table one in the A-Deck Smoking Room is open if you care to test your luck at Blackjack.”', clue: 'blackjack' },
  ],
};

const SALOON_TABLE_NOTES = [
  '1912 First-Class Menu: Consommé Olga, Filet Mignon Lili, Waldorf Pudding.',
  'Crystal champagne service — a napkin bears a pencil note: “C-Deck Purser Safe · 9 PM.”',
  'Seating card for Table 01: “Lord & Lady Astor — Private Vault Deposit #14.”',
  'Silver service tray — polished to a mirror sheen. No contraband hidden here.',
];

/**
 * Rich, responsive contextual [E] InteractionManager:
 * - Diegetic 3D pulsing AR diamond reticle + world-position export for screen-projected [E] pill
 * - Talk / Eavesdrop on ANY nearby NPC (with real heist clues!)
 * - Inspect D-Deck Dining Saloon tables, service pass, bars, desks, loot, outfits, hide spots
 * - Authored portals[] doors (2.8 m reach, camera-facing bias, real pivot swing & collider toggle)
 * - Forward Elevator (lift.forward) 5 stops + sliding gates
 * - Full playable Blackjack mini-game at A.smoking.card01.serve
 */
/** A long name is cut between words, never in the middle of one. */
const short = (s, n = 30) => { if (s.length <= n) return s; const c = s.slice(0, n), i = c.lastIndexOf(' '); return (i > 12 ? c.slice(0, i) : c) + '…'; };

export class InteractionManager {
  constructor(shipLoader, collisionWorld, audioManager, scene) {
    this.shipLoader = shipLoader;
    this.collisionWorld = collisionWorld;
    this.audioManager = audioManager;

    this.pending=new Set();this.animating=new Set();this.doorStates = new Map();
    this.keysHeld = new Set();
    this.lootCollected = new Set();
    this.cluesDiscovered = new Set();
    this._npcTalkCounts = new Map();
    this._inspectedProps = new Set();

    this.objectives = [
      { id: 'talk',    text: 'Gather a clue in the Dining Saloon [E]', pos: [2.25, 0, 7.15], deck: 'D', done: false },
      { id: 'purser',  text: 'Acquire Purser Vault Key (Deck C)',      pos: [5.0, 3.6, 7.15], deck: 'C', done: false },
      { id: 'vault',   text: 'Breach Bullion Vault (Lower Deck)',      pos: [4.2, -10.8, 0],  deck: 'Lower', done: false },
      { id: 'extract', text: 'Extract at Aft Boat Deck Signal',        pos: [-3.6, 14.4, 9.45], deck: 'Boat', done: false },
    ];
    this.extractionCountdown = null;

    // Forward lift state
    const liftDef = (this.shipLoader.lifts || [])[0] || null;
    this.lift = {
      def: liftDef,
      currentStopIdx: 0,
      targetStopIdx: 0,
      cabY: 0,
      moving: false,
      gateOpen: true,
      selectorOpen: false,
      isPointInCab: (x, y, z) => {
        if (!liftDef || !liftDef.cab_polygon) return false;
        if (Math.abs(y - this.lift.cabY) > 1.2) return false;
        return pointInPoly(x, z, liftDef.cab_polygon);
      },
    };
    

    // Diegetic 3D AR reticle diamond over active interactable
    const retGeo = new THREE.OctahedronGeometry(0.055, 0);
    const retMat = new THREE.MeshBasicMaterial({
      color: 0xe8c67c,
      wireframe: false,
      transparent: true,
      opacity: 0.9,
      depthTest: false,
    });
    this.reticle = new THREE.Mesh(retGeo, retMat);
    this.reticle.renderOrder = 999;
    this.reticle.visible = false;
    if (scene) scene.add(this.reticle);

    this.nearestPrompt = null;
    this._time = 0;

    // Playable Blackjack mini-game state
    this.blackjack = {
      open: false,
      bankroll: 250,
      bet: 25,
      playerHand: [],
      dealerHand: [],
      status: 'Place your bet or press Deal.',
      roundActive: false,
    };
  }

  getActiveObjective() {
    if(this.raid)return this.raid.objective;
    return this.objectives.find(o => !o.done) || this.objectives[this.objectives.length - 1];
  }

  grantVaultKey() {
    this.keysHeld.add('Lower.vault');
    const obj = this.objectives.find(o => o.id === 'purser');
    if (obj) obj.done = true;
    const tObj = this.objectives.find(o => o.id === 'talk');
    if (tObj) tObj.done = true;
    this.audioManager?.playCluePing();
  }

  setDoorOpen(id,open,npc=false){
    const p=this.shipLoader.portalsById.get(id),v=this.shipLoader.doorVisuals.get(id)
    if(this.pending.has(id)||!v||this.animating.has(v))return false
    if(!open&&this.occupied(p))return false
    if(open&&this.living?.slams?.holds(id))return false   // slammed in somebody's face (Slams.js)
    const quiet=this.match?.hush,start=()=>{
      if(!quiet)this.match?.world.door(id,open)
      this.doorStates.set(id,open)
      if(!open)this.collisionWorld.setDoorColliderOpen(id,false)
      if(open){
        const q=this.playerPos
        v.swing=q&&!npc?Math.sign(p.dx*(q.z-p.pos[2])-p.dz*(q.x-p.pos[0]))||1:1
      }
      v.target=open?1:0;this.animating.add(v)
      if(!npc)this.audioManager?.playDoor(open)
    }
    if(open){
      this.pending.add(id)
      this.shipLoader.behind(p).then(start).catch(e=>{console.error(e);this.notify?.('Door unavailable. Try again.')}).finally(()=>this.pending.delete(id))
    }else start()
    return true
  }
  occupied(p){
    const inside=q=>q&&Math.abs(q.y-p.pos[1])<1.65&&Math.abs(q.x-p.pos[0])<p.dx*p.width/2+.37&&Math.abs(q.z-p.pos[2])<p.dz*p.width/2+.37
    return inside(this.playerPos)||this.people?.some(n=>inside(n.pos))
  }
  tickDoors(dt){
    for(const v of this.animating){
      const id=v.portal.id
      v.angle=Math.max(0,Math.min(1,v.angle+(v.target?1:-1)*dt*(v.hinge?.73:2.55)))
      if(v.hinge){v.hinge.rotation.y=v.angle*v.angle*(3-2*v.angle)*Math.PI/2;v.hinge.updateMatrix();if(v.wheel){v.wheel.rotation.z=v.angle*6.28;v.wheel.updateMatrix()}}
      // Retract into the jamb. No leaf projects into the passage or camera.
      for(const {face,turn} of v.leaves){
        if(turn){face.rotation.y=turn*v.angle*v.angle*(3-2*v.angle);continue}
        face.visible=v.angle<1
        face.scale.x=Math.max(.0001,1-v.angle*v.angle*(3-2*v.angle))
      }
      if(v.angle===v.target){
        this.animating.delete(v)
        this.collisionWorld.setDoorColliderOpen(id,!!v.target)
        if(v.target&&id==='Lower.vault.door'){
          this.objectives.find(o=>o.id==='vault').done=true
          if(!this.raid&&this.living?.mode!=='live')this.extractionCountdown??=180
        }
      }
    }
  }
  toggleDoor(portal, playerRole) {
    if (this.living?.slams?.holds(portal.id)) return { ok: false, message: 'It is held shut · Wait, or go round' };
    const isOpen = !!this.doorStates.get(portal.id);
    if (!isOpen && portal.locked) {
      if (portal.strong) { this.audioManager?.playLocked(); return { ok: false, message: 'An iron door · It opens by its number, or not at all' }; }   // whatever you are wearing
      // Locked up (Takedown.js): no uniform opens your own cell.
      if (portal.key === 'brig') { this.audioManager?.playLocked(); return { ok: false, message: 'Locked · Hold F to pick it' }; }
      const needsKey = portal.key || portal.id;
      const hasKey = this.keysHeld.has(needsKey) || (portal.id === 'Lower.vault.door' && this.keysHeld.has('Lower.vault'));
      const roleAllowed = (portal.roles || []).includes(playerRole) || playerRole === 'officer';
      // Living Ship: a passenger's cabin opens only with its key. No disguise or lock-pick gets you in;
      // the key is what a cabin job is about (see Jobs.js). Crew doors keep their uniform rules.
      if (this.living?.mode === 'live' && (portal.roles || []).includes('occupant') && !hasKey) {
        this.audioManager?.playLocked();
        return { ok: false, message: this.living.lockpick?.left ? 'Locked · Hold F to pick it' : 'Locked · No picks left. You need this cabin’s key.' };
      }
      if (!hasKey && !roleAllowed && !portal.pickable) {
        this.audioManager?.playLocked();
        return { ok: false, message: portal.id === 'Lower.vault.door' ? 'Vault Locked — Purser Key Required (Deck C)' : 'Door Locked' };
      }
    }
    if(!this.setDoorOpen(portal.id,!isOpen))return {ok:false,message:this.pending.has(portal.id)?'Preparing passage':'Wait for the door or step clear'}
    return {ok:true,message:isOpen?'Closing door':'Opening passage'}
  }

  npcTouchNearbyDoors(deckId, x, z, room = 2.2) {   // room: how close you may stand to a door and still have it open on you
    const portals = this.shipLoader.portalsByDeck.get(deckId) || [];
    for (const p of portals) {
      if(p.locked||!p.leaf)continue
      if(this.playerPos&&Math.abs(this.playerPos.y-p.pos[1])<1.7&&Math.hypot(p.pos[0]-this.playerPos.x,p.pos[2]-this.playerPos.z)<room)continue
      if (this.doorStates.get(p.id)) continue;
      if (Math.hypot(p.pos[0] - x, p.pos[2] - z) < .72) {
        this.setDoorOpen(p.id,true,true);
      }
    }
  }

  dispatchLiftToDeck(deckId) {
    if (!this.lift.def) return false;
    const idx = this.lift.def.stops.findIndex(s => s.deck === deckId);
    if (idx < 0||this.lift.moving||this.lift.waiting) return false;
    if (idx === this.lift.currentStopIdx && !this.lift.moving) {
      this.lift.gateOpen = true;
      
      this.audioManager?.playLiftChime();
      return true;
    }
    const curDeck = this.lift.def.stops[this.lift.currentStopIdx].deck;
    this.lift.gateOpen = false;
    this.collisionWorld.setLiftGateOpen(curDeck, false);
    this.lift.targetStopIdx = idx;
    this.lift.waiting=true
    this.shipLoader.prepare([deckId]).then(()=>{this.lift.ready=true}).catch(e=>{
      console.error(e);this.lift.waiting=false;this.lift.gateOpen=true;this.notify?.('Lift unavailable')
    })
    this.lift.selectorOpen = false;
    this.audioManager?.playLiftChime();
    return true;
  }

  /**
   * Finds the best contextual interactable within 2.8 m, preferring targets in front of the camera.
   */
  findNearestInteractable(player, npcManager, camForwardXZ = { x: 0, z: -1 }) {
    const p = player.position;
    const deck = player.currentDeck;
    let best = null;
    let bestScore = Infinity;

    const slam = this.living?.slams?.near(player); if (slam) return slam;   // with somebody after you, before anything else
    const consider = (item, dist, worldPos) => {
      // Facing bias: objects in front of camera get lower (better) score than objects behind
      const dx = worldPos[0] - p.x;
      const dz = worldPos[2] - p.z;
      const len = Math.hypot(dx, dz) || 1;
      const dot = (dx / len) * camForwardXZ.x + (dz / len) * camForwardXZ.z;
      if(Math.abs(worldPos[1]-p.y-1.4)>1.05)return
      // A cabin's prize can stand inside or behind the furniture: being in that room is enough to see it.
      if(!(item.marker?.kind==='loot'&&item.marker.room===player.currentRoom?.id&&this.shipLoader.cabins?.has(item.marker.room))&&this.collisionWorld.sight(deck,{x:p.x,y:p.y+1.36,z:p.z},{x:worldPos[0],y:p.y+1.36,z:worldPos[2]},.015,item.portal)<.999)return
      if(dot<-.25&&len>1.05&&!item.marker?.jewel&&!(item.portal&&this.raid&&cabinDoor(this.raid,item.portal)&&len<1.8))return
      const door=item.kind==='door'
      // Of two doors facing each other across a passage, the one you are looking at: the nearer used to win from behind your back.
      const score=dist-dot*.85-(item.portal&&this.raid&&cabinDoor(this.raid,item.portal)&&player.currentRoom?.kind!=='cabins'&&dist<1.85&&dot>-.1&&!this.doorStates.get(item.portal.id)?4:0)-(item.marker?.jewel?(item.marker.kindId===4?4:5):0)-(door&&player.currentRoom?.kind!=='cabins'&&dist<1.05&&dot>-.1&&!this.doorStates.get(item.portal.id)?2.8:0)+(door&&dot<-.1?3:0)-(item.spot?(this.living.heat?.chase?9:dot>.75?4.5:0):0)+(door&&this.doorStates.get(item.portal.id)&&dot<.1?1:0)
      if(!door&&dist>.3){
        for(const portal of this.shipLoader.portalsByDeck.get(deck)||[]){
          if(!portal.leaf||this.shipLoader.doorVisuals.get(portal.id)?.angle===1)continue
          const x=portal.pos[0]-p.x,z=portal.pos[2]-p.z
          const t=portal.dx?z/dz:x/dx
          if(t>0&&t<1&&Math.abs(portal.dx?x-t*dx:z-t*dz)<portal.width/2)return
        }
      }
      if (score < bestScore) {
        bestScore = score;
        best = { ...item, dist, worldPos };
      }
    };

    // 1. Inside Lift Cab
    if (this.lift.def && this.lift.isPointInCab(p.x, p.y, p.z)) {
      return {
        kind: 'lift_cab',
        label: this.lift.moving ? 'Lift Moving…' : 'Select Floor',
        dist: 0,
        worldPos: [-5.8, this.lift.cabY + 1.5, -2.2],
      };
    }

    // 2. Lift Call Button
    if (this.lift.def) {
      const stop = this.lift.def.stops.find(s => s.deck === deck);
      if (stop) {
        const callM = this.shipLoader.markersById.get(stop.call);
        if (callM) {
          const d = Math.hypot(callM.pos[0] - p.x, callM.pos[2] - p.z);
          if (d < 2.6) {
            consider({
              kind: 'lift_call',
              deck: stop.deck,
              label: (this.lift.def.stops[this.lift.currentStopIdx].deck === deck && !this.lift.moving)
                ? 'Open Lift Gate'
                : 'Call Forward Lift',
            }, d, [callM.pos[0], callM.pos[1] + 1.35, callM.pos[2]]);
          }
        }
      }
    }

    // 3. Portals / Doors (generous 2.8 m reach)
    const portals = this.shipLoader.portalsByDeck.get(deck) || [];
    for (const portal of portals) {
      if (!portal.leaf && !portal.leaf2 && !portal.locked) continue;
      const d = Math.hypot(portal.pos[0] - p.x, portal.pos[2] - p.z);
      if (d < 2.05) {
        const isOpen = !!this.doorStates.get(portal.id);
        let label = isOpen ? 'Close door' : 'Open · '+(this.shipLoader.roomsById.get(player.currentRoom?.id===portal.b?portal.a:portal.b)?.name||'Door')
        
        if (!isOpen && portal.id === 'Lower.vault.door') {
          label = this.keysHeld.has('Lower.vault') ? 'Unlock Bullion Vault' : 'Vault Locked (Key Req.)';
        } else if (!isOpen && portal.strong && portal.locked) {
          label = 'Iron door · Locked';
        } else if (!isOpen && portal.locked) {
          label = this.keysHeld.has(portal.key||portal.id)?'Unlock '+(this.shipLoader.roomsById.get(portal.b)?.name||'door'):this.living?.mode==='live'&&(portal.roles||[]).includes('occupant')?(this.living.lockpick?.left?(FAIR?'Locked room':'Locked cabin')+' · Hold F to pick':(FAIR?'Locked room':'Locked cabin')+' · key needed'):portal.pickable?'Pick lock':'Restricted door';
        }
        if(this.raid&&!isOpen&&cabinDoor(this.raid,portal))label=canEnter(this.raid,portal)?'Open cabin':'Locked · Hold F to pick'
        if(portal.specie)label=isOpen?'Close vault':this.keysHeld.has(portal.key)||player.role==='officer'||player.role==='purser'?'Open Specie Room':this.raid?'Hold F to crack vault':'Purser clearance required'
        if(this.pending.has(portal.id)) label='Preparing passage'
        consider({ kind: 'door', portal, label }, d, [portal.pos[0], portal.pos[1] + 1.35, portal.pos[2]]);
      }
    }

    // 4. Purser's Vault Key (Deck C)
    if (deck === 'C' && !this.keysHeld.has('Lower.vault')) {
      const desk = this.shipLoader.markersById.get('C.purser.desk');
      if (desk) {
        const d = Math.hypot(desk.pos[0] - p.x, desk.pos[2] - p.z);
        if (d < 2.8) {
          consider({ kind: 'purser_key', label: 'Take Purser Vault Key' }, d, [desk.pos[0], desk.pos[1] + 1.25, desk.pos[2]]);
        }
      }
    }

    // 5. Nearby NPCs — Talk / Eavesdrop (makes the ship feel genuinely alive!)
    if (npcManager && !(this.living?.mode === 'live' && this.living.lens)) {   // aboard, Lens.js says who you are looking at
      for (const npc of npcManager.npcs) {
        if (npc.aboard) continue;   // already sitting in a lifeboat
        if (!npc.visible || npc.deck !== deck || npc.casinoGuest) continue;
        if(this.living?.mode==='live'&&!this.living._canTalk(npc))continue;
        const d = Math.hypot(npc.pos.x - p.x, npc.pos.z - p.z);
        if (d < 2.7) {
          consider({
            kind: 'npc',
            npc,
            label: `Talk · ${npc.name}`,
          }, d, [npc.pos.x, npc.pos.y + 1.88, npc.pos.z]);
        }
      }
    }

    // 6. Authored Markers (loot, outfit, hide, exit, blackjack, AND saloon serve/work tables!)
    const markers = this.shipLoader.markersByDeck.get(deck) || [];
    for (const m of markers) {
      const isCard = m.id === 'A.smoking.card01.serve' || m.id === 'A.smoking.card02.serve';
      const isInspectable = m.kind === 'loot' || m.kind === 'outfit' || m.kind === 'hide' ||
        m.kind === 'exit' || m.kind === 'serve' || m.kind === 'work' || isCard;
      if (m.kind === 'serve' && !isCard && this.living?.mode === 'live') continue;   // a laid table is only furniture
      if (m.kind === 'work' && m.room === 'E.stores') continue;   // the Red Room: no linen to inspect here any more
      if (!isInspectable||(this.raid||this.living?.mode==='live')&&m.kind==='exit') continue;
      if(m.kind==='hide'&&this.raid&&this.shipLoader.cabins.has(m.room))continue
      if(m.specie&&player.currentRoom?.id!==m.room)continue
      if(m.originalCache&&this.raid)continue
      if(m.jewel&&(this.raid||this.living?.mode==='live')&&m.room!==player.currentRoom?.id)continue
      if(m.jewel&&!this.raid&&this.living?.mode!=='live')continue
      if (m.kind === 'loot' && this.lootCollected.has(m.id)) continue;

      const ref = m.jewel ? this.shipLoader.cabins.get(m.room).desk : m.pos;
      const d = Math.hypot(ref[0] - p.x, ref[2] - p.z);
      if (d < (m.jewel?2.18:2.4)) {
        let label = 'Inspect';
        if (isCard) label = 'Play Blackjack';
        else if (m.kind === 'loot') label = m.underworld ? `Steal · ${m.label} ($${m.value.toLocaleString()})` : (m.label ? `Collect · ${short(m.label)}` : 'Collect Loot');
        else if (m.kind === 'outfit') label = this.living?.mode === 'live' ? 'Change clothes' : 'Change Disguise';
        else if (m.kind === 'hide') label = player.isHiding ? 'Leave Cover' : 'Hide Here';
        else if (m.kind === 'exit') label = 'Activate Extraction Signal';
        else if (m.kind === 'serve') label = 'Inspect Dining Table';
        else if (m.kind === 'work') label = m.label ? `Inspect · ${short(m.label)}` : 'Inspect Station';

        if(m.kind==='loot'&&this.living?.mode==='live'){
          if(m.underworld)label=`Steal · ${m.label} ($${m.value.toLocaleString()})`;
          else if(m.jewel)label=`Steal · ${m.label} ($${(m.value||350).toLocaleString()})`;
          else label='Take '+short(m.label||'cache')+' · $'+this.living.lootValue(m,bonusFor(m));
        }
        else if(m.jewel)label='Take '+m.label+'   £'+prizeValue(this.raid,m)
        consider({ kind: 'marker', marker: m, isCard, label }, d + (m.kind === 'serve' ? 0.35 : 0), [m.pos[0], m.pos[1] + (m.underworld && m.room === 'E.stores' ? 0.6 : 1.15), m.pos[2]]);   // the till stands on the bar: 1.15 more put it out of reach
      }
    }

    this.shipLoader.ground?.offers(player, consider);   // the Fair's trains (Fair.js)

    // 7. Voyage: a cabin wardrobe or bed to hide in (Hiding.js). Facing it, or being chased, puts it first.
    const spot = this.living?.mode === 'live' && this.living.hiding?.near();
    // Something to steal in reach comes before a hiding place, unless someone is after you.
    const loot = best?.marker?.kind === 'loot' && best.dist < (best.marker.job ? 2 : 1.5) && !this.living.heat?.chase;
    if (spot && !spot.body && !loot) {
      const x = Math.max(spot.x - spot.w, Math.min(spot.x + spot.w, p.x)), z = Math.max(spot.z - spot.d, Math.min(spot.z + spot.d, p.z));
      consider({ kind: 'hide', spot, label: spot.kind === 'bed' ? 'Hide under the bed' : 'Hide in the wardrobe' }, Math.hypot(x - p.x, z - p.z),
        [x + (p.x - x) * 0.22, p.y + (spot.kind === 'bed' ? 0.6 : 1.3), z + (p.z - z) * 0.22]);
    }

    return best;
  }

  interact(player, npcManager, camForwardXZ, callbacks = {}) {
    if(this.living?.mode==='payout')return null;
    if (player.isHiding) {
      if (!this.living?.hiding?.leave()) player.setHiding(false);
      this.audioManager?.playDoor(true);
      return { ok: true, message: 'Stepped out of cover' };
    }
    const target = this.overrideTarget || this.findNearestInteractable(player, npcManager, camForwardXZ);
    if (!target) return null;
    if (target.spot) return this.living.hiding.enter(target.spot);

    if (target.kind === 'slam') return this.living.slams.slam(target);
    if (target.kind === 'ride') return this.shipLoader.ground.take(target.ride);
    if (target.kind === 'door') {
      if(this.raid&&cabinDoor(this.raid,target.portal)&&!canEnter(this.raid,target.portal))return {ok:false,message:'Hold F to pick the lock, then E to open'}
      if(!this.doorStates.get(target.portal.id)&&this.shipLoader.cabins.has(target.portal.b)&&player.currentRoom?.id===target.portal.b)return {ok:this.setDoorOpen(target.portal.id,true),message:'Leaving cabin'};
      return this.toggleDoor(target.portal, player.role);
    }
    if (target.kind === 'lift_call') {
      this.dispatchLiftToDeck(target.deck);
      return { ok: true, message: `Forward Lift dispatched to Deck ${target.deck}` };
    }
    if (target.kind === 'lift_cab') {
      if (!this.lift.moving&&!this.lift.waiting) {
        this.lift.selectorOpen = true;
        callbacks.onLiftSelector?.(this.lift.selectorOpen);
      }
      return { ok: true, message: '' };
    }
    if (target.kind === 'purser_key') {
      this.grantVaultKey();
      return { ok: true, message: 'Purser Vault Key acquired — Lower Vault unlocked!', subtitle: 'CLUE UPDATED · Head down to Lower Deck Bullion Vault' };
    }
    if (target.kind === 'npc') {
      if(this.living?.mode==='live'){this.living._openSocial(target.npc);return {ok:true};}
      const npc = target.npc;
      const lines = NPC_DIALOGUE_BY_ROLE[npc.role] || NPC_DIALOGUE_BY_ROLE.passenger;
      const idx = (this._npcTalkCounts.get(npc.id) || 0) % lines.length;
      this._npcTalkCounts.set(npc.id, idx + 1);
      const entry = lines[idx];

      // Make NPC turn gently toward the player
      npc.facing = Math.atan2(player.position.x - npc.pos.x, player.position.z - npc.pos.z);
      npc.model.rotation.y = npc.facing;
      npc.waitTimer = Math.max(npc.waitTimer, 4.0);

      this.talk?.(npc,entry,idx);

      // Mark initial "Gather a clue" objective done!
      const tObj = this.objectives.find(o => o.id === 'talk');
      if (tObj && !tObj.done) {
        tObj.done = true;
        this.audioManager?.playCluePing();
      }
      if (entry.clue) this.cluesDiscovered.add(entry.clue);

      return {
        ok: true,
        speaker: entry.speaker,
        subtitle: entry.line,
        message: entry.clue ? 'New Heist Clue Logged' : '',
      };
    }
    if (target.kind === 'marker') {
      const m = target.marker;
      if (target.isCard) {
        this.blackjack.open = true;
        callbacks.onBlackjack?.(true);
        this.audioManager?.playChipClink();
        return { ok: true, message: 'Palm Court Blackjack Table' };
      }
      if (m.kind === 'loot') {
        if(this.lootCollected.has(m.id))return {ok:false};
        if(this.living?.mode==='live'){
          // Single award path for every live pickup (underworld room loot, cabin desk jewels, caches).
          // collectRoomLoot -> lootValue (+ club job bonus once) -> _awardHaul; lootCollected guards re-pickup.
          const lead=bonusFor(m);
          this.lootCollected.add(m.id);
          if(m.display)m.display.visible=false;
          const res=this.living.collectRoomLoot(m,lead);
          if(lead)pay(lead);
          return {ok:true,message:res.message};
        }
        if(m.display)m.display.visible=false;this.lootCollected.add(m.id);
        if(this.raid?.cross){this.raid.cross.collect(m);return {ok:true}}
        if(this.raid){this.raid.loot(m.label||'Stateroom cache',m.value||(m.room==='Lower.vault'?2400:350));return {ok:true}}
        const lead=bonusFor(m);if(lead){pay(lead);return {ok:true,message:this.living?.mode==='live'?lead.title+' · Cabin searched':lead.title+' · £'+lead.bonus+' earned'}}
        this.audioManager?.playCluePing();
        return { ok: true, message: `Collected: ${m.label || 'Valuable Cache'}` };
      }
      if (m.kind === 'hide') {
        player.setHiding(true);
        this.audioManager?.playDoor(false);
        return { ok: true, message: 'Concealed — press [E] to exit cover' };
      }
      if (m.kind === 'outfit') {
        if (this.living?.mode === 'live') return this.living.changeClothes();
        callbacks.onCycleOutfit?.();
        this.audioManager?.playCluePing();
        return { ok: true, message: 'Disguise Equipped' };
      }
      if (m.kind === 'exit') {
        if(!this.objectives.slice(0,3).every(o=>o.done))return {ok:false,message:'Finish the vault objectives before extraction.'};const ex = this.objectives.find(o => o.id === 'extract');
        if (ex) ex.done = true;
        this.audioManager?.playCluePing();
        return { ok: true, message: 'Extraction Signal Activated — Mission Ready!' };
      }
      if (m.kind === 'serve') {
        const noteIdx = this._inspectedProps.size % SALOON_TABLE_NOTES.length;
        this._inspectedProps.add(m.id);
        const tObj = this.objectives.find(o => o.id === 'talk');
        if (tObj && !tObj.done) {
          tObj.done = true;
          this.audioManager?.playCluePing();
        } else {
          this.audioManager?.playCardSnap();
        }
        return { ok: true, speaker: 'Dining Table', subtitle: SALOON_TABLE_NOTES[noteIdx] };
      }
      if (m.kind === 'work') {
        this.audioManager?.playCardSnap();
        return { ok: true, speaker: m.prop || 'Station', subtitle: m.label || 'Crew service station.' };
      }
    }
    return null;
  }

  // --- Playable Blackjack Mini-Game ---
  _drawCard() {
    const ranks = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
    const suits = ['♠','♥','♦','♣'];
    const rank = ranks[Math.floor(Math.random() * ranks.length)];
    const suit = suits[Math.floor(Math.random() * suits.length)];
    const val = rank === 'A' ? 11 : (['J','Q','K'].includes(rank) ? 10 : Number(rank));
    return { label: rank + suit, val, isAce: rank === 'A' };
  }

  handTotal(hand) {
    let sum = 0;
    let aces = 0;
    for (const c of hand) { sum += c.val; if (c.isAce) aces++; }
    while (sum > 21 && aces > 0) { sum -= 10; aces--; }
    return sum;
  }

  _settleRound(bj) {
    if(bj.beforeDeal==null)return;
    this.living?.settleCasino(bj.bankroll-bj.beforeDeal);
    bj.beforeDeal=null;
  }

  blackjackDeal() {
    const bj = this.blackjack;
    if(bj.roundActive)return bj;
    if (bj.bankroll < bj.bet) bj.bankroll = 250;
    bj.beforeDeal=bj.bankroll;
    bj.bankroll -= bj.bet;
    bj.playerHand = [this._drawCard(), this._drawCard()];
    bj.dealerHand = [this._drawCard(), this._drawCard()];
    bj.roundActive = true;
    this.audioManager?.playCardSnap();
    const pt = this.handTotal(bj.playerHand);
    if (pt === 21) {
      bj.bankroll += Math.floor(bj.bet * 2.5);
      bj.roundActive = false;
      this._settleRound(bj);
      bj.status = 'Blackjack! You win $' + Math.floor(bj.bet * 1.5);
      this.audioManager?.playChipClink();
    } else {
      bj.status = `Your total: ${pt}. Hit or Stand?`;

    }
    return bj;
  }

  blackjackHit() {
    const bj = this.blackjack;
    if (!bj.roundActive) return bj;
    bj.playerHand.push(this._drawCard());
    this.audioManager?.playCardSnap();
    const pt = this.handTotal(bj.playerHand);
    if (pt > 21) {
      bj.roundActive = false;
      this._settleRound(bj);
      bj.status = `Bust (${pt}). Dealer wins.`;
    } else if (pt === 21) {
      return this.blackjackStand();
    } else {
      bj.status = `Your total: ${pt}. Hit or Stand?`;
    }
    return bj;
  }

  blackjackStand() {
    const bj = this.blackjack;
    if (!bj.roundActive) return bj;
    while (this.handTotal(bj.dealerHand) < 17) {
      bj.dealerHand.push(this._drawCard());
    }
    const pt = this.handTotal(bj.playerHand);
    const dt = this.handTotal(bj.dealerHand);
    bj.roundActive = false;
    if (dt > 21 || pt > dt) {
      bj.bankroll += bj.bet * 2;
      bj.status = `You win! (${pt} vs ${dt}) +$${bj.bet}`;
      this.audioManager?.playChipClink();
    } else if (pt === dt) {
      bj.bankroll += bj.bet;
      bj.status = `Push (${pt}). Bet returned.`;
    } else {
      bj.status = `Dealer wins (${dt} vs ${pt}).`;
    }
    this._settleRound(bj);
    return bj;
  }

  update(dt, player, npcManager, camForwardXZ) {
    this._time += dt;
    this.playerPos=player.position;this.people=npcManager?.npcs
    this.tickDoors(dt)
    const L=this.lift,S=this.shipLoader
    for(const [deck,gate] of S.liftGateMeshes){
      const open=L.gateOpen&&L.def.stops[L.currentStopIdx].deck===deck
      gate.position.x=Math.max(-1.17,Math.min(0,gate.position.x+(open?-1:1)*dt*3))
      this.collisionWorld.setLiftGateOpen(deck,open&&gate.position.x<=-1.16)
    }
    if(L.waiting&&L.ready&&S.liftGateMeshes.get(L.def.stops[L.currentStopIdx].deck)?.position.x===0){
      L.ready=L.waiting=false;L.moving=true
    }

    // 1. Update forward lift cab movement
    if (this.lift.def && this.lift.moving) {
      const stop = this.lift.def.stops[this.lift.targetStopIdx];
      if (stop) {
        const diff = stop.cab_floor - this.lift.cabY;
        const speed = 2.8;
        const step = Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
        this.lift.cabY += step;
        if (Math.abs(stop.cab_floor - this.lift.cabY) < 0.01) {
          this.lift.cabY = stop.cab_floor;
          this.lift.currentStopIdx = this.lift.targetStopIdx;
          this.lift.moving = false;
          this.lift.gateOpen = true;
          
          this.audioManager?.playLiftChime();
        }
      }
    }

    if(S.liftCabGroup){S.liftCabGroup.position.y=L.cabY;S.liftNeedle?.(L.cabY)}
    this.collisionWorld.updateLiftCabY(L.cabY)
    // 2. Refresh nearest interactable prompt
    this.nearestPrompt = player.isHiding?{kind:'hide',dist:0,label:'Leave cover',worldPos:player.position.toArray()}:this.findNearestInteractable(player, npcManager, camForwardXZ);

    // 3. Position & bob diegetic 3D AR reticle above active interactable
    if (this.reticle) {
      if (this.nearestPrompt && this.nearestPrompt.worldPos) {
        const wp = this.nearestPrompt.worldPos;
        this.reticle.position.set(wp[0], wp[1] + 0.16 + Math.sin(this._time * 4.0) * 0.035, wp[2]);
        this.reticle.rotation.y = this._time * 2.2;
        this.reticle.visible = true;
      } else {
        this.reticle.visible = false;
      }
    }

    // 4. Extraction countdown if active
    if (this.extractionCountdown !== null && this.extractionCountdown > 0) {
      this.extractionCountdown = Math.max(0, this.extractionCountdown - dt);
    }
  }
}
