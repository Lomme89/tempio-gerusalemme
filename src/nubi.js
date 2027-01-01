// Nuvole vere, a volume: cumuli di bel tempo con la base piatta, percorsi raggio per raggio con la luce del sole che ci passa dentro.
// È un conto pesante e qui il cielo sta fermo: si fa una volta per ogni ora, a pezzetti, e resta un'immagine di tutta la cupola
// (colonne: azimut; righe: radice dell'altezza, più fitte all'orizzonte). Poi il cielo la legge soltanto.
// Canali: luce del sole, luce del cielo, distanza (già moltiplicate per la copertura), copertura. Il colore lo mette il cielo, così segue l'ora.
// Insieme si fa la mappa della loro ombra a terra. Attorno alla linea città-sole il cielo resta sgombro: la città è sempre al sole.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const BASE = 1250, ALTE = 1500, LATO = 12000, vert = 'out vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const CAMPO = `precision highp float; precision highp sampler3D; in vec2 u; layout(location=0) out vec4 o; uniform sampler3D rum; uniform vec3 sole;
  const float RT=6371000.; float quotaN(vec3 p){ return (p.y+dot(p.xz,p.xz)/(2.*RT)-${BASE}.)/${ALTE}.; }
  // Quanto è alta la nuvola sopra un punto (0 = niente)
  float torre(vec2 p){ float g=texture(rum,vec3(p/26000.+.13,.37)).r,c=texture(rum,vec3(p/9500.,.71)).g,c2=texture(rum,vec3(p/4700.+.4,.21)).g;
    vec2 a=p-sole.xz/max(sole.y,.03)*${BASE}.; float l=length(p)+1.; vec2 v=sole.xz/max(length(sole.xz),1e-4); float fuori=dot(p,v)>0.?abs(p.x*v.y-p.y*v.x):l; fuori=min(length(a),max(fuori,abs(dot(a,v))-2600.)); // corsia libera verso il sole
    return clamp((g*.72+c*.6+c2*.34-.96)*2.2,0.,1.)*smoothstep(700.,1500.,fuori); }
  float densita(vec3 p,float t,bool fine){ float h=quotaN(p); if(h<0.||h>1.||t<=0.) return 0.; float alto=.16+.84*t,k=h/alto; if(k>1.25) return 0.;
    float corpo=min(t*3.2,1.)-k*k*k*.85; vec3 q=p/1700.; float n=texture(rum,q).r*.62+texture(rum,q*2.3+.3).g*.38; float d=corpo+(n-.56)*(.9+.7*k)-.12; if(d<=0.) return 0.;
    if(fine){ vec3 e=p/620.; float f=texture(rum,e).b*.55+texture(rum,e*2.3+.5).b*.3+texture(rum,e*5.1+.2).b*.15; d-=(.92-f)*.75*(1.-smoothstep(.1,.9,d))*smoothstep(-.02,.12,h); }
    return clamp(d*3.,0.,1.)*smoothstep(0.,.07,h)*(.55+.45*min(k*1.6,1.)); }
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
  float versoSole(vec3 p){ float s=0.,l=45.,t=20.; for(int i=0;i<7;i++){ vec3 q=p+sole*t; s+=densita(q,torre(q.xz),i<3)*l; t+=l; l*=1.65; } return s*SIG; }
  float hg(float c,float g){ return (1.-g*g)/(12.566371*pow(1.+g*g-2.*g*c,1.5)); }
  void main(){ float a=u.x*6.2831853,y=u.y*u.y; y=max(y,1e-4); vec3 d=vec3(cos(a)*sqrt(1.-y*y),y,sin(a)*sqrt(1.-y*y)); float R=RT,b=y*R,t0=-b+sqrt(b*b+2.*R*${BASE}.),t1=min(-b+sqrt(b*b+2.*R*${BASE + ALTE}.),70000.); o=vec4(0.); if(t0>69000.) return;
    float mu=dot(d,sole),T=1.,Ls=0.,La=0.,D=0.,sd=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),t=t0; vec3 fa=vec3(0.); { float A=1.,B=1.; for(int i=0;i<3;i++){ fa[i]=A*mix(hg(mu,.8*B),hg(mu,-.25*B),.35); A*=.8; B*=.45; } }
    float passo=max(28.,t0*.007); t+=passo*sd; bool dentro=false;
    for(int i=0;i<330;i++){ if(t>t1||T<.012) break; vec3 p=d*t; float q=max(28.,t*.007),tt=torre(p.xz); float n=densita(p,tt,true);
      if(n<=0.){ t+=tt<=0.?q*3.:q*1.3; continue; }
      float s=n*SIG,tr=exp(-s*q),om=versoSole(p),h=clamp(quotaN(p),0.,1.),f=dot(fa,vec3(exp(-om),exp(-om*.4),exp(-om*.13))),pol=1.-.55*exp(-om*3.)*(1.-max(mu,0.))*exp(-n*3.);
      Ls+=T*(1.-tr)*f*pol; La+=T*(1.-tr)*(.34+.66*smoothstep(0.,.75,h))*(1.-.35*n); D+=T*(1.-tr)*t; T*=tr; t+=q; }
    float c=1.-T; if(c<.004) return; c*=smoothstep(.0,.012,y); o=vec4(vec3(sqrt(min(Ls/(1.-T)*1.3,1.)),La/(1.-T),log2(1.+D/(1.-T)/1000.)/6.2)*c,c); }`;
const fOmbra = CAMPO + `void main(){ vec3 p=vec3((u.x-.5)*${LATO}.,0.,(u.y-.5)*${LATO}.); vec3 s=normalize(vec3(sole.x,max(sole.y,.05),sole.z)); float t0=${BASE}./s.y,t1=${BASE + ALTE}./s.y,l=(t1-t0)/40.,k=0.; for(float i=.5;i<40.;i++){ vec3 q=p+s*(t0+i*l); k+=densita(q,torre(q.xz),false); } o=vec4(exp(-k*min(l,120.)*SIG*.5)); }`;
/** Cielo: se ci sono, al posto delle nuvole piatte di Sky. I canali diventano colore qui. */
export function cieloConNubi(mat, u) {
  Object.assign(mat.uniforms, u); const f = (a, b) => { if (!mat.fragmentShader.includes(a)) throw new Error('shader del cielo cambiato'); mat.fragmentShader = mat.fragmentShader.replace(a, b); };
  f('uniform float showSunDisc', 'uniform sampler2D nubiA,nubiB; uniform vec4 nubiK; uniform vec3 nubiSole;\nuniform float showSunDisc');
  // Negli altri usi del cielo (luce ambiente, foschia) il disco del sole è spento: lì restano quelle piatte
  f('if ( direction.y > 0.0 && cloudCoverage > 0.0 ) {', `if ( nubiK.w > .5 && showSunDisc > .5 ) { if ( direction.y > 0. && nubiK.x > 0. ) {
      vec2 q = vec2( atan( direction.z, direction.x ) / 6.2831853, sqrt( direction.y ) ); if ( q.x < 0. ) q.x += 1.; vec4 n = textureLod( nubiB, q, 0. ), v = textureLod( nubiA, q, 0. ); float cop = mix( v.a, n.a, nubiK.y ); vec3 g = mix( v.rgb, n.rgb, nubiK.y ) / max( cop, 1e-4 );
      vec3 amb = vSunE * ( vBetaR * ( THREE_OVER_SIXTEENPI * 1.5 ) + vBetaM * ONE_OVER_FOURPI ) / ( vBetaR + vBetaMExt ) * ( 1. - Fex ); amb = max( amb, vec3( 0. ) ); amb = amb * sqrt( amb ) * .04;
      vec3 col = nubiSole * ( g.r * g.r / 1.3 * nubiK.z ) + mix( amb, vec3( dot( amb, vec3( .3, .5, .2 ) ) ), .45 ) * g.g * 1.15 + nubiSole * .035 * ( 1. - g.g ); float aria = exp( - ( exp2( g.b * 6.2 ) - 1. ) / 34. );
      texColor = mix( texColor, mix( skyInscatter, col, aria ), cop * nubiK.x * ( .25 + .75 * aria ) ); } }
      else if ( direction.y > 0.0 && cloudCoverage > 0.0 ) {`);
}
export function creaNubi(renderer, { leggero, largo = leggero ? 3072 : 4096, N = leggero ? 64 : 96 }) {
  const gl = renderer.getContext(), quad = new FullScreenQuad(), alto = largo / 4, TW = largo / 32, TH = alto / 8, im = (w, h, e) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...e });
  const rum = new THREE.WebGL3DRenderTarget(N, N, N, { depthBuffer: false }); Object.assign(rum.texture, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping });
  let verso, vecchia = null, nuova = null, lavoro = null, recinto = null, coda = [], fai = false, pronte = false; const ombre = [0, 1].map(() => im(512, 512)), qui = new THREE.Vector3(0, 1, 0);
  const un = { rum: { value: rum.texture }, sole: { value: qui }, fetta: { value: 0 }, dim: { value: new THREE.Vector2(largo, alto) } }, mat = fragmentShader => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: un, vertexShader: vert, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const mR = mat(fRumore), mC = mat(fCupola), mO = mat(fOmbra), vuota = new THREE.DataTexture(new Uint8Array(4), 1, 1); vuota.needsUpdate = true; const piena = new THREE.DataTexture(new Uint8Array(4).fill(255), 1, 1); piena.needsUpdate = true;
  // nubiK: quantità, passaggio dalla vecchia alla nuova immagine, forza del sole, 1 = usa queste
  const u = { nubiA: { value: vuota }, nubiB: { value: vuota }, nubiK: { value: new THREE.Vector4(1, 1, 1, 1) }, nubiSole: { value: new THREE.Vector3() } }, uOmbra = { ombraA: { value: piena }, ombraB: { value: piena }, nubiK: u.nubiK };
  const passa = (m, t, fetta) => { const era = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false; quad.material = m; renderer.setRenderTarget(t, fetta ?? 0); quad.render(renderer); renderer.setRenderTarget(era); renderer.autoClear = ac; };
  return {
    uniforms: u, uOmbra, lato: LATO, get attivo() { return fai || coda.length > 0; }, get cupola() { return nuova; },
    /** L'ora è cambiata. sole: luce di adesso; quante: 0 di notte, 1 di giorno. */
    avvia(sole, dir, quante) { verso = dir; u.nubiK.value.x = quante; if (quante > 0) u.nubiSole.value.set(sole.color.r, sole.color.g, sole.color.b).multiplyScalar(sole.intensity / .4); // il cielo è poi moltiplicato per 0,4
      fai = quante > 0 && u.nubiK.value.w > 0; coda = []; },
    /** Per confronto: tornano le nuvole piatte di Sky. */
    spegni() { u.nubiK.value.w = 0; fai = false; coda = []; },
    lavora() {
      if (recinto) { const r = gl.clientWaitSync(recinto, 0, 0); if (r === gl.TIMEOUT_EXPIRED) return false; gl.deleteSync(recinto); recinto = null; }
      if (u.nubiK.value.y < 1) { u.nubiK.value.y = Math.min(1, u.nubiK.value.y + .04); return true; }
      if (fai) { fai = false; qui.copy(verso); if (qui.y < .03) qui.setY(.03).normalize(); if (!pronte) for (let i = 0; i < N; i += 4) coda.push(() => { for (let k = i; k < i + 4; k++) { un.fetta.value = (k + .5) / N; passa(mR, rum, k); } });
        coda.push(() => { pronte = true; passa(mO, ombre[1]); }); for (let j = 0; j < 8; j++) for (let i = 0; i < 32; i++) coda.push(() => { lavoro.scissorTest = true; lavoro.scissor.set(i * TW, j * TH, TW, TH); passa(mC, lavoro); lavoro.scissorTest = false; });
        lavoro ??= im(largo, alto, { wrapS: THREE.RepeatWrapping }); }
      if (!coda.length) return false; coda.shift()(); recinto = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (coda.length) return false;
      [vecchia, nuova, lavoro] = [nuova, lavoro, vecchia]; ombre.reverse(); u.nubiA.value = vecchia?.texture ?? vuota; u.nubiB.value = nuova.texture; uOmbra.ombraA.value = vecchia ? ombre[1].texture : piena; uOmbra.ombraB.value = ombre[0].texture; u.nubiK.value.y = 0; return true;
    },
  };
}
