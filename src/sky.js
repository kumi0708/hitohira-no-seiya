// 夜空（星・天の川・月・オーロラ）、環境光マップ、降雪
import * as THREE from 'three';
import { U, renderer, scene } from './core.js';
import { NOISE, FOGF } from './glsl.js';
import { rng } from './util.js';
export const skyU = { uAur: { value: .6 }, uStars: { value: 1 }, uMoon: { value: 1 }, uMoonR: { value: .028 }, uAmt: { value: 1 }, uZen: { value: new THREE.Color(.004, .010, .032) }, uHor: { value: new THREE.Color(.018, .034, .075) } };
export let sky, envNight, envRoom, envGala;
const SKYF = `
uniform vec2 uAurO; uniform float uT,uIdx,uAur,uStars,uMoon,uMoonR,uAmt; uniform vec3 uZen,uHor,uCamPos;
${NOISE}${FOGF}
float starL(vec3 d,float sc,float th){ vec3 p=d*sc,i=floor(p); vec3 r=h33(i); vec3 c=i+.5+(r-.5)*.7; float k=length(normalize(c)-d)*sc; float b=step(th,h31(i+9.1)); return b*exp(-k*k*90.)*(.35+2.4*pow(r.x,6.))*(.72+.28*sin(uT*(2.+5.*r.y)+r.z*40.)); }
vec3 aurora(vec3 rd){ if(rd.y<.04) return vec3(0.); vec3 c=vec3(0.); float j=fract(ign(gl_FragCoord.xy)+uIdx*.61803); float q=uT*.05; 
  // 光のカーテン: 正弦波で蛇行する帯を高さ方向に積分する（格子状の切れ目が出ない）
  for(int i=0;i<26;i++){ float f=(float(i)+j)/26.; float h=1.+f*1.1; vec2 p=rd.xz/rd.y*h*.42+vec2(uT*.010,0.)+uAurO; float m=p.x*.9+.7*sin(p.y*.8+q); 
    float s=p.y*1.25+.85*sin(m+q*1.3)+.42*sin(m*2.3-q*1.7+1.3)+.16*sin(m*5.1+q*3.+.7); float r=abs(sin(s)); float cur=exp(-r*r*30.)+.16*exp(-r*r*5.); 
    float along=m*9.+s*1.5; float st=.42+.36*sin(along+2.*sin(m*3.1+q*4.))+.30*sin(along*2.7+q*6.+3.*sin(m*1.7))+.18*sin(along*6.1-q*9.); st=.16+.84*max(st,.0)*(.55+.45*sin(m*.8+s*.3+q+1.)); 
    float v=exp(-f*3.)*smoothstep(0.,.07,f); vec3 col=mix(vec3(.08,1.,.45),mix(vec3(.1,.45,1.),vec3(.75,.15,.85),smoothstep(.4,.9,f)),smoothstep(.1,.55,f)); c+=col*cur*max(st,0.)*v; }
  return c/26.*smoothstep(.05,.22,rd.y)*11.*smoothstep(4.2,1.3,length(rd.xz/rd.y)*.42); }
vec3 skyCol(vec3 rd,float det){ float y=max(rd.y,0.); vec3 c=mix(uHor,uZen,pow(y,.42)); 
  vec3 mw=vec3(0.); if(det>.5){ float s=starL(rd,90.,.90)+starL(rd,190.,.86)*.55+starL(rd,64.,.955)*1.4; vec3 pn=normalize(vec3(.5,.35,.79)); float bd=dot(rd,pn); float b=exp(-bd*bd*14.); float cl=fb(rd*5.)*fb(rd*11.+3.); mw=mix(vec3(.10,.14,.3),vec3(.30,.2,.26),fb(rd*3.))*b*cl*.5; s+=starL(rd,300.,.72)*b*.7; c+=(s*vec3(.86,.93,1.1)*1.5+mw)*uStars*smoothstep(-.02,.14,rd.y); }
  c+=aurora(rd)*uAur*.42;
  float m=dot(rd,uMoonDir); float a=acos(clamp(m,-1.,1.)); if(uMoon>0.){ vec3 e=normalize(cross(vec3(0.,1.,0.),uMoonDir)),f=cross(uMoonDir,e); vec2 q=vec2(dot(rd,e),dot(rd,f))/uMoonR; float r=length(q); 
    float disc=smoothstep(1.,.985,r)*step(0.,m); vec3 sp=vec3(q,sqrt(max(0.,1.-r*r))); float cr=fb(sp*2.2+4.)*.75+fb(sp*7.)*.3; float mar=smoothstep(.42,.66,fb(sp*1.6+11.)); vec3 mc=vec3(1.,.95,.84)*(.55+.75*cr)*(1.-.60*mar)*(.55+.45*sp.z); if(det>.5) c=mix(c,mc*1.9*uMoon,disc);
    c+=vec3(.55,.66,.9)*uMoon*(exp(-max(a-uMoonR,0.)*26.)*.16+exp(-a*6.)*.085+exp(-a*2.2)*.02)*(1.-disc); }
  float hz=exp(-max(rd.y,0.)*9.); c=mix(c,fogCol(rd),hz*.85); return c; }
`;
export function initSky() {
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, ...skyU }, depthTest: false, depthWrite: false,
    vertexShader: `uniform mat4 uInvVP; varying vec3 vW; void main(){ vec4 w=uInvVP*vec4(position.xy,1.,1.); vW=w.xyz/w.w; gl_Position=vec4(position.xy,.999,1.); }`,
    fragmentShader: `varying vec3 vW; ${SKYF} void main(){ gl_FragColor=vec4(skyCol(normalize(vW-uCamPos),1.)*uAmt,1.); }` });
  sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); sky.frustumCulled = false; sky.renderOrder = -1000; scene.add(sky);
  // 環境光マップ（夜・祝祭・室内）
  const pm = new THREE.PMREMGenerator(renderer);
  const mk = frag => { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 64, 48), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { ...U, ...skyU }, vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec3 vP; ${SKYF} void main(){ vec3 d=normalize(vP); vec3 c; ${frag} gl_FragColor=vec4(c,1.); }` }))); return pm.fromScene(s, 0, .1, 100).texture; };
  envNight = mk(`c=mix(vec3(.05,.085,.17),vec3(.03,.055,.14),max(d.y,0.))*1.5+vec3(.5,.62,.9)*pow(max(dot(d,uMoonDir),0.),24.)*3.; c+=vec3(.03,.22,.14)*exp(-pow((d.y-.55)*4.,2.))*.6; if(d.y<0.) c=mix(vec3(.06,.085,.15),vec3(.07,.09,.14),-d.y); c+=vec3(1.,.5,.16)*.5*exp(-pow(d.y*9.,2.))*step(.62,n3(d*7.));`);
  envGala = mk(`c=mix(vec3(.055,.08,.17),vec3(.028,.055,.15),max(d.y,0.))*1.35; c+=vec3(1.,.55,.2)*exp(-pow(d.y*5.,2.))*.35; c+=(.5+.5*cos(vec3(0.,2.1,4.2)+floor(atan(d.z,d.x)*4.)*1.7))*step(.72,n3(d*9.))*2.2; if(d.y<-.1) c=vec3(.14,.10,.08);`);
  envRoom = mk(`c=mix(vec3(.10,.055,.03),vec3(.05,.03,.022),d.y*.5+.5); c+=vec3(1.,.42,.12)*4.*smoothstep(.86,.95,dot(d,normalize(vec3(-.75,-.12,-.65)))); c+=vec3(1.,.72,.42)*3.*smoothstep(.955,.98,dot(d,normalize(vec3(.6,.7,.3)))); { vec2 w=vec2(atan(d.x,d.z),d.y); float in_=step(abs(w.x),.34)*step(abs(w.y-.22),.26)*step(.03,abs(w.x))*step(.025,abs(w.y-.22)); c+=vec3(.28,.45,.85)*in_*1.7; } c+=vec3(1.,.6,.25)*step(.80,n3(d*22.))*step(.3,d.x)*step(d.z,.1)*2.5;`);
  scene.environment = envNight;
}
// 降雪: カメラ周囲の箱を繰り返す
const SN = [];
export function makeSnow(n, box, size, seed) {
  const r = rng(seed), g = new THREE.BufferGeometry(), a = new Float32Array(n * 3), b = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { a.set([r(), r(), r()], i * 3); b.set([r(), r(), r(), r()], i * 4); } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('aR', new THREE.BufferAttribute(b, 4));
  const u = { uBox: { value: box }, uSz: { value: size }, uAm: { value: 1 }, uVel: { value: new THREE.Vector3(.35, -.9, .15) },  uTm: { value: 0 }, uCol: { value: new THREE.Color(.55, .64, .82) }, uCen: { value: new THREE.Vector3() }, uSwirl: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, ...u }, transparent: true, depthWrite: false, vertexShader: `attribute vec4 aR; uniform vec2 uCoc; uniform vec3 uCamPos,uVel; uniform float uBox,uSz,uH,uTm,uAm; varying float vA; varying float vW;
   void main(){ vec3 p=position*uBox+uVel*uTm*(.6+.7*aR.x); p+=vec3(sin(uTm*(.6+aR.y)+aR.z*40.),0.,cos(uTm*(.5+aR.z)+aR.y*40.))*.35; vec3 c=uCamPos; p=mod(p-c+uBox*.5,uBox)-uBox*.5; float e=max(abs(p.x),max(abs(p.y),abs(p.z)))/(uBox*.5); vec4 v=viewMatrix*vec4(p+c,1.); gl_Position=projectionMatrix*v; float d=max(-v.z,.01); float s=uSz*(.5+aR.w)*uH*.93/d; vA=(1.-smoothstep(.75,1.,e))*min(1.,s*s/2.2)*smoothstep(.05,.4,d)*step(aR.y,uAm); { float c=2.*uCoc.x*abs(uCoc.y-1./d); vA*=pow(s/(s+c),2.); s+=c; } gl_PointSize=clamp(s,1.5,160.); vW=e; }`,
    fragmentShader: `uniform vec3 uCol; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.25,r)*vA; if(a<.004) discard; gl_FragColor=vec4(uCol,a*.85); }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 50; o.userData.u = u; scene.add(o); SN.push(o); return o;
}
