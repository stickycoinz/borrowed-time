import { THREE as T } from './three.js?v=20261223-wheel1';

/**
 * The picture: the scene is drawn once in linear HDR, then
 *   ambient occlusion (half size)  ->  bloom from light sources only  ->  one tone curve (AgX)  ->  one grade.
 * Nothing else in the game may tone map the main view. renderer.toneMappingExposure stays the exposure
 * dial (ShipTilt.js flickers it when the power fails), it is just applied here.
 *
 * Quality: 3 = all, 2 = lighter AO and 2x edges, 1 = no AO or shadows, 0 = the old direct draw.
 * Graphics.js chooses it from the player's settings; ?fx=0..3 pins it.
 */
const VERT = 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';

const AO = `
varying vec2 v; uniform sampler2D tDepth; uniform vec2 px; uniform vec2 proj; uniform vec2 clip; uniform float radius, strength;
float viewZ(vec2 uv){ float d=texture2D(tDepth,uv).x; return clip.x*clip.y/(clip.y-d*(clip.y-clip.x)); }
vec3 pos(vec2 uv){ float z=viewZ(uv); return vec3((uv*2.-1.)*proj*z,-z); }
void main(){
  vec3 p=pos(v); float z=-p.z;
  if(z>45.){ gl_FragColor=vec4(1.,z,0.,1.); return; }
  // Normal from the flatter of the two neighbours each way, so edges do not smear.
  vec3 r=pos(v+vec2(px.x,0.))-p, l=p-pos(v-vec2(px.x,0.)), u=pos(v+vec2(0.,px.y))-p, d=p-pos(v-vec2(0.,px.y));
  vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l, abs(u.z)<abs(d.z)?u:d));
  float spin=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float sum=0.; vec2 rad=radius/(proj*2.*z);
  rad*=min(1.,.22/max(rad.x,rad.y));
  for(int i=0;i<SAMPLES;i++){
    float t=(float(i)+.5)/float(SAMPLES), a=spin+float(i)*2.3999632;
    vec3 q=pos(v+vec2(cos(a),sin(a))*rad*t)-p;
    float dd=dot(q,q);
    float f=max(0.,1.-dd/(radius*radius));
    sum+=f*max(0.,dot(q,n)-.012*z*.35-.004)/(sqrt(dd)+.02);
  }
  float ao=clamp(1.-strength*sum/float(SAMPLES),0.,1.);
  gl_FragColor=vec4(mix(ao,1.,smoothstep(28.,45.,z)),z,0.,1.);
}`;

const BLUR = `
varying vec2 v; uniform sampler2D tAO; uniform vec2 dir;
void main(){
  vec2 c=texture2D(tAO,v).xy; float s=c.x, w=1.;
  for(int i=1;i<=4;i++) for(int k=-1;k<=1;k+=2){
    vec2 q=texture2D(tAO,v+dir*float(i*k)).xy;
    float g=exp(-float(i*i)*.09)*max(0.,1.-abs(q.y-c.y)/(.04*c.y+.02));
    s+=q.x*g; w+=g;
  }
  gl_FragColor=vec4(s/w,c.y,0.,1.);
}`;

const BRIGHT = `
varying vec2 v; uniform sampler2D tSrc; uniform vec2 px;
vec3 pick(vec2 o){ vec3 c=min(texture2D(tSrc,v+o*px).rgb,vec3(24.)); float b=max(c.r,max(c.g,c.b));
  float k=clamp(b-1.7+.4,0.,.8); k=k*k/1.6; return c*max(k,b-1.7)/max(b,1e-4)/(1.+b*.25); }
void main(){ gl_FragColor=vec4((pick(vec2(-1.,-1.))+pick(vec2(1.,-1.))+pick(vec2(-1.,1.))+pick(vec2(1.,1.)))*.25,1.); }`;

const DOWN = `
varying vec2 v; uniform sampler2D tSrc; uniform vec2 px;
void main(){ vec3 c=texture2D(tSrc,v).rgb*.5;
  c+=(texture2D(tSrc,v+px*vec2(-1.,-1.)).rgb+texture2D(tSrc,v+px*vec2(1.,-1.)).rgb+texture2D(tSrc,v+px*vec2(-1.,1.)).rgb+texture2D(tSrc,v+px*vec2(1.,1.)).rgb)*.125;
  gl_FragColor=vec4(c,1.); }`;

