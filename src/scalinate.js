// Le due salite al grande cortile: a sud dai palazzi (1Re 10:5; cartina WOL), a est dalla Porta dell'Ispezione (illustrativa: serve a colmare il dislivello).
// Prima si modella il terreno attorno, poi si posano gradini, parapetti, soglie e pianerottoli: così nulla resta sospeso o sepolto.
import { Costruttore } from './costruttore.js';
import { SCALINATA as S, SCALA_EST as E, GRANDE_CORTILE as G, Y_GRANDE_CORTILE as YG } from './geo.js';
import { quota, modella, FONDO_SCALA } from './terreno.js';
// u corre lungo la salita dall'alto (u0) al piede (u1); w è di traverso
const SCALE = [
  { asse: 'z', u0: S.z0 + 2, u1: S.z1, c: (S.x0 + S.x1) / 2, m: (S.x1 - S.x0) / 2, soglia: G.z1 - .2, salti: 24, muro: 7, piazza: 6, cala: 24, piede: () => FONDO_SCALA },
  { asse: 'x', u0: E.x0, u1: E.x1, c: 0, m: E.z1, soglia: G.x1 - .2, salti: 8, muro: 15, piazza: 7, cala: 10, piede: () => quota(E.x1 + 4, 0) + .12 },
];
const sm = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, alta = (s, u) => YG + (s.y - YG) * Math.min(1, Math.max(0, (u - s.u0) / (s.u1 - s.u0)));
/** Quota del gradino, o null fuori dalle scale. */
export function suScala(x, z) { for (const s of SCALE) { const [u, w] = s.asse === 'z' ? [z, x] : [x, z]; if (s.y !== undefined && u > s.soglia && u < s.u1 + 3.4 && Math.abs(w - s.c) < s.m) return alta(s, u) + .1; } return null; }
/** Dopo le vie: il terreno passa sotto i gradini, non supera mai i parapetti e al piede si allarga in uno spiazzo in piano. */
export function terreScale() {
  for (const s of SCALE) { s.y = s.piede(); const a = s.u0 - 4, b = s.u1 + s.piazza + s.cala + 2, l = s.m + 14, f = (u, w, h) => { const p = Math.abs(w - s.c) - s.m - 1.2;
      if (u <= s.u1 + 1) { if (u < s.u0 - 3) return h; const y = alta(s, u), lim = p < .5 ? y - 1.3 : y - .45; return h <= lim ? h : lim + (h - lim) * sm((p - 2.5) / 9); }
      const d = Math.hypot(Math.max(0, p - 1) / 10, Math.max(0, u - s.u1 - s.piazza) / s.cala); return s.y - .07 + (h - s.y + .07) * sm(d); };
    s.asse === 'z' ? modella((x, z, h) => f(z, x, h), s.c - l, s.c + l, a, b) : modella((x, z, h) => f(x, z, h), a, b, s.c - l, s.c + l); }
}
export function creaScale() {
  const c = new Costruttore(1);
  for (const s of SCALE) { const L = s.u1 - s.u0, n = Math.round((YG - s.y) / .18), d = L / n, box = (m, u0, u1, y0, y1, w0, w1) => s.asse === 'z' ? c.box(m, w0, w1, y0, y1, u0, u1) : c.box(m, u0, u1, y0, y1, w0, w1), a = s.c - s.m, b = s.c + s.m;
    box('lastre', s.soglia, s.u0 + .02, YG - 9, YG + .1, a, b); // soglia fra il lastricato del cortile e il primo gradino
    for (let i = 0; i < n; i++) { const y = YG + .1 + (s.y - YG) * (i + 1) / n; box('lastre', s.u0 + i * d, s.u0 + (i + 1) * d, y - 2.4, y, a, b); }
    box('lastre', s.u1, s.u1 + 3.4, s.y - 2.4, s.y + .06, a - 1.2, b + 1.2); // pianerottolo al piede
    for (const w of [a - 1.2, b]) { for (let i = 0; i < s.salti; i++) { const u = s.u0 + i * L / s.salti, y = alta(s, u); box('pietra', u, u + L / s.salti + .02, y - s.muro, y + 1.1, w, w + 1.2); }
      box('pietra', s.u1 - .15, s.u1 + 1.5, s.y - 3, s.y + 1.75, w - .15, w + 1.35); box('pietra', s.u1 - .3, s.u1 + 1.65, s.y + 1.75, s.y + 2, w - .3, w + 1.5); } }
  return c.gruppo();
}
