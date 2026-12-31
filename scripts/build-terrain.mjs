// Genera public/terrain.bin dal modello altimetrico (Terrain Tiles, zoom 14, formato Terrarium)
// e applica le correzioni "stato antico" descritte in docs/FONTI.md.
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { LAT0, LON0, QUOTA0, Y_GRANDE_CORTILE, GRANDE_CORTILE as G, SCALINATA as S, TERRAZZE } from '../src/geo.js';

const Z = 14, X0 = 9794, Y0 = 6664, dir = 'data/dem/';
fs.mkdirSync(dir, { recursive: true });
const tiles = {};
await Promise.all([0, 1, 2].flatMap(i => [0, 1, 2].map(async j => {
  const k = `${X0 + i}-${Y0 + j}`, f = `${dir}${k}.png`;
  if (!fs.existsSync(f)) {
    const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${X0 + i}/${Y0 + j}.png`);
    if (!r.ok) throw new Error(`${k}: HTTP ${r.status}`);
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
  }
  tiles[k] = PNG.sync.read(fs.readFileSync(f)).data;
})));
const n = 2 ** Z * 256;
const clampPx = (v, a) => Math.min(a * 256 + 767, Math.max(a * 256, v));
const px = (x, y) => {
  x = clampPx(x, X0); y = clampPx(y, Y0);
  const d = tiles[`${x >> 8}-${y >> 8}`], i = ((y & 255) * 256 + (x & 255)) * 4;
  return d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768;
};
function dem(e, s) {
  const lat = (LAT0 - s / 110870) * Math.PI / 180, lon = LON0 + e / 94680;
  const x = (lon + 180) / 360 * n - .5, y = (1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * n - .5;
  const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y;
  return (px(X, Y) * (1 - a) + px(X + 1, Y) * a) * (1 - b) + (px(X, Y + 1) * (1 - a) + px(X + 1, Y + 1) * a) * b;
}
// Media pesata: attenua il rumore degli edifici moderni
function smooth(e, s, r) {
  let t = 0, w = 0;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const k = Math.exp(-(i * i + j * j) / 3); t += k * dem(e + i * r, s + j * r); w += k; }
  return t / w;
}
// Distanza da una spezzata [x, z, valore], con valore interpolato
function along(pts, x, z) {
  let best = 1e9, val = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az, av] = pts[i - 1], [bx, bz, bv] = pts[i], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - ax - t * dx, z - az - t * dz);
    if (d < best) { best = d; val = av + (bv - av) * t; }
  }
  return [best, val];
}
// Tiropeon: oggi colmata dai detriti -> riscavata (x, z, profondità m)
const TIROPEON = [[-225, -420, 0], [-205, -200, 9], [-190, 0, 15], [-170, 130, 17], [-148, 260, 17], [-130, 380, 16], [-122, 500, 14], [-112, 620, 12], [-98, 730, 8], [-60, 830, 3], [-20, 900, 0]];
// Crinale della Città di Davide: abbassato dalle cave -> rialzato con prudenza (m)
const CRINALE = [[25, 320, 3], [8, 430, 10], [-10, 560, 11], [-25, 690, 9], [-28, 780, 2]];
const ss = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const rectDist = (x, z, a, b, c, d) => Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - d));

function base(x, z) {
  let h = smooth(x, z, 6) - QUOTA0;
  let [d, v] = along(TIROPEON, x, z); h -= v * Math.exp(-(d * d) / (2 * 38 * 38));
  [d, v] = along(CRINALE, x, z); h += v * Math.exp(-(d * d) / (2 * 34 * 34));
  return h;
}
const pads = Object.entries(TERRAZZE).map(([k, [a, b, c, d]]) => {
  let t = 0, m = 0;
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { t += base(a + (b - a) * i / 4, c + (d - c) * j / 4); m++; }
  return { k, r: [a, b, c, d], y: t / m };
});
const yFondo = base((S.x0 + S.x1) / 2, S.z1);
function height(x, z) {
  let h = base(x, z);
  for (const p of pads) h += (p.y - h) * (1 - ss(0, 14, rectDist(x, z, ...p.r)));
  const t = (z - S.z0) / (S.z1 - S.z0);
  if (t > -.1 && t < 1.05) h += (Y_GRANDE_CORTILE + (yFondo - Y_GRANDE_CORTILE) * Math.max(0, Math.min(1, t)) - .5 - h) * (1 - ss(0, 10, rectDist(x, z, S.x0, S.x1, S.z0, S.z1)));
  h += (Y_GRANDE_CORTILE - h) * (1 - ss(1, 13, rectDist(x, z, G.x0, G.x1, G.z0, G.z1)));
  return h;
}
const grid = (x0, z0, nx, nz, step, f) => {
  const a = new Int16Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) a[j * nx + i] = Math.round(f(x0 + i * step, z0 + j * step) * 100);
  return { x0, z0, nx, nz, step, a };
};
const vicino = grid(-900, -900, 441, 501, 5, height);
const lontano = grid(-2700, -2700, 136, 136, 40, (x, z) => smooth(x, z, 14) - QUOTA0);
fs.mkdirSync('public', { recursive: true });
fs.writeFileSync('public/terrain.bin', Buffer.concat([vicino, lontano].map(g => Buffer.from(g.a.buffer))));
const meta = ({ a, ...m }) => m;
fs.writeFileSync('src/terrain-meta.json', JSON.stringify({ vicino: meta(vicino), lontano: meta(lontano), terrazze: Object.fromEntries(pads.map(p => [p.k, +p.y.toFixed(2)])), scalinataFondo: +yFondo.toFixed(2) }, null, 1));

let m = [-1e9]; for (let x = 400; x < 1250; x += 10) for (let z = -250; z < 350; z += 10) { const h = height(x, z); if (h > m[0]) m = [h, x, z]; }
let e = [1e9]; for (let a = 0; a < 6.28; a += .01) { const x = 82 + 700 * Math.cos(a), z = 541 + 700 * Math.sin(a); if (z > 1100 && x < 300 && height(x, z) < e[0]) e = [height(x, z), x, z]; }
console.log('Monte degli Ulivi', m.map(v => v.toFixed(0)), '| fondovalle a 700 m da Ghihon', e.map(v => v.toFixed(0)), '| Ghihon', height(82, 541).toFixed(1), '| terrazze', pads.map(p => p.k + ' ' + p.y.toFixed(1)).join(', '), yFondo.toFixed(1));
