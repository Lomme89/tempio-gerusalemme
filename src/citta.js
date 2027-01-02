// Blockout della città: mura, porte, palazzi, case, acqua, vegetazione. Misure in metri.
import { segnaPiedi, pietreCadute } from './piede.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Costruttore, uvMondo } from './costruttore.js';
import { M } from './materiali.js';
import { quota, spiana, TERRAZZE_Y as T } from './terreno.js';
import { istanze, modello } from './tempio.js';
import { creaSiti, terreSiti, aValle } from './siti.js';
import { Cinta } from './cinta.js';
import { creaAbitato } from './abitato.js';
import { terreScale, creaScale } from './scalinate.js';
import { creaReggia } from './reggia.js';
import { SALOMONE as SA } from './reggia-pianta.js';
import { semina, creaPiante } from './piante.js';
import { suStrada } from './strade.js';
import { terreVasche, terreCanale } from './acque.js';
import { PORTE, mura, interno, piazze, segDist, distLinea, inPoligono, inAcqua, neiSiti, SITI, tracciaCanale, canale, vasche } from './pianta.js';
export { PORTE, inPoligono };
import { CUBITO as C, daCartina, GRANDE_CORTILE as G, TERRAZZE, SCALINATA as S, Y_GRANDE_CORTILE as YG } from './geo.js';

let seme = 7; const rnd = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
function edifici() {
  const c = new Costruttore(1);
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
  // I palazzi reali stanno in reggia.js
  // Tenda per l'Arca (10), nel recinto del palazzo di Davide
  { const y = T.davide;
    const t = new THREE.ExtrudeGeometry(new THREE.Shape([[-3.4, 0], [-2.6, 2.6], [0, 3.7], [2.6, 2.6], [3.4, 0]].map(p => new THREE.Vector2(...p))), { depth: 12, bevelEnabled: false }).rotateY(Math.PI / 2); c.add('tenda', t, -4, y, 547); }
  return c;
}

