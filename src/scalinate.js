// Le due salite al grande cortile: a sud dai palazzi (1Re 10:5; cartina WOL), a est dalla Porta dell'Ispezione (illustrativa: serve a colmare il dislivello).
// Prima si modella il terreno attorno, poi si posano gradini, parapetti, soglie e pianerottoli: così nulla resta sospeso o sepolto.
import { Costruttore } from './costruttore.js';
import { SCALINATA as S, SCALA_EST as E, GRANDE_CORTILE as G, Y_GRANDE_CORTILE as YG } from './geo.js';
import { quota, modella, FONDO_SCALA } from './terreno.js';
// u corre lungo la salita dall'alto (u0) al piede (u1); w è di traverso
/** varchi: pianerottoli aperti nei parapetti, [lato, da, a, lunghezza]: a ponente verso il palazzo del re, a levante verso i portici. */
export const SCALE = [
  { asse: 'z', u0: S.z0 + 2, u1: S.z1, c: (S.x0 + S.x1) / 2, m: (S.x1 - S.x0) / 2, soglia: G.z1 - .2, salti: 24, muro: 7, piazza: 6, cala: 24, varchi: [[-1, 202, 208, 4], [1, 229.3, 235.3, 12.5]], piede: () => FONDO_SCALA },
  { asse: 'x', u0: E.x0, u1: E.x1, c: 0, m: E.z1, soglia: G.x1 - .2, salti: 8, muro: 15, piazza: 7, cala: 10, piede: () => quota(E.x1 + 4, 0) + .12 },
];
const sm = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, piani = s => s.varchi ?? [], sodo = s => s.u1 - s.u0 - piani(s).reduce((t, v) => t + v[2] - v[1], 0);
/** Quota della salita nel punto u: i pianerottoli sono in piano. */
export const alta = (s, u) => YG + (s.y - YG) * Math.min(1, Math.max(0, (u - s.u0 - piani(s).reduce((t, v) => t + Math.min(v[2] - v[1], Math.max(0, u - v[1])), 0)) / sodo(s)));
/** Quota del gradino, o null fuori dalle scale. */
export function suScala(x, z) { for (const s of SCALE) { const [u, w] = s.asse === 'z' ? [z, x] : [x, z]; if (s.y !== undefined && u > s.soglia && u < s.u1 + 3.4 && Math.abs(w - s.c) < s.m) return alta(s, u) + .1; } return null; }
/** Dopo le vie: il terreno passa sotto i gradini, non supera mai i parapetti e al piede si allarga in uno spiazzo in piano. */
export function terreScale() {
  for (const s of SCALE) { s.y = s.piede(); const a = s.u0 - 4, b = s.u1 + s.piazza + s.cala + 2, l = s.m + 14, f = (u, w, h) => { const p = Math.abs(w - s.c) - s.m - 1.2;
      if (u <= s.u1 + 1) { if (u < s.u0 - 3) return h; const y = alta(s, u), lim = p < .5 ? y - 1.3 : y - .45; let r = h <= lim ? h : lim + (h - lim) * sm((p - 2.5) / 9); for (const [lato, a_, b_, l_] of piani(s)) if ((w - s.c) * lato > 0 && p > -.5) { const k = (1 - sm(Math.max(0, a_ - .5 - u, u - b_ - .5) / 4)) * (1 - sm((p - l_ - 1) / 9)); r += (alta(s, (a_ + b_) / 2) - .02 - (p < l_ - 2 ? .25 : 0) - r) * k; } return r; }
      const d = Math.hypot(Math.max(0, p - 1) / 10, Math.max(0, u - s.u1 - s.piazza) / s.cala); return s.y - .07 + (h - s.y + .07) * sm(d); };
    s.asse === 'z' ? modella((x, z, h) => f(z, x, h), s.c - l, s.c + l, a, b) : modella((x, z, h) => f(x, z, h), a, b, s.c - l, s.c + l); }
}
export function creaScale() {
  const c = new Costruttore(1);
  for (const s of SCALE) { const L = s.u1 - s.u0, n = Math.round((YG - s.y) / .18), d = sodo(s) / n, box = (m, u0, u1, y0, y1, w0, w1) => s.asse === 'z' ? c.box(m, w0, w1, y0, y1, u0, u1) : c.box(m, u0, u1, y0, y1, w0, w1), a = s.c - s.m, b = s.c + s.m;
    box('lastre', s.soglia, s.u0 + .02, YG - 9, YG + .1, a, b); // soglia fra il lastricato del cortile e il primo gradino
    { const tratti = [s.u0, ...piani(s).flatMap(v => [v[1], v[2]]), s.u1]; for (let t = 0; t < tratti.length; t += 2) { const a0 = tratti[t], a1 = tratti[t + 1], m = Math.round((a1 - a0) / d), h0 = alta(s, a0), h1 = alta(s, a1); for (let i = 0; i < m; i++) { const y = h0 + .1 + (h1 - h0) * (i + 1) / m; box('lastre', a0 + (a1 - a0) * i / m, a0 + (a1 - a0) * (i + 1) / m, y - 2.4, y, a, b); } } for (const [, a0, a1] of piani(s)) box('lastre', a0, a1, alta(s, a0) - 2.4, alta(s, a0) + .1, a, b); }
    box('lastre', s.u1, s.u1 + 3.4, s.y - 2.4, s.y + .06, a - 1.2, b + 1.2); // pianerottolo al piede
    for (const w of [a - 1.2, b]) { const lato = w < s.c ? -1 : 1, v = piani(s).filter(q => q[0] === lato); for (let i = 0; i < s.salti; i++) { const u = s.u0 + i * L / s.salti, u2 = u + L / s.salti + .02, y = alta(s, u), q = v.find(q => q[1] < u2 && q[2] > u); for (const [g, h] of q ? [[u, q[1]], [q[2], u2]] : [[u, u2]]) if (h - g > .05) box('pietra', g, h, y - s.muro, y + 1.1, w, w + 1.2); }
      box('pietra', s.u1 - .15, s.u1 + 1.5, s.y - 3, s.y + 1.75, w - .15, w + 1.35); box('pietra', s.u1 - .3, s.u1 + 1.65, s.y + 1.75, s.y + 2, w - .3, w + 1.5); } }
  return c.gruppo();
}
