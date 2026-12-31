// Blockout della città: mura, porte, palazzi, case, acqua, vegetazione. Misure in metri.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Costruttore, uvMondo } from './costruttore.js';
import { M } from './materiali.js';
import { quota, spiana, TERRAZZE_Y as T } from './terreno.js';
import { istanze, modello } from './tempio.js';
import { creaAbitato } from './abitato.js';
import { terreScale, creaScale } from './scalinate.js';
import { semina, creaPiante } from './piante.js';
import { suStrada } from './strade.js';
import { terreVasche, terreCanale } from './acque.js';
import { PORTE, mura, interno, piazze, segDist, distLinea, inPoligono, inAcqua, tracciaCanale, canale, vasche } from './pianta.js';
export { PORTE, inPoligono };
import { CUBITO as C, daCartina, GRANDE_CORTILE as G, SCALINATA as S, TERRAZZE, Y_GRANDE_CORTILE as YG } from './geo.js';

let seme = 7; const rnd = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
function cinta(c, linea, chiusa, porte, h = 9, sp = 4) {
  const n = linea.length, merli = [];
  let passo = 0;
  for (let i = chiusa ? 0 : 1; i < n; i++) {
    const a = linea[(i || n) - 1], b = linea[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(L / 7)), ry = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let j = 0; j < k; j++) {
      const t = (j + .5) / k, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, l = L / k;
      if (porte.some(p => Math.hypot(p[0] - x, p[1] - z) < 5.5)) continue;
      const q = [-.5, 0, .5].map(s => quota(x + (b[0] - a[0]) / k * s, z + (b[1] - a[1]) / k * s)), y1 = Math.max(...q) + h, y0 = Math.min(...q) - 5;
      c.add('mura', new THREE.BoxGeometry(l + 1.2, y1 - y0, sp), x, (y0 + y1) / 2, z, ry);
      for (let m = 0; m < 3; m++) for (const s of [-1, 1]) { const o = (m - 1) * l / 3; merli.push(new THREE.Matrix4().makeRotationY(ry).setPosition(x + Math.cos(ry) * o + Math.sin(ry) * s * (sp / 2 - .3), y1 + .55, z - Math.sin(ry) * o + Math.cos(ry) * s * (sp / 2 - .3))); }
      if (++passo % 7 === 0) { const f = 6.6; c.add('mura', new THREE.BoxGeometry(f, y1 - y0 + 3, f + 1), x, (y0 + y1 + 3) / 2, z, ry).add('mura', new THREE.BoxGeometry(f + .5, .6, f + 1.5), x, y1 + 2.6, z, ry); }
    }
  }
  for (const p of porte) { // due torri, architrave e battenti
    let best = 1e9, dir = 0; for (let i = chiusa ? 0 : 1; i < n; i++) { const a = linea[(i || n) - 1], b = linea[i], d = segDist(p, a, b); if (d < best) { best = d; dir = -Math.atan2(b[1] - a[1], b[0] - a[0]); } }
    const y = quota(...p), cx = Math.cos(dir), sz = -Math.sin(dir);
    for (const s of [-1, 1]) c.add('mura', new THREE.BoxGeometry(6, 20, 9), p[0] + cx * s * 5.2, y + 3, p[1] + sz * s * 5.2, dir).add('mura', new THREE.BoxGeometry(6.6, .8, 9.6), p[0] + cx * s * 5.2, y + 12.6, p[1] + sz * s * 5.2, dir);
    c.add('mura', new THREE.BoxGeometry(5, 5, 6), p[0], y + 8.6, p[1], dir).add('cedro', new THREE.BoxGeometry(4.6, .6, 6.3), p[0], y + 5.9, p[1], dir);
    const dentro = inPoligono([p[0] - sz * 8, p[1] + cx * 8], linea) ? 1 : -1;
    for (const s of [-1, 1]) { // battenti a tavole verticali, traverse e bandelle di ferro (1Cr 22:3), aperti verso l'interno
      const nx = -sz * dentro, nz = cx * dentro, X = p[0] + cx * s * 2.25 + nx * 4.6, Z = p[1] + sz * s * 2.25 + nz * 4.6, r = Math.atan2(-(nz * .95 + sz * s * .3), nx * .95 + cx * s * .3), pz = (m, w, h, d, x, yy, z) => c.add(m, new THREE.BoxGeometry(w, h, d).translate(x, yy, z), X, y, Z, r);
      for (let i = 0; i < 6; i++) pz('cedro', .345, 5.3 - (i % 2) * .05, .15 + (i % 3) * .012, .2 + i * .355, 2.75, 0); for (const h of [.7, 2.7, 4.8]) { pz('cedro', 2.1, .3, .10, 1.1, h, .12); pz('cedro', 2.1, .3, .10, 1.1, h, -.12); for (const u of [1, -1]) { pz('rame', 2.06, .09, .015, 1.1, h, .178 * u); for (let i = 0; i < 6; i++) pz('rame', .07, .07, .03, .2 + i * .355, h, .185 * u); } } }
  }
  return merli;
}

