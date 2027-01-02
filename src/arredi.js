// Oggetti d'uso sparsi in città e nei cortili: modelli di tools/blender/arredi.py, materie di Patina, versione completa solo vicino a chi guarda.
import { SITI } from './pianta.js';
import * as THREE from 'three';
import { carica } from './modelli.js';
import { Schiera, prepara } from './schiera.js';
import { texture } from './materiali.js';
import { atlanti, parte, iscrivi } from './impostori.js';
import { conPelo, PELOSI, FINO, PELAME } from './pelo.js';

export const NOMI = ['pithos', 'pithos_b', 'anfora', 'brocca', 'ciotole', 'cocci', 'cesta_alta', 'cesta_bassa', 'melagrane', 'fichi', 'olive', 'cesta_grano', 'cesta_pani', 'sacco', 'sacco_grano', 'sacchi', 'macina', 'forno', 'fascina', 'catasta', 'scala', 'sgabello', 'telaio', 'stuoia', 'stuoia_rotolo', 'rullo', 'panni', 'tettoia', 'paglia_terra', 'covone', 'sassi', 'sedile', 'abbeveratoio', 'pala', 'bastoni', 'capra', 'capra_nera', 'capra_bianca', 'becco', 'pecora', 'pecora_b', 'pecora_giace', 'montone', 'agnello', 'asino', 'asino_b', 'asinello', 'mulo', 'cavallo', 'dromedario', 'dromedario_giace', 'bue', 'cane', 'cane_giace', 'colomba', 'colomba_b', 'pavone', 'muretto', 'vite', 'fico', 'roccia'];
const POCHI = new Set(['dromedario', 'dromedario_giace', 'cavallo', 'mulo', 'bue', 'pavone', 'montone', 'becco', 'colomba', 'colomba_b']); // rari o minuscoli: niente vedute per gli impostori
const INGOMBRO = { pithos: .27, pithos_b: .25, anfora: .16, cesta_alta: .2, sacco: .2, sacchi: .42, sacco_grano: .22, forno: .6, catasta: .45, macina: .28, sedile: .42, abbeveratoio: .45, melagrane: .25, fichi: .22, olive: .22, sgabello: .2, telaio: .3, covone: .15, fascina: .3, capra: .3, capra_nera: .38, capra_bianca: .3, pecora: .32, pecora_b: .32, becco: .3, pecora_giace: .4, montone: .34, agnello: .2, asino: .55, asino_b: .45, asinello: .32, mulo: .6, cavallo: .62, dromedario: .85, dromedario_giace: .9, bue: .6, cane: .22, cane_giace: .3, pavone: .2, muretto: .5, vite: .3, fico: .45, roccia: 1 };
const materie = {}, materia = n => materie[n] ??= (() => {
  const piano = { frutta: .55, grano: .8, buio: .25 }[n]; // i colori nei vertici sono dimezzati per stare fra 0 e 1
  if (piano) return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: piano, side: THREE.DoubleSide, color: new THREE.Color(2, 2, 2), name: n });
  const { map, normalMap, arm } = texture(n); return new THREE.MeshStandardMaterial({ map, normalMap, aoMap: arm, roughnessMap: arm, vertexColors: true, side: THREE.DoubleSide, color: n === 'ramo' ? new THREE.Color(3.3, 2.75, 2.1) : new THREE.Color(...(n === 'vello' || n === 'manto' ? PELAME : [2, 2, 2])), normalScale: new THREE.Vector2(1, n === 'tela' ? .7 : 1), name: n });
})();

