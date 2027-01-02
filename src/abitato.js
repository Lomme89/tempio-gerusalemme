// Tessuto della città: rete di strade.js, case modellate (tools/blender/case.py) allineate alle vie, cortili, orti e oggetti d'uso.
// La posizione di ogni via e casa è illustrativa: la cartina WOL fissa solo mura, porte e palazzi.
import * as THREE from 'three';
import { carica } from './modelli.js';
import { Schiera, prepara } from './schiera.js';
import { Costruttore } from './costruttore.js';
import { M } from './materiali.js';
import { quota, quotaT, spiana } from './terreno.js';
import { creaQuote } from './quote.js';
import { conCase } from './orizzonti.js';
import { disegnaStrade } from './mappa-strade.js';
import { istanze } from './tempio.js';
import { rete, vicine, suStrada, PASSO, SPIAZZI } from './strade.js';
import { ASSI, FUORI, anulari, campo, SITI } from './pianta.js';
export { suStrada };

let seme = 91; const rnd = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
const Y = new THREE.Vector3(0, 1, 0), mat = (x, y, z, r, s = 1, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(Y, r), new THREE.Vector3(s, sy, s));

/** Pietra di taglio grezzo, 1 x 1 x 1 con la faccia superiore a y = 0: spigoli mangiati, contorno irregolare. */
function pietra(seme0) { const g = new THREE.BoxGeometry(1, 1, 1, 5, 2, 4), p = g.attributes.position, h = (a, b, c) => { const s = Math.sin(a * 91.7 + b * 47.3 + c * 131.1 + seme0 * 17.9) * 43758.5; return s - Math.floor(s) - .5; };
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const q = v => Math.round(v * 20), sm = Math.max(0, Math.abs(x) - .28) / .22, sz = Math.max(0, Math.abs(z) - .24) / .26, a = h(q(x), q(y), q(z)), b = h(q(z), q(x), q(y)); if (y > .4) y -= .10 * (sm * sm + sz * sz) + .05 * a; x += .06 * b; z += .10 * a; p.setXYZ(i, x * (1 - .10 * sz * sz), y - .5, z * (1 - .14 * sm * sm)); }
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .22 + seme0 * .31, uv.getY(i) * .16 + seme0 * .17); g.computeVertexNormals(); return g; }
/** Ciò che nelle strade ha davvero volume: alzate dei vicoli in salita e lastre sopra la canaletta. Il resto è disegnato nel terreno (mappa-strade.js). */
function pietreVie(l) {
  const g = new THREE.Group(), geo = [0, 1, 2].map(pietra), mm = [[], [], []], up = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), Q = new THREE.Quaternion(), Z = new THREE.Vector3();
  const metti = (x, y, z, r, w, h, d, dy = 0) => { Q.setFromAxisAngle(up, r); if (dy) Q.multiply(new THREE.Quaternion().setFromAxisAngle(Z.set(1, 0, 0), dy)); mm[Math.floor(rnd() * 3)].push(new THREE.Matrix4().compose(P.set(x, y, z), Q, new THREE.Vector3(w, h, d))); };
  for (const s of l) { if (s.tipo === 'gradini') { let fatto = 0, meta = .5; for (let i = 1; i < s.p.length; i++) { const a = s.p[i - 1], b = s.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
        for (let t = 0; t < L; t += .1) { fatto += .1; if (fatto < meta) continue; const x = a[0] + ux * t, z = a[1] + uz * t, y1 = quotaT(x + ux * .3, z + uz * .3), y0 = quotaT(x - ux * .3, z - uz * .3), pe = Math.abs(y1 - y0) / .6; if (pe < .07) continue; const su = Math.sign(y1 - y0), passo = Math.max(.5, Math.min(1.5, .17 / pe)); fatto = 0; meta = passo * (.92 + rnd() * .16);
          // L'alzata è a filo del terreno a monte e sporge a valle: fra una e l'altra resta il selciato in pendenza
          const n = 2 + (rnd() < .6), W = s.w * (1.0 + rnd() * .16), dx = ux * su, dz = uz * su, cima = (y0 + y1) / 2 + Math.min(.12, pe * .22); let u = -W / 2; for (let k = 0; k < n; k++) { const w = k === n - 1 ? W / 2 - u : W / n * (.8 + rnd() * .4), c = u + w / 2; u += w; const j = (rnd() - .5) * .07; metti(x - uz * c + dx * j, cima - rnd() * .025, z + ux * c + dz * j, Math.atan2(ux, uz) + (rnd() - .5) * .09, w * .985, .42, .40 + rnd() * .08); } } } }
    else if (s.nome === 'Via maestra' || s.nome === 'Via della Porta delle Acque') { let u = 0, vuoto = 0; for (let i = 2; i < s.p.length - 1; i++) { const a = s.p[i - 1], b = s.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; while (u < L) { const d = .50 + rnd() * .35, m = u + d / 2; u += d + .02; if (vuoto > 0) { vuoto -= d; continue; } if (rnd() < .035) { vuoto = 1.5 + rnd() * 5; continue; } // a tratti la terra battuta le ha ricoperte
            const x = a[0] + ux * m, z = a[1] + uz * m, y = quotaT(x, z), pe = Math.atan2(quotaT(x + ux * .4, z + uz * .4) - quotaT(x - ux * .4, z - uz * .4), .8), c = (rnd() - .5) * .08; metti(x - uz * c, y + .035 - rnd() * .02, z + ux * c, Math.atan2(ux, uz) + (rnd() - .5) * .07, .66 + rnd() * .22, .2, d * .98, -pe); } u -= L; } } }
  geo.forEach((q, i) => { if (!mm[i].length) return; const o = new Schiera(g, { ...prepara(mm[i].map(m => ({ m })), c => c.m, .6, 0), gradi: [{ fino: 150, max: 1200, parti: [[q, M.roccia, { nome: 'pietre' }]] }] }); void o; });
  g.traverse(o => { o.userData.salta = true; }); return g; // si calpestano: niente collisioni
}
// Muri intonacati: calce chiara nelle case curate (Ez 13:11, 15), fango e paglia nelle altre (WOL 1200003510). La tinta moltiplica la stessa trama; può superare 1.
const TERRA_ = [[1.10, 1.10, 1.12], [1.20, 1.16, 1.08], [1.02, 1.06, 1.12], [1.14, 1.20, 1.30]], CALCE = [1.38, 1.62, 2.18];
const tintaCasa = agiata => { const t = TERRA_[Math.floor(rnd() * 4)], q = rnd(), k = q < (agiata ? .72 : .42) ? .62 + rnd() * .38 : rnd() * .30, l = .93 + rnd() * .12; return new THREE.Color(...t.map((v, i) => (v + (CALCE[i] - v) * k) * l)); };
const STOFFE = [0x8f3b2a, 0x33496e, 0xb98a3c, 0xcdbb98, 0x6e4a3a, 0x7d7a4a];
let semeLuci = 7; const caso = () => { const v = Math.sin(++semeLuci * 91.17) * 43758.5; return v - Math.floor(v); }; // a parte, per non spostare le case
const MATERIE = { muro: 'muroCasa', casa: 'pietrame', tetto: 'tettoCasa', corteccia: 'trave', paglia: 'frasche', buio: 'buioCasa' }, NCASE = 10, RECINTO = 10;

