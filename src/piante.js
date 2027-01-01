import { attraversa, fuoriSale } from './invecchia.js';
// Vegetazione di Giudea in primavera: modelli di tools/blender/piante.py, tre gradi di dettaglio per distanza.
// Specie e luoghi da WOL: palme, mirti, olivi sul Monte degli Ulivi (Ne 8:15), terrazze irrigate nel Chidron, giardino del re presso la Porta della Fonte (Ne 3:15).
import * as THREE from 'three';
import { carica } from './modelli.js';
import { Schiera, prepara } from './schiera.js';
import { atlanti, parte, iscrivi } from './impostori.js';
import { M } from './materiali.js';
import { quota, fbm } from './terreno.js';
import { suStrada, vicine } from './strade.js';
import { mura, piazze, canale, distLinea, inPoligono } from './pianta.js';
import { daCartina } from './geo.js';

const BASSE = new Set(['mirto', 'lentisco', 'ginestra', 'salvia', 'orto', 'canne', 'cappero']), TRONCO = { ulivo_a: .3, ulivo_b: .4, ulivo_c: .45, quercia: .4, cipresso: .35, palma: .32, melograno: .25, mandorlo: .2, fico_g: .4 };
/** Foglie: la normale è quella della chioma e non si ribalta sul retro, la luce passa attraverso. */
const foglie = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: THREE.DoubleSide, name: 'foglie', envMapIntensity: .7 }); fuoriSale(foglie);
foglie.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize( vNormal ); nonPerturbedNormal = normal;').replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>' + attraversa(.55, .4, [1.2, 1.15, .5])); };
foglie.customProgramCacheKey = () => 'piante';

