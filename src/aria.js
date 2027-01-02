// Alba, tramonto e crepuscolo: l'aria vera, con molecole, polvere e ozono, attorno a una terra rotonda (metodo di Hillaire, 2020).
// Si calcola una volta per ora e resta un'immagine piccola del cielo (colonne: angolo dal sole; righe: radice dell'altezza). Da qui vengono da soli
// l'arco rosso, il blu dell'ora dopo il tramonto (ozono) e, dalla parte opposta, l'ombra della terra con la fascia rosa sopra.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const RG = 6360, RT = 6460, QUI = .6, MOL = [.005802, .013558, .0331], OZ = [.00065, .001881, .000085], POLV = .00444;
const COMUNE = `precision highp float; in vec2 u; layout(location=0) out vec4 o; uniform sampler2D tra,mol; uniform float solY,polvere; const float RG=${RG}.,RT=${RT}.,PI=3.14159265;
  void aria(float h,out vec3 sR,out float sM,out vec3 est){ sR=vec3(${MOL})*exp(-h/8.); float m=${POLV}*polvere*exp(-h/1.2); sM=m*.9; est=sR+m+vec3(${OZ})*max(0.,1.-abs(h-25.)/15.); }
  float finoA(float r,float mu,float R){ return -r*mu+sqrt(max(0.,r*r*(mu*mu-1.)+R*R)); }
  vec3 passa(float r,float mu){ float H=sqrt(RT*RT-RG*RG),rho=sqrt(max(0.,r*r-RG*RG)),d=finoA(r,mu,RT),a=RT-r,b=rho+H; return textureLod(tra,vec2((d-a)/(b-a),rho/H),0.).rgb; }
  vec3 delSole(float r,float mu){ float oriz=-sqrt(max(0.,1.-RG*RG/(r*r))); return passa(r,mu)*smoothstep(-.0046,.0046,mu-oriz); }
  vec3 molte(float r,float mu){ return textureLod(mol,vec2(mu*.5+.5,(r-RG)/(RT-RG)),0.).rgb; }`;
const fTra = COMUNE + `void main(){ float H=sqrt(RT*RT-RG*RG),rho=u.y*H,r=sqrt(rho*rho+RG*RG),a=RT-r,b=rho+H,d=a+u.x*(b-a),mu=d<1e-3?1.:clamp((H*H-rho*rho-d*d)/(2.*r*d),-1.,1.); vec3 k=vec3(0.),sR,e; float sM; for(float i=0.;i<48.;i++){ float t=d*(i+.5)/48.; aria(sqrt(r*r+t*t+2.*r*mu*t)-RG,sR,sM,e); k+=e*d/48.; } o=vec4(exp(-k),1.); }`;
const fMol = COMUNE + `void main(){ float mu=u.x*2.-1.,r=RG+.01+u.y*(RT-RG-.02); vec3 s=vec3(sqrt(1.-mu*mu),mu,0.),L=vec3(0.),F=vec3(0.),sR,e; float sM;
  for(float j=0.;j<8.;j++) for(float i=0.;i<8.;i++){ float c=1.-2.*(j+.5)/8.,a=2.*PI*(i+.5)/8.; vec3 d=vec3(sqrt(1.-c*c)*cos(a),c,sqrt(1.-c*c)*sin(a)),T=vec3(1.); float q=r*r*(c*c-1.)+RG*RG; bool terra=c<0.&&q>0.; float l=terra?-r*c-sqrt(q):finoA(r,c,RT),p=l/20.;
    for(float k=0.;k<20.;k++){ vec3 w=vec3(0.,r,0.)+d*(k+.5)*p; float R=length(w); aria(R-RG,sR,sM,e); vec3 v=exp(-e*p),S=(sR+sM)*(1.-v)/e; L+=T*S*delSole(R,dot(w,s)/R)/(4.*PI); F+=T*S; T*=v; }
    if(terra){ vec3 w=vec3(0.,r,0.)+d*l; float m=dot(w,s)/RG; L+=T*delSole(RG+.01,m)*max(m,0.)*.25/PI; } }
  o=vec4(L/64./(1.-min(F/64.,.98)),1.); }`;
const fCielo = COMUNE + `void main(){ float a=u.x*PI,y=max(u.y*u.y,1e-4),c=sqrt(1.-y*y),r=RG+${QUI}; vec3 s=vec3(sqrt(1.-solY*solY),solY,0.),d=vec3(c*cos(a),y,c*sin(a)),T=vec3(1.),L=vec3(0.),sR,e; float sM,l=finoA(r,y,RT),k=dot(d,s),g=.8,pR=3./(16.*PI)*(1.+k*k),pM=3./(8.*PI)*(1.-g*g)*(1.+k*k)/((2.+g*g)*pow(1.+g*g-2.*g*k,1.5));
  for(float i=0.;i<48.;i++){ float t0=l*i*i/2304.,t1=l*(i+1.)*(i+1.)/2304.; vec3 w=vec3(0.,r,0.)+d*(t0+t1)*.5; float R=length(w),m=dot(w,s)/R; aria(R-RG,sR,sM,e); vec3 v=exp(-e*(t1-t0)); L+=T*((sR*pR+sM*pM)*delSole(R,m)+(sR+sM)*molte(R,m))*(1.-v)/e; T*=v; } o=vec4(L*32.*mix(vec3(1.),vec3(.74,1.16,1.16),smoothstep(.02,-.045,solY)),1.); }`; // con tre soli colori il blu dell'ozono viene viola: si riporta al blu
/** Quanta luce del sole arriva a una certa quota (km), per colore. y: altezza del sole (seno). */
export function arriva(y, km = QUI, polvere = 1) {
  const r = RG + km, oriz = -Math.sqrt(Math.max(0, 1 - RG * RG / (r * r))), l = -r * y + Math.sqrt(r * r * (y * y - 1) + RT * RT), k = [0, 0, 0]; let p = 0;
  for (let i = 0; i < 64; i++) { const a = i / 64, b = (i + 1) / 64, t = l * (a + b) / 2, d = l / 64, h = Math.max(0, Math.sqrt(r * r + t * t + 2 * r * y * t) - RG), R = Math.exp(-h / 8), m = POLV * polvere * Math.exp(-h / 1.2), z = Math.max(0, 1 - Math.abs(h - 25) / 15); for (p = 0; p < 3; p++) k[p] += (MOL[p] * R + m + OZ[p] * z) * d; }
  const v = THREE.MathUtils.smoothstep(y - oriz, -.0046, .0046); return k.map(x => Math.exp(-x) * v);
}
export function creaAria(renderer) {
  const im = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), tra = im(256, 64), mol = im(32, 32), cielo = im(256, 160), quad = new FullScreenQuad();
  const un = { tra: { value: null }, mol: { value: null }, solY: { value: 0 }, polvere: { value: 1 } }, mat = fragmentShader => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: un, vertexShader: 'out vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending }), mT = mat(fTra), mM = mat(fMol), mC = mat(fCielo);
  const passa = (m, t) => { const era = renderer.getRenderTarget(); quad.material = m; renderer.setRenderTarget(t); quad.render(renderer); renderer.setRenderTarget(era); }; let pronta = -1;
  return { cielo, calcola(y, polvere) { un.solY.value = y; if (polvere !== pronta) { pronta = un.polvere.value = polvere; un.tra.value = un.mol.value = null; passa(mT, tra); un.tra.value = tra.texture; passa(mM, mol); } un.mol.value = mol.texture; passa(mC, cielo); } };
}