/** Spiazzo in piano dentro (e poco fuori) ogni porta della cinta. */
function spiazzi() { for (const o of piazze) spiana([{ p: Array.from({ length: o.nome === 'acque' ? 11 : 25 }, (_, i) => o.nome === 'acque' ? i + 14 : i).map(i => [o.x + o.nx * (i - 7), o.z + o.nz * (i - 7)]), w: 21, piatta: quota(o.x + o.nx * (o.nome === 'acque' ? 1 : 5), o.z + o.nz * (o.nome === 'acque' ? 1 : 5)), cede: .12, sfuma: o.nome === 'acque' ? 15 : 9 }]); }
export async function creaCitta() {
  spiazzi(); terreSiti(); tracciaCanale(quota); terreVasche();
  const g = new THREE.Group(), c = edifici();
  const p = Object.values(PORTE).map(q => daCartina(...q)), pi = [daCartina(614, 1317)], k = new Cinta(c), dentro = (x, z) => inPoligono([x, z], mura), nord = (x, z, x0, z0) => z < z0;

  const ab = await creaAbitato(() => { terreScale(); terreCanale(); }); g.add(creaScale());
  k.tratto(mura, true, p, (x, z) => !dentro(x, z), 9, 4); k.tratto(interno, false, pi, nord, 8, 3.4); for (const q of p) { const { q: r } = k.porta(q, mura, true, dentro); k.scala(r, 1, mura, true, 4, 9) || k.scala(r, -1, mura, true, 4, 9); } for (const q of pi) k.porta(q, interno, false, (x, z) => z > q[1]);
  g.add(c.gruppo(), k.gruppo());
  const reggia = await creaReggia(); g.add(reggia.gruppo);
  const sedili = []; { const { x0, x1, z0, z1 } = G, fila = (a, b, f) => { const n = Math.round((b - a) / 5.6), p = (b - a) / n; for (let i = 1; i < n; i += 2) sedili.push(f(a + i * p)); }, D = 6.4 + .32; // panche di pietra fra una porta e l'altra
    fila(x0 + 8, S.x0 - 6, x => [x, z1 - D, Math.PI]); fila(S.x1 + 6, x1 - 8, x => [x, z1 - D, Math.PI]); fila(18, z1 - 8, z => [x1 - D, z, -Math.PI / 2]); fila(z0 + 8, -18, z => [x1 - D, z, -Math.PI / 2]); fila(50, z1 - 8, z => [x0 + D, z, Math.PI / 2]); }
  // Pendii coltivati fuori le mura: muretti a secco lungo le curve di livello, vigne a monte, fichi e rocce affioranti. Illustrativo.
  const valle = [], alberiV = [], occupato = [], torri = [], aperto = (x, z, m) => !neiSiti(x, z, m) && ( !(x > -170 && x < 300 && z > -260 && z < 900) || !inPoligono([x, z], mura) && distLinea([x, z], mura, true) > 7 + m && !inAcqua(x, z, Math.max(.7, 3 + m)) && Math.hypot(x - canale[10].x, z - canale[10].z) > 9 && Math.hypot(x - vasche[1].cx, z - vasche[1].cz) > 6 && !piazze.some(p => Math.hypot(p.x - x, p.z - z) < 24)) && !torri.some(t => Math.hypot(t[0] - x, t[1] - z) < 4 + m || Math.hypot(t[2] - x, t[3] - z) < 5 + m), gr = (x, z, d = 5) => [(quota(x + d, z) - quota(x - d, z)) / (2 * d), (quota(x, z + d) - quota(x, z - d)) / (2 * d)];
  for (let prove = 0, fatti = 0; prove < 9000 && fatti < 210; prove++) { let x = 70 + rnd() * 290, z = -60 + rnd() * 860, [gx, gz] = gr(x, z), g0 = Math.hypot(gx, gz); if (!aperto(x, z, 3) || suStrada(x, z, 3) || g0 < .09 || g0 > .55 || occupato.some(o => Math.hypot(o[0] - x, o[1] - z) < 11)) continue;
    const n = 9 + Math.floor(rnd() * 15), linea = []; for (let i = 0; i < n; i++) { [gx, gz] = gr(x, z); const m = Math.hypot(gx, gz); if (m < .06 || !aperto(x, z, 1) || suStrada(x, z, 2) || occupato.some(o => Math.hypot(o[0] - x, o[1] - z) < 7)) break; linea.push([x, z, gx / m, gz / m]); x += -gz / m * 1.95; z += gx / m * 1.95; } if (linea.length < 6) continue; fatti++; const vigna = rnd() < .62;
    linea.forEach(([a, b, ux, uz], i) => { occupato.push([a, b]); valle.push(['muretto', a, b, Math.atan2(-ux, -uz), .95 + rnd() * .1]); if (vigna) for (const d of [1.7, 3.5, 5.3]) { if (rnd() < .92) valle.push(['vite', a + ux * d + (rnd() - .5) * .3, b + uz * d + (rnd() - .5) * .3, rnd() * 6.28, .85 + rnd() * .3]); } else if (i % 4 === 2) alberiV.push({ t: ['ulivo_a', 'ulivo_c', 'fico_g', 'melograno', 'ulivo_b', 'mandorlo'][Math.floor(rnd() * 6)], x: a + ux * 3, z: b + uz * 3, r: rnd() * 6.28, s: .75 + rnd() * .35 }); }); }
  // Torri e strettoi delle vigne (Isa 5:1, 2): accanto alle file di viti, dove il pendio è dolce
  for (let i = 0; i < valle.length && torri.length < 7; i += 3) { const [t, a, b] = valle[i]; if (t !== 'vite' || torri.some(q => Math.hypot(q[0] - a, q[1] - b) < 95)) continue; for (let k = 0; k < 10; k++) { const w = k * .63, x = a + Math.cos(w) * 11, z = b + Math.sin(w) * 11, sx = x + Math.cos(w + .9) * 8.5, sz = z + Math.sin(w + .9) * 8.5, buono = (x, z, r) => aperto(x, z, 2) && !suStrada(x, z, r) && !occupato.some(o => Math.hypot(o[0] - x, o[1] - z) < r) && Math.hypot(...gr(x, z)) < .30, lib = (x, z, r) => buono(x, z, r) && !valle.some(v => Math.hypot(v[1] - x, v[2] - z) < r - 1); if (lib(x, z, 4) && lib(sx, sz, 5)) { torri.push([x, z, sx, sz, aValle(x, z)]); break; } } }
  for (let i = 0; i < 260; i++) { const x = 70 + rnd() * 330, z = -120 + rnd() * 980, [gx, gz] = gr(x, z); if (aperto(x, z, 2) && Math.hypot(gx, gz) > .2 && !occupato.some(o => Math.hypot(o[0] - x, o[1] - z) < 6)) valle.push(['roccia', x, z, rnd() * 6.28, .6 + rnd() * 1.1]); }
  g.add(await creaSiti({ cisterne: [...ab.cisterne, ...piazze.map(q => [q.x - q.tx * 10.5 + q.nx * 12.6, q.z - q.tz * 10.5 + q.nz * 12.6])], torri }));
  const rett = (x, z, hx, hz, r = 0) => ({ x, z, ux: Math.cos(r), uz: -Math.sin(r), a: -hx, b: hx, c: -hz, d: hz });
  segnaPiedi([...k.impronte, ...ab.case_.map(({ x, z, m }) => { const e = m.elements, s = Math.hypot(e[0], e[2]); return rett(x, z, 4 * s, 4 * s, Math.atan2(-e[2], e[0])); }), ...SITI.filter(s => s.t === 'deposito' || s.t === 'sepolcro_re').map(s => rett((s.box[0] + s.box[1]) / 2, (s.box[2] + s.box[3]) / 2, (s.box[1] - s.box[0]) / 2 - .8, (s.box[3] - s.box[2]) / 2 - .8)), ...SITI.filter(s => s.t === 'sepolcro').map(s => rett(s.x, s.z, 3.2, 2.2, s.r ?? 0)), ...torri.flatMap(([x, z, sx, sz, r]) => [rett(x, z, 2, 2, r), rett(sx, sz, 2.8, 1.6, r)]), ...[G, ...Object.values(TERRAZZE).map(([x0, x1, z0, z1]) => ({ x0, x1, z0, z1 }))].map(q => rett((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2, (q.x1 - q.x0) / 2, (q.z1 - q.z0) / 2))]);
  g.add(pietreCadute(k.impronte.map(r => ({ ...r, libero: (x, z) => !suStrada(x, z, .6) && !inAcqua(x, z, .2) }))));
  const gc = ab.gruppo; gc.name = 'case'; g.add(gc);



  // Giardini della reggia e del palazzo di Davide (1Re 21:2; 2Re 25:4 per il giardino del re): illustrativo
  const giardini = [], pianta = (t, x, z, s, y) => giardini.push({ t, x, z, s, r: rnd() * 6.28, y }), specie = ['palma', 'melograno', 'mirto', 'mirto', 'salvia', 'mandorlo'];
  for (const [x0, x1, z0, z1] of [[17, 22, 150.5, 201.5], [18.5, 22, 211, 277.5], [-13, 15, 150.5, 168.5], [4.5, 9, 256, 276], [18.5, 23.5, 503.5, 517.5], [10, 23.5, 527, 556]]) for (let x = x0; x <= x1; x += 3.2) for (let z = z0; z <= z1; z += 3.2) { const bordo = x - 3.2 < x0 || x + 3.2 > x1; if (rnd() < .22) continue; pianta(bordo && rnd() < .42 ? 'cipresso' : specie[Math.floor(rnd() * 6)], x + rnd() * .5, z + rnd() * .5, .62 + rnd() * .28, (z < 300 ? T.palazzo : T.davide) - .02); }
  { const [x, z, a, b] = SA.vasca; for (const i of [-1, 1]) for (const j of [-1, 1]) pianta(i * j > 0 ? 'melograno' : 'mirto', x + i * (a + 1.3), z + j * (b + .9), .55, T.palazzo + .43); } // attorno alla vasca del cortile
  const verde = await creaPiante([...ab.verde, ...alberiV, ...giardini, ...semina(aperto, occupato)]); g.add(verde);
  
  return { gruppo: g, posti: { ...ab, sedili, piazze, valle }, case: gc, piante: verde, vie: ab.vie, reggia, minori: g.children.slice(1) };
}

