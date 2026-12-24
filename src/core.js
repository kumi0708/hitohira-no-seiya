// 描画の土台: 複数サンプル蓄積（被写界深度・モーションブラー・AA・柔らかい影）とHDR後処理
import * as THREE from 'three';
import { NOISE } from './glsl.js';
import { rng } from './util.js';

export const U = { // 全マテリアル共有のuniform
  uT: { value: 0 }, uRnd: { value: 0 }, uIdx: { value: 0 },
  uFogCol: { value: new THREE.Color(.012, .022, .05) }, uFogMoon: { value: new THREE.Color(.10, .13, .2) },
  uFogD: { value: .004 }, uFogH: { value: .03 }, uFogBase: { value: 0 },
  uMoonDir: { value: new THREE.Vector3(.35, .355, -.84).normalize() },
  uLM: { value: null }, uLMFest: { value: null }, uWarm: { value: 1 }, uFest: { value: 0 }, uTreeLit: { value: 0 },
  uTreeFlash: { value: 0 }, uClipR: { value: 1e6 }, uClipSoft: { value: 1 }, uRoomFade: { value: 1 }, uWave: { value: -1 },
  uInvVP: { value: new THREE.Matrix4() }, uCamPos: { value: new THREE.Vector3() },
  uNoise3: { value: null }, uCoc: { value: new THREE.Vector2(0, 0) }, uVD: { value: 1 }, uH: { value: 1080 }, uAurO: { value: new THREE.Vector2(0, 0) },
};

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(40, 16 / 9, .1, 4000);
export const cam = { pos: new THREE.Vector3(0, 2, 10), tgt: new THREE.Vector3(), roll: 0, fov: 40, focus: 10, ap: 0, near: .1, far: 4000, unit: 1 };
export const post = { exposure: 1, bloom: .09, vignette: .32, fade: 1, flash: 0, grain: .02, ca: .0012, sat: 1.06, warm: 0, ao: 1, aoR: .6, contrast: 1.05,
  cloud: 0, c0: 0, c1: 1, cScale: .01, cDens: .06, cLight: new THREE.Color(), cAmb: new THREE.Color(), cMove: 0, overlay: 0, streak: 0 };

// 光源プール（数を固定してシェーダ再コンパイルを防ぐ）
export const key = new THREE.DirectionalLight(0xffffff, 1);
key.castShadow = true; key.shadow.mapSize.set(3072, 3072); key.shadow.bias = -.0004; key.shadow.normalBias = .02;
export const rim = new THREE.DirectionalLight(0xffffff, 0);
export const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0);
export const pts = Array.from({ length: 6 }, () => new THREE.PointLight(0xffffff, 0, 0, 2));
scene.add(key, key.target, rim, rim.target, hemi, ...pts);
export const shadow = { c: new THREE.Vector3(), size: 40, soft: .02, dir: new THREE.Vector3(0, 1, 0) };
export const setPt = (i, x, y, z, col, I, S = 1) => { pts[i].position.set(x, y, z); pts[i].color.set(col); pts[i].intensity = I * S * S; };
export const clearPts = () => pts.forEach(p => { p.intensity = 0; });

export let renderer, W, H;
let rtScene, rtAcc, mips = [], quadCam, quad, quadScene, mResolve, mDown, mUp, mFinal, overlayTex;
export const overlay = document.createElement('canvas');

const V = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;

function make3DNoise(n = 64) { // 雲用のタイル可能な3Dノイズ
  const r = rng(77), oct = [4, 8, 16, 32], grids = oct.map(o => Float32Array.from({ length: o ** 3 }, () => r()));
  const d = new Uint8Array(n ** 3); const sm = t => t * t * (3 - 2 * t);
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let s = 0, a = .54;
    oct.forEach((o, k) => { const g = grids[k], fx = x / n * o, fy = y / n * o, fz = z / n * o;
      const X = fx | 0, Y = fy | 0, Z = fz | 0, u = sm(fx - X), v = sm(fy - Y), w = sm(fz - Z);
      const h = (i, j, l) => g[((X + i) % o) + o * (((Y + j) % o) + o * ((Z + l) % o))];
      const L = (p, q, t) => p + (q - p) * t;
      s += a * L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w); a *= .5; });
    d[x + n * (y + n * z)] = Math.min(255, s * 262);
  }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType;
  t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}

