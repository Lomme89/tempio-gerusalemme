// Genera public/lontananze.bin: due anelli di quote grossolane oltre il terreno della città (Terrain Tiles, formato Terrarium).
// A: ±16 km, passo 160 m (zoom 11). B: ±75,6 km, passo 900 m (zoom 9). Quote in decimetri rispetto al cortile interno.
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { LAT0, LON0, QUOTA0 } from '../src/geo.js';
const dir = 'data/dem/', tiles = new Map(); fs.mkdirSync(dir, { recursive: true });
const pix = (Z, e, s) => { const n = 2 ** Z * 256, lat = (LAT0 - s / 110870) * Math.PI / 180, lon = LON0 + e / 94680; return [(lon + 180) / 360 * n - .5, (1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * n - .5]; };
async function carica(Z, R) {
  const [x0, y0] = pix(Z, -R, -R), [x1, y1] = pix(Z, R, R), da = []; for (let i = Math.floor(x0) >> 8; i <= Math.floor(x1 + 1) >> 8; i++) for (let j = Math.floor(y0) >> 8; j <= Math.floor(y1 + 1) >> 8; j++) da.push([i, j]);
  await Promise.all(da.map(async ([i, j]) => { const f = `${dir}z${Z}-${i}-${j}.png`; if (!fs.existsSync(f)) { const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${i}/${j}.png`); if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); } tiles.set(`${Z}/${i}/${j}`, PNG.sync.read(fs.readFileSync(f)).data); })); console.log('zoom', Z, 'tessere', da.length);
}
const px = (Z, x, y) => { const d = tiles.get(`${Z}/${x >> 8}/${y >> 8}`), i = ((y & 255) * 256 + (x & 255)) * 4; return d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768; };
const dem = (Z, e, s) => { const [x, y] = pix(Z, e, s), X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y; return (px(Z, X, Y) * (1 - a) + px(Z, X + 1, Y) * a) * (1 - b) + (px(Z, X, Y + 1) * (1 - a) + px(Z, X + 1, Y + 1) * a) * b; };
// Mar Morto riportato a circa -395 m: oggi è più basso perché il Giordano è deviato. Mediterraneo a 0 invece del fondale.
const MARE = -395;
function quota(Z, e, s, r) { let t = 0, w = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = i || j ? .5 : 1; t += k * dem(Z, e + i * r, s + j * r); w += k; } t /= w; return t < 0 && e < -30000 ? 0 : Math.max(t, MARE); }
await Promise.all([carica(11, 16400), carica(9, 77000)]);
const griglia = (Z, R, step, r) => { const n = 2 * R / step + 1, a = new Int16Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a[j * n + i] = Math.round((quota(Z, -R + i * step, -R + j * step, r) - QUOTA0) * 10); return a; };
const A = griglia(11, 16000, 160, 55), B = griglia(9, 75600, 900, 300); fs.writeFileSync('public/lontananze.bin', Buffer.concat([A, B].map(a => Buffer.from(a.buffer))));
const m = a => { let l = 1e9, h = -1e9; for (const v of a) { l = Math.min(l, v); h = Math.max(h, v); } return [l / 10 + QUOTA0, h / 10 + QUOTA0]; }; console.log('quote A', m(A), 'B', m(B), 'byte', fs.statSync('public/lontananze.bin').size);
