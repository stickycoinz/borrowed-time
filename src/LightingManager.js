import { THREE } from './three.js?v=20261223-wheel1';
import { nightSea, nightSky, deckTime, driftSteam, nearLamps } from './BoatDeck.js?v=20261223-wheel1';
import { inBaked, gradeSaloon } from './Saloon.js?v=20261223-wheel1';

/**
 * Period-appropriate early 20th-century ocean liner lighting:
 * - Constant 6-PointLight budget (1 playerFill here + 5 pooled practicals in Kit.js)
 *   so Three.js never recompiles shaders mid-walk.
 * - Warm interior bounce + cool North Atlantic moonlight sky on exterior Boat Deck.
 * - Zero per-frame Color allocations.
 */
export class LightingManager {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.shadowsEnabled = false;
    this.time = 0;

    // Exposure dial for the whole game. Cinema.js applies it (with its own tone curve) to the main view;
    // the renderer's tone mapping below is only used by the small direct draws (CCTV) and ?fx=0.
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 1.24;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = false;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Deep North Atlantic midnight sky & atmospheric haze
    this.scene.background = new THREE.Color(0x050c16);
    this.scene.fog = new THREE.FogExp2(0x071220, 0.0042);

    // One rig per kind of place. Fill is kept low so lamps, the key and occlusion make the shapes.
    const c = (h) => new THREE.Color(h);
    this.rigs = {
      in: { sky: c(0xffe6c8), ground: c(0x5a4030), hemi: 0.26, key: c(0xffe8cf), keyI: 2.9, dir: new THREE.Vector3(0.34, 1, 0.26).normalize(), fill: 0.45, env: 0.42, fog: c(0x1c120b), fogD: 0.011, back: c(0x0d0907) },
      // Lamplight does the work outside; the moon is only a cool edge from over the water.
      out: { sky: c(0x8f97a8), ground: c(0x6b4528), hemi: 0.30, key: c(0xa9bfe6), keyI: 0.6, dir: new THREE.Vector3(0.78, 1, -0.30).normalize(), fill: 0.35, env: 0.45, fog: c(0x0b1119), fogD: 0.006, back: c(0x05080e) },
      // The dining saloon and the D deck hall are lit by their bake (Saloon.js); this rig lights the people in it to match.
      saloon: { sky: c(0xffd09c), ground: c(0x7a4a2c), hemi: 0.36, key: c(0xffcb90), keyI: 1.5, dir: new THREE.Vector3(0.34, 1, 0.26).normalize(), fill: 0.3, env: 0.5, fog: c(0x1c120b), fogD: 0.006, back: c(0x0d0907) },
      // The cafe at the Fair (FairCafe.js): its gaslights do most of the work.
      vienna: { sky: c(0xffc890), ground: c(0x8a6646), hemi: 0.6, key: c(0xffdcb4), keyI: 1.2, dir: new THREE.Vector3(-0.3, 1, 0.34).normalize(), fill: 0.25, env: 0.36, fog: c(0x1a100a), fogD: 0.007, back: c(0x0c0806) },
      beer: { sky: c(0xffdcae), ground: c(0xa88a60), hemi: 0.5, key: c(0xffe6c4), keyI: 0.95, dir: new THREE.Vector3(-0.3, 1, 0.34).normalize(), fill: 0.25, env: 0.36, fog: c(0x1a100a), fogD: 0.006, back: c(0x0c0806) },
      cafe: { sky: c(0xffcf9a), ground: c(0x7c5a40), hemi: 0.5, key: c(0xffd9b0), keyI: 1.05, dir: new THREE.Vector3(0.34, 1, 0.26).normalize(), fill: 0.25, env: 0.4, fog: c(0x1c120b), fogD: 0.006, back: c(0x0d0907) },
    };
    this._dir = this.rigs.in.dir.clone();
    this._snap = new THREE.Vector3(); this._x = new THREE.Vector3(); this._y = new THREE.Vector3();
    this.envs = { in: this._roomEnv(false), out: this._roomEnv(true) };
    this.scene.environment = this.envs.in; this._envGL = {};
    this.scene.environmentIntensity = this.rigs.in.env;

    this.hemi = new THREE.HemisphereLight(0xffe6c8, 0x5a4030, 0.26);
    this.scene.add(this.hemi);

