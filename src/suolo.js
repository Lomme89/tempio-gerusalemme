// Erba secca e sassi attorno all'osservatore: celle fisse nel mondo, riempite man mano che ci si sposta.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { quota, fbm } from './terreno.js';
import { inPoligono } from './citta.js';
import { suStrada } from './abitato.js';
import { fogliame } from './invecchia.js';
import { aggancia, carica, conta, inVista } from './schiera.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { inAcqua } from './pianta.js';
import { daCartina, MURA_PX, GRANDE_CORTILE as G, SCALINATA as S, TERRAZZE } from './geo.js';
const CELLA = 10, LATO = 18, mura = MURA_PX.map(p => daCartina(...p));
const h = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
const vietato = (x, z) => (x > G.x0 - 3 && x < G.x1 + 3 && z > G.z0 - 3 && z < G.z1 + 3) || (x > S.x0 - 2 && x < S.x1 + 2 && z > S.z0 && z < S.z1);

function ciuffo(steli = 18, largo = 1) {
  const p = [], c = [], n = []; let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < steli; i++) {
    const a = r() * 6.28, d = r() * .13, l = .10 + r() * .26, b = (.0035 + r() * .004) * largo, in_ = .05 + r() * .20, x = Math.cos(a) * d, z = Math.sin(a) * d, a2 = a + (r() - .5) * 1.6, dx = Math.cos(a2), dz = Math.sin(a2), t = .75 + r() * .45, v = r() < .72 ? [.50, .66, .27] : [.98, .88, .50];
    const q = [[x - dz * b, 0, z + dx * b], [x + dz * b, 0, z - dx * b], [x + dx * in_ * .4 - dz * b * .7, l * .6, z + dz * in_ * .4 + dx * b * .7], [x + dx * in_ * .4 + dz * b * .7, l * .6, z + dz * in_ * .4 - dx * b * .7], [x + dx * in_, l, z + dz * in_]], k = [.42, .42, .85, .85, 1.1];
    for (const e of [0, 1, 2, 1, 3, 2, 2, 3, 4]) { p.push(...q[e]); n.push(dx * .25, .95, dz * .25); c.push(...v.map(w => w * t * k[e])); }
  }
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g;
}
// Anemoni e margherite di primavera ("gigli del campo", Mt 6:28): piccoli gruppi
function fiori() {
  const p = [], c = [], n = []; let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9; i++) { const x = (r() - .5) * .8, z = (r() - .5) * .8, h = .09 + r() * .12, R = .016 + r() * .012, t = [x + (r() - .5) * .04, h, z + (r() - .5) * .04]; for (const e of [[x - .002, 0, z], [x + .002, 0, z], t]) { p.push(...e); n.push(0, 1, 0); c.push(.10, .17, .04); }
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, b = (k + 1) / 6 * 6.283; for (const [e, l] of [[t, .25], [[t[0] + Math.cos(a) * R, h + .007, t[2] + Math.sin(a) * R], 1], [[t[0] + Math.cos(b) * R, h + .007, t[2] + Math.sin(b) * R], 1]]) { p.push(...e); n.push(0, 1, 0); c.push(l, l, l); } } }
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g;
}
function sasso() {
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = .78 + .5 * fbm(v.x * 1.7 + 5 + v.y, v.z * 1.7 + 9 - v.y); v.multiplyScalar(k); v.y = Math.max(-.35, v.y * .62); p.setXYZ(i, v.x, v.y, v.z); }
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); const u = mergeVertices(g, 1e-3); u.computeVertexNormals(); return u;
}
export function creaSuolo() {
  const R = CELLA * LATO / 2, tipi = [
    { n: 430, geo: ciuffo(), gradi: [[20, ciuffo(), 1], [44, ciuffo(6, 2.2), 1], [1e9, ciuffo(3, 4), 2]], mat: fogliame(new THREE.MeshStandardMaterial({ color: 0xa39a66, vertexColors: true, roughness: 1, side: THREE.DoubleSide }), .4), ombra: false },
    { n: 26, geo: sasso(), gradi: [[1e9, sasso(), 1]], mat: new THREE.MeshStandardMaterial({ color: 0xb09a78, roughness: .95 }), ombra: true },
    { n: 16, geo: fiori(), gradi: [[45, fiori(), 1]], mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), ombra: false, fiore: true }];
  const g = new THREE.Group(), occhio = { value: new THREE.Vector3() }, piena = new Array(LATO * LATO).fill(''), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  for (const t of tipi) {
    // Le celle tengono i dati compatti; nei buffer della GPU va solo ciò che si vede, col dettaglio che la distanza merita
    t.celle = Array.from({ length: LATO * LATO }, () => ({ n: 0, m: new Float32Array(t.n * 16), c: new Float32Array(t.n * 3) }));
    t.gradi = t.gradi.map(([fino, geo, ogni]) => { const i = new THREE.InstancedMesh(geo, t.mat, Math.ceil(t.n / ogni) * LATO * LATO); i.castShadow = t.ombra; i.receiveShadow = true; i.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(i.count * 3), 3); g.add(aggancia(i)); return { fino, ogni, i, n: 0 }; });
    const prima = t.mat.onBeforeCompile; t.mat.onBeforeCompile = s => { prima?.call(t.mat, s); s.uniforms.occhio = occhio;
      s.vertexShader = 'uniform vec3 occhio;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed *= 1. - smoothstep( ${(R * .55).toFixed(1)}, ${(R * .95).toFixed(1)}, distance( instanceMatrix[ 3 ].xz, occhio.xz ) );`); };
    const k = 'suolo' + t.n; t.mat.customProgramCacheKey = () => k;
  }
  function riempi(ci, cj, slot) {
    for (const [ti, t] of tipi.entries()) { const ce = t.celle[slot]; ce.n = 0;
      for (let k = 0; k < t.n; k++) {
        const x = (ci + h(ci, cj, k + ti * 500)) * CELLA, z = (cj + h(cj, ci, k + 91 + ti * 500)) * CELLA, r = h(ci + k, cj, 3 + ti); let ok = !vietato(x, z) && !suStrada(x, z, ti === 1 ? -.1 : -.35 + r * .9) && !inAcqua(x, z, ti === 1 ? .6 : .2);
        if (ok) { const dentro = inPoligono([x, z], mura), f = fbm(x / 9 + 3, z / 9 + ti * 40); ok = ti === 2 ? f > .52 && r < .55 : dentro ? r < (ti ? .35 : (f - .18) * 1.5) : ti ? f > .42 || r < .25 || suStrada(x, z, 1.1) : r < (f - .22) * 3.2; }
        if (!ok) continue;
        const y = quota(x, z), s = ti === 2 ? .8 + r * .6 : ti ? .025 + .30 * h(k, ci, cj + 7) ** 5 + .03 * r : .75 + .9 * h(k, ci, cj + 7);
        q.setFromEuler(e.set(ti === 1 ? (r - .5) * .5 : 0, r * 40, 0)); M.compose(v.set(x, y - (ti === 1 ? s * .12 : .01), z), q, ti === 1 ? sc.set(s * (1 + r * .6), s, s) : sc.setScalar(s)).toArray(ce.m, ce.n * 16);
        const l = .75 + .5 * h(k, cj, ci); (t.fiore ? col.setRGB(...[[.72, .05, .04], [.80, .78, .70], [.78, .58, .06], [.42, .22, .55]][Math.floor(h(ci, cj, k + 8) * 3.99)]) : col.setRGB(l, l * (.96 + .06 * r), l * (.88 + .16 * r))).toArray(ce.c, ce.n * 3); ce.n++;
      }
    }
  }
  /** Vero se qualcosa è cambiato (serve a ricominciare l'accumulo). */
  function aggiorna(cam, tutto) {
    occhio.value.copy(cam.position); g.visible = cam.position.y - quota(cam.position.x, cam.position.z) < 90; if (!g.visible) return false;
    const c0 = Math.round(cam.position.x / CELLA) - LATO / 2, c1 = Math.round(cam.position.z / CELLA) - LATO / 2; let fatti = 0;
    for (let i = c0; i < c0 + LATO; i++) for (let j = c1; j < c1 + LATO; j++) { const slot = ((i % LATO) + LATO) % LATO * LATO + ((j % LATO) + LATO) % LATO, k = i + ',' + j; if (piena[slot] !== k && (tutto || fatti < 14)) { piena[slot] = k; riempi(i, j, slot); fatti++; } }
    if (fatti) sporco = true; return fatti > 0;
  }
  let sporco = true;
  /** Ricompone i buffer con le celle in vista. Da chiamare quando le schiere si ricalcolano. */
  function componi(cam, serve) {
    if (!g.visible || !(serve || sporco)) return; sporco = false; const c = cam.position;
    for (const t of tipi) { for (const q of t.gradi) q.n = 0;
      for (let s = 0; s < piena.length; s++) { const ce = t.celle[s]; if (!ce.n) continue; const [i, j] = piena[s].split(','), x = (+i + .5) * CELLA, z = (+j + .5) * CELLA, d = Math.hypot(x - c.x, z - c.z); if (d > R || !inVista(x, ce.m[13], z, 9)) continue; const q = t.gradi.find(q => d < q.fino); if (!q) continue; const A = q.i.instanceMatrix.array, B = q.i.instanceColor.array;
        if (q.ogni === 1) { A.set(ce.m.subarray(0, ce.n * 16), q.n * 16); B.set(ce.c.subarray(0, ce.n * 3), q.n * 3); q.n += ce.n; } else for (let k = 0; k < ce.n; k += q.ogni) { A.set(ce.m.subarray(k * 16, k * 16 + 16), q.n * 16); B.set(ce.c.subarray(k * 3, k * 3 + 3), q.n * 3); q.n++; } }
      for (const q of t.gradi) { carica(q.i.instanceMatrix, q.n); carica(q.i.instanceColor, q.n); conta(q.i, q.n, 0); } }
  }
  return { gruppo: g, aggiorna, componi };
}
