// La casa dentro: dieci candelabri che fanno luce e ombra, e riflessi che rispettano la forma della sala.
import * as THREE from 'three';
import { CUBITO as C } from './geo.js';
import { PODIO as F } from './tempio.js';
const SC = THREE.ShaderChunk, sost = (k, a, b) => { if (!SC[k].includes(a)) throw new Error(`shader ${k}: manca "${a.slice(0, 40)}"`); SC[k] = SC[k].replace(a, b); };
const R = [14, 27], N = 11, COL = 4, RIGHE = 3, LATO = 256; // undici luci: dieci candelabri e il chiarore del Santissimo
const f = v => v.toFixed(4), v3 = (...a) => `vec3( ${a.map(v => f(v * C)).join(', ')} )`;
const SANTO = [[-9.5, F + .12, -10], [30, F + 30, 10], [10, F + 9, 0]], DEBIR = [[-30, F + .12, -10], [-10.5, F + 20, 10], [-15, F + 8, 0]];
export const CENTRI = [SANTO[2], DEBIR[2]].map(p => new THREE.Vector3(...p).multiplyScalar(C));
const un = { fiPos: { value: Array.from({ length: N }, () => new THREE.Vector3()) }, fiInt: { value: new Array(N).fill(0) }, fiVis: { value: null }, debirMap: { value: null } };
const oct = `vec2 ottaedro( vec3 d ) { d /= abs( d.x ) + abs( d.y ) + abs( d.z ); vec2 q = d.y >= 0. ? d.xz : ( 1. - abs( d.zx ) ) * vec2( d.x >= 0. ? 1. : -1., d.z >= 0. ? 1. : -1. ); return q * .5 + .5; }`;

sost('lights_pars_begin', 'uniform bool receiveShadow;', `uniform bool receiveShadow;
#ifdef FIAMME
  uniform vec3 fiPos[ ${N} ]; uniform float fiInt[ ${N} ]; uniform sampler2D fiVis; ${oct}
  float fiLuce( int i, vec3 P, vec3 L, float d ) { // ombra a varianza, ammorbidita: la sorgente è larga sette fiamme
    vec2 q = clamp( ottaedro( - L / d ), vec2( ${f(1.5 / LATO)} ), vec2( ${f(1 - 1.5 / LATO)} ) ), o = vec2( float( i % ${COL} ), float( i / ${COL} ) ); vec2 m = texture2D( fiVis, ( o + q ) / vec2( ${COL}., ${RIGHE}. ) ).rg;
    float e = d - .05 - m.x; if ( e <= 0. ) return 1.; float s = max( m.y - m.x * m.x, .0006 + d * d * .0004 ); return clamp( ( s / ( s + e * e ) - .25 ) / .75, 0., 1. ); }
#endif`);
sost('lights_fragment_begin', 'IncidentLight directLight;', `IncidentLight directLight;
#if defined( FIAMME ) && defined( RE_Direct )
  { vec3 Pm = ( vec4( - vViewPosition, 0. ) * viewMatrix ).xyz + cameraPosition;
    if ( all( greaterThan( Pm, ${v3(-30.6, F - .5, -10.6)} ) ) && all( lessThan( Pm, ${v3(31.5, F + 30.5, 10.6)} ) ) ) for ( int i = 0; i < ${N}; i ++ ) {
      vec3 L = fiPos[ i ] - Pm; float d = length( L ); directLight.direction = normalize( ( viewMatrix * vec4( L, 0. ) ).xyz ); if ( dot( directLight.direction, geometryNormal ) <= 0. ) continue;
      directLight.color = vec3( 1., .62, .30 ) * fiInt[ i ] / ( d * d + .25 ) * fiLuce( i, Pm, L, d ); directLight.visible = true;
      RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); } }
#endif`);
// Il riflesso parte dal punto della parete e colpisce la parete di fronte: la sala è davvero una scatola
sost('envmap_physical_pars_fragment', 'vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );', `
  #ifdef SALA
    vec3 Ps = ( vec4( - vViewPosition, 0. ) * viewMatrix ).xyz + cameraPosition; bool debir = Ps.x < ${f(-10 * C)};
    vec3 b0 = debir ? ${v3(...DEBIR[0])} : ${v3(...SANTO[0])}, b1 = debir ? ${v3(...DEBIR[1])} : ${v3(...SANTO[1])}, ce = debir ? ${v3(...DEBIR[2])} : ${v3(...SANTO[2])};
    Ps = clamp( Ps, b0 + .01, b1 - .01 ); vec3 rd = reflectVec + vec3( equal( reflectVec, vec3( 0. ) ) ) * 1e-4, tt = max( ( b0 - Ps ) / rd, ( b1 - Ps ) / rd ); reflectVec = normalize( Ps + reflectVec * min( tt.x, min( tt.y, tt.z ) ) - ce );
    vec4 envMapColor = ( debir ? textureLod( debirMap, envMapRotation * reflectVec, roughnessToMip( roughness ) ) : textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) ) );
  #else
    vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
  #endif`);
sost('envmap_physical_pars_fragment', '#ifdef USE_ENVMAP', '#ifdef USE_ENVMAP\n#ifdef SALA\nuniform samplerCube debirMap;\n#endif');

// Dentro le pieghe del rilievo il riflesso si spegne: lì vedrebbe l'interno della parete
sost('lights_fragment_maps', 'radiance += iblRadiance;', `
  #ifdef SALA
    { float o = clamp( 1. + 1.4 * dot( reflect( - geometryViewDir, geometryNormal ), normalize( vNormal ) * ( gl_FrontFacing ? 1. : - 1. ) ), 0., 1. ); iblRadiance *= o * o; }
  #endif
  radiance += iblRadiance;`);