export async function creaArredi(elenco) {
  const g = new THREE.Group(), usati = NOMI.filter(n => elenco.some(p => p.t === n)); g.name = 'arredi';
  await Promise.all(usati.map(async n => {
    const [{ scene }, atl] = await Promise.all([carica('arredi/' + n), atlanti()]), q = elenco.filter(p => p.t === n), parti = { v: [], l: [], x: [] }; let raggio = 0;
    scene.updateMatrixWorld(true); scene.traverse(o => { if (!o.isMesh) return; const nome = o.name.replace(/_\d+$/, ''), l = /_([lx])$/.exec(nome)?.[1] ?? 'v', geo = o.geometry; geo.computeBoundingSphere(); raggio = Math.max(raggio, geo.boundingSphere.radius + geo.boundingSphere.center.length() * .3); parti[l].push([geo, materia(nome.replace(/_[lx]$/, '')), { nome: 'arredo_' + n }]); });
    const { mm, centri } = prepara(q, p => (p.m = new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(p.i ?? 0, p.r, 0, 'YXZ')), new THREE.Vector3(p.s, p.s, p.s))), raggio * 1.4);
    if (!POCHI.has(n)) iscrivi(PELOSI.has(n) ? 'animali' : 'arredi', n, parti.v); const lontano = parte(atl, n) ?? (parti.x.length ? parti.x : null);
    new Schiera(g, { mm, centri, gradi: [...(PELOSI.has(n) ? [{ fino: FINO, max: 24, parti: conPelo(parti.v) }] : []), { fino: 10 + raggio * 15, max: 90, parti: parti.v }, { fino: lontano ? 18 + raggio * 34 : /^colomba/.test(n) ? 70 : 90 + raggio * 420, parti: parti.l }, ...(lontano ? [{ fino: 90 + raggio * 420, parti: lontano }] : [])] });
  }));
  // Chi cammina urta solo gli oggetti attorno a sé
  const qui = new THREE.Vector3(1e9, 0, 0), solidi = elenco.filter(p => INGOMBRO[p.t]); let vicini = [];
  g.userData.aggiorna = c => { if (qui.distanceTo(c) < 1.5) return; qui.copy(c); vicini = solidi.filter(p => Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) < 6); };
  g.userData.ingombri = () => vicini; g.userData.elenco = elenco; return g;
}

