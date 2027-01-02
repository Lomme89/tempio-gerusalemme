// Persone: sacerdoti nel cortile interno, gente comune nel grande cortile e per le vie.
// Diciotto figure (tools/blender/persone.py), ognuna in due versioni: da vicino volto variabile, SSS e ciocche; da lontano ridotta.
import { CORTE } from './reggia-pianta.js';
import { gunzipSync } from 'three/examples/jsm/libs/fflate.module.js';
import { LEGGERO } from './mezzo.js';
import * as THREE from 'three';
import { carica } from './modelli.js';
import { Schiera, prepara, rifai } from './schiera.js';
import { texturaViva } from './flusso.js';
import { pelle } from './pelle.js';
import { M } from './materiali.js';
import { atlanti, parte, iscrivi } from './impostori.js';
import { quota } from './terreno.js';
import { canale, vasche, distVasca, SITI } from './pianta.js';
import { suoloTempio, istanze } from './tempio.js';
import { CUBITO as C, GRANDE_CORTILE as G, Y_GRANDE_CORTILE as YG } from './geo.js';
const VICINO = LEGGERO ? 7 : 10, MAXV = 3, base = import.meta.env.BASE_URL + 'modelli/persone/', SEDILE = .43, SEDUTI = ['seduto', 'vasaio', 'mercante'];
/** Chi lavora ha corpo e volto di un'altra figura: le ciocche sono le stesse, la pelle no (il suo atlante tiene solo le parti scoperte). Sono pochi: niente impostor, la versione media arriva a 150 m. */
const VOLTO = { macinatrice: 'donna_b', tessitrice: 'donna_a', vasaio: 'seduto', mercante: 'anziano', pastore: 'uomo_b', guardia: 'uomo_c' };
let seme = 77; const rnd = () => (seme = (seme * 16807) % 2147483647) / 2147483647, scegli = l => l[Math.floor(rnd() * l.length)];
const LANA = [0xa8906c, 0x8c5a40, 0x6b7180, 0xb9a27a, 0x7a6a4a, 0x9a4f3c, 0xc9b999, 0x5f6b58, 0x7d4a45, 0x54606e, 0xb58a52], LINO = [0xd9cdb4, 0xcdbd9c, 0xe0d6c2, 0xbfae8c, 0xb8a27c, 0xa99a80], RIGHE = [0x5a2f26, 0x2f3d5c, 0x3e3226, 0xe6dcc6, 0x6a5a2c, 0x43523f];
// Stoffa: trama tessuta, righe diverse per persona, peluria che schiarisce i bordi
/** Turbanti, fasce, sacchi: filo grosso di lino o lana, dallo spazio del modello (niente UV). */
function trama(m) { if (m.userData.trama) return; m.userData.trama = true; m.customProgramCacheKey = () => 'cose-trama';
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ, vNq;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position; vNq = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vQ, vNq; float cQ( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); } float rQ( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f *= f * ( 3. - 2. * f ); return mix( mix( cQ( i ), cQ( i + vec2( 1, 0 ) ), f.x ), mix( cQ( i + vec2( 0, 1 ) ), cQ( i + vec2( 1 ) ), f.x ), f.y ); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 a = abs( vNq ); vec2 q = a.z > a.x && a.z > a.y ? vQ.xy : a.x > a.y ? vQ.zy : vQ.xz; vec2 t = q * 560.; float v = 1. - smoothstep( .15, .5, max( fwidth( t.x ), fwidth( t.y ) ) ), k = mod( floor( t.x ) + floor( t.y ), 2. ); vec2 f = fract( t ) - .5; float tr = k > .5 ? 1. - 4. * f.x * f.x : 1. - 4. * f.y * f.y;
diffuseColor.rgb *= mix( 1., .70 + .42 * tr, v ) * ( .84 + .16 * ( rQ( vec2( q.x * 800., q.y * 16. ) ) + rQ( vec2( q.x * 16., q.y * 800. ) ) ) ) * ( .88 + .2 * rQ( q * 26. ) ); }` ); }; }
function stoffa() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, side: THREE.DoubleSide, name: 'stoffa' });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 riga; attribute vec3 lembo; varying vec3 vLembo; varying vec4 vRiga; varying vec2 vMetri;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRiga = riga; vLembo = lembo; vMetri = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vRiga; varying vec3 vLembo; varying vec2 vMetri; float tramaS;
float cas( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float rum( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f *= f * ( 3. - 2. * f ); return mix( mix( cas( i ), cas( i + vec2( 1, 0 ) ), f.x ), mix( cas( i + vec2( 0, 1 ) ), cas( i + vec2( 1 ) ), f.x ), f.y ); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float w = fwidth( vMetri.x ); if ( vRiga.w > 0. ) { float x = vMetri.x * vRiga.w, k = fract( x ), l = w * vRiga.w + .012, b = smoothstep( .10 - l, .10 + l, k ) - smoothstep( .27 - l, .27 + l, k ) + .8 * ( smoothstep( .36 - l, .36 + l, k ) - smoothstep( .40 - l, .40 + l, k ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vRiga.rgb, clamp( b, 0., 1. ) * .85 ); }
if ( vLembo.z > 0. ) { // orlo: frangia chiara e, sopra, il cordoncino blu (Nu 15:38); sul velo due righe tessute
  vec2 q = vec2( vLembo.x - vMetri.x, vLembo.y - abs( vMetri.y ) ); if ( vLembo.z < 1.5 ) q.x = min( q.x, vMetri.x ); float o = min( q.x, q.y ), e = fwidth( o ) * .7 + 5e-4, lungo = q.x < q.y ? vMetri.y : vMetri.x;
  #define FASCIA( a, b ) ( smoothstep( a - e, a + e, o ) - smoothstep( b - e, b + e, o ) )
  if ( vLembo.z < 1.5 ) { diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .030, .070, .27 ), FASCIA( .034, .042 ) * .95 ); float fr = 1. - smoothstep( .028 - e, .028 + e, o ), nf = fwidth( lungo ) * 140.; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .60, .54, .42 ) * mix( .55 + .6 * abs( fract( lungo * 140. ) - .5 ) * 2., .85, smoothstep( .3, .8, nf ) ), fr ); }
  else { float b = FASCIA( .045, .057 ) + FASCIA( .068, .073 ) + FASCIA( .029, .034 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .22, .055, .045 ), clamp( b, 0., 1. ) * .85 ); }
}
vec2 t = vMetri * 620.; float v = 1. - smoothstep( .15, .5, max( fwidth( t.x ), fwidth( t.y ) ) ); vec2 c = floor( t ); float su = mod( c.x + c.y, 2. ); vec2 f = fract( t ) - .5; tramaS = ( su > .5 ? 1. - 4. * f.x * f.x : 1. - 4. * f.y * f.y ) * v;
float fili = rum( vec2( vMetri.x * 900., vMetri.y * 14. ) ) + rum( vec2( vMetri.x * 14., vMetri.y * 900. ) ); diffuseColor.rgb *= ( .88 + .12 * fili ) * mix( 1., .72 + .36 * tramaS, v ) * ( .90 + .16 * rum( vMetri * 7. ) ); }`)
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * ( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse ) * .35 * pow( 1. - saturate( dot( normal, normalize( vViewPosition ) ) ), 3. );\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'stoffa'; return m;
}
// Peli: in movimento ritaglio a soglia; a camera ferma soglia casuale per fotogramma, che accumulata dà una vera trasparenza
const seme01 = { value: 0 };
// Capelli: modello di Karis (Unreal, SIGGRAPH 2016) dopo Marschner. Tre strade della luce in ogni capello: riflessa (R, bianca), che lo attraversa (TT,
// accende i bordi in controluce), riflessa dentro (TRT, del colore del capello), più la luce che rimbalza da un capello all'altro.
const LOBI = /* glsl */`vec3 lungo, falsa; float dentro, fili; varying vec3 vLungo;
float gaussP( float b, float x ) { return exp( - .5 * x * x / ( b * b ) ) / ( 2.5066283 * b ); }
float fresnelP( float c ) { float q = 1. - saturate( c ), q2 = q * q; return .0465 + .9535 * q2 * q2 * q; }
vec3 capello( vec3 T, vec3 V, vec3 L, vec3 C, float ombra ) {
  float vl = dot( V, L ), sl = clamp( dot( T, L ), - 1., 1. ), sv = clamp( dot( T, V ), - 1., 1. ), cd = max( cos( .5 * abs( asin( sv ) - asin( sl ) ) ), .05 );
  vec3 Lp = L - sl * T, Vp = V - sv * T; float cf = dot( Lp, Vp ) * inversesqrt( dot( Lp, Lp ) * dot( Vp, Vp ) + 1e-4 ), cm = sqrt( saturate( .5 + .5 * cf ) );
  const float B = .16, S = .035; float sf = fili * .07; vec3 r;
  float sa = - 2. * S; r = vec3( gaussP( B * 1.4142 * max( cm, .25 ), sl + sv - ( 2. * sa * ( cos( sa ) * cm * sqrt( 1. - sv * sv ) + sin( sa ) * sv ) ) + sf ) * .25 * cm * fresnelP( sqrt( saturate( .5 + .5 * vl ) ) ) * .5 * ( 1. + .7 * fili ) ); // dimezzata: qui le ciocche non si fanno ombra fra loro come capelli veri
  float n1 = 1.19 / cd + .36 * cd, a = 1. / n1, h = cm * ( 1. + a * ( .6 - .8 * cf ) ), f = fresnelP( cd * sqrt( saturate( 1. - h * h ) ) );
  r += gaussP( B * .5, sl + sv - S ) * exp( - 3.65 * cf - 3.98 ) * ( 1. - f ) * ( 1. - f ) * pow( C, vec3( .5 * sqrt( max( 1. - h * h * a * a, 0. ) ) / cd ) ) * ombra;
  f = fresnelP( cd * .5 );
  r += gaussP( B * 2., sl + sv - 4. * S + sf * 1.6 ) * exp( 17. * cf - 16.78 ) * ( 1. - f ) * ( 1. - f ) * f * pow( C, vec3( .8 / cd ) );
  float giro = mix( saturate( ( dot( falsa, L ) + 1. ) * .25 ), 1. - abs( sl ), .33 ); // rimbalzi fra capelli: lambert avvolto, che nel folto prende colore
  return r + mix( C, sqrt( C ), .16 ) * RECIPROCAL_PI * giro * 1.1 * pow( C / max( dot( C, vec3( .3, .59, .11 ) ), 1e-3 ), vec3( 1. - ombra ) );
}
void RE_Direct_Pelo( const in IncidentLight luce, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in PhysicalMaterial material, inout ReflectedLight o ) {
  vec3 C = clamp( material.diffuseContribution, vec3( .004 ), vec3( .95 ) ), s = capello( lungo, gv, luce.direction, C, dentro ) * luce.color * mix( .35, 1., dentro ) * smoothstep( - .75, .15, dot( gn, luce.direction ) + .35 * saturate( - dot( gv, luce.direction ) ) );
  o.directDiffuse += min( s, luce.color );
}
#undef RE_Direct
#define RE_Direct RE_Direct_Pelo
`;
/** Direzione dei capelli in ogni punto (dove cresce la v della mappatura), mediata fra i triangoli: ricavata per pixel era sfaccettata. */
function versi(geo) {
  const P = geo.attributes.position, U = geo.attributes.uv, I = geo.index, t = new Float32Array(P.count * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = I ? I.count : P.count;
  for (let i = 0; i < n; i += 3) { const [q, r, s] = [0, 1, 2].map(k => I ? I.getX(i + k) : i + k), u1 = U.getX(r) - U.getX(q), v1 = U.getY(r) - U.getY(q), u2 = U.getX(s) - U.getX(q), v2 = U.getY(s) - U.getY(q), d = u1 * v2 - u2 * v1; if (Math.abs(d) < 1e-12) continue;
    a.fromBufferAttribute(P, q); b.fromBufferAttribute(P, r).sub(a); c.fromBufferAttribute(P, s).sub(a); c.multiplyScalar(u1).addScaledVector(b, -u2).multiplyScalar(Math.sign(d)); if (c.lengthSq() < 1e-20) continue; c.normalize(); for (const k of [q, r, s]) { t[k * 3] += c.x; t[k * 3 + 1] += c.y; t[k * 3 + 2] += c.z; } }
  geo.setAttribute('verso', new THREE.BufferAttribute(t, 3));
}
function peli(map, tinta) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: .38, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .55, envMapIntensity: .5, name: 'pelo' }); m.color.setRGB(...tinta.map(v => v / .38)); // il foglio è grigio, luminosità media .38
  m.onBeforeCompile = s => { s.uniforms.semePelo = seme01; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 verso; varying vec3 vLungo;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvLungo = verso;\n#ifdef USE_INSTANCING\nvLungo = mat3( instanceMatrix ) * vLungo;\n#endif\nvLungo = normalMatrix * vLungo;`); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + LOBI).replace('#include <lights_fragment_begin>', `lungo = normalize( vLungo + vec3( 1e-6 ) ); lungo = normalize( lungo - normal * dot( lungo, normal ) * .5 );
{ float l0 = sqrt( dot( texture2D( map, vMapUv ).rgb, vec3( .3, .59, .11 ) ) ), lm = sqrt( dot( texture2D( map, vMapUv, 4. ).rgb, vec3( .3, .59, .11 ) ) ); fili = clamp( ( l0 - lm ) / max( lm, .05 ), - 1., 1. ); } // ogni capello specchia a un'altezza un po' diversa
dentro = vMapUv.x > .5 && vMapUv.y > .75 ? .5 : saturate( vColor.g * 1.1 ); { vec3 vv = normalize( vViewPosition ); falsa = normalize( mix( normalize( vv - lungo * dot( vv, lungo ) ), normal, .55 ) ); }\n#include <lights_fragment_begin>`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#ifdef USE_ENVMAP
{ // il cielo: un riflesso largo quanto il fascio di capelli, meno dove il folto lo copre
  vec3 C = clamp( material.diffuseContribution, vec3( .004 ), vec3( .95 ) ), env = getIBLRadiance( geometryViewDir, falsa, .5 ); reflectedLight.indirectSpecular = env * ( .012 + .10 * C ) * dentro * dentro * ( 1. + .5 * fili ); reflectedLight.indirectDiffuse *= mix( .45, 1.1, dentro ); }
#endif`).replace('#include <common>', '#include <common>\nuniform float semePelo;').replace('#include <alphatest_fragment>', `float sogliaP = alphaTest; if ( semePelo > 0. ) sogliaP = mix( .04, .96, fract( 52.9829189 * fract( dot( gl_FragCoord.xy + 5.588238 * mod( semePelo, 64. ), vec2( .06711056, .00583715 ) ) ) + semePelo * .61803399 ) );
if ( semePelo > 0. ) { if ( smoothstep( .06, .52, diffuseColor.a ) < sogliaP ) discard; /* corpo della ciocca pieno, sfumate solo le punte: se no la barba è trasparente */ diffuseColor.a = 1.; }
else { // in movimento: bordo largo un punto sui campioni del multicampionamento; le riduzioni della trama assottigliano i capelli, qui si compensa (Golus)
  vec2 tp = vMapUv * vec2( textureSize( map, 0 ) ), dx = dFdx( tp ), dy = dFdy( tp ); float a = diffuseColor.a * ( 1. + max( 0., .5 * log2( max( dot( dx, dx ), dot( dy, dy ) ) ) ) * .25 );
  diffuseColor.a = saturate( ( a - sogliaP ) / max( fwidth( a ), 1e-4 ) + .5 ); if ( diffuseColor.a <= 0. ) discard; }`).replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); /* le normali escono sempre dalla testa: metà delle strisce è specchiata e si illuminava al contrario */ };
  m.customProgramCacheKey = () => 'pelo'; return m;
}
/** Spostamenti in 16 bit (passo 0,03 mm): metà memoria. */
const corto = a => new THREE.BufferAttribute(Int16Array.from(a, v => Math.round(Math.max(-1, Math.min(1, v)) * 32767)), 3, true);
/** Capelli, barba, sopracciglia e ciglia (tools/blender/capelli.py): strisce già sul viso corretto, al posto di quelle del GLB. Rende la tinta; scurisce la pelle dove nascono. */
function pelo(geo, cute, b) {
  b = gunzipSync(new Uint8Array(b)); const d = new DataView(b.buffer, b.byteOffset), [n, ns, ni, np] = [0, 4, 8, 12].map(k => d.getUint32(k, true)), f = k => d.getFloat32(16 + k * 4, true), sc = f(3) / 65535; let o = 44;
  const piani = (T, k, c) => { const a = new T(k * c), B = T.BYTES_PER_ELEMENT; for (let j = 0; j < c; j++) { let v = 0; for (let i = 0; i < k; i++) a[i * c + j] = v += b[o + i] + (B > 1 ? b[o + k + i] << 8 : 0); o += k * B; } return a; }, grezzi = k => b.subarray(o, o += k);
  const P = piani(Uint16Array, n, 3), N = piani(Int8Array, n, 3), U = piani(Uint16Array, n, 2), C = piani(Uint8Array, n, 1), F = grezzi(ns * 2), X = piani(Uint16Array, ni, 1), S = grezzi(np), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), ind = []; let q = 0;
  for (let i = 0; i < n * 3; i++) { pos[i] = f(i % 3) + P[i] * sc; col[i] = C[Math.floor(i / 3)] / 255 * 1.6; }
  for (let i = 0; i < ns; i++) { const r = F[i * 2], c = F[i * 2 + 1]; const py = r === 7 || LEGGERO && r === 5 ? 2 : 1, px = LEGGERO ? c - 1 : 1; for (let y = 0; y < r - 1; y += py) for (let x = 0; x < c - 1; x += px) { const a = q + y * c + x, b = q + Math.min(r - 1, y + py) * c + x; ind.push(a, a + px, b, a + px, b + px, b); } /* una riga sì e una no, solo nelle ciocche corte: quelle raccolte girano attorno alla testa e vi affonderebbero */ q += r * c; } for (const i of X) ind.push(i);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(ind) : new Uint16Array(ind), 1)); geo.computeBoundingSphere();
  const t = [f(4), f(5), f(6)], tn = [.34, .20, .13].map((v, k) => Math.min(.95, Math.max(.10, t[k] * .8 / v))), K = cute.attributes.color, R = new Float32Array(np * 4); for (let i = 0; i < np; i++) { const a = K.getW(i); for (let k = 0; k < 3; k++) R[i * 4 + k] = a < .1 ? K.getComponent(i, k) : 1 - S[i] / 255 * .92 * (1 - tn[k]); R[i * 4 + 3] = a; } cute.setAttribute('color', new THREE.BufferAttribute(R, 4)); return t;
}
/** Il viso corretto prende il posto di quello del GLB */
function correggi(g) { const b = g.morphAttributes.position.base; if (!b) return; const p = g.attributes.position, o = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) for (let k = 0; k < 3; k++) o[i * 3 + k] = p.getComponent(i, k) + b.getComponent(i, k); g.setAttribute('position', new THREE.BufferAttribute(o, 3)); delete g.morphAttributes.position.base; }
// Le variazioni del volto valgono anche per barba e capelli: ogni punto prende quella della pelle più vicina
function segui(pelo, cute) {
  const P = pelo.attributes.position, Q = cute.attributes.position, M = cute.morphAttributes.position, L = .02, G = new Map(), k = (x, y, z) => x * 73856093 ^ y * 19349663 ^ z * 83492791, f = v => Math.floor(v / L); let top = 0; for (let i = 0; i < Q.count; i++) top = Math.max(top, Q.getY(i));
  for (let i = 0; i < Q.count; i++) if (Q.getY(i) > top - .34) { const h = k(f(Q.getX(i)), f(Q.getY(i)), f(Q.getZ(i))); (G.get(h) ?? G.set(h, []).get(h)).push(i); }
  const D = M.map(() => new Float32Array(P.count * 3));
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = f(x), b = f(y), c = f(z); let d = .0009, n = -1; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (let w = -1; w < 2; w++) for (const q of G.get(k(a + u, b + v, c + w)) ?? []) { const e = (Q.getX(q) - x) ** 2 + (Q.getY(q) - y) ** 2 + (Q.getZ(q) - z) ** 2; if (e < d) { d = e; n = q; } }
    if (n >= 0) M.forEach((m, j) => { D[j][i * 3] = m.getX(n); D[j][i * 3 + 1] = m.getY(n); D[j][i * 3 + 2] = m.getZ(n); }); }
  pelo.morphAttributes.position = D.map(corto); pelo.morphTargetsRelative = true;
}
// Il viso non ha un colore solo: fronte più gialla, guance, naso e orecchie più rossi (sangue vicino alla pelle), attorno agli occhi più scuro, mento più freddo.
// In più, in `occhio.x` della pelle: quanto luccica (labbra, naso, fronte)
function tinte(geo, [a, b], avanti, dir) {
  const P = geo.attributes.position, C = geo.attributes.color, N = new Float32Array(P.count * 4), lato = b.clone().sub(a), e = lato.length() / 2, x = lato.normalize(), y = new THREE.Vector3().crossVectors(avanti, x).normalize(), z = new THREE.Vector3().crossVectors(x, y), m = a.clone().lerp(b, .5), v = new THREE.Vector3(), g = (u, w, r) => Math.exp(-(u * u + w * w) / (r * r));
  for (let i = 0; i < P.count; i++) { const t = C.getW(i), c = [C.getX(i), C.getY(i), C.getZ(i)]; if (t > .1) { v.fromBufferAttribute(P, i).sub(m); const X = Math.abs(v.dot(x)) / e, Y = v.dot(y) / e, Z = v.dot(z) / e; if (Math.hypot(X, Y, Z) < 5.5) {
      const f = Z > -1.2 ? 1 : 0, gu = g(X - 1.45, Y + 1.25, .75) * f, na = g(X, Y + 1.35, .5) * (Z > 0 ? 1 : 0), fr = Math.min(1, Math.max(0, (Y - .7) / .7)) * f, oc = g(X - 1, Y + .12, .62) * f, me = Math.min(1, Math.max(0, (-Y - 2.7) / .8)) * f, or = t < .75 ? 1 : 0, ro = Math.min(1, gu + na * 1.1 + or * .9) * .6;
      c[0] *= 1 + .05 * ro + .02 * fr - .03 * oc - .04 * me; c[1] *= 1 - .09 * ro + .01 * fr - .05 * oc; c[2] *= 1 - .10 * ro - .07 * fr - .03 * oc + .03 * me; dir[i * 3] = Math.min(1, g(X / 1.9, (Y + 2.3) / .75, .55) * f + na * .55 + fr * .25); } } N.set([...c, t], i * 4); }
  geo.setAttribute('color', new THREE.BufferAttribute(N, 4));
}
// Espressioni (tools/blender/espressioni.py): si aggiungono alle cinque variazioni dei lineamenti, con le loro normali, così la guancia sollevata prende luce
function espressioni(geo, b) {
  const d = new DataView(b), n = d.getUint32(0, true), ix = new Uint16Array(b, 28, n), q = new Int8Array(b, 28 + (n + n % 2) * 2, n * 18), P = geo.attributes.position, M = geo.morphAttributes.position, I = geo.index, K = P.count, nodo = new Map(), sal = new Uint32Array(K);
  for (let i = 0; i < K; i++) { const k = `${P.getX(i).toFixed(5)},${P.getY(i).toFixed(5)},${P.getZ(i).toFixed(5)}`; sal[i] = nodo.get(k) ?? (nodo.set(k, i), i); } // i vertici doppi delle cuciture contano come uno
  const base = new Float32Array(K * 3); for (let i = 0; i < K; i++) { base[i * 3] = P.getX(i); base[i * 3 + 1] = P.getY(i); base[i * 3 + 2] = P.getZ(i); }
  const tocca = new Uint8Array(K); for (let i = 0; i < n; i++) tocca[sal[ix[i]]] = 1; const tri = []; for (let i = 0; i < I.count; i += 3) { const t = [sal[I.getX(i)], sal[I.getX(i + 1)], sal[I.getX(i + 2)]]; if (tocca[t[0]] || tocca[t[1]] || tocca[t[2]]) tri.push(t); }
  const normali = p => { const o = new Float32Array(K * 3); for (const [a, b, c] of tri) { const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], wx = p[c * 3] - p[a * 3], wy = p[c * 3 + 1] - p[a * 3 + 1], wz = p[c * 3 + 2] - p[a * 3 + 2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; for (const v of [a, b, c]) { o[v * 3] += x; o[v * 3 + 1] += y; o[v * 3 + 2] += z; } } for (let i = 0; i < K * 3; i += 3) { const l = Math.hypot(o[i], o[i + 1], o[i + 2]) || 1; o[i] /= l; o[i + 1] /= l; o[i + 2] /= l; } return o; }, n0 = normali(base), dritto = base.slice(), zero = corto(new Float32Array(K * 3)), MN = M.map(() => zero);
  for (const e of [4, 5, 0, 1, 2, 3]) { const s = d.getFloat32(4 + e * 4, true) / 127, D = new Float32Array(K * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) D[ix[i] * 3 + k] = q[i * 18 + e * 3 + k] * s; const p = dritto.map((v, i) => v + D[i]), n1 = normali(p), dn = new Float32Array(K * 3); for (let i = 0; i < n; i++) { const a = ix[i], c = sal[a]; for (let k = 0; k < 3; k++) dn[a * 3 + k] = n1[c * 3 + k] - n0[c * 3 + k]; } if (e === 4) { dritto.set(p); n0.set(n1); M.base = corto(D); const N = geo.attributes.normal, o = new Float32Array(K * 3); for (let i = 0; i < K; i++) for (let k = 0; k < 3; k++) o[i * 3 + k] = N.getComponent(i, k) + dn[i * 3 + k]; geo.setAttribute('normal', new THREE.BufferAttribute(o, 3)); } else if (e === 5) { M[3] = corto(D); MN[3] = corto(dn); } else { M.push(corto(D)); MN.push(corto(dn)); } } // 5: gli zigomi dei GLB erano storti, si sostituiscono
  geo.morphAttributes.normal = MN;
}
/** Chi parla ha le labbra appena dischiuse: il modello non ha denti né lingua. Dove guarda e che faccia fa ciascuno, una volta per tutte: chi ha qualcuno davanti lo guarda negli occhi (uno parla, gli altri ascoltano), chi lavora guarda le mani, gli altri un punto qualunque. */
function animo(l, occhi) {
  const r = (() => { let s = 4711; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), O = new THREE.Vector3(), Z = new THREE.Vector3(), D = new THREE.Vector3(), chi = l.map(p => { const o = occhi[p.t]; return o && { p, o: O.copy(o.o).applyMatrix4(p.m).clone(), f: Z.copy(o.f).transformDirection(p.m).clone() }; }).filter(Boolean), parla = new Set(), lim = THREE.MathUtils.clamp;
  for (const a of chi) { const { p, o, f } = a, bimbo = /bamb/.test(p.t), lavora = ['macinatrice', 'tessitrice', 'vasaio'].includes(p.t), giro = Math.atan2(f.x, f.z), alza = Math.asin(lim(f.y, -1, 1)); let c = null, m = 3.4;
    if (!lavora) for (const b of chi) { if (b === a) continue; D.copy(b.o).sub(o); const d = D.length(), g = Math.atan2(Math.sin(Math.atan2(D.x, D.z) - giro), Math.cos(Math.atan2(D.x, D.z) - giro)); if (d < m && d > .4 && Math.abs(g) < 1.05) { m = d; c = { b, g, su: Math.asin(lim(D.y / d, -1, 1)) - alza }; } }
    let g, su, v; if (c) { g = c.g; su = c.su; v = .032 / m; } else if (lavora) { g = (r() - .5) * .16; su = -.16 - r() * .1; v = .045; } else { g = (r() + r() - 1) * .42; su = -.05 + (r() - .5) * .16; v = .004; }
    g = lim(g * .7, -.20, .20); su = lim(su * .8, -.24, .14); p.mira = [g, su, v]; p.con = c?.b.p; // oltre, resta troppo bianco e lo sguardo diventa obliquo
    // Poco di tutto: quasi calmi. Chi sorride non abbassa mai le sopracciglia (insieme fanno un ghigno)
    let sor = r() * .12, par = 0, fro = (/donna_a|tess|anziano/.test(p.t) ? .28 : 0) + r() * .22, pal = .03 + r() * .14; if (c && !parla.has(c.b.p) && r() < .6) { parla.add(p); par = .07 + r() * .07; } else if (c) { sor += r() * .10; fro += r() * .12; }
    if (lavora || p.t === 'guardia') { fro = /macin|tess/.test(p.t) ? .42 + r() * .15 : -.04 - r() * .12; sor = Math.min(sor, 0); par = 0; } // a capo chino le sopracciglia sembrano già più basse
    if (/^bamb/.test(p.t)) pal += .16; // occhi grandi: la palpebra un poco più bassa, o sembrano sgranati
    p.espr = [sor, par, fro, lim(pal - su * 1.3, 0, .6)]; } // la palpebra segue lo sguardo in basso e in alto
}
// Occhi: per ogni punto la direzione dal centro del bulbo e l'asse dello sguardo; pelle.js ne ricava la cornea
function sguardo(geo) {
  const P = geo.attributes.position, C = geo.attributes.color, dir = new Float32Array(P.count * 3), asse = new Float32Array(P.count * 3), bulbo = new Float32Array(P.count), centri = [], tutti = []; for (let i = 0; i < P.count; i++) if (C.getW(i) < .1) tutti.push([P.getX(i), P.getY(i), P.getZ(i), i]);
  const mx = tutti.reduce((a, q) => a + q[0], 0) / tutti.length, assi = [];
  for (const l of [-1, 1]) { const q = tutti.filter(p => (p[0] - mx) * l > 0), m = [0, 1, 2].map(k => q.reduce((a, p) => a + p[k], 0) / q.length); let buoni = q, c = m, r = 0;
    for (let giro = 0; giro < 4; giro++) { // sfera ai minimi quadrati, poi senza i punti incavati dell'iride
      const N = new THREE.Matrix4(), e = Array.from({ length: 4 }, () => [0, 0, 0, 0]), t = [0, 0, 0, 0]; for (const p of buoni) { const v = [(p[0] - m[0]) * 100, (p[1] - m[1]) * 100, (p[2] - m[2]) * 100, 1], h = v[0] ** 2 + v[1] ** 2 + v[2] ** 2; for (let i = 0; i < 4; i++) { t[i] += v[i] * h; for (let j = 0; j < 4; j++) e[i][j] += v[i] * v[j]; } }
      const s = new THREE.Vector4(...t).applyMatrix4(N.set(...e.flat()).invert()); c = [s.x / 200 + m[0], s.y / 200 + m[1], s.z / 200 + m[2]]; r = Math.sqrt(s.w + (s.x ** 2 + s.y ** 2 + s.z ** 2) / 4) / 100; buoni = q.filter(p => Math.abs(Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r) < r * .06); if (buoni.length < 20) buoni = q; }
    const a = new THREE.Vector3(m[0] - c[0], m[1] - c[1], m[2] - c[2]).normalize(); assi.push([a, r, buoni.length, q.length]); // gli anelli sono fitti attorno alla pupilla
    for (const p of q) { const d = new THREE.Vector3(p[0] - c[0], p[1] - c[1], p[2] - c[2]); bulbo[p[3]] = l * d.length(); d.normalize(); d.toArray(dir, p[3] * 3); a.toArray(asse, p[3] * 3); } centri.push(c); }
  tinte(geo, centri.map(c => new THREE.Vector3(...c)), assi[0][0].clone().add(assi[1][0]).normalize(), dir); geo.setAttribute('bulbo', new THREE.BufferAttribute(bulbo, 1)); geo.userData.occhi = new THREE.Vector3(...centri[0]).lerp(new THREE.Vector3(...centri[1]), .5); geo.userData.fronte = assi[0][0].clone().add(assi[1][0]).normalize();
  geo.setAttribute('occhio', new THREE.BufferAttribute(dir, 3)); geo.setAttribute('asse', new THREE.BufferAttribute(asse, 3)); geo.userData.assi = assi;
}
function elenco(vie, piazze, cortili, pascoli) {
  const l = [], gente = (t, x, z, r) => { const y = x > G.x0 && x < G.x1 && z > G.z0 && z < G.z1 ? YG + .1 : quota(x, z) + .14, s = /bamb/.test(t) ? .86 + rnd() * .2 : .95 + rnd() * .09; l.push({ t, x, y, z, r, s, tun: new THREE.Color(rnd() < .55 ? scegli(LINO) : scegli(LANA)), man: new THREE.Color(scegli(LANA)), riga: rnd() < .45 ? [...new THREE.Color(scegli(RIGHE)).toArray(), 5 + rnd() * 9] : [0, 0, 0, 0], rigaT: rnd() < .15 ? [...new THREE.Color(scegli(RIGHE)).toArray(), 6 + rnd() * 6] : [0, 0, 0, 0], v: Array.from({ length: 5 }, () => (rnd() * 1.5 - .6) * .6).map((v, i) => i === 1 && /donna_b|macin|bamb/.test(t) ? Math.min(v, .1) : v), k: .82 + rnd() * .3 }); };
  const sac = [[62, 20, 2], [64, 22, -1], [76, -22, .5], [20, 56, 3], [118, 12, -1.6], [119, 15, -1.9], [140, -30, 1], [143, -28, -2], [150, 40, 2.4], [70, -48, .8], [96.6, 34, Math.PI], [80, 30, 1.2], [58, 44, 2.2], [40, 38, 0], [112, 30, -2.4], [96, 58, Math.PI], [132, 0, -Math.PI / 2], [96, 12, Math.PI], [120, -8, -1.7]];
  for (const [t, x, z, r, y] of CORTE) { gente(t, x, z, r); if (y !== undefined) l.at(-1).y = y; } // guardie e servitori dei palazzi
  sac.forEach(([x, z, r], i) => { gente(i % 3 ? 'sacerdote_1' : 'sacerdote_2', x * C, z * C, r); const p = l.at(-1); p.y = (x > 129 && x < 135 && Math.abs(z) < 3 ? 3 : suoloTempio(x, z)) * C; p.tun.set(0xe9e3d6); p.riga = p.rigaT = [0, 0, 0, 0]; });
  const corte = ['uomo_a', 'uomo_c', 'anziano', 'donna_c', 'uomo_a', 'uomo_c', 'donna_b', 'bambino', 'bambina'], strada = ['uomo_b', 'donna_a', 'donna_b', 'uomo_a', 'uomo_c', 'donna_c', 'donna_a', 'anziano', 'bambino', 'bambina', 'seduto'];
  for (let i = 0; i < 19; i++) { const x = i % 3 ? -30 + rnd() * 165 : 45 + rnd() * 18, z = 54 + rnd() * 72, n = 1 + Math.floor(rnd() * 5), d = Math.floor(rnd() * corte.length); for (let j = 0; j < n; j++) { const a = j / n * 6.28 + rnd(), r = n > 1 ? .75 + n * .12 : 0; gente(corte[(d + j) % corte.length], x + Math.cos(a) * r, z + Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a)) + (rnd() - .5) * .5); } }
  // Alla porta: anziani seduti lungo il muro, chi compra, chi passa (Ru 4:1, 2)
  for (const { x, z, nx, nz, tx, tz } of piazze) { const qui = (t, u, w, r) => gente(t, x + tx * u + nx * w, z + tz * u + nz * w, Math.atan2(nx, nz) + r); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) if (rnd() < .8) qui('seduto', s * (3.4 + i * 1.15), 5.35, (rnd() - .5) * .7); qui('anziano', s * 4.6, 7, Math.PI + (rnd() - .5) * .6); qui(scegli(['donna_a', 'donna_b', 'donna_c']), s * 6.2, 9.6, s * 1.3); qui(scegli(['uomo_a', 'uomo_c']), s * 7.7, 9.9, -s * 1.5); } qui('uomo_b', .8, 3.5, 3); qui('donna_a', -.9, 8, .1); qui('bambino', 1.7, 9.4, .6); qui('bambina', 2.6, 9.9, -2.2); }
  // Gli anziani nelle camere delle porte (De 21:19; Ru 4:1, 2); sull'aia si trebbia e si ventila (Ru 3:2), davanti ai depositi chi carica e chi fa la guardia
  for (const { x, z, nx, nz, tx, tz } of piazze) for (const s of [-1, 1]) for (const w of [-.7, .5, 1.5]) if (rnd() < .6) gente('seduto', x + tx * s * 5.92 + nx * w, z + tz * s * 5.92 + nz * w, Math.atan2(-s * tx, -s * tz) + (rnd() - .5) * .4);
  for (const q of SITI) { const c = Math.cos(q.r ?? 0), s = Math.sin(q.r ?? 0), qui = (t, u, w, r) => gente(t, q.x + u * c + w * s, q.z - u * s + w * c, (q.r ?? 0) + r); if (q.t === 'aia') { qui('uomo_b', 4.4, .6, -1.9); qui('uomo_a', -3.9, -1.6, 2.6); qui('donna_b', 4.6, -3.4, .4); qui('bambino', 8.3, -2, -1.4); } if (q.t === 'deposito') { qui('guardia', 1.7, 9.6, 0); qui('uomo_c', -2.2, 11, 2.4); qui('uomo_b', -1.4, 11.6, -.9); } }
  let n = 0; for (const v of vie) if (v.tipo !== 'gradini') for (let i = 3; i < v.p.length - 2; i += v.tipo === 'principale' ? 5 : 20) { const [x, z] = v.p[i], q = v.p[i + 1], t = strada[(n++ * 7 + Math.floor(rnd() * 3)) % strada.length], bordo = t === 'seduto', o = bordo ? (rnd() < .5 ? -1 : 1) * v.w * .40 : (rnd() - .5) * v.w * .7, d = Math.atan2(q[0] - x, q[1] - z); gente(t, x + Math.cos(d) * o, z - Math.sin(d) * o, bordo ? d - Math.sign(o) * Math.PI / 2 : d + (rnd() < .5 ? Math.PI : 0) + (rnd() - .5) * .4); if (v.tipo === 'principale' && rnd() < .28 && !bordo) { const u = l.at(-1), a = u.r + 1.57; gente(scegli(['donna_b', 'uomo_c', 'bambino', 'donna_c']), x + Math.cos(d) * o + Math.sin(a) * .8, z - Math.sin(d) * o + Math.cos(a) * .8, a + Math.PI); u.r = a; } }
  // All'acqua: chi attinge alla polla, chi riposa sulla sponda, chi passa in piscina e al pozzo (Ge 24:11, 13)
  const verso = (t, x, z, X, Z) => gente(t, x, z, Math.atan2(X - x, Z - z)), riva = (t, s, d, giro = 0) => { const c = canale.reduce((a, b) => Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a), k = Math.sign(d) * c.w + d; verso(t, c.x + c.nx * k, c.z + c.nz * k, c.x + Math.sin(giro), c.z + Math.cos(giro)); };
  if (canale.length) { riva('donna_a', 6.4, 1.0); riva('donna_b', 8.6, 1.3, 2); riva('bambina', 9.8, 1.2); riva('donna_c', 14, -1.5, 4); riva('uomo_b', 47, 1.4); riva('bambino', 118, 1.0); riva('anziano', 120, 1.6, 1); riva('donna_a', 190, 1.2);
    const [p, w] = vasche, orlo = (v, a, m) => { let r = .5; while (distVasca(v, v.cx + Math.cos(a) * r, v.cz + Math.sin(a) * r) < m) r += .1; return [v.cx + Math.cos(a) * r, v.cz + Math.sin(a) * r]; }; for (const [t, a] of [['donna_a', .55], ['donna_b', .66], ['bambino', .70], ['uomo_a', 2.6], ['uomo_c', 2.66], ['donna_c', -1.2]]) verso(t, ...orlo(p, a, 1.9), p.cx, p.cz); for (const [t, a] of [['donna_a', .4], ['uomo_b', 2.1], ['donna_b', 4.4]]) verso(t, ...orlo(w, a, 1.15), w.cx, w.cz); }
  // Nei cortili si macina, si tesse, si modella l'argilla (Eso 11:5; Pr 31:13, 19; Ger 18:3, 4); sui pendii i pastori (1Sa 17:34)
  const basse = new Set([...cortili].sort((a, b) => b.z - a.z).slice(0, 3)); // vasai verso la valle di Innom (Ger 19:2)
  cortili.forEach((q, i) => { q.lavoro = basse.has(q) ? 'vasaio' : i % 2 ? 'tessitrice' : 'macinatrice'; const c = Math.cos(q.r), s = Math.sin(q.r), qui = (t, u, w, r) => gente(t, q.x + u * c + w * s, q.z - u * s + w * c, q.r + r), [u, w, r] = { vasaio: [0, .1, 0], macinatrice: [.55, .2, -Math.PI / 2], tessitrice: [1.6, -1.58, Math.PI] }[q.lavoro]; qui(q.lavoro, u, w, r); l.at(-1).s = 1; });
  for (const { x, z, nx, nz, tx, tz } of piazze) gente('mercante', x + tx * 7 + nx * 7.45, z + tz * 7 + nz * 7.45, Math.atan2(nx, nz)); // dietro la stuoia, con la bilancia (Le 19:36; Ne 13:15)
  for (const [x, z, n] of pascoli) { const a = rnd() * 6.28, d = 3 + n * .3; gente('pastore', x + Math.cos(a) * d, z + Math.sin(a) * d, Math.atan2(-Math.cos(a), -Math.sin(a))); }
  return l;
}
/** Misure del telo steso (dalle uv, in metri), per disegnare il bordo nello shader: lunghezza, mezza larghezza, 1 = manto e 2 = velo. */
const VELO = new Set(['donna_a', 'donna_b', 'donna_c', 'macinatrice', 'tessitrice']);
function lembo(geo, velo) { const u = geo.attributes.uv, c = geo.attributes.color; let L = 0, W = 0; for (let i = 0; i < u.count; i++) { L = Math.max(L, u.getX(i)); W = Math.max(W, Math.abs(u.getY(i))); } if (c) for (let i = 0; i < c.count; i++) c.setXYZ(i, 1, 1, 1); return [L, W, velo ? 2 : 1]; }
/** Posa i piedi su ciò che si vede davvero: strada, gradini o terreno. */
function appoggia(l, quote, case_) {
  const inv = case_.map(c => [c.m.elements[12], c.m.elements[14], c.m.clone().invert()]), v = new THREE.Vector3();
  for (const p of l) { if (p.t.startsWith('sac')) continue; p.y = quote(p.x, p.z, p.y + 1.2) ?? p.y; p.via = inv.some(([x, z, m]) => Math.abs(x - p.x) < 6 && Math.abs(z - p.z) < 6 && (v.set(p.x, p.y, p.z).applyMatrix4(m), Math.abs(v.x) < 3.85 && v.z > -4 && v.z < 3.6)); }
}
export async function creaPersone(vie = [], quote = () => null, case_ = [], piazze = [], cortili = [], pascoli = []) {
  const g = new THREE.Group(), tutti = elenco(vie, piazze, cortili, pascoli); appoggia(tutti, quote, case_); const l = tutti.filter(p => !p.via), tipi = [...new Set(l.map(p => p.t))], panno = stoffa(), piatto = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide, name: 'cose' }), gruppi = [], occhi = {};
  const dati = f => fetch(base + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); });
  const img = n => texturaViva('modelli/persone/' + n, { srgb: true, ripeti: false, aniso: 4 });
  await Promise.all(tipi.map(async t => {
    const [{ scene }, tp, tc, atl, eb, pb] = await Promise.all([carica('persone/' + t), img(t + '_pelle'), img('pelo'), atlanti(), dati(t + '.espr'), dati(t + '.pelo')]), q = l.filter(p => p.t === t), nodi = []; scene.traverse(o => { if (o.isMesh) nodi.push([o.name.replace(/_\d+$/, ''), o.geometry]); }); nodi.push(['pelo', new THREE.BufferGeometry()]); const nodo = n => nodi.find(q => q[0] === n)?.[1]; espressioni(nodo('pelle'), eb); correggi(nodo('pelle')); const tinta = pelo(nodo('pelo'), nodo('pelle'), pb); segui(nodo('pelo'), nodo('pelle')); sguardo(nodo('pelle')); occhi[t] = { o: nodo('pelle').userData.occhi, f: nodo('pelle').userData.fronte }; versi(nodo('pelo')); // una maglia con due materiali arriva in due pezzi con lo stesso nome
    const viso = new THREE.MeshStandardMaterial({ map: tp, vertexColors: true, roughness: .62, name: 'viso' }), cute = pelle({ map: tp }), crini = peli(tc, tinta), vic = [], lon = [], n = Math.min(MAXV, q.length); trama(piatto);
    for (const p of q) p.m = new THREE.Matrix4().makeRotationY(p.r).scale(new THREE.Vector3(p.s, p.s, p.s)).setPosition(p.x, p.y, p.z);
    for (const [nome, geo] of nodi) { if (/_[lx]$/.test(nome)) continue;
      const lontano = nome.endsWith('_l'), tipo = nome.replace(/_[lv]$/, ''), mat = tipo === 'tunica' || tipo === 'mantello' ? panno : tipo === 'pelle' && !lontano ? cute : tipo === 'pelo' ? crini : piatto, i = new THREE.InstancedMesh(geo, mat, lontano ? q.length : n); i.castShadow = i.receiveShadow = true; i.name = nome; i.userData.tipo = tipo; i.frustumCulled = false;
      if (mat === panno) { geo.setAttribute('riga', new THREE.InstancedBufferAttribute(new Float32Array(i.count * 4), 4)); geo.setAttribute('lembo', new THREE.InstancedBufferAttribute(new Float32Array(i.count * 3).map((_, k) => (tipo === 'mantello' ? lembo(geo, VELO.has(t)) : [0, 0, 0])[k % 3]), 3)); } i.setColorAt(0, new THREE.Color(1, 1, 1)); if (geo.morphAttributes.position) i.setMorphAt(0, { morphTargetInfluences: geo.morphAttributes.position.map(() => 0) }); if (tipo === 'pelle' && !lontano) geo.setAttribute('mira', new THREE.InstancedBufferAttribute(new Float32Array(i.count * 3), 3));
      vic.push(i); g.add(i);
    }
    const veste = (i, k, p) => { const u = i.userData.tipo, c = u === 'tunica' ? p.tun : u === 'mantello' ? p.man : u === 'pelle' ? new THREE.Color(p.k, p.k, p.k) : new THREE.Color(1, 1, 1); i.setColorAt(k, c); if (i.geometry.attributes.riga) { i.geometry.attributes.riga.setXYZW(k, ...(u === 'tunica' ? p.rigaT : p.riga)); i.geometry.attributes.riga.needsUpdate = true; } if (i.morphTexture) { i.setMorphAt(k, { morphTargetInfluences: [...p.v, ...p.espr ?? [0, 0, 0, 0]].slice(0, i.geometry.morphAttributes.position.length) }); if (i.geometry.attributes.mira && p.mira) { i.geometry.attributes.mira.setXYZ(k, ...p.mira); i.geometry.attributes.mira.needsUpdate = true; } i.morphTexture.needsUpdate = true; } };
    // Lontane: abiti con le loro righe fino a 45 m, poi sagome di un centinaio di triangoli
    const { mm, centri } = prepara(q, p => p.m, 1.1, .9), tinte = u => Float32Array.from(q.flatMap(p => (u === 'tunica' ? p.tun : u === 'mantello' ? p.man : u === 'pelle' ? new THREE.Color(p.k, p.k, p.k) : new THREE.Color(1, 1, 1)).toArray())), parti = f => nodi.filter(([n]) => n.endsWith(f)).map(([n, geo]) => { const u = n.replace(/_[lx]$/, ''), stoffa_ = f === '_l' && (u === 'tunica' || u === 'mantello'), lem = stoffa_ && (u === 'mantello' ? lembo(geo, VELO.has(t)) : [0, 0, 0]); if (!stoffa_ && u === 'mantello') lembo(geo, false);
      return [geo, stoffa_ ? panno : f === '_l' && u === 'pelle' && geo.attributes.uv ? viso : piatto, { nome: n, colori: tinte(u), extra: stoffa_ ? { riga: [Float32Array.from(q.flatMap(p => u === 'tunica' ? p.rigaT : p.riga)), 4], lembo: [Float32Array.from(q.flatMap(() => lem)), 3] } : {} }]; });
    if (!VOLTO[t]) iscrivi('persone', t, vic.filter(i => i.userData.tipo && !/_l$/.test(i.name)).map(i => [i.geometry, i.material, { tunica: 1, mantello: 2, pelle: 3 }[i.userData.tipo] ?? 0]));
    // Nell'impostor le righe della stoffa, più sottili di un pixel, diventano la loro tinta media
    const media = (c, r) => r[3] > 0 ? c.clone().lerp(new THREE.Color(r[0], r[1], r[2]), .17) : c, sagoma = parte(atl, t, { colori: Float32Array.from(q.flatMap(p => media(p.tun, p.rigaT).toArray())), extra: { manto: [Float32Array.from(q.flatMap(p => media(p.man, p.riga).toArray())), 3], incarnato: [Float32Array.from(q.map(p => p.k)), 1] } }) ?? parti('_x');
    lon.push(new Schiera(g, { mm, centri, gradi: [{ fino: atl.sfere[t] ? 42 : VOLTO[t] ? 150 : 60, parti: parti('_l') }, { fino: 900, parti: sagoma }] })); for (const i of vic) { i.count = 0; i.visible = false; } gruppi.push({ q, vic, lon, veste, dentro: '' });
    if (SEDUTI.includes(t)) { const s = istanze(new THREE.BoxGeometry(.52, SEDILE, .4).translate(0, SEDILE / 2, -.06), M.casa, q.map(p => p.m)); g.add(s); }
  }));
  animo(l, occhi);
  g.userData.aggiorna = c => { // le figure entro 15 m passano alla versione completa
    let cambia = false;
    for (const u of gruppi) {
      const v = u.q.map((p, k) => [Math.hypot(p.x - c.x, p.y + 1 - c.y, p.z - c.z), k]).filter(x => x[0] < VICINO).sort((a, b) => a[0] - b[0]).slice(0, MAXV).map(x => x[1]).sort((a, b) => a - b), id = v.join(); if (id === u.dentro) continue;
      u.dentro = id; cambia = true; u.lon[0].fuori = new Set(v); rifai();
      for (const i of u.vic) { v.forEach((k, n) => { i.setMatrixAt(n, u.q[k].m); u.veste(i, n, u.q[k]); }); i.count = v.length; i.visible = v.length > 0; i.instanceMatrix.needsUpdate = i.instanceColor.needsUpdate = true; }
    }
    return cambia;
  };
  g.userData.elenco = l; g.userData.seme = seme01; return g;
}
