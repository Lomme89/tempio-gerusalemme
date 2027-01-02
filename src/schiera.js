// Schiere di copie: a ogni copia il suo grado di dettaglio, e niente disegno per ciò che è fuori vista.
// Nel buffer stanno prima le copie visibili, poi quelle che servono solo a fare ombra dentro l'inquadratura: la passata del colore
// ne disegna nv, quella delle ombre nv + ns. Cambia solo "count", nessun dato viene ricaricato.
import * as THREE from 'three';
import { SFUMA } from './luce.js';
import { coperto, osserva } from './orizzonti.js';
export const tutte = new Set(); const piani = new THREE.Frustum(), larga = new THREE.PerspectiveCamera(), pm = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0);
const ora = { x: 1e9, y: 0, z: 0, q: new THREE.Quaternion(), fov: 0, asp: 0, ombra: '' }, ox = new THREE.Vector3(), oy = new THREE.Vector3(), oz = new THREE.Vector3();
let P = new Float32Array(20), or = 0, oc = new THREE.Vector3(), texel = .1;
const GIRO = Math.cos(5 * Math.PI / 360), PASSO = 1.5, SCARTO = 2.2; // ricalcolo ogni 5 gradi o 1,5 m; il margine del campo visivo li copre

/** Sfera nel campo visivo (allargato). Il piano vicino non conta. */
export const inVista = (x, y, z, r) => { for (let k = 0; k < 20; k += 4) if (P[k] * x + P[k + 1] * y + P[k + 2] * z + P[k + 3] < -r - SCARTO) return false; return true; };
const inOmbra = (x, y, z, r) => { if (r < texel) return false; x -= oc.x; y -= oc.y; z -= oc.z; const m = or + r + 3; return Math.abs(x * ox.x + y * ox.y + z * ox.z) < m && Math.abs(x * oy.x + y * oy.y + z * oy.z) < m; };
export const conta = (i, nv, ns) => { i.userData.nv = nv; i.userData.ns = ns; i.count = nv + ns; i.visible = nv + ns > 0; };
/** Collega un InstancedMesh ai due conteggi. */
export function aggancia(i) { i.frustumCulled = false; i.onBeforeRender = () => { i.count = i.userData.nv; }; i.onBeforeShadow = () => { i.count = i.userData.nv + i.userData.ns; }; conta(i, 0, 0); return i; }
/** Carica solo la parte usata del buffer. */
export const carica = (a, n) => { a.clearUpdateRanges(); if (n) { a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } };

/** Stessa geometria, stessi buffer, ma con attributi per copia tutti suoi. */
const gemella = g => { const n = new THREE.BufferGeometry(); n.index = g.index; for (const k in g.attributes) n.attributes[k] = g.attributes[k]; n.groups = g.groups; n.boundingSphere = g.boundingSphere; n.boundingBox = g.boundingBox; n.name = g.name; n.userData = g.userData; n.drawRange = g.drawRange; return n; };
const LARGO = 2; // metri di margine: i gradi si ricalcolano ogni 1,5 m, la sfumatura a ogni fotogramma

