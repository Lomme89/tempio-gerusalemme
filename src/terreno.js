import * as THREE from 'three';
import meta from './terrain-meta.json';
import { pbr } from './materiali.js';
import { GRANDE_CORTILE as G, SCALINATA, SCALA_EST, TERRAZZE, MURA_PX, daCartina } from './geo.js';
const MONUMENTI = [[SCALINATA.x0, SCALINATA.x1, SCALINATA.z0, SCALINATA.z1], [SCALA_EST.x0, SCALA_EST.x1, SCALA_EST.z0, SCALA_EST.z1], ...Object.values(TERRAZZE)];
import { RUMORE, RUMORE_CALCOLATO, RUMORE3, fuoriSale, conRuvido, ruvido } from './invecchia.js';
import { texture } from './materiali.js';
import { vicine } from './strade.js';
import { conStrade } from './mappa-strade.js';
import { suolo } from './campagna.js';
const mura = MURA_PX.map(p => daCartina(...p));
const entro = (x, z) => { let c = false; for (let i = 0, j = mura.length - 1; i < mura.length; j = i++) if ((mura[i][1] > z) !== (mura[j][1] > z) && x < (mura[j][0] - mura[i][0]) * (z - mura[i][1]) / (mura[j][1] - mura[i][1]) + mura[i][0]) c = !c; return c; };

export const TERRAZZE_Y = meta.terrazze, FONDO_SCALA = meta.scalinataFondo;
let vicino, lontano, taglio = null;
export async function caricaTerreno() {
  const buf = await (await fetch(`${import.meta.env.BASE_URL}terrain.bin`)).arrayBuffer();
  const n = meta.vicino.nx * meta.vicino.nz;
  vicino = { ...meta.vicino, a: new Int16Array(buf, 0, n) };
  lontano = { ...meta.lontano, a: new Int16Array(buf, n * 2) };
}
const campione = (g, x, z) => {
  const u = Math.min(g.nx - 1.001, Math.max(0, (x - g.x0) / g.step)), v = Math.min(g.nz - 1.001, Math.max(0, (z - g.z0) / g.step));
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * g.nx + i, A = g.a;
  return ((A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + g.nx] * (1 - a) + A[k + g.nx + 1] * a) * b) / 100;
};
const dentro = (g, x, z, m = 0) => x > g.x0 + m && z > g.z0 + m && x < g.x0 + (g.nx - 1) * g.step - m && z < g.z0 + (g.nz - 1) * g.step - m;
export const quota = (x, z) => campione(dentro(vicino, x, z) ? vicino : lontano, x, z);

