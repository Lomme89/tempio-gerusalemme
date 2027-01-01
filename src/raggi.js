// Fasci di luce nelle sale: il pulviscolo e il fumo dell'incenso (Eso 30:7, 8) si vedono dove li colpisce il sole o la luna.
import { SALE } from './reggia-pianta.js';
import { CUBITO as C } from './geo.js';
import { PODIO as F } from './tempio.js';
const CASA = { b: [-9.5, F, -10, 30, F + 30, 10].map(v => v * C), incenso: [-6 * C, (F + 2.05) * C, 0, 1], forza: 1 }, stanze = [CASA, ...SALE.map(s => ({ b: s.b, forza: .8 }))];
export const raggiIn = p => stanze.find(({ b }) => p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) ?? null;
export const GLSL_RAGGI = `uniform float quantoRaggi; uniform vec3 rb0,rb1,luceR; uniform vec4 incenso; uniform mat4 matR; uniform highp sampler2DShadow mappaR;
  #define HR(o) fract(sin(dot(i+o,vec3(127.1,311.7,74.7)))*43758.5)
  float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(HR(vec3(0.)),HR(vec3(1.,0.,0.)),f.x),mix(HR(vec3(0.,1.,0.)),HR(vec3(1.,1.,0.)),f.x),f.y),mix(mix(HR(vec3(0.,0.,1.)),HR(vec3(1.,0.,1.)),f.x),mix(HR(vec3(0.,1.,1.)),HR(vec3(1.)),f.x),f.y),f.z); }
  // Filo di fumo sopra l'altare dell'incenso: sale, si allarga e ristagna sotto il soffitto
  float filo(vec3 w){ vec3 d=w-incenso.xyz; if(d.y<0.) return 0.; float s=.07+d.y*.09; d.xz+=vec2(n3(vec3(d.y*.9,3.,1.))-.5,n3(vec3(d.y*.8,9.,5.))-.5)*min(d.y,3.)*.30;
    return exp(-dot(d.xz,d.xz)/(s*s))*1.9/(1.+d.y*d.y*.9)*smoothstep(0.,.1,d.y)*(.3+1.4*n3(w*vec3(6.,2.2,6.))); }
  float visto(vec3 q){ vec4 h=matR*vec4(q,1.); vec3 c=h.xyz/h.w; return c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.&&c.z<1.?texture(mappaR,vec3(c.xy,c.z-.00006)):0.; }
  vec4 raggi(vec3 o,vec3 w,float k){ // luce aggiunta e, in alpha, quanto passa di ciò che sta dietro
    vec3 v=w-o; float L=length(v); v/=L; vec3 a=(rb0-o)/v,b=(rb1-o)/v,m=max(a,b); L=min(L,min(m.x,min(m.y,m.z))); if(L<=0.) return vec4(0.,0.,0.,1.);
    float ct=dot(v,sole),fase=.55+.9*pow(max(ct,0.),4.),g=L/24.,velo=0.; vec3 s=vec3(0.);
    for(float i=0.;i<24.;i++){ vec3 q=o+v*(i+k)*g; float de=(.010*(.6+.8*n3(q*.9))+incenso.w*.012*smoothstep(3.,9.,q.y-incenso.y)*n3(q*vec3(.5,1.1,.5)))*g; velo+=de*.5; s+=luceR*fase*visto(q)*1.1*de; }
    // Il filo è sottile: i passi si addensano dove lo sguardo gli passa più vicino
    if(incenso.w>0.){ float t0=dot(incenso.xz-o.xz,v.xz)/max(dot(v.xz,v.xz),1e-4); for(float i=0.;i<10.;i++){ float t=t0+((i+k)/10.-.5)*2.; if(t<=0.||t>=L) continue; vec3 q=o+v*t; float f=filo(q); if(f<.003) continue; f*=.7; velo+=f; s+=(luceR*fase*visto(q)*.25+vec3(.95,.80,.62)*.8)*f; } }
    return vec4(s*quantoRaggi,exp(-velo*quantoRaggi)); }`;