/** Dove sta ogni cosa. case_: [{tipo, m}], posti: facciate e cortili trovati da abitato.js, terra(x, z): quota visibile. */
export function disponi({ case_, facciate, cortili, terra, corte, YG, vie = [], pascoli = [], piazze = [], valle = [], gente = [] }) {
  let sm = 4242; const rnd = () => (sm = sm * 16807 % 2147483647) / 2147483647, fra = (a, b) => a + rnd() * (b - a), uno = l => l[Math.floor(rnd() * l.length)], out = [];
  const metti = (t, x, y, z, r = rnd() * 6.28, s = fra(.9, 1.1), i = 0) => out.push({ t, x, y, z, r, s, i, raggio: (INGOMBRO[t] ?? 0) * s }), v = new THREE.Vector3(), e = new THREE.Euler();
  const locale = m => { e.setFromRotationMatrix(new THREE.Matrix4().extractRotation(m), 'YXZ'); const ry = e.y; return (t, x, y, z, r = rnd() * 6.28, s = fra(.9, 1.1), i = 0) => { v.set(x, y, z).applyMatrix4(m); metti(t, v.x, v.y, v.z, ry + r, s, i); }; };
  // Tetti a terrazza: si dorme, si asciuga, si conserva (Gsè 2:6, 1Sa 9:25, 2Sa 11:2)
  const TETTI = [[-.1, 3.1, 2.98, -2.4, 2.4], [0, 2.85, 2.88, -2.4, 2.4], [-3.1, -.05, 3.03, -2.4, 2.4], [-2.2, 2.2, 5.38, -2.2, 2.2], [-3.1, 3.1, 2.98, -2.4, 1.1], [-3.1, -.7, 2.78, -2.4, 2.4], [-3.1, 3.1, 2.93, -2.3, 1.8], [-3, .4, 2.73, -.2, 2.4], [-3.1, .8, 2.63, -2.1, 2.4], [-3, .7, 5.63, -2.3, 1.5]]; // zone libere, tipi di tools/blender/case.py
  for (const { tipo, m } of case_) { const q = locale(m), [x0, x1, y, z0, z1] = TETTI[tipo], ang = [[x0 + .45, z0 + .45], [x1 - .45, z0 + .45], [x1 - .45, z1 - .45], [x0 + .45, z1 - .45]].sort(() => rnd() - .5), larga = x1 - x0 > 4, cx = (x0 + x1) / 2;
    if (rnd() < .8) { const [a, b] = ang[0]; q(uno(['pithos_b', 'pithos', 'anfora']), a, y, b); if (rnd() < .7) q(uno(['anfora', 'brocca']), a - Math.sign(a - cx) * .5, y, b); }
    if (rnd() < .4) q('stuoia', cx + fra(-.3, .3), y, fra(-.6, .6), rnd() < .5 ? 0 : 1.57, 1);
    else if (rnd() < .5) q('panni', cx, y, fra(-1, 1), larga ? fra(-.15, .15) : 1.57 + fra(-.1, .1), larga ? 1 : .92);
    else if (rnd() < .5) q('tettoia', cx, y, z0 + 1.35, larga ? 0 : 1.57, .8);
    if (rnd() < .22) q('stuoia_rotolo', ang[1][0], y, ang[1][1], rnd() < .5 ? 0 : 1.57); if (rnd() < .28) q('rullo', ang[2][0] - Math.sign(ang[2][0] - cx) * .4, y, ang[2][1], fra(0, 3), 1);
    if (rnd() < .6) q(uno(['cesta_bassa', 'olive', 'fichi', 'cesta_grano', 'cesta_alta']), ang[3][0], y, ang[3][1]); if (rnd() < .2) q('fascina', cx, y, z0 + .4, 0);
    if (tipo === 2) { q('pithos', 3.0, .02, .1); q('pithos_b', 2.4, .02, -.0); q(rnd() < .5 ? 'telaio' : 'macina', 2.0, .02, rnd() < .5 ? .25 : 1.2, 0, 1); q('cesta_grano', 1.4, .02, 1.9); if (rnd() < .6) q('tettoia', 2.0, .02, 1.0, 0, .72); }
    if (tipo === 5) { q('pithos', 2.9, .03, 1.1); q('anfora', 2.85, .03, 1.75); q(uno(['macina', 'sgabello', 'catasta']), 2.0, .03, 2.2, fra(-.3, .3)); q('cesta_alta', 1.35, .03, 1.0); }
    if (tipo === 4) { q('sgabello', -2.2, .16, 2.5, fra(-.2, .2)); if (rnd() < .6) q(uno(['cesta_alta', 'anfora', 'telaio']), 2.3, .16, 2.45, 0, .9); }
  }
  // Davanti alle case, lungo la strada
  const GRUPPI = [['pithos', 'anfora', 'brocca'], ['pithos_b', 'cesta_alta'], ['sacchi', 'cesta_grano'], ['catasta', 'fascina'], ['sgabello', 'cesta_bassa', 'brocca'], ['sedile', 'cesta_alta'], ['anfora', 'anfora', 'ciotole'], ['covone', 'covone', 'paglia_terra'], ['sacco', 'cesta_alta', 'cocci'], ['pala', 'fascina', 'cesta_pani'], ['pithos', 'pithos_b', 'cocci'], ['bastoni', 'sassi']];
  const MERCATO = ['melagrane', 'fichi', 'olive', 'cesta_grano', 'sacco_grano', 'cesta_pani', 'ciotole', 'brocca', 'anfora', 'cesta_bassa'];
  for (const { x, z, r, mercato } of facciate) { const c = Math.cos(r), s = Math.sin(r), qui = (t, u, w, a, k) => { const X = x + u * c + w * s, Z = z - u * s + w * c; metti(t, X, terra(X, Z), Z, r + (a ?? fra(-.4, .4)), k); };
    if (mercato) { qui('stuoia', 0, .1, 0, .95); for (let i = 0; i < 6; i++) qui(uno(MERCATO), -.95 + (i % 3) * .72 + fra(-.08, .08), -.2 + Math.floor(i / 3) * .58, undefined, fra(.85, 1)); if (rnd() < .6) qui('sgabello', 1.35, -.2); if (rnd() < .6) qui('sacchi', -1.75, -.25); }
    else { let u = -.6; for (const t of uno(GRUPPI)) { const w = (INGOMBRO[t] ?? .3); u += w; qui(t, u, fra(-.08, .12), t === 'catasta' || t === 'sedile' ? 0 : undefined); u += w + .06; } if (rnd() < .3) qui(uno(['paglia_terra', 'cocci', 'sassi']), fra(-1, 1.4), fra(.3, .7)); } }
  // Cortili dietro casa: forno, macina, telaio, legna, capre
  for (const { x, z, r, lavoro } of cortili) { const c = Math.cos(r), s = Math.sin(r), qui = (t, u, w, a, k, i) => { const X = x + u * c + w * s, Z = z - u * s + w * c; metti(t, X, terra(X, Z), Z, r + (a ?? fra(-.5, .5)), k, i); };
    qui('forno', -1.9, -1.7, fra(-.2, .3)); qui(rnd() < .5 ? 'catasta' : 'fascina', -.75, -2.1, 0); qui('pala', -1.15, -1.35, 0, 1); const mac = fra(-.4, .4); // dove qualcuno lavora l'oggetto sta fermo al posto previsto da persone.js
    if (lavoro === 'vasaio') { for (const [t, u, w] of [['ciotole', .75, .35], ['brocca', .95, .75], ['anfora', .5, -.55], ['ciotole', -.85, .15], ['cocci', -.6, 1.3]]) qui(t, u, w); } else if (lavoro === 'macinatrice') { qui('macina', 0, .2, 0, 1); qui('cesta_grano', -.15, .8); } else { qui('macina', mac, .2); qui('cesta_grano', .6, .45); }
    if (rnd() < .7 || lavoro === 'tessitrice') qui('telaio', 1.6, -2.0, 0, 1); if (rnd() < .45 && !lavoro) qui('tettoia', 1.5, .6, 0, .8); qui('paglia_terra', fra(-1.5, 0), 1.7); qui('pithos', 2.35, -.7); qui('anfora', 2.4, -.2); if (rnd() < .5) qui('abbeveratoio', -2.2, 1.2, 1.57); qui('sgabello', 1.0, -1.2); if (rnd() < .5) qui('cocci', .8, 2); }
  for (const { x, z, r, lavoro } of cortili) if (rnd() < .75) { const c = Math.cos(r), s = Math.sin(r); for (const t of [['capra', 'capra_nera'], ['capra_nera'], ['capra_bianca'], ['asino_b'], ['capra', 'capra_bianca']][Math.floor(rnd() * 5)]) { const u = fra(-1.3, 1.3), w = fra(.9, 1.7), X = x + u * c + w * s, Z = z - u * s + w * c; if (!out.some(p => p.raggio > .28 && Math.hypot(p.x - X, p.z - Z) < p.raggio + .45) && !(lavoro && Math.hypot(u - .3, w - .2) < 1.1)) metti(t, X, terra(X, Z), Z, undefined, fra(.92, 1.06)); } }
  // Piazza dentro ogni porta: panche di pietra, mercato su stuoie, asini che aspettano
  for (const { x, z, nx, nz, tx, tz } of piazze) { const d = Math.atan2(nx, nz), qui = (t, u, w, r = 0, k) => { const X = x + tx * u + nx * w, Z = z + tz * u + nz * w; metti(t, X, terra(X, Z), Z, d + r, k); };
    for (const s of [-1, 1]) { qui('stuoia', s * 7, 8.6, .1 * s, 1.1); for (let i = 0; i < 7; i++) qui(uno(MERCATO), s * (5.9 + (i % 4) * .72) + fra(-.1, .1), 8.3 + Math.floor(i / 4) * .62 + fra(-.08, .08), undefined, fra(.85, 1.05)); qui('sacchi', s * 9.4, 8.2); qui('pithos', s * 9.2, 6.2); qui('pithos_b', s * 8.6, 6.0); qui('cesta_alta', s * 8.0, 6.1); qui('asino', s * 4.4, 11, s * 1.2 + fra(-.3, .3)); qui('paglia_terra', s * 4.6, 12.2); qui('sassi', s * 8.4, 5.4); qui('bastoni', s * 2.7, 5.0); } qui('asino_b', -2.6, 13, 2.4); }
  // Asini con le ceste per strada
  for (const v of vie) if (v.tipo === 'principale') for (let i = 6; i < v.p.length - 3; i += 13 + Math.floor(rnd() * 9)) { const [x, z] = v.p[i], q = v.p[i + 1], d = Math.atan2(q[0] - x, q[1] - z), o = (rnd() < .5 ? -1 : 1) * v.w * .27, X = x + Math.cos(d) * o, Z = z - Math.sin(d) * o; metti(rnd() < .75 ? 'asino' : 'asino_b', X, terra(X, Z), Z, d + (rnd() < .5 ? Math.PI : 0), fra(.95, 1.04)); }
  // Greggi al pascolo sui pendii
  for (const [x, z, n] of pascoli) for (let i = 0; i < n; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (4 + n * .35), X = x + Math.cos(a) * d * 1.5, Z = z + Math.sin(a) * d, y = terra(X, Z); if (Math.abs(terra(X + .6, Z) - y) < .3 && Math.abs(terra(X, Z + .6) - y) < .3) { const t = i === 0 ? 'montone' : i === 1 ? 'becco' : uno(['pecora', 'pecora', 'pecora_b', 'pecora_giace', 'pecora', 'capra', 'capra_nera', 'pecora_b', 'agnello']); metti(t, X, y, Z, 1.2 + fra(-1.3, 1.3), fra(.88, 1.06)); } }
  for (const [t, x, z, r, s] of valle) metti(t, x, terra(x, z) - (t === 'roccia' ? .12 : .05), z, r, s); // terrazze, vigne, fichi e rocce fuori le mura (Isa 5:1, 2; Mt 21:28)
  // Terra battuta attorno alle case: sassi, cocci, paglia, legna
  for (const { m } of case_) { const q = new THREE.Vector3(); for (let i = 0; i < 5; i++) { const lato = Math.floor(rnd() * 3), u = fra(-3.4, 3.4); q.set(lato === 0 ? -4.1 : lato === 1 ? 4.1 : u, 0, lato < 2 ? u * .8 : -3.5).applyMatrix4(m); metti(uno(['sassi', 'sassi', 'sassi', 'cocci', 'paglia_terra', 'paglia_terra', 'fascina', 'covone', 'pithos_b', 'catasta']), q.x, terra(q.x, q.z), q.z, undefined, fra(.7, 1.15)); } }
  for (const [x, z, r] of [[35.5, -8.4, .3], [35.2, -10, 1.7], [37.4, -9.2, .1], [50.6, 8.2, 1.4], [51.6, 9.8, .2], [35.6, 9.2, 1.0]]) metti('catasta', x, 0, z, r, 1.25); metti('fascina', 38.8, 0, -8.6, .6, 1.2); metti('fascina', 50.2, 0, 10.3, 2, 1.2); // legna per l'altare
  // Grande cortile: sedili lungo i muri, ceste e fagotti accanto ai gruppi
  for (const [x, z, r] of corte.sedili) { metti('sedile', x, YG, z, r, 1); if (rnd() < .35) metti(uno(['cesta_alta', 'sacco', 'anfora', 'cesta_pani']), x + Math.cos(r) * .95, YG, z - Math.sin(r) * .95); }
  for (const p of corte.gruppi) if (rnd() < .5) metti(uno(['cesta_alta', 'cesta_pani', 'cesta_bassa', 'sacco', 'melagrane', 'anfora']), p.x + fra(.5, .8) * uno([-1, 1]), YG, p.z + fra(-.4, .4));
  fauna({ case_, cortili, piazze, vie, pascoli, corte, terra, gente, out, metti, YG }); return out;
}

