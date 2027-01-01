// Luce rimbalzata in città: vicoli più bui dove il cielo è coperto, più caldi dove di fronte c'è un muro al sole.
// La città vista dall'alto diventa una mappa di quote; in una griglia di punti si lanciano raggi dentro la mappa e si somma quanto la luce
// che arriva davvero si scosta da quella di un prato aperto (l'ambiente che i materiali già usano). resa.js applica lo scarto all'immagine.
// Si rifà a ogni cambio d'ora, a pezzetti, sulla scheda grafica: niente da scaricare. Cortile e tempio restano alle loro sonde (sonde.js).
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { quotaT } from './terreno.js';
const X0 = -260, Z0 = -260, LX = 620, LZ = 1220, STRATI = [.7, 2.8, 6, 12], GIRI = 12;
const vert = 'out vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const COMUNE = `precision highp float; in vec2 u; uniform sampler2D alto; uniform vec3 sole;
  float A(vec2 p){ vec2 q=(p-vec2(${X0}.,${Z0}.))/vec2(${LX}.,${LZ}.); return textureLod(alto,vec2(q.x,1.-q.y),0.).r; }`;
/** Da mettere in resa.js: quanto va moltiplicata la luce che non viene dal sole nel punto w, con normale n. */
export const GLSL_RIMBALZO = `
  uniform sampler2D rb0,rb1,rbBase; uniform vec4 rbK; uniform vec3 rbA0,rbA1;
  vec4 rbL(sampler2D t,vec2 g,float l){ return texture2D(t,vec2((l*rbK.x+clamp(g.x,.5,rbK.x-.5))/(4.*rbK.x),g.y/rbK.y)); }
  vec3 rimbalzo(vec3 w,vec3 n){ vec3 q=w+n*.9; vec2 g=(q.xz-vec2(${X0}.,${Z0}.))/rbK.z,b=min(g,rbK.xy-g)*rbK.z; float bordo=smoothstep(2.,30.,min(b.x,b.y)); if(bordo<=0.||q.y>140.) return vec3(1.);
    float h=q.y-texture2D(rbBase,g/rbK.xy).r,l=h<${STRATI[1]}?(h-${STRATI[0]})/${(STRATI[1] - STRATI[0]).toFixed(2)}:h<6.?1.+(h-${STRATI[1]})/${(6 - STRATI[1]).toFixed(2)}:2.+(h-6.)/6.; l=clamp(l,0.,3.); float i=min(floor(l),2.),f=l-i;
    vec4 a=mix(rbL(rb0,g,i),rbL(rb0,g,i+1.),f); vec3 s=mix(rbL(rb1,g,i).xyz,rbL(rb1,g,i+1.).xyz,f); if(a.a<.03) return vec3(1.);
    vec3 D=a.rgb/a.a; s/=a.a; const vec3 kL=vec3(.2126,.7152,.0722); float l0=max(dot(rbA0,kL),1e-5); vec3 E=max(rbA0*(1.+.5*dot(rbA1,n)/l0),rbA0*.05),c=max(rbA0+D,rbA0*.05);
    vec3 r=clamp((E+D+c/max(dot(c,kL),1e-5)*.5*dot(s,n))/E,.35,3.);
    vec2 ce=abs(w.xz-vec2(21.,0.))-vec2(57.,44.); float corte=w.y<25.&&w.y>-3.?smoothstep(8.,0.,max(ce.x,ce.y)):0.; // lì ci sono le sonde
    return mix(vec3(1.),r,rbK.w*bordo*smoothstep(.03,.2,a.a)*(1.-corte)*(1.-smoothstep(14.,40.,h))); }`;
export function creaRimbalzo(renderer, { dirSole, cubo, leggero }) {
  const S = leggero ? 3 : 2, NX = Math.round(LX / S), NZ = Math.round(LZ / S), RAGGI = leggero ? 10 : 16, RIGHE = 32, gl = renderer.getContext(), quad = new FullScreenQuad(), F = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const alto = new THREE.WebGLRenderTarget(LX, LZ, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), ombra = new THREE.WebGLRenderTarget(LX / 2, LZ / 2, { ...F, type: THREE.HalfFloatType }), env = new THREE.WebGLRenderTarget(2, 1, { depthBuffer: false, type: THREE.FloatType });
  const nuovo = () => new THREE.WebGLRenderTarget(NX * 4, NZ, { ...F, type: THREE.HalfFloatType, count: 2 }); let fatto = null, lavoro = null, base = null, coda = [], recinto = null, pronto = false, fai = false;
  const un = { alto: { value: alto.texture }, sole: { value: dirSole }, cielo: { value: cubo }, terraL: { value: new THREE.Color() }, soleE: { value: new THREE.Color() }, soleT: { value: 0 }, ombre: { value: ombra.texture }, base: { value: null }, A0: { value: new THREE.Vector3() }, giro: { value: 0 } };
  const mat = (fragmentShader, extra) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: un, vertexShader: vert, fragmentShader: COMUNE + fragmentShader, depthTest: false, depthWrite: false, ...extra });
  const quota = new THREE.ShaderMaterial({ vertexShader: 'varying float y; void main(){ vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p; y=p.y; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: 'varying float y; void main(){ gl_FragColor=vec4(y,1.,0.,1.); }', side: THREE.DoubleSide }), volte = quota.clone(); // volte: solo le facce che guardano in giù
  volte.side = THREE.BackSide;
  const copia = mat('layout(location=0) out vec4 o; void main(){ o=texture(alto,u); }');
  // Fin dove arriva l'ombra sopra ogni punto
  const mOmbra = mat(`layout(location=0) out vec4 o; void main(){ vec2 p=vec2(${X0}.,${Z0}.)+u*vec2(${LX}.,${LZ}.); float l=max(length(sole.xz),1e-3),k=sole.y/l,t=1.6,m=-500.; vec2 d=sole.xz/l; for(int i=0;i<44;i++){ m=max(m,A(p+d*t)-t*k); t+=max(1.,t*.07); } o=vec4(m,0.,0.,1.); }`);
  const CIELO = `uniform samplerCube cielo; uniform vec3 terraL; vec3 aperto(vec3 d){ vec3 v=min(textureLod(cielo,vec3(d.x,max(d.y,.01),d.z),0.).rgb,vec3(20.)); return mix(terraL,v,smoothstep(-.02,.02,d.y)); }
    vec3 verso(float i,float n,float g){ float z=1.-(2.*i+1.)/n,r=sqrt(max(0.,1.-z*z)),f=i*2.3999632+g; return vec3(r*cos(f),z,r*sin(f)); }`;
  const mEnv = mat(`layout(location=0) out vec4 o; ${CIELO} void main(){ vec3 c=vec3(0.),s=vec3(0.); for(float i=0.;i<512.;i++){ vec3 d=verso(i,512.,0.),l=aperto(d); c+=l; s+=dot(l,vec3(.2126,.7152,.0722))*d*3.; } o=vec4((gl_FragCoord.x<1.?c:s)/512.,1.); }`);
  const mRaggi = mat(`layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; uniform sampler2D ombre,base; uniform vec3 soleE,A0; uniform float giro,soleT; ${CIELO}
    float So(vec2 p){ return textureLod(ombre,(p-vec2(${X0}.,${Z0}.))/vec2(${LX}.,${LZ}.),0.).r; }
    void main(){ ivec2 f=ivec2(gl_FragCoord.xy); int l=f.x/${NX}; vec2 c=vec2(f.x-l*${NX},f.y); vec3 o=vec3(${X0}.+(c.x+.5)*${S}.,0.,${Z0}.+(c.y+.5)*${S}.); o.y=texelFetch(base,ivec2(c),0).r+(l==0?${STRATI[0]}:l==1?${STRATI[1]}:l==2?6.:12.);
      o0=o1=vec4(0.); if(o.y<A(o.xz)+.15) return; vec3 D=vec3(0.),s=vec3(0.); const float N=${RAGGI * GIRI}.;
      for(float i=giro;i<N;i+=${GIRI}.){ vec3 d=verso(i,N,0.); float t=.8,tp=0.; bool preso=false; vec3 p=o; for(int k=0;k<18;k++){ p=o+d*t; if(p.y>60.&&d.y>0.||abs(p.x-${X0 + LX / 2}.)>${LX / 2}.||abs(p.z-${Z0 + LZ / 2}.)>${LZ / 2}.) break; if(p.y<A(p.xz)){ preso=true; break; } tp=t; t+=max(.9,t*.26); }
        if(!preso) continue; vec3 q=o+d*tp; for(int k=0;k<3;k++){ vec3 m=(p+q)*.5; if(m.y<A(m.xz)) p=m; else q=m; }
        float h=A(p.xz); vec2 g=vec2(A(p.xz-vec2(1.,0.))-A(p.xz+vec2(1.,0.)),A(p.xz-vec2(0.,1.))-A(p.xz+vec2(0.,1.))); bool muro=h-p.y>.5; vec3 n=muro?normalize(vec3(length(g)>.5?g:-d.xz,1e-3)).xzy:normalize(vec3(clamp(g.x,-1.5,1.5),2.,clamp(g.y,-1.5,1.5))); if(muro) n.y=0.;
        float luce=max(dot(n,sole),0.)*smoothstep(-.35,.35,(muro?p.y:h+.15)-So(muro?q.xz:p.xz))*soleT;
        vec3 L=(muro?vec3(.54,.46,.35):vec3(.42,.345,.25))*(soleE*luce/3.14159265+A0*.6),e=L-aperto(d); D+=e; s+=dot(e,vec3(.2126,.7152,.0722))*d*3.; }
      o0=vec4(D/N,1./${GIRI}.); o1=vec4(s/N,0.); }`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, transparent: true });
  const u = { rb0: { value: null }, rb1: { value: null }, rbBase: { value: null }, rbK: { value: new THREE.Vector4(NX, NZ, S, 0) }, rbA0: { value: new THREE.Vector3(1, 1, 1) }, rbA1: { value: new THREE.Vector3() } }, prossimo = { A0: new THREE.Vector3(), A1: new THREE.Vector3() };
  const passa = (m, t) => { const era = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false; quad.material = m; renderer.setRenderTarget(t); quad.render(renderer); renderer.setRenderTarget(era); renderer.autoClear = ac; };
  return {
    uniforms: u, get attivo() { return coda.length > 0 || fai; }, forza: .55,
    /** Mappa delle quote: la città vista dall'alto. nascondi(): lascia solo ciò che è solido; restituisce come rimettere a posto. */
    /** Solo mura e palazzi, per gli orizzonti (orizzonti.js): quota più bassa di ogni metro quadro e dei suoi bordi, niente dove si passa sotto. */
    masse(scena, nascondi) {
      const Q = LX * 2, P = LZ / 2, rt = new THREE.WebGLRenderTarget(Q, P, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), rimetti = nascondi(), ov = scena.overrideMaterial, bg = scena.background, su = renderer.shadowMap.needsUpdate, col = renderer.getClearColor(new THREE.Color()).clone(), al = renderer.getClearAlpha(), d = new Float32Array(Q * P * 4), fine = new Float32Array(Q * LZ * 2);
      const c = new THREE.OrthographicCamera(-LX / 2, LX / 2, LZ / 8, -LZ / 8, 1, 900); c.up.set(0, 0, -1); scena.background = null; renderer.shadowMap.needsUpdate = false; renderer.setClearColor(0, 1);
      for (let t = 0; t < 4; t++) { const z = Z0 + (t + .5) * LZ / 4; c.position.set(X0 + LX / 2, 500, z); c.lookAt(X0 + LX / 2, 0, z); c.updateMatrixWorld();
        for (const sotto of [false, true]) { scena.overrideMaterial = sotto ? volte : quota; renderer.setClearColor(0, 1); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scena, c); renderer.readRenderTargetPixels(rt, 0, 0, Q, P, d);
          for (let j = 0; j < P; j++) for (let i = 0; i < Q; i++) { const s = ((P - 1 - j) * Q + i) * 4, k = (t * P + j) * Q + i; if (!sotto) fine[k] = d[s + 1] > .5 ? d[s] : -1e9; else if (d[s + 1] > .5 && d[s] > quotaT(X0 + (i + .5) / 2, Z0 + (t * P + j + .5) / 2) + .4) fine[k] = -1e9; } } }
      rt.dispose(); renderer.setRenderTarget(null); scena.overrideMaterial = ov; scena.background = bg; renderer.shadowMap.needsUpdate = su; renderer.setClearColor(col, al); rimetti();
      return (i, j) => { let m = 1e9; for (let b = j * 2 - 1; b <= j * 2 + 2; b++) for (let a = i * 2 - 1; a <= i * 2 + 2; a++) m = Math.min(m, a < 0 || b < 0 || a >= Q || b >= LZ * 2 ? -1e9 : fine[b * Q + a]); return m; };
    },
    fotografa(scena, nascondi) {
      const c = new THREE.OrthographicCamera(-LX / 2, LX / 2, LZ / 2, -LZ / 2, 1, 900), rimetti = nascondi(), ov = scena.overrideMaterial, bg = scena.background, su = renderer.shadowMap.needsUpdate, col = renderer.getClearColor(new THREE.Color()).clone(), al = renderer.getClearAlpha(), tm = renderer.toneMapping;
      c.position.set(X0 + LX / 2, 500, Z0 + LZ / 2); c.up.set(0, 0, -1); c.lookAt(X0 + LX / 2, 0, Z0 + LZ / 2); c.updateMatrixWorld(); scena.overrideMaterial = quota; scena.background = null; renderer.shadowMap.needsUpdate = false; renderer.setClearColor(0x000000, 1);
      const inVirgola = new THREE.WebGLRenderTarget(LX, LZ, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); // i telefoni garantiscono la rilettura solo da questo formato
      renderer.setRenderTarget(inVirgola); renderer.clear(); renderer.render(scena, c); un.alto.value = inVirgola.texture; passa(copia, alto); un.alto.value = alto.texture;
      const d = new Float32Array(LX * LZ * 4); renderer.readRenderTargetPixels(inVirgola, 0, 0, LX, LZ, d); inVirgola.dispose(); renderer.setRenderTarget(null); scena.overrideMaterial = ov; scena.background = bg; renderer.shadowMap.needsUpdate = su; renderer.setClearColor(col, al); rimetti();
      // Base della griglia: il terreno, o il piano lastricato che lo copre (la quota più bassa nei dintorni)
      const H = (i, j) => d[((LZ - 1 - Math.min(LZ - 1, Math.max(0, j))) * LX + Math.min(LX - 1, Math.max(0, i))) * 4], b = new Uint16Array(NX * NZ);
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = Math.round((i + .5) * S), e = Math.round((j + .5) * S); let m = 1e9; for (let p = -5; p <= 5; p += 2) for (let q = -5; q <= 5; q += 2) m = Math.min(m, H(a + p, e + q)); b[j * NX + i] = THREE.DataUtils.toHalfFloat(Math.max(m, quotaT(X0 + (i + .5) * S, Z0 + (j + .5) * S))); }
      base = new THREE.DataTexture(b, NX, NZ, THREE.RedFormat, THREE.HalfFloatType); base.minFilter = base.magFilter = THREE.LinearFilter; base.needsUpdate = true; un.base.value = u.rbBase.value = base; pronto = true; if (fai) this.avvia();
    },
    /** L'ora è cambiata: si ricomincia. terra: luce rimandata dal terreno aperto; sole: la luce di adesso. */
    avvia(terra, sole) { if (terra) { un.terraL.value.copy(terra); un.soleE.value.copy(sole.color).multiplyScalar(sole.intensity); un.soleT.value = sole.intensity > 0 ? 1 : 0; } fai = true; coda = []; },
    /** Un pezzetto di lavoro; vero quando l'immagine cambia. */
    lavora() {
      if (!pronto) return false;
      if (recinto) { const r = gl.clientWaitSync(recinto, 0, 0); if (r === gl.TIMEOUT_EXPIRED) return false; gl.deleteSync(recinto); recinto = null; }
      if (fai) { fai = false; passa(mOmbra, ombra); passa(mEnv, env); const e = new Float32Array(8); renderer.readRenderTargetPixels(env, 0, 0, 2, 1, e); prossimo.A0.fromArray(e); prossimo.A1.fromArray(e, 4); un.A0.value.copy(prossimo.A0);
        lavoro ??= nuovo(); const era = renderer.getRenderTarget(), col = renderer.getClearColor(new THREE.Color()).clone(), al = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.setRenderTarget(lavoro); renderer.clear(); renderer.setRenderTarget(era); renderer.setClearColor(col, al); for (let g = 0; g < GIRI; g++) for (let r = 0; r < NZ; r += RIGHE) coda.push([g, r]); }
      if (coda.length) { const [g, r] = coda.shift(); un.giro.value = g; lavoro.scissorTest = true; lavoro.scissor.set(0, r, NX * 4, RIGHE); passa(mRaggi, lavoro); lavoro.scissorTest = false; recinto = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
        if (coda.length) return false; [fatto, lavoro] = [lavoro, fatto]; u.rb0.value = fatto.textures[0]; u.rb1.value = fatto.textures[1]; u.rbA0.value.copy(prossimo.A0); u.rbA1.value.copy(prossimo.A1); return true; }
      if (fatto && u.rbK.value.w < this.forza) { u.rbK.value.w = Math.min(this.forza, u.rbK.value.w + .05); return true; } return false;
    },
  };
}
