// Acqua: sponde e letto del canale di Ghihon, polla con la grotta, vasche; e lo shader dell'acqua.
// Il tracciato (pianta.js) segue le curve di livello: quasi in piano, come lo descrive WOL (1200001691), poi scende alla piscina.
// L'acqua si disegna dopo l'accumulo dei fotogrammi (resa.js): vede il fondo già pulito e resta viva anche a camera ferma.
import * as THREE from 'three';
import { M, pbr } from './materiali.js';
import { carica } from './modelli.js';
import { canale, vasche, acquaVicina, distVasca, versoGrotta } from './pianta.js';
import { quotaT, spiana, spianaArea, intaglia, materialeTerreno, fbm } from './terreno.js';
import { suStrada } from './strade.js';
const ss = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const nr = (x, z) => fbm(x, z) * 2 - 1;

/** Terreno attorno alle vasche: orlo in piano, cavato a monte e riportato a valle. Prima delle strade. */
export function terreVasche() { for (const v of vasche) { const xs = v.poli.map(p => p[0]), zs = v.poli.map(p => p[1]); spianaArea((x, z) => distVasca(v, x, z) - 3.4, v.orlo, v.sfuma, Math.min(...xs) - 32, Math.max(...xs) + 32, Math.min(...zs) - 32, Math.max(...zs) + 32); } }
/** Una banca in piano lungo il canale. Dopo le strade, che così lo passano a livello. */
export function terreCanale() {
  const q = canale.filter((_, i) => i % 3 === 0); spiana([{ p: q.map(c => [c.x, c.z]), y: q.map(c => c.W + .42), w: 1.2, sfuma: 3.4 }, { p: q.slice(0, 7).map(c => [c.x, c.z]), y: q.slice(0, 7).map(c => c.W + .42), w: 3, sfuma: 3.4 }]);
  for (const v of vasche) { const xs = v.poli.map(p => p[0]), zs = v.poli.map(p => p[1]); spianaArea((x, z) => distVasca(v, x, z) - 2.5, v.orlo, 4, Math.min(...xs) - 9, Math.max(...xs) + 9, Math.min(...zs) - 9, Math.max(...zs) + 9); }
  intaglia({ // dove serve, il terreno a maglia di 5 m diventa fitto e scende sotto il letto
    cella: (x, z) => { const c = acquaVicina(x, z, 7); if (c && c.d - c.w < 4.9) return true; const [lx, ly] = versoGrotta(x, z); if (lx > -9 && lx < 5 && Math.abs(ly) < 6) return true; return vasche.some(v => distVasca(v, x, z) < 4.4); },
    scavo: (x, z) => { let y = 0; const c = acquaVicina(x, z, 7); if (c) y = -1.3 * (1 - ss(.45, 1.2, c.d - c.w)); const [lx, ly] = versoGrotta(x, z); y = Math.min(y, -7 * ss(-4.6, -3.9, lx) * (1 - ss(.2, .9, lx)) * (1 - ss(1.9, 2.5, Math.abs(ly)))); for (const v of vasche) y = Math.min(y, (v.fondo - v.orlo - .5) * (1 - ss(.05, .75, distVasca(v, x, z)))); return y; } });
}