export class Schiera {
  /** mm: matrici (16 per copia), centri: xyz + raggio (4 per copia), colori: rgb
   *  gradi: [{ fino, max, parti: [[geometria, materiale, { ombra, nome, colori, profondita, extra: { attributo: [Float32Array, n] } }]] }] dal più vicino; oltre l'ultimo "fino" la copia sparisce. */
  constructor(gruppo, { mm, centri, colori, gradi }) {
    const N = mm.length / 16; Object.assign(this, { N, mm, centri, fuori: null, firma: -1, gruppo });
    this.gradi = gradi.map(({ fino, max = N, parti }) => ({ f: fino, max: Math.min(N, max), v: new Int32Array(N), fv: new Float32Array(N), s: new Int32Array(N), nv: 0, ns: 0, ombra: parti.some(p => p[2]?.ombra !== false), mesh: parti.map(([origine, mat, o = {}]) => {
      (mat.defines ??= {}).SFUMA = ''; const geo = gemella(origine), n = Math.min(N, max), sf = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2), i = new THREE.InstancedMesh(geo, mat, n); i.castShadow = o.ombra !== false; i.receiveShadow = true; i.name = o.nome ?? ''; i.userData.colori = o.colori ?? colori; if (i.userData.colori) i.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); if (o.profondita) i.customDepthMaterial = o.profondita;
      geo.setAttribute('sfuma', sf); i.userData.sfuma = sf; i.userData.extra = Object.entries(o.extra ?? {}).map(([k, [src, w]]) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * w), w); geo.setAttribute(k, a); return [a, src, w]; }); gruppo.add(aggancia(i)); return i; }) }));
    // Cima di ogni copia: la sfera che la contiene è troppo alta per capire se una casa la nasconde
    let su = 0; for (const { parti } of gradi) for (const [geo] of parti) { geo.boundingBox ?? geo.computeBoundingBox(); su = Math.max(su, geo.boundingBox.max.y); } this.cime = new Float32Array(N);
    for (let i = 0; i < N; i++) { const q = i * 16, dritta = Math.abs(mm[q + 1]) + Math.abs(mm[q + 9]) < .2 * Math.abs(mm[q + 5]), sf = centri[i * 4 + 1] + centri[i * 4 + 3]; this.cime[i] = dritta && mm[q + 5] > 0 ? Math.min(sf, mm[q + 13] + su * mm[q + 5] + centri[i * 4 + 3] * .2 * (Math.abs(mm[q + 1]) + Math.abs(mm[q + 9]) > 1e-4)) : sf; }
    tutte.add(this);
  }
  passo(cx, cy, cz) {
    const { centri: c, mm, gradi: G, N, fuori } = this, U = G.length - 1; for (const g of G) g.nv = g.ns = 0; let firma = 0, tutto = 0;
    const metti = (g, i, f) => { tutto = (Math.imul(tutto, 31) + 1 + i * 8 + (f ? f > 0 ? 1 : 2 : 0) + G.indexOf(g) * 131071) | 0; g.fv[g.nv] = f; g.v[g.nv++] = i; };
    for (let i = 0, k = 0; i < N; i++, k += 4) { if (fuori?.has(i)) continue; const x = c[k], y = c[k + 1], z = c[k + 2], r = c[k + 3], d = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2); let t = 0; while (t <= U && (d >= G[t].f + LARGO || G[t].nv + G[t].ns >= G[t].max)) t++; if (t > U) continue;
      const g = G[t]; if (inVista(x, y, z, r) && !coperto(x, this.cime[i], z, r)) { const passa = g.f < 1e5 && d > g.f * SFUMA - LARGO, dopo = passa && t < U && G[t + 1].nv + G[t + 1].ns < G[t + 1].max; if (passa && (dopo || t === U)) { metti(g, i, -g.f); if (dopo) metti(G[t + 1], i, g.f); firma = (firma * 31 + 7) | 0; } else metti(g, i, 0); } else if (g.ombra && inOmbra(x, y, z, r)) { g.s[g.ns++] = i; tutto = (Math.imul(tutto, 31) + 1 + i * 8 + 5) | 0; } else continue; firma = (firma * 31 + 1 + i * 4 + t) | 0; }
    if (tutto !== this.tutto) for (const g of G) this.scrivi(g); this.tutto = tutto; const cambia = firma !== this.firma; this.firma = firma; return cambia;
  }
  /** Porta nei buffer le copie elencate in un grado. */
  scrivi(g) {
    const n = g.nv + g.ns; for (const m of g.mesh) { const a = m.instanceMatrix.array, b = m.instanceColor?.array, col = m.userData.colori, sf = m.userData.sfuma, S = sf.array; for (let j = 0; j < n; j++) { const s = j < g.nv ? g.v[j] : g.s[j - g.nv]; for (let w = 0, p = j * 16, q = s * 16; w < 16; w++) a[p + w] = this.mm[q + w]; if (b) for (let w = 0; w < 3; w++) b[j * 3 + w] = col[s * 3 + w]; for (const [e, src, l] of m.userData.extra) for (let w = 0; w < l; w++) e.array[j * l + w] = src[s * l + w]; S[j * 2] = j < g.nv ? g.fv[j] : 0; S[j * 2 + 1] = this.centri[s * 4 + 1] - this.mm[s * 16 + 13]; }
      carica(m.instanceMatrix, n); if (b) carica(m.instanceColor, n); carica(sf, n); for (const [e] of m.userData.extra) carica(e, n); conta(m, g.nv, g.ns); }
  }
  /** Tutte le copie nel grado più semplice che fa ombra: per la mappa d'ombra lontana. */
  tutteInOmbra(viste) { this.tutto = null; let u = this.gradi.length - 1; while (u >= 0 && !this.gradi[u].ombra) u--; this.gradi.forEach((g, t) => { g.nv = g.ns = 0; if (t === u && this.gruppo.visible) for (let i = 0; i < this.N && g.ns < g.max; i++) if (!this.fuori?.has(i)) g.s[g.ns++] = i; this.scrivi(g); if (viste) for (const m of g.mesh) conta(m, g.ns, 0); }); }
}
/** Da chiamare a ogni fotogramma, dopo aver sistemato l'ombra. Restituisce 0 (nulla), 1 (ricalcolato) o 2 (serve ridisegnare le ombre). */
export function aggiornaSchiere(cam, sole, dir, forza = false) {
  const p = cam.position, s = sole.shadow.camera, k = s.right + ',' + sole.target.position.toArray().map(v => v.toFixed(1)).join() + dir.x.toFixed(3) + dir.y.toFixed(3); const sposta = Math.hypot(p.x - ora.x, p.y - ora.y, p.z - ora.z), ombra = k !== ora.ombra;
  const scopre = osserva(p); if (!forza && !ombra && sposta < PASSO && Math.abs(ora.q.dot(cam.quaternion)) > GIRO && Math.abs(cam.fov - ora.fov) < 1.5 && cam.aspect === ora.asp) { if (scopre && ora.x < 1e8) for (const t of tutte) if (t.gruppo.visible) t.passo(p.x, p.y, p.z); return +scopre; }
  ora.x = p.x; ora.y = p.y; ora.z = p.z; ora.q.copy(cam.quaternion); ora.fov = cam.fov; ora.asp = cam.aspect; ora.ombra = k;
  larga.fov = Math.min(150, cam.fov + 14); const tv = Math.tan(cam.fov * Math.PI / 360) * cam.aspect; larga.aspect = Math.tan(Math.min(1.45, Math.atan(tv) + .125)) / Math.tan(larga.fov * Math.PI / 360); larga.near = .1; larga.far = cam.far; larga.updateProjectionMatrix();
  piani.setFromProjectionMatrix(pm.multiplyMatrices(larga.projectionMatrix, cam.matrixWorldInverse)); piani.planes.filter((_, i) => i !== 5).forEach((q, i) => { P[i * 4] = q.normal.x; P[i * 4 + 1] = q.normal.y; P[i * 4 + 2] = q.normal.z; P[i * 4 + 3] = q.constant; });
  or = s.right; texel = 2 * or / sole.shadow.mapSize.x; oc.copy(sole.target.position); oz.copy(dir); ox.crossVectors(Y, oz).normalize(); oy.crossVectors(oz, ox);
  let cambia = false; for (const t of tutte) if (t.gruppo.visible && t.passo(p.x, p.y, p.z)) cambia = true; return cambia && (sposta >= PASSO || ombra || forza) ? 2 : 1;
}
/** viste: anche nella passata del colore (rimbalzo.js). Prepara la mappa d'ombra lontana; dopo averla disegnata i gradi si ricalcolano da soli. */
export const tutteInOmbra = viste => { for (const t of tutte) t.tutteInOmbra(viste); ora.x = 1e9; };
/** Al prossimo fotogramma si ricalcola tutto. */
export const rifai = () => { ora.x = 1e9; };
/** Le schiere vuote non verrebbero compilate: durante la compilazione si mostrano tutte. */
export const perCompilare = si => { for (const t of tutte) for (const g of t.gradi) for (const m of g.mesh) { if (si) { m.visible = true; m.count = 1; } else conta(m, g.nv, g.ns); } };
/** Matrici e centri a partire da un elenco: m(i) matrice, r raggio del modello, alto quota del centro rispetto alla base. */
export function prepara(lista, matrice, raggio, alto = 0) { const N = lista.length, mm = new Float32Array(N * 16), centri = new Float32Array(N * 4), v = new THREE.Vector3(); lista.forEach((p, i) => { const m = matrice(p); m.toArray(mm, i * 16); v.set(0, alto, 0).applyMatrix4(m); centri.set([v.x, v.y, v.z, raggio * m.getMaxScaleOnAxis()], i * 4); }); return { mm, centri }; }
