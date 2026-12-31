// Colore: alone senza soglia, adattamento dell'occhio, esposizione locale, curva di Gran Turismo 7, correzione per ora del giorno.
// Curva: Polyphony Digital, "Driving Toward Reality" (SIGGRAPH 2025), codice MIT.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const vert = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const mat = (uniforms, f, extra = {}) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: vert, fragmentShader: `varying vec2 u; uniform sampler2D img; uniform vec2 px; float L(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }\n` + f, ...extra });
const U = (o = {}) => ({ img: { value: null }, px: { value: new THREE.Vector2() }, ...o });
const GT7 = `
  vec3 a2(vec3 c){ return vec3(.627404*c.r+.329282*c.g+.0433136*c.b,.069097*c.r+.91954*c.g+.0113612*c.b,.0163916*c.r+.0880132*c.g+.8955952*c.b); }
  vec3 da2(vec3 c){ return vec3(1.660491*c.r-.5876411*c.g-.0728499*c.b,-.1245505*c.r+1.1328999*c.g-.0083494*c.b,-.0181508*c.r-.1005789*c.g+1.1187297*c.b); }
  const float N=2610./16384.,M=2523./32.,C1=3424./4096.,C2=2413./128.,C3=2392./128.;
  vec3 pq(vec3 l){ vec3 p=pow(max(l/1e4,0.),vec3(N)); return pow((C1+C2*p)/(1.+C3*p),vec3(M)); }
  vec3 ipq(vec3 s){ vec3 p=pow(clamp(s,0.,1.),vec3(1./M)); return 1e4*pow(max(p-C1,0.)/(C2-C3*p),vec3(1./N)); }
  vec3 ic(vec3 c){ vec3 l=pq(vec3(1688.*c.r+2146.*c.g+262.*c.b,683.*c.r+2951.*c.g+462.*c.b,99.*c.r+309.*c.g+3688.*c.b)/4096.); return vec3(.5*(l.r+l.g),(6610.*l.r-13613.*l.g+7003.*l.b)/4096.,(17933.*l.r-17390.*l.g-543.*l.b)/4096.); }
  vec3 ri(vec3 i){ vec3 l=ipq(vec3(i.r+.00860904*i.g+.11103*i.b,i.r-.00860904*i.g-.11103*i.b,i.r+.560031*i.g-.320627*i.b)); return max(vec3(0.),vec3(3.43661*l.r-2.50645*l.g+.0698454*l.b,-.79133*l.r+1.9836*l.g-.192271*l.b,-.0259499*l.r-.0989137*l.g+1.12486*l.b)); }
  float cu(float x){ const float P=2.5,S=.444,k=(S-1.)/(.25-1.); return x<S*P?mix(.538*pow(x/.538,1.28),x,smoothstep(0.,.538,x)):P*(S+k)-P*k*exp(S/k)*exp(-x/(k*P)); }
  vec3 gt7(vec3 c){ c=max(a2(max(c,0.)),0.); vec3 s=ic(c*100.),w=vec3(cu(c.r),cu(c.g),cu(c.b)),wi=ic(w*100.); float ti=ic(vec3(250.)).r,k=1.-smoothstep(.98,1.16,s.r/ti); vec3 g=ri(vec3(wi.r,s.gb*k))/100.; return clamp(da2(.4*min(mix(w,g,.6),vec3(2.5))),0.,1.); }`;
