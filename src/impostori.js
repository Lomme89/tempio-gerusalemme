// Impostor ottaedrici con profondità: di ogni pianta, oggetto e persona 64 vedute prese da mezza sfera con i materiali veri (tools/cuoci.js).
// Ogni veduta conserva colore, sagoma, normale, profondità, rugosità e a quale materia appartiene il pixel. Da lontano la copia è un quadro di due triangoli:
// per ogni pixel lo sguardo cerca nelle tre vedute più vicine il punto dove tocca davvero l'oggetto, e quel punto riceve luce, ombra e profondità.
import * as THREE from 'three';
import { attraversa, TRASPARENZE } from './invecchia.js';
export const LATO = 8, CUOCI = new URLSearchParams(globalThis.location?.search ?? '').has('cuoci');
/** Direzione della veduta (i, j): stessa formula nello shader. */
export function direzione(i, j, n = LATO) { const ex = i / (n - 1) * 2 - 1, ey = j / (n - 1) * 2 - 1, x = (ex + ey) / 2, z = (ex - ey) / 2; return new THREE.Vector3(x, 1 - Math.abs(x) - Math.abs(z), z).normalize(); }
export const base = d => { const x = Math.abs(d.y) > .999 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(d).normalize(); return [x, d.clone().cross(x)]; };
/** Ciò che la cottura deve fotografare: nome -> { tipo, parti: [[geometria, materiale, materia]] }. Materia: 1 tunica, 2 manto, 3 pelle, 4 foglia. */
export const daCuocere = new Map(); export const iscrivi = (tipo, nome, parti) => { if (CUOCI) daCuocere.set(nome, { tipo, parti }); };

// In spazio della sfera che racchiude l'oggetto (centro 0, raggio 1): Q punto del quadro, O occhio (o direzione, se la veduta è parallela)
const testaV = `uniform vec4 sfera; varying vec3 vQ, vO, vPeso; varying vec2 vCella; varying float vTri; varying mat3 vMV; varying vec3 vCentro;
#ifdef LONTANO
  varying vec2 vUvL;
#endif`;
const corpoV = `{ mat3 mI = mat3( instanceMatrix ); vec3 q2 = vec3( dot( mI[ 0 ], mI[ 0 ] ), dot( mI[ 1 ], mI[ 1 ] ), dot( mI[ 2 ], mI[ 2 ] ) );
  bool pari = projectionMatrix[ 2 ][ 3 ] == 0.; vec3 cI = ( instanceMatrix * vec4( sfera.xyz, 1. ) ).xyz, dW = pari ? vec3( viewMatrix[ 0 ][ 2 ], viewMatrix[ 1 ][ 2 ], viewMatrix[ 2 ][ 2 ] ) : - ( transpose( mat3( viewMatrix ) ) * viewMatrix[ 3 ].xyz ) - cI;
  vec3 oL = ( transpose( mI ) * dW ) / q2, dL = normalize( oL ); vO = pari ? dL * 1e4 : oL / sfera.w;
  vec3 qx = normalize( cross( vec3( 0., 1., 0. ), dL + vec3( 1e-4, 0., 0. ) ) ), qy = cross( dL, qx ); vQ = ( qx * position.x + qy * position.y ) * 1.02; transformed = sfera.xyz + vQ * sfera.w;
  dL.y = max( dL.y, .02 ); dL /= abs( dL.x ) + dL.y + abs( dL.z ); vec2 g = ( vec2( dL.x + dL.z, dL.x - dL.z ) * .5 + .5 ) * ${LATO - 1}., gr; vCella = min( floor( g ), ${LATO - 2}. ); gr = g - vCella;
  vTri = gr.x + gr.y < 1. ? 0. : 1.; vPeso = vTri < .5 ? vec3( 1. - gr.x - gr.y, gr.x, gr.y ) : vec3( gr.x + gr.y - 1., 1. - gr.y, 1. - gr.x );
  vMV = mat3( viewMatrix ) * mI * sfera.w; vCentro = ( viewMatrix * vec4( cI, 1. ) ).xyz;
  #ifdef LONTANO
    vec2 cL = vCella + ( vPeso.x > max( vPeso.y, vPeso.z ) ? vec2( vTri ) : vPeso.y > vPeso.z ? vec2( 1., 0. ) : vec2( 0., 1. ) ), eL = cL / ${LATO - 1}. * 2. - 1., pL = vec2( eL.x + eL.y, eL.x - eL.y ) * .5; vec3 nL = normalize( vec3( pL.x, 1. - abs( pL.x ) - abs( pL.y ), pL.y ) ), xL = abs( nL.y ) > .999 ? vec3( 1., 0., 0. ) : normalize( cross( vec3( 0., 1., 0. ), nL ) ), yL = cross( nL, xL );
    vUvL = ( cL + .5 + clamp( position.xy, - .98, .98 ) * .5 ) / ${LATO}.; vQ = ( xL * position.x + yL * position.y ); transformed = sfera.xyz + ( qx * position.x + qy * position.y ) * sfera.w;
  #endif
  }`;
