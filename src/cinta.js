// Mura, torri e porte. La cartina WOL dà tracciato e porte; il resto segue "Fortificazioni" (WOL 1200001556): grosse pietre senza calcina, torri merlate
// più alte delle mura anche di 3 m, feritoie sotto i merli, scale che salgono al camminamento, bastione di terra e pietre ai piedi. Misure e numero delle torri: illustrativi.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { uvMondo } from './costruttore.js';
import { M, LATO } from './materiali.js';
import { quota } from './terreno.js';
import { istanze } from './tempio.js';
import { segDist } from './pianta.js';

/** Riferimento locale: u lungo il muro, w verso l'esterno, y quota vera. Le pietre seguono il muro anche quando corre di sbieco. */
function riferimento(c, x, z, ux, uz, fuori, u0 = 0) {
  const wx = -uz * fuori, wz = ux * fuori, m = new THREE.Matrix4().makeBasis(new THREE.Vector3(ux, 0, uz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-uz, 0, ux)).setPosition(x, 0, z);
  const geo = (mat, g) => { g = g.index ? g.toNonIndexed() : g; uvMondo(g.translate(u0, 0, 0), LATO[M[mat].name] ?? 1).translate(-u0, 0, 0); c.add(mat, g.applyMatrix4(m), 0, 0, 0, 0, true); };
  const q = { x, z, ux, uz, wx, wz, ry: -Math.atan2(uz, ux), P: (u, w) => [x + ux * u + wx * w, z + uz * u + wz * w], geo,
    box(mat, a, b, y0, y1, d, e, smusso = 0) { const l = [b - a, y1 - y0, Math.abs(e - d)], r = Math.min(smusso, Math.min(...l) * .2); geo(mat, (r > .004 ? new RoundedBoxGeometry(...l, 1, r) : new THREE.BoxGeometry(...l)).translate((a + b) / 2, (y0 + y1) / 2, (d + e) / 2 * fuori)); return q; },
    /** Tratto di muro tagliato a mitra: i capi a e b si spostano di ta e tb per metro verso l'esterno, così alle curve non restano né denti né fessure.
     *  y0, y1: quote ai due capi; da d (interno) a e0 al piede ed e1 in cima. */
    mitra(mat, a, b, ta, tb, [ya, yb], [Ya, Yb], d, e0, e1 = e0) { const A = w => a - w * ta, B = w => b + w * tb, v = [[A(d), ya, d], [B(d), yb, d], [B(e0), yb, e0], [A(e0), ya, e0], [A(d), Ya, d], [B(d), Yb, d], [B(e1), Yb, e1], [A(e1), Ya, e1]].map(p => [p[0], p[1], p[2] * fuori]), o = [];
      for (const t of [[3, 2, 6, 7], [7, 6, 5, 4], [0, 3, 7, 4], [2, 1, 5, 6], [1, 0, 4, 5]]) { const [P, Q, R, S] = fuori > 0 ? t : [...t].reverse(); o.push(...v[P], ...v[Q], ...v[R], ...v[P], ...v[R], ...v[S]); } const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); g.computeVertexNormals(); geo(mat, g); return q; },
    /** Scarpa: larga w1 al piede, w0 in cima. */
    scarpa(mat, a, b, y0, y1, d, w1, w0, k = 0, k2 = k) { const s = fuori, v = [[a - k, y0, d], [b + k2, y0, d], [b + k2, y0, w1], [a - k, y0, w1], [a, y1, d], [b, y1, d], [b, y1, w0], [a, y1, w0]].map(p => [p[0], p[1], p[2] * s]), f = [[3, 2, 6, 7], [7, 6, 5, 4], [0, 3, 7, 4], [2, 1, 5, 6]], o = []; for (const t of f) { const [A, B, C, D] = s > 0 ? t : [...t].reverse(); o.push(...v[A], ...v[B], ...v[C], ...v[A], ...v[C], ...v[D]); } const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); g.computeVertexNormals(); geo(mat, g); return q; } };
  return q;
}