export function setSize(w, h) { // 再生画質の切り替え
  W = w; H = h; U.uH.value = h; renderer.setSize(w, h, false); rtScene.setSize(w, h); rtAcc.setSize(w, h); mips.forEach((m, i) => { m.w = Math.max(2, w >> (i + 1)); m.h = Math.max(2, h >> (i + 1)); m.d.setSize(m.w, m.h); m.u.setSize(m.w, m.h); }); mResolve.uniforms.uRes.value.set(w, h); mFinal.uniforms.uRes.value.set(w, h);
}
export const live = { frame: 0, on: false };
export function initCore(canvas, w, h) {
  W = w; H = h; U.uH.value = h;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.info.autoReset = false; renderer.autoClear = false; renderer.setClearColor(0, 1);
  U.uNoise3.value = make3DNoise();
  overlay.width = 1920; overlay.height = 1080; overlayTex = new THREE.CanvasTexture(overlay);
  overlayTex.colorSpace = THREE.SRGBColorSpace; overlayTex.generateMipmaps = false; overlayTex.minFilter = THREE.LinearFilter;
  const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false };
  const depthTexture = new THREE.DepthTexture(w, h, THREE.FloatType); depthTexture.minFilter = depthTexture.magFilter = THREE.NearestFilter;
  rtScene = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, depthTexture });
  const canF = renderer.extensions.has('EXT_float_blend') && renderer.extensions.has('OES_texture_float_linear');
  rtAcc = new THREE.WebGLRenderTarget(w, h, { ...o, type: canF ? THREE.FloatType : THREE.HalfFloatType });
  for (let i = 1; i <= 7; i++) { const mw = Math.max(2, w >> i), mh = Math.max(2, h >> i); mips.push({ w: mw, h: mh, d: new THREE.WebGLRenderTarget(mw, mh, o), u: new THREE.WebGLRenderTarget(mw, mh, o) }); }
  quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; quadScene = new THREE.Scene(); quadScene.add(quad);
  const mk = (fragmentShader, uniforms, x = {}) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...x });

  mResolve = mk(`precision highp sampler3D; varying vec2 vUv; uniform sampler2D tC,tD; uniform vec2 uCoc; uniform float uN,uAo,uAoR,uIdx,uCloud,uC0,uC1,uCS,uCD,uT,uCMove; uniform vec2 uRes; uniform mat4 uPI,uInvVP; uniform vec3 uCamPos,uMoonDir,uCL,uCA; uniform sampler3D uNoise3;
  ${NOISE}
  vec3 vp(vec2 uv){ float d=texture2D(tD,uv).r; vec4 p=uPI*vec4(uv*2.-1.,d*2.-1.,1.); return p.xyz/p.w; }
  float dens(vec3 p){ float h=(p.y-uC0)/(uC1-uC0); vec3 q=p*uCS+vec3(uCMove,0.,uCMove*.4);
    float n=texture(uNoise3,q*vec3(1.,1.2,1.)).r; float big=texture(uNoise3,q*.21+.3).r; float f=texture(uNoise3,q*3.7+n*.2).r;
    float top=mix(.25,1.,smoothstep(.3,.68,big)); float shape=n*.75+f*.25+ (top-h)*1.25-.52-smoothstep(.0,.0,h)*.0; 
    return clamp(shape*2.2,0.,1.)*smoothstep(0.,.05,h); }
  void main(){ vec3 c=min(texture2D(tC,vUv).rgb,vec3(400.)); float dd=texture2D(tD,vUv).r; float j=fract(ign(gl_FragCoord.xy)+uIdx*.61803);
    vec3 P=vp(vUv);
    float cr=min(uCoc.x*abs(uCoc.y-1./max(-P.z,1e-4)),40.); if(cr>.6){ vec3 s=c; float w=1.; float a0=j*6.2832; for(int i=0;i<6;i++){ float a=a0+float(i)*2.39996; float rr=cr*sqrt((float(i)+fract(j*5.7+.3))/6.); vec2 q=vUv+vec2(cos(a),sin(a))*rr/uRes; float z=-vp(q).z; float c2=uCoc.x*abs(uCoc.y-1./max(z,1e-4)); float k=smoothstep(rr*.3,rr*.9,c2+.3); s+=min(texture2D(tC,q).rgb,vec3(400.))*k; w+=k; } c=s/w; }
    if(uAo>0. && dd<1.){ vec2 px=1./uRes; vec3 r1=vp(vUv+vec2(px.x,0.))-P,l1=P-vp(vUv-vec2(px.x,0.)),u1=vp(vUv+vec2(0.,px.y))-P,b1=P-vp(vUv-vec2(0.,px.y));
      vec3 dx=abs(r1.z)<abs(l1.z)?r1:l1, dy=abs(u1.z)<abs(b1.z)?u1:b1; vec3 N=normalize(cross(dx,dy));
      float occ=0.; float R=min(uAoR/uPI[1][1]/-P.z*.5,.12); float a0=j*6.2832;
      for(int i=0;i<7;i++){ float f=(float(i)+fract(j*7.3+.5))/7.; float a=a0+f*14.; vec2 o=vec2(cos(a),sin(a))*f*R; o.x*=uRes.y/uRes.x; vec3 S=vp(vUv+o)-P; float L=length(S);
        occ+=max(0.,dot(S/max(L,1e-5),N)-.08)*smoothstep(uAoR*1.6,0.,L); }
      float lum=dot(c,vec3(.3,.6,.1)); c*=mix(1.-clamp(occ/7.*2.1*uAo,0.,.85),1.,smoothstep(.8,2.5,lum)); }
    if(uCloud>0.){ vec4 wp=uInvVP*vec4(vUv*2.-1.,1.,1.); vec3 rd=normalize(wp.xyz/wp.w-uCamPos); vec4 w2=uInvVP*vec4(vUv*2.-1.,dd*2.-1.,1.); float maxd=dd<1.?length(w2.xyz/w2.w-uCamPos):1e5;
      float ta=(uC0-uCamPos.y)/rd.y,tb=(uC1-uCamPos.y)/rd.y; float t0=min(ta,tb),t1=max(ta,tb); if(uCamPos.y>uC0&&uCamPos.y<uC1){ t0=0.; } t0=max(t0,0.); t1=min(min(t1,maxd),uCloud);
      if(t1>t0){ float T=1.; vec3 L=vec3(0.); const int ST=40; float span=t1-t0; float mu=dot(rd,uMoonDir); float ph=.55+1.6*pow(max(mu,0.),10.)+.6*pow(max(mu,0.),2.);
        float ds; for(int i=0;i<ST;i++){ float f0=(float(i)+j)/float(ST); float f=f0*f0; float t=t0+span*f; ds=span*2.*f0/float(ST); vec3 p=uCamPos+rd*t; float d=dens(p); if(d>.003){
            float ls=(uC1-uC0)*.22; float sh=dens(p+uMoonDir*ls)+dens(p+uMoonDir*ls*2.6)*.8; float lit=exp(-sh*2.1); float h=clamp((p.y-uC0)/(uC1-uC0),0.,1.);
            vec3 s=uCL*lit*ph+uCA*(.35+.65*h); float a=1.-exp(-d*uCD*ds); float fd=exp(-t/uCloud*3.); s=mix(uCA*.8+uCL*.08*ph,s,fd); L+=T*a*s; T*=1.-a; if(T<.01)break; } }
        c=c*T+L; } }
    gl_FragColor=vec4(c/uN,1.); }`,
    { tC: { value: rtScene.texture }, tD: { value: depthTexture }, uN: { value: 1 }, uAo: { value: 1 }, uAoR: { value: .6 }, uIdx: U.uIdx, uCoc: U.uCoc, uRes: { value: new THREE.Vector2(w, h) }, uPI: { value: new THREE.Matrix4() }, uInvVP: U.uInvVP, uCamPos: U.uCamPos, uMoonDir: U.uMoonDir,
      uCloud: { value: 0 }, uC0: { value: 0 }, uC1: { value: 1 }, uCS: { value: .01 }, uCD: { value: .06 }, uCL: { value: post.cLight }, uCA: { value: post.cAmb }, uCMove: { value: 0 }, uT: U.uT, uNoise3: U.uNoise3 },
    { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });

  mDown = mk(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(float x,float y){ vec3 c=texture2D(t,vUv+px*vec2(x,y)).rgb; if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=1./(1.+l*.02);} return c; }
   void main(){ vec3 a=s(-2.,2.),b=s(0.,2.),c=s(2.,2.),d=s(-2.,0.),e=s(0.,0.),f=s(2.,0.),g=s(-2.,-2.),h=s(0.,-2.),i=s(2.,-2.),j=s(-1.,1.),k=s(1.,1.),l=s(-1.,-1.),m=s(1.,-1.);
   gl_FragColor=vec4(e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
  mUp = mk(`varying vec2 vUv; uniform sampler2D t,t2; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ float w=(x==0?2.:1.)*(y==0?2.:1.); c+=w*texture2D(t,vUv+px*vec2(float(x),float(y))).rgb; } gl_FragColor=vec4(texture2D(t2,vUv).rgb+c/16.*k,1.); }`,
    { t: { value: null }, t2: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } });
  mFinal = mk(`varying vec2 vUv; uniform sampler2D t,b,o; uniform float ex,bl,vg,fd,fl,gr,ca,sat,wm,ct,uT,oa; uniform vec2 uRes;
   ${NOISE}
   vec3 aces(vec3 v){ mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777); mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); v=A*v; vec3 a=v*(v+.0245786)-.000090537; vec3 c=v*(.983729*v+.432951)+.238081; return clamp(B*(a/c),0.,1.); }
   void main(){ vec2 q=vUv-.5; float r2=dot(q*vec2(1.,.8),q*vec2(1.,.8)); vec2 o1=q*ca*r2*8.; vec3 c=vec3(texture2D(t,vUv+o1).r,texture2D(t,vUv).g,texture2D(t,vUv-o1).b); vec3 B=texture2D(b,vUv).rgb;
   c=mix(c,B,bl)+fl; c*=ex*(1.-vg*smoothstep(.05,.62,r2*1.6)); c=mix(c,c*vec3(1.12,1.,.82),wm);
   c=aces(c*1.25); float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,sat),0.); c=pow(c,vec3(1./2.2)); c=mix(vec3(.42),c,ct); c=max(c,0.); c+=vec3(-.004,.0,.012)*(1.-l)*(1.-l);
   vec4 ov=texture2D(o,vUv); float g=h21(gl_FragCoord.xy+fract(uT*7.13)*917.)+h21(gl_FragCoord.yx+fract(uT*3.71)*533.)-1.; c+=g*gr*(1.-.5*l); c=mix(c,pow(ov.rgb,vec3(1./2.2)),ov.a*oa); 
   gl_FragColor=vec4(clamp(c,0.,1.)*fd,1.); }`,
    { t: { value: rtAcc.texture }, b: { value: null }, o: { value: overlayTex }, ex: { value: 1 }, bl: { value: .1 }, vg: { value: .3 }, fd: { value: 1 }, fl: { value: 0 }, gr: { value: .02 }, ca: { value: .001 }, sat: { value: 1 }, wm: { value: 0 }, ct: { value: 1 }, uT: U.uT, oa: { value: 0 }, uRes: { value: new THREE.Vector2(w, h) } });
}
function blit(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); }

