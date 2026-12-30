import * as THREE_NS from '../vendor/three.module.min.js?v=20261223-wheel1';

export const THREE = { ...THREE_NS };
window.THREE = THREE; THREE.Cache.enabled=true;

let loaderReady = null;
function ensureGLTFLoader() {
  if (THREE.GLTFLoader) return Promise.resolve(THREE.GLTFLoader);
  if (!loaderReady) {
    loaderReady = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = './vendor/GLTFLoader.js';
      s.onload = () => resolve(THREE.GLTFLoader);
      s.onerror = (e) => reject(new Error('Failed to load vendor/GLTFLoader.js: ' + e));
      document.head.appendChild(s);
    });
  }
  return loaderReady;
}

const bufferCache = new Map();
const parsedCache = new Map();

export async function fetchGLBBuffer(url) {
  if (bufferCache.has(url)) return bufferCache.get(url);
  const p = fetch(url).then((res) => {
    if (!res.ok) throw new Error('HTTP ' + res.status + ' loading ' + url);
    return res.arrayBuffer();
  });
  bufferCache.set(url, p);
  return p;
}

// Models that reference the same image file (assets/props/tex/<md5>, see tools/repack-textures.mjs) share
// one THREE.Source, so the GPU holds one copy of it however many models use it.
const sharedSources = new Map();
export const textureStats = { textures: 0, shared: 0 };
const NO_SHARE = new URLSearchParams(location.search).has('noshare');
function shareTextures(gltf, mergeMaterials) {
  if (NO_SHARE) return;
  const json = gltf.parser?.json, assoc = gltf.parser?.associations;
  if (!json?.images || !assoc) return;
  const slots = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap'];
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) for (const k of slots) {
      const t = m[k];
      if (!t || t.userData.btShared) continue;
      t.userData.btShared = true;
      textureStats.textures++;
      const a = assoc.get(t);
      const pic = a && json.images[json.textures?.[a.textures]?.source], uri = pic?.uri || pic?.extras?.k;
      if (!uri) continue;
      const have = sharedSources.get(uri);
      if (have && have !== t.source) { t.source = have; textureStats.shared++; }
      else sharedSources.set(uri, t.source);
    }
  });
  // Identical materials from different prop files (same name, values and images) become one object.
  if (mergeMaterials) gltf.scene.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material) || !o.material.isMeshStandardMaterial) return;
    const m = o.material, key = materialKey(m, slots);
    const have = sharedMaterials.get(key);
    if (have && have !== m) { o.material = have; textureStats.materialsShared++; }
    else sharedMaterials.set(key, m);
  });
}
const sharedMaterials = new Map();
textureStats.materialsShared = 0;
function materialKey(m, slots) {
  const tex = slots.map(k => m[k] ? m[k].source.uuid + ':' + m[k].channel + ':' + m[k].repeat.x + ',' + m[k].repeat.y + ':' + m[k].offset.x + ',' + m[k].offset.y : '-').join('|');
  return [m.type, m.name, m.color.getHex(), m.emissive.getHex(), m.emissiveIntensity, m.roughness, m.metalness, m.opacity, m.transparent, m.alphaTest, m.side,
    m.vertexColors, m.flatShading, m.normalScale?.x, m.aoMapIntensity, m.envMapIntensity, m.isMeshPhysicalMaterial ? m.uuid : '', tex].join('/');
}

let coming = 0;
/** Nothing has been on its way for a moment (what one model brings may send for the next), or it has taken too long. */
export async function settled(most = 8000) { for (let t = 0, calm = 0; t < most && calm < 3; t += 60) { calm = coming ? 0 : calm + 1; await new Promise((r) => setTimeout(r, 60)); } }
export async function loadGLB(url) {
  if (parsedCache.has(url)) return parsedCache.get(url);
  const p = (async () => {
    const GLTFLoader = await ensureGLTFLoader();
    const buf = await fetchGLBBuffer(url);
    bufferCache.delete(url);   // the parsed result is cached; the raw file isn't needed again
    const loader = new GLTFLoader();
    const gltf = await new Promise((resolve, reject) => loader.parse(buf, '', resolve, reject));
    shareTextures(gltf, url.includes('/assets/props/'));
    return gltf;
  })();
  parsedCache.set(url, p); coming++; p.catch(() => {}).then(() => { coming--; });
  return p;
}

/**
 * Properly clones a GLTF scene containing SkinnedMesh instances so each clone
 * animates independently while sharing GPU geometry buffers.
 */
export function cloneSkinnedScene(source) {
  const sourceLookup = new Map();
  const cloneLookup = new Map();

  const clone = source.clone(true);

  const parallelTraverse = (a, b, cb) => {
    cb(a, b);
    for (let i = 0; i < a.children.length; i++) {
      parallelTraverse(a.children[i], b.children[i], cb);
    }
  };

  parallelTraverse(source, clone, (srcNode, cloneNode) => {
    sourceLookup.set(cloneNode, srcNode);
    cloneLookup.set(srcNode, cloneNode);
  });

  clone.traverse((node) => {
    if (!node.isSkinnedMesh) return;
    const srcMesh = sourceLookup.get(node);
    const srcBones = srcMesh.skeleton.bones;
    const clonedBones = srcBones.map((b) => cloneLookup.get(b) || b);
    node.skeleton = new THREE.Skeleton(clonedBones, srcMesh.skeleton.boneInverses.map((m) => m.clone()));
    node.bind(node.skeleton, srcMesh.bindMatrix.clone());
  });

  return clone;
}
