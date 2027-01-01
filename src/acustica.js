// Come si sente da dentro ciò che succede fuori: il suono entra da porte e finestre, le stesse della luce (reggia-pianta.js).
// Accanto a una porta è quasi quello dell'aperto e viene da quella parte; in fondo alla sala è debole, scuro e sparso.
// Idea: stanze e aperture come in Wwise «Rooms and Portals»; livello e coda dal bilancio di Sabine (area aperta contro area che assorbe).
import { SALE } from './reggia-pianta.js';
import { CUBITO as C } from './geo.js';
import { PODIO as F } from './tempio.js';
const ASSORBE = .06, ARREDI = .14; // pietra e intonaco 0,01-0,03; legno, stoffe e persone di più, soprattutto sui toni medi della coda: medie scelte da noi
const sala = (b, vani, scuro) => { const x = b[3] - b[0], y = b[4] - b[1], z = b[5] - b[2], A = vani.reduce((s, v) => s + v[6], 0), S = 2 * (x * y + y * z + z * x);
  return { b, vani, scuro, sparso: A / (S * ASSORBE + A) / 2, coda: Math.min(2.6, Math.max(.5, .161 * x * y * z / (S * ARREDI + A))) }; }; // oltre 2,6 s la formula esagera: folla e arredi non sono contati
// Il Tempio: una porta sola verso il portico, e dietro il velo
const casa = sala([-30, F - 1, -10, 30, F + 30, 10].map(v => v * C), [[30 * C, (F + 4) * C, 0, -1, 0, 2.5 * C, 50 * C * C]], .6), sale = SALE.map(s => sala(s.b, s.vani, 1));
const in_ = (p, b) => p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5];
const FUORI = { stanza: null, livello: 1, taglio: 18000, lato: 0, eco: 0, coda: 0 };
/** p: orecchio; d: dove guarda; chiusa: false quando il Tempio è in spaccato. lato: -1 sinistra, 1 destra. */
export function ascolta(p, d, chiusa) {
  const s = chiusa && in_(p, casa.b) ? casa : sale.find(q => in_(p, q.b)); if (!s) return FUORI;
  let diretto = 0, vx = 0, vz = 0;
  for (const [x, y, z, nx, nz, w, area] of s.vani) { // quanta parte di orizzonte occupa l'apertura, vista da qui
    const t = Math.max(-w, Math.min(w, (p.x - x) * -nz + (p.z - z) * nx)), dx = p.x - (x - nz * t), dz = p.z - (z + nx * t), dy = p.y - y, q = dx * dx + dz * dz + dy * dy * .25, l = Math.sqrt(q) + 1e-4, fronte = Math.max(.08, (dx * nx + dz * nz) / l);
    const e = area * fronte / (area * fronte + 2 * Math.PI * q); diretto += e; vx -= dx / l * e; vz -= dz / l * e;
  }
  diretto = Math.min(1, diretto); const livello = Math.sqrt(Math.min(1, diretto + s.sparso * (1 - diretto))), m = Math.hypot(d.x, d.z) || 1, v = Math.hypot(vx, vz) || 1;
  return { stanza: s, livello, taglio: 1000 * s.scuro * (18 / s.scuro) ** Math.sqrt(diretto), lato: (vz * d.x - vx * d.z) / v / m * .65 * (1 - diretto), eco: .55 * (1 - diretto), coda: s.coda };
}
