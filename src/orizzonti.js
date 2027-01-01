// Orizzonti: da terra, case e pendii nascondono gran parte della città. Attorno all'occhio, per ogni direzione e distanza, si tiene quanto è alto
// l'ostacolo più alto incontrato fin lì: ciò che resta sotto non si disegna (ma fa ancora ombra). Nessun dato da scaricare.
// Idea: Downs, Akenine-Möller, Séquin, «Occlusion Horizons for Driving Through Urban Scenery» (I3D 2001).
import { quotaT } from './terreno.js';
const X0 = -260, Z0 = -260, NX = 620, NZ = 1220, RAGGI = 480, ANELLI = 40, R0 = 2.5, KA = Math.log(1.145), FINE = R0 * Math.exp(KA * (ANELLI - 1)), AVANTI = 1.1;
let campo = null, case_ = null, masse = null, H = new Float32Array(RAGGI * ANELLI), T = new Float32Array(RAGGI * ANELLI); export const orizzonti = { attivo: false, spento: false, nascoste: 0 };
const sin = Float32Array.from({ length: RAGGI }, (_, i) => Math.sin(i / RAGGI * 2 * Math.PI)), cos = Float32Array.from({ length: RAGGI }, (_, i) => Math.cos(i / RAGGI * 2 * Math.PI));
const passi = []; for (let r = 1; r < FINE; r += Math.max(.7, r * .035)) passi.push([r, Math.max(0, Math.ceil(Math.log(r / R0) / KA))]);
/** l: [{ m: matrice, alto(x, z): quota del tetto nel sistema della casa, o null }]. */
export const conCase = l => { case_ = l; campo = null; };
/** Mura e palazzi visti dall'alto: f(i, j) = quota sicura della cella, o -1e9 dove sotto c'è un vuoto (porte, portici, tettoie). */
export const conMasse = f => { masse = f; campo = null; };
function prepara() {
  campo = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) campo[j * NX + i] = Math.max(quotaT(X0 + i + .5, Z0 + j + .5) - .25, masse ? masse(i, j) : -1e9);
  for (const { m, alto } of case_ ?? []) { const e = m.elements, k2 = e[0] * e[0] + e[2] * e[2], R = 4.6 * Math.sqrt(k2); // m: solo giro attorno a y e scala
    for (let j = Math.floor(e[14] - R - Z0); j <= e[14] + R - Z0; j++) for (let i = Math.floor(e[12] - R - X0); i <= e[12] + R - X0; i++) { if (i < 0 || j < 0 || i >= NX || j >= NZ) continue; let b = 1e9; // la cella è alta quanto il suo punto più basso
      for (let g = 0; g < 9 && b > -1e8; g++) { const dx = X0 + i + .05 + (g % 3) * .45 - e[12], dz = Z0 + j + .05 + Math.floor(g / 3) * .45 - e[14], y = alto((dx * e[0] + dz * e[2]) / k2, (dx * e[8] + dz * e[10]) / k2); b = y === null ? -1e9 : Math.min(b, y); }
      const k = j * NX + i, Y = e[13] + b * e[5]; if (b > 1.5 && campo[k] < Y) campo[k] = Y; } }
}
function guarda(t, ex, ey, ez) { // tangente dell'orizzonte a ogni anello
  for (let a = 0; a < RAGGI; a++) { let m = -1e3, q = 0; const s = sin[a], c = cos[a], b = a * ANELLI;
    for (const [r, n] of passi) { while (q < n && q < ANELLI) t[b + q++] = m; const i = Math.floor(ex + s * r - X0), j = Math.floor(ez + c * r - Z0); if (i < 0 || j < 0 || i >= NX || j >= NZ) break; const h = campo[j * NX + i] - ey, v = h > 0 ? h / (r + .7) : h / Math.max(r - .7, .3); if (v > m) m = v; }
    while (q < ANELLI) t[b + q++] = m; }
}
const qui = { x: 1e9, y: 0, z: 0, dx: 0, dz: 0 }, prima = { x: 1e9, z: 1e9 };
/** Da chiamare a ogni fotogramma. Vero se ciò che si vede può essere cambiato. */
export function osserva(p) {
  const dentro = !orizzonti.spento && case_ && p.x > X0 + 2 && p.z > Z0 + 2 && p.x < X0 + NX - 2 && p.z < Z0 + NZ - 2 && p.y < quotaT(p.x, p.z) + 22, mx = p.x - prima.x, mz = p.z - prima.z, l = Math.hypot(mx, mz); prima.x = p.x; prima.z = p.z;
  if (!dentro) { const era = orizzonti.attivo; orizzonti.attivo = false; qui.x = 1e9; return era; }
  const a = p.x - qui.x, b = p.z - qui.z, lungo = a * qui.dx + b * qui.dz; if (orizzonti.attivo && Math.abs(p.y - qui.y) < .15 && lungo > -.1 && lungo < (qui.dx || qui.dz ? AVANTI : .1) && Math.hypot(a - lungo * qui.dx, b - lungo * qui.dz) < .12) return false;
  campo ?? prepara(); const va = l > 1e-3 && l < 1.5; qui.x = p.x; qui.y = p.y; qui.z = p.z; qui.dx = va ? mx / l : 0; qui.dz = va ? mz / l : 0;
  // Chi cammina scopre cose dietro gli angoli: si guarda anche dal punto in cui sarà fra poco e si tiene il più basso dei due
  guarda(H, p.x, p.y + .15, p.z); if (va) { guarda(T, p.x + qui.dx * AVANTI, p.y + .15, p.z + qui.dz * AVANTI); for (let i = 0; i < H.length; i++) if (T[i] < H[i]) H[i] = T[i]; }
  return orizzonti.attivo = true;
}
/** Vero se un oggetto di raggio r in (x, z), alto fino a `cima`, sta tutto dietro ad altro. */
export function coperto(x, cima, z, r) {
  if (!orizzonti.attivo) return false; const dx = x - qui.x, dz = z - qui.z, d = Math.sqrt(dx * dx + dz * dz), v = d - r - 1; if (v < R0) return false;
  const n = Math.min(ANELLI - 1, Math.floor(Math.log(v / R0) / KA)), h = cima - qui.y + .1, t = h > 0 ? h / v : h / (d + r), a = (Math.atan2(dx, dz) / (2 * Math.PI) + 1) * RAGGI, w = Math.asin(Math.min(1, (r + .3) / d)) / (2 * Math.PI) * RAGGI;
  for (let i = Math.floor(a - w), f = Math.ceil(a + w); i <= f; i++) if (H[((i % RAGGI) + RAGGI) % RAGGI * ANELLI + n] <= t) return false; orizzonti.nascoste++; return true;
}