/** Animali aggiunti, ognuno con il suo passo (docs/FONTI.md, "Animali"). Numeri a parte, così il resto della città non si sposta. */
function fauna({ case_, cortili, piazze, vie, pascoli, terra, gente, out, metti }) {
  let sm = 977; const rnd = () => (sm = sm * 16807 % 2147483647) / 2147483647, fra = (a, b) => a + rnd() * (b - a), uno = l => l[Math.floor(rnd() * l.length)], v = new THREE.Vector3();
  const libero = (x, z, r) => !out.some(p => p.raggio && Math.abs(p.x - x) < 3 && Math.hypot(p.x - x, p.z - z) < p.raggio + r + .08) && !gente.some(p => Math.abs(p.x - x) < 3 && Math.hypot(p.x - x, p.z - z) < .32 + r), piano = (x, z, r, m) => { const y = terra(x, z); return [[r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => Math.abs(terra(x + a, z + b) - y) < m); };
  const posa = (t, x, z, r, s = fra(.95, 1.04), m = .22) => { const R = INGOMBRO[t] ?? .12; if (!libero(x, z, R) || !piano(x, z, R, m)) return false; metti(t, x, terra(x, z), z, r, s); return true; }, colombe = (x, z, n, r) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.28, d = r * Math.sqrt(rnd()); posa(rnd() < .6 ? 'colomba_b' : 'colomba', x + Math.cos(a) * d, z + Math.sin(a) * d, rnd() * 6.28, fra(.92, 1.08), .05); } };
  const presso = (t, x, z, r, giro) => { for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, d = r * Math.sqrt(rnd()); if (posa(t, x + Math.cos(a) * d, z + Math.sin(a) * d, giro ?? rnd() * 6.28)) return true; } return false; };
  // Porte: piccioni attorno al grano, un cane che cerca avanzi; alla porta delle Acque e a quella dei Cavalli chi viene da lontano (1Re 10:2, 28)
  for (const q of piazze) { const d = Math.atan2(q.nx, q.nz), P = (u, w) => [q.x + q.tx * u + q.nx * w, q.z + q.tz * u + q.nz * w]; colombe(...P(-5.4, 10.4), 9, 1.5); colombe(...P(3.2, 7.4), 5, .9); presso('cane', ...P(9.5, 10.5), 2); presso('cane_giace', ...P(-9.6, 4.8), 1.6);
    if (q.nome === 'ispezione' || q.nome === 'occidentale') { presso('dromedario', ...P(-3.5, 15), 2.5, d + 2.2); presso('dromedario_giace', ...P(1.5, 16), 2.5, d + 1.2); presso('dromedario_giace', ...P(6, 15), 2.5, d - .6); }
    if (q.nome === 'cavalli') { presso('cavallo', ...P(-4.5, 15), 2.5, d + 1.4); presso('cavallo', ...P(-1.5, 16), 2.5, d + 1.7); presso('mulo', ...P(5, 15), 2.5, d - 1.2); }
    if (q.nome === 'pecore') { for (const t of ['pecora_b', 'montone', 'pecora_b', 'agnello', 'pecora_giace']) presso(t, ...P(4, 15), 3); } } // Ne 3:1
  // Strade: cani randagi, piccioni a terra, qualche asina con il puledro
  for (const w of vie) if (w.tipo !== 'gradini') for (let i = 9; i < w.p.length - 3; i += w.tipo === 'principale' ? 17 : 23) { const [x, z] = w.p[i], q = w.p[i + 1], d = Math.atan2(q[0] - x, q[1] - z), k = (rnd() < .5 ? -1 : 1) * w.w * .36, X = x + Math.cos(d) * k, Z = z - Math.sin(d) * k, c = rnd(); if (c < .3) posa('cane', X, Z, d + (rnd() < .5 ? 3.14 : 0) + fra(-.4, .4)); else if (c < .5) posa('cane_giace', X, Z, d + fra(-.5, .5)); else if (c < .8) colombe(X, Z, 5, 1); else if (w.tipo === 'principale' && posa('asino_b', X, Z, d)) presso('asinello', X, Z, 1.9, d + fra(-.3, .3)); }
  // Cortili e tetti: piccioni; l'agnello allevato in casa (2Sa 12:3)
  for (const { x, z } of cortili) { if (rnd() < .55) colombe(x, z, 4, 1.6); if (rnd() < .3) presso('agnello', x, z, 1.9); }
  const TETTO = [[1.6, 2.98, 1.9], [1.5, 2.88, -1.9], [-1.6, 3.03, 1.8], [0, 5.38, 1.7], [1.8, 2.98, .6], [-2, 2.78, 1.9], [1.7, 2.93, 1.2], [-1.4, 2.73, 1.9], [-1.2, 2.63, 1.9], [-1.2, 5.63, 1]];
  for (const { tipo, m } of case_) if (rnd() < .13) for (let i = 0, n = 2 + Math.floor(rnd() * 4); i < n; i++) { const [a, y, b] = TETTO[tipo]; v.set(a + fra(-.7, .7), y, b + fra(-.5, .5)).applyMatrix4(m); metti(rnd() < .5 ? 'colomba' : 'colomba_b', v.x, v.y, v.z, rnd() * 6.28, fra(.92, 1.08)); }
  // Casa del re: pavoni presso la vasca (1Re 10:22), cavalli e la mula alla porta (1Re 1:33; 10:26)
  for (const [t, x, z, r] of [['pavone', -3.4, 190.6, 1.2], ['pavone', 7.4, 184.2, -1.9], ['cavallo', 28.5, 197.2, 1.9], ['cavallo', 28.6, 199.6, 1.5], ['mulo', 28.4, 212.4, 1.4]]) posa(t, x, z, r) || presso(t, x, z, 1.8, r);
  // Aie: i buoi davanti alla treggia, covoni in attesa, grano già ventilato (De 25:4; Ru 3:7). Depositi: sacchi e giare alla porta
  for (const q of SITI) { const c = Math.cos(q.r ?? 0), a = Math.sin(q.r ?? 0), qui = (t, u, w, r = rnd() * 6.28, k = fra(.95, 1.05), su = 0) => { const X = q.x + u * c + w * a, Z = q.z - u * a + w * c; metti(t, X, terra(X, Z) + su, Z, (q.r ?? 0) + r, k); };
    if (q.t === 'aia') { qui('bue', 2.35, 3.0, 0, 1, .2); qui('bue', 3.35, 3.05, .04, .97, .2); qui('pala', 5.0, -1.6, .6); qui('cesta_grano', 6.5, -2.9, undefined, 1.1, .05); qui('sacco_grano', 8.4, -3.2); qui('sacco_grano', 8.7, -2.7); qui('sacchi', 8.6, -4); for (let i = 0; i < 9; i++) qui('covone', -8.6 - (i % 3) * .55, -1.5 + Math.floor(i / 3) * .7, fra(0, 3)); colombe(q.x + 9, q.z + 2, 7, 1.6); }
    if (q.t === 'deposito') { for (const [t, u, w] of [['pithos', -5.0, 10.2], ['pithos_b', -4.5, 10.5], ['pithos', 3.1, 9.3], ['pithos', 3.7, 9.4], ['anfora', 4.2, 9.5], ['sacchi', 4.9, 9.8], ['sacco_grano', 5.2, 10.3]]) qui(t, u, w); qui('asino', -3.4, 12, 1.3); if (q.x > 150) { qui('cavallo', 4.2, 12.4, -1.2); qui('cavallo', 6.0, 12.9, -1.4); qui('abbeveratoio', 5.0, 14.4, .1, 1); } } }
  // Fuori le mura: la coppia di buoi e l'asina con il puledro
  pascoli.forEach(([x, z, n], i) => { const R = 9 + n * .4, a = fra(0, 6.28); if (i % 2) { const X = x + Math.cos(a) * R, Z = z + Math.sin(a) * R; for (const k of [0, 1.9]) posa('bue', X + k, Z + k * .3, fra(-.25, .25) + 1, undefined, .5); } else if (posa('asino_b', x + Math.cos(a) * R, z + Math.sin(a) * R, a, undefined, .5)) posa('asinello', x + Math.cos(a) * R + 1.5, z + Math.sin(a) * R + .5, a + .4, undefined, .5); });
}