const testaF = `uniform mediump sampler2DArray vedute, forme, materie; uniform float strato; uniform mat4 projectionMatrix; varying vec3 vQ, vO, vPeso; varying vec2 vCella; varying float vTri; varying mat3 vMV; varying vec3 vCentro;
  vec4 iC, iF, iM; vec3 iV; // colore e sagoma, normale, materie, punto toccato (spazio della camera)
  vec3 dirG( vec2 g ) { vec2 e = g / ${LATO - 1}. * 2. - 1., p = vec2( e.x + e.y, e.x - e.y ) * .5; return normalize( vec3( p.x, 1. - abs( p.x ) - abs( p.y ), p.y ) ); }
  void veduta( vec2 g, vec3 r, float peso, inout float tot, inout float tt ) {
    vec3 d = dirG( g ), x = abs( d.y ) > .999 ? vec3( 1., 0., 0. ) : normalize( cross( vec3( 0., 1., 0. ), d ) ), y = cross( d, x ); float rd = min( dot( r, d ), - .2 ), qd = dot( vQ, d );
    vec2 k = vec2( dot( r, x ), dot( r, y ) ) / rd * .5, u0 = vec2( dot( vQ, x ), dot( vQ, y ) ) * .5 + .5 - k * qd, gx = dFdx( u0 ) / ${LATO}., gy = dFdy( u0 ) / ${LATO}.; if ( peso < .004 ) return;
    #define UV( h ) vec3( ( g + clamp( u0 + k * ( h ), .01, .99 ) ) / ${LATO}., strato )
    float h = 0.; for ( int i = 0; i < PASSI; i ++ ) h = textureGrad( forme, UV( h ), gx, gy ).a * 2. - 1.;
    vec3 u = UV( h ); vec4 c = textureGrad( vedute, u, gx, gy ), f = textureGrad( forme, u, gx, gy ); peso *= 1. - .92 * smoothstep( .06, .30, abs( f.a * 2. - 1. - h ) ); // se il raggio non si è posato, questa veduta sa poco di quel punto
    tot += peso; float p = peso * max( c.a, 1e-3 ); iC += vec4( c.rgb * p, peso * c.a ); iF += vec4( f.rgb * p, p ); tt += ( h - qd ) / rd * p;
    #ifndef DEPTH_PACKING
      iM += textureGrad( materie, u, gx, gy ) * p;
    #endif
  }
  #ifdef LONTANO
  varying vec2 vUvL;
  void impostore() { iC = texture( vedute, vec3( vUvL, strato ) ); if ( iC.a < SOGLIA ) discard; iF = texture( forme, vec3( vUvL, strato ) ); iM = vec4( .8, .85, 1., 1. ); iV = vCentro + vMV * vQ; }
  #else
  void impostore() {
    vec3 r = normalize( vQ - vO ); vec2 s = vec2( vTri ); float tot = 0., tt = 0.; iC = iF = iM = vec4( 0. );
    veduta( vCella + s, r, vPeso.x, tot, tt ); veduta( vCella + vec2( 1., 0. ), r, vPeso.y, tot, tt ); veduta( vCella + vec2( 0., 1. ), r, vPeso.z, tot, tt );
    float p = max( iF.a, 1e-5 ); iC = vec4( iC.rgb / p, iC.a / max( tot, 1e-5 ) ); iF /= p; iM /= p; if ( iC.a < SOGLIA ) discard;
    iV = vCentro + vMV * ( vQ + r * ( tt / p ) ); vec4 c = projectionMatrix * vec4( iV, 1. ); gl_FragDepth = clamp( c.z / c.w * .5 + .5, 0., 1. );
  }
  #endif`;