/** Quota sulla maglia disegnata (due triangoli per cella), non bilineare: chi si appoggia al terreno a filo usa questa. */
export function quotaT(x, z) { const g = vicino, u = (x - g.x0) / g.step, v = (z - g.z0) / g.step, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * g.nx + i, A = g.a; return (a + b <= 1 ? A[k] * (1 - a - b) + A[k + 1] * a + A[k + g.nx] * b : A[k + g.nx + 1] * (a + b - 1) + A[k + g.nx] * (1 - a) + A[k + 1] * (1 - b)) / 100; }
/** Porta il terreno alla quota y dove d(x, z) <= 0, sfumando nei metri attorno. */
export function spianaArea(d, y, sfuma, x0, x1, z0, z1) { const g = vicino, S = g.step; for (let j = Math.ceil((z0 - g.z0) / S); j <= (z1 - g.z0) / S; j++) for (let i = Math.ceil((x0 - g.x0) / S); i <= (x1 - g.x0) / S; i++) { const t = Math.min(1, Math.max(0, d(g.x0 + i * S, g.z0 + j * S) / sfuma)), u = t * t * (3 - 2 * t), k = j * g.nx + i; if (u < 1) g.a[k] = Math.round((y * (1 - u) + g.a[k] / 100 * u) * 100); } }
/** Riscrive le quote della maglia vicina in un rettangolo: f(x, z, quota attuale). */
export function modella(f, x0, x1, z0, z1) { const g = vicino, S = g.step; for (let j = Math.ceil((z0 - g.z0) / S); j <= (z1 - g.z0) / S; j++) for (let i = Math.ceil((x0 - g.x0) / S); i <= (x1 - g.x0) / S; i++) { const k = j * g.nx + i; g.a[k] = Math.round(f(g.x0 + i * S, g.z0 + j * S, g.a[k] / 100) * 100); } }
/** Celle da infittire e quanto scavarle: { cella(x, z), scavo(x, z) }. */
export const intaglia = t => { taglio = t; };
/** Spiana il terreno sotto le vie: in piano di traverso, con la pendenza addolcita nel senso di marcia. */
export function spiana(vie) {
  const g = vicino, S = g.step, best = new Map();
  for (const v of vie) { const y = v.y ? v.y : v.p.map(([x, z], i) => v.piatta !== undefined ? v.piatta + (quota(x, z) - v.piatta) * (v.cede ?? 0) : quota(x, z)), n = y.length, ym = y.map((_, i) => { let s = 0, w = 0; for (let k = -3; k <= 3; k++) if (y[i + k] !== undefined) { s += y[i + k] * (4 - Math.abs(k)); w += 4 - Math.abs(k); } return s / w; }), R = v.w / 2 + S * .75, F = R + (v.sfuma ?? 3.2);
    // Pendenza massima lungo la via: si scava a monte e si riporta a valle, come per una strada vera; i capi restano fermi
    if (v.max) for (let g = 0; g < 400; g++) { let mosso = false; for (let i = 1; i < n; i++) { const L = Math.hypot(v.p[i][0] - v.p[i - 1][0], v.p[i][1] - v.p[i - 1][1]) * v.max, d = ym[i] - ym[i - 1], e = Math.abs(d) - L; if (e > .01) { const s = Math.sign(d) * e / 2; if (i > 1) ym[i - 1] += s; if (i < n - 1) ym[i] -= s; mosso = true; } } if (!mosso) break; }
    for (let i = 1; i < n; i++) for (const t of [0, .5]) { const x = v.p[i - 1][0] * (1 - t) + v.p[i][0] * t, z = v.p[i - 1][1] * (1 - t) + v.p[i][1] * t, h = ym[i - 1] * (1 - t) + ym[i] * t;
      for (let b = Math.ceil((z - F - g.z0) / S); b <= (z + F - g.z0) / S; b++) for (let a = Math.ceil((x - F - g.x0) / S); a <= (x + F - g.x0) / S; a++) { if (a < 0 || b < 0 || a >= g.nx || b >= g.nz) continue; const d = Math.hypot(g.x0 + a * S - x, g.z0 + b * S - z); if (d > F) continue; const k = b * g.nx + a, o = best.get(k); if (!o || d - R < o[0]) best.set(k, [d - R, h, F - R]); } } }
  for (const [k, [d, h, f]] of best) { const X = g.x0 + (k % g.nx) * S, Z = g.z0 + Math.floor(k / g.nx) * S; if (d > -1.5 && MONUMENTI.some(([a, b, c, e]) => X > a - 3 && X < b + 3 && Z > c - 3 && Z < e + 3)) continue; // la scarpata di una strada non sale sui basamenti
    const t = Math.min(1, Math.max(0, d / f)), u = t * t * (3 - 2 * t); g.a[k] = Math.round((h * (1 - u) + g.a[k] / 100 * u) * 100); }
}

const h2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
export const fbm = (x, z) => vn(x, z) * .5 + vn(x * 2.1 + 9, z * 2.1) * .27 + vn(x * 4.3, z * 4.3 + 5) * .15 + vn(x * 8.9, z * 8.9) * .08;