const UP = `
varying vec2 v; uniform sampler2D tSrc; uniform vec2 px; uniform float gain;
void main(){ vec3 c=texture2D(tSrc,v).rgb*4.;
  c+=2.*(texture2D(tSrc,v+px*vec2(1.,0.)).rgb+texture2D(tSrc,v+px*vec2(-1.,0.)).rgb+texture2D(tSrc,v+px*vec2(0.,1.)).rgb+texture2D(tSrc,v+px*vec2(0.,-1.)).rgb);
  c+=texture2D(tSrc,v+px).rgb+texture2D(tSrc,v-px).rgb+texture2D(tSrc,v+px*vec2(1.,-1.)).rgb+texture2D(tSrc,v+px*vec2(-1.,1.)).rgb;
  gl_FragColor=vec4(c/16.*gain,1.); }`;

const FINAL = `
varying vec2 v; uniform sampler2D tHdr,tAO,tBloom; uniform float useAO,bloom,exposure,sat,contrast,time; uniform vec3 lift,gain;
#include <tonemapping_pars_fragment>
void main(){
  vec3 c=texture2D(tHdr,v).rgb;
  float lum=dot(c,vec3(.2126,.7152,.0722));
  // Occlusion darkens lit surfaces, never lamps; it keeps a little warmth, as bounced light does.
  float ao=mix(1.,texture2D(tAO,v).x,useAO*(1.-smoothstep(.9,2.2,lum)));
  c*=mix(vec3(1.),vec3(ao,ao*ao*.35+ao*.65,ao*ao*.55+ao*.45),1.);
  c+=texture2D(tBloom,v).rgb*bloom;
  vec2 q=v-.5; c*=1.-.42*dot(q,q)*1.6;
  c=AgXToneMapping(c*exposure);
  float l=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(l),c,sat);
  c=max(vec3(0.),(c-.18)*contrast+.18);
  l=clamp(dot(c,vec3(.2126,.7152,.0722)),0.,1.);
  c=c*mix(vec3(1.),gain,smoothstep(.02,.5,l))+lift*(1.-smoothstep(0.,.25,l));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453)-.5)/160.;
}`;

const LEVELS = 5;

export class Cinema {
  constructor(renderer) {
    this.r = renderer;
    const ask = new URLSearchParams(location.search).get('fx');
    this.quality = ask == null ? 3 : Math.max(0, Math.min(3, +ask || 0));
    this.locked = ask != null;
    this.look = { exposure: 1, sat: 0.92, contrast: 1.24, bloom: 0.42, lift: new T.Color(0.0015, 0.002, 0.004), gain: new T.Color(1.03, 1.0, 0.95) };
    this._size = new T.Vector2(); this._w = 0; this._h = 0;
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
    this.scene = new T.Scene();
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const mk = (fragmentShader, uniforms, extra = {}) => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
    const tx = () => ({ value: null }), v2 = () => ({ value: new T.Vector2() });
    this.mAO = mk(AO, { tDepth: tx(), px: v2(), proj: v2(), clip: v2(), radius: { value: 0.6 }, strength: { value: 2.6 } }, { defines: { SAMPLES: 14 } });
    this.mAO8 = mk(AO, this.mAO.uniforms, { defines: { SAMPLES: 8 } }); this.mAO8.uniforms = this.mAO.uniforms;   // the lighter one, ready before anything steps down to it
    this.mBlur = mk(BLUR, { tAO: tx(), dir: v2() });
    this.mBright = mk(BRIGHT, { tSrc: tx(), px: v2() });
    this.mDown = mk(DOWN, { tSrc: tx(), px: v2() });
    this.mUp = mk(UP, { tSrc: tx(), px: v2(), gain: { value: 1 } }, { blending: T.AdditiveBlending, transparent: true });
    this.mFinal = mk(FINAL, { tHdr: tx(), tAO: tx(), tBloom: tx(), useAO: { value: 1 }, bloom: { value: 0.5 }, exposure: { value: 1 }, sat: { value: 1 }, contrast: { value: 1 }, time: { value: 0 }, lift: { value: this.look.lift }, gain: { value: this.look.gain } });
  }

