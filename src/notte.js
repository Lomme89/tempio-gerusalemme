// Notte: luna piena (la festa di etanim cadeva a metà mese: 1Re 8:2; Sl 81:3), stelle del 1026 a.E.V., lucerne nelle case (Pr 31:18) e fuoco dell'altare (Le 6:12, 13).
import * as THREE from 'three';
const LAT = 31.78 * Math.PI / 180, AR = 189.2 * Math.PI / 180; // ascensione retta del sole con declinazione -4° dopo l'equinozio
/** Uniformi comuni: notte 0..1, soglia: quota di case con la lucerna accesa. */
export const NOTTE = { notte: { value: 0 }, soglia: { value: 0 } };
const ss = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);

/** Il cielo di three si spegne di colpo sotto l'orizzonte: qui il crepuscolo cala piano e resta il chiarore della luna. */
export function cieloNotturno(mat) {
  const u = mat.uniforms; Object.assign(u, { crep: { value: 1 }, luna: { value: new THREE.Vector3(0, -1, 0) }, chiaroLuna: { value: 0 }, tramonto: { value: 0 } });
  const f = (a, b) => { if (!mat.fragmentShader.includes(a)) throw new Error('shader del cielo cambiato'); mat.fragmentShader = mat.fragmentShader.replace(a, b); };
  f('void main() {', `uniform float crep, chiaroLuna, tramonto; uniform vec3 luna;
  vec3 notturno( vec3 d, vec3 c ) { c *= crep;
    if ( tramonto > 0. ) { float a = .5 + .5 * dot( normalize( d.xz + 1e-5 ), normalize( vSunDirection.xz ) ), h = max( d.y, 0. ); // fascia calda dov'è sceso il sole, azzurro sopra, ombra della terra di fronte
      c += tramonto * ( vec3( .10, .17, .33 ) * ( .5 + .6 * a ) * ( .35 + .65 * exp( - h * 1.6 ) ) + ( vec3( 1.25, .46, .12 ) * exp( - h * 13. ) + vec3( .42, .24, .22 ) * exp( - h * 5. ) ) * a * a * a + vec3( .10, .06, .09 ) * ( 1. - a ) * exp( - pow( ( h - .16 ) * 9., 2. ) ) ); }
    if ( chiaroLuna <= 0. ) return c; float k = dot( d, luna ), su = max( d.y, 0. );
    c += chiaroLuna * vec3( .020, .034, .064 ) * ( .55 + .75 * exp( - su * 5. ) + .5 * pow( max( k, 0. ), 6. ) + 2.4 * exp( ( k - 1. ) * 900. ) );
    float r = sqrt( max( 2. * ( 1. - k ), 0. ) ) / .0062; if ( r < 1.06 && d.y > -.01 ) { // disco un terzo più grande del vero, coi mari appena accennati
      vec3 e = normalize( cross( luna, vec3( 0., 1., 0. ) ) ), g = cross( e, luna ); vec2 p = vec2( dot( d, e ), dot( d, g ) ) / .0062; float m = vnoise( p * 1.9 + 7. ) * .6 + vnoise( p * 4.3 ) * .3; c += showSunDisc * chiaroLuna * vec3( 1.5, 1.44, 1.3 ) * ( 1. - .6 * smoothstep( -.05, .45, m ) ) * smoothstep( 1.06, .94, r ); }
    return c; }
void main() {`);
  f('gl_FragColor = vec4( min( texColor * .40, vec3( 40. ) ), 1.0 );', 'gl_FragColor = vec4( notturno( direction, min( texColor * .40, vec3( 40. ) ) ), 1.0 );');
}

/** Posizione di sole e luna; `alt` è l'altezza del sole. */
export function astri(h) {
  const H = (h - 12) * 15 * Math.PI / 180, de = -4 * Math.PI / 180, alt = Math.asin(Math.sin(LAT) * Math.sin(de) + Math.cos(LAT) * Math.cos(de) * Math.cos(H));
  const sole = new THREE.Vector3(-Math.cos(de) * Math.sin(H), Math.sin(alt), Math.sin(LAT) * Math.cos(de) * Math.cos(H) - Math.cos(LAT) * Math.sin(de)).normalize();
  const luna = sole.clone().negate(), notte = ss(-alt, .05, .2), crep = 1 - ss(-alt, .02, .24); return { H, alt, sole, luna, notte, crep };
}

