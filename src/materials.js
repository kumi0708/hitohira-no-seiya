// 物理ベースマテリアルに「霧・積雪・焼き込み照明・毛並み・ディザ溶解」を組み込む
import * as THREE from 'three';
import { U } from './core.js';
import { NOISE, FOGF } from './glsl.js';

const GL_PARS = `
varying vec3 vWP; varying vec3 vWN;
#ifdef F_LOCAL
varying vec3 vLP;
#endif
#ifdef F_RM
varying vec3 vRM;
#endif
#ifdef F_FUR
varying float vSh; varying float vFurL;
#endif
#ifdef F_IATTR
varying vec4 vIA;
#endif
`;
const VERT_PARS = GL_PARS + `
uniform float uT;
#ifdef F_RM
attribute vec3 aRM;
#endif
#ifdef F_FUR
attribute float aShell; attribute float aFur; attribute vec3 aComb; uniform float uWind;
#endif
#ifdef F_IATTR
attribute vec4 aIA;
#endif
`;
const FRAG_PARS = GL_PARS + `
uniform float uVD; uniform float uT,uIdx,uWarm,uFest,uTreeLit,uTreeFlash,uClipR,uClipSoft,uRoomFade,uWave; uniform sampler2D uLM,uLMFest; uniform vec3 uCamPos;
${NOISE}${FOGF}
vec3 village(vec3 p,vec3 n){ vec2 uv=p.xz/140.+.5; vec3 o=vec3(0.); if(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){ float h=exp(-max(p.y-1.2,0.)*.42); float nf=.65+.35*n.y; o+=texture2D(uLM,uv).rgb*uWarm*h*nf; 
    float d0=length(p.xz); float on=uWave<0.?1.:smoothstep(uWave,uWave-5.,d0); o+=texture2D(uLMFest,uv).rgb*uFest*on*exp(-max(p.y-3.,0.)*.2)*nf; }
  vec3 T=vec3(0.,clamp(p.y,2.,13.*max(uTreeLit,.1)),0.)-p; float d2=dot(T,T); vec3 L=T/sqrt(d2+.01); float nl=.25+.75*max(dot(n,L),0.); o+=vec3(1.,.55,.2)*(uTreeLit*34.+uTreeFlash*130.)*nl/(d2+14.);
  return o; }
float dith(){ return fract(ign(gl_FragCoord.xy)+uIdx*.6180340); }
`;
let uid = 0;
export function mat(o = {}) {
  const phys = o.sheen || o.clearcoat || o.phys;
  const M = phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const p = { color: o.color ?? 0xffffff, roughness: o.rough ?? .8, metalness: o.metal ?? 0, vertexColors: !!o.vc, side: o.side ?? THREE.FrontSide };
  if (o.emissive !== undefined) { p.emissive = o.emissive; p.emissiveIntensity = o.ei ?? 1; }
  if (o.sheen) { p.sheen = o.sheen; p.sheenColor = new THREE.Color(o.sheenColor ?? 0xffffff); p.sheenRoughness = .45; }
  if (o.clearcoat) { p.clearcoat = o.clearcoat; p.clearcoatRoughness = .08; }
  if (o.map) p.map = o.map; if (o.env !== undefined) p.envMapIntensity = o.env;
  const m = new M(p); const id = 'm' + (uid++);
  const D = {}; if (o.rm) D.F_RM = 1; if (o.fur) D.F_FUR = 1; if (o.snow) D.F_SNOW = 1; if (o.village) D.F_VIL = 1; if (o.local) D.F_LOCAL = 1;
  if (o.iattr) D.F_IATTR = 1; if (o.clip) D.F_CLIP = 1; if (o.room) D.F_ROOM = 1; if (o.sparkle) D.F_SPARK = 1; if (o.nofog) D.F_NOFOG = 1;
  m.defines = { ...m.defines, ...D }; const ex = o.uniforms || {}; m.userData.u = ex; ex.uWind = ex.uWind || { value: 0 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, ex);
    const eu = Object.entries(ex).filter(([k]) => k !== 'uWind').map(([k, v]) => `uniform ${v.type || (typeof v.value === 'number' ? 'float' : v.value.isColor || v.value.isVector3 ? 'vec3' : v.value.isTexture ? 'sampler2D' : 'vec4')} ${k};`).join('\n');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS + eu + '\n' + (o.vpars || ''))
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef F_LOCAL
vLP=position;
#endif
#ifdef F_RM
vRM=aRM;
#endif
#ifdef F_IATTR
vIA=aIA;
#endif
#ifdef F_FUR
vSh=aShell; vFurL=aFur; { vec3 cb=aComb+vec3(sin(uT*7.+position.y*9.),0.,-1.)*uWind*(.6+.4*sin(uT*11.+position.x*17.)); vec3 dirF=normalize(normal+cb*aShell*1.1); transformed+=dirF*aFur*aShell; }
#endif
${o.vert || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 wpp=vec4(transformed,1.); vec3 nn=objectNormal;
#ifdef USE_INSTANCING
wpp=instanceMatrix*wpp; nn=mat3(instanceMatrix)*nn;
#endif
vWP=(modelMatrix*wpp).xyz; vWN=normalize(mat3(modelMatrix)*nn); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_PARS + eu + '\n' + (o.fpars || ''))
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
#ifdef F_CLIP
{ float rr=length(vWP.xz); if(rr>uClipR+uClipSoft*(dith()*2.-1.)) discard; }
#endif
#ifdef F_ROOM
if(uRoomFade<1.&&dith()>uRoomFade) discard;
#endif
vec3 wN=normalize(vWN); float snowK=0.; vec3 addE=vec3(0.);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
#ifdef F_SNOW
{ float nz=fb(vWP*2.3)*.5+n3(vWP*11.)*.18; snowK=smoothstep(${(o.snowLo ?? .55).toFixed(2)},${(o.snowHi ?? .8).toFixed(2)},wN.y+nz-.32); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.86,.95),snowK); }
#endif
#ifdef F_FUR
{ vec3 q=vLP*${(o.furDens ?? 220).toFixed(1)}; vec3 c=floor(q); float r=h31(c+3.7); float a=1.-vSh; float d=length(fract(q)-.5-(h33(c)-.5)*.4); if(vSh>.001&&(vSh>.35+.65*r||d>.62*sqrt(a)+.06)) discard; diffuseColor.rgb*=mix(${(o.furDark ?? .42).toFixed(2)},1.12,pow(vSh,.8))*(.9+.2*r); }
#endif
${o.color_ || ''}
#ifdef F_CLIP
diffuseColor.rgb*=uVD;
#endif`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
#ifdef F_RM
roughnessFactor=vRM.x;
#endif
#ifdef F_SNOW
roughnessFactor=mix(roughnessFactor,.72,snowK);
#endif
${o.rough_ || ''}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
#ifdef F_RM
metalnessFactor=vRM.y;
#endif
#ifdef F_SNOW
metalnessFactor*=1.-snowK;
#endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
${o.normal_ || ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#ifdef F_VIL
totalEmissiveRadiance+=diffuseColor.rgb*village(vWP,wN)*(1.-metalnessFactor*.6);
#endif
#ifdef F_RM
totalEmissiveRadiance+=diffuseColor.rgb*vRM.z;
#endif
${o.emis_ || ''}`)
      .replace('#include <opaque_fragment>', `
#ifdef F_SPARK
{ vec3 V=normalize(uCamPos-vWP); float dist=length(uCamPos-vWP); float sc=${(o.sparkScale ?? 150).toFixed(1)}/exp2(floor(log2(max(1.,dist/2.5)))); vec3 g=floor(vWP*sc); vec3 rn=normalize(h33(g)-.5); vec3 Hh=normalize(V+normalize(uMoonDir+vec3(0.,.6,.2))); float sp=pow(max(dot(rn,Hh),0.),900.); outgoingLight+=vec3(.75,.88,1.)*sp*${(o.sparkle || 1).toFixed(2)}*9.*exp(-dist*.03)*(.12+dot(outgoingLight,vec3(1.2)));
 float fz=pow(1.-max(dot(V,normalize(vWN)),0.),4.); outgoingLight*=1.+fz*.6; }
#endif
${o.final_ || ''}
#ifndef F_NOFOG
{ vec3 rd=normalize(vWP-uCamPos); outgoingLight=mix(outgoingLight,fogCol(rd),fogAmt(uCamPos,vWP)); }
#endif
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => id;
  return m;
}
