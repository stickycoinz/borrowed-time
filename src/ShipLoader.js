import {setupCabins} from './Cabins.js?v=20261223-wheel1'
import {useCabinNumbers} from './Jobs.js?v=20261223-wheel1'
import {setupUnderworld} from './UnderworldRooms.js?v=20261223-wheel1'
import {initKit,requestChunk} from './Kit.js?v=20261223-wheel1'
import { FAIR } from './Place.js?v=20261223-wheel1';
import { THREE, loadGLB } from './three.js?v=20261223-wheel1';

export const DECK_ORDER = ['Boat', 'A', 'B', 'C', 'D', 'E', 'F', 'Lower'];

export class ShipLoader {
  constructor(scene) {
    this.scene = scene;
    this.shipRoot = new THREE.Group();
    this.shipRoot.name = 'TitanicBuild13Root';
    this.scene.add(this.shipRoot);

    this.foreGroup = new THREE.Group();
    this.foreGroup.name = 'ShipPieceFore';
    this.aftGroup = new THREE.Group();
    this.aftGroup.name = 'ShipPieceAft';
    // Ship-space texture mapping (ShipTextures.js applyTriplanar) is relative to these two pieces.
    this.foreGroup.userData.btShipSpace = true;
    this.aftGroup.userData.btShipSpace = true;
    this.shipRoot.add(this.foreGroup);
    this.shipRoot.add(this.aftGroup);

    this.data = null;
    this.decksById = new Map();
    this.chunksById = new Map();
    this.loadedChunks = new Map(); // chunkId -> THREE.Group
    this.loadingPromises = new Map();

    this.roomsById = new Map();
    this.roomsByDeck = new Map();
    this.portalsById = new Map();
    this.portalsByDeck = new Map();
    this.markersById = new Map();
    this.markersByDeck = new Map();
    this.stairsById = new Map();
    this.lifts = [];

    // Door & gate visual bindings: portalId -> { leafObj, leaf2Obj, pivot, pivot2, openAngle, openAngle2, ... }
    this.doorVisuals = new Map();
    this.liftGateMeshes = new Map(); // deckId -> { mesh, basePos, slideAxis, slideOpen }
    this.liftCabGroup = null;
    this.liftCabBaseY = 0;

    this.totalLightsNormalized = 0;
  }

  async loadManifest(url = FAIR ? './assets/fair/level.json' : './assets/ship13/ship.json') {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to load ship manifest: ${res.status}`);
    const data = await res.json();
    this.data = data;

    for (const d of data.decks || []) {
      this.decksById.set(d.id, d);
    }
    for (const c of data.chunks || []) {
      this.chunksById.set(c.id, c);
    }
    for (const r of data.rooms || []) {
      r._area = computePolygonArea(r.polygon);
      r._center = computePolygonCenter(r.polygon);
      this.roomsById.set(r.id, r);
      if (!this.roomsByDeck.has(r.deck)) this.roomsByDeck.set(r.deck, []);
      this.roomsByDeck.get(r.deck).push(r);
    }
    for (const p of data.portals || []) {
      this.portalsById.set(p.id, p);
      if (!this.portalsByDeck.has(p.deck)) this.portalsByDeck.set(p.deck, []);
      this.portalsByDeck.get(p.deck).push(p);
    }
    for (const m of data.markers || []) {
      this.markersById.set(m.id, m);
      if (!this.markersByDeck.has(m.deck)) this.markersByDeck.set(m.deck, []);
      this.markersByDeck.get(m.deck).push(m);
    }
    for (const st of data.stairs || []) {
      this.stairsById.set(st.id, st);
    }
    this.lifts = data.lifts || [];

    if (FAIR) { await (await import('./Fair.js?v=20261223-wheel1')).openFair(this); return data; }
    await initKit(this);await setupCabins(this);useCabinNumbers(data.rooms);await setupUnderworld(this);return data;
  }

  getDeckFloor(deckId) {
    const d = this.decksById.get(deckId);
    return d ? d.floor : 0;
  }

  getDeckAtY(y) {
    const decks = this.here || this.data.decks;   // at the Fair, only the floors of the district you are in (Fair.js)
    let best = decks[0]?.id || 'D';
    let bestDist = Infinity;
    for (const d of decks) {
      const dist = Math.abs(y - d.floor);
      if (dist < bestDist) {
        bestDist = dist;
        best = d.id;
      }
    }
    return best;
  }

  getSpawnMarker() {
    return this.markersById.get('D.saloon.entry') ||
      (this.data.markers || []).find(m => m.kind === 'spawn') ||
      { id: 'fallback', deck: 'D', pos: [2.28, 0, 6.64], heading: 0 };
  }

  loadChunk(id){return requestChunk(this,id)}
  getRoomAt(deckId, x, z) {
    const rooms = this.roomsByDeck.get(deckId) || [];
    let best = null;
    for (const r of rooms) {
      if (!r.polygon || r.polygon.length < 3) continue;
      if (pointInPoly(x, z, r.polygon)) {
        if (!best || r._area < best._area) best = r;
      }
    }
    return best;
  }
}

export function pointInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    const intersect = ((zi > z) !== (zj > z)) &&
      (x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function computePolygonArea(poly) {
  if (!poly || poly.length < 3) return 1e9;
  let a = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    a += (poly[j][0] + poly[i][0]) * (poly[j][1] - poly[i][1]);
  }
  return Math.abs(a * 0.5);
}

function computePolygonCenter(poly) {
  if (!poly || !poly.length) return [0, 0];
  let sx = 0, sz = 0;
  for (const p of poly) { sx += p[0]; sz += p[1]; }
  return [sx / poly.length, sz / poly.length];
}