/** Letto e sponde: una fascia che segue l'acqua e muore nel terreno. */
function sponde(campiona) {
  const n = canale.length, A = [0, .45, .8, 1], O = [.10, .30, .80, 1.35, 2.05], pos = [], uv = [], uvR = [], riva = [], col = [], erba = [], idx = [], K = (A.length + O.length) * 2 - 1;
  for (let i = 0; i < n; i++) { const c = canale[i], D = .24 + .07 * nr(c.s * .23, 3) + .30 * ss(1.0, 1.8, c.w) + .10 * (1 - ss(.02, .06, c.pend));
    const arco = []; for (let k = 0; k < K; k++) { const m = k - (K - 1) / 2, s = Math.sign(m), a = Math.abs(m), scoglio = nr(c.s * .55 + 40 * s, 7 * s), fuori = a >= A.length, lar = c.w * (1 + .16 * nr(c.s * .8 + 9 * s, s * 5)); let d = fuori ? lar + O[a - A.length] * (1 + (a < K / 2 - 1 ? .22 * scoglio : 0)) : lar * A[a];
      const x = c.x + c.nx * d * s, z = c.z + c.nz * d * s, T = quotaT(x, z), h = [c.W - D, c.W - D * .93, c.W - D * .55, c.W - .03, c.W + .13 + .05 * scoglio, 0, 0, 0, 0][a], u = nr(x * 1.7, z * 1.7);
      const y = fuori ? (a === 4 ? Math.min(h, T + .02) : T + [.05 + .07 * scoglio, .035, .02, -.12][a - 5]) + (a < 7 ? .05 * u : 0) : h + (a ? .05 : .035) * u;
      pos.push(x, y, z); uv.push(x / 5, z / 5); { const p = pos.length - 6; arco.push(k ? arco[k - 1] + Math.hypot(pos[p] - x, pos[p + 1] - y, pos[p + 2] - z) : 0); uvR.push(arco[k] / 2 + .11 * Math.sin(c.s * .3), c.s / 2); } { const nudo = .5 + .5 * nr(c.s * .21 + 30 * s, 11 * s); riva.push([1, 1, 1, 1, .55 + .45 * nudo, .95 * nudo, .75 * nudo * nudo, .15 * nudo, 0][a], y - c.W); } const q = campiona(x, z); col.push(...q.c); erba.push(a < 5 ? 0 : Math.min(1, q.e + .35 * ss(5, 6, a)));
      if (i < n - 1 && k < K - 1) { const v = i * K + k; idx.push(v, v + 1, v + K, v + 1, v + K + 1, v + K); } } }
  const g = new THREE.BufferGeometry(); for (const [k, a, l] of [['position', pos, 3], ['uv', uv, 2], ['uvR', uvR, 2], ['riva', riva, 2], ['color', col, 3], ['erba', erba, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, l)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(4) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
  const o = new THREE.Mesh(g, materialeTerreno(true)); o.receiveShadow = o.castShadow = true; o.name = 'sponda'; return o;
}

const geoAcqua = (pos, flu, via, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('flusso', new THREE.Float32BufferAttribute(flu, 3)); g.setAttribute('via', new THREE.Float32BufferAttribute(via, 1)); g.setIndex(idx); g.computeVertexNormals(); return g; };
function acquaCanale() { // nastro con la corrente: più svelta e bianca dove la pendenza cresce
  const pos = [], flu = [], via = [], idx = [], K = 7, ult = canale.at(-1), P = vasche[0], righe = canale.map(c => { const v = .22 + 7 * Math.min(c.pend, .16); return { x: c.x, y: c.W, z: c.z, nx: c.nx, nz: c.nz, l: c.w * 1.18 + .1, vx: -c.nz * v, vz: c.nx * v, f: ss(.055, .15, c.pend), via: 0 }; });
  const tx = -ult.nz, tz = ult.nx, salto = ult.W - P.acqua; for (let k = 1; k <= 7; k++) { const t = k / 7, a = .10 + .34 * t; righe.push({ x: ult.x + tx * a, z: ult.z + tz * a, y: ult.W - salto * t * t - .0, nx: ult.nx, nz: ult.nz, l: ult.w * (1.05 + .1 * t), vx: tx * 1.6, vz: tz * 1.6, f: .75 + .25 * t, via: 0 }); }
  for (let k = 1; k <= 8; k++) { const t = k / 8; righe.push({ x: ult.x + tx * (.44 + 3.4 * t), z: ult.z + tz * (.44 + 3.4 * t), y: P.acqua + .012, nx: ult.nx, nz: ult.nz, l: ult.w * (1.15 + 1.6 * t), vx: tx * (1.1 - t), vz: tz * (1.1 - t), f: 1 - t * .85, via: t * t }); }
  righe.forEach((r, i) => { for (let k = 0; k < K; k++) { const u = k / (K - 1) * 2 - 1, lento = 1 - .55 * u * u; pos.push(r.x + r.nx * r.l * u, r.y, r.z + r.nz * r.l * u); flu.push(r.vx * lento, r.vz * lento, r.f * (.75 + .25 * u * u)); via.push(Math.min(1, r.via + (r.via > 0 ? ss(.45, 1, Math.abs(u)) * Math.min(1, r.via * 9) : 0))); if (i < righe.length - 1 && k < K - 1) { const v = i * K + k; idx.push(v, v + 1, v + K, v + 1, v + K + 1, v + K); } } });
  const g = geoAcqua(pos, flu, via, idx); if (g.attributes.normal.getY(3) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); } return g;
}
function vasca(v, g, copie) {
  const forma = new THREE.Shape(v.poli.map(p => new THREE.Vector2(p[0], -p[1]))), pos = [], uv = [], N = v.poli.length, area = THREE.ShapeUtils.area(v.poli.map(p => new THREE.Vector2(p[0], p[1]))), verso = area > 0 ? 1 : -1; let L = 0;
  for (let e = 0; e < N; e++) { const a = v.poli[e], b = v.poli[(e + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, nx = tz * verso, nz = -tx * verso, su = v.orlo + v.muro; // n: verso l'esterno
    const foce = canale.at(-1), nn = v === vasche[0] ? Math.ceil(l / .4) : 1, cima = t => v === vasche[0] && Math.hypot(a[0] + (b[0] - a[0]) * t - foce.x, a[1] + (b[1] - a[1]) * t - foce.z) < foce.w + .12 ? foce.W - .22 : su, w = [[L, su], [L + l, su], [L, v.fondo], [L + l, v.fondo]].map(([s, y]) => [s / v.scala, y / v.scala]);
    for (let i = 0; i < nn; i++) { const [t0, t1] = [i / nn, (i + 1) / nn], y = cima((t0 + t1) / 2), c = [[t0, y], [t1, y], [t0, v.fondo - .3], [t1, v.fondo - .3]]; for (const k of verso > 0 ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2]) { const [t, h] = c[k]; pos.push(a[0] + (b[0] - a[0]) * t, h, a[1] + (b[1] - a[1]) * t); uv.push((L + l * t) / v.scala, h / v.scala); } } L += l;
    if (v.muro > .3) { const f = p => { const r = Math.hypot(p[0] - v.cx, p[1] - v.cz), k = 1 + .55 / r; return [v.cx + (p[0] - v.cx) * k, v.cz + (p[1] - v.cz) * k]; }, c = f(a), d = f(b), r = [[c, su], [d, su], [c, v.orlo - .6], [d, v.orlo - .6]].map(([p, y]) => [p[0], y, p[1]]); for (const k of verso > 0 ? [0, 1, 2, 1, 3, 2] : [0, 2, 1, 1, 2, 3]) { pos.push(...r[k]); uv.push(...w[k]); } }
    const n = Math.max(1, Math.round(l / v.passo)); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, u = canale.at(-1), r = fbm(x * 3.1, z * 3.7); if (Math.hypot(x - u.x, z - u.z) < 1.1 && v === vasche[0]) continue;
      const m = new THREE.Matrix4().makeRotationY(Math.atan2(-tz, tx)).multiply(new THREE.Matrix4().makeScale(l / n / .88, 1 + .3 * r, v.cordolo / 2.4)); m.setPosition(x + nx * (v.cordolo / 2 - .12), su + .02 + .05 * (r - .5), z + nz * (v.cordolo / 2 - .12)); copie.push([i + e, m]); } }
  const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); w.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); w.computeVertexNormals(); const muro = new THREE.Mesh(w, v.muro > .3 ? M.roccia : M.mura);
  const f = new THREE.ShapeGeometry(forma).rotateX(-Math.PI / 2), pu = f.attributes.position; for (let i = 0; i < pu.count; i++) f.attributes.uv.setXY(i, pu.getX(i) / 2, pu.getZ(i) / 2); const fondo = new THREE.Mesh(f, M.greto); fondo.position.y = v.fondo; muro.receiveShadow = fondo.receiveShadow = muro.castShadow = true; g.add(muro, fondo);
  if (v.gradini) { const e = v.gradini[0], a = v.poli[e], b = v.poli[(e + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, nx = -tz * verso, nz = tx * verso, n = Math.ceil((v.orlo - v.fondo) / .27), W = v.gradini[1], cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2; // gradinata per attingere, in larghezza sul lato lungo
    for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const m = new THREE.Matrix4().makeRotationY(Math.atan2(-tz, tx)).multiply(new THREE.Matrix4().makeScale(W / 6 / .88, 2.6, .66 / 2.4)), d = .18 + i * .42, s = (k + .5) / 6 * W - W / 2; m.setPosition(cx + nx * d + tx * s, v.orlo - .20 - i * .27 + .02 * nr(i * 3.1, k * 2.3), cz + nz * d + tz * s); copie.push([i * 5 + k, m]); } }
  const s = new THREE.ShapeGeometry(forma).rotateX(-Math.PI / 2).translate(0, v.acqua, 0); s.deleteAttribute('uv'); return s;
}