    // The key: ceiling light indoors, moonlight on the open deck. It follows the player and is the only
    // light that casts shadows. People and furniture cast (Kit.js, PropSwap.js); ceilings and walls do not,
    // so the light reaches the room. Its box is snapped to whole shadow texels so edges do not crawl.
    this.moonLight = new THREE.DirectionalLight(0xffe8cf, 2.9);
    this.moonLight.castShadow = false;
    const sh = this.moonLight.shadow, d = this.keyBox = 11;
    sh.mapSize.set(2048, 2048);
    sh.camera.near = 0.5; sh.camera.far = 24;
    sh.camera.left = -d; sh.camera.right = d; sh.camera.top = d; sh.camera.bottom = -d;
    sh.bias = -0.0006; sh.normalBias = 0.025; sh.radius = 5; sh.intensity = 0.85;
    this.scene.add(this.moonLight, this.moonLight.target);

    // 1 of 6 constant PointLights (the other 5 live in Kit.js s.pool)
    this.playerFill = new THREE.PointLight(0xffe0b2, 2.1, 20, 1.35);
    this.scene.add(this.playerFill);

    // Data-only practical definitions fed into Kit.js's 5-light pool (no extra PointLight nodes in scene)
    const practicals = [
      { pos: [1.5, -8.5, 0], color: 0xffd28a, intensity: 2.2, dist: 16 },
      { pos: [7.8, -8.4, 0], color: 0xffe4a8, intensity: 2.6, dist: 18 },
      { pos: [-8.2, -8.5, 0], color: 0xffcf88, intensity: 1.8, dist: 14 },
      { pos: [-9.8, -8.5, 34], color: 0xffcf88, intensity: 1.8, dist: 14 },
      { pos: [-8.2, -4.8, 0], color: 0xffd89c, intensity: 1.9, dist: 16 },
      { pos: [0, -4.8, -12], color: 0xffd89c, intensity: 1.8, dist: 16 },
      { pos: [0, -4.8, 16], color: 0xffd89c, intensity: 1.8, dist: 16 },
      { pos: [-3.6, 16.8, 0], color: 0xffe1aa, intensity: 2.0, dist: 18 },
      { pos: [6.0, 16.8, 6.0], color: 0x9ec4ff, intensity: 1.5, dist: 24 },
      { pos: [-3.6, 13.6, 0], color: 0xffe0a4, intensity: 2.4, dist: 18 },
      { pos: [-3.6, 6.4, 0], color: 0xffe0a4, intensity: 2.0, dist: 16 },
    ];
    const tmpC = new THREE.Color();
    this.practicalDefs = practicals.map((p) => {
      tmpC.setHex(p.color);
      return ['practical', p.pos, [tmpC.r, tmpC.g, tmpC.b], p.intensity, p.dist];
    });
    this.extraGroup = { children: [], visible: false };

