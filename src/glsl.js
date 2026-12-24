// 共有GLSL
export const NOISE = `
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ return n3(p)*.55+n3(p*2.1+3.)*.28+n3(p*4.3+7.)*.17; }
`;
export const FOGF = `
uniform vec3 uFogCol,uFogMoon,uMoonDir; uniform float uFogD,uFogH,uFogBase;
vec3 fogCol(vec3 rd){ float m=max(dot(rd,uMoonDir),0.); return uFogCol+uFogMoon*(pow(m,5.)*.75+.12*m); }
float fogAmt(vec3 ro,vec3 wp){ vec3 v=wp-ro; float L=length(v); float dy=v.y*uFogH; float k=abs(dy)>1e-4?(1.-exp(-dy))/dy:1.; return 1.-exp(-uFogD*exp(-max(ro.y-uFogBase,0.)*uFogH)*k*L); }
`;
