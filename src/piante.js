import { attraversa, fuoriSale } from './invecchia.js';
// Vegetazione di Giudea in primavera: modelli di tools/blender/piante.py, tre gradi di dettaglio per distanza.
// Specie e luoghi da WOL: palme, mirti, olivi sul Monte degli Ulivi (Ne 8:15), terrazze irrigate nel Chidron, giardino del re presso la Porta della Fonte (Ne 3:15).
import * as THREE from 'three';
import { carica } from './modelli.js';
import { Schiera, prepara } from './schiera.js';
import { atlanti, parte, iscrivi } from './impostori.js';
import { M } from './materiali.js';
import { quota, fbm } from './terreno.js';
import { appezzamento, bosco, campo, dirada, monte, sm } from './campagna.js';
import { suStrada, vicine } from './strade.js';
import { mura, piazze, canale, distLinea, inPoligono } from './pianta.js';
import { daCartina } from './geo.js';

const BASSE = new Set(['mirto', 'lentisco', 'ginestra', 'salvia', 'orto', 'canne', 'cappero', 'spinosa']), TRONCO = { ulivo_a: .3, ulivo_b: .4, ulivo_c: .45, quercia: .4, terebinto: .35, pino: .3, cipresso: .35, palma: .32, melograno: .25, mandorlo: .2, fico_g: .4 };
/** Foglie: la normale è quella della chioma e non si ribalta sul retro, la luce passa attraverso. */
const foglie = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: THREE.DoubleSide, name: 'foglie', envMapIntensity: .7 }); fuoriSale(foglie);
const chiara = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize( vNormal ); nonPerturbedNormal = normal;').replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>' + attraversa(.55, .4, [1.2, 1.15, .5])); };
foglie.onBeforeCompile = chiara; foglie.customProgramCacheKey = () => 'piante';
/** Rametti ritagliati dal foglio delle foglie (tools/blender/foglio_foglie.py). */
const rami = new THREE.MeshStandardMaterial({ vertexColors: true, alphaTest: .5, roughness: .9, side: THREE.DoubleSide, name: 'foglie', envMapIntensity: .55 }); fuoriSale(rami); rami.onBeforeCompile = s => { chiara(s); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor *= texture2D( map, vMapUv, - 1.2 );'); }; /* riduzioni più nitide: aghi e foglioline non si impastano */ rami.customProgramCacheKey = () => 'rami'; rami.color.setScalar(1.12); const VERDI = { foglie, rami };

let seme = 77; const rnd = () => (seme = seme * 16807 % 2147483647) / 2147483647, uno = l => l[Math.floor(rnd() * l.length)];
/** Semina fuori le mura. aperto(x, z, m): lontano da mura, canale e porte. */
export function semina(aperto, muretti) {
  const out = [], occ = new Map(), ch = (x, z) => Math.floor(x / 6) * 8192 + Math.floor(z / 6), libero = (x, z, r) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of occ.get(ch(x + i * 6, z + j * 6)) ?? []) if (Math.hypot(q[0] - x, q[1] - z) < r + q[2]) return false; return true; };
  const metti = (t, x, z, s, r = rnd() * 6.283, ing = BASSE.has(t) ? .35 : 1.6) => { out.push({ t, x, z, s, r }); const k = ch(x, z); (occ.get(k) ?? occ.set(k, []).get(k)).push([x, z, ing]); };
  const pend = (x, z, d = 6) => [(quota(x + d, z) - quota(x - d, z)) / (2 * d), (quota(x, z + d) - quota(x, z - d)) / (2 * d)];
  for (const [x, z] of muretti) { const k = ch(x, z); (occ.get(k) ?? occ.set(k, []).get(k)).push([x, z, 1]); }
  // Giardino del re: sotto la Porta della Fonte, dove le valli si allargano. Aiuole irrigate, melograni, fichi, palme e cipressi
  for (let x = -62; x < 74; x += 2.9) for (let z = 846; z < 1010; z += 1.9) { const i = Math.round((x + 62) / 2.9), j = Math.round((z - 846) / 1.9), f = fbm(x / 60 + 3, z / 60), d = Math.hypot((x - 8) / 66, (z - 925) / 84); if (d > .95 + (f - .5) * .5 || !aperto(x, z, -4) || suStrada(x, z, 1)) continue; const [gx, gz] = pend(x, z); if (Math.hypot(gx, gz) > .30) continue;
    if (i % 6 === 0) { if (j % 4 === 0) metti(uno(['melograno', 'fico_g', 'palma', 'melograno', 'mandorlo', 'cipresso']), x, z, .85 + rnd() * .35); } else if (j % 6 && rnd() < .9) metti('orto', x + rnd() * .1, z, 1.05, 0, .1); }
  // Lungo il canale di Ghihon e la piscina: canne, palme, mirti
  for (let i = 39; i < canale.length; i += 3) for (const s of [-1, 1]) { const c = canale[i], macchia = fbm(c.s / 9 + 60, s * 3 + 5); if (rnd() > (macchia - .30) * 2.2) continue; const d = c.w + .75 + rnd() * 1.5, x = c.x + c.nx * d * s, z = c.z + c.nz * d * s; if (inPoligono([x, z], mura) || suStrada(x, z, .8)) continue; const a = rnd(), ex = c.nx * s, ez = c.nz * s; if (a < .56) metti('canne', x, z, .5 + rnd() * .55); else if (a < .80) metti('mirto', x + ex, z + ez, .6 + rnd() * .5); else if (a < .88 && i > 40) metti(uno(['palma', 'fico_g', 'melograno', 'fico_g']), x + ex * 2.6, z + ez * 2.6, .8 + rnd() * .35); }
  // Uliveti: ogni appezzamento ha i suoi filari, lungo le curve di livello, e piante della stessa età
  const X0 = -900, X1 = 1300, Z0 = -900, Z1 = 1400, passo = 62; for (let x = X0; x < X1; x += passo) for (let z = Z0; z < Z1; z += passo) { const c = appezzamento(x, z); if (c.t !== 'ulivi') continue; const u = [Math.cos(c.d), Math.sin(c.d)], eta = .78 + c.r * .38, fila = 6.6 + c.r * 1.6;
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const a = i * 6.4 + (j & 1) * 3.2 + (rnd() - .5) * 1.5, b = j * fila + (rnd() - .5) * .9, X = c.x + u[0] * a - u[1] * b, Z = c.z + u[1] * a + u[0] * b; if (rnd() < .07 || !aperto(X, Z, 5) || suStrada(X, Z, 2.2)) continue; const q = campo(X, Z); if (q.id !== c.id || q.bordo < 2.2 || !libero(X, Z, 1.9)) continue;
      metti(rnd() < .03 ? 'mandorlo' : uno(['ulivo_a', 'ulivo_b', 'ulivo_c']), X, Z, eta * (.86 + rnd() * .30)); } }
  // Bosco: leccio di Palestina, terebinto e pino d'Aleppo cresciuti in gara per la luce; lentisco negli spazi rimasti
  const B = { quercia: 3.3, terebinto: 3.1, pino: 3.0, lentisco: 1.15 }; for (const [t, x, z, r] of dirada({ area: [X0, X1, Z0, Z1], adatto: bosco, rnd, semi: 15000, specie: [['quercia', 4.2, 1.1, 1], ['terebinto', 3.8, 1, .5], ['pino', 4, 1, .6], ['lentisco', 1.6, .5, .35]] })) if (aperto(x, z, 6) && !suStrada(x, z, 2.5) && libero(x, z, 1)) metti(t, x, z, Math.min(1.45, Math.max(.45, r / B[t])), undefined, Math.min(2.6, r * .6));
  // Alberi sparsi nel pascolo e lungo i confini; sul Monte degli Ulivi qualche palma, mirti e cipressi
  for (let t = 0, n = 0; t < 30000 && n < 900; t++) { const x = X0 + rnd() * (X1 - X0), z = Z0 + rnd() * (Z1 - Z0), c = campo(x, z), siepe = c.bordo < 1.6 && c.t !== 'bosco', m = monte(x, z); if (rnd() > (siepe ? .8 : c.t === 'pascolo' ? .05 : 0) * (fbm(x / 90 + 50, z / 90) > .5 ? 1 : .25) || !aperto(x, z, 6) || suStrada(x, z, 2.5) || !libero(x, z, 2.8)) continue; const a = rnd(); metti(a < .10 * m ? 'palma' : a < .26 ? 'cipresso' : a < .40 ? 'mandorlo' : a < .52 ? 'fico_g' : a < .74 ? 'terebinto' : 'quercia', x, z, .7 + rnd() * .5); n++; }
  // Macchia e gariga: spinaporci, lentisco, mirto, ginestra; fitte sui pendii magri e ai margini del bosco, rade altrove
  const M_ = ['spinosa', 'lentisco', 'spinosa', 'ginestra', 'salvia', 'spinosa', 'mirto', 'salvia']; for (let t = 0, n = 0; t < 120000 && n < 15000; t++) { const vicino = rnd() < .5, x = vicino ? -180 + rnd() * 560 : X0 + rnd() * (X1 - X0), z = vicino ? -300 + rnd() * 1320 : Z0 + rnd() * (Z1 - Z0), f = fbm(x / 27 + 20, z / 27); if (f < .40) continue;
    const c = campo(x, z), b = c.t === 'orzo' || c.t === 'grano' ? 0 : bosco(x, z), d = c.t === 'macchia' ? .85 : c.bordo < 1.4 ? .55 : Math.max(b * (1 - b) * 3, c.t === 'pascolo' ? .16 : 0); if (rnd() > d * sm(.40, .60, f) * 1.5 || !aperto(x, z, -4) || suStrada(x, z, .4) || !libero(x, z, .45)) continue; const mm = monte(x, z); metti(mm > .5 && rnd() < .3 ? 'mirto' : uno(M_), x, z, .5 + rnd() ** 1.6 * .95); n++; }
  // Capperi e issopo che pendono dai giunti delle mura (1Re 4:33)
  for (let i = 0; i < mura.length; i++) { const a = mura[(i || mura.length) - 1], b = mura[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, fuori = inPoligono([(a[0] + b[0]) / 2 + nx * 6, (a[1] + b[1]) / 2 + nz * 6], mura) ? -1 : 1;
    for (let u = 4 + rnd() * 9; u < L - 3; u += 5 + rnd() * 13) for (const s of [1, -1]) { if (rnd() < .35) continue; const x = a[0] + (b[0] - a[0]) * u / L, z = a[1] + (b[1] - a[1]) * u / L; if (piazze.some(p => Math.hypot(p.x - x, p.z - z) < 11)) continue; const X = nx * fuori * s, Z = nz * fuori * s; out.push({ t: 'cappero', x: x + X * 2.02, z: z + Z * 2.02, y: quota(x, z) + 2.2 + rnd() * 5, s: .8 + rnd() * .9, r: Math.atan2(X, Z) }); } }
  return out;
}
export async function creaPiante(elenco) {
  const g = new THREE.Group(); g.name = 'piante'; 
  await Promise.all([...new Set(elenco.map(p => p.t))].map(async n => {
    const [{ scene }, atl] = await Promise.all([carica('piante/' + n), atlanti()]), q = elenco.filter(p => p.t === n); rami.map ??= atl.foglie; const N = q.length, bassa = BASSE.has(n), parti = { n: [], m: [], f: [] }, Y = new THREE.Vector3(0, 1, 0), k = new THREE.Matrix4(), v = new THREE.Vector3(), sc = new THREE.Vector3(), qt = new THREE.Quaternion(), colori = new Float32Array(N * 3); let raggio = 0, cy = 0;
    scene.traverse(o => { if (!o.isMesh) return; const [mat, l] = o.name.replace(/\.\d+$/, '').split('_'); o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; cy = Math.max(cy, (b.max.y + b.min.y) / 2); raggio = Math.max(raggio, b.max.distanceTo(b.min) / 2 + .3); parti[l].push([o.geometry, VERDI[mat] ?? M.scorza, { nome: n + '_' + l, ombra: l !== 'f' || !bassa, colori: VERDI[mat] ? colori : undefined }]); });
    const { mm, centri } = prepara(q, p => { const a = .82 + rnd() * .36, i = q.indexOf(p), h = n === 'orto' || n === 'pergola' ? 1 : .88 + rnd() * .26; colori.set([a * (.94 + rnd() * .14), a, a * (.90 + rnd() * .16)], i * 3); return k.compose(v.set(p.x, p.y ?? quota(p.x, p.z) - .04, p.z), qt.setFromAxisAngle(Y, p.r), sc.set(p.s, p.s * h, p.s)); }, raggio, cy);
    iscrivi('piante', n, parti.n.map(([geo, m]) => [geo, m, m.name === 'foglie' ? 4 : 0])); const sagoma = parte(atl, n, { colori }), lontana = parte(atl, n, { colori }, true), fine = n === 'orto' ? 300 : bassa ? 420 : 1e6;
    new Schiera(g, { mm, centri, gradi: [{ fino: bassa ? 15 : 30, max: bassa ? 120 : 22, parti: parti.n }, { fino: bassa ? 36 : 62, max: bassa ? 320 : 90, parti: parti.m }, ...(sagoma ? [{ fino: bassa ? 90 : 230, parti: sagoma }, { fino: fine, parti: lontana }] : [{ fino: fine, parti: parti.f }])] }); }));
  g.userData.tronchi = elenco.filter(p => TRONCO[p.t]).map(p => [p.x, p.z, TRONCO[p.t] * p.s]); return g;
}
