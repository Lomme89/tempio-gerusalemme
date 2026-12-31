// Quota esatta di ciò che si vede a terra (terreno, lastricati, gradini): triangoli in una griglia, niente raggi.
import * as THREE from 'three';
export function creaQuote(maglie, L = 3) {
  const T = [], celle = new Map(), v = [0, 1, 2].map(() => new THREE.Vector3()), m = new THREE.Matrix4(), ch = (i, j) => i * 8192 + j;
  const metti = (a, b, c) => { const ny = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z); if (Math.abs(ny) < 1e-6) return; const k = T.length; T.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    const i0 = Math.floor(Math.min(a.x, b.x, c.x) / L), i1 = Math.floor(Math.max(a.x, b.x, c.x) / L), j0 = Math.floor(Math.min(a.z, b.z, c.z) / L), j1 = Math.floor(Math.max(a.z, b.z, c.z) / L); if ((i1 - i0) * (j1 - j0) > 4e4) return;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const q = ch(i + 1024, j + 1024); (celle.get(q) ?? celle.set(q, []).get(q)).push(k); } };
  for (const o of maglie) { const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, copie = o.isInstancedMesh ? o.count : 1;
    for (let k = 0; k < copie; k++) { if (o.isInstancedMesh) { o.getMatrixAt(k, m); m.premultiply(o.matrixWorld); } else m.copy(o.matrixWorld); for (let t = 0; t < n; t += 3) { for (let q = 0; q < 3; q++) v[q].fromBufferAttribute(p, ix ? ix.getX(t + q) : t + q).applyMatrix4(m); metti(v[0], v[1], v[2]); } } }
  /** Quota più alta sotto `tetto` nel punto; null se non c'è nulla. */
  return (x, z, tetto = 1e9) => { let y = null; for (const k of celle.get(ch(Math.floor(x / L) + 1024, Math.floor(z / L) + 1024)) ?? []) { const ax = T[k], az = T[k + 2], bx = T[k + 3] - ax, bz = T[k + 5] - az, cx = T[k + 6] - ax, cz = T[k + 8] - az, d = bx * cz - bz * cx, px = x - ax, pz = z - az, u = (px * cz - pz * cx) / d, w = (bx * pz - bz * px) / d; if (u < -1e-4 || w < -1e-4 || u + w > 1.0002) continue; const h = T[k + 1] + (T[k + 4] - T[k + 1]) * u + (T[k + 7] - T[k + 1]) * w; if (h <= tetto && (y === null || h > y)) y = h; } return y; };
}
