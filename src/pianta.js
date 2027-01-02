// Pianta della città: ciò che la cartina WOL fissa (mura, porte, palazzi) e gli assi stradali che uniscono quei punti. Metri. Solo dati e geometria piana.
import { daCartina, MURA_PX, MURO_INTERNO_PX, GRANDE_CORTILE as G, SCALINATA as S, SCALA_EST as E, TERRAZZE } from './geo.js';
export const PORTE = { pecore: [755, 112], ispezione: [1035, 440], cavalli: [1050, 737], acque: [692, 1505], fonte: [495, 2015], occidentale: [425, 1500] };
export const mura = MURA_PX.map(p => daCartina(...p)), interno = MURO_INTERNO_PX.map(p => daCartina(...p)), PORTA_INTERNA = daCartina(614, 1317);
export const CANALE_PX = [[742, 1502], [747, 1530], [722, 1580], [705, 1640], [697, 1700], [680, 1770], [660, 1830], [645, 1880], [610, 1925], [580, 1975], [545, 2025], [505, 2050], [445, 2043], [428, 2062]];
/** Canale: punti ogni mezzo metro { x, z, nx, nz (traverso), W (pelo dell'acqua), w (mezza larghezza), pend, s }. Lo riempie tracciaCanale, sul rilievo spianato alle porte. */
export const canale = [], vasche = [];
const cel = new Map(), CL = 4, kc = (i, j) => (i + 512) * 4096 + j + 512;
/** Punto del canale più vicino entro r: { ...punto, d } oppure null. */
export function acquaVicina(x, z, r = 6) { const k = Math.ceil(r / CL), a = Math.floor(x / CL), b = Math.floor(z / CL); let m = null, dm = r; for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) for (const c of cel.get(kc(a + i, b + j)) ?? []) { const d = Math.hypot(c.x - x, c.z - z); if (d < dm) { dm = d; m = c; } } return m && { d: dm, w: m.w, W: m.W, s: m.s }; }
/** Distanza dall'orlo di una vasca, negativa dentro. */
export const distVasca = (v, x, z) => { if (Math.hypot(x - v.cx, z - v.cz) > v.r + 34) return 99; const d = distLinea([x, z], v.poli, true); return inPoligono([x, z], v.poli) ? -d : d; };
/** Vero se il punto è a meno di m metri dal bordo dell'acqua. */
export const inAcqua = (x, z, m = .3) => { const c = acquaVicina(x, z, 3 + m); return !!c && c.d < c.w + m || vasche.some(v => distVasca(v, x, z) < m + .9); };
/** Coordinate locali della grotta: [lungo l'acqua, di traverso]. */
export const versoGrotta = (x, z) => { const c = canale[versoGrotta.i], dx = x - c.x, dz = z - c.z; return [dx * -c.nz + dz * c.nx, dx * c.nx + dz * c.nz]; }; versoGrotta.i = 5;
export function tracciaCanale(quota) {
  // Vasche: piscina inferiore (cartina) e En-Roghel. L'orlo sta alla quota media del terreno, così metà si scava e metà si riporta
  const media = l => l.map(p => quota(...p)).sort((a, b) => a - b), tondo = (x, z, r, n) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, z + Math.sin(i / n * 6.2832) * r]);
  { const poli = [[366, 2060], [385, 2054], [458, 2068], [456, 2080], [418, 2148], [404, 2150], [384, 2115]].map(q => daCartina(...q)), q = media(poli), orlo = q[Math.floor(q.length / 2)] + .1; vasche.push({ poli, orlo, acqua: orlo - .95, fondo: orlo - 2.7, muro: .0, sfuma: 13, scala: 7, passo: 1.15, cordolo: 1.25, gradini: [3, 9] });
    const r = tondo(69, 1241, 1.75, 16), y = Math.max(...media(r)) + .05; vasche.push({ poli: r, orlo: y, acqua: y - .45, fondo: y - 2.1, muro: .5, sfuma: 5, scala: 4, passo: .7, cordolo: .62 }); }
  for (const v of vasche) { v.cx = v.poli.reduce((s, p) => s + p[0], 0) / v.poli.length; v.cz = v.poli.reduce((s, p) => s + p[1], 0) / v.poli.length; v.r = Math.max(...v.poli.map(p => Math.hypot(p[0] - v.cx, p[1] - v.cz))); }
  // Guida: la linea della cartina ogni 4 m dopo la polla. L'acqua cala appena (1,2%) finché il pendio non scende da sé; il letto si scosta dalla guida per restare a filo del terreno
  const G_ = [...CANALE_PX.slice(0, -1).map(q => daCartina(...q)), [-36.6, 822.65]], g = [], fine = vasche[0].orlo - .32, testa = [[84.6, 540.0], [87.6, 540.4], [90.6, 542.2], [92.4, 546.8]]; for (let i = 2; i < G_.length; i++) { const a = G_[i - 1], b = G_[i], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4); for (let k = i === 2 ? 1 : 0; k < n; k++) g.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } g.push(G_.at(-1));
  let W = quota(90, 541) - 1.5; const W0 = W, o = [], n = g.length, norm = i => { const a = g[Math.max(0, i - 2)], b = g[Math.min(n - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  g.forEach((p, i) => { W = Math.max(fine, Math.min(W - .048, quota(...p) - .45)); const [nx, nz] = norm(i), lim = Math.min(1, (n - 1 - i) / 9); let m = 1e9, r = 0; for (let k = -9; k <= 20; k += .5) { const f = k * lim, e = Math.abs(quota(p[0] + nx * f, p[1] + nz * f) - W - .45) + .03 * Math.abs(f); if (e < m) { m = e; r = f; } } o.push(r); });
  let u = o; for (let k = 0; k < 10; k++) u = u.map((v, i) => i === n - 1 ? 0 : ((u[i - 1] ?? v) + 2 * v + (u[i + 1] ?? v)) / 4);
  let l = [...testa, ...g.map((p, i) => { const [nx, nz] = norm(i); return [p[0] + nx * u[i], p[1] + nz * u[i]]; }).slice(1)]; for (let k = 0; k < 3; k++) l = l.map((p, i) => i < 3 || i > l.length - 3 ? p : [0, 1].map(a => (l[i - 1][a] + 2 * p[a] + l[i + 1][a]) / 4));
  // Catmull-Rom a passo di mezzo metro
  const f = [], P = i => l[Math.max(0, Math.min(l.length - 1, i))]; for (let i = 0; i < l.length - 1; i++) for (let k = 0; k < 24; k++) { const t = k / 24, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; f.push([0, 1].map(e => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3))); } f.push(l.at(-1));
  let s = 0, da = 0; const c = [{ x: f[0][0], z: f[0][1], s: 0 }]; for (let i = 1; i < f.length; i++) { const D = Math.hypot(f[i][0] - f[i - 1][0], f[i][1] - f[i - 1][1]); s += D; if (s - da >= .5) { da = s; c.push({ x: f[i][0], z: f[i][1], s }); } }
  // Pelo dell'acqua: mai in salita, pendenza addolcita, piccoli salti dove scende
  { const k = c.findIndex(q => q.s > 60 && distVasca(vasche[0], q.x, q.z) < .12); if (k > 0) c.length = k + 1; } // il canale finisce sull'orlo della piscina
  W = W0; const L = c.at(-1).s; let y = c.map((q, i) => (W = i < 14 ? W0 : Math.max(fine, Math.min(W - .004, Math.max(W - .07, quota(q.x, q.z) - .45), fine + .105 * (L - q.s))))); for (let k = 0; k < 60; k++) y = y.map((v, i) => i && i < y.length - 1 ? (y[i - 1] + 2 * v + y[i + 1]) / 4 : v);
  const pe = y.map((v, i) => Math.max(0, (y[Math.max(0, i - 6)] - y[Math.min(y.length - 1, i + 6)]) / 6)); y = y.map((v, i) => v + 1.25 * pe[i] * Math.sin(c[i].s * .62 + 1.7 * Math.sin(c[i].s * .13)) * Math.min(1, i / 30, (y.length - 1 - i) / 12));
  const h = v => Math.sin(v * .37) * .5 + Math.sin(v * .91 + 2) * .3 + Math.sin(v * 1.9 + 4) * .2; canale.length = 0; cel.clear();
  c.forEach((q, i) => { const a = c[Math.max(0, i - 2)], b = c[Math.min(c.length - 1, i + 2)], m = Math.hypot(b.x - a.x, b.z - a.z); Object.assign(q, { nx: (b.z - a.z) / m, nz: -(b.x - a.x) / m, W: y[i], w: .60 + .13 * h(q.s) + 1.25 * Math.exp(-(((q.s - 5.6) / 2.5) ** 2)) + (q.s < 5 ? .35 : 0), pend: Math.max(0, (y[Math.max(0, i - 1)] - y[Math.min(y.length - 1, i + 1)]) / (c[Math.min(c.length - 1, i + 1)].s - c[Math.max(0, i - 1)].s)) });
    canale.push(q); const k = kc(Math.floor(q.x / CL), Math.floor(q.z / CL)); (cel.get(k) ?? cel.set(k, []).get(k)).push(q); });
}
export const segDist = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz); };
export const distLinea = (p, l, chiusa) => { let m = 1e9; for (let i = chiusa ? 0 : 1; i < l.length; i++) m = Math.min(m, segDist(p, l[(i || l.length) - 1], l[i])); return m; };
export const inPoligono = ([x, z], l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > z) !== (l[j][1] > z) && x < (l[j][0] - l[i][0]) * (z - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
/** Per ogni porta: punto, normale verso l'interno (nx, nz), direzione del muro (tx, tz). */
export const piazze = Object.entries(PORTE).map(([nome, q]) => { const p = daCartina(...q); let best = 1e9, u = [1, 0]; for (let i = 0; i < mura.length; i++) { const a = mura[(i || mura.length) - 1], b = mura[i], d = segDist(p, a, b), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < best) { best = d; u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; } }
  const s = inPoligono([p[0] - u[1] * 8, p[1] + u[0] * 8], mura) ? 1 : -1; return { nome, x: p[0], z: p[1], nx: -u[1] * s, nz: u[0] * s, tx: u[0], tz: u[1] }; });