/** Modelli delle case: vicino la versione completa, più lontano quella semplice. */
async function casa(n) {
  const [{ scene }, dati] = await Promise.all([carica('case/casa_' + n), fetch(`${import.meta.env.BASE_URL}modelli/case/casa_${n}.json`).then(r => r.json())]), vic = [], lon = [];
  scene.traverse(o => { if (!o.isMesh) return; const nome = o.name.replace(/[._]?\d+$/, ''), l = nome.endsWith('_l'); (l ? lon : vic).push([o.geometry, M[MATERIE[nome.replace(/_l$/, '')]]]); }); return { vic, lon, ...dati };
}
export async function creaAbitato(dopoVie) {
  const { strada, fuori, costruibile: ok } = campo(), modelli = await Promise.all(Array.from({ length: NCASE + 1 }, (_, i) => casa(i)));
  const { vie: tutte, nodi } = rete({ quota, ok: strada, okFuori: fuori, assi: [...ASSI, ...anulari(strada, quota)], fuori: FUORI }); spiana(tutte.filter(v => v.tipo === 'gradini').map(v => ({ ...v, max: .55, sfuma: 3 }))); spiana(tutte.filter(v => v.tipo === 'principale').map(v => ({ ...v, max: .30, sfuma: 4.5 }))); spiana(tutte.filter(v => v.tipo !== 'gradini').map(v => v.max ? { ...v, sfuma: 4.5 } : v)); dopoVie?.();
  // Spianate le vie, qualche scarpata resta troppo ripida per una scala: lì il vicolo non c'è
  const l = tutte.filter(v => v.tipo !== 'gradini' || v.p.every((q, i) => { if (!i) return true; const o = v.p[i - 1], n = 4; for (let k = 1; k <= n; k++) { const y = t => quota(o[0] + (q[0] - o[0]) * t, o[1] + (q[1] - o[1]) * t); if (Math.abs(y(k / n) - y((k - 1) / n)) > .5) return false; } return true; }));
  const g = new THREE.Group(), posate = [], recinti = [], tende = [], tintaT = [], case_ = [], facciate = [], cortili = [], verde = [], piante = (t, x, z, s, r = rnd() * 6.28) => verde.push({ t, x, z, s, r });
  const passano = new Set(l.filter(v => v.tipo === 'gradini').map(v => v.id)), scala = q => passano.has(q[3]); // le scale sono strette: case un passo più in là
  const piano = (x, z) => quotaT(x, z) - .01; // ciò che si vede a terra: la strada è terreno
  const urta = (x, z, r) => posate.some(q => Math.abs(q[0] - x) < 9 && Math.abs(q[1] - z) < 9 && Math.hypot(q[0] - x, q[1] - z) < r + q[2]);
  // Prima le vie maggiori, poi le altre: le case di pregio e le botteghe si affacciano sugli assi
  for (const s of [...l].sort((a, b) => b.w - a.w)) if (s.tipo === 'principale' || s.tipo === 'via') for (const lato of [-1, 1]) { let salta = 1.5 + rnd() * 2, prima = -1;
    for (let i = 1; i < s.p.length - 1; i++) { if ((salta -= PASSO) > 0) continue;
      const [x, z] = s.p[i], a = s.p[Math.max(0, i - 2)], b = s.p[Math.min(s.p.length - 1, i + 2)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / n * lato, nz = (b[0] - a[0]) / n * lato, k = .90 + rnd() * .2, d = s.w / 2 + .45 + rnd() * .25 + 2.9 * k, X = x + nx * d, Z = z + nz * d, retro = quota(X + nx * 3 * k, Z + nz * 3 * k);
      if (!ok(X, Z, 3) || urta(X, Z, 3.3 * k) || vicine(X, Z, 2.75 * k) || vicine(X, Z, 3.5 * k, scala)) continue;
      const via = quota(x + nx * s.w * .5, z + nz * s.w * .5) + .08, y = Math.min(via + .5, Math.max(via, quota(X, Z) - 1.4)), giu = y - retro; if (giu > 3.7 || giu < -3.4) continue;
      // Il tipo segue il posto: botteghe e case agiate sugli assi, case strette e alte dove il pendio scappa
      const scelte = s.tipo === 'principale' ? [6, 9, 7, 6, 1, 4, 5, 3] : giu > 1.6 ? [3, 1, 5, 0, 8] : [0, 1, 2, 4, 5, 7, 8, 3, 2, 0]; let t; do t = scelte[Math.floor(rnd() * scelte.length)]; while (t === prima);
      // Le case col vano aperto vogliono il pavimento libero: dove il pendio entrerebbe in casa ne va una chiusa
      if ([2, 4, 5].includes(t) && [[-3, 2.4], [0, 1.2], [3, .4], [3, 2.4], [2, 1.6]].some(([u, w]) => quotaT(X + (-nz * u - nx * w) * k, Z + (nx * u - nz * w) * k) > y + .12)) t = prima === 1 ? 3 : 1; prima = t;
      const r = Math.atan2(-nx, -nz), sy = .95 + rnd() * .14; posate.push([X, Z, 3.3 * k]);
      case_.push({ tipo: t, m: mat(X, y, Z, r, k, sy), x: X, y, z: Z, tetti: modelli[t].tetti, porta: modelli[t].porte?.[0], luci: [caso(), caso(), caso()], tinta: tintaCasa(t === 9 || t === 7) });
      const c1 = Math.cos(r), s1 = Math.sin(r), qui = (u, w) => [X + (u * c1 + w * s1) * k, Z + (-u * s1 + w * c1) * k];
      if (t === 6 || (rnd() < .22 && [0, 1, 3, 7].includes(t))) { const [tx, tz] = qui(-1.9, 2.75); if (t !== 6) { tende.push(mat(tx, y, tz, r, k)); tintaT.push(new THREE.Color(STOFFE[Math.floor(rnd() * STOFFE.length)])); } const [fx, fz] = qui(-1.6, 3.75); facciate.push({ x: fx, z: fz, r, mercato: true }); }
      if (rnd() < .8) { const [tx, tz] = qui(2.2, 3.3); facciate.push({ x: tx, z: tz, r }); } if (rnd() < .4) { const [tx, tz] = qui(-3.0, 3.3); facciate.push({ x: tx, z: tz, r }); }
      if (rnd() < .30) { const u = rnd() < .5 ? -3.3 : 3.35, [tx, tz] = qui(u, 3.2); if (!suStrada(tx, tz, -.3)) piante(['mirto', 'salvia', 'melograno', 'salvia'][Math.floor(rnd() * 4)], tx, tz, .55 + rnd() * .3); }
      if (rnd() < .55) { const [tx, tz] = qui(0, -6.0); if (ok(tx, tz, 1.5) && !urta(tx, tz, 2.7) && !vicine(tx, tz, 2.6) && !vicine(tx, tz, 3.1, scala)) { const yy = quota(tx, tz); if (Math.abs(yy - y) < 2.6) { recinti.push(mat(tx, yy, tz, r, k)); posate.push([tx, tz, 2.7]); const uso = rnd();
        // Dietro casa: cortile di lavoro, oppure orto con vite e fico (1Re 4:25)
        if (uso < .6) { cortili.push({ x: tx, z: tz, r }); const [ax, az] = qui(2.0, -4.6); piante(['fico_g', 'melograno', 'ulivo_a', 'mandorlo'][Math.floor(rnd() * 4)], ax, az, .7 + rnd() * .25); }
        else { for (const [u, w] of [[-1.3, -5.2], [1.2, -5.2], [-1.3, -6.8], [1.2, -6.8]]) { const [ax, az] = qui(u, w); piante('orto', ax, az, 1, r); } const [bx, bz] = qui(rnd() < .5 ? -2 : 2, -8); piante(rnd() < .5 ? 'fico_g' : 'melograno', bx, bz, .75 + rnd() * .3); } } } }
      if ([0, 7].includes(t) && rnd() < .5) { const [px, pz] = qui(t ? 2.1 : -1.4, 4.0 - .1); if (s.tipo === 'via' && !suStrada(px, pz, -.6)) piante('pergola', px, pz, .8, r); }
      salta = 7.1 * k + (rnd() < .10 ? 4 : .1); } }
  // Cisterne di quartiere, in un angolo libero a un passo dalla via (WOL 1200000978)
  const cisterne = []; for (let t = 0; t < 6000 && cisterne.length < 16; t++) { const x = -105 + rnd() * 320, z = -175 + rnd() * 990; if (!ok(x, z, 0) || urta(x, z, 1.7) || vicine(x, z, 1.5) || !vicine(x, z, 3.6) || cisterne.some(c => Math.hypot(c[0] - x, c[1] - z) < 42) || Math.hypot(quota(x + 1, z) - quota(x - 1, z), quota(x, z + 1) - quota(x, z - 1)) > .34) continue; posate.push([x, z, 1.5]); cisterne.push([x, z]); }
  // Terreno rimasto libero fra le case e lungo le mura: alberi, macchie e aiuole, più fitti dove c'è spazio (illustrativo)
  const ALB = ['ulivo_a', 'ulivo_b', 'ulivo_c', 'fico_g', 'melograno', 'mandorlo', 'ulivo_a', 'palma', 'cipresso', 'quercia']; let na = 0;
  for (let t = 0; t < 9000 && na < 620; t++) { const x = -105 + rnd() * 320, z = -175 + rnd() * 990; if (!ok(x, z, 0) || urta(x, z, 2.1) || vicine(x, z, 1.7)) continue; posate.push([x, z, 1.7]); const a = ALB[Math.floor(rnd() ** 1.25 * ALB.length)]; piante(a, x, z, a === 'cipresso' ? .6 + rnd() * .35 : .72 + rnd() * .45); na++; }
  const BASSI = ['mirto', 'lentisco', 'ginestra', 'salvia', 'salvia', 'mirto']; for (let t = 0, n = 0; t < 14000 && n < 2100; t++) { const x = -105 + rnd() * 320, z = -175 + rnd() * 990; if (!ok(x, z, -1.6) || urta(x, z, .5) || vicine(x, z, .5)) continue; piante(BASSI[Math.floor(rnd() * BASSI.length)], x, z, .45 + rnd() * .6); n++; }
  // Case in due gradi di dettaglio; il grado semplice conserva tutte le matrici per le collisioni
  for (let t = 0; t <= NCASE; t++) { const q = t === RECINTO ? recinti.map(m => ({ m })) : case_.filter(c => c.tipo === t); if (!q.length) continue; const { mm, centri } = prepara(q, c => c.m, t === RECINTO ? 4.6 : 6.4, t === RECINTO ? 0 : 1.6), luci = q[0].luci && Float32Array.from(q.flatMap(c => c.luci)), tinte = q[0].tinta && Float32Array.from(q.flatMap(c => c.tinta.toArray()));
    const parti = (l, nome) => l.map(([geo, ma]) => [geo, ma, { nome, colori: ma === M.muroCasa ? tinte : ma === M.buioCasa ? luci : undefined }]), s = new Schiera(g, { mm, centri, gradi: [{ fino: 70, max: t === RECINTO ? 50 : 30, parti: parti(modelli[t].vic, 'casa') }, { fino: 1e6, parti: parti(modelli[t].lon, 'casa') }] }); s.gradi[0].mesh.forEach(i => { i.userData.salta = true; }); s.gradi[1].mesh.forEach(i => { i.userData.matrici = q.map(c => c.m); }); }
  if (tende.length) { const c = new Costruttore(1), p = new THREE.PlaneGeometry(2.7, 2.1, 8, 6).rotateX(-Math.PI / 2), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) / 1.35, w = (a.getZ(i) + 1.05) / 2.1; a.setY(i, 2.45 - .42 * w - .20 * (1 - u * u) * Math.sin(w * Math.PI) - .05 * Math.cos(u * 9) * w); } p.computeVertexNormals(); c.add('telo', p, 0, 0, 1.05);
    for (const s of [-1, 1]) c.add('corteccia', new THREE.CylinderGeometry(.045, .055, 3, 6), s * 1.3, .55, 2.08); for (const q of c.gruppo().children) { const i = istanze(q.geometry, q.material, tende); if (q.name === 'telo') tintaT.forEach((k, n) => i.setColorAt(n, k)); g.add(i); } }
  disegnaStrade([...l, ...SPIAZZI, ...SITI.filter(s => s.t === 'aia' || s.t === 'deposito').map(s => s.t === 'aia' ? { p: [[s.x - .5, s.z], [s.x, s.z], [s.x + .5, s.z]], w: 17, tipo: 'sentiero' } : { p: [[s.x, s.z - 9], [s.x, s.z], [s.x, s.z + 11]], w: 13, tipo: 'sentiero' })], nodi); g.add(pietreVie(l)); console.info(`vie ${l.length}, incroci ${nodi.length}, case ${case_.length}, cortili ${recinti.length}, piante in città ${verde.length}`);
  const tetti = modelli.slice(0, NCASE).map(k => creaQuote(k.lon.map(([geometry]) => ({ geometry, matrixWorld: new THREE.Matrix4() })), .5)); conCase(case_.map(c => ({ m: c.m, alto: tetti[c.tipo] })));
  return { gruppo: g, verde, vie: l, n: case_.length, case_, facciate, cortili, cisterne, terra: piano };
}
