import { THREE } from './three.js?v=20261223-wheel1';
// Skin that takes light like skin. Three things a plain surface lacks: light carries on a little past the edge of a shadow
// and reddens there; the oily middle of a face shines more than the cheeks; and close up there are pores.
// Everything is placed on the body's rest pose, in metres, so it never slides. No vertex moves.
// The same shader draws white kid gloves over the hands of whoever wears them.
const PARS = `
varying vec3 skRest;
uniform vec4 skFace;   // eye height, face front z, man, gloves
uniform vec4 skArm;    // wrist |x|, y; direction down the forearm
float skGlove, skShine;
float skH(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float skN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(skH(i), skH(i + vec3(1,0,0)), f.x), mix(skH(i + vec3(0,1,0)), skH(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(skH(i + vec3(0,0,1)), skH(i + vec3(1,0,1)), f.x), mix(skH(i + vec3(0,1,1)), skH(i + vec3(1,1,1)), f.x), f.y), f.z); }
float skBlob(vec2 d, vec2 r) { d /= r; return exp(-dot(d, d)); }
`;
const COLOR = `#include <color_fragment>
{
  vec3 p = skRest; vec2 a = vec2(abs(p.x), p.y);
  float down = dot(a - skArm.xy, skArm.zw);
  skGlove = skFace.w * step(.2, a.x) * step(p.y, skArm.y + .2) * smoothstep(-.072, -.070, down);
  float front = smoothstep(skFace.y - .075, skFace.y - .03, p.z), y = p.y - skFace.x;
  float cheek = skBlob(vec2(a.x - .036, y + .036), vec2(.017, .018)) * front, nose = skBlob(vec2(p.x, y + .038), vec2(.013, .012)) * front;
  float jaw = skFace.z * front * smoothstep(-.052, -.066, y) * smoothstep(-.135, -.115, y) * (1. - .85 * skBlob(vec2(p.x, y + .072), vec2(.022, .008)));
  float blotch = skN(p * 95.) - .5;
  vec3 c = diffuseColor.rgb;
  c *= 1. + vec3(.10, -.05, -.04) * (cheek + nose) + vec3(.05, -.03, -.03) * blotch;
  c *= 1. - vec3(.16, .13, .09) * jaw * (.75 + .5 * skN(p * 1500.));
  skShine = front * (.6 * skBlob(vec2(p.x, y - .045), vec2(.035, .022)) + nose * .8 + .35 * cheek);
  vec3 kid = vec3(.74, .70, .62) * (.93 + .10 * skN(p * 260.));
  kid *= 1. - .45 * smoothstep(.0016, .0002, abs(down + .066));   // the hem
  diffuseColor.rgb = mix(c, kid, skGlove);
}
`;
const NORMAL = `#include <normal_fragment_maps>
{
  float px = max(length(dFdx(skRest)), length(dFdy(skRest))), k = 1. - smoothstep(.0003, .0009, px);
  if (k > .01) {
    float h = (skN(skRest * 1150.) * .65 + skN(skRest * 520.) * .8) * mix(.00010, .00007, skGlove) * k;
    vec3 vp = -vViewPosition, sX = dFdx(vp), sY = dFdy(vp), r1 = cross(sY, normal), r2 = cross(normal, sX); float det = dot(sX, r1);
    normal = normalize(abs(det) * normal - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2));
  }
}
`;
const LIGHT = `#include <lights_physical_pars_fragment>
void RE_Direct_Skin(const in IncidentLight L0, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 C, const in PhysicalMaterial m, inout ReflectedLight R) {
  // A lamp close by reddens and lights a face; it does not bleach it to paper.
  IncidentLight L = L0; L.color /= 1. + .16 * max(L.color.r, max(L.color.g, L.color.b));
  RE_Direct_Physical(L, P, N, V, C, m, R);
  float nl = dot(N, L.direction); vec3 w = vec3(.42, .17, .10) * (1. - skGlove);
  vec3 soft = clamp((nl + w) / (1. + w), 0., 1.); soft = soft * soft * (1. + w) - clamp(nl, 0., 1.) * clamp(nl, 0., 1.);
  R.directDiffuse += max(soft, vec3(0.)) * L.color * BRDF_Lambert(m.diffuseColor);
}
#undef RE_Direct
#define RE_Direct RE_Direct_Skin
`;
/** joints: clothJoints(); eyes: { y, z } on the rest pose; gloves: a shared { value } the actor flips when it changes clothes. */
export function patchSkin(m, joints, eyes, man, face) {
  const A = joints.arm, len = joints.leg.w;   // elbow |x|, y, direction from shoulder to wrist; forearm length
  const u = { skFace: { value: face }, skArm: { value: new THREE.Vector4(A.x + A.z * len, A.y + A.w * len, A.z, A.w) } };
  face.set(eyes.y, eyes.z, man ? 1 : 0, face.w);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 skRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n skRest = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <color_fragment>', COLOR)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(.64 - .20 * skShine, .82, skGlove);')
      .replace('#include <normal_fragment_maps>', NORMAL).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= mix(1.55, 1., skGlove);').replace('#include <lights_physical_pars_fragment>', LIGHT);
  };
  m.customProgramCacheKey = () => 'skin2';
}
