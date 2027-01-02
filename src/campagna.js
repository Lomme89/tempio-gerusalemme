// Uso del suolo fuori le mura: una sola funzione decide dove stanno uliveti, campi di cereali, pascolo, macchia e bosco.
// La leggono la semina degli alberi, l'erba attorno all'osservatore e il colore del terreno, così da vicino e da lontano si vede la stessa campagna.
// Fonti (docs/FONTI.md): olivi su pendii rocciosi a terrazze o nel fondovalle, orzo maturo in nisan, foreste un tempo estese; i confini dei singoli appezzamenti sono illustrativi.
import { quota, fbm } from './terreno.js';
const L = 62, M = new Map(), h = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const pendenza = (x, z, d = 12) => [(quota(x + d, z) - quota(x - d, z)) / (2 * d), (quota(x, z + d) - quota(x, z - d)) / (2 * d)];
const conca = (x, z, d = 45) => (quota(x + d, z) + quota(x - d, z) + quota(x, z + d) + quota(x, z - d)) / 4 - quota(x, z);
/** Monte degli Ulivi: "particolarmente" ulivi, con mirti e palme (Ne 8:15). */
export const monte = (x, z) => sm(270, 340, x) * sm(-520, -380, z) * (1 - sm(700, 840, z)) * (1 - sm(1050, 1250, x));
/** Quanto è adatto al bosco: versanti a nord, che restano umidi, pieghe del terreno, lontano dalla città. */
export function bosco(x, z) {
  const [gx, gz] = pendenza(x, z, 20), g = Math.hypot(gx, gz), nord = gz / (g + .08), lontano = Math.hypot((x - 60) / 560, (z - 330) / 760);
  const wx = (fbm(x / 130, z / 130 + 5) - .5) * 190, wz = (fbm(x / 130 + 17, z / 130) - .5) * 190;
  return sm(.535, .645, fbm((x + wx) / 230 + 31, (z + wz) / 230 + 12) + nord * .07 + conca(x, z) * .006 + (fbm(x / 62, z / 62 + 70) - .5) * .34 - .20 * (1 - sm(.6, 1.25, lontano)) - monte(x, z) * .14);
}
function appezza(i, j) {
  const k = i * 4096 + j; let a = M.get(k); if (a) return a;
  const x = (i + .15 + .7 * h(i, j, 1)) * L, z = (j + .15 + .7 * h(j, i, 2)) * L, [gx, gz] = pendenza(x, z, 22), g = Math.hypot(gx, gz), r = h(i, j, 3), m = monte(x, z), f = fbm(x / 330 + 8, z / 330 + 3) - .5, b = bosco(x, z), vicino = 1 - sm(.7, 1.6, Math.hypot((x - 60) / 420, (z - 330) / 640));
  let t = 'pascolo'; // pianeggiante: cereali; pendio lavorabile: ulivi a terrazze; ripido o magro: pascolo e macchia
  if (b > .55) t = 'bosco'; else if (g < .13 && r + f < .40 + vicino * .3) t = r < .22 + f ? 'orzo' : 'grano'; else if (g < .42 && r - f * .8 < .22 + m * .40 + vicino * .20) t = 'ulivi'; else if (g > .30 && h(i, j, 5) < .6) t = 'macchia';
  a = { x, z, t, d: g > .03 ? Math.atan2(gz, gx) + Math.PI / 2 : h(i, j, 4) * 3.14, g, r: h(i, j, 6), id: k }; M.set(k, a); return a;
}
/** Appezzamento in un punto: { t, d: direzione dei filari (lungo le curve di livello), r, bordo: metri dal confine }. */
export function campo(x, z) {
  const ox = (fbm(x / 34, z / 34) - .5) * 34, oz = (fbm(x / 34 + 50, z / 34 + 9) - .5) * 34, X = x + ox, Z = z + oz, i = Math.floor(X / L), j = Math.floor(Z / L); let a, b, da = 1e9, db = 1e9;
  for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const q = appezza(i + u, j + v), d = (q.x - X) ** 2 + (q.z - Z) ** 2; if (d < da) { b = a; db = da; a = q; da = d; } else if (d < db) { b = q; db = d; } }
  return { ...a, a, bordo: (db - da) / (2 * Math.hypot(a.x - b.x, a.z - b.z)), altro: b.t };
}
/** L'appezzamento della cella che contiene (x, z). */
export const appezzamento = (x, z) => appezza(Math.floor(x / L), Math.floor(z / L));
/** Per il terreno: [cereali 0-1, maturo 0-1, seno e coseno della direzione dei solchi, sottobosco 0-1]. */
export function suolo(x, z) { const c = campo(x, z), g = c.t === 'orzo' || c.t === 'grano' ? sm(.5, 3.5, c.bordo) : 0; return [g, c.t === 'orzo' ? .75 + .25 * c.r : .12 + .25 * c.r, Math.sin(c.d), Math.cos(c.d), Math.max(bosco(x, z), 0), c.t === 'macchia' ? sm(0, 8, c.bordo) : 0]; }
/** Diradamento naturale del bosco: dove le chiome si toccano la pianta più debole muore, le altre crescono; i semi cadono vicino alla madre.
 *  Da Deussen e altri, «Realistic modeling and rendering of plant ecosystems» (SIGGRAPH 1998), par. 4.2. specie: [nome, raggio adulto, forza nell'ombra, peso]. Restituisce [nome, x, z, raggio]. */