// Edificio monumentale (1Re 7:1-12): zoccolo, muri di pietre squadrate con corsi di cedro, lesene, finestre a riquadri rientranti in file, portico a colonne, merli a gradoni.
function palazzo(c, x0, x1, z0, z1, y, h, porta = 'e', sopra = false) {
  const S_ = .9, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, B = (m, a, b, y0, y1, d, e) => c.add(m, new THREE.BoxGeometry(b - a, y1 - y0, e - d), (a + b) / 2, (y0 + y1) / 2, (d + e) / 2);
  if (!sopra) { c.box('pietra', x0 - .45, x1 + .45, y - 9, y + .55, z0 - .45, z1 + .45); B('pietra', x0 - .3, x1 + .3, y + .55, y + .8, z0 - .3, z1 + .3); }
  B('buio', x0 + S_ - .06, x1 - S_ + .06, y + .1, y + h - .2, z0 + S_ - .06, z1 - S_ + .06);
  const righe = []; for (let v = y + (sopra ? 1.5 : 2.6); v + 1.5 < y + h - .9; v += 3.3) righe.push(v);
  const faccia = (asse, a0, a1, b, verso) => { // b: filo esterno; verso: normale uscente
    const L = a1 - a0, n = Math.max(1, Math.round((L - 2) / 3.5)), p = (L - 2) / n, fori = [], am = (a0 + a1) / 2, ingresso = !sopra && asse === 'z' && verso > 0 && porta === 'e', q = (m, u0, u1, h0, h1, d0, d1) => { const e0 = Math.min(b + verso * d0, b + verso * d1), e1 = Math.max(b + verso * d0, b + verso * d1); asse === 'x' ? B(m, u0, u1, h0, h1, e0, e1) : B(m, e0, e1, h0, h1, u0, u1); };
    if (ingresso) fori.push([am - 1.35, am + 1.35, y, y + 4]);
    righe.forEach((v, r) => { for (let i = 0; i < n; i++) { const u = a0 + 1 + (i + .5) * p; if (ingresso && Math.abs(u - am) < 5.6 && v < y + 5.4) continue; fori.push([u - .42, u + .42, v, v + 1.45]);
      for (const [g, d] of [[.17, .07], [.34, .14]]) { q('pietra', u - .42 - g, u - .42 - g + .17, v - .08, v + 1.45 + g, -.05, d); q('pietra', u + .42 + g - .17, u + .42 + g, v - .08, v + 1.45 + g, -.05, d); q('pietra', u - .42 - g, u + .42 + g, v + 1.45 + g - .17, v + 1.45 + g, -.05, d); } q('cedro', u - .78, u + .78, v - .24, v - .06, -.05, .2); for (let k = -1; k < 2; k++) q('cedro', u + k * .22 - .035, u + k * .22 + .035, v, v + 1.45, -.36, -.28); q('cedro', u - .42, u + .42, v + .68, v + .76, -.37, -.27); } });
    const [f0, f1] = verso > 0 ? [b - S_, b] : [b, b + S_]; c.muro('pietra', asse, a0, a1, y, y + h, f0, f1, fori);
    for (let i = 0; i <= n; i += 2) { const u = a0 + 1 + i * p; if (ingresso && Math.abs(u - am) < 5.2) continue; q('pietra', u - .38, u + .38, y + .5, y + h - .55, -.05, .16); q('pietra', u - .48, u + .48, y + h - .85, y + h - .5, -.05, .24); }
    for (const v of [y + 1.75, ...righe.slice(1).map(v => v - .75)]) if (!sopra) { if (ingresso && v < y + 4) { q('cedro', a0, am - 1.8, v, v + .22, -.05, .05); q('cedro', am + 1.8, a1, v, v + .22, -.05, .05); } else q('cedro', a0, a1, v, v + .22, -.05, .05); }
    q('cedro', a0 - .2, a1 + .2, y + h - .5, y + h - .15, -.1, .30); q('pietra', a0 - .35, a1 + .35, y + h - .15, y + h + .25, -.6, .45); q('pietra', a0, a1, y + h + .25, y + h + .85, -.55, .1);
    const nm = Math.round(L / 1.9); for (let i = 0; i < nm; i++) { const u = a0 + (i + .5) * L / nm; q('pietra', u - .58, u + .58, y + h + .85, y + h + 1.15, -.5, .05); q('pietra', u - .36, u + .36, y + h + 1.15, y + h + 1.45, -.5, .05); q('pietra', u - .16, u + .16, y + h + 1.45, y + h + 1.72, -.5, .05); }
    if (ingresso) { // portico: gradini, colonne con capitelli a volute, architrave di cedro, battenti
      const l = 4.6, P = 3.4, H = 4.7; q('lastre', am - l - .4, am + l + .4, y - 6, y + .06, 0, P); for (let k = 0; k < 3; k++) q('lastre', am - l - .4, am + l + .4, y - 6, y - .14 - k * .2, P, P + .42 * (k + 1));
      for (let k = 0; k < 4; k++) { const u = am - l + .5 + k * (l * 2 - 1) / 3, X = asse === 'x' ? u : b + verso * (P - .6), Z = asse === 'x' ? b + verso * (P - .6) : u; c.add('pietra', new THREE.CylinderGeometry(.55, .62, .3, 18), X, y + .2, Z).add('cedro', new THREE.CylinderGeometry(.33, .40, H - 1, 18), X, y + .35 + (H - 1) / 2, Z); for (const s of [-1, 1]) c.add('pietra', new THREE.CylinderGeometry(.27, .27, .62, 14).rotateZ(Math.PI / 2), X, y + H - .42, Z + s * .33); q('pietra', u - .72, u + .72, y + H - .22, y + H, P - 1.05, P - .15); }
      q('cedro', am - l - .3, am + l + .3, y + H, y + H + .5, P - 1.05, P - .1); for (let k = 0; k < 11; k++) { const u = am - l + k * l / 5; q('cedro', u - .12, u + .12, y + H + .5, y + H + .74, -.1, P + .25); } q('tetto', am - l - .5, am + l + .5, y + H + .74, y + H + .98, -.05, P + .35);
      q('pietra', am - 1.75, am - 1.35, y, y + 4.3, -.05, .22); q('pietra', am + 1.35, am + 1.75, y, y + 4.3, -.05, .22); q('cedro', am - 1.9, am + 1.9, y + 4, y + 4.4, -.1, .26); for (const s of [-1, 1]) q('cedro', am + s * .68 - .66, am + s * .68 + .66, y + .05, y + 3.98, -.5, -.38); } };
  faccia('x', x0, x1, z0, -1); faccia('x', x0, x1, z1, 1); faccia('z', z0 + S_, z1 - S_, x0, -1); faccia('z', z0 + S_, z1 - S_, x1, 1);
  c.box('tetto', x0 + .4, x1 - .4, y + h - .25, y + h + .27, z0 + .4, z1 - .4);
}
const recinto = (c, x0, x1, z0, z1, y, h = 4) => { for (const [a, b, d, e] of [[x0, x1, z0, z0 + 1.2], [x0, x1, z1 - 1.2, z1], [x0, x0 + 1.2, z0, z1], [x1 - 1.2, x1, z0, z1]]) c.box('mura', a, b, y - 10, y + h, d, e); };