const _o = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _m = new THREE.Matrix4();
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

function applyCamera(i, n) {
  camera.fov = cam.fov; camera.aspect = W / H; camera.near = cam.near; camera.far = cam.far; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0); camera.position.copy(cam.pos); camera.lookAt(cam.tgt); camera.rotateZ(cam.roll); camera.updateMatrix();
  const e = camera.projectionMatrix.elements;
  if (n > 1) {
    const jx = halton(i + 1, 2) - .5, jy = halton(i + 1, 3) - .5; e[8] += jx * 2.2 / W; e[9] += jy * 2.2 / H;
    if (cam.ap > 0) { // 薄レンズ: 黄金角スパイラルで絞り面をサンプル
      const rr = Math.sqrt((i + .5) / n), a = i * 2.399963 + .4, dx = Math.cos(a) * rr * cam.ap, dy = Math.sin(a) * rr * cam.ap;
      _r.setFromMatrixColumn(camera.matrix, 0); _u.setFromMatrixColumn(camera.matrix, 1);
      camera.position.addScaledVector(_r, dx).addScaledVector(_u, dy);
      e[8] -= e[0] * dx / cam.focus; e[9] -= e[5] * dy / cam.focus;
    }
  }
  U.uCoc.value.set(n > 1 ? cam.ap * e[5] * H * .5 / Math.sqrt(n) * 1.15 : 0, 1 / cam.focus);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld(true);
  U.uCamPos.value.copy(camera.position);
  U.uInvVP.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
  // 影: 光源方向を揺らして半影をつくる
  const d = _o.copy(shadow.dir).normalize(), a = i * 2.399963, rr = n > 1 ? Math.sqrt((i + .5) / n) * shadow.soft : 0;
  _r.set(0, 1, 0).cross(d); if (_r.lengthSq() < 1e-4) _r.set(1, 0, 0); _r.normalize(); _u.copy(d).cross(_r);
  d.addScaledVector(_r, Math.cos(a) * rr).addScaledVector(_u, Math.sin(a) * rr).normalize();
  key.target.position.copy(shadow.c); key.position.copy(shadow.c).addScaledVector(d, shadow.size * 2.5); key.target.updateMatrixWorld();
  const sc = key.shadow.camera; sc.left = sc.bottom = -shadow.size; sc.right = sc.top = shadow.size; sc.near = shadow.size * .1; sc.far = shadow.size * 6; sc.updateProjectionMatrix();
  key.shadow.normalBias = shadow.size / 3072 * 2.2;
}

