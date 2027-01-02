// Attacco a terra: dove un muro tocca il suolo i due materiali si passano qualcosa. Il terreno sa quanto è lontana la costruzione più vicina (terra battuta,
// ombra, erbacce), il muro sa a che quota è il terreno davanti a lui (schizzi di fango, polvere). Idea comune nei giochi: fondere oggetto e terreno leggendo
// la mappa delle altezze, e coprire la linea con detriti. Qui niente sfumature trasparenti: solo colore, così non costa passate in più.
import * as THREE from 'three';
import { quota, quotaT } from './terreno.js';
import { uStrade, MAPPA, DM } from './mappa-strade.js';
import { inPoligono, mura } from './pianta.js';
import { Schiera, prepara } from './schiera.js';
import { uTerra } from './invecchia.js';
import { M } from './materiali.js';
const { X0, Z0, NX, NZ } = MAPPA; let D = null;
/** Metri dalla costruzione più vicina (fino a 4); sotto zero si è dentro. */
export function distPiede(x, z) { if (!D) return 9; const i = Math.floor(x - X0), j = Math.floor(z - Z0); return i < 0 || j < 0 || i >= NX || j >= NZ ? 9 : (D[(j * NX + i) * 4 + 3] / 255 - .25) * DM / .75; }
/** impronte: rettangoli { x, z, ux, uz, a, b, c, d }, u da a a b lungo (ux, uz), w da c a d lungo (-uz, ux). */
export function segnaPiedi(impronte) {
  const t = uStrade.strade.value; D = t.image.data;
  for (const r of impronte) { const A = [[r.a, r.c], [r.b, r.c], [r.b, r.d], [r.a, r.d]].map(([u, w]) => [r.x + r.ux * u - r.uz * w, r.z + r.uz * u + r.ux * w]), xs = A.map(p => p[0]), zs = A.map(p => p[1]);
    for (let j = Math.max(0, Math.floor(Math.min(...zs) - 5 - Z0)); j <= Math.min(NZ - 1, Math.max(...zs) + 5 - Z0); j++) for (let i = Math.max(0, Math.floor(Math.min(...xs) - 5 - X0)); i <= Math.min(NX - 1, Math.max(...xs) + 5 - X0); i++) {
      const x = X0 + i + .5 - r.x, z = Z0 + j + .5 - r.z, u = x * r.ux + z * r.uz, w = -x * r.uz + z * r.ux, p = Math.max(r.a - u, u - r.b), q = Math.max(r.c - w, w - r.d), d = p > 0 && q > 0 ? Math.hypot(p, q) : Math.max(p, q), v = Math.max(0, Math.min(255, Math.round((d / DM * .75 + .25) * 255))), k = (j * NX + i) * 4 + 3; if (v < D[k]) D[k] = v; } }
  t.needsUpdate = true;
  // Quota del terreno a 1 m per i muri
  const nx = 660, nz = 1260, x0 = -290, z0 = -290, a = new Uint16Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) a[j * nx + i] = THREE.DataUtils.toHalfFloat(quotaT(x0 + i + .5, z0 + j + .5));
  const h = new THREE.DataTexture(a, nx, nz, THREE.RedFormat, THREE.HalfFloatType); h.minFilter = h.magFilter = THREE.LinearFilter; h.needsUpdate = true; uTerra.terraH.value = h; uTerra.terraR.value.set(x0, z0, 1 / nx, 1 / nz);
}
/** Pietre cadute ai piedi delle mura: molte piccole contro il muro, poche grandi un po' più in là. linee: impronte con `fuori` = verso esterno (±1). */
export function pietreCadute(linee) {
  let s = 4021; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, g = new THREE.Group(), l = [[], [], []], Q = new THREE.Quaternion(), E = new THREE.Euler();
  const forme = [0, 1, 2].map(k => { const o = new THREE.DodecahedronGeometry(1, 0), p = o.attributes.position, c = (x, y, z) => { const v = Math.sin(Math.round(x * 50) * 12.9 + Math.round(y * 50) * 78.2 + Math.round(z * 50) * 37.7 + k * 5.1) * 43758.5; return v - Math.floor(v); };
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = .72 + c(x, y, z) * .5, q = v => Math.sign(v) * Math.abs(v) ** .7; p.setXYZ(i, q(x) * f, q(y) * f * .8, q(z) * f); } o.computeVertexNormals(); return o; });
  for (const r of linee) { const L = r.b - r.a, n = Math.round(L * (.7 + 4 * rnd() ** 3)); for (let i = 0; i < n; i++) { const u = r.a + rnd() * L, e = -Math.log(1 - rnd() * .97) * .75, dentro = rnd() < .18, w = dentro ? (r.fuori > 0 ? r.c : r.d) - r.fuori * (.15 + e * .5) : (r.fuori > 0 ? r.d : r.c) + r.fuori * (e - .15), x = r.x + r.ux * u - r.uz * w, z = r.z + r.uz * u + r.ux * w, k = dentro ? .07 + rnd() ** 3 * .14 : .09 + rnd() ** 3 * .36 + (rnd() < .06 ? .16 : 0);
    if (distPiede(x, z) < -.9 || r.libero && !r.libero(x, z)) continue; Q.setFromEuler(E.set(rnd() * .7, rnd() * 6.28, rnd() * .7)); l[Math.floor(rnd() * 3)].push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, quota(x, z) + k * .18, z), Q.clone(), new THREE.Vector3(k * (1 + rnd() * .5), k, k)) }); } }
  l.forEach((q, i) => { if (q.length) new Schiera(g, { ...prepara(q, p => p.m, 1.3, 0), gradi: [{ fino: 130, max: 700, parti: [[forme[i], M.sassi, { nome: 'cadute' }]] }] }); }); g.traverse(o => { o.userData.salta = true; }); return g;
}
export const dentroMura = (x, z) => inPoligono([x, z], mura);