export async function creaAcque(campiona, tempio) {
  const pietre = new THREE.Group(), acqua = new THREE.Scene(), mat = shader(), copie = { lastra: [], masso: [] }, prendi = async n => { let g; (await carica('acque/' + n)).scene.traverse(o => { if (o.isMesh && !/_l$/.test(o.name)) { o.updateWorldMatrix(true, false); g ??= o.geometry.clone().applyMatrix4(o.matrixWorld); } }); return g; };
  const [grotta, ...resto] = await Promise.all(['grotta', ...[0, 1, 2].map(i => 'lastra_' + i), ...[0, 1, 2, 3, 4].map(i => 'masso_' + i)].map(prendi)), lastre = resto.slice(0, 3), massi = resto.slice(3);
  const metti = g => { const m = new THREE.Mesh(g, mat); acqua.add(m); return m; }; metti(acquaCanale()); for (const v of vasche) metti(vasca(v, pietre, copie.lastra));
  { const c = canale[versoGrotta.i], p = grotta.attributes.position, buio = new Float32Array(p.count * 3), mr = M.roccia.clone(); for (let i = 0; i < p.count; i++) { const k = 1 - .93 * ss(-.75, -2.7, p.getX(i)) * ss(3, 2.3, p.getY(i)) * ss(2.6, 2.0, Math.abs(p.getZ(i))); buio.fill(k, i * 3, i * 3 + 3); } // in fondo alla grotta la luce del cielo non arriva
    grotta.setAttribute('color', new THREE.BufferAttribute(buio, 3)); mr.onBeforeCompile = M.roccia.onBeforeCompile; mr.customProgramCacheKey = M.roccia.customProgramCacheKey; mr.vertexColors = true; const o = new THREE.Mesh(grotta, mr); o.position.set(c.x, c.W, c.z); o.rotation.y = Math.atan2(-c.nx, -c.nz); o.castShadow = o.receiveShadow = true; o.name = 'grotta'; pietre.add(o); }
  // Massi di sponda; lastroni dove passa una strada e in due tratti coperti
  let seme = 31; const rnd = () => (seme = seme * 16807 % 2147483647) / 2147483647, L = canale.at(-1).s, coperto = c => suStrada(c.x, c.z, 1.2) && c.s > 12 || c.s > L * .27 && c.s < L * .27 + 9 || c.s > L * .56 && c.s < L * .56 + 6.5, T = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let prossima = 0, k = 0;
  for (const c of canale) { const a = Math.atan2(-c.nx, -c.nz) + Math.PI;
    if (coperto(c)) { while (c.s >= prossima) { if (prossima < c.s - 1) prossima = c.s; const y = Math.max(quotaT(c.x + c.nx * 1.1, c.z + c.nz * 1.1), quotaT(c.x - c.nx * 1.1, c.z - c.nz * 1.1)); T.compose(new THREE.Vector3(c.x + c.nz * (c.s - prossima), y + .10, c.z - c.nx * (c.s - prossima)), q.setFromEuler(e.set((rnd() - .5) * .04, a + (rnd() - .5) * .10, Math.atan(c.pend) * -1, 'YXZ')), new THREE.Vector3(1.02, 1, (c.w * 2 + 1.1) / 2.5)); copie.lastra.push([k++, T.clone()]); prossima += [.80, .90, .98][(k - 1) % 3]; } continue; }
    for (const s of [-1, 1]) { const r = rnd(), polla = c.w > 1.1; if (r > (polla ? .8 : .62 + .5 * nr(c.s * .12, s * 9))) continue; const grosso = rnd() < .10, d = c.w * (1 + .1 * nr(c.s, s)) + .10 + rnd() * .42 + (grosso ? .3 : 0), x = c.x + c.nx * d * s, z = c.z + c.nz * d * s, sc = grosso ? .75 + rnd() * .6 : .7 + rnd() * .9, y = Math.min(quotaT(x, z), c.W + .42) + .01 * sc - .16 * ss(.5, .1, d - c.w); if (c.s < 4.4 || c.s > L - 2.2 || suStrada(x, z, .3)) continue;
      T.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set((rnd() - .5) * .3, rnd() * 6.28, (rnd() - .5) * .3)), new THREE.Vector3(sc, sc * (.8 + rnd() * .4), sc)); copie.masso.push([grosso ? 2 + Math.floor(rnd() * 2) : rnd() < .72 ? 4 : Math.floor(rnd() * 2), T.clone()]); } }
  for (const [l, geo] of [[copie.lastra, lastre], [copie.masso, massi]]) { const gruppi = new Map(); for (const [t, m] of l) { const z = Math.floor(m.elements[14] / 90), key = t % geo.length + ',' + z; (gruppi.get(key) ?? gruppi.set(key, []).get(key)).push(m); }
    for (const [key, ms] of gruppi) { const i = new THREE.InstancedMesh(geo[+key.split(',')[0]], M.roccia, ms.length); ms.forEach((m, j) => i.setMatrixAt(j, m)); i.castShadow = i.receiveShadow = true; i.computeBoundingSphere(); i.name = 'sponda'; pietre.add(i); } }
  // Mare di metallo fuso e bacini dei carrelli: la stessa acqua, ferma
  tempio.updateMatrixWorld(true); const sacre = new THREE.Group(), via = []; tempio.traverse(o => { if (o.isMesh && o.material === M.acqua) via.push(o); }); for (const o of via) { const w = o.matrixWorld.clone(); o.removeFromParent(); o.material = mat; o.matrixAutoUpdate = false; o.matrix.copy(w); sacre.add(o); } acqua.add(sacre); acqua.updateMatrixWorld(true);
  return { sponda: sponde(campiona), pietre, acqua, sacre, mat, canale, vasche };
}