  _build(w, h) {
    this._free();
    this._w = w; this._h = h; this._q = this.quality;
    const half = T.HalfFloatType, opt = { type: half, depthBuffer: false, generateMipmaps: false };
    this.hdr = new T.WebGLRenderTarget(w, h, { type: half, samples: this.quality >= 3 ? 4 : 2, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) });
    const aw = Math.max(2, w >> 1), ah = Math.max(2, h >> 1);
    this.ao = [0, 1].map(() => new T.WebGLRenderTarget(aw, ah, opt));
    this.bl = [];
    for (let i = 0, bw = w, bh = h; i < LEVELS; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); this.bl.push(new T.WebGLRenderTarget(bw, bh, opt)); }
  }

  _free() {
    if (!this.hdr) return;
    this.hdr.depthTexture.dispose(); this.hdr.dispose();
    for (const t of [...this.ao, ...this.bl]) t.dispose();
    this.hdr = null;
  }

  /** The HDR target, sized to the canvas. renderer.compile() while it is bound builds the right shaders. */
  begin() {
    const s = this.r.getDrawingBufferSize(this._size);
    if (!this.hdr || s.x !== this._w || s.y !== this._h || this._q !== this.quality) this._build(s.x, s.y);
    this.r.setRenderTarget(this.hdr);
  }

  _pass(mat, target, clear = true) {
    this.quad.material = mat;
    this.r.setRenderTarget(target);
    const auto = this.r.autoClear; this.r.autoClear = clear;
    this.r.render(this.scene, this.cam);
    this.r.autoClear = auto;
  }

  /** While we load: every pass once, whatever the setting is now. */
  warm() { if (this.quality === 0) return; this.begin(); for (const m of [this.mAO, this.mAO8, this.mBlur]) this._pass(m, this.ao[0]); this.r.setRenderTarget(null); }

  /** draw(): optional replacement for the scene draw (the lens); return false from it to get the normal draw. */
  render(scene, camera, draw = null) {
    const r = this.r;
    if (this.quality === 0) { if (!draw?.()) r.render(scene, camera); return; }
    this.begin();
    const lens = !!draw?.();
    if (!lens) { r.setRenderTarget(this.hdr); r.render(scene, camera); }
    // The scene is what the counters should describe, not the ten small passes after it.
    const info = r.info.render, calls = info.calls, tris = info.triangles, auto = r.info.autoReset;
    r.info.autoReset = false;

    const ao = this.quality >= 2 && !lens;
    if (ao) {
      const u = this.mAO.uniforms, t = Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
      u.tDepth.value = this.hdr.depthTexture; u.px.value.set(1 / this._w, 1 / this._h);
      u.proj.value.set(t * camera.aspect, t); u.clip.value.set(camera.near, camera.far);
      this._pass(this.quality >= 3 ? this.mAO : this.mAO8, this.ao[0]);
      const b = this.mBlur.uniforms;
      b.tAO.value = this.ao[0].texture; b.dir.value.set(1 / this.ao[0].width, 0); this._pass(this.mBlur, this.ao[1]);
      b.tAO.value = this.ao[1].texture; b.dir.value.set(0, 1 / this.ao[0].height); this._pass(this.mBlur, this.ao[0]);
    }

    let src = this.hdr;
    for (let i = 0; i < LEVELS; i++) {
      const m = i ? this.mDown : this.mBright;
      m.uniforms.tSrc.value = src.texture; m.uniforms.px.value.set(1 / src.width, 1 / src.height);
      this._pass(m, this.bl[i]); src = this.bl[i];
    }
    for (let i = LEVELS - 1; i > 0; i--) {
      const u = this.mUp.uniforms;
      u.tSrc.value = this.bl[i].texture; u.px.value.set(1 / this.bl[i].width, 1 / this.bl[i].height); u.gain.value = 0.85;
      this._pass(this.mUp, this.bl[i - 1], false);
    }

    const f = this.mFinal.uniforms, k = this.look;
    f.tHdr.value = this.hdr.texture; f.tAO.value = this.ao[0].texture; f.tBloom.value = this.bl[0].texture;
    f.useAO.value = ao ? 1 : 0; f.bloom.value = k.bloom; f.exposure.value = k.exposure * r.toneMappingExposure;
    f.sat.value = k.sat; f.contrast.value = k.contrast; f.time.value = (performance.now() * 0.06 | 0) % 61;
    this._pass(this.mFinal, null);
    info.calls = calls; info.triangles = tris; r.info.autoReset = auto;
  }
}
