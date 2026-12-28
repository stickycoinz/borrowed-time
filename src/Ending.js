// Borrowed Time · the ending. Plays when the debt is paid (LivingSlice.payDebt), on the sinking scene (LastWatch.js):
// you sit in Lifeboat 2 and watch her go down, for the last time. Then it is morning, and nobody pulls you back.
import { THREE as T } from './three.js?v=20261223-wheel1';

const V = T.Vector3, ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const CUT = 33, CARD = 49;             // seconds: night ends / the end card
const SUN = new V(-0.5, 0.075, -0.86).normalize();

export function createEnding({ game, sea, facts, done }) {
  const { scene, camera, player: p, lighting, audio } = game, { fore, aft, boats, Y, seam, ocean, mist } = sea;
  const mine = boats[1].g, other = boats[0].g, look = new V(), from = new V(), to = new V();
  const box = document.createElement('div'); box.id = 'seaHud';   // LastWatch's rule hides the rest of the page
  box.innerHTML = `<style>
  body:has(#seaHud)>:not(#viewport):not(#seaHud){visibility:hidden!important}
  #seaHud{position:fixed;inset:0;z-index:2147483645;color:#fff4dd;font-family:Georgia,serif;pointer-events:none}
  #seaHud .veil{position:absolute;inset:0;background:#02060c;opacity:1}
  #seaHud .line{position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:100%;box-sizing:border-box;padding:70px 12% 3.4%;background:linear-gradient(#02060c00,#02060cb8);text-align:center;font-size:clamp(17px,2vw,25px);line-height:1.45;text-shadow:0 2px 10px #000,0 0 3px #000;opacity:0}
  #seaHud .skip{position:absolute;right:22px;bottom:18px;font:600 12px system-ui;letter-spacing:.06em;color:#cfdce2;text-shadow:0 1px 3px #000}
  #seaHud .end{position:absolute;left:6%;top:50%;transform:translateY(-50%);width:min(400px,86vw);pointer-events:auto;text-shadow:0 2px 12px #000a}
  #seaHud .shade{position:absolute;inset:0 45% 0 0;background:linear-gradient(90deg,#0a1420d0,#0a142000);opacity:0;transition:opacity 1.2s}
  #seaHud .end[hidden]{display:none}
  #seaHud h1{font-size:clamp(44px,6.4vw,84px);line-height:1;margin:0 0 14px;font-weight:400}
  #seaHud .end p{font-size:18px;line-height:1.5;margin:0 0 20px}
  #seaHud dl{display:grid;grid-template-columns:1fr auto;gap:9px 18px;margin:0 0 24px;padding:15px 0;border:solid #ffe2b055;border-width:1px 0;font-size:16px}
  #seaHud dd{margin:0;text-align:right;color:#ffdf9c}
  </style><div class="shade"></div><div class="veil"></div><div class="line"></div><div class="skip">SPACE  Skip</div>
  <section class="end" hidden><h1>Free</h1><p>The debt is paid. April 15, 1912 is the first morning that belongs to you.</p><dl></dl>
  <button class="ls-primary-btn" style="width:100%">Sail again, for yourself</button></section>`;
  const veil = box.querySelector('.veil'), line = box.querySelector('.line'), card = box.querySelector('.end');
  for (const [k, v] of facts.rows) {
    const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v;
    box.querySelector('dl').append(a, b);
  }
  card.querySelector('button').onclick = () => { window.removeEventListener('keydown', key, true); done(); };

  const lines = [
    [2, 8, facts.voyages > 1 ? `Voyage ${facts.voyages}. You know what comes next. You have watched it every time.` : 'You know what comes next. It is in all the history books.'],
    [10, 16, 'Every other night, the recall came before she went under.'],
    [19.5, 26, `In 2074 a terminal prints one line.  DEBT ${facts.debt}.  PAID IN FULL.`],
    [CUT + 2.5, CUT + 8, 'Morning. The recall never comes.'],
    [CUT + 9, CUT + 14.5, 'Nobody owns the next hour but you.'],
  ];

  // A morning sky. Drawn at the far plane, behind everything.
  const sky = new T.Mesh(new T.SphereGeometry(300, 40, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN }, k: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 q=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=q.xyww;}',
    fragmentShader: `varying vec3 d;uniform vec3 sun;uniform float k;void main(){vec3 n=normalize(d);float h=max(n.y,0.),s=max(dot(n,sun),0.);
     vec3 c=mix(vec3(.62,.36,.23),vec3(.30,.30,.36),smoothstep(0.,.16,h));c=mix(c,vec3(.10,.16,.28),smoothstep(.10,.62,h));
     c+=vec3(.75,.34,.12)*pow(s,7.)*.55*k+vec3(1.,.62,.30)*pow(s,60.)*.9*k+vec3(6.,4.2,2.4)*smoothstep(.99955,.9998,s)*k;
     gl_FragColor=vec4(c*(.45+.55*k),1.);}` }));
  sky.frustumCulled = false; sky.renderOrder = -10; sky.visible = false; scene.add(sky);

  let t = 0, dawn = false, ended = false, groan = 4;
  p.isHiding = false; p.isSeated = true; p.root.visible = p.modelSlot.visible = true;
  if (p.contactShadow) p.contactShadow.visible = false;
  p.velocity.set(0, 0, 0); mine.add(p.root); p.root.position.set(-0.25, -0.04, 1.8); p.root.rotation.set(0, 0, 0);
  p.modelSlot.rotation.set(0, 0, 0);
  document.body.append(box);
  lighting.stars.visible = true;
  const gun = other.userData.pistol;   // nobody is in the water to warn off
  if (gun) { gun.aim(0, 0); gun.gun.visible = false; gun.actor?.update(0.1, 0); }
  // Her lights burn until she breaks.
  const glass = new Set();
  for (const part of [fore, aft]) part.traverse((o) => { for (const m of o.isMesh ? [].concat(o.material) : []) if (m.name === 'bt_porthole') glass.add(m); });
  for (const m of glass) m.emissive.set(0xffb45c);
  const lights = (k) => { for (const m of glass) m.emissiveIntensity = k; };
  window.addEventListener('keydown', key, true);

  function key(e) {
    if (ended) { if (e.code === 'Tab' || e.code === 'Enter' || e.code === 'Space') return; }
    else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') { if (!e.repeat) t = Math.max(t, CARD - 0.01); e.preventDefault(); }
    e.stopImmediatePropagation();
  }
  function morning() {
    dawn = true; fore.visible = aft.visible = mist.visible = false; sky.visible = true;
    lighting.stars.visible = false; lighting.playerFill.color.set(0xffd9b8); lighting.playerFill.intensity = 5;
    lighting.moonLight.color.set(0xffb070); lighting.moonLight.intensity = 3.2;
    lighting.hemi.color.set(0xa9b8d6); lighting.hemi.groundColor.set(0x6d5a50); lighting.hemi.intensity = 1.25;
    scene.fog.color.setRGB(0.40, 0.27, 0.21); scene.fog.density = 0.002;
    for (const b of boats) { b.g.userData.lamp.flame.visible = false; b.g.userData.lamp.glow.intensity = 0; }
    ocean.material.uniforms.dawn.value = 1; ocean.material.uniforms.sun.value.copy(SUN);
  }
  function finish() {
    ended = true; line.style.opacity = 0; box.querySelector('.skip').hidden = true; card.hidden = false; box.querySelector('.shade').style.opacity = 1;
    document.exitPointerLock?.(); card.querySelector('button').focus();
    audio?.playSafeOpen?.();
  }

  function tick(dt) {
    t += Math.min(dt, 0.25);
    if (!dawn && t >= CUT) morning();
    if (!ended && t >= CARD) finish();
    veil.style.opacity = t < 3 ? 1 - ease(t / 3) : t < CUT ? ease((t - CUT + 3) / 2.6) : 1 - ease((t - CUT - 0.4) / 3.5);
    const l = lines.find((q) => t >= q[0] && t < q[1]);
    if (l && line.textContent !== l[2]) line.textContent = l[2];
    line.style.opacity = l && !ended ? Math.min(ease((t - l[0]) / 0.9), ease((l[1] - t) / 0.9)) : 0;

    if (!dawn) {
      sea.moveShip(Math.max(0, t - 6));
      lights(t < 9 ? 2.6 : t > 12.5 ? 0 : 2.2 * (Math.sin(t * 31) + Math.sin(t * 13.7) > -0.3 ? 1 : 0.1) * (1 - ease((t - 11) / 1.5)));
      if (t > groan && t < 27) { sea.sound(5, 150 + Math.random() * 120, 0.5); groan = t + 3.4; }
    }
    // Clear of the ship, side by side, riding the swell.
    const bob = (g, x, z, k) => { g.position.set(x, Y + 0.18 + 0.075 * Math.sin(t * 1.5 + k), z + 0.4 * Math.sin(t * 0.11 + k)); g.rotation.set(0.025 * Math.cos(t * 1.1 + k), 0, 0.035 * Math.sin(t * 1.3 + k)); };
    bob(mine, 56, 6, 0); bob(other, dawn ? 37 : 45, dawn ? -22 : -17, 2);
    if (!p.anim.seatBT29?.(Math.min(0.05, dt), 'SitRest', 0.66)) p.anim.update(Math.min(0.05, dt), 0, false, false, 0);
    p.modelSlot.rotation.y = 0;

    const b = mine.position;
    if (!dawn) {   // from beside you, out to the whole ship
      const u = ease((t - 4) / 13);
      // Ends up on the line from her middle through your boat, so the boat sits under her in the frame.
      to.set(b.x, 0, b.z - seam).normalize();
      from.set(b.x + 2.7, Y + 1.95, b.z + 5.6).lerp(to.set(b.x + to.x * 11.5, Y + 4.9, b.z + to.z * 11.5), u);
      look.set(b.x - 0.3, Y + 1.3, b.z + 1.5).lerp(to.set(0, Y + 3.5, seam), u);
    } else {
      const u = (t - CUT) * 0.012, side = innerWidth > innerHeight ? 0.9 : 0;   // you sit right of the end card
      from.set(b.x + 2.3 - u, Y + 1.75 + u, b.z + 5.6 - u * 0.5);
      look.set(b.x - 0.25 - side, Y + 1.42, b.z + 1.8);
      lighting.playerFill.position.set(b.x + 1.1, Y + 2.3, b.z + 4.6);   // light off the water on your face
      const s = ease((t - CUT) / 13); sky.material.uniforms.k.value = s; ocean.material.uniforms.dawn.value = 0.45 + 0.55 * s;
      const L = lighting.moonLight; L.target.position.copy(b); L.position.copy(b).addScaledVector(SUN, 12).y += 1.2; L.target.updateMatrixWorld();
    }
    camera.position.copy(from); camera.lookAt(look); camera.updateMatrixWorld(); sky.position.copy(camera.position);
  }
  return { tick, get t() { return t; }, set t(v) { t = v; }, get dawn() { return dawn; }, heard: () => dawn ? 0 : 0.22 * ease((t - 14) / 5) * (1 - ease((t - 24) / 7)) };
}
