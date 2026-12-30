// Borrowed Time · WHAT THERE IS TO STEAL, as real things: the owner's kitbash pack ("Vault Goods"), one small file each.
// Cabins.js stands them on the desks, UnderworldRooms.js in the back rooms and the strongroom. Sizes are nudged up a little so
// a ring box can be seen across a cabin. The same cabin holds the same things on every page.
import { THREE as T, loadGLB } from './three.js?v=20261223-wheel1';
const DIR = './assets/props/treasure/';
// file: [scale, turn]
const SIZE = { pendant: [1.7, .5], ring: [1.7, .3], pearls: [1.6, .2], scarab: [1.4, .1], gems: [1.9, .2], egg: [1.7, 0], crown: [1.7, .2], compass: [1.3, .6], glasses: [1.3, .5], perfume: [1.3, .3], fan: [1.7, .2], musicbox: [1.8, .25], medal: [1.3, .4], pen: [1.1, .3],
  king: [1.3, .2], book: [1.7, .35], painting: [2.3, .2], amphora: [2.2, .2], coffer: [2.2, .2], coins: [1.7, .3], notes: [1.6, .35], chips: [1.7, .2], bullion: [2, .5], galleon: [2.2, .5] };
// What stands on a first-class desk: [file, name, value]. One of the first list and one of the second in every cabin.
export const FINE = [['pendant', 'Emerald pendant', 500], ['ring', 'Ruby ring', 540], ['pearls', 'Pearl earrings', 460], ['egg', 'Jewelled egg', 640], ['scarab', 'Jewelled scarab', 520], ['gems', 'Tray of loose stones', 600], ['crown', 'Pearl tiara', 620]];
export const KEEPSAKE = [['compass', 'Gold compass', 300], ['glasses', 'Opera glasses', 260], ['musicbox', 'Music box', 340], ['medal', 'Medal of valour', 320], ['fan', 'Painted fan', 260], ['perfume', 'French perfume', 240], ['king', 'Malachite chess king', 320], ['pen', 'Gold fountain pen', 280], ['book', 'Old manuscript', 360], ['painting', 'Small landscape in oils', 380]];
// The old names for what is kept in the back rooms.
const OLD = { chips: 'chips', cash: 'notes', bonds: 'notes', lockbox: 'coffer', coins: 'coins', bullion: 'bullion', chalice: 'amphora', ring: 'ring' };
export const isTreasure = (style) => !!(SIZE[style] || OLD[style]);
/** One of each, so that the first you come across has long been fetched and drawn (main.js). */
export const oneOfEach = () => { const g = new T.Group(); g.visible = false; for (const k in SIZE) g.add(treasure(k)); return g; };
export function treasure(style) {
  const file = SIZE[style] ? style : OLD[style], [k, yaw] = SIZE[file], g = new T.Group(); g.name = 'Treasure ' + file;
  loadGLB(DIR + file + '.glb').then(({ scene }) => { const m = scene.clone(true); m.scale.setScalar(k); m.rotation.y = yaw; m.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.add(m); }).catch((e) => console.warn('[Treasure]', file, e));
  return g;
}