export async function creaStelle() {
  const d = new DataView(await (await fetch(`${import.meta.env.BASE_URL}stelle.bin`)).arrayBuffer()), n = d.byteLength / 8, p = new Float32Array(n * 3), q = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) p[i * 3 + k] = d.getInt16(i * 8 + k * 2, true) / 32767; q[i * 2] = d.getUint8(i * 8 + 6) / 30 - 1.6; q[i * 2 + 1] = d.getUint8(i * 8 + 7) / 100 - .4; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 2));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { luce: { value: 0 }, densita: { value: 1 } },
    vertexShader: `attribute vec2 q; uniform float luce,densita; varying vec3 c; void main(){ vec4 w=modelMatrix*vec4(position,0.); vec3 d=normalize(w.xyz); gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*d*8000.,1.); gl_Position.z=gl_Position.w*.9999999;
      float f=pow(10.,-.4*q.x),s=clamp(1.5+.9*log2(1.+f*4.),1.5,4.5); gl_PointSize=s*densita; // le più chiare anche un poco più larghe, come le vede l'occhio
      c=mix(mix(vec3(.72,.82,1.),vec3(1.,.97,.92),smoothstep(-.2,.6,q.y)),vec3(1.,.74,.48),smoothstep(.6,1.7,q.y))*pow(f,.5)*1.5/s*luce*exp(-.22/max(d.y,.03))*smoothstep(0.,.05,d.y); }`,
    fragmentShader: 'varying vec3 c; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c*exp(-r*r*3.)*step(r,1.),1.); }' });
  const s = new THREE.Points(g, m); s.frustumCulled = false; s.renderOrder = -1; s.matrixAutoUpdate = false; s.visible = false;
  return Object.assign(s, { ora(H, k) { const t = H + AR, a = Math.cos(t), b = Math.sin(t), y = Math.sin(LAT), z = Math.cos(LAT); s.matrix.set(-b, a, 0, 0, z * a, z * b, y, 0, y * a, y * b, -z, 0, 0, 0, 0, 1); s.matrixWorld.copy(s.matrix); m.uniforms.luce.value = k; s.visible = k > 0; } });
}

