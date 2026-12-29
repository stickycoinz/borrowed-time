import { THREE as T } from './three.js?v=20261223-wheel1';
import { Yard } from './FairRides.js?v=20261223-wheel1';

/**
 * The looking glasses of the Moorish Palace. The nearest one or two that you can see are drawn from the other side of the glass, every
 * frame, and only while you are in there with them. The rest keep the last thing they saw, which in a maze of mirrors is what you expect.
 */
const ROOM = [-236.4, -44.6, -213.6, -29.6], HIGH = 2.5, LOW = 0.16, PANE = 1.96;
const SEES = [0, 1, 2, 2], SHARE = [0.35, 0.42, 0.5, 0.6];       // for each level of the graphics: how many at once, and how finely
/** walls: [x0, z0, x1, z1] each, a tenth of a yard thick. */
export function mirrors(walls, level) {
  const g = new T.Group(), y = new Yard(), all = []; g.name = 'Looking glasses';
  const post = (x, z, r = 0.078) => y.box('brass', x - r, x + r, 0, HIGH + 0.12, z - r, z + r).turn('brass', [[0.001, 0], [0.05, 0], [0.03, 0.03], [0.055, 0.075], [0.03, 0.12], [0.001, 0.14]], new T.Vector3(x, HIGH + 0.12, z), 'y', 18);
  for (const [x0, z0, x1, z1] of walls) {
    const along = x1 - x0 > z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, len = along ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(len / PANE)), hw = 0.05;
    const bar = (lo, hi, t) => along ? y.box(t, x0, x1, lo, hi, cz - hw - 0.015, cz + hw + 0.015) : y.box(t, cx - hw - 0.015, cx + hw + 0.015, lo, hi, z0, z1); bar(0, LOW, 'wood'); bar(LOW, LOW + 0.03, 'brass'); bar(HIGH, HIGH + 0.05, 'brass'); bar(HIGH + 0.05, HIGH + 0.11, 'wood');
    for (let i = 0; i <= n; i++) post(along ? x0 + len * i / n : cx, along ? cz : z0 + len * i / n);
    for (const s of [-1, 1]) {
      const normal = along ? new T.Vector3(0, 0, s) : new T.Vector3(s, 0, 0), u = { seen: { value: null }, view: { value: new T.Matrix4() }, on: { value: 0 } };
      const m = new T.ShaderMaterial({ uniforms: u, vertexShader: 'uniform mat4 view; varying vec4 at; varying vec2 v; void main(){ v = uv; vec4 w = modelMatrix * vec4(position, 1.); at = view * w; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: 'uniform sampler2D seen; uniform float on; varying vec4 at; varying vec2 v; void main(){ vec3 c = vec3(0.11, 0.095, 0.075) + 0.05 * v.y; if (on > 0.5) c = texture2DProj(seen, at).rgb; c *= vec3(0.86, 0.9, 0.87); gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }); m.name = 'looking glass';
      const o = new T.Mesh(new T.PlaneGeometry(len, HIGH - LOW - 0.03), m); o.position.set(cx + normal.x * hw, (HIGH + LOW + 0.03) / 2, cz + normal.z * hw); o.rotation.y = Math.atan2(normal.x, normal.z); o.name = 'Looking glass'; g.add(o); all.push({ o, normal, u, far: 1e9, at: new T.Vector3(cx + normal.x * hw, 1.3, cz + normal.z * hw), half: len / 2, along });
    }
  }
  g.add(y.group('Mirror frames'));
  const cam = new T.PerspectiveCamera(), eye = new T.Vector3(), look = new T.Vector3(), to = new T.Vector3(), plane = new T.Plane(), clip = new T.Vector4(), q = new T.Vector4(), size = new T.Vector2(), turn = new T.Matrix4(); let busy = false, frame = -1;
  /** Whether any of the glass is in the picture, and not only near it. */
  const shows = (k, camera) => { for (let i = 0; i <= 12; i++) { const a = k.half * (i / 6 - 1); q.set(k.at.x + (k.along ? a : 0), k.at.y, k.at.z + (k.along ? 0 : a), 1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix); if (q.w > 0.05 && Math.abs(q.x) < q.w * 1.05) return true; } return false; };
  function draw(k, r, scene, camera) {
    const w = r.getDrawingBufferSize(size), f = SHARE[level()] ?? 0.5, W = Math.max(64, Math.round(w.x * f)), H = Math.max(64, Math.round(w.y * f)); k.rt ??= new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType }); if (k.rt.width !== W || k.rt.height !== H) k.rt.setSize(W, H);
    // The camera, on the other side of the glass.
    eye.setFromMatrixPosition(camera.matrixWorld); to.copy(eye).sub(k.at); const d = to.dot(k.normal); cam.position.copy(eye).addScaledVector(k.normal, -2 * d);
    look.set(0, 0, -1).applyMatrix4(turn.extractRotation(camera.matrixWorld)); look.reflect(k.normal).add(cam.position); cam.up.set(0, 1, 0).applyMatrix4(turn).reflect(k.normal); cam.lookAt(look); cam.near = camera.near; cam.far = Math.min(60, camera.far); cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix); cam.layers.mask = camera.layers.mask;
    k.u.view.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // What is behind the glass must not be seen in it: the near plane is laid along it.
    plane.setFromNormalAndCoplanarPoint(k.normal, k.at).applyMatrix4(cam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = cam.projectionMatrix.elements; q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1 - 0.003; e[14] = clip.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const was = r.getRenderTarget(), shade = r.shadowMap.autoUpdate, clear = r.autoClear; busy = true; k.o.visible = false; r.shadowMap.autoUpdate = false; r.autoClear = true;
    try { r.setRenderTarget(k.rt); r.clear(); r.render(scene, cam); } finally { r.setRenderTarget(was); r.shadowMap.autoUpdate = shade; r.autoClear = clear; k.o.visible = true; busy = false; }
    k.u.seen.value = k.rt.texture; k.u.on.value = 1; g.userData.drawn = (g.userData.drawn || 0) + 1;
  }
  for (const k of all) k.o.onBeforeRender = (r, scene, camera) => {
    if (busy || scene.overrideMaterial || !camera.isPerspectiveCamera) return; eye.setFromMatrixPosition(camera.matrixWorld);
    if (eye.x < ROOM[0] || eye.x > ROOM[2] || eye.z < ROOM[1] || eye.z > ROOM[3]) { k.u.on.value = 0; return; }
    if (frame !== r.info.render.frame) { frame = r.info.render.frame;  const n = SEES[level()] ?? 1; for (const j of all) { to.copy(eye).sub(j.at); const across = to.dot(j.normal), side = Math.max(0, Math.abs(j.along ? to.x : to.z) - j.half); j.far = across > 0.02 && shows(j, camera) ? Math.hypot(across, side) : 1e9; } const near = [...all].sort((a, b) => a.far - b.far); near.forEach((j, i) => { j.mine = i < n && j.far < 1e8; }); }
    if (k.mine) draw(k, r, scene, camera); frame = r.info.render.frame;
  };
  g.userData.glasses = all; return g;
}