/** Increspature: somma di onde che si ripetono, in una texture. rg: pendenza, b: altezza, a: grana per la schiuma. */
function onde(N = 256) {
  const h = new Float32Array(N * N), d = new Uint8Array(N * N * 4), TAU = Math.PI * 2; let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, l = []; for (let i = 0; i < 46; i++) { const k = 2 + 15 * r() ** 1.5, a = r() * TAU, u = Math.round(Math.cos(a) * k), v = Math.round(Math.sin(a) * k), m = Math.hypot(u, v) || 1; l.push([u, v, r() * TAU, 1 / m ** 1.25]); }
  const S = new Float32Array(N); for (let i = 0; i < N; i++) S[i] = Math.sin(i / N * TAU); for (const [u, v, f, a] of l) { const F = Math.round(f / TAU * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const w = S[((u * x + v * y + F) % N + N) % N]; h[y * N + x] += a * (1 - Math.abs(w)) ** 1.6; } }
  let m = 1e9, M_ = -1e9; for (const v of h) { m = Math.min(m, v); M_ = Math.max(M_, v); } const H = (x, y) => (h[((y + N) % N) * N + (x + N) % N] - m) / (M_ - m), b = new Float32Array(N * N).map(r), B = (x, y, p) => { const X = x / p, Y = y / p, i = Math.floor(X), j = Math.floor(Y), c = N / p, q = (a, e) => b[(e % c) * N + a % c], a = X - i, e = Y - j; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - e) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * e; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) d.set([(H(x + 1, y) - H(x - 1, y)) * 900 + 127.5, (H(x, y + 1) - H(x, y - 1)) * 900 + 127.5, H(x, y) * 255, (B(x, y, 16) * .45 + B(x, y, 8) * .33 + B(x, y, 4) * .22) * 255].map(v => Math.max(0, Math.min(255, v))), (y * N + x) * 4);
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
function shader() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, defines: { PASSI: 26 },
    uniforms: { t: { value: 0 }, onde: { value: onde() }, img: { value: null }, luceA: { value: new THREE.Color() }, sole: { value: new THREE.Vector3(0, 1, 0) } /* prof, col, inv, px, pro, cieloAria: collegati da resa.js */ },
    vertexShader: `attribute vec3 flusso; attribute float via; varying vec3 vW,vV,vN,vF; varying float vVia;
      void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
        #ifdef USE_INSTANCING
          p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
        #endif
        p=modelMatrix*p; vW=p.xyz; vN=normalize(mat3(modelMatrix)*n); if(vN.y<0.) vN=-vN; vF=flusso; vVia=via; p=viewMatrix*p; vV=p.xyz; gl_Position=projectionMatrix*p; }`,
    fragmentShader: `varying vec3 vW,vV,vN,vF; varying float vVia; uniform float t; uniform sampler2D onde,img,prof,col; uniform mat4 inv,pro; uniform vec2 px; uniform vec3 sole,luceA; uniform samplerCube cieloAria;
      vec3 P(vec2 c){ vec4 q=inv*vec4(vec3(c,texture2D(prof,c).r)*2.-1.,1.); return q.xyz/q.w; }
      vec4 corre(vec2 p,float T){ float a=fract(t/T),b=fract(t/T+.5); return mix(texture2D(onde,p-vF.xy*(a-.5)*T*SC),texture2D(onde,p+vec2(.37,.61)-vF.xy*(b-.5)*T*SC),abs(1.-2.*a)); } // due letture sfasate: la corrente trascina le onde senza stirarle
      vec3 aria(vec3 d){ return min(textureCube(cieloAria,normalize(vec3(d.x,max(d.y,.015),d.z))).rgb,vec3(20.)); }
      void main(){ vec2 c=gl_FragCoord.xy*px; vec3 pf=P(c); float zw=-vV.z; if(-pf.z<zw-(.010+zw*.0012)) discard;
        float corr=length(vF.xy), calma=1.-smoothstep(.02,.2,corr);
        // Increspature: due scale portate dalla corrente; nelle vasche appena un filo d'aria
        vec2 q=vW.xz*SC; vec4 o1=corre(q,1.6),o2=corre(q*2.7+.3,.9); vec2 g=(o1.rg-.5)*(.10+.42*min(corr,1.3))+(o2.rg-.5)*(.03+.30*min(corr,1.3));
        if(calma>0.){ vec4 a=texture2D(onde,mat2(.8,.6,-.6,.8)*vW.xz*.113+vec2(t*.011,t*.007)),b=texture2D(onde,mat2(.5,-.866,.866,.5)*vW.xz*.271-vec2(t*.009,-t*.012)); float refolo=.35+.9*texture2D(onde,vW.xz*.013+t*.002).b; g=mix(g,(a.rg*1.2+b.rg*.8-1.)*.045*refolo,calma); }
        g*=mix(1.,.35,smoothstep(12.,120.,zw)); vec3 N=normalize(vN+vec3(-g.x,0.,-g.y)), V=normalize(cameraPosition-vW); mat3 vm=mat3(viewMatrix);
        // Il fondo, spostato dalla rifrazione; se il punto spostato sta davanti all'acqua si torna a quello dritto
        float sp=length(pf)-length(vV); vec2 cr=c+(vm*(N-vN)).xy*vec2(pro[0][0],pro[1][1])*.5*min(sp,.6)*.55/zw; vec3 pr=P(cr); if(-pr.z<zw){ cr=c; pr=pf; } sp=clamp(length(pr)-length(vV),0.,6.);
        float giu=sp*max(V.y,.08), alba=dot(luceA,vec3(.33)); vec3 fondo=texture2D(img,cr).rgb; float alSole=clamp((1.-texture2D(col,cr).a)*1.35,0.,1.); alSole*=smoothstep(.02,.10,sole.y);
        vec3 sotto=vW-V*sp; vec2 k=sotto.xz*.75+sole.xz*giu; float c1=corre(k*SC*.6,2.2).b,c2=texture2D(onde,k*.41-vec2(t*.021,t*.013)).b,ca=pow(1.-abs(c1-c2),12.); // caustiche: linee di luce sul fondo, solo dove batte il sole
        fondo*=1.+(ca*1.0-.30)*alSole*smoothstep(.02,.16,giu)*(1.-smoothstep(.9,2.2,giu))*(1.-smoothstep(15.,60.,zw));
        vec3 T=exp(-vec3(.60,.27,.34)*(sp*.6+giu*.6)), cieloSu=aria(vec3(0.,1.,0.)); vec3 torb=vec3(.030,.034,.023)*(luceA*alSole*max(sole.y,0.)*.9+cieloSu*2.2); vec3 x=fondo*T+torb*(1.-T.g);
        // Riflesso: prima ciò che si vede sullo schermo, altrimenti il cielo
        float nv=max(dot(N,V),.02),F=.02+.98*pow(1.-nv,5.); vec3 R=reflect(-V,N); R.y=abs(R.y); vec3 ri=aria(R);
        #if PASSI > 0
          if(F>.03){ vec3 r=vm*R; float l=.12+zw*.012,pa=0.; vec2 h=vec2(-1.); for(int i=0;i<PASSI;i++){ vec3 s=vV+r*l; if(s.z>-.05) break; vec4 e=pro*vec4(s,1.); vec2 v=e.xy/e.w*.5+.5; if(v.x<0.||v.y<0.||v.x>1.||v.y>1.) break; float d=texture2D(prof,v).r,dz=P(v).z-s.z; if(d<1.&&dz>0.){ if(dz<(l-pa)*1.4+.25){ float a=pa,b=l; for(int j=0;j<5;j++){ float m=(a+b)*.5; vec3 u=vV+r*m; vec4 y=pro*vec4(u,1.); vec2 w=y.xy/y.w*.5+.5; if(P(w).z>u.z) b=m; else a=m; h=w; } } break; } pa=l; l*=1.27; }
            if(h.x>=0.){ vec2 b=smoothstep(0.,.08,h)*smoothstep(1.,.92,h); ri=mix(ri,min(texture2D(img,h).rgb,vec3(20.)),b.x*b.y); } }
        #endif
        x=mix(x,ri,F);
        // Il sole che scintilla: lobo largo quanto le onde che da lontano non si distinguono
        vec3 H=normalize(V+sole); float al=.0022+.02*smoothstep(4.,160.,zw)+.006*corr, nh=max(dot(N,H),0.),den=nh*nh*(al-1.)+1.; x+=min(luceA*al/(3.14159*den*den)*(.02+.98*pow(1.-max(dot(V,H),0.),5.))*.25/max(nv,.15),vec3(24.))*max(dot(N,sole),0.)*alSole;
        // Schiuma nei salti e un orlo sottile dove l'acqua lambisce la pietra
        float gr=corre(q*1.35,1.1).a*.6+corre(q*3.3,.7).a*.4, sc=smoothstep(.62,.30,gr+(1.-vF.z)*.62)*smoothstep(.0,.35,vF.z); sc=max(sc,smoothstep(.055,.0,giu)*smoothstep(.45,.62,gr)*.5*smoothstep(.15,.6,corr));
        x=mix(x,vec3(.80,.82,.80)*(luceA*alSole*max(sole.y,.15)*.30+cieloSu*.95),sc*.82);
        x=mix(texture2D(img,c).rgb,x,smoothstep(.0,.035,length(pf)-length(vV))); vec2 vi=c-.5; gl_FragColor=vec4(x*(1.-.28*dot(vi,vi)),1.-vVia); }`.replaceAll('SC', '.85') });
}