// update(t): その時刻のシーンを組み立てる関数。n: 1フレームあたりのサンプル数
// i0〜i1だけ描けば、残りを次の呼び出しに回せる（一時停止中の高画質化で使う）
export function renderFrame(t, n, fps, update, clampT, i0 = 0, i1 = n) {
  if (i0 === 0) { renderer.setRenderTarget(rtAcc); renderer.setClearColor(0, 1); renderer.clear(); }
  const sh = .55 / fps;
  for (let i = i0; i < i1; i++) {
    const ti = n > 1 ? clampT(t + sh * ((i * 7 % n + .5) / n - .5)) : t; // 7刻みでレンズ位置と時間の相関を崩す
    U.uT.value = ti; U.uIdx.value = live.on ? i + (live.frame % 64) * n : i; U.uRnd.value = halton(i + 1, 5);
    update(ti); if (live.camera) live.camera(); applyCamera(i, n);
    renderer.setRenderTarget(rtScene); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, camera);
    const u = mResolve.uniforms; u.uN.value = n; u.uAo.value = post.ao; u.uAoR.value = post.aoR; u.uPI.value.copy(camera.projectionMatrixInverse);
    u.uCloud.value = post.cloud; u.uC0.value = post.c0; u.uC1.value = post.c1; u.uCS.value = post.cScale; u.uCD.value = post.cDens; u.uCMove.value = post.cMove;
    blit(mResolve, rtAcc);
  }
  if (i1 < n) return;
  let src = rtAcc; mips.forEach((m, i) => { mDown.uniforms.t.value = src.texture; mDown.uniforms.px.value.set(1 / src.width, 1 / src.height); mDown.uniforms.first.value = i === 0 ? 1 : 0; blit(mDown, m.d); src = m.d; });
  for (let i = mips.length - 2; i >= 0; i--) { const a = i === mips.length - 2 ? mips[i + 1].d : mips[i + 1].u; mUp.uniforms.t.value = a.texture; mUp.uniforms.t2.value = mips[i].d.texture; mUp.uniforms.px.value.set(1 / a.width, 1 / a.height); mUp.uniforms.k.value = .95; blit(mUp, mips[i].u); }
  const f = mFinal.uniforms; f.b.value = mips[0].u.texture; f.ex.value = post.exposure; f.bl.value = post.bloom / 2.2; f.vg.value = post.vignette; f.fd.value = post.fade; f.fl.value = post.flash; f.gr.value = post.grain; f.ca.value = post.ca; f.sat.value = post.sat; f.wm.value = post.warm; f.ct.value = post.contrast; f.oa.value = post.overlay;
  if (post.overlay > 0) overlayTex.needsUpdate = true;
  blit(mFinal, null);
}