/** Vani bui delle case: la sera, dove c'è una lucerna, si vede la stanza rischiarata. Il colore d'istanza porta i sorteggi: piano terra, piano alto, posto della lucerna. */
export function finestre(mat, istanze) {
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, NOTTE);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc; uniform float notte, soglia;').replace('#include <color_fragment>', '').replace('#include <emissivemap_fragment>', `if ( notte > 0. ) { ${istanze
      ? 'float su = step( 2.75, vLoc.y ), tiro = mix( vColor.r, vColor.g, su ); vec3 lu = vec3( ( vColor.b - .5 ) * 4., 1.1 + su * 2.9, 0. );'
      : 'vec3 ce = floor( vLoc / vec3( 7., 4., 7. ) ); float tiro = fract( sin( dot( ce, vec3( 12.99, 78.23, 37.72 ) ) ) * 43758.5 ); vec3 lu = ( ce + .5 ) * vec3( 7., 4., 7. );'}
      float d = length( vLoc - lu ); totalEmissiveRadiance = vec3( 1., .44, .13 ) * notte * smoothstep( tiro - .02, tiro + .02, soglia ) * ( .05 + 1.5 / ( 1. + d * d * 1.5 ) ); }`); };
  mat.customProgramCacheKey = () => 'finestre' + istanze; return mat;
}

const X0 = -130, Z0 = -190, PASSO = 1.5, NX = 240, NZ = 680, R = 7;
/** Per ogni punto della città le due lucerne di soglia più vicine: la luce si calcola poi sull'immagine (resa.js). Lampada: [x, y, z, sorteggio]. */
export function mappaLucerne(l) {
  const A = [0, 1].map(() => new Float32Array(NX * NZ * 4)), D = [0, 1].map(() => new Float32Array(NX * NZ).fill(1e9)), n = Math.ceil(R / PASSO) + 1;
  for (const p of l) { const ci = Math.floor((p[0] - X0) / PASSO), cj = Math.floor((p[2] - Z0) / PASSO);
    for (let j = Math.max(0, cj - n); j <= Math.min(NZ - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(NX - 1, ci + n); i++) { const d = Math.hypot(X0 + (i + .5) * PASSO - p[0], Z0 + (j + .5) * PASSO - p[2]), k = j * NX + i; if (d > R + PASSO) continue;
      if (d < D[0][k]) { D[1][k] = D[0][k]; for (let w = 0; w < 4; w++) { A[1][k * 4 + w] = A[0][k * 4 + w]; A[0][k * 4 + w] = p[w]; } D[0][k] = d; } else if (d < D[1][k]) { D[1][k] = d; for (let w = 0; w < 4; w++) A[1][k * 4 + w] = p[w]; } } }
  const a = new Float32Array(NX * NZ * 2 * 4); for (const k of [0, 1]) { for (let i = 0; i < NX * NZ; i++) if (D[k][i] > 1e8) A[k][i * 4 + 3] = 9; a.set(A[k], k * NX * NZ * 4); }
  const t = new THREE.DataTexture(a, NX, NZ * 2, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t;
}
/** Da inserire nella composizione: N normale e w punto nel mondo, alb quanto rimanda la superficie. */
export const GLSL_LUCERNE = `
  // Ombre di persone, colonne e muretti rispetto a una fiamma: pochi passi nella profondità, dal punto verso la luce
  float coperta(vec3 w,vec3 L,float d,float lungo,float spesso){
    #ifdef SENZA_OMBRE_FUOCO
      return 0.;
    #endif
    mat3 m=transpose(mat3(mondo)); vec3 p=m*(w-mondo[3].xyz),s=m*L; float k=fract(52.9829189*fract(dot(gl_FragCoord.xy+seme*5.588238,vec2(.06711056,.00583715)))),lu=min(lungo,d-.6); if(lu<=0.) return 0.;
    for(float i=0.;i<12.;i++){ float f=(i+k)/12.; vec3 q=p+s*(.03-p.z*.002+lu*f*f); if(q.z>-.05) break; vec4 c=pro*vec4(q,1.); vec2 v=c.xy/c.w*.5+.5; if(v.x<0.||v.y<0.||v.x>1.||v.y>1.) break; float g=P(v).z-q.z; if(g>.02-p.z*.003&&g<spesso) return 1.-f*f*f; } return 0.; }
  uniform highp sampler2D lucerne; uniform float notte,soglia; uniform vec3 fuocoP; uniform float fuocoI;
  vec3 lucerna(vec4 l,vec3 w,vec3 N){ vec3 d=l.xyz-w; float q=dot(d,d),k=max(0.,1.-q/${(R * R).toFixed(1)}); vec3 s=vec3(1.,.50,.19)*k*k*max(0.,dot(N,d)/sqrt(q)*.85+.15)/(q+.35)*smoothstep(l.w-.02,l.w+.02,soglia); if(s.r>.004) s*=1.-coperta(w,d/sqrt(q),sqrt(q),3.,.5); return s; }
  vec3 luciNotte(vec3 w,vec3 N){ vec3 s=vec3(0.); ivec2 c=ivec2(floor((w.xz-vec2(${X0}.,${Z0}.))/${PASSO.toFixed(2)})); if(c.x>=0&&c.y>=0&&c.x<${NX}&&c.y<${NZ}) s=(lucerna(texelFetch(lucerne,c,0),w,N)+lucerna(texelFetch(lucerne,c+ivec2(0,${NZ}),0),w,N))*1.2;
    vec3 d=fuocoP-w; float q=dot(d,d); if(q<2500.&&!(w.x<13.45&&abs(w.z)<5.4&&w.y>1.)) { float r=sqrt(q); vec3 f=vec3(1.,.42,.12)*fuocoI*pow(1.-q/2500.,2.)*max(0.,dot(N,d)/r*.9+.1)/(q+30.); if(f.r>.004) f*=1.-.9*coperta(w,d/r,r,min(7.,r-5.5),.7); s+=f; } return s*notte; }`;