function edifici() {
  const c = new Costruttore(1), col = (x, y, z, h, r = .45) => c.add('cedro', new THREE.CylinderGeometry(r * .92, r, h, 14), x, y + h / 2, z).add('cedro', new THREE.BoxGeometry(r * 3.4, .5, r * 3.4), x, y + h - .1, z);
  // Grande cortile (1Re 7:12): stessa muratura del cortile interno, tre file di pietre e una di cedro
  { const { x0, x1, z0, z1 } = G, h = YG + 5; c.box('lastre', x0, x1, YG - 1, YG + .1, z0, z1);
    const m = (a, b, d, e) => c.box('pietra', a, b, YG - 26, h, d, e).box('cedro', a - .06, b + .06, h, h + .45, d - .06, e + .06).box('pietra', a - .2, b + .2, h + .45, h + .8, d - .2, e + .2);
    m(x0 - 2, x1 + 2, z0 - 2, z0); m(x0 - 2, x0, z0, z1); m(x1, x1 + 2, z0, 0 - 6); m(x1, x1 + 2, 6, z1); m(x0 - 2, S.x0, z1, z1 + 2); m(S.x1, x1 + 2, z1, z1 + 2);
    for (const [a, b, d, e] of [[S.x0 - 5, S.x0, z1 - 3, z1 + 4], [S.x1, S.x1 + 5, z1 - 3, z1 + 4], [x1 - 3, x1 + 4, -11, -6], [x1 - 3, x1 + 4, 6, 11]]) c.box('pietra', a, b, YG - 24, YG + 8, d, e).box('cedro', a - .1, b + .1, YG + 8, YG + 8.6, d - .1, e + .1); }
  // Grande cortile, interno: specchiature delle mura, fasce nel lastricato, stanze lungo il perimetro (1Cr 28:12), porte rivestite di rame (2Cr 4:9)
  { const { x0, x1, z0, z1 } = G, y = YG + .1, fascia = (a, b, d, e, k = .05) => c.box('pietra', a, b, y - .3, y + k, d, e), D = 6.4, H = 4.1;
    for (const [a, b] of [[S.x0 - 1, S.x1 + 1]]) { fascia(a, a + .9, 46, z1); fascia(b - .9, b, 46, z1); c.box('selciato', a + .9, b - .9, y - .3, y + .02, 46, z1); } // via dalla porta sud
    for (const s of [-1, 1]) fascia(96, x1, s * 6.4 - .45, s * 6.4 + .45); c.box('selciato', 96, x1, y - .3, y + .02, -5.95, 5.95);                                    // via dalla porta est
    for (let x = x0 + 14; x < x1 - 8; x += 22) if (x < S.x0 - 8 || x > S.x1 + 8) fascia(x - .35, x + .35, 49, z1 - D - 1.2); for (let z = 49; z < z1 - 8; z += 22) { fascia(x0 + 1, S.x0 - 1, z - .35, z + .35); fascia(S.x1 + 1, x1 - 1, z - .35, z + .35); }
    for (let z = -66; z < 49; z += 23) if (Math.abs(z) > 14) fascia(97, x1 - 1, z - .35, z + .35);
    const stanze = (asse, a, b, muro, verso) => { const n = Math.round((b - a) / 5.6), p = (b - a) / n, f = muro + verso * D, fori = []; for (let i = 0; i < n; i++) fori.push([a + (i + .5) * p - .65, a + (i + .5) * p + .65, y, y + 2.3], [a + (i + .5) * p + 1.4, a + (i + .5) * p + 1.8, y + 2.1, y + 2.9]);
      const [f0, f1] = [Math.min(f, f - verso * .6), Math.max(f, f - verso * .6)], q = (m, u0, u1, h0, h1, w0, w1) => { const lo = Math.min(w0, w1), hi = Math.max(w0, w1); asse === 'x' ? c.box(m, u0, u1, h0, h1, lo, hi) : c.box(m, lo, hi, h0, h1, u0, u1); };
      c.muro('pietra', asse, a, b, y, y + H, f0, f1, fori); q('cedro', a - .1, b + .1, y + H, y + H + .35, muro, f + verso * .12); q('tetto', a, b, y + H + .35, y + H + .5, muro, f + verso * .3); q('pietra', a - .15, b + .15, y + H + .5, y + H + .95, f + verso * .35, f - verso * .15); q('buio', a + .2, b - .2, y, y + H - .2, f - verso * 1.5, f - verso * 1.4);
      for (let i = 0; i <= n; i++) q('pietra', a + i * p - .4, a + i * p + .4, y, y + H, f, f + verso * .28); for (let i = 0; i < n; i++) { q('cedro', a + (i + .5) * p - .95, a + (i + .5) * p + .95, y + 2.3, y + 2.55, f - verso * .1, f + verso * .1); q('cedro', a + (i + .5) * p - .65, a + (i + .5) * p + .1, y, y + 2.26, f - verso * .3, f - verso * .22); } for (const e of [a, b]) q('pietra', e - .3, e + .3, y, y + H, muro, f - verso * .3);
      q('pietra', a, b, y, y + .42, f, f + verso * .9 ); };
    stanze('x', x0 + 8, S.x0 - 6, z1, -1); stanze('x', S.x1 + 6, x1 - 8, z1, -1); stanze('z', 18, z1 - 8, x1, -1); stanze('z', z0 + 8, -18, x1, -1); stanze('z', 50, z1 - 8, x0, 1);
    for (const [ax, u0, u1, w] of [['x', x0, x1, z0]]) for (let u = u0 + 4; u < u1; u += 8) c.box('pietra', u - .5, u + .5, y, YG + 5, w, w + .45);
    for (let z = z0 + 4; z < 46; z += 8) c.box('pietra', x0, x0 + .45, y, YG + 5, z - .5, z + .5);
    const battente = (x, z, r) => { c.add('rame', new THREE.BoxGeometry(5.4, 6.6, .32).translate(2.7, 3.3, 0), x, y, z, r); for (const h of [.6, 2.4, 4.2, 6]) { c.add('rame', new THREE.BoxGeometry(5.4, .36, .46).translate(2.7, h, 0), x, y, z, r); for (let i = 0; i < 8; i++) c.add('rame', new THREE.SphereGeometry(.10, 10, 6).scale(1, 1, 3.0).translate(.4 + i * .66, h, 0), x, y, z, r); } };
    battente(S.x0 + .3, z1 - .6, Math.PI / 2 + .25); battente(S.x1 - .3, z1 - .6, Math.PI / 2 - .25); battente(x1 - .6, -5.7, Math.PI + .2); battente(x1 - .6, 5.7, Math.PI - .2);
    c.box('cedro', S.x0, S.x1, YG + 6.9, YG + 7.9, z1 - 2, z1 + 3).box('pietra', S.x0 - .2, S.x1 + .2, YG + 7.9, YG + 9.2, z1 - 2.2, z1 + 3.2).box('cedro', x1 - 2, x1 + 3, YG + 6.9, YG + 7.9, -6, 6).box('pietra', x1 - 2.2, x1 + 3.2, YG + 7.9, YG + 9.2, -6.2, 6.2); }
  // Palazzo di Salomone (6) e casa della figlia del faraone (7)
  { const y = T.palazzo, [a, b, d, e] = TERRAZZE.palazzo; recinto(c, a, b, d, e, y, 5); palazzo(c, -9, 13, 172, 236, y, 11, 'e'); palazzo(c, -4, 9, 183, 213, y + 11.2, 5.5, 'e', true); palazzo(c, -14, 2, 238, 264, y, 8, 'e'); }
  // Portico del Trono (3) e Portico delle Colonne: 50 x 30 cubiti (4)
  { const y = T.portici; palazzo(c, 76, 107, 195, 218, y, 9, 'e'); const w = 30 * C, l = 50 * C, x = 92, z0 = 218; c.box('lastre', x - w / 2 - 1, x + w / 2 + 1, y - 9, y + .4, z0, z0 + l + 4);
    for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) col(x + s * (w / 2 - .6), y + .4, z0 + 1.5 + i * (l - 2) / 6, 6); for (let i = 1; i < 4; i++) col(x - w / 2 + .6 + i * (w - 1.2) / 4, y + .4, z0 + l - .5, 6);
    c.box('cedro', x - w / 2 - .3, x + w / 2 + .3, y + 6.4, y + 7.2, z0, z0 + l).box('tetto', x - w / 2 - .7, x + w / 2 + .7, y + 7.2, y + 7.6, z0, z0 + l + .5); }
  // Casa della Foresta del Libano (5): 100 x 50 x 30 cubiti, quattro file di colonne di cedro
  { const y = T.foresta, L = 100 * C, W = 50 * C, H = 30 * C, x0 = 97 - L / 2, z0 = 276 - W / 2, x1 = x0 + L, z1 = z0 + W; c.box('lastre', x0 - 1.5, x1 + 1.5, y - 10, y + .4, z0 - 1.5, z1 + 1.5);
    const f = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) f.push([x0 + 4 + i * 4.4, x0 + 5.4 + i * 4.4, y + 5.6 + r * 2.5, y + 7.3 + r * 2.5]);
    const p = []; for (let i = 0; i < 7; i++) p.push([x0 + 5 + i * 5.4, x0 + 7.6 + i * 5.4, y + .4, y + 4.4]);
    c.muro('pietra', 'x', x0, x1, y, y + H, z0, z0 + 1.2, f).muro('pietra', 'x', x0, x1, y, y + H, z1 - 1.2, z1, [...f, ...p]);
    const g = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) g.push([z0 + 3.4 + i * 4.4, z0 + 4.8 + i * 4.4, y + 5.6 + r * 2.5, y + 7.3 + r * 2.5]);
    for (const x of [x0, x1 - 1.2]) c.muro('pietra', 'z', z0 + 1.2, z1 - 1.2, y, y + H, x, x + 1.2, g);
    for (let i = 0; i < 15; i++) for (let r = 0; r < 4; r++) col(x0 + 2.4 + i * (L - 4.8) / 14, y + .4, z0 + 3 + r * (W - 6) / 3, 4.6, .4);
    c.box('cedro', x0 + 1, x1 - 1, y + 5, y + 5.5, z0 + 1, z1 - 1).box('cedro', x0 - .2, x1 + .2, y + H, y + H + .6, z0 - .2, z1 + .2).box('tetto', x0 - .4, x1 + .4, y + H + .6, y + H + 1.1, z0 - .4, z1 + .4); }
  // Palazzo di Davide (9) nel suo recinto, tenda per l'Arca (10)
  { const y = T.davide, [a, b, d, e] = TERRAZZE.davide; recinto(c, a, b, d, e, y, 5); palazzo(c, -11, 6, 508, 531, y, 9, 'e'); palazzo(c, -10, 0, 509, 520, y + 9.2, 4, 'e', true);
    const t = new THREE.ExtrudeGeometry(new THREE.Shape([[-3.4, 0], [-2.6, 2.6], [0, 3.7], [2.6, 2.6], [3.4, 0]].map(p => new THREE.Vector2(...p))), { depth: 12, bevelEnabled: false }).rotateY(Math.PI / 2); c.add('tenda', t, -4, y, 547); }
  return c;
}