/** Raccoglie ciò che si ripete: merli, cantonali, teste di trave, feritoie. */
export class Cinta {
  constructor(c) { this.c = c; this.merli = []; this.cantoni = []; this.travi = []; this.fori = []; this.impronte = []; this.n = 0; }
  caso() { const s = Math.sin(++this.n * 127.1) * 43758.5453; return s - Math.floor(s); }
  metti(l, q, u, w, y, sx = 1, sy = 1, sz = 1) { const [x, z] = q.P(u, w); l.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), q.ry), new THREE.Vector3(sx, sy, sz))); }
  /** Fila di merli lungo u, da a a b, sopra un parapetto continuo. */
  fila(q, a, b, w, y, muretto = true) { const n = Math.max(1, Math.round((b - a) / 2.3)), p = (b - a) / n; if (muretto) q.box('mura', a, b, y - .05, y + .62, w - .34, w + .34); for (let i = 0; i < n; i++) this.metti(this.merli, q, a + (i + .5) * p, w, y + 1.05 + this.caso() * .05, .94 + this.caso() * .12, .92 + this.caso() * .12, 1); }
  filaW(q, u, a, b, y) { const n = Math.max(1, Math.round((b - a) / 2.3)), p = (b - a) / n; q.box('mura', u - .34, u + .34, y - .05, y + .62, a, b); for (let i = 0; i < n; i++) { const [x, z] = q.P(u, a + (i + .5) * p); this.merli.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y + 1.06, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), q.ry + Math.PI / 2), new THREE.Vector3(.97, 1, 1))); } }
  /** Spigolo di blocchi squadrati, alternati di testa e di taglio. */
  spigolo(q, u, w, y0, y1, su, sw) { let y = y0, k = 0; while (y < y1 - .3) { const h = Math.min(y1 - y, .52 + this.caso() * .36), lungo = k++ % 2, g = .62 + this.caso() * .3, m = 1.0 + this.caso() * .62, a = lungo ? m : g, b = lungo ? g : m; this.metti(this.cantoni, q, u - su * (a / 2 - .045), w - sw * (b / 2 - .045), y + h / 2, a, h - .025, b); y += h; } }
  /** Torre piena con piattaforma: u0..u1, w0..w1, cima y1. */
  torre(q, u0, u1, w0, w1, y0, terra, y1, pieno = true, varco = 0) { // varco: lato del passaggio (±1), dove la base di massi non deve entrare
    if (pieno) q.box('mura', u0, u1, y0, y1, w0, w1); q.scarpa('massi', u0 - (varco < 0 ? -.05 : .1), u1 + (varco > 0 ? -.05 : .1), y0, terra + 1.5, varco ? 2.3 : w0, w1 + 1.25, w1 + .12, varco < 0 ? 0 : .9, varco > 0 ? 0 : .9);
    for (const [u, s] of [[u0, -1], [u1, 1]]) this.spigolo(q, u, w1, terra + 1.1, y1 - .1, s, 1);
    // Solaio di travi che sporge appena, poi parapetto e merli sui quattro lati
    for (let u = u0 + .5; u < u1 - .3; u += .78) this.metti(this.travi, q, u, w1 + .06, y1 - .42, 1, 1, 1); q.box('mura', u0 - .16, u1 + .16, y1 - .25, y1 + .06, w0 - .16, w1 + .16, .05);
    this.fila(q, u0 - .1, u1 + .1, w1 - .2, y1 + .06); this.fila(q, u0 - .1, u1 + .1, w0 + .2, y1 + .06); this.filaW(q, u0 + .2, w0 + .6, w1 - .6, y1 + .06); this.filaW(q, u1 - .2, w0 + .6, w1 - .6, y1 + .06);
    const um = (u0 + u1) / 2; for (const u of [um - 1.5, um + 1.5]) this.metti(this.fori, q, u, w1 - .03, y1 - 1.55, .16, .95, .12);
  }
  /** Muro lungo una linea. fuoriDi(x, z): vero se il punto è dalla parte del nemico. */
  tratto(linea, chiusa, porte, fuoriDi, h, sp) {
    const c = this.c, n = linea.length; let passo = 0, prossima = 6, lungo = 0;
    for (let i = chiusa ? 0 : 1; i < n; i++) {
      const a = linea[(i || n) - 1], b = linea[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(L / 7)), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, l = L / k;
      const gomito = (v, s) => { if (!v) return 0; const X = v[0] - (s < 0 ? a : b)[0], Z = v[1] - (s < 0 ? a : b)[1], M = Math.hypot(X, Z) || 1, dx = X / M * s, dz = Z / M * s, sen = dz * ux - dx * uz, cos = dx * ux + dz * uz; return Math.max(-.9, Math.min(.9, sen / (1 + cos))) * s; }; // tangente di mezzo angolo, positiva se la curva si apre verso +w
      const prima = chiusa ? linea[((i || n) - 2 + n) % n] : linea[i - 2], dopo = chiusa ? linea[(i + 1) % n] : linea[i + 1], G = [gomito(prima, -1), gomito(dopo, 1)];
      for (let j = 0; j < k; j++) {
        const t = (j + .5) * l, x = a[0] + ux * t, z = a[1] + uz * t; lungo += l; if (porte.some(p => Math.hypot(p[0] - x, p[1] - z) < 5.5)) continue;
        const f = fuoriDi(x - uz * 6, z + ux * 6, x, z) ? 1 : -1, q = riferimento(c, x, z, ux, uz, f, lungo - l / 2), Q = [-.5, 0, .5].map(s => quota(x + ux * l * s, z + uz * l * s)), e = [-.5, 0, .5].map(s => quota(...q.P(l * s, sp / 2 + .6))), alto = Math.max(...Q), y1 = alto + h, y0 = Math.min(...Q, ...e) - 5, terra = Math.max(...e);
        const ta = j ? 0 : -G[0] * f, tb = j < k - 1 ? 0 : -G[1] * f, U = [-l / 2 - .03, l / 2 + .03], M = (mat, ...r) => q.mitra(mat, ...U, ta, tb, ...r);
        M('mura', [y0, y0], [y1, y1], -sp / 2, sp / 2); M('massi', [e[0] - 2.5, e[2] - 2.5], [e[0] + 1.35, e[2] + 1.35], 0, sp / 2 + 1.5, sp / 2 + .1);
        M('mura', [y1 - .05, y1 - .05], [y1 + .62, y1 + .62], sp / 2 - .7, sp / 2 - .02); this.fila(q, ...U, sp / 2 - .36, y1, false); M('mura', [y1 - .05, y1 - .05], [y1 + .26, y1 + .26], -sp / 2, -sp / 2 + .4); // verso la città solo un cordolo
        this.impronte.push({ x, z, ux, uz, a: -l / 2, b: l / 2, c: f > 0 ? -sp / 2 : -sp / 2 - 1.1, d: f > 0 ? sp / 2 + 1.1 : sp / 2, fuori: f });
        const gioco = porte.some(p => Math.hypot(p[0] - x, p[1] - z) < 13.5); if (++passo >= prossima && !gioco) { passo = 0; prossima = 5 + Math.floor(this.caso() * 4); this.impronte.push({ x, z, ux, uz, a: -3.9, b: 3.9, c: f > 0 ? 0 : -sp / 2 - 3.3, d: f > 0 ? sp / 2 + 3.3 : 0, fuori: f }); this.torre(q, -3.5, 3.5, -sp / 2 + .2, sp / 2 + 2.3, y0, terra, y1 + 3); }
      }
    }
  }
  /** Porta fra due torri. Nelle torri, due camere aperte sul passaggio con panche di pietra: lì sedevano gli anziani (Ru 4:1, 2; De 21:19). */
  porta(p, linea, chiusa, dentroDi) {
    let best = 1e9, ux = 1, uz = 0; const n = linea.length; for (let i = chiusa ? 0 : 1; i < n; i++) { const a = linea[(i || n) - 1], b = linea[i], d = segDist(p, a, b), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < best) { best = d; ux = (b[0] - a[0]) / L; uz = (b[1] - a[1]) / L; } }
    const f = dentroDi(p[0] - uz * 8, p[1] + ux * 8) ? -1 : 1, q = riferimento(this.c, p[0], p[1], ux, uz, f), y = quota(...p), su = y + 12.4, y0 = y - 7, E = 4.6, I = -4.5; // w: E fronte esterna, I lato città
    for (const s of [-1, 1]) { this.impronte.push({ x: p[0], z: p[1], ux, uz, a: s > 0 ? 2.1 : -8.4, b: s > 0 ? 8.4 : -2.1, c: f > 0 ? I : -E - 1, d: f > 0 ? E + 1 : -I, fuori: f }); const b = (mat, a, e, h0, h1, d, g, r) => q.box(mat, Math.min(s * a, s * e), Math.max(s * a, s * e), h0, h1, d, g, r), terra = quota(...q.P(s * 5.2, E + .8));
      b('mura', 2.2, 8.2, y0, y + .06, I, E); b('mura', 6.3, 8.2, y, su, I, E); b('mura', 2.2, 6.5, y, su, 1.9, E); b('mura', 2.2, 6.5, y, su, I, -2.3); b('mura', 2.2, 6.5, y + 3.3, su, -2.5, 2.1); // attorno alla camera
      b('pietra', 2.13, 2.6, y, y + 5.3, E - .9, E + .06, .03); b('pietra', 2.13, 2.6, y, y + 5.3, 1.84, 2.5, .03); b('pietra', 2.13, 2.6, y, y + 5.3, -2.9, -2.24, .03); b('cedro', 2.1, 2.7, y + 2.95, y + 3.32, -2.6, 2.2, .02);
      b('lastre', 2.2, 6.3, y + .02, y + .1, -2.3, 1.9, .01); b('pietra', 5.8, 6.3, y + .05, y + .52, -2.3, 1.9, .04); b('pietra', 2.9, 5.8, y + .05, y + .52, 1.42, 1.9, .04); b('pietra', 2.9, 5.8, y + .05, y + .52, -2.3, -1.82, .04);
      this.torre(q, Math.min(s * 2.2, s * 8.2), Math.max(s * 2.2, s * 8.2), I, E, Math.min(y0, terra - 3), terra - .4, su, false, -s); }
    // Sopra il passaggio: architrave di cedro, stanza di guardia con due feritoie, merli
    q.box('mura', -2.3, 2.3, y + 5.9, y + 10.4, -3, 3.4).box('cedro', -2.5, 2.5, y + 5.35, y + 5.95, -3.15, 3.55, .03).box('mura', -2.25, 2.25, y + 10.3, y + 10.6, -3.1, 3.55, .04); this.fila(q, -2.2, 2.2, 3.1, y + 10.6); for (const u of [-.9, .9]) this.metti(this.fori, q, u, 3.38, y + 8.3, .16, .95, .12);
    for (let u = -2; u < 2.2; u += .62) this.metti(this.travi, q, u, 3.5, y + 6.2, 1, 1, 1);
    for (const s of [-1, 1]) { // battenti a tavole verticali, traverse e bandelle di ferro (1Cr 22:3), aperti verso l'interno
      const [X, Z] = q.P(s * 2.25, -4.6), nx = -q.wx, nz = -q.wz, r = Math.atan2(-(nz * .95 + uz * s * .3), nx * .95 + ux * s * .3), pz = (m, w, h, d, x, yy, z) => this.c.add(m, new THREE.BoxGeometry(w, h, d).translate(x, yy, z), X, y, Z, r);
      for (let i = 0; i < 6; i++) pz('portone', .345, 5.3 - (i % 2) * .05, .15 + (i % 3) * .012, .2 + i * .355, 2.75, 0); for (const h of [.7, 2.7, 4.8]) { pz('portone', 2.1, .3, .10, 1.1, h, .12); pz('portone', 2.1, .3, .10, 1.1, h, -.12); for (const u of [1, -1]) { pz('rame', 2.06, .09, .015, 1.1, h, .178 * u); for (let i = 0; i < 6; i++) pz('rame', .07, .07, .03, .2 + i * .355, h, .185 * u); } } }
    return { q, y };
  }
  /** Scala di pietra addossata al muro, dalla piazza della porta al camminamento. Solo dove il muro resta diritto. */
  scala(q, verso, linea, chiusa, sp, h) {
    const u0 = verso * 8.6, p = .3, su = d => quota(...q.P(d, 0)) + h, [x, z] = q.P(u0, -sp / 2 - .7), b = quota(x, z); let n = Math.ceil((su(u0 + verso * 11) - b) / .245); n = Math.ceil((su(u0 + verso * n * p) - b) / .245); const fine = u0 + verso * n * p, H = su(fine) - b; if (!(n > 12 && n < 62)) return false;
    for (const k of [.5, 1.1]) { let d = 1e9; for (let i = chiusa ? 0 : 1; i < linea.length; i++) d = Math.min(d, segDist(q.P(fine * k, 0), linea[(i || linea.length) - 1], linea[i])); if (d > .25) return false; }
    for (let i = 0; i < n; i++) { const a = u0 + verso * p * i, e = a + verso * (p + .015), g = quota(...q.P(a, -sp / 2 - .7)); q.box('mura', Math.min(a, e), Math.max(a, e), Math.min(g, b) - 2, b + H * (i + 1) / n, -sp / 2 - 1.3, -sp / 2 + .1); } return true; }
  gruppo() { const g = new THREE.Group(), i = (geo, mat, l) => { if (l.length) g.add(istanze(geo, mat, l)); };
    i(uvMondo(new RoundedBoxGeometry(1.35, .95, .68, 1, .09), LATO.mura), M.mura, this.merli); i(uvMondo(new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), LATO.pietra_tempio), M.cantone, this.cantoni);
    i(new THREE.CylinderGeometry(.13, .13, .5, 7).rotateX(Math.PI / 2), M.corteccia, this.travi); i(new THREE.BoxGeometry(1, 1, 1), M.buio, this.fori); return g; }
}