const PARTE = { piante: { SOGLIA: '.36', PASSI: 2, SCOSTA: '.35' }, arredi: { SOGLIA: '.42', PASSI: 2, SCOSTA: '.08' }, animali: { SOGLIA: '.42', PASSI: 2, SCOSTA: '.08' }, persone: { SOGLIA: '.42', PASSI: 2, SCOSTA: '.20' } };
export const quadro = new THREE.PlaneGeometry(2, 2);
/** Materiali di un modello: [visibile, profondità per le ombre], o null se non è stato fotografato. */
export function materiali(atl, n, lontano = false) {
  const v = atl?.sfere[n]; if (!v) return null; const { tipo, strato, sfera } = v, A = atl[tipo], P = tipo === 'persone', F = tipo === 'piante', un = { vedute: { value: A.vedute }, forme: { value: A.forme }, materie: { value: A.materie }, strato: { value: strato }, sfera: { value: new THREE.Vector4(...sfera) } };
  const m = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: F ? .55 : 1, shadowSide: THREE.DoubleSide, name: 'impostor' }), d = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); Object.assign(m.defines, PARTE[tipo], { IMPOSTORE: '' }, F ? { SENZA_SALE: '' } : {}); d.defines = { ...PARTE[tipo] }; if (lontano) m.defines.LONTANO = d.defines.LONTANO = '';
  m.onBeforeCompile = s => { Object.assign(s.uniforms, un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + testaV + (P ? '\nattribute vec3 manto; attribute float incarnato; varying vec4 vTinte;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + corpoV + (P ? 'vTinte = vec4( manto, incarnato );' : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + testaF + (P ? '\nvarying vec4 vTinte;' : ''))
      .replace('#include <map_fragment>', `impostore(); vec3 vC = diffuseColor.rgb; diffuseColor.rgb = iC.rgb;
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
          { vec4 sW = vec4( transpose( mat3( viewMatrix ) ) * ( iV - vCentro - vMV * vQ ), 0. ); for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) spostaO[ i ] = directionalShadowMatrix[ i ] * sW; }
        #endif`)
      .replace('#include <color_fragment>', `#ifdef USE_COLOR
          vec3 tC = vColor.rgb;
        #else
          vec3 tC = vec3( 1. );
        #endif
        ${P ? 'diffuseColor.rgb *= mix( vec3( 1. ), tC, iM.r ) * mix( vec3( 1. ), vTinte.rgb, iM.g ) * mix( 1., vTinte.a, iM.b );' : 'diffuseColor.rgb *= mix( vec3( 1. ), tC, iM.b );'}`)
      .replace('#include <roughnessmap_fragment>', P ? 'float roughnessFactor = .9;' : 'float roughnessFactor = clamp( iM.r, .05, 1. );')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vMV * ( ( iF.xyz * 2. - 1. ) / vec3( dot( vMV[ 0 ], vMV[ 0 ] ), dot( vMV[ 1 ], vMV[ 1 ] ), dot( vMV[ 2 ], vMV[ 2 ] ) ) ) ), nonPerturbedNormal = normal;')
      .replace('#include <aomap_fragment>', P ? '' : 'reflectedLight.indirectDiffuse *= iM.g;')
      .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>' + (F && TRASPARENZE ? attraversa(.55, .4, [1.2, 1.15, .5]).replace('* RECIPROCAL_PI;', '* RECIPROCAL_PI * iM.b;') : '')); };
  m.customProgramCacheKey = () => 'impostor' + tipo + lontano;
  d.onBeforeCompile = s => { Object.assign(s.uniforms, un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + testaV).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + corpoV); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + testaF).replace('#include <map_fragment>', 'impostore();'); };
  d.customProgramCacheKey = () => 'impostorP' + tipo + lontano; return [m, d];
}
/** Parte da dare a una Schiera come grado più lontano, o null. */
/** lontano: una veduta sola e una lettura invece di dodici, senza ricerca del punto toccato: oltre qualche centinaio di metri non si distingue. */
export function parte(atl, n, o = {}, lontano = false) { const m = materiali(atl, n, lontano); return m && [[quadro, m[0], { nome: n + '_i', profondita: m[1], ...o }]]; }
let attesa; export const atlanti = () => attesa; export const preparaAtlanti = k => (attesa = carica(k));
async function carica(k) {
  const b = import.meta.env.BASE_URL + 'impostori/', out = { sfere: {} }; out.foglie = await k.loadAsync(import.meta.env.BASE_URL + 'modelli/piante/foglie.ktx2'); out.foglie.anisotropy = 4; if (CUOCI) return out; Object.assign(out, await fetch(b + 'sfere.json').then(r => r.json()));
  await Promise.all(['piante', 'arredi', 'animali', 'persone'].map(async t => { const [vedute, forme, materie] = await Promise.all(['vedute', 'forme', 'materie'].map(x => k.loadAsync(`${b}${t}_${x}.ktx2`))); for (const x of [vedute, forme, materie]) x.onUpdate = () => { x.onUpdate = null; for (const m of x.mipmaps) m.data = null; }; // una volta sulla scheda, in memoria non servono
    out[t] = { vedute, forme, materie }; })); return out;
}
