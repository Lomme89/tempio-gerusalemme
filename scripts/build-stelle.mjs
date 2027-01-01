// Stelle visibili a occhio nudo, portate al cielo del 1026 a.E.V.: node scripts/build-stelle.mjs <stars.6.json di d3-celestial>
// In tremila anni l'asse terrestre si è spostato: il polo non stava sulla Stella Polare. Precessione di Lieske (IAU 1976), senza i moti propri.
import fs from 'fs';
const dati = JSON.parse(fs.readFileSync(process.argv[2])).features, T = (-1025 - 2000) / 100, r = Math.PI / 180, s = v => v / 3600 * r;
const zeta = s(2306.2181 * T + .30188 * T ** 2 + .017998 * T ** 3), z = s(2306.2181 * T + 1.09468 * T ** 2 + .018203 * T ** 3), th = s(2004.3109 * T - .42665 * T ** 2 - .041833 * T ** 3);
const out = [], v = new DataView(new ArrayBuffer(8));
for (const { properties: p, geometry: g } of dati) {
  const a = g.coordinates[0] * r + zeta, d = g.coordinates[1] * r, A = Math.cos(d) * Math.sin(a), B = Math.cos(th) * Math.cos(d) * Math.cos(a) - Math.sin(th) * Math.sin(d), D = Math.sin(th) * Math.cos(d) * Math.cos(a) + Math.cos(th) * Math.sin(d);
  const al = Math.atan2(A, B) + z, c = Math.hypot(A, B); if (+p.mag > 5.6) continue;
  [c * Math.cos(al), c * Math.sin(al), D].forEach((q, i) => v.setInt16(i * 2, Math.round(q * 32767), true)); v.setUint8(6, Math.max(0, Math.min(255, Math.round((+p.mag + 1.6) * 30)))); v.setUint8(7, Math.max(0, Math.min(255, Math.round(((+p.bv || .5) + .4) * 100)))); out.push(...new Uint8Array(v.buffer));
}
fs.writeFileSync('public/stelle.bin', Uint8Array.from(out)); console.log(out.length / 8, 'stelle');
