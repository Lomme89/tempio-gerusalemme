// Erba, cereali, fiori e sassi attorno all'osservatore: celle fisse nel mondo, riempite man mano che ci si sposta.
// Lontano restano meno fili, ma più larghi: la superficie coperta è quella (Cook e altri, «Stochastic simplification of aggregate detail», SIGGRAPH 2007; per l'erba Jahrmann e Wimmer,
// «Responsive real-time grass rendering», I3D 2017). Il colore alla radice è quello del terreno (PRATERIA), i ciuffi vicini pendono dalla stessa parte.
import { distPiede } from './piede.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { quota, fbm, campiona, ombraRadente, PRATERIA } from './terreno.js';
import { campo } from './campagna.js';
import { inPoligono } from './citta.js';
import { suStrada } from './abitato.js';
import { fogliame, RUMORE, RUMORE3 } from './invecchia.js';
import { aggancia, carica, conta, inVista } from './schiera.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { inAcqua } from './pianta.js';
import { daCartina, MURA_PX, GRANDE_CORTILE as G, SCALINATA as S, TERRAZZE } from './geo.js';
const CELLA = 10, LATO = 18, mura = MURA_PX.map(p => daCartina(...p));
const h = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
const vietato = (x, z) => (x > G.x0 - 3 && x < G.x1 + 3 && z > G.z0 - 3 && z < G.z1 + 3) || (x > S.x0 - 2 && x < S.x1 + 2 && z > S.z0 && z < S.z1);