    // Subtle North Atlantic starfield dome for Boat Deck exterior
    const starPositions = [];
    for (let i = 0; i < 1500; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(1 - Math.random() * 0.97);
      const r = 240;
      starPositions.push(
        r * Math.sin(phi) * Math.cos(theta),
        18 + r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({ color: new THREE.Color(0xdceaff).multiplyScalar(0.62), size: 0.62, sizeAttenuation: true, fog: false });
    this.stars = new THREE.Points(starGeo, starMat);
    this.scene.add(this.stars);

    // Animated North Atlantic ocean plane
    const oceanGeo = new THREE.PlaneGeometry(520, 520, 1, 1);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = nightSea();
    const [sky, far] = nightSky(); this.sky = sky; this.far = far; this.stars.add(sky, far);   // wherever the stars are put out, at dawn for one, these go too
    this.ocean = new THREE.Mesh(oceanGeo, oceanMat);
    this.ocean.position.set(0, -11.6, 0);
    this.scene.add(this.ocean);
  }

  /** A small stand-in room (or open night deck) that metals, glass and varnish reflect. */
  _roomEnv(night) {
    const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1);
    const add = (color, k, x, y, z, sx, sy, sz, side = THREE.FrontSide) => {
      const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side }));
      m.position.set(x, y, z); m.scale.set(sx, sy, sz); s.add(m);
    };
    if (night) {
      add(0x16263f, 0.7, 0, 0, 0, 60, 60, 60, THREE.BackSide);
      add(0x2a1c12, 0.5, 0, -2, 0, 40, 0.4, 40);
      add(0xbfd4ff, 14, 14, 20, -10, 4, 4, 4);
      for (let i = -2; i <= 2; i++) add(0xffcf8a, 12, -7, 1.6, i * 5, 0.5, 0.5, 0.5);
      add(0xcfc6b4, 0.10, -8, 0, 0, 0.3, 5, 30);
    } else {
      add(0xe8d6b4, 0.42, 0, 0, 0, 14, 5, 22, THREE.BackSide);
      add(0x54201a, 0.30, 0, -2.3, 0, 13.6, 0.3, 21.6);
      for (const x of [-6.8, 6.8]) add(0x3c160b, 0.5, x, -1.3, 0, 0.2, 2.2, 21.6);
      for (const z of [-10.8, 10.8]) add(0x3c160b, 0.5, 0, -1.0, z, 13.6, 2.6, 0.2);
      for (const x of [-3.6, 0, 3.6]) for (const z of [-8, -4, 0, 4, 8]) add(0xffd49a, 16, x, 1.9, z, 0.55, 0.45, 0.55);
      for (const z of [-7, -2.5, 2.5, 7]) for (const x of [-6.5, 6.5]) add(0xffc27a, 7, x, 0.4, z, 0.15, 0.6, 0.3);
    }
    const g = new THREE.PMREMGenerator(this.renderer), t = g.fromScene(s, 0.02, 0.1, 100).texture;
    g.dispose(); s.traverse((o) => o.material?.dispose()); box.dispose();
    return t;
  }

  /** Point the key at a place and ease the rig toward indoors or outdoors. */
  aim(dt, pos, outside, room) {
    const r = outside ? this.rigs.out : room || this.rigs.in, k = Math.min(1, dt * 3), L = this.moonLight;
    this.hemi.color.lerp(r.sky, k); this.hemi.groundColor.lerp(r.ground, k);
    this.hemi.intensity += (r.hemi - this.hemi.intensity) * k;
    L.color.lerp(r.key, k); L.intensity += (r.keyI - L.intensity) * k;
    this.scene.fog.color.lerp(r.fog, k); this.scene.fog.density += (r.fogD - this.scene.fog.density) * k;
    this.scene.background.lerp(r.back, k);
    // One picture whose insides change. Handing the scene another one made every material aboard work itself out again on the threshold.
    const kept = this.renderer.properties.get(this.envs.in), g = this._envGL; g.in ||= kept.__webglTexture; g.out ||= this.renderer.properties.get(this.envs.out).__webglTexture;
    const want = outside ? g.out : g.in; if (want && kept.__webglTexture !== want) kept.__webglTexture = want;
    this.scene.environmentIntensity += (r.env - this.scene.environmentIntensity) * k;
    if (this.wasOut !== outside) { this.wasOut = outside; this._dir.copy(r.dir); }
    // Snap along the light's own right and up axes, by whole texels.
    const d = this._dir, texel = 2 * this.keyBox / L.shadow.mapSize.x, p = this._snap.copy(pos);
    this._x.set(0, 1, 0).cross(d).normalize(); this._y.crossVectors(d, this._x);
    const a = p.dot(this._x), b = p.dot(this._y);
    p.addScaledVector(this._x, Math.round(a / texel) * texel - a).addScaledVector(this._y, Math.round(b / texel) * texel - b);
    L.target.position.copy(p); L.position.copy(p).addScaledVector(d, 12);
    L.target.updateMatrixWorld(); L.updateMatrixWorld();
  }

  setShadows(enabled) {
    this.shadowsEnabled = !!enabled;
    this.renderer.shadowMap.enabled = this.shadowsEnabled;
    this.moonLight.castShadow = this.shadowsEnabled;
    this.renderer.shadowMap.needsUpdate = true;
    return this.shadowsEnabled;
  }

  update(dt, playerPos, activeDeck) {
    this.time += dt;
    const isExterior = this.outside ? this.outside(activeDeck, playerPos.x, playerPos.z) : activeDeck === 'Boat';
    const inSaloon = inBaked(activeDeck, playerPos.x, playerPos.z);
    const own = !isExterior && this.rigs[inSaloon ? 'saloon' : this.place?.(activeDeck, playerPos.x, playerPos.z)];
    this.aim(dt, playerPos, isExterior, own || null);
    if (this.look) gradeSaloon(this.look, inSaloon, dt, isExterior);
    this.playerFill.position.set(playerPos.x, playerPos.y + 2.15, playerPos.z);
    this.playerFill.intensity = (isExterior ? this.rigs.out : own || this.rigs.in).fill;
    this.stars.visible = isExterior || activeDeck === 'A';

    if (isExterior || activeDeck === 'A') {
      deckTime.value = this.time; driftSteam(this.time); nearLamps(playerPos);
    }
  }
}