let sm = 77; const rnd = () => (sm = sm * 16807 % 2147483647) / 2147483647, uno = l => l[Math.floor(rnd() * l.length)];
/** Semina fuori le mura. aperto(x, z, m): lontano da mura, canale e porte. */
export function semina(aperto, muretti) {
  const out = [], occ = new Map(), ch = (x, z) => Math.floor(x / 6) * 8192 + Math.floor(z / 6), libero = (x, z, r) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of occ.get(ch(x + i * 6, z + j * 6)) ?? []) if (Math.hypot(q[0] - x, q[1] - z) < r + q[2]) return false; return true; };
  const metti = (t, x, z, s, r = rnd() * 6.283, ing = BASSE.has(t) ? .35 : 1.6) => { out.push({ t, x, z, s, r }); const k = ch(x, z); (occ.get(k) ?? occ.set(k, []).get(k)).push([x, z, ing]); };
  const pend = (x, z, d = 6) => [(quota(x + d, z) - quota(x - d, z)) / (2 * d), (quota(x, z + d) - quota(x, z - d)) / (2 * d)], conca = (x, z) => (quota(x + 30, z) + quota(x - 30, z) + quota(x, z + 30) + quota(x, z - 30)) / 4 - quota(x, z);
  for (const [x, z] of muretti) { const k = ch(x, z); (occ.get(k) ?? occ.set(k, []).get(k)).push([x, z, 1]); }
  // Giardino del re: sotto la Porta della Fonte, dove le valli si allargano. Aiuole irrigate, melograni, fichi, palme e cipressi
  for (let x = -62; x < 74; x += 2.9) for (let z = 846; z < 1010; z += 1.9) { const i = Math.round((x + 62) / 2.9), j = Math.round((z - 846) / 1.9), f = fbm(x / 60 + 3, z / 60), d = Math.hypot((x - 8) / 66, (z - 925) / 84); if (d > .95 + (f - .5) * .5 || !aperto(x, z, -4) || suStrada(x, z, 1)) continue; const [gx, gz] = pend(x, z); if (Math.hypot(gx, gz) > .30) continue;
    if (i % 6 === 0) { if (j % 4 === 0) metti(uno(['melograno', 'fico_g', 'palma', 'melograno', 'mandorlo', 'cipresso']), x, z, .85 + rnd() * .35); } else if (j % 6 && rnd() < .9) metti('orto', x + rnd() * .1, z, 1.05, 0, .1); }
  // Lungo il canale di Ghihon e la piscina: canne, palme, mirti
  for (let i = 39; i < canale.length; i += 3) for (const s of [-1, 1]) { const c = canale[i], macchia = fbm(c.s / 9 + 60, s * 3 + 5); if (rnd() > (macchia - .30) * 2.2) continue; const d = c.w + .75 + rnd() * 1.5, x = c.x + c.nx * d * s, z = c.z + c.nz * d * s; if (inPoligono([x, z], mura) || suStrada(x, z, .8)) continue; const a = rnd(), ex = c.nx * s, ez = c.nz * s; if (a < .56) metti('canne', x, z, .5 + rnd() * .55); else if (a < .80) metti('mirto', x + ex, z + ez, .6 + rnd() * .5); else if (a < .88 && i > 40) metti(uno(['palma', 'fico_g', 'melograno', 'fico_g']), x + ex * 2.6, z + ez * 2.6, .8 + rnd() * .35); }
  // Uliveti a filari lungo i pendii: fitti sul Monte degli Ulivi, a macchie sulle altre colline
  for (let i = 0; i < 260; i++) for (let j = 0; j < 270; j++) { const x = -900 + i * 8.6 + (rnd() - .5) * 2.8, z = -900 + j * 8.6 + (rnd() - .5) * 2.8 + (i % 2) * 4.3; if (!aperto(x, z, 5) || suStrada(x, z, 2.2)) continue;
    const est = x > 285 && z > -420 && z < 760, valle = x > 60 && x <= 285 && z > -120, f = fbm(x / 120, z / 120 + 7), soglia = est ? .33 : valle ? .52 : .56; if (f < soglia || rnd() < (est ? .10 : .22)) continue; const [gx, gz] = pend(x, z), g = Math.hypot(gx, gz); if (g > .52 || !libero(x, z, 1.8)) continue;
    const a = rnd(); metti(est && a < .05 ? 'palma' : a < (est ? .11 : .07) ? 'cipresso' : a > .955 ? 'quercia' : a > .93 ? 'mandorlo' : uno(['ulivo_a', 'ulivo_b', 'ulivo_c']), x, z, .82 + rnd() * .5); }
  // Querce e terebinti isolati, cipressi a gruppi
  for (let t = 0, n = 0; t < 9000 && n < 520; t++) { const x = -1000 + rnd() * 2300, z = -950 + rnd() * 2350; if (!aperto(x, z, 6) || suStrada(x, z, 2.5) || !libero(x, z, 2.5) || fbm(x / 70 + 50, z / 70) + conca(x, z) * .02 < .50) continue; metti(rnd() < .66 ? 'quercia' : 'cipresso', x, z, .75 + rnd() * .55); n++; }
  // Macchia: mirto, lentisco, ginestra in fiore, aromatiche; più fitta nelle pieghe e ai margini
  const M_ = ['lentisco', 'mirto', 'lentisco', 'ginestra', 'salvia', 'salvia', 'mirto']; for (let t = 0, n = 0; t < 260000 && n < 21000; t++) { const vicino = rnd() < .45, x = vicino ? -180 + rnd() * 560 : -1000 + rnd() * 2300, z = vicino ? -300 + rnd() * 1320 : -950 + rnd() * 2350; if (!aperto(x, z, -4) || suStrada(x, z, .4)) continue; if (fbm(x / 42 + 20, z / 42) + conca(x, z) * .035 + (rnd() - .5) * .28 < .46 || !libero(x, z, .5)) continue; metti(uno(M_), x, z, .5 + rnd() ** 1.6 * 1.05); n++; }
  // Capperi e issopo che pendono dai giunti delle mura (1Re 4:33)
  for (let i = 0; i < mura.length; i++) { const a = mura[(i || mura.length) - 1], b = mura[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, fuori = inPoligono([(a[0] + b[0]) / 2 + nx * 6, (a[1] + b[1]) / 2 + nz * 6], mura) ? -1 : 1;
    for (let u = 4 + rnd() * 9; u < L - 3; u += 5 + rnd() * 13) for (const s of [1, -1]) { if (rnd() < .35) continue; const x = a[0] + (b[0] - a[0]) * u / L, z = a[1] + (b[1] - a[1]) * u / L; if (piazze.some(p => Math.hypot(p.x - x, p.z - z) < 11)) continue; const X = nx * fuori * s, Z = nz * fuori * s; out.push({ t: 'cappero', x: x + X * 2.02, z: z + Z * 2.02, y: quota(x, z) + 2.2 + rnd() * 5, s: .8 + rnd() * .9, r: Math.atan2(X, Z) }); } }
  return out;
}
export async function creaPiante(elenco) {
  const g = new THREE.Group(); g.name = 'piante'; 
  await Promise.all([...new Set(elenco.map(p => p.t))].map(async n => {
    const [{ scene }, atl] = await Promise.all([carica('piante/' + n), atlanti()]), q = elenco.filter(p => p.t === n), N = q.length, bassa = BASSE.has(n), parti = { n: [], m: [], f: [] }, Y = new THREE.Vector3(0, 1, 0), k = new THREE.Matrix4(), v = new THREE.Vector3(), sc = new THREE.Vector3(), qt = new THREE.Quaternion(), colori = new Float32Array(N * 3); let raggio = 0, cy = 0;
    scene.traverse(o => { if (!o.isMesh) return; const [mat, l] = o.name.replace(/\.\d+$/, '').split('_'); o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; cy = Math.max(cy, (b.max.y + b.min.y) / 2); raggio = Math.max(raggio, b.max.distanceTo(b.min) / 2 + .3); parti[l].push([o.geometry, mat === 'foglie' ? foglie : M.scorza, { nome: n + '_' + l, ombra: l !== 'f' || !bassa, colori: mat === 'foglie' ? colori : undefined }]); });
    const { mm, centri } = prepara(q, p => { const a = .82 + rnd() * .36, i = q.indexOf(p), h = n === 'orto' || n === 'pergola' ? 1 : .88 + rnd() * .26; colori.set([a * (.94 + rnd() * .14), a, a * (.90 + rnd() * .16)], i * 3); return k.compose(v.set(p.x, p.y ?? quota(p.x, p.z) - .04, p.z), qt.setFromAxisAngle(Y, p.r), sc.set(p.s, p.s * h, p.s)); }, raggio, cy);
    iscrivi('piante', n, parti.n.map(([geo, m]) => [geo, m, m === foglie ? 4 : 0])); const sagoma = parte(atl, n, { colori }), ultimo = sagoma ?? parti.f;
    new Schiera(g, { mm, centri, gradi: [{ fino: bassa ? 28 : 52, max: bassa ? 160 : 60, parti: parti.n }, ...(sagoma ? [] : [{ fino: bassa ? 45 : 75, parti: parti.m }]), { fino: n === 'orto' ? 520 : bassa ? 1000 : 1e6, parti: ultimo }] }); }));
  g.userData.tronchi = elenco.filter(p => TRONCO[p.t]).map(p => [p.x, p.z, TRONCO[p.t] * p.s]); return g;
}