export function dirada({ area: [x0, x1, z0, z1], adatto, specie, semi, generazioni = 5, rnd }) {
  const C = 9, celle = new Map(), ch = (x, z) => Math.floor(x / C) * 8192 + Math.floor(z / C); let vive = []; const Q = 12, mem = new Map(), ad = (x, z) => { const i = Math.floor(x / Q), j = Math.floor(z / Q), k = i * 4096 + j; let v = mem.get(k); if (v === undefined) mem.set(k, v = adatto((i + .5) * Q, (j + .5) * Q)); return v; };
  const scegli = (x, z) => { let t = 0; const p = specie.map(s => t += s[3] * (.25 + fbm(x / 60 + s[1] * 40, z / 60) ** 2 * 3)); const r = rnd() * t; return p.findIndex(v => r < v); };
  for (let g = 0; g < generazioni; g++) {
    for (let n = 0; n < semi; n++) { let x, z, s; const madre = vive.length && rnd() < .7 ? vive[Math.floor(rnd() * vive.length)] : null; if (madre) { const a = rnd() * 6.283, d = madre.r * (1.1 + 3 * rnd() ** 2); x = madre.x + Math.cos(a) * d; z = madre.z + Math.sin(a) * d; s = rnd() < .8 ? madre.s : scegli(x, z); } else { for (let t = 0; t < 6; t++) { x = x0 + rnd() * (x1 - x0); z = z0 + rnd() * (z1 - z0); if (ad(x, z) > .2) break; } s = scegli(x, z); }
      if (x < x0 || x > x1 || z < z0 || z > z1) continue; const v = ad(x, z); if (rnd() > v * v) continue; vive.push({ x, z, s, r: .5, f: specie[s][2] * (.6 + .4 * v) * (.7 + .6 * rnd()), v }); }
    for (let passo = 0; passo < 3; passo++) { for (const p of vive) { const R = specie[p.s][1]; p.r += p.r * .55 * (1 - p.r / R) * (.5 + .5 * p.v); } // crescita logistica
      celle.clear(); for (const p of vive) { const k = ch(p.x, p.z); celle.get(k)?.push(p) ?? celle.set(k, [p]); }
      for (const p of vive) { if (p.morta) continue; const k = Math.floor(p.x / C), l = Math.floor(p.z / C); for (let u = -1; u < 2 && !p.morta; u++) for (let v = -1; v < 2 && !p.morta; v++) for (const q of celle.get((k + u) * 8192 + l + v) ?? []) { if (q === p || q.morta) continue; if (Math.hypot(p.x - q.x, p.z - q.z) > (p.r + q.r) * .64) continue; if (p.r * p.f < q.r * q.f) { p.morta = true; break; } q.morta = true; } }
      vive = vive.filter(p => !p.morta); } }
  return vive.map(p => [specie[p.s][0], p.x, p.z, p.r]);
}