// Per ora del giorno: tinta delle ombre, tinta delle luci, saturazione, contrasto, luminosità cercata dall'occhio
const ORE = {
  pieno: [[.985, .995, 1.02], [1.02, .995, .985], 1.02, 1.04, .42],
  basso: [[.94, .99, 1.08], [1.05, 1, .93], 1.26, 1.09, .27],
  notte: [[.90, .97, 1.13], [1.06, 1, .92], .92, 1.02, .08],
  sala: [[1, 1, 1], [1.005, 1, .995], 1.0, 1.02, .22],
};
export class Colore extends Pass {
  constructor() {
    super(); const T = (o = {}) => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    this.giu = [0, 1, 2, 3, 4, 5].map(() => T()); this.su = [0, 1, 2, 3, 4].map(() => T());
    this.g = [T(), T()]; this.g.forEach(r => r.setSize(160, 90));
    this.occhio = [0, 1].map(() => T({ type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); this.pronto = false; this.dt = .016;
    // Alone: riduzioni a 13 letture (Jimenez 2014); alla prima un peso inverso alla luce evita lo sfarfallio dei punti accesi
    this.mGiu = mat(U({ primo: { value: 0 } }), `uniform float primo; vec3 t(float x,float y){ return min(texture2D(img,u+vec2(x,y)*px).rgb,vec3(60.)); } vec4 b(vec3 a,vec3 b,vec3 c,vec3 d,float p){ vec3 m=(a+b+c+d)*.25; float w=p*(primo>0.?1./(1.+L(m)*.25):1.); return vec4(m*w,w); }
      void main(){ vec3 A=t(-2.,2.),B=t(0.,2.),C=t(2.,2.),D=t(-2.,0.),E=t(0.,0.),F=t(2.,0.),G=t(-2.,-2.),H=t(0.,-2.),I=t(2.,-2.); vec4 s=b(t(-1.,1.),t(1.,1.),t(-1.,-1.),t(1.,-1.),.5)+b(A,B,D,E,.125)+b(B,C,E,F,.125)+b(D,E,G,H,.125)+b(E,F,H,I,.125); gl_FragColor=vec4(s.rgb/s.a,1.); }`);
    this.mSu = mat(U({ base: { value: null } }), `uniform sampler2D base; void main(){ vec3 s=vec3(0.); for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) s+=texture2D(img,u+vec2(i,j)*px).rgb*float((2-abs(i))*(2-abs(j))); gl_FragColor=vec4(mix(texture2D(base,u).rgb,s/16.,.62),1.); }`);
    // Esposizione locale con un filtro guidato: segue i contorni, quindi niente aloni chiari attorno agli edifici
    this.mLog = mat(U(), `void main(){ float s=0.,q=0.; for(int i=0;i<4;i++)for(int j=0;j<4;j++){ float l=log2(max(L(texture2D(img,u+(vec2(i,j)-1.5)*.25*px).rgb),1e-3)); s+=l; q+=l*l; } gl_FragColor=vec4(s/16.,q/16.,0.,1.); }`);
    this.mSfoca = mat(U({ dir: { value: new THREE.Vector2() } }), `uniform vec2 dir; void main(){ vec4 s=vec4(0.); float w=0.; for(int i=-7;i<=7;i++){ float k=exp(-float(i*i)/24.); s+=texture2D(img,u+dir*float(i))*k; w+=k; } gl_FragColor=s/w; }`);
    this.mGuida = mat(U(), `void main(){ vec2 m=texture2D(img,u).rg; float v=max(m.g-m.r*m.r,0.),a=v/(v+.9); gl_FragColor=vec4(a,m.r*(1.-a),0.,1.); }`);
    this.mOcchio = mat(U({ prima: { value: null }, passo: { value: 1 } }), `uniform sampler2D prima; uniform float passo; void main(){ float s=0.,w=0.; for(int i=0;i<16;i++)for(int j=0;j<16;j++){ vec2 q=(vec2(i,j)+.5)/16.,d=q-.5; float k=exp(-dot(d,d)*4.); s+=clamp(log2(max(L(texture2D(img,q).rgb),1e-3)),-9.,3.)*k; w+=k; } s/=w; gl_FragColor=vec4(passo>=1.?s:mix(texture2D(prima,vec2(.5)).r,s,passo)); }`);
    this.fine = mat(U({ alone: { value: null }, guida: { value: null }, occhio: { value: null }, esp: { value: 1 }, ombre: { value: new THREE.Vector3(1, 1, 1) }, luci: { value: new THREE.Vector3(1, 1, 1) }, sat: { value: 1 }, contr: { value: 1 }, chiave: { value: .2 }, locale: { value: .5 } }), `uniform sampler2D alone,guida,occhio; uniform float esp,sat,contr,chiave,locale; uniform vec3 ombre,luci; ${GT7}
      void main(){ vec3 c=texture2D(img,u).rgb; vec4 g=texture2D(guida,u); float l=log2(max(L(c),1e-3)),base=g.r*l+g.g,media=texture2D(occhio,vec2(.5)).r;
        // L'occhio corregge solo in parte, ed entro mezzo diaframma: il buio resta buio
        float e=log2(esp),k=log2(chiave); e+=clamp((k-(media+e))*.35,-.5,.6);
        float d=base+e-k; e-=locale*(d<0.?max(d,-4.)*.30:min(d,4.)*.16);
        c=mix(c,texture2D(alone,u).rgb,.045)*exp2(e); c=gt7(c);
        // Come nella pellicola: il colore pieno si scurisce invece di accendersi
        vec3 D=-log2(clamp(c,1e-4,1.)); float m=dot(D,vec3(1./3.)); D=m+(D-m)*sat; float s=max(D.r,max(D.g,D.b))-min(D.r,min(D.g,D.b)); D+=s*.035; D=2.+(D-2.)*contr; c=exp2(-max(D,0.));
        float y=L(c); c*=mix(ombre,luci,smoothstep(.02,.45,y)); gl_FragColor=vec4(clamp(c,0.,1.),1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; }`);
    this.quad = new FullScreenQuad(this.fine);
  }
  setSize(w, h) { for (const [i, r] of this.giu.entries()) r.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))); for (const [i, r] of this.su.entries()) r.setSize(this.giu[i].width, this.giu[i].height); }
  /** giorno e basso: quanto è alto il sole; sala: 1 dentro la casa. */
  ora(esp, giorno, basso, sala) {
    const u = this.fine.uniforms, p = { notte: (1 - giorno) * (1 - sala), basso: giorno * basso * (1 - sala), pieno: giorno * (1 - basso) * (1 - sala), sala }, mix = f => Object.keys(p).reduce((s, k) => s + p[k] * f(ORE[k]), 0);
    u.esp.value = esp * 2.15; ['x', 'y', 'z'].forEach((a, i) => { u.ombre.value[a] = mix(o => o[0][i]); u.luci.value[a] = mix(o => o[1][i]); }); u.sat.value = mix(o => o[2]); u.contr.value = mix(o => o[3]); u.chiave.value = mix(o => o[4]); u.locale.value = .5 * (1 - .4 * sala) * (1 - .5 * basso);
  }
  passo(r, m, img, dove, w, h) { m.uniforms.img.value = img; m.uniforms.px.value.set(1 / w, 1 / h); this.quad.material = m; r.setRenderTarget(dove); this.quad.render(r); }
  render(r, scrivi, leggi, dt) {
    let s = leggi; this.giu.forEach((d, i) => { this.mGiu.uniforms.primo.value = i ? 0 : 1; this.passo(r, this.mGiu, s.texture, d, s.width, s.height); s = d; });
    for (let i = 4; i >= 0; i--) { this.mSu.uniforms.base.value = this.giu[i].texture; this.passo(r, this.mSu, s.texture, this.su[i], s.width, s.height); s = this.su[i]; }
    const [a, b] = this.g, sf = this.mSfoca.uniforms.dir.value, sfoca = () => { sf.set(1 / 160, 0); this.passo(r, this.mSfoca, a.texture, b, 1, 1); sf.set(0, 1 / 90); this.passo(r, this.mSfoca, b.texture, a, 1, 1); };
    this.passo(r, this.mLog, this.giu[1].texture, a, 160, 90); sfoca(); this.passo(r, this.mGuida, a.texture, b, 1, 1); sf.set(1 / 160, 0); this.passo(r, this.mSfoca, b.texture, a, 1, 1); sf.set(0, 1 / 90); this.passo(r, this.mSfoca, a.texture, b, 1, 1);
    this.mOcchio.uniforms.prima.value = this.occhio[0].texture; this.mOcchio.uniforms.passo.value = this.pronto ? 1 - Math.exp(-dt * 1.6) : 1; this.passo(r, this.mOcchio, this.giu[4].texture, this.occhio[1], 1, 1); this.occhio.reverse(); this.pronto = true;
    const u = this.fine.uniforms; u.alone.value = this.su[0].texture; u.guida.value = b.texture; u.occhio.value = this.occhio[0].texture; this.passo(r, this.fine, leggi.texture, this.renderToScreen ? null : scrivi, 1, 1);
  }
  dispose() { for (const t of [...this.giu, ...this.su, ...this.g, ...this.occhio]) t.dispose(); }
}
