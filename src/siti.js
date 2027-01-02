// Luoghi di lavoro e di sepoltura attorno alla città: aie, torri e strettoi delle vigne, sepolcri, deposito, cisterne, terrapieno.
// Che ci fossero lo dicono le fonti (docs/FONTI.md, "Edifici e luoghi"); posizione, numero e forma sono illustrativi. Modelli: tools/blender/luoghi.py.
import * as THREE from 'three';
import { carica } from './modelli.js';
import { Schiera, prepara } from './schiera.js';
import { Costruttore } from './costruttore.js';
import { M } from './materiali.js';
import { quota, spiana } from './terreno.js';
import { SITI } from './pianta.js';

const MATERIE = { casa: 'pietrame', muro: 'muroCasa', tetto: 'tettoCasa', corteccia: 'trave', paglia: 'frasche', buio: 'buio', roccia: 'rupe', massi: 'massiV' };
const grad = (x, z, d = 5) => [(quota(x + d, z) - quota(x - d, z)) / (2 * d), (quota(x, z + d) - quota(x, z - d)) / (2 * d)];
/** Da chiamare prima di tracciare le vie: il terreno sotto i siti si spiana. */
export function terreSiti() { for (const s of SITI) if (s.piano) { const c = Math.cos(s.r ?? 0), q = Math.sin(s.r ?? 0), L = s.lungo ?? 0; spiana([{ p: Array.from({ length: 9 }, (_, i) => (i - 4) / 4 * L).map(w => [s.x + q * w, s.z + c * w]), w: s.piano, piatta: quota(s.x, s.z), cede: 0, sfuma: s.sfuma ?? 6 }]); } }

/** Terrapieno (2Sa 5:9; 1Re 9:15): gradoni di massi che reggono il fianco est della rocca, sotto il palazzo di Davide. Forma dalla struttura a gradoni scavata in quel punto. */
function terrapieno(c) {
  const { x0, x1, z0, z1 } = SITI.find(s => s.t === 'terrapieno'), N = 26, caso = (a, b) => { const s = Math.sin(a * 91.7 + b * 47.3) * 43758.5; return s - Math.floor(s); };
  const riga = z => { const t = (z - z0) / (z1 - z0) * 2 - 1; return 2.4 * (1 - t * t) - 1.2; }, cima = [], passi = 15; for (let i = 0; i <= N; i++) cima.push(quota(x0 + .2, z0 + (z1 - z0) * i / N)); const y0 = cima.reduce((a, b) => a + b) / (N + 1) + .9;
  for (let k = 0; k < passi; k++) { const a = x0 + k * .92, y = y0 - k * .80; if (a > x1) break;
    for (let i = 0; i < N; i++) { const za = z0 + (z1 - z0) * i / N, zb = z0 + (z1 - z0) * (i + 1) / N, zm = (za + zb) / 2, X = a + riga(zm) + (caso(k, i) - .5) * .16, Y = y + (caso(i, k) - .5) * .12, giu = quota(X + 1, zm); if (Y < giu + .05) continue;
      const g = new THREE.BoxGeometry(2.6, Y - giu + 2.5, zb - za + .05).toNonIndexed(), p = g.attributes.position, rot = Math.atan2(riga(zb) - riga(za), zb - za); for (let v = 0; v < p.count; v++) if (p.getX(v) > 0 && p.getY(v) < 0) p.setX(v, p.getX(v) + .25); g.computeVertexNormals(); c.add('massi', g, X - 1.3, (Y + giu - 2.5) / 2, zm, rot); } }
}

export async function creaSiti({ cisterne = [], torri = [] }) {
  const g = new THREE.Group(), l = {}, metti = (t, x, y, z, r, s = 1) => (l[t] ??= []).push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r), new THREE.Vector3(s, s, s)) }); g.name = 'siti';
  for (const s of SITI) { if (s.t === 'terrapieno') continue; metti(s.t, s.x, quota(s.x, s.z) + (s.su ?? 0), s.z, s.r ?? 0); }
  for (const [x, z] of cisterne) metti('cisterna', x, quota(x, z) + .06, z, x * 7 % 6.28);
  for (const [x, z, sx, sz, r] of torri) { const giu = Math.sin(r) * 1.9, av = Math.cos(r) * 1.9; metti('torre', x, Math.max(quota(x, z), quota(x + giu, z + av)) + .1, z, r); metti('strettoio', sx, Math.max(...[[0, 0], [2, 1], [-2, 1], [2, -1], [-2, -1]].map(([a, b]) => quota(sx + a, sz + b))) - .25, sz, r); }
  const c = new Costruttore(1); terrapieno(c); g.add(c.gruppo());
  await Promise.all(Object.entries(l).map(async ([t, q]) => {
    const { scene } = await carica('luoghi/' + t), vic = [], lon = []; let raggio = 0; scene.updateMatrixWorld(true);
    scene.traverse(o => { if (!o.isMesh) return; const nome = o.name.replace(/[._]?\d+$/, ''), lo = nome.endsWith('_l'); o.geometry.computeBoundingSphere(); raggio = Math.max(raggio, o.geometry.boundingSphere.radius + o.geometry.boundingSphere.center.length()); (lo ? lon : vic).push([o.geometry, M[MATERIE[nome.replace(/_l$/, '')]], { nome: 'sito_' + t, colori: MATERIE[nome.replace(/_l$/, '')] === 'muroCasa' ? new Float32Array(q.length * 3).fill(1.12) : undefined }]); });
    const { mm, centri } = prepara(q, p => p.m, raggio, 0), s = new Schiera(g, { mm, centri, gradi: [{ fino: 40 + raggio * 6, max: 12, parti: vic }, { fino: t === 'cisterna' ? 140 : 1e6, parti: lon }] }); s.gradi[0].mesh.forEach(i => { i.userData.salta = true; }); s.gradi[1].mesh.forEach(i => { i.userData.matrici = q.map(p => p.m); });
  }));
  return g;
}
/** Verso di chi sta su un pendio e guarda a valle. */
export const aValle = (x, z) => { const [a, b] = grad(x, z); return Math.atan2(-a, -b); };
