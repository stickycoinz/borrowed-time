import { FAIR, HOME } from './Place.js?v=20261223-wheel1';
import { DECK_ORDER } from './ShipLoader.js?v=20261223-wheel1';
import { Wells } from './Wells.js?v=20261223-wheel1';
import { showWells, onLanding } from './Saloon.js?v=20261223-wheel1';

function casts(g,on){
  if((g.userData.casts??true)===on)return
  g.userData.casts=on
  g.traverse(o=>{if(!o.isMesh)return;if(on){if(o.userData.cast)o.castShadow=true}else{o.userData.cast=o.castShadow;o.castShadow=false}})
}

export class DeckManager {
  constructor(shipLoader) {
    this.shipLoader = shipLoader;
    this.wells = FAIR ? null : new Wells(shipLoader);
    this.activeDeck = HOME;
    this.showCeilings = true;
    this.showExterior = true;
    this.breakActive = false;
    this.breakProgress = 0;
    this.visibleChunkIds = new Set();
    this._lastNearStair = false;
    this._lastNearAft = false;
  }


  async activateDeck(deck,near=true,aft=false){
    const s=this.shipLoader
    this.activeDeck=deck;s.enter?.(deck)
    const token=this.token=(this.token||0)+1
    await s.prepare([deck])
    if(token!==this.token)return
    this.displayDeck=deck
    this.show(deck,null)
    if(FAIR)return
    const i=DECK_ORDER.indexOf(deck)
    s.prepare(DECK_ORDER.slice(Math.max(0,i-1),i+2)).catch(console.error)
  }
  show(deck,stair,pos=this.lastPos){
    const s=this.shipLoader
    if(FAIR){const ids=this.visibleChunkIds=new Set(s.floors.get(deck));for(const [id,g] of s.loadedChunks)g.visible=ids.has(id)&&(this.showCeilings||!id.includes('ceiling'));return}
    const ids=new Set(['lift.cab'])
    for(const id of s.floors.get(deck)||[])if(this.showCeilings||!id.includes('ceiling'))ids.add(id)
    if(this.showExterior&&['Boat','A'].includes(deck)){ids.add('ship.fore');ids.add('ship.aft')}
    if(stair)for(let other of [stair.from_deck,stair.to_deck])if(other!==deck){
      ids.add(other+'.main');ids.add(other+'.aft')
    }
    if(deck==='C'&&pos&&onLanding(pos.x,pos.z))ids.add('B.main') // the top of the stairs shows from the whole landing
    for(const [id,g] of s.loadedChunks)g.visible=ids.has(id)
    showWells(ids,deck,pos)
    // a deck that only shows through a stairwell must not throw its shadow on the one you are standing on
    for(const [id,g] of s.loadedChunks)if(g.visible)casts(g,!/^[A-F]\.main$/.test(id)||id===deck+'.main')
    this.visibleChunkIds=ids
  }
  updateVisibilityForPlayer(pos,stair,inLift){
    const deck=this.displayDeck||this.activeDeck,s=this.shipLoader
    let next=stair
    if(!next&&!inLift)for(let st of s.data.stairs){
      const pt=deck===st.from_deck?st.bottom:deck===st.to_deck?st.top:null
      if(pt&&Math.hypot(pos.x-pt[0],pos.z-pt[2])<3.5){next=st;break}
    }
    this.show(deck,next,pos)
    if(!this.lastPos||this.lastPos.distanceToSquared(pos)>1||this.lastDeck!==deck){
      s.refreshLights(pos,deck);this.lastPos=pos.clone();this.lastDeck=deck
    }
  }
  /** Leaves out the other deck of a stairwell while its opening is off the screen. */
  view(eye,volume){this.wells?.view(this.visibleChunkIds,eye,volume,DECK_ORDER)}
  setShowCeilings(flag){this.showCeilings=flag;this.show(this.displayDeck,null)}
  setBreakActive(flag) {
    this.breakActive = flag;
  }

  update(dt, playerPos, activeStair, inLift, eye = null) {
    if (playerPos) {
      this.updateVisibilityForPlayer(playerPos, activeStair, inLift);
      if (this.wells) this.wells.update(eye ? this.visibleChunkIds : new Set(), eye || playerPos, DECK_ORDER);
    }
    const target = this.breakActive ? 1 : 0;
    this.breakProgress += (target - this.breakProgress) * Math.min(1, dt * 1.5);
    if (this.breakProgress > 0.001) {
      const angle = this.breakProgress * 0.09;
      this.shipLoader.aftGroup.position.set(0, -this.breakProgress * 0.6, this.breakProgress * 0.8);
      this.shipLoader.aftGroup.rotation.x = angle;
    } else {
      this.shipLoader.aftGroup.position.set(0, 0, 0);
      this.shipLoader.aftGroup.rotation.x = 0;
    }
  }

  getActiveChunkCount() {
    let n = 0;
    for (const g of this.shipLoader.loadedChunks.values()) {
      if (g.visible) n++;
    }
    return n;
  }
}