let campo_; /** Colore ed erba del terreno in un punto (dopo creaTerreno). */
export const campiona = (x, z) => campo_(x, z);
function mesh(g, mat, abbassa) {
  const pos = new Float32Array(g.nx * g.nz * 3), uv = new Float32Array(g.nx * g.nz * 2), col = new Float32Array(g.nx * g.nz * 3), idx = [], erba = new Float32Array(g.nx * g.nz), uso = new Int8Array(g.nx * g.nz * 4);
  const fitte = [], c = new THREE.Color(), arida = new THREE.Color(1.0, .93, .80), verde = new THREE.Color(.80, .84, .60), roccia = new THREE.Color(1.22, 1.15, 1.02), fondo = new THREE.Color(.80, .86, .58);
  for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) {
    const k = j * g.nx + i, x = g.x0 + i * g.step, z = g.z0 + j * g.step;
    let y = g.a[k] / 100;
    if (abbassa && dentro(vicino, x, z, 30)) y -= 40;
    pos.set([x, y, z], k * 3); uv.set([x / 5, z / 5], k * 2);
    const dx = quota(x + 6, z) - quota(x - 6, z), dz = quota(x, z + 6) - quota(x, z - 6), pend = Math.hypot(dx, dz) / 12;
    const media = (quota(x + 45, z) + quota(x - 45, z) + quota(x, z + 45) + quota(x, z - 45)) / 4 - quota(x, z);
    const n = fbm(x / 70, z / 70), m = fbm(x / 17 + 40, z / 17);
    c.copy(arida).lerp(verde, THREE.MathUtils.smoothstep(n, .42, .66) * .8).lerp(fondo, THREE.MathUtils.smoothstep(media, 1.5, 7) * .7);
    c.lerp(roccia, THREE.MathUtils.smoothstep(pend + (m - .5) * .35, .30, .62) * .85).multiplyScalar(.80 + .4 * m);
    // Quanta erba: colline verdi dopo le piogge (circa 630 mm fra novembre e aprile), roccia e terra dove è ripido o si cammina
    const sm = THREE.MathUtils.smoothstep; let e = .72 + (n - .5) * 1.5 + (m - .5) * .9 + sm(media, -.5, 5) * .45 - sm(pend + (m - .5) * .2, .34, .66) * .75;
    if (!abbassa && entro(x, z)) { c.lerp(new THREE.Color(.80, .69, .55), .7); const v = vicine(x, z, 9), d = v ? Math.hypot(v[0] - x, v[1] - z) - v[2] : 9; e = sm(d, .5, 6) * (.80 + (m - .5) * 1.4); } else if (!abbassa && Math.abs(x) < 1000) { const v = vicine(x, z, 5); if (v) e *= sm(Math.hypot(v[0] - x, v[1] - z) - v[2], -.5, 4); }
    if (abbassa || !entro(x, z)) { const u = suolo(x, z), o = 1 - u[4] * .42; uso.set([u[0], u[1], u[2], u[3]].map(v => Math.round(v * 127)), k * 4); e = Math.max(e, u[0]) - u[5] * .22 - u[4] * .50; c.multiplyScalar(o); } // sotto gli alberi il suolo è in ombra e coperto di foglie
    erba[k] = THREE.MathUtils.clamp(e, 0, 1);
    col.set([c.r, c.g, c.b], k * 3);
  }
  for (let j = 0; j < g.nz - 1; j++) for (let i = 0; i < g.nx - 1; i++) {
    const x = g.x0 + i * g.step, z = g.z0 + j * g.step;
    if (abbassa && dentro(vicino, x, z, 45) && dentro(vicino, x + g.step, z + g.step, 45)) continue;
    if (!abbassa && x > G.x0 + 5 && x + g.step < G.x1 - 5 && z > G.z0 + 5 && z + g.step < G.z1 - 5) continue; // sotto il grande cortile
    const k = j * g.nx + i; if (!abbassa && taglio?.cella(x + g.step / 2, z + g.step / 2)) fitte.push(k); idx.push(k, k + g.nx, k + 1, k + 1, k + g.nx, k + g.nx + 1);
  }
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.BufferAttribute(pos, 3)); b.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); b.setAttribute('color', new THREE.BufferAttribute(col, 3));
  b.setAttribute('erba', new THREE.BufferAttribute(erba, 1)); b.setAttribute('uso', new THREE.BufferAttribute(uso, 4, true)); b.setIndex(idx); b.computeVertexNormals();
  // Attorno all'acqua ogni cella diventa 8x8, coi bordi che combaciano con quelle larghe
  if (fitte.length) { const Q = 8, via = new Set(fitte), A = { position: [], uv: [], color: [], erba: [], normal: [], uso: [] }, base = pos.length / 3, nuovi = []; let v0 = base;
    for (const k of fitte) { const a = [k, k + 1, k + g.nx, k + g.nx + 1]; for (let v = 0; v <= Q; v++) for (let u = 0; u <= Q; u++) { const s = u / Q, t = v / Q, w = s + t <= 1 ? [1 - s - t, s, t, 0] : [0, 1 - t, 1 - s, s + t - 1]; for (const [n, l] of [['position', 3], ['uv', 2], ['color', 3], ['erba', 1], ['normal', 3], ['uso', 4]]) for (let q = 0; q < l; q++) { let x = 0; for (let e = 0; e < 4; e++) x += w[e] * b.attributes[n].array[a[e] * l + q]; A[n].push(x); } const p = A.position, m = p.length; p[m - 2] += taglio.scavo(p[m - 3], p[m - 1]);
        if (u < Q && v < Q) { const i = v0 + v * (Q + 1) + u; nuovi.push(i, i + Q + 1, i + 1, i + 1, i + Q + 1, i + Q + 2); } } v0 += (Q + 1) ** 2; }
    const f = []; for (let t = 0; t < idx.length; t += 6) if (!via.has(idx[t])) for (let q = 0; q < 6; q++) f.push(idx[t + q]); for (const n in A) { const o = b.attributes[n], r = new o.array.constructor(o.array.length + A[n].length); r.set(o.array); r.set(A[n], o.array.length); b.setAttribute(n, new THREE.BufferAttribute(r, o.itemSize, o.normalized)); } b.setIndex(f.concat(nuovi)); }
  if (!abbassa) campo_ = (x, z) => { const u = (x - g.x0) / g.step, v = (z - g.z0) / g.step, i0 = Math.floor(u), a = u - i0, j0 = Math.floor(v), e = v - j0, q = j0 * g.nx + i0, m = (A, l, o) => (A[q * l + o] * (1 - a) + A[(q + 1) * l + o] * a) * (1 - e) + (A[(q + g.nx) * l + o] * (1 - a) + A[(q + g.nx + 1) * l + o] * a) * e; return { c: [0, 1, 2].map(o => m(col, 3, o)), e: m(erba, 1, 0) }; };
  const o = new THREE.Mesh(b, mat); o.receiveShadow = true; o.castShadow = !abbassa; return o;
}
// Trama senza ripetizioni: il suolo è diviso in esagoni e ognuno legge la stessa immagine spostata e girata a caso; fra l'uno e l'altro si sfuma.
// Idea: Mikkelsen, «Practical Real-Time Hex-Tiling» (JCGT 2022). Qui il peso minore si sottrae: bastano due letture invece di tre.
const ESAGONI = `
  vec2 esU, esV; vec4 esGu, esGv; mat2 esRu, esRv; float esK;
  vec3 esCaso( vec2 v ) { vec3 p = fract( v.xyx * vec3( .1031, .1030, .0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.xxy + p.yzz ) * p.zyx ); }
  void esUno( vec2 v, vec2 u, vec2 dx, vec2 dy, out vec2 o, out vec4 g, out mat2 r ) { vec3 c = esCaso( v ); float a = c.z * 6.2831853, s = sin( a ), k = cos( a ); r = mat2( k, s, - s, k ); o = r * u + c.xy; g = vec4( r * dx, r * dy ); }
  void esagoni( vec2 u, float n ) { vec2 q = mat2( 1., 0., - .57735027, 1.15470054 ) * u * 1.35, b = floor( q ), f = fract( q ); float z = 1. - f.x - f.y, s = step( 0., - z ), t = 2. * s - 1.; vec3 w = vec3( - z * t, s - f.y * t, s - f.x * t );
    vec2 v1 = b + s, v2 = b + vec2( s, 1. - s ), v3 = b + vec2( 1. - s, s ), i = v1, j = v2; float m = min( w.x, min( w.y, w.z ) ); w -= m; vec2 p = w.xy; if ( w.x <= 0. ) { i = v2; j = v3; p = w.yz; } else if ( w.y <= 0. ) { j = v3; p = w.xz; }
    vec2 dx = dFdx( u ) * n, dy = dFdy( u ) * n; esUno( i, u, dx, dy, esU, esGu, esRu ); esUno( j, u, dx, dy, esV, esGv, esRv ); esK = smoothstep( .3, .7, p.y / max( p.x + p.y, 1e-4 ) ); }
  vec4 esT( sampler2D t ) { return mix( textureGrad( t, esU, esGu.xy, esGu.zw ), textureGrad( t, esV, esGv.xy, esGv.zw ), esK ); }
  vec4 esN( sampler2D t ) { vec4 a = textureGrad( t, esU, esGu.xy, esGu.zw ), b = textureGrad( t, esV, esGv.xy, esGv.zw ); a.xy = ( ( a.xy * 2. - 1. ) * esRu ) * .5 + .5; b.xy = ( ( b.xy * 2. - 1. ) * esRv ) * .5 + .5; return mix( a, b, esK ); }
  vec4 esA = vec4( -1. ); vec4 esUna( sampler2D t ) { if ( esA.x < 0. ) esA = esT( t ); return esA; } // occlusione e ruvidezza stanno nella stessa immagine
  #define LEGGI_N( t, u ) esN( t )
  #define LEGGI_A( t, u ) esUna( t )
`;
export const ombraRadente = v => v.replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex.replace('directionalLightShadows[ i ].shadowNormalBias', 'directionalLightShadows[ i ].shadowNormalBias * 3.6'));
/** Tinta del prato in un punto: verde di primavera con chiazze già secche. La leggono il terreno e i fili d'erba, che così nascono dallo stesso colore. */
export const PRATERIA = `
  vec3 prateria( vec3 p ) { float s = smoothstep( .46, .80, N3( p * .055 + 20. ) * .65 + N3( p * .35 ) * .35 ); return mix( mix( vec3( .078, .128, .026 ), vec3( .150, .185, .048 ), N3( p * .021 + 40. ) ), vec3( .290, .225, .095 ), s * .72 ) * ( .72 + .52 * N3( p * .3 + 9. ) ); }`;
