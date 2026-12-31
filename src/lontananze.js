// Lontananze: le alture attorno, il deserto di Giuda, il Mar Morto e i monti di Moab, a bassa risoluzione e con quote vere.
// Per non toccare la precisione della profondità, tutto ciò che è lontano viene avvicinato lungo lo sguardo fra 6500 e 8900 m:
// sullo schermo non cambia nulla, e resa.js ritrova la distanza vera con la formula inversa.
import * as THREE from 'three';
import { quota, fbm, materialeTerreno } from './terreno.js';
import { LAT0, LON0, QUOTA0 } from './geo.js';
const sm = THREE.MathUtils.smoothstep, A = { R: 16000, s: 160 }, B = { R: 75600, s: 900 };
export const K = 15000;
const avvicina = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 mondoL = vec4( transformed, 1. );
    #ifdef USE_INSTANCING
      mondoL = instanceMatrix * mondoL;
    #endif
    mondoL = modelMatrix * mondoL; float dL = distance( mondoL.xz, cameraPosition.xz ); mondoL.y -= dL * dL / 1.47e7; // curvatura della Terra, meno la rifrazione
    vec3 vL = mondoL.xyz - cameraPosition; dL = length( vL ); mvPosition = viewMatrix * vec4( cameraPosition + vL / dL * ( 6500. + 2400. * dL / ( dL + ${K}. ) ), 1. ); gl_Position = projectionMatrix * mvPosition; }`); };
function conAnello(m, chiave) { const prima = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { prima?.call(m, s, r); avvicina(s); }; m.customProgramCacheKey = () => k + chiave; return m; }
const leggi = (g, x, z) => { const n = g.n, u = Math.min(n - 1.001, Math.max(0, (x + g.R) / g.s)), v = Math.min(n - 1.001, Math.max(0, (z + g.R) / g.s)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * n + i, q = g.a; return ((q[k] * (1 - a) + q[k + 1] * a) * (1 - b) + (q[k + n] * (1 - a) + q[k + n + 1] * a) * b) / 10; };

/** buco: metà lato del quadrato già coperto da ciò che sta dentro. */
function anello(g, mat, buco) {
  const n = g.n, pos = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), col = new Float32Array(n * n * 3), erba = new Float32Array(n * n), idx = [], c = new THREE.Color();
  const arida = new THREE.Color(1, .93, .80), verde = new THREE.Color(.80, .84, .60), roccia = new THREE.Color(1.22, 1.15, 1.02), deserto = new THREE.Color(1.42, 1.22, .98), moab = new THREE.Color(1.15, .84, .68), acqua = new THREE.Color(.16, .30, .42);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, x = -g.R + i * g.s, z = -g.R + j * g.s, dentro = Math.max(Math.abs(x), Math.abs(z)) < buco, asl = g.a[k] / 10 + QUOTA0; let y = g.a[k] / 10;
    if (g === B && Math.max(Math.abs(x), Math.abs(z)) < 17200) y = Math.min(y, leggi(A, x, z)) - 25; // l'anello grosso passa sotto a quello fine
    if (dentro) y -= 30;
    pos.set([x, y, z], k * 3); uv.set([x / 5, z / 5], k * 2);
    const l = g.a[k - 1] ?? g.a[k], r = g.a[k + 1] ?? g.a[k], s = g.a[k - n] ?? g.a[k], t = g.a[k + n] ?? g.a[k], pend = Math.hypot(r - l, t - s) / 20 / g.s, media = (l + r + s + t) / 40 - g.a[k] / 10, p = fbm(x / 420 + 7, z / 420), m = fbm(x / 1700, z / 1700 + 3);
    // Piove a ovest dello spartiacque; a est l'aria scende verso il Giordano e in pochi chilometri è deserto
    const secco = sm(x + (m - .5) * 3500, 1800, 6500) * (1 - sm(x, 38000, 46000) * sm(asl, 500, 850) * .6);
    c.copy(arida).lerp(verde, sm(p, .35, .65) * .8).lerp(roccia, sm(pend, .12, .38) * .7).lerp(deserto, secco * .85).lerp(moab, sm(x, 26000, 34000) * sm(asl, -380, 100) * .6).multiplyScalar(.82 + .36 * p);
    let e = (.62 + (p - .5) * 1.3 + (m - .5) * .8 + sm(media, -3, 12) * .3 - sm(pend, .2, .5) * .6) * (1 - secco);
    if (asl < -393 || (x < -30000 && asl <= .5)) { c.copy(acqua); e = 0; }
    col.set([c.r, c.g, c.b], k * 3); erba[k] = THREE.MathUtils.clamp(e, 0, 1);
  }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const x = -g.R + i * g.s, z = -g.R + j * g.s, f = Math.max(Math.abs(x), Math.abs(x + g.s), Math.abs(z), Math.abs(z + g.s)); if (f <= buco - g.s) continue; const k = j * n + i; idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); }
  const b = new THREE.BufferGeometry(); for (const [q, a, d] of [['position', pos, 3], ['uv', uv, 2], ['color', col, 3], ['erba', erba, 1]]) b.setAttribute(q, new THREE.BufferAttribute(a, d)); b.setIndex(idx); b.computeVertexNormals();
  const o = new THREE.Mesh(b, mat); o.frustumCulled = false; o.receiveShadow = o.castShadow = false; return o;
}
// Città dei dintorni, nei luoghi in cui di solito vengono identificate: [nome, latitudine, longitudine, case]
const CITTA = [['Betlemme', 31.7043, 35.2076, 70], ['Ghibea', 31.8233, 35.2312, 45], ['Rama', 31.8536, 35.2333, 45], ['Mizpa', 31.8850, 35.2164, 45], ['Gabaon', 31.8475, 35.1850, 70], ['Anatot', 31.8110, 35.2610, 40], ['Betania', 31.7710, 35.2610, 30]];
function paesi() {
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), tot = CITTA.reduce((a, c) => a + c[3], 0), m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), conAnello(new THREE.MeshStandardMaterial({ color: 0xb79c74, roughness: 1, name: 'paesi' }), 'lontano'), tot), o = new THREE.Object3D(), c = new THREE.Color(); let i = 0;
  for (const [, la, lo, n] of CITTA) for (let k = 0; k < n; k++) { const r = Math.sqrt(rnd()) * (45 + n * 1.3), a = rnd() * 6.283, x = (lo - LON0) * 94680 + Math.cos(a) * r, z = (LAT0 - la) * 110870 + Math.sin(a) * r * .8; o.position.set(x, (Math.max(Math.abs(x), Math.abs(z)) < 2700 ? quota(x, z) : leggi(A, x, z)) - 2, z); o.rotation.y = Math.floor(rnd() * 4) * .4; o.scale.set(9 + rnd() * 7, 5.5 + rnd() * 4, 8 + rnd() * 6); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i++, c.setScalar(.8 + rnd() * .4)); }
  m.frustumCulled = false; return m;
}
export async function creaLontananze() {
  const buf = await (await fetch(`${import.meta.env.BASE_URL}lontananze.bin`)).arrayBuffer(); A.n = 2 * A.R / A.s + 1; B.n = 2 * B.R / B.s + 1; A.a = new Int16Array(buf, 0, A.n * A.n); B.a = new Int16Array(buf, A.n * A.n * 2);
  const g = new THREE.Group(), mat = conAnello(materialeTerreno(), 'lontano'), prima = mat.onBeforeCompile;
  // Alberi e macchia: da qui sono solo punti scuri, più fitti dove il terreno è verde
  mat.onBeforeCompile = (s, r) => { prima(s, r); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ float bosco = smoothstep( .30, .75, N3( vPm * .0045 + 4. ) ) * vErba, punto = smoothstep( .54, .66, N3( vPm * vec3( .085, 0., .085 ) ) ); diffuseColor.rgb *= mix( vec3( 1. ), vec3( .42, .52, .50 ), punto * bosco * .85 ); }'); }; g.add(anello(A, mat, 2720), anello(B, mat, 15300), paesi()); g.name = 'lontananze'; return g;
}