const porta = n => piazze.find(p => p.nome === n), in_ = (n, d = 7) => { const p = porta(n); return [p.x + p.nx * d, p.z + p.nz * d]; }, out = (n, d = 7) => in_(n, -d);
// Capisaldi dentro le mura: piede della scalinata (8), porte dei palazzi (3-6, 9), porta est del grande cortile
/** Punto a d metri dalla porta interna, sull'asse del varco (perpendicolare al muro; d > 0 verso sud). */
const passo = d => { let m = 1e9, n = [0, 1]; for (let i = 1; i < interno.length; i++) { const a = interno[i - 1], b = interno[i], e = segDist(PORTA_INTERNA, a, b), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (e < m) { m = e; n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; } } const s = Math.sign(n[1]) || 1; return [PORTA_INTERNA[0] + n[0] * s * d, PORTA_INTERNA[1] + n[1] * s * d]; };
/** Attraversa la porta diritto: da dentro a fuori. */
const varco = n => ({ da: in_(n), per: [out(n, 9)] });
const PIEDE = [54, 299], CROCE = [31, 578], REGGIA = [36, 214], TRONO = [120, 206], CORTE_EST = [184, 0];
export const ASSI = [
  { nome: 'Via maestra', w: 4.4, fissi: [passo(-7), PORTA_INTERNA, passo(7), CROCE], da: PIEDE, per: [passo(-7), PORTA_INTERNA, passo(7), [36, 528], CROCE], a: in_('fonte') },
  { nome: 'Via della Porta dei Cavalli', w: 3.8, fissi: [], da: PIEDE, per: [[128, 306]], a: in_('cavalli') },
  { nome: 'Via della Porta delle Acque', w: 4.2, da: CROCE, a: in_('acque') },
  { nome: 'Via della Porta occidentale', w: 4.2, da: CROCE, a: in_('occidentale') },
  { nome: 'Via dell’Ispezione', w: 3.8, da: in_('cavalli'), per: [CORTE_EST], a: in_('ispezione') },
  { nome: 'Via delle Pecore', w: 3.8, da: CORTE_EST, per: [[162, -88]], a: in_('pecore') },
  { nome: 'Via della Reggia', w: 3.8, da: PIEDE, per: [[36, 290]], a: [36, 160] },
  { nome: 'Via dei Portici', w: 3.8, da: [128, 306], per: [TRONO, [118, 180]], a: [66, 180] },
  { nome: 'Via del re', w: 3.8, fissi: [], da: [43, 205], a: [27, 205] }, // dal pianerottolo della scalinata alla porta del palazzo, attraverso la Via della Reggia
  { nome: 'Via della Foresta', w: 3.8, fissi: [], da: PIEDE, per: [[65, 299]], a: [70.5, 276] },
  { nome: 'Via del trono', w: 3.2, fissi: [], da: TRONO, a: [118.5, 206] },
  { nome: 'Via di Davide', w: 3.4, fissi: [], da: [31, 484], a: [14, 494] },
  { nome: 'Via di cinta a ponente', w: 3.2, da: in_('pecore'), per: [[20, -124], [-66, -90]], a: [-66, 84] }, // più a sud la reggia arriva alle mura
  { nome: 'Via sotto la reggia', w: 3.2, da: PIEDE, a: [-14, 298] },
];
export const FUORI = [
  { nome: 'Strada del Chidron', da: in_('cavalli'), per: [out('cavalli', 9), daCartina(790, 1500)], a: [78, 1232] },
  { nome: 'Sentiero di Ghihon', da: in_('acque'), per: [out('acque', 6), [79, 503], [88, 530]], a: [100.6, 532], max: .3 },
  { nome: 'Salita degli Ulivi', w: 2.8, da: in_('ispezione'), per: [out('ispezione', 9), [330, 60]], a: [820, 60] }, // 2Sa 15:30
  { nome: 'Sentiero di En-Roghel', ...varco('fonte'), a: [78, 1232] },
  { nome: 'Strada del nord', w: 2.8, ...varco('pecore'), a: [130, -410] },
  { nome: 'Strada di ponente', ...varco('occidentale'), a: [-400, 610] },
];
/** Via anulare: corre parallela alle mura, con una fila di case fra sé e il muro, come a Beersheba, Tell en-Nasbeh e Tell Beit Mirsim (IX-VII sec. a.E.V.). Rende i tratti percorribili fra due punti. */
export function anulari(ok, quota) {
  const L = [0], n = mura.length, D = 13.5; for (let i = 0; i < n; i++) L.push(L[i] + Math.hypot(mura[(i + 1) % n][0] - mura[i][0], mura[(i + 1) % n][1] - mura[i][1]));
  const tot = L[n], punto = s => { s = ((s % tot) + tot) % tot; let i = 0; while (L[i + 1] < s) i++; const t = (s - L[i]) / (L[i + 1] - L[i]), a = mura[i], b = mura[(i + 1) % n], l = L[i + 1] - L[i], x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; for (const q of [1, -1]) { const p = [x - (b[1] - a[1]) / l * q * D, z + (b[0] - a[0]) / l * q * D]; if (inPoligono(p, mura) && distLinea(p, mura, true) > D * .86) return p; } return null; };
  const o = []; let c = [], prima = null; const chiudi = () => { if (c.length > 3) o.push({ nome: 'Via delle mura', tipo: 'via', w: 2.6, max: .3, giri: 14, fissi: [], da: c[0], per: c.slice(1, -1), a: c.at(-1) }); c = []; prima = null; };
  for (let s = 0; s < tot + 1; s += 14) { const p = punto(s); if (!p || p[0] < 0 && p[1] > 125 && p[1] < 285) continue; if (distLinea(p, interno, false) < 24) { chiudi(); continue; } // dietro la reggia il passaggio è chiuso
if (!ok(...p) || prima && (Math.abs(quota(...p) - quota(...prima)) > 5.5 || Math.hypot(p[0] - prima[0], p[1] - prima[1]) > 34)) { chiudi(); if (!ok(...p)) continue; } c.push(p); prima = p; } chiudi(); return o;
}
/** Accessi ai palazzi: niente case davanti alle porte e ai pianerottoli. */
const SGOMBRI = [[24, 48, 199, 211], [60, 73, 226, 239], [56, 75, 262, 304], [112, 121, 201, 211], [7, 21, 485, 499]];
/** Siti che occupano spazio (siti.js). r: verso della fronte; piano: larghezza spianata; raggio: spazio vietato a case, vie e piante. */
export const SITI = [
  { t: 'deposito', x: 100, z: 164, r: 0, piano: 13, lungo: 9, raggio: 11, box: [93, 107, 154, 175.5] }, // 1Re 9:19; 1Cr 27:25
  { t: 'deposito', x: 174, z: 130, r: 0, piano: 13, lungo: 9, raggio: 11, box: [167, 181, 120, 141.5] }, // presso la Porta dei Cavalli: 1Re 4:26
  { t: 'sepolcro_re', x: -25, z: 716, r: -Math.PI / 2 - .1, piano: 0, su: .1, raggio: 10, box: [-33, -17, 707, 725] }, // 1Re 2:10; 11:43; Ne 3:16
  { t: 'terrapieno', x: 47, z: 530, x0: 40.2, x1: 53, z0: 510, z1: 552, raggio: 0, box: [38.8, 55, 508, 554] },
  ...[[108, -258], [131, -244], [116, -232]].map(([x, z], i) => ({ t: 'aia', x, z, r: i * 2.1, piano: 15, sfuma: 7, raggio: 10 })),
  ...[[262, 372, 0], [283, 410, 0], [268, 448, 0], [290, 486, 0], [262, 530, 0], [281, 566, 0], [255, 610, 0], [276, 335, 0]].map(([x, z]) => ({ t: 'sepolcro', x, z, r: -Math.PI / 2 + Math.sin(z) * .3, raggio: 6, su: .05 })),
];
const neiSiti = (x, z, m = 0) => SITI.some(s => s.box ? x > s.box[0] - m && x < s.box[1] + m && z > s.box[2] - m && z < s.box[3] + m : Math.hypot(x - s.x, z - s.z) < s.raggio + m);
export { neiSiti };
/** Aree occupate e funzioni "si può passare" / "si può costruire". */
export function campo() {
  const edifici = [[G.x0 - 2, G.x1 + 4, G.z0 - 2, G.z1 + 4], [S.x0 - 1.2, S.x1 + 1.2, S.z0, S.z1], [E.x0, E.x1 + 1.2, E.z0 - 1.2, E.z1 + 1.2], ...Object.values(TERRAZZE).map(([a, b, d, e]) => [a, b, d, e])], dentro = (x, z, m) => edifici.some(([a, b, d, e]) => x > a - m && x < b + m && z > d - m && z < e + m), can = canale.filter((q, i) => i % 6 === 0 && q.z < 720).map(q => [q.x, q.z]);
  const nel = (x, z, m) => inPoligono([x, z], mura) && distLinea([x, z], mura, true) > m, in0 = (x, z, m) => Math.hypot(x - PORTA_INTERNA[0], z - PORTA_INTERNA[1]) < 4 || distLinea([x, z], interno, false) > m;
  return { mura, interno, PIAZZE: { edifici }, vietati: (x, z) => dentro(x, z, 0), strada: (x, z) => nel(x, z, 6) && !neiSiti(x, z, 2.4) && !dentro(x, z, 3.2) && in0(x, z, 4.5),
    costruibile: (x, z, m = 0) => !neiSiti(x, z, m) && !SGOMBRI.some(([a, b, d, e]) => x > a - m && x < b + m && z > d - m && z < e + m) && nel(x, z, 4.4 + m) && !dentro(x, z, 1.2 + m * .6) && distLinea([x, z], interno, false) > 3 + m && !piazze.some(p => Math.hypot(p.x + p.nx * 6 - x, p.z + p.nz * 6 - z) < 13 + m * .4) && Math.hypot(x - PIEDE[0], z - PIEDE[1] - 6) > 15 + m * .5 && Math.hypot(x - CORTE_EST[0], z) > 10 + m * .5 && Math.hypot(x - CROCE[0], z - CROCE[1]) > 7 + m * .5,
    fuori: (x, z) => !neiSiti(x, z, 2) && !inPoligono([x, z], mura) && distLinea([x, z], mura, true) > 8 && (!can.length || distLinea([x, z], can, false) > 4.6) };
}