export function materialeTerreno(sponda = false) {
  const mat = pbr('terra', { vertexColors: true, metalness: 0, normalScale: new THREE.Vector2(1.1, 1.1) }); conRuvido(fuoriSale(mat));
  // Seconda lettura della texture a scala maggiore, per nascondere la ripetizione da lontano
  mat.customProgramCacheKey = () => 'terreno' + sponda;
  const prato = texture('prato').map; const greto = sponda && texture('greto'); mat.userData.altre = sponda ? [prato, greto.map, greto.arm] : [prato]; mat.onBeforeCompile = s => { s.uniforms.prato = { value: prato }; ruvido(mat, s, .9); if (!sponda) s.uniforms.rumore3 = RUMORE3; // la sponda usa già 16 texture
    s.vertexShader = ombraRadente(s.vertexShader); // col sole radente il pendio si faceva ombra da solo, a reticolo
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPm; attribute float erba; attribute vec4 uso; varying float vErba; varying vec4 vUso;').replace('#include <project_vertex>', '#include <project_vertex>\nvPm = position; vErba = erba; vUso = uso;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPm; varying float vErba; varying vec4 vUso; uniform sampler2D prato;' + ESAGONI + (sponda ? RUMORE_CALCOLATO : RUMORE) + PRATERIA).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float kM = smoothstep( 14., 1.5, length( vViewPosition ) ) * .55; if ( kM > .001 ) { vec3 p = vPm * 34.; const vec2 eM = vec2( .35, 0. ); float a = N3( p ); vec3 g = vec3( N3( p + eM.xyy ), N3( p + eM.yxy ), N3( p + eM.yyx ) ) - a; normal = normalize( normal - kM * 1.5 * ( mat3( viewMatrix ) * g ) ); diffuseColor.rgb *= 1. + ( a - .5 ) * kM; } }`);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
      esagoni( vMapUv, exp2( nitore ) );
      vec4 vicinoT = esT(map), mediaT = texture2D(map, vMapUv * .137 + .31), lontanoT = texture2D(map, vMapUv * .021 + .7);
      float distT = smoothstep(25., 260., length(vViewPosition));
      vec3 lumaT = vec3(dot(mediaT.rgb, vec3(.33)) + dot(lontanoT.rgb, vec3(.33))) * 1.55;
      diffuseColor.rgb *= mix(vicinoT.rgb, mix(vicinoT.rgb, vec3(.36, .275, .17), .62), distT) * mix(vec3(1.), .32 + lumaT * 1.15, .85) * .80 * (.80 + .45 * N3(vPm * .22) * N3(vPm * 1.1 + 5.) + .12 * N3(vPm * .035));
      { float maE = vErba + (N3(vPm * .16 + 11.) - .5) * .55 + (N3(vPm * .9 + 3.) - .5) * .40 + (N3(vPm * 5. + 1.) - .5) * .22, kE = smoothstep(.24, .62, maE); vec3 pE = esT(prato).rgb / vec3(0.216, 0.239, 0.059);
        // Campi di cereali: solchi lungo le curve di livello, che si vedono finché lo schermo li distingue
        float cE = smoothstep(.35, .65, vUso.x + (N3(vPm * .7 + 7.) - .5) * .5), aE = dot(vPm.xz, vec2(- vUso.z, vUso.w) / max(length(vUso.zw), .1)), fE = fwidth(aE), sE = .5 + .5 * sin(aE * 7.854), gE = .5 + .5 * sin(aE * .9 + N3(vPm * .03) * 5.);
        vec3 granoE = mix(vec3(.096, .148, .038), vec3(.400, .285, .100), smoothstep(.2, .8, vUso.y + (N3(vPm * .045 + 3.) - .5) * .3)) * (.80 + .22 * gE) * mix(1., .55 + .6 * sE, smoothstep(.5, .1, fE)) * (.75 + .5 * N3(vPm * .5));
        pE = mix(pE, vec3(1.), .25 + distT * .6) * mix(prateria(vPm) * mix(vec3(1.), vColor.rgb, .35), granoE, cE); diffuseColor.rgb = mix(diffuseColor.rgb, pE, max(kE * .90, cE)); }`);
    // Sponda: pietra e ciottoli verso l'acqua, terra ed erba verso fuori; bagnato fin dove l'acqua arriva
    if (sponda) { s.uniforms.greto = { value: greto.map }; s.uniforms.gretoA = { value: greto.arm }; s.vertexShader = s.vertexShader.replace('varying float vErba;', 'varying float vErba; attribute vec2 riva, uvR; varying vec2 vRiva, vUvR;').replace('vErba = erba;', 'vErba = erba; vRiva = riva; vUvR = uvR;');
      const f = (a, b) => { if (!s.fragmentShader.includes(a)) throw new Error('sponda: manca ' + a); s.fragmentShader = s.fragmentShader.replace(a, b); };
      f('uniform sampler2D prato;', 'uniform sampler2D prato, greto, gretoA; varying vec2 vRiva, vUvR; float bagnaR = 0., hR = 0., kR = 0.;');
      f('#include <color_fragment>', `hR = texture2D( gretoA, vUvR ).b; kR = smoothstep( .32, .68, vRiva.x + ( hR - .5 ) * .6 + ( N3( vPm * 3. ) - .5 ) * .5 ); bagnaR = smoothstep( .15, -.02, vRiva.y + ( N3( vPm * 2.3 ) - .5 ) * .18 );
        diffuseColor.rgb = mix( diffuseColor.rgb, texture2D( greto, vUvR ).rgb * vec3( 1.02, .97, .88 ) / max( vColor.rgb, .3 ), kR ) * mix( 1., .50, bagnaR );\n#include <color_fragment>`);
      f('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, .30, bagnaR * .85 );');
      f('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float dt = dot( sx, r1 ); vec3 gd = sign( dt ) * ( dFdx( hR ) * r1 + dFdy( hR ) * r2 ) * .055 * kR; normal = normalize( abs( dt ) * normal - gd ); }`); }
  };
  return conStrade(mat);
}
export function creaTerreno() {
  const mat = materialeTerreno(), g = new THREE.Group(); g.add(mesh(vicino, mat, false), mesh(lontano, mat, true)); return g;
}