const fatti = new Set();
function equipaggia(m, ...chi) {
  m.defines = { ...m.defines }; for (const k of chi) m.defines[k] = ''; m.needsUpdate = true;
  if (fatti.has(m)) return; fatti.add(m); const prima = m.onBeforeCompile, chiave = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { prima.call(m, s, r); Object.assign(s.uniforms, un); };
  m.customProgramCacheKey = () => chiave + '|sala'; // la chiave va letta prima: quella predefinita è il testo di onBeforeCompile, qui uguale per tutti
}
/** Accende i candelabri e fotografa una volta per tutte ciò che ognuno vede. */
export function creaFiamme(renderer, scena, tempio) {
  const posti = tempio.lampade.map(([x, z]) => [x, F + .12 + 4.1, z]); posti.push([-17, F + 7.5, 0]); posti.forEach((p, i) => { un.fiPos.value[i].set(...p).multiplyScalar(C); un.fiInt.value[i] = R[+(i === 10)]; });
  const cu = new THREE.WebGLCubeRenderTarget(LATO, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, generateMipmaps: false, minFilter: THREE.LinearFilter }), cam = new THREE.CubeCamera(.16, 40, cu), opz = { type: THREE.HalfFloatType, depthBuffer: false }, A = [0, 1].map(() => new THREE.WebGLRenderTarget(COL * LATO, RIGHE * LATO, opz));
  const dist = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec3 q; void main(){\n#include <begin_vertex>\nvec4 p=vec4(transformed,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p; q=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: 'varying vec3 q; void main(){ float d=distance(q,cameraPosition); gl_FragColor=vec4(d,d*d,0.,1.); }' });
  const sc = new THREE.Scene(), oc = new THREE.Camera(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; sc.add(q);
  const vq = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', copia = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: cu.texture } }, vertexShader: vq, fragmentShader: 'varying vec2 u; uniform samplerCube t; void main(){ vec2 p=u*2.-1.; vec3 d=vec3(p.x,1.-abs(p.x)-abs(p.y),p.y); if(d.y<0.) d.xz=(1.-abs(d.zx))*vec2(d.x>=0.?1.:-1.,d.z>=0.?1.:-1.); gl_FragColor=textureCube(t,normalize(d)); }' });
  const sfoca = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: vq, fragmentShader: `varying vec2 u; uniform sampler2D t; uniform vec2 d; void main(){ vec2 g=vec2(${COL}.,${RIGHE}.),o=floor(u*g),a=(o+${f(.5 / LATO)})/g,b=(o+1.-${f(.5 / LATO)})/g; vec4 s=vec4(0.); float w=0.; for(int i=-4;i<=4;i++){ float k=exp(-float(i*i)/7.); s+=texture2D(t,clamp(u+d*float(i),a,b))*k; w+=k; } gl_FragColor=s/w; }` });
  const visti = scena.children.map(o => o.visible); scena.children.forEach(o => { o.visible = o === tempio.gruppo; }); tempio.fiamme.visible = false; const om = scena.overrideMaterial, sf = scena.background, col = renderer.getClearColor(new THREE.Color()).clone(), al = renderer.getClearAlpha(), rt = renderer.getRenderTarget(), au = renderer.shadowMap.needsUpdate, ac = renderer.autoClear;
  scena.overrideMaterial = dist; scena.background = null; renderer.setClearColor(new THREE.Color(60, 3600, 0), 1); renderer.autoClear = true; renderer.shadowMap.needsUpdate = false;
  posti.forEach((_, i) => { cam.position.copy(un.fiPos.value[i]); cam.update(renderer, scena); q.material = copia; A[0].viewport.set(i % COL * LATO, Math.floor(i / COL) * LATO, LATO, LATO); renderer.autoClear = false; renderer.setRenderTarget(A[0]); renderer.render(sc, oc); renderer.autoClear = true; });
  scena.overrideMaterial = om; scena.background = sf; renderer.setClearColor(col, al); scena.children.forEach((o, i) => { o.visible = visti[i]; }); tempio.fiamme.visible = true;
  A[0].viewport.set(0, 0, COL * LATO, RIGHE * LATO); q.material = sfoca; for (const [a, b, x, y] of [[0, 1, 1 / (COL * LATO), 0], [1, 0, 0, 1 / (RIGHE * LATO)]]) { sfoca.uniforms.t.value = A[a].texture; sfoca.uniforms.d.value.set(x, y); renderer.setRenderTarget(A[b]); renderer.render(sc, oc); }
  un.fiVis.value = A[0].texture; renderer.setRenderTarget(rt); renderer.shadowMap.needsUpdate = au; renderer.autoClear = ac; cu.dispose(); A[1].dispose();
  tempio.gruppo.remove(tempio.luci); tempio.gruppo.traverse(o => { if (o.isMesh) for (const m of [o.material].flat()) if (m.isMeshStandardMaterial) equipaggia(m, 'FIAMME'); });
  return { atlante: A[0], un, tremola(t) { for (let i = 0; i < 10; i++) un.fiInt.value[i] = R[0] * (1 + .05 * Math.sin(t * 9.1 + i * 2.4) * Math.sin(t * 5.3 + i) + .03 * Math.sin(t * 17 + i * 4.1)); } };
}
export function riflettiSala(materiali, santo, debir) { un.debirMap.value = debir; for (const m of materiali) { m.envMap = santo; equipaggia(m, 'SALA'); } }
