import { THREE as T } from './three.js?v=20261223-wheel1';

export class Glass {
  constructor() {
    const view = this.view = new T.WebGLRenderTarget(2, 2, {
      type: T.HalfFloatType,
      depthTexture: new T.DepthTexture(2, 2),
    });
    const matte = this.matte = new T.WebGLRenderTarget(2, 2, {
      format: T.RedFormat,
    });
    this.flat = new T.MeshBasicMaterial({ side: T.DoubleSide });
    this.screen = new T.Scene();
    this.lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
    this._sz = new T.Vector2();
    this._prevClear = new T.Color();
    const u = this.u = {
      photo: { value: view.texture },
      depthMap: { value: view.depthTexture },
      mask: { value: matte.texture },
      px: { value: new T.Vector2() },
      focus: { value: 3 },
      risk: { value: 0 },
      clipZ: { value: new T.Vector2() },
    };
    this.screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
varying vec2 v;
uniform sampler2D photo,mask,depthMap;
uniform vec2 px,clipZ;
uniform float focus,risk;
void main(){
  float z=texture2D(depthMap,v).x;
  float d=clipZ.x*clipZ.y/(clipZ.y-z*(clipZ.y-clipZ.x));
  float blur=smoothstep(.45,4.8,abs(d-focus));
  vec3 base=texture2D(photo,v).rgb;
  vec3 sum=vec3(0.);
  float m=0.,lo=1.;
  for(int i=0;i<8;i++){
    float a=float(i)*2.4;
    vec2 offset=vec2(cos(a),sin(a))*px;
    sum+=texture2D(photo,v+offset*(1.+float(i)*.49)).rgb;
    if(risk>.5 && i<5){
      float s=texture2D(mask,v+offset*2.).r;
      m=max(m,s);lo=min(lo,s);
    }
  }
  sum/=8.;
  vec3 c=mix(base,sum,.06+.9*blur)+max(sum-.75,0.)*.11;
  c*=vec3(1.07,1.,.96)*(1.04-1.13*dot(v-.5,v-.5));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb=max(vec3(0.),gl_FragColor.rgb*1.04-.002);
  if(risk>.5)gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.26,.18),.94*(m-lo)+.06*lo);
}`,
    })));
  }

  draw(g, s, c, w, d) {
    const sz = g.getDrawingBufferSize(this._sz);
    if (sz.x < 2 || sz.y < 2) return;
    // Cap offscreen defocused scene and single-channel witness silhouette buffers for 60 FPS
    const ratio = Math.min(1, Math.sqrt(1557504 / (sz.x * sz.y)));
    const W = Math.max(2, Math.round(sz.x * ratio));
    const H = Math.max(2, Math.round(sz.y * ratio));
    if (this.view.width !== W || this.view.height !== H) {
      this.view.setSize(W, H);
      this.matte.setSize(Math.max(2, Math.ceil(W * 0.6)), Math.max(2, Math.ceil(H * 0.6)));
    }
    this.u.px.value.set(1 / sz.x, 1 / sz.y);
    this.u.clipZ.value.set(c.near, c.far);
    this.u.focus.value = d;
    this.u.risk.value = +!!w.length;

    const prevTarget = g.getRenderTarget();
    g.setRenderTarget(this.view);
    g.render(s, c);

    if (w.length) {
      const bg = s.background;
      const oldMask = c.layers.mask;
      const mat = s.overrideMaterial;
      const prevAlpha = g.getClearAlpha();
      g.getClearColor(this._prevClear);
      for (const n of w) if (n?.model) n.model.traverse(o => o.layers.enable(29));
      c.layers.set(29);
      s.background = null;
      s.overrideMaterial = this.flat;
      g.setRenderTarget(this.matte);
      g.setClearColor(0x000000, 0);
      g.clear(true, true, false);
      g.render(s, c);
      for (const n of w) if (n?.model) n.model.traverse(o => o.layers.disable(29));
      s.background = bg;
      s.overrideMaterial = mat;
      c.layers.mask = oldMask;
      g.setClearColor(this._prevClear, prevAlpha);
    }

    g.setRenderTarget(prevTarget);
    g.render(this.screen, this.lens);
  }
}
