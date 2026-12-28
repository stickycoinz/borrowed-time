// Borrowed Time · getting away. Plays when you board a lifeboat, before the results (LivingSlice._finishVoyage),
// on the sinking scene (LastWatch.away): your boat goes down the ship's side on its ropes, hits the water and
// pulls clear, and you look back at her. She does not go under here: that is the ending (Ending.js).
import { THREE as T } from './three.js?v=20261223-wheel1';

const V = T.Vector3, clamp = x => Math.max(0, Math.min(1, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const SWING = 2.4, DOWN = 11.4, CUT = 16.2, OVER = 24.5;   // seconds: out over the side / in the water / far off / results
const OUT = 2.6, FALLS = 3.9;                               // metres out from the deck; the davits, fore and aft of the boat's middle

export function createEscape({ game, sea, facts, done, waiting }) {
  const { camera, player: p, lighting, scene } = game, { root, fore, aft, mine, start, away, Y, seam, ocean, sound, steel } = sea;
  const from = new V(), to = new V(), look = new V(), hang = new V(), side = new V(1, 0, 0).applyQuaternion(root.quaternion).setY(0).normalize();
  const box = document.createElement('div'); box.id = 'seaHud';   // LastWatch's rule hides the rest of the page
  box.innerHTML = `<style>
  body:has(#seaHud)>:not(#viewport):not(#seaHud){visibility:hidden!important}
  #seaHud{position:fixed;inset:0;z-index:2147483645;color:#fff4dd;font-family:Georgia,serif;pointer-events:none}
  #seaHud .veil{position:absolute;inset:0;background:#02060c}
  #seaHud .line{position:absolute;left:0;right:0;bottom:0;padding:70px 12% 3.4%;background:linear-gradient(#02060c00,#02060cb8);text-align:center;font-size:clamp(18px,2vw,26px);line-height:1.45;text-shadow:0 1px 6px #000}
  #seaHud .skip{position:absolute;right:22px;bottom:18px;font:600 14px system-ui;letter-spacing:.06em;color:#cfdce2;text-shadow:0 1px 3px #000}
  </style><div class="veil"></div><div class="line"></div><div class="skip">SPACE  Skip</div>`;
  const veil = box.querySelector('.veil'), line = box.querySelector('.line');
  const lines = [
    [0.8, 4, '“Lower away! Together now, handsomely!”'],
    [5.6, 9, '“Hold the after fall! Level her! Level, damn you!”'],
    [11.8, 15.4, '“Cast off! Pull clear before she takes us with her!”'],
    [17.2, 23.6, facts],
  ];

  // The two falls: from the davit heads down to the bow and stern of your boat.
  const hemp = new T.MeshStandardMaterial({ color: 0x9c8560, roughness: 0.95 });
  const falls = [-FALLS, FALLS].map(z => {
    const rope = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 1, 6), hemp); rope.userData.z = z; rope.frustumCulled = false; scene.add(rope);
    const arm = rope.userData.arm = new T.Mesh(new T.BoxGeometry(1, 0.15, 0.12), steel || hemp); arm.frustumCulled = false; root.add(arm);
    return rope;
  });
  const up = new V(0, 1, 0), end = new V();
  function rig(out) {
    for (const r of falls) {
      const z = start.local.z + r.userData.z, arm = r.userData.arm;
      hang.set(9.9 + (OUT + 0.1) * out, 17.5 + 0.5 * Math.sin(Math.PI * out), z);
      const dx = hang.x - 10.78, dy = hang.y - 17.5;   // the arm goes from the post out over the boat
      arm.position.set(10.78 + dx / 2, 17.5 + dy / 2, z); arm.scale.x = Math.max(0.15, Math.hypot(dx, dy) + 0.12); arm.rotation.z = Math.atan2(dy, dx);
      root.localToWorld(hang);
      end.set(0, 0.55, r.userData.z * 0.95); mine.localToWorld(end);
      r.position.copy(hang).add(end).multiplyScalar(0.5);
      to.copy(hang).sub(end); r.scale.y = to.length(); r.quaternion.setFromUnitVectors(up, to.normalize());
    }
  }

  // The people left at the rail turn and watch you go.
  const watching = game.npcManager.npcs.filter(n => n.bt29 && waiting(n) && n.deck === 'Boat' && !n.down && !n.stashed && n.root.parent === game.npcManager.group)
    .sort((a, b) => a.pos.distanceToSquared(start.local) - b.pos.distanceToSquared(start.local)).slice(0, 18);
  for (const n of watching) {
    n.root.visible = n.model.visible = true;
    if (!n.seated) { n.facing = Math.atan2(start.local.x + 3 - n.pos.x, start.local.z - n.pos.z); n.model.rotation.y = n.facing; }
  }

  p.isHiding = false; p.isSeated = true; p.root.visible = p.modelSlot.visible = true;
  if (p.contactShadow) p.contactShadow.visible = false;
  p.velocity.set(0, 0, 0); mine.add(p.root); p.root.position.set(-0.25, -0.04, 1.8); p.root.rotation.set(0, 0, 0); p.modelSlot.rotation.set(0, 0, 0);
  document.body.append(box);
  lighting.stars.visible = true;
  const glass = new Set();   // she still has her lights
  for (const part of [fore, aft]) part.traverse(o => { for (const m of o.isMesh ? [].concat(o.material) : []) if (m.name === 'bt_porthole') glass.add(m); });
  for (const m of glass) { m.emissive.set(0xffb45c); m.emissiveIntensity = 2.6; }

  let t = 0, over = false, splashed = false, creak = 1.5;
  function key(e) {
    if (['Space', 'Enter', 'Escape', 'KeyE'].includes(e.code)) { if (!e.repeat && t > 0.4) finish(); e.preventDefault(); }
    e.stopImmediatePropagation();
  }
  window.addEventListener('keydown', key, true);
  function finish() {
    if (over) return;
    over = true; t = Math.max(t, CUT + 5);
    window.removeEventListener('keydown', key, true);
    box.remove(); done();
  }
  function clear() {   // the ending reuses the scene
    for (const r of falls) { r.removeFromParent(); r.geometry.dispose(); r.userData.arm.removeFromParent(); r.userData.arm.geometry.dispose(); }
    window.removeEventListener('keydown', key, true); box.remove();
  }

  function tick(dt) {
    dt = Math.min(dt, 0.1); t += dt;
    ocean.material.uniforms.t.value = t;
    const far = t >= CUT, out = ease(t / SWING), k = clamp((t - SWING) / (DOWN - SWING));
    // Down in pulls: the men pay out rope hand over hand, and the bow end runs ahead of the stern.
    const pay = clamp(k + Math.sin(k * Math.PI * 14) * 0.011 * (1 - k)), wet = ease((t - DOWN) / 0.8);
    if (!far) {
      mine.position.copy(start).addScaledVector(side, OUT * out + 2.3 * Math.max(0, t - DOWN - 1.2) * ease((t - DOWN - 1.2) / 2));
      mine.position.y = start.y + 0.45 * Math.sin(Math.PI * Math.min(1, t / SWING)) + (Y + 0.18 - start.y) * pay + 0.08 * Math.sin(t * 2) * wet;
      mine.rotation.set((0.075 * Math.sin(k * 11) * Math.sin(Math.PI * k)) + 0.03 * Math.cos(t * 1.2) * wet, 0, 0.03 * Math.sin(t * 1.5) * (1 - k * 0.5));
    } else {
      mine.position.set(47 + (t - CUT) * 0.5, Y + 0.18 + 0.075 * Math.sin(t * 1.5), 5 + 0.3 * Math.sin(t * 0.2));
      mine.rotation.set(0.025 * Math.cos(t * 1.1), 0, 0.035 * Math.sin(t * 1.3));
    }
    if (away) { away.position.set(far ? 40 : 58, Y + 0.18 + 0.07 * Math.sin(t * 1.4 + 2), far ? -19 : -30); away.rotation.set(0.03 * Math.cos(t + 2), 0.3, 0.04 * Math.sin(t * 1.3 + 2)); }
    for (const r of falls) r.visible = t < DOWN + 0.5;
    mine.updateMatrixWorld(true); if (t < DOWN + 0.5) rig(out);

    if (t > creak && t < DOWN) { sound(0.5, 330 + Math.random() * 160, 0.22); creak = t + 0.75; }
    if (!splashed && t >= DOWN) { splashed = true; sound(1.6, 900, 0.5); sound(2.2, 240, 0.45, 0.05); }
    if (far && t > creak + 6) { sound(5, 130, 0.4); creak = t; }

    if (!far) for (const n of watching) n.bt29.update(dt, 0, !!n.seated);
    else for (const n of watching) n.root.visible = false;
    if (!p.anim.seatBT29?.(dt, 'SitRest', 0.66)) p.anim.update(dt, 0, false, false, 0);
    p.modelSlot.rotation.y = 0;

    if (over) return shoot(false);
    veil.style.opacity = t < 0.9 ? 1 - ease(t / 0.9) : t < CUT ? ease((t - CUT + 0.6) / 0.5) : 1 - ease((t - CUT) / 0.9);
    const l = lines.find(q => t >= q[0] && t < q[1]);
    if (l && line.textContent !== l[2]) line.textContent = l[2];
    line.style.opacity = l ? Math.min(ease((t - l[0]) / 0.5), ease((l[1] - t) / 0.5)) : 0;
    shoot(true);
    if (t >= OVER) finish();
  }

  function shoot() {
    const b = mine.position;
    if (t < CUT) {
      // Beside you with the crowd above at the rail, then up over your shoulder as the water comes to meet you.
      const u = ease((t - 3.2) / 5.5), v = ease((t - DOWN + 0.5) / 4);
      from.set(b.x + 4.6, b.y + 0.55, b.z + 5.4).lerp(to.set(b.x + 4.4, b.y + 3.4, b.z + 5.8), u).lerp(to.set(b.x + 7, b.y + 3, b.z + 8.5), v);
      look.set(b.x - 0.6, b.y + 2.0, b.z + 0.7).lerp(to.set(b.x - 0.4, b.y + 0.7, b.z + 0.4), u).lerp(to.set(b.x - 3, b.y + 2.6, b.z - 1), v);
      from.y = Math.max(from.y, Y + 1.2);
    } else {
      // You, and all of her behind you.
      const u = ease((t - CUT) / 14);
      to.set(b.x, 0, b.z - seam).normalize();
      from.set(b.x + to.x * (9 + 3 * u), Y + 3.6 + 1.4 * u, b.z + to.z * (9 + 3 * u) + 1.5);
      look.set(4, Y + 6.5, seam);
    }
    camera.position.copy(from); camera.lookAt(look); camera.updateMatrixWorld();
    lighting.playerFill.position.set(b.x + 1.4, b.y + 2.3, b.z + 4.4); lighting.playerFill.intensity = 1.8;
  }
  return { tick, clear, finish, get t() { return t; }, get over() { return over; } };
}