/** Spiazzo in piano dentro (e poco fuori) ogni porta della cinta. */
function spiazzi() { for (const o of piazze) spiana([{ p: Array.from({ length: o.nome === 'acque' ? 11 : 25 }, (_, i) => o.nome === 'acque' ? i + 14 : i).map(i => [o.x + o.nx * (i - 7), o.z + o.nz * (i - 7)]), w: 21, piatta: quota(o.x + o.nx * (o.nome === 'acque' ? 1 : 5), o.z + o.nz * (o.nome === 'acque' ? 1 : 5)), cede: .12, sfuma: o.nome === 'acque' ? 15 : 9 }]); }
export async function creaCitta() {
  spiazzi(); tracciaCanale(quota); terreVasche();
  const g = new THREE.Group(), c = edifici();
  const p = Object.values(PORTE).map(q => daCartina(...q)), merli = [...cinta(c, mura, true, p), ...cinta(c, interno, false, [daCartina(614, 1317)], 8, 3.4)];
  g.add(c.gruppo(), istanze(uvMondo(new RoundedBoxGeometry(1.35, 1.25, .7, 1, .1), 7), M.mura, merli));

  const ab = await creaAbitato(() => { terreScale(); terreCanale(); }); g.add(creaScale());
  const sedili = []; { const { x0, x1, z0, z1 } = G, fila = (a, b, f) => { const n = Math.round((b - a) / 5.6), p = (b - a) / n; for (let i = 1; i < n; i += 2) sedili.push(f(a + i * p)); }, D = 6.4 + .32; // panche di pietra fra una porta e l'altra
    fila(x0 + 8, S.x0 - 6, x => [x, z1 - D, Math.PI]); fila(S.x1 + 6, x1 - 8, x => [x, z1 - D, Math.PI]); fila(18, z1 - 8, z => [x1 - D, z, -Math.PI / 2]); fila(z0 + 8, -18, z => [x1 - D, z, -Math.PI / 2]); fila(50, z1 - 8, z => [x0 + D, z, Math.PI / 2]); }
  // Pendii coltivati fuori le mura: muretti a secco lungo le curve di livello, vigne a monte, fichi e rocce affioranti. Illustrativo.
  const valle = [], alberiV = [], occupato = [], aperto = (x, z, m) => !(x > -170 && x < 300 && z > -260 && z < 900) || !inPoligono([x, z], mura) && distLinea([x, z], mura, true) > 7 + m && !inAcqua(x, z, Math.max(.7, 3 + m)) && Math.hypot(x - canale[10].x, z - canale[10].z) > 9 && Math.hypot(x - vasche[1].cx, z - vasche[1].cz) > 6 && !piazze.some(p => Math.hypot(p.x - x, p.z - z) < 24), gr = (x, z, d = 5) => [(quota(x + d, z) - quota(x - d, z)) / (2 * d), (quota(x, z + d) - quota(x, z - d)) / (2 * d)];
  for (let prove = 0, fatti = 0; prove < 9000 && fatti < 210; prove++) { let x = 70 + rnd() * 290, z = -60 + rnd() * 860, [gx, gz] = gr(x, z), g0 = Math.hypot(gx, gz); if (!aperto(x, z, 3) || suStrada(x, z, 3) || g0 < .09 || g0 > .55 || occupato.some(o => Math.hypot(o[0] - x, o[1] - z) < 11)) continue;
    const n = 9 + Math.floor(rnd() * 15), linea = []; for (let i = 0; i < n; i++) { [gx, gz] = gr(x, z); const m = Math.hypot(gx, gz); if (m < .06 || !aperto(x, z, 1) || suStrada(x, z, 2) || occupato.some(o => Math.hypot(o[0] - x, o[1] - z) < 7)) break; linea.push([x, z, gx / m, gz / m]); x += -gz / m * 1.95; z += gx / m * 1.95; } if (linea.length < 6) continue; fatti++; const vigna = rnd() < .62;
    linea.forEach(([a, b, ux, uz], i) => { occupato.push([a, b]); valle.push(['muretto', a, b, Math.atan2(-ux, -uz), .95 + rnd() * .1]); if (vigna) for (const d of [1.7, 3.5, 5.3]) { if (rnd() < .92) valle.push(['vite', a + ux * d + (rnd() - .5) * .3, b + uz * d + (rnd() - .5) * .3, rnd() * 6.28, .85 + rnd() * .3]); } else if (i % 4 === 2) alberiV.push({ t: ['ulivo_a', 'ulivo_c', 'fico_g', 'melograno', 'ulivo_b', 'mandorlo'][Math.floor(rnd() * 6)], x: a + ux * 3, z: b + uz * 3, r: rnd() * 6.28, s: .75 + rnd() * .35 }); }); }
  for (let i = 0; i < 260; i++) { const x = 70 + rnd() * 330, z = -120 + rnd() * 980, [gx, gz] = gr(x, z); if (aperto(x, z, 2) && Math.hypot(gx, gz) > .2 && !occupato.some(o => Math.hypot(o[0] - x, o[1] - z) < 6)) valle.push(['roccia', x, z, rnd() * 6.28, .6 + rnd() * 1.1]); }
  const gc = ab.gruppo; gc.name = 'case'; g.add(gc);



  // Giardini della reggia e del palazzo di Davide (1Re 21:2; 2Re 25:4 per il giardino del re): illustrativo
  const giardini = []; for (const [x0, x1, z0, z1] of [[14.5, 21.5, 150, 169], [14.5, 21.5, 238, 277], [-14, 11, 151, 168], [9, 23, 500, 506], [9, 23, 534, 556]]) for (let x = x0; x <= x1; x += 3.4) for (let z = z0; z <= z1; z += 3.4) { const bordo = x - 3.4 < x0 || x + 3.4 > x1; if (z > 211 && z < 224 || rnd() < .25) continue; giardini.push({ t: bordo && rnd() < .5 ? 'cipresso' : ['palma', 'melograno', 'mirto', 'mirto', 'salvia', 'mandorlo'][Math.floor(rnd() * 6)], x: x + rnd() * .6, z: z + rnd() * .6, s: .62 + rnd() * .25, r: rnd() * 6.28, y: (z < 300 ? T.palazzo : T.davide) - .02 }); }
  const verde = await creaPiante([...ab.verde, ...alberiV, ...giardini, ...semina(aperto, occupato)]); g.add(verde);
  
  return { gruppo: g, posti: { ...ab, sedili, piazze, valle }, case: gc, piante: verde, vie: ab.vie, minori: g.children.slice(1) };
}

