// Nuvole vere, a volume: cumuli di bel tempo con la base piatta, percorsi raggio per raggio con la luce del sole che ci passa dentro.
// È un conto pesante e qui il cielo sta fermo: si fa una volta per ogni ora, a pezzetti, e resta un'immagine di tutta la cupola
// (colonne: azimut; righe: radice dell'altezza, più fitte all'orizzonte). Poi il cielo la legge soltanto.
// Canali: luce del sole, luce del cielo, distanza (già moltiplicate per la copertura), copertura. Il colore lo mette il cielo, così segue l'ora.
// Insieme si fa la mappa della loro ombra a terra. Attorno alla linea città-sole il cielo resta sgombro: la città è sempre al sole.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const BASE = 1250, ALTE = 1500, LATO = 12000, vert = 'out vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const CAMPO = `precision highp float; precision highp sampler3D; in vec2 u; layout(location=0) out vec4 o; uniform sampler3D rum; uniform sampler2D mappa; uniform vec3 sole;
  const float RT=6371000.; float quotaN(vec3 p){ return (p.y+dot(p.xz,p.xz)/(2.*RT)-${BASE}.)/${ALTE}.; }
  uniform vec4 umore; uniform vec3 arrivo; // arrivo: quanto sole resta su cumuli, pecorelle e cirri (dopo il tramonto i più alti sono gli ultimi)
  uniform vec2 vento; // umore: quanti cumuli, quanto crescono, cirri, altocumuli
  const vec2 W=vec2(.961,.276); vec2 nelVento(vec2 p){ return vec2(dot(p,W),dot(p,vec2(-W.y,W.x))); }
  // Quanto è alta la nuvola sopra un punto (0 = niente). Due famiglie: cumuli grandi, a gruppi e in file lungo il vento, e batuffoli bassi fra l'uno e l'altro
  float torre(vec2 p){ vec2 q=nelVento(p-vento),f=vec2(q.x*.62,q.y); float g=texture(rum,vec3(f/31000.+.13,.37)).r,c=texture(rum,vec3(f/10500.,.71)).g,c2=texture(rum,vec3(q/4300.+.4,.21)).g,c3=texture(rum,vec3(q/5200.+.17,.53)).b,g2=texture(rum,vec3(q/17000.+.61,.11)).r;
    vec2 a=p-sole.xz/max(sole.y,.03)*${BASE}.; float l=length(p)+1.; vec2 v=sole.xz/max(length(sole.xz),1e-4); float fuori=dot(p,v)>0.?abs(p.x*v.y-p.y*v.x):l; fuori=min(length(a),max(fuori,abs(dot(a,v))-2600.)); // corsia libera verso il sole
    float grandi=clamp((g*.95+c*.6+c2*.3-1.2+umore.x*.22)*1.9,0.,1.); grandi*=mix(.45,1.,umore.y)*mix(.6,1.15,smoothstep(.45,.62,g)); float piccoli=clamp((g2*.9+c3*.55+c2*.2-1.06+umore.x*.16)*3.6,0.,.12+.16*c2);
    return clamp(max(grandi,piccoli),0.,1.)*smoothstep(700.,1500.,fuori); }
  float torreIn(vec3 p){ float h=clamp(quotaN(p),0.,1.); p.xz-=W*h*h*900.; vec3 z=textureLod(rum,(p-vec3(vento.x,0.,vento.y))/2700.,0.).rgb; p.xz+=(z.xz-vec2(.5,.45))*1150.*smoothstep(0.,.25,h); float m=textureLod(mappa,p.xz/(length(p.xz)+9000.)*.5+.5,0.).r; return m*m; } // in alto il vento è più forte: le cime pendono
  float densita(vec3 p,float t,bool fine){ float h=quotaN(p); if(h<0.||h>1.||t<=0.) return 0.; float alto=.07+.93*t,k=h/alto; if(k>1.3) return 0.;
    p.xz-=vento; float corpo=min(t*4.5,1.)-k*k*k*k*.8; vec3 q=p/1900.; float n=texture(rum,q).r*.45+texture(rum,q*2.1+.3).g*.55; float d=corpo+(n-.56)*(1.+1.1*k)-.14; if(d<=0.) return 0.;
    if(fine){ vec3 w=texture(rum,p/900.).rgb-.5,e=(p+w*130.)/760.; float a=texture(rum,e).b,b=texture(rum,e*2.2+.5).b,c=texture(rum,e*5.3+.2).b,f=a*.5+b*.3+c*.2; // cavolfiore in cima, sfilacciata alla base e sui bordi
      f=mix(1.-f*.8,f,smoothstep(.06,.3,k)); d-=(.95-f)*1.05*(1.-smoothstep(.15,1.,d))*smoothstep(-.02,.1,h); }
    return clamp(d*3.4,0.,1.)*smoothstep(0.,.05,h)*(.55+.45*min(k*1.6,1.)); }
  // Veli alti, senza spessore. Altocumuli: pecorelle in file, a banchi. Cirri: fibre tirate dal vento in quota
  float pecorelle(vec2 p){ vec2 q=nelVento(p-vento*.8); float b=texture(rum,vec3(q/vec2(38000.,21000.)+.21,.83)).r,b2=texture(rum,vec3(q/9000.+.7,.35)).r; vec2 m=(texture(rum,vec3(q/6000.,.5)).rg-.5)*900.; float c=texture(rum,vec3((q+m)/vec2(3100.,4300.),.19)).b,c2=texture(rum,vec3((q+m)/1500.+.3,.67)).b;
    float banco=smoothstep(.64-.2*umore.w,.86-.2*umore.w,b*.75+b2*.35); return banco*smoothstep(.34,.8,c*.72+c2*.28+banco*.18)*step(.01,umore.w); }
  float fibre(vec2 p){ vec2 q=p-vento*1.6; float a=.5; q=vec2(q.x*cos(a)+q.y*sin(a),q.y*cos(a)-q.x*sin(a)); vec2 m=(texture(rum,vec3(q/52000.,.27)).rg-.5); q+=m*vec2(3000.,5200.); float b=texture(rum,vec3(q/vec2(61000.,30000.)+.47,.59)).r;
    float f=texture(rum,vec3(q/vec2(34000.,3600.),.41)).r*.55+texture(rum,vec3(q/vec2(21000.,1500.)+.2,.77)).r*.3+texture(rum,vec3(q/vec2(9000.,620.)+.6,.13)).r*.15; return smoothstep(.62-.22*umore.z,.95-.22*umore.z,b)*smoothstep(.36,.78,f)*step(.01,umore.z); }
  const float SIG=.032;`;
const fRumore = `precision highp float; in vec2 u; layout(location=0) out vec4 o; uniform float fetta;
  uvec3 pcg(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
  vec3 H(ivec3 c,int n,int s){ c=(c%n+n)%n; return vec3(pcg(uvec3(c+s))>>8u)/16777216.; }
  float celle(vec3 p,int n,int s){ p*=float(n); ivec3 i=ivec3(floor(p)); vec3 f=fract(p); float m=9.; for(int z=-1;z<2;z++) for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ ivec3 g=ivec3(x,y,z); vec3 d=vec3(g)+H(i+g,n,s)-f; m=min(m,dot(d,d)); } return 1.-min(sqrt(m),1.); }
  float G(ivec3 c,vec3 f,int n,int s){ return dot(H(c,n,s)*2.-1.,f); }
  float perlin(vec3 p,int n,int s){ p*=float(n); ivec3 i=ivec3(floor(p)); vec3 f=fract(p),w=f*f*f*(f*(f*6.-15.)+10.); ivec2 e=ivec2(0,1);
    return mix(mix(mix(G(i+e.xxx,f-vec3(e.xxx),n,s),G(i+e.yxx,f-vec3(e.yxx),n,s),w.x),mix(G(i+e.xyx,f-vec3(e.xyx),n,s),G(i+e.yyx,f-vec3(e.yyx),n,s),w.x),w.y),mix(mix(G(i+e.xxy,f-vec3(e.xxy),n,s),G(i+e.yxy,f-vec3(e.yxy),n,s),w.x),mix(G(i+e.xyy,f-vec3(e.xyy),n,s),G(i+e.yyy,f-vec3(e.yyy),n,s),w.x),w.y),w.z); }
  void main(){ vec3 p=vec3(u,fetta); float pe=0.,a=.5; int n=4; for(int i=0;i<4;i++){ pe+=a*perlin(p,n,11+i); n*=2; a*=.5; } pe=clamp(.5+pe*.95,0.,1.);
    float w1=celle(p,4,31)*.65+celle(p,8,32)*.25+celle(p,16,33)*.1,w2=celle(p,8,41)*.6+celle(p,16,42)*.28+celle(p,24,43)*.12; o=vec4(clamp(pe+(w1-.5)*.5,0.,1.),w1,w2,1.); }`;
const fCupola = CAMPO + `uniform vec2 dim;
  float versoSole(vec3 p){ float s=0.,l=45.,t=20.; for(int i=0;i<7;i++){ vec3 q=p+sole*t; s+=densita(q,torreIn(q),i<3)*l; t+=l; l*=1.65; } return s*SIG; }
  float hg(float c,float g){ return (1.-g*g)/(12.566371*pow(1.+g*g-2.*g*c,1.5)); }
  void main(){ float a=u.x*6.2831853,y=u.y*u.y; y=max(y,1e-4); vec3 d=vec3(cos(a)*sqrt(1.-y*y),y,sin(a)*sqrt(1.-y*y)); float R=RT,b=y*R,t0=-b+sqrt(b*b+2.*R*${BASE}.),t1=min(-b+sqrt(b*b+2.*R*${BASE + ALTE}.),70000.); o=vec4(0.);
    float mu=dot(d,sole),T=1.,Ls=0.,La=0.,D=0.,sd=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),t=t0; vec3 fa=vec3(0.); { float A=1.,B=1.; for(int i=0;i<3;i++){ fa[i]=A*mix(hg(mu,.8*B),hg(mu,-.25*B),.35); A*=.8; B*=.45; } }
    float passo=max(28.,t0*.007); t+=passo*sd; bool dentro=false;
    for(int i=0;i<330;i++){ if(t>t1||T<.012) break; vec3 p=d*t; float q=max(28.,t*.007),tt=torreIn(p); float n=densita(p,tt,true);
      if(n<=0.){ t+=tt<=0.?q*3.:q*1.3; continue; }
      float s=n*SIG,tr=exp(-s*q),om=versoSole(p),h=clamp(quotaN(p),0.,1.),f=dot(fa,vec3(exp(-om),exp(-om*.4),exp(-om*.13))),pol=1.-.55*exp(-om*3.)*(1.-max(mu,0.))*exp(-n*3.);
      Ls+=T*(1.-tr)*f*pol*arrivo.x; La+=T*(1.-tr)*(.34+.66*smoothstep(0.,.75,h))*(1.-.35*n); D+=T*(1.-tr)*t; T*=tr; t+=q; }
    float bordo=smoothstep(.0,.012,y); T=mix(1.,T,bordo); Ls*=bordo; La*=bordo; D*=bordo; if(T<.012) T=0.;
    // Dietro i cumuli i veli: prima i più bassi. L'aria densa sta sotto: contano come più vicini
    for(int i=0;i<2;i++){ float Q=i==0?4300.:8200.,t=-b+sqrt(b*b+2.*R*Q); vec3 p=d*t; float n=i==0?pecorelle(p.xz):fibre(p.xz); if(n<=0.) continue; float vicino=.72; if(i==0) vicino=pecorelle(p.xz+sole.xz/max(sole.y,.12)*260.);
      float c=n*(i==0?.86:.5)*smoothstep(.03,i==0?.17:.13,y)*(1.-.75*smoothstep(.985,.9995,mu)),om=i==0?.25+n*1.1+vicino*1.3:.25,f=dot(fa,vec3(exp(-om),exp(-om*.4),exp(-om*.13))); Ls+=T*c*f*(i==0?1.05*arrivo.y:1.15*arrivo.z); La+=T*c*(i==0?.95-.35*n:.9); D+=T*c*t*(i==0?.6:.42); T*=1.-c; }
    float c=1.-T; if(c<.004) return; o=vec4(vec3(sqrt(min(Ls/c*1.3,1.)),La/c,log2(1.+D/c/1000.)/6.2)*c,c); }`;
// Mappa del tempo: l'altezza delle nuvole su tutta la pianta, fitta sopra la città e più larga lontano. Si fa una volta per ora; poi ogni passo del raggio la legge e basta
const fMappa = CAMPO + `void main(){ vec2 m=u*2.-1.; float l=length(m); o=vec4(l>.97?0.:sqrt(torre(m*9000./(1.-l)))); }`;
const fOmbra = CAMPO + `void main(){ vec3 p=vec3((u.x-.5)*${LATO}.,0.,(u.y-.5)*${LATO}.); vec3 s=normalize(vec3(sole.x,max(sole.y,.05),sole.z)); float t0=${BASE}./s.y,t1=${BASE + ALTE}./s.y,l=(t1-t0)/40.,k=0.; for(float i=.5;i<40.;i++){ vec3 q=p+s*(t0+i*l); k+=densita(q,torreIn(q),false); } o=vec4(exp(-k*min(l,120.)*SIG*.5)); }`;
/** Cielo: se ci sono, al posto delle nuvole piatte di Sky. Qui si leggono i canali; diventano colore in notte.js. */
export function cieloConNubi(mat, u) {
  Object.assign(mat.uniforms, u); const f = (a, b) => { if (!mat.fragmentShader.includes(a)) throw new Error('shader del cielo cambiato'); mat.fragmentShader = mat.fragmentShader.replace(a, b); };
  f('uniform float showSunDisc', 'uniform sampler2D nubiA,nubiB; uniform vec4 nubiK; uniform vec3 nubiSole; vec4 nube = vec4( 0. );\nuniform float showSunDisc');
  // Negli altri usi del cielo (luce ambiente, foschia) il disco del sole è spento: lì restano quelle piatte
  f('if ( direction.y > 0.0 && cloudCoverage > 0.0 ) {', `if ( nubiK.w > .5 && showSunDisc > .5 ) { if ( direction.y > 0. && nubiK.x > 0. ) {
      vec2 q = vec2( atan( direction.z, direction.x ) / 6.2831853, sqrt( direction.y ) ); if ( q.x < 0. ) q.x += 1.; vec4 n = textureLod( nubiB, q, 0. ), v = textureLod( nubiA, q, 0. ); float cop = mix( v.a, n.a, nubiK.y ); nube = vec4( mix( v.rgb, n.rgb, nubiK.y ) / max( cop, 1e-4 ), cop ); } }
      else if ( direction.y > 0.0 && cloudCoverage > 0.0 ) {`);
}
export function creaNubi(renderer, { leggero, largo = leggero ? 3072 : 4096, N = leggero ? 64 : 96 }) {
  const gl = renderer.getContext(), quad = new FullScreenQuad(), alto = largo / 4, TW = largo / 32, TH = alto / 8, im = (w, h, e) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...e });
  const rum = new THREE.WebGL3DRenderTarget(N, N, N, { depthBuffer: false }); Object.assign(rum.texture, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping });
  let verso, vecchia = null, nuova = null, lavoro = null, recinto = null, coda = [], fai = false, pronte = false; const ombre = [0, 1].map(() => im(512, 512)), qui = new THREE.Vector3(0, 1, 0), tempo = im(1024, 1024);
  const un = { rum: { value: rum.texture }, mappa: { value: null }, sole: { value: qui }, fetta: { value: 0 }, umore: { value: new THREE.Vector4() }, arrivo: { value: new THREE.Vector3(1, 1, 1) }, vento: { value: new THREE.Vector2() }, dim: { value: new THREE.Vector2(largo, alto) } }, mat = fragmentShader => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: un, vertexShader: vert, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const mR = mat(fRumore), mC = mat(fCupola), mO = mat(fOmbra), mM = mat(fMappa), vuota = new THREE.DataTexture(new Uint8Array(4), 1, 1); vuota.needsUpdate = true; const piena = new THREE.DataTexture(new Uint8Array(4).fill(255), 1, 1); piena.needsUpdate = true;
  // nubiK: quantità, passaggio dalla vecchia alla nuova immagine, forza del sole, 1 = usa queste
  const u = { nubiA: { value: vuota }, nubiB: { value: vuota }, nubiK: { value: new THREE.Vector4(1, 1, 1, 1) }, nubiSole: { value: new THREE.Vector3() } }, uOmbra = { ombraA: { value: piena }, ombraB: { value: piena }, nubiK: u.nubiK };
  const passa = (m, t, fetta) => { const era = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false; quad.material = m; renderer.setRenderTarget(t, fetta ?? 0); quad.render(renderer); renderer.setRenderTarget(era); renderer.autoClear = ac; };
  /** Il cielo cambia con l'ora: al mattino pecorelle e veli, a mezzogiorno batuffoli, nel pomeriggio i cumuli crescono, la sera si sfanno e restano i cirri. Tutto scorre col vento da ovest. */
  const GIORNATA = [[0, .15, .1, .25, .15], [4, .2, .15, .3, .3], [5.3, .25, .2, .6, .65], [7.6, .4, .25, .45, .8], [10, .6, .4, .3, .35], [13, .95, .6, .25, .05], [16, 1, 1, .45, .1], [18, .6, .75, .85, .5], [19.2, .3, .3, .8, .5], [21, .2, .15, .35, .25], [24, .15, .1, .25, .15]];
  const giornata = h => { let i = 0; while (i < GIORNATA.length - 2 && h > GIORNATA[i + 1][0]) i++; const a = GIORNATA[i], b = GIORNATA[i + 1], k = THREE.MathUtils.clamp((h - a[0]) / (b[0] - a[0]), 0, 1); un.umore.value.fromArray(a.slice(1).map((v, j) => v + (b[j + 1] - v) * k)); un.vento.value.set(.961, .276).multiplyScalar((h - 7.6) * 16000); };
  return {
    uniforms: u, uOmbra, lato: LATO, get attivo() { return fai || coda.length > 0; }, get cupola() { return nuova; },
    /** L'ora è cambiata. luce: colore e forza di sole o luna lassù; arrivo: quanta ne resta per ogni strato; quante: 0 = nessuna. */
    avvia(luce, arrivo, dir, quante, ora = 12) { verso = dir; giornata(ora); un.arrivo.value.fromArray(arrivo); u.nubiK.value.x = quante; u.nubiSole.value.copy(luce).multiplyScalar(2.5);
      fai = quante > 0 && u.nubiK.value.w > 0; coda = []; },
    /** Per confronto: tornano le nuvole piatte di Sky. */
    spegni() { u.nubiK.value.w = 0; fai = false; coda = []; },
    lavora() {
      if (recinto) { const r = gl.clientWaitSync(recinto, 0, 0); if (r === gl.TIMEOUT_EXPIRED) return false; gl.deleteSync(recinto); recinto = null; }
      if (u.nubiK.value.y < 1) { u.nubiK.value.y = Math.min(1, u.nubiK.value.y + .04); return true; }
      if (fai) { fai = false; qui.copy(verso); if (qui.y < .03) qui.setY(.03).normalize(); if (!pronte) for (let i = 0; i < N; i += 4) coda.push(() => { for (let k = i; k < i + 4; k++) { un.fetta.value = (k + .5) / N; passa(mR, rum, k); } });
        coda.push(() => { pronte = true; un.mappa.value = null; passa(mM, tempo); un.mappa.value = tempo.texture; passa(mO, ombre[1]); }); for (let j = 0; j < 8; j++) for (let i = 0; i < 32; i++) coda.push(() => { lavoro.scissorTest = true; lavoro.scissor.set(i * TW, j * TH, TW, TH); passa(mC, lavoro); lavoro.scissorTest = false; });
        lavoro ??= im(largo, alto, { wrapS: THREE.RepeatWrapping }); }
      if (!coda.length) return false; coda.shift()(); recinto = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (coda.length) return false;
      [vecchia, nuova, lavoro] = [nuova, lavoro, vecchia]; ombre.reverse(); u.nubiA.value = vecchia?.texture ?? vuota; u.nubiB.value = nuova.texture; uOmbra.ombraA.value = vecchia ? ombre[1].texture : piena; uOmbra.ombraB.value = ombre[0].texture; u.nubiK.value.y = 0; return true;
    },
  };
}
