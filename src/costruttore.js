import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M, LATO } from './materiali.js';

// UV proiettate dalla direzione della faccia: ogni pietra ha la stessa scala in metri ovunque.
export function uvMondo(g, lato, unita = 1) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), k = unita / lato;
  for (let i = 0; i < p.count; i += 3) {
    const j = i, nx = Math.abs(n.getX(j) + n.getX(j + 1) + n.getX(j + 2)), ny = Math.abs(n.getY(j) + n.getY(j + 1) + n.getY(j + 2)), nz = Math.abs(n.getZ(j) + n.getZ(j + 1) + n.getZ(j + 2));
    for (let a = i; a < i + 3; a++) {
      const x = p.getX(a), y = p.getY(a), z = p.getZ(a);
      const [u, v] = ny >= nx && ny >= nz ? [x, z] : nx > nz ? [z, y] : [x, y];
      uv[a * 2] = u * k; uv[a * 2 + 1] = v * k;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// Spigoli smussati (raggio in metri): la luce ci scivola sopra, come su pietra e metallo veri
const SMUSSO = { pietra: .035, pietraC: .035, cedro: .015, cedroC: .015, rame: .018, mura: .06, lastre: .03 };
/** Raccoglie geometrie per materiale e le fonde in poche mesh. `unita` = metri per unità locale. */
export class Costruttore {
  constructor(unita = 1) { this.unita = unita; this.pezzi = {}; }
  add(mat, geo, x = 0, y = 0, z = 0, ry = 0, conUV = false) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    if (!conUV) uvMondo(g, LATO[M[mat].name] ?? 1, this.unita);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    (this.pezzi[mat] ??= []).push(g);
    return this;
  }
  /** Parallelepipedo dagli estremi. */
  box(mat, x0, x1, y0, y1, z0, z1) {
    const l = [x1 - x0, y1 - y0, z1 - z0], r = Math.min((SMUSSO[mat] ?? 0) / this.unita, Math.min(...l) * .22);
    return this.add(mat, r > .002 ? new RoundedBoxGeometry(...l, 1, r) : new THREE.BoxGeometry(...l), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  }
  /** Muro lungo x (asse 'x') o lungo z (asse 'z') con aperture rettangolari [a0, a1, y0, y1]; b0..b1 è lo spessore. */
  muro(mat, asse, a0, a1, y0, y1, b0, b1, fori = []) {
    // Le porte toccano terra: entrano nel contorno, altrimenti lo smusso le richiuderebbe
    const porte = fori.filter(f => f[2] <= y0 + 1e-3).sort((a, b) => a[0] - b[0]), alti = fori.filter(f => f[2] > y0 + 1e-3);
    const s = new THREE.Shape([[a0, y0], ...porte.flatMap(([f0, f1, , g1]) => [[f0, y0], [f0, g1], [f1, g1], [f1, y0]]), [a1, y0], [a1, y1], [a0, y1]].map(p => new THREE.Vector2(...p)));
    for (const [f0, f1, g0, g1] of alti) s.holes.push(new THREE.Path([[f0, g0], [f0, g1], [f1, g1], [f1, g0]].map(p => new THREE.Vector2(...p))));
    const r = Math.min((SMUSSO[mat] ?? 0) / this.unita, (b1 - b0) * .2), g = new THREE.ExtrudeGeometry(s, r ? { depth: b1 - b0 - 2 * r, bevelEnabled: true, bevelSegments: 1, bevelSize: r, bevelOffset: -r, bevelThickness: r } : { depth: b1 - b0, bevelEnabled: false }).translate(0, 0, r);
    if (asse === 'x') return this.add(mat, g, 0, 0, b0);
    return this.add(mat, g.rotateY(-Math.PI / 2), b1, 0, 0);
  }
  /** Gradinata: n gradini che salgono da (h0) a (h1) lungo la direzione data. */
  scala(mat, x0, x1, z0, z1, h0, h1, n, verso) {
    for (let i = 0; i < n; i++) {
      const y = h0 + (h1 - h0) * (i + 1) / n, t0 = i / n;
      if (verso === '-x') this.box(mat, x0, x1 - (x1 - x0) * t0, h0, y, z0, z1);
      if (verso === '+x') this.box(mat, x0 + (x1 - x0) * t0, x1, h0, y, z0, z1);
      if (verso === '-z') this.box(mat, x0, x1, h0, y, z0, z1 - (z1 - z0) * t0);
      if (verso === '+z') this.box(mat, x0, x1, h0, y, z0 + (z1 - z0) * t0, z1);
    }
    return this;
  }
  gruppo() {
    const g = new THREE.Group();
    for (const [k, l] of Object.entries(this.pezzi)) {
      const m = new THREE.Mesh(mergeGeometries(l), M[k]);
      m.castShadow = m.receiveShadow = true; m.name = k; g.add(m);
    }
    return g;
  }
}