const geo = (p, n, c, i) => { const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); if (i) g.setIndex(i); return g; }, caso = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** Chiazza d'erba: fili sottili che si curvano (cinque vertici) da vicino, un triangolo solo più lontano. */
function ciuffo(fili, largo = 1, curvo = true, raggio = .34) {
  const p = [], c = [], n = [], q = [], r = caso(5);
  for (let i = 0; i < fili; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * raggio, l = (.09 + .20 * r() ** 1.6) * (1.15 - .45 * d / raggio), b = (.0026 + r() * .0026) * largo, pende = l * (.25 + r() * .75), x = Math.cos(a) * d, z = Math.sin(a) * d, a2 = (r() - .5) * 2.6, dx = Math.cos(a2), dz = Math.sin(a2), v = .78 + r() * .5, secco = r() < .14 ? [1.75, 1.25, 1.7] : [1, 1, 1], k = p.length / 3;
    const Q = curvo ? [[x - dz * b, 0, z + dx * b, .34], [x + dz * b, 0, z - dx * b, .34], [x + dx * pende * .32 - dz * b * .85, l * .62, z + dz * pende * .32 + dx * b * .85, 1.05], [x + dx * pende * .32 + dz * b * .85, l * .62, z + dz * pende * .32 - dx * b * .85, 1.05], [x + dx * pende, l, z + dz * pende, 1.35]] : [[x - dz * b, 0, z + dx * b, .50], [x + dz * b, 0, z - dx * b, .50], [x + dx * pende * .8, l, z + dz * pende * .8, 1.25]];
    for (const [X, Y, Z, t] of Q) { p.push(X, Y, Z); n.push(dx * .28, .92, dz * .28); c.push(...secco.map(w => w * v * t)); } q.push(...(curvo ? [0, 1, 2, 1, 3, 2, 2, 3, 4] : [0, 1, 2]).map(e => e + k)); }
  return geo(p, n, c, q);
}
/** Cereali in file (orzo alto circa un metro, WOL «Orzo»): culmo, una foglia, spiga con le reste. Il colore viene dalla copia. */
function spighe(fili, largo = 1, intere = true) {
  const p = [], c = [], n = [], q = [], r = caso(11), tri = (a, b, d, ca, cb, cd) => { const k = p.length / 3; p.push(...a, ...b, ...d); for (const x of [ca, cb, cd]) { c.push(x, x, x); n.push(0, .94, .34); } q.push(k, k + 1, k + 2); };
  for (let i = 0; i < fili; i++) { const x = (r() - .5) * .8, z = (Math.floor(r() * 4) - 1.5) * .2 + (r() - .5) * .07, l = .58 + r() * .24, a = r() * 6.28, dx = Math.cos(a), dz = Math.sin(a), b = .0035 * largo, in_ = .05 + r() * .10, v = .8 + r() * .4, t = [x + dx * in_, l, z + dz * in_];
    if (!intere) { tri([x - dz * b * 3, .05, z + dx * b * 3], [x + dz * b * 3, .05, z - dx * b * 3], [t[0], l + .06, t[2]], .42 * v, .42 * v, 1.5 * v); continue; }
    tri([x - dz * b, 0, z + dx * b], [x + dz * b, 0, z - dx * b], t, .35 * v, .35 * v, .95 * v); for (const [q_, g, lf] of [[.28, 1.9, .24], [.58, -1.4, .20]]) { const ex = Math.cos(a + g), ez = Math.sin(a + g), e = [x + dx * in_ * q_, l * q_, z + dz * in_ * q_]; tri([e[0], e[1] - .008, e[2]], [e[0], e[1] + .008, e[2]], [e[0] + ex * lf * .6, e[1] + lf * .75, e[2] + ez * lf * .6], .55 * v, .6 * v, .95 * v); }
    const s = .0055, m = [t[0] + dx * .025, l + .05, t[2] + dz * .025], f = [t[0] + dx * .07, l + .14 + r() * .04, t[2] + dz * .07]; tri([m[0] - dz * s, m[1], m[2] + dx * s], t, [m[0] + dz * s, m[1], m[2] - dx * s], 1.2 * v, 1 * v, 1.2 * v); tri([m[0] - dz * s, m[1], m[2] + dx * s], [m[0] + dz * s, m[1], m[2] - dx * s], f, 1.15 * v, 1.15 * v, 1.3 * v); }
  return geo(p, n, c, q);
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
    { n: 430, gradi: [[11, ciuffo(42), 1], [22, ciuffo(24, 1.5, false), 1], [42, ciuffo(12, 2.4, false), 1], [1e9, ciuffo(7, 5, false, .5), 3]], mat: fogliame(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), .26), ombra: false, erba: true },
    { n: 26, gradi: [[1e9, sasso(), 1]], mat: new THREE.MeshStandardMaterial({ color: 0xb09a78, roughness: .95 }), ombra: true },
    { n: 16, gradi: [[45, fiori(), 1]], mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), ombra: false, fiore: true },
    { n: 190, gradi: [[12, spighe(56), 1], [42, spighe(24, 1.5, false), 1], [1e9, spighe(12, 2.9, false), 2]], mat: fogliame(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), .35), ombra: false, grano: true }];
  const g = new THREE.Group(), occhio = { value: new THREE.Vector3() }, piena = new Array(LATO * LATO).fill(''), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  for (const t of tipi) {
    // Le celle tengono i dati compatti; nei buffer della GPU va solo ciò che si vede, col dettaglio che la distanza merita
    t.celle = Array.from({ length: LATO * LATO }, () => ({ n: 0, m: new Float32Array(t.n * 16), c: new Float32Array(t.n * 3) }));
    t.gradi = t.gradi.map(([fino, geo, ogni]) => { const i = new THREE.InstancedMesh(geo, t.mat, Math.ceil(t.n / ogni) * LATO * LATO); i.castShadow = t.ombra; i.receiveShadow = true; i.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(i.count * 3), 3); g.add(aggancia(i)); return { fino, ogni, i, n: 0 }; });
    const prima = t.mat.onBeforeCompile; t.mat.onBeforeCompile = s => { prima?.call(t.mat, s); s.uniforms.occhio = occhio; if (t.erba) s.uniforms.rumore3 = RUMORE3; s.vertexShader = ombraRadente(s.vertexShader);
      s.vertexShader = 'uniform vec3 occhio;\n' + (t.erba ? 'precision highp sampler3D;' + RUMORE + PRATERIA + '\n' : '') + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>' + (t.erba ? '\nvColor.rgb *= prateria( instanceMatrix[ 3 ].xyz );' : ''))
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n{ float u = fract( sin( dot( instanceMatrix[ 3 ].xz, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ), d = ${R.toFixed(1)} * ( .30 + .62 * u ); transformed *= 1. - smoothstep( d * .82, d, distance( instanceMatrix[ 3 ].xz, occhio.xz ) ); }`); }; // spariscono una per una, non tutte insieme
    const k = 'suolo' + t.n; t.mat.customProgramCacheKey = () => k;
  }
  function riempi(ci, cj, slot) {
    const P = [], campoDi = (x, z) => P[Math.min(3, (x / CELLA - ci) * 4 | 0) * 4 + Math.min(3, (z / CELLA - cj) * 4 | 0)]; for (let i = 0; i < 16; i++) P.push(campo((ci + ((i >> 2) + .5) / 4) * CELLA, (cj + ((i & 3) + .5) / 4) * CELLA)); const semina = c => (c.t === 'orzo' || c.t === 'grano') && c.bordo > 1.6, coltivato = P.some(semina), E = [0, 1].map(i => [0, 1].map(j => campiona((ci + i) * CELLA, (cj + j) * CELLA).e));
    for (const [ti, t] of tipi.entries()) { const ce = t.celle[slot]; ce.n = 0; if (t.grano && !coltivato) continue;
      for (let k = 0; k < t.n; k++) {
        let x = (ci + h(ci, cj, k + ti * 500)) * CELLA, z = (cj + h(cj, ci, k + 91 + ti * 500)) * CELLA; const r = h(ci + k, cj, 3 + ti); let ok = !vietato(x, z) && !suStrada(x, z, ti === 1 ? -.1 : -.35 + r * .9) && !inAcqua(x, z, ti === 1 ? .6 : .2);
        if (ok && t.grano) { const c = campoDi(x, z); if (!(ok = semina(c) && !inPoligono([x, z], mura))) continue; const S_ = Math.sin(c.d), C_ = Math.cos(c.d), a = -S_ * x + C_ * z, b = Math.round(a / .8) * .8 - a; x -= S_ * b; z += C_ * b; }
        else if (ok && distPiede(x, z) > -.3) { const pie = distPiede(x, z), dentro = inPoligono([x, z], mura), f = fbm(x / 9 + 3, z / 9 + ti * 40); ok = ti === 2 ? f > .52 && r < .55 : dentro ? r < (ti ? .35 : 1) : ti ? f > .42 || r < .25 || suStrada(x, z, 1.1) : !0;
          if (ok && !ti) { const c = campoDi(x, z), u = x / CELLA - ci, v = z / CELLA - cj, e = (E[0][0] * (1 - u) + E[1][0] * u) * (1 - v) + (E[0][1] * (1 - u) + E[1][1] * u) * v; ok = (r < (e - .22 + (f - .5) * .7) * 2.4 && !(dentro && pie < .8 && r > .2) || !dentro && pie < 1.1 && r < f * 1.25 && !suStrada(x, z, 1.2)) && !(semina(c) && !dentro); if (c.t === 'bosco' && c.bordo > 3) ok &&= r < .45; } else if (ok && ti === 2) ok = dentro || !semina(campoDi(x, z)); }
        if (!ok || distPiede(x, z) < -.3) continue;
        const y = quota(x, z), w = h(k, ci, cj + 7), c = t.grano && campoDi(x, z), s = t.grano ? (c.t === 'orzo' ? 1.05 : .85) * (.85 + .3 * w) : t.fiore ? .8 + r * .6 : ti ? .025 + .30 * w ** 5 + .03 * r : (.42 + 1.15 * fbm(x / 4 + 9, z / 4) ** 1.5 + (w > .96 ? .5 : 0)) * (.8 + .4 * w) * 1.25;
        q.setFromEuler(e.set(ti === 1 ? (r - .5) * .5 : 0, t.grano ? -c.d : t.erba ? fbm(x / 7, z / 7 + 30) * 14 + (w - .5) * 1.6 : r * 40, 0)); M.compose(v.set(x, y - (ti === 1 ? s * .12 : .01), z), q, ti === 1 ? sc.set(s * (1 + r * .6), s, s) : t.erba ? sc.set(.75 + s * .25, s, .75 + s * .25) : sc.setScalar(s));
        if (ti !== 1) { const gx = (quota(x + .6, z) - quota(x - .6, z)) / 1.2, gz = (quota(x, z + .6) - quota(x, z - .6)) / 1.2, m = M.elements; m[1] = gx * m[0] + gz * m[2]; m[9] = gx * m[8] + gz * m[10]; } // la chiazza segue il pendio, i fili restano dritti
        M.toArray(ce.m, ce.n * 16); const l = .75 + .5 * h(k, cj, ci), o = c && Math.min(1, Math.max(0, (c.t === 'orzo' ? .75 + .25 * c.r : .12 + .25 * c.r) * 1.67 - .33)); (t.grano ? col.setRGB(...[.10 + .36 * o, .165 + .165 * o, .034 + .081 * o].map(v => v * l * 1.1)) : t.fiore ? col.setRGB(...[[.72, .05, .04], [.80, .78, .70], [.78, .58, .06], [.42, .22, .55]][Math.floor(h(ci, cj, 8) * 2.2 + h(k, ci, cj) * 1.79)]) : t.erba ? col.setScalar(l) : col.setRGB(l, l * (.96 + .06 * r), l * (.88 + .16 * r))).toArray(ce.c, ce.n * 3); ce.n++;
      }
    }
  }
  /** Vero se qualcosa è cambiato (serve a ricominciare l'accumulo). */
  function aggiorna(cam, tutto) {
    occhio.value.copy(cam.position); g.visible = cam.position.y - quota(cam.position.x, cam.position.z) < 90; if (!g.visible) return false;
    const c0 = Math.round(cam.position.x / CELLA) - LATO / 2, c1 = Math.round(cam.position.z / CELLA) - LATO / 2; let fatti = 0;
    for (let i = c0; i < c0 + LATO; i++) for (let j = c1; j < c1 + LATO; j++) { const slot = ((i % LATO) + LATO) % LATO * LATO + ((j % LATO) + LATO) % LATO, k = i + ',' + j; if (piena[slot] !== k && (tutto || fatti < 4)) { piena[slot] = k; riempi(i, j, slot); fatti++; } }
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
