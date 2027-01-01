// Il tempio e il cortile interno. TUTTE le misure di questo file sono in CUBITI (0,445 m): x = est, z = sud, y = alto.
// Origine: centro della casa (60 x 20 cubiti), al livello del cortile interno.
// [B] = misura scritta nella Bibbia, [P] = letta dalla planimetria WOL (it-1), [I] = stima dalle illustrazioni WOL (B8).
import * as THREE from 'three';
import { carica } from './modelli.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CUBITO as C, Y_GRANDE_CORTILE } from './geo.js';
import { M, taglio } from './materiali.js';
import { Costruttore, uvMondo } from './costruttore.js';

export const PODIO = 5.5;                                   // [I]
export const CORTILE = { x0: -82, x1: 184, z0: -76.8, z1: 76.8 }; // [P]
const F = PODIO, giro = Math.PI * 2;
export const ostacoli = [];                                 // [x0, x1, z0, z1] in cubiti, per la camminata
const blocca = (...r) => ostacoli.push(r);


export const modello = n => carica(n).then(g => {
  // Una geometria per materiale Blender, con UV proiettate
  const per = {};
  g.scene.updateMatrixWorld(true);
  g.scene.traverse(o => { if (o.isMesh) { const x = o.geometry.toNonIndexed(); x.applyMatrix4(o.matrixWorld); for (const k of Object.keys(x.attributes)) if (!['position', 'normal'].includes(k)) x.deleteAttribute(k); (per[o.material.name] ??= { mat: o.material, l: [] }).l.push(x); } });
  return Object.fromEntries(Object.entries(per).map(([k, v]) => [k, { mat: v.mat, geo: uvMondo(mergeGeometries(v.l), k === 'rame' ? 1.2 : 1.5) }]));
});
// Modelli con UV proprie (tools/blender/bronzi.py): geometria intatta
const intero = n => carica(n).then(g => { let x; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh) x = o.geometry.clone().applyMatrix4(o.matrixWorld); }); return x; });
export function istanze(geo, mat, matrici, ombra = true) {
  const m = new THREE.InstancedMesh(geo, mat, matrici.length);
  matrici.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = ombra; m.receiveShadow = true; m.computeBoundingSphere(); return m;
}
const mat4 = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));
const lathe = (p, n = 48) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n);
const cil = (r, h, n = 16, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);

function casa() {
  const c = new Costruttore(C), P = 'pietraC', I = 'intaglioC', O = 'oroC', L = 'cedroC';
  const H = 30, TOP = F + H;                                // altezza interna 30 cubiti [B 1Re 6:2]
  // Finestre alte del Santo (1Re 6:4) e aperture dei tre piani laterali
  // A strombatura: strette fuori, larghe dentro (il verso è un'ipotesi), così il sole entra di sbieco
  const fin = [-3, 4.5, 12, 19.5, 27].map(x => [x - .8, x + .8, F + 22.5, F + 25.5]), larghe = fin.map(([a, b, u, w]) => [a - 1.2, b + 1.2, u - 1.9, w + .7]);
  // Muri della casa: arretrano a ogni piano perché le travi non entrino nella muratura [B 1Re 6:6]
  const spess = [[F, F + 6, 14.2], [F + 6, F + 12, 13.2], [F + 12, F + 18, 12.2], [F + 18, TOP + 3.4, 12.2]];
  for (const [y0, y1, e] of spess) {
    if (y1 > F + 20) { const t = e - .5; c.muro(P, 'x', -30.2, 35, y0, y1, -e, -t, fin).muro(P, 'x', -30.2, 35, y0, y1, t, e, fin).muro(P, 'x', -30.2, 35, y0, y1, -t, -10.2, larghe).muro(P, 'x', -30.2, 35, y0, y1, 10.2, t, larghe);
      fin.forEach(([a0, a1, u0, u1], i) => { const [b0, b1, w0, w1] = larghe[i], S = [[a0, u0], [a1, u0], [a1, u1], [a0, u1]], D = [[b0, w0], [b1, w0], [b1, w1], [b0, w1]]; for (const v of [-1, 1]) { const p = []; for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, A = [...S[k], v * t], B = [...S[j], v * t], Q = [...D[j], v * 10], R = [...D[k], v * 10]; p.push(...(v > 0 ? [A, B, Q, A, Q, R] : [A, Q, B, A, R, Q]).flat()); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); c.add(O, g); } });
    } else c.muro(P, 'x', -30.2, 35, y0, y1, -e, -10.2).muro(P, 'x', -30.2, 35, y0, y1, 10.2, e);
    c.box(P, -20 - e, -30.2, y0, y1, -e, e);
  }
  const porta = [[-2.5, 2.5, F, F + 10]];                  // larghezza 1/4 della parete [B 1Re 6:33]
  c.muro(P, 'z', -10.2, 10.2, F, TOP + 3.4, 30.2, 35, porta);
  // Rivestimento interno: cedro intagliato e oro
  c.muro(I, 'x', -30, 30, F, TOP, -10.2, -10, larghe).muro(I, 'x', -30, 30, F, TOP, 10, 10.2, larghe);
  c.box(I, -30.2, -30, F, TOP, -10, 10).muro(I, 'z', -10, 10, F, TOP, 30, 30.2, porta);
  // Divisione fra Santo e Santissimo; porta larga 1/5 della parete [B 1Re 6:31]
  c.muro(I, 'z', -10, 10, F, TOP, -10.5, -9.5, [[-2, 2, F, F + 9]]);
  for (const x of [-10.8, -9.5]) { c.box(O, x, x + .3, F, F + 9.6, -2.6, -2).box(O, x, x + .3, F, F + 9.6, 2, 2.6).box(O, x, x + .3, F + 9, F + 9.8, -2.6, 2.6); }
  for (const x of [29.7, 35]) { c.box(O, x, x + .3, F, F + 10.7, -3.2, -2.5).box(O, x, x + .3, F, F + 10.7, 2.5, 3.2).box(O, x, x + .3, F + 10, F + 10.9, -3.2, 3.2); }
  // Soffitti: Santissimo a 20 cubiti con stanze superiori sopra [B 1Re 6:20; 2Cr 3:9]
  c.box(O, -30, -10.5, F + 20, F + 20.3, -10, 10).box(L, -30, -10.5, F + 20.3, F + 21, -10, 10);
  c.box(O, -30, 30, TOP - .3, TOP, -10, 10);
  for (let x = -28; x <= 28; x += 4) c.box(O, x - .5, x + .5, TOP - 1.1, TOP - .3, -10, 10);
  c.box(L, -30.2, 30.2, TOP, TOP + .9, -10.2, 10.2).box(P, -30.2, 30.2, TOP + .9, TOP + 1.7, -10.2, 10.2);
  // Cornice
  c.box(P, -32.6, 35.4, TOP + 3.4, TOP + 4, -12.6, -11.6).box(P, -32.6, 35.4, TOP + 3.4, TOP + 4, 11.6, 12.6).box(P, -32.6, -31.6, TOP + 3.4, TOP + 4, -11.6, 11.6).box(P, 34.4, 35.4, TOP + 3.4, TOP + 4, -11.6, 11.6);
  // Pavimento rivestito d'oro [B 1Re 6:30]
  c.box(O, -30, 35, F, F + .12, -10, 10);

  // Stanze laterali su tre piani, larghe 5, 6 e 7 cubiti [B 1Re 6:5, 6, 8, 10]
  const E = 19.2, S = 23.2, fl = []; // faccia interna ed esterna del muro perimetrale
  for (let x = -36; x < 30; x += 6.6) for (const y of [2.2, 8.2, 14.2]) fl.push([x - .4, x + .4, F + y, F + y + 1.7]);
  const pl = [[-9.2, -6.2, F, F + 4.6]];                   // ingresso a sud
  c.muro(P, 'x', -43.2, 35, F, F + 20, E, S, [...fl.filter(f => !(f[2] < F + 6 && f[0] > -11 && f[1] < -4)), ...pl]).muro(P, 'x', -43.2, 35, F, F + 20, -S, -E, fl);
  const fo = []; for (let z = -15; z <= 15; z += 6) for (const y of [2.2, 8.2, 14.2]) fo.push([z - .4, z + .4, F + y, F + y + 1.7]);
  c.muro(P, 'z', -E, E, F, F + 20, -43.2, -39.2, fo);
  for (const s of [-1, 1]) c.box(P, 31, 35, F, F + 20, Math.min(s * 12.2, s * E), Math.max(s * 12.2, s * E));
  [[6, 14.2], [12, 13.2], [18, 12.2]].forEach(([y, e], i) => {
    const m = i === 2 ? P : L;
    for (const s of [-1, 1]) c.box(m, -39.2, 31, F + y - .5, F + y, Math.min(s * (e - .9), s * E), Math.max(s * (e - .9), s * E));
    c.box(m, -39.2, -19.1 - e, F + y - .5, F + y, -E, E);
  });
  for (let k = 0; k < 3; k++) for (let x = -32; x < 30; x += 6.6) for (const s of [-1, 1]) {
    const e = [14.2, 13.2, 12.2][k]; if (s > 0 && x > -11 && x < -5 && !k) continue;
    c.box(L, x - .15, x + .15, F + 6 * k, F + 6 * k + 5.5, Math.min(s * e, s * E), Math.max(s * e, s * E));
  }
  c.box(P, -43.5, 35.3, F + 20, F + 20.5, 22.4, 23.5).box(P, -43.5, 35.3, F + 20, F + 20.5, -23.5, -22.4).box(P, -43.5, -42.4, F + 20, F + 20.5, -23.5, 23.5);
  return c.gruppo();
}

function atrio(h) { // 20 cubiti di larghezza e 10 di profondità [B 1Re 6:3]; altezza 20 o 120 secondo i manoscritti [B 2Cr 3:4 e nota]
  const c = new Costruttore(C), P = 'pietraC', O = 'oroC', T = F + h, alto = h > 30;
  const p = [[-4, 4, F, F + (alto ? 17.2 : 15.5)]];
  for (const s of [-1, 1]) {
    c.box(P, 35, 45, F, T + 2, Math.min(s * 10.2, s * 14.2), Math.max(s * 10.2, s * 14.2));
    c.box(O, 35.3, 45, F, F + 20, Math.min(s * 10, s * 10.2), Math.max(s * 10, s * 10.2));
  }
  c.muro(P, 'z', -14.2, 14.2, F, T + 2, 45, 49, p).muro(O, 'z', -10, 10, F, F + 20, 44.8, 45, p);
  c.muro(O, 'z', -10, 10, F, F + 20, 35, 35.2, [[-3.2, 3.2, F, F + 10.9]]);
  c.box(O, 35, 45, F + 19.7, F + 20, -10, 10).box(P, 35, 45, F + 20, F + 21, -10.2, 10.2);
  if (alto) c.box(P, 35, 45, T, T + 1, -10.2, 10.2).muro(P, 'z', -14.2, 14.2, F + 33, T + 2, 31, 35);
  c.box(P, 34.7, 49.4, T + 2, T + 2.6, -14.6, -13.4).box(P, 34.7, 49.4, T + 2, T + 2.6, 13.4, 14.6).box(P, 48.2, 49.4, T + 2, T + 2.6, -13.4, 13.4);
  c.box('pietra', 48.9, 49.5, F + p[0][3], F + p[0][3] + 1.6, -5.5, 5.5);
  return c.gruppo();
}

function sezioni() { // facce color mattone dove passa il piano dello spaccato
  const c = new Costruttore(C), z = 9.86, T = F + 30, q = (a, b, y0, y1) => c.box('sezione', a, b, y0, y1, z - .04, z);
  q(-34.2, -30.2, F, F + 6); q(-33.2, -30.2, F + 6, F + 12); q(-32.2, -30.2, F + 12, T + 3.4);
  q(30.2, 35, F, T + 3.4); q(-30.2, 30.2, T, T + 1.7); q(-10.5, -9.5, F, T); q(-30, -10.5, F + 20, F + 21);
  q(45, 49, F, F + 22); q(35, 45, F + 19.7, F + 21); q(-43.2, -39.2, F, F + 20);
  for (const y of [6, 12, 18]) q(-39.2, -33, F + y - .5, F + y);
  const g = c.gruppo(); g.visible = false; return g;
}

function basamento() {
  const c = new Costruttore(C), P = 'pietra';
  c.box(P, -44, 49.6, 0, F, -14.8, 14.8).box(P, -44, 35.6, 0, F, 14.8, 24).box(P, -44, 35.6, 0, F, -24, -14.8);
  c.box(P, -44.4, 36, 0, .8, 24, 24.4).box(P, -44.4, 36, 0, .8, -24.4, -24).box(P, -44.4, -44, 0, .8, -24, 24);
  for (const s of [-1, 1]) {
    c.box(P, 49.6, 56, 0, F, Math.min(s * 3, s * 9), Math.max(s * 3, s * 9));       // piedistalli delle colonne
    c.box(P, 49.5, 56.2, F, F + .25, Math.min(s * 2.9, s * 9.1), Math.max(s * 2.9, s * 9.1));
    blocca(49.6, 56, Math.min(s * 3, s * 9), Math.max(s * 3, s * 9));
    // Fianchi inclinati della scala
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([[56, 0], [61.6, 0], [61.6, 1], [56, F]].map(a => new THREE.Vector2(...a))), { depth: 1, bevelEnabled: false });
    c.add(P, g, 0, 0, s > 0 ? 3 : -4);
  }
  c.scala(P, 49.6, 61, -3, 3, 0, F, 12, '-x').scala(P, -9.7, -5.7, 24, 32, 0, F, 12, '-z');
  for (const x of [-10.5, -5.7]) { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[24, 0], [32.6, 0], [32.6, 1], [24, F]].map(a => new THREE.Vector2(...a))), { depth: .8, bevelEnabled: false }).rotateY(-Math.PI / 2); c.add(P, g, x + .8, 0, 0); }
  blocca(-44, 49.6, -24.2, -14.2); blocca(-44, -30, -24, 24); blocca(-44, -9.4, 10, 24.2); blocca(-6, 35.6, 10, 24.2); blocca(35, 49, 10, 14.8); blocca(30, 35, 2.5, 24); blocca(30, 35, -24, -2.5); blocca(45, 49, 4, 14); blocca(45, 49, -14, -4); blocca(-30, 35, -14, -10); blocca(-10.5, -9.5, -10, -2); blocca(-10.5, -9.5, 2, 10);
  return c.gruppo();
}

function porte() {
  const c = new Costruttore(C);
  const battente = (x, z, ry, l, h) => { // pannelli sovrapposti, con cherubini, palme e fiori resi dalla lamina intagliata
    const g = new THREE.BoxGeometry(l, h, .28).translate(l / 2, h / 2, 0); c.add('intaglio', g, x, F, z, ry);
    c.add('oro', new THREE.BoxGeometry(l, .35, .4).translate(l / 2, .3, 0), x, F, z, ry).add('oro', new THREE.BoxGeometry(l, .35, .4).translate(l / 2, h - .3, 0), x, F, z, ry);
  };
  // Porte del tempio: due porte, ognuna con due battenti che girano [B 1Re 6:34], aperte
  for (const s of [-1, 1]) { battente(30, s * 2.6, s > 0 ? Math.PI + .5 : Math.PI - .5, 1.25, 9.9); battente(28.92, s * 3.2, s > 0 ? Math.PI - .55 : Math.PI + .55, 1.25, 9.9); }
  // Porte del Santissimo, socchiuse [B 1Re 6:31, 32]
  for (const s of [-1, 1]) battente(-9.4, s * 2.1, s > 0 ? -.35 : .35, 2.0, 8.9);
  // Cortina blu, porpora e cremisi, raccolta ai lati [B 2Cr 3:14]
  for (const s of [-1, 1]) {
    const g = new THREE.PlaneGeometry(2.6, 9.2, 40, 24), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 1.3) / 2.6, v = (p.getY(i) + 4.6) / 9.2, st = .45 + .55 * Math.pow(Math.abs(v - .38) * 1.6, 1.3); p.setXYZ(i, .16 * Math.sin(u * 34) * (.6 + v * .4), p.getY(i), s * (3.1 - u * 2.6 * Math.min(1, st))); }
    g.computeVertexNormals(); c.add('cortina', g, -11.4, F + 4.75, 0);
  }
  c.add('oro', cil(.1, 7, 10).rotateX(Math.PI / 2), -11.4, F + 9.4, 0); for (let i = 0; i < 16; i++) c.add('oro', new THREE.TorusGeometry(.15, .03, 6, 14), -11.4, F + 9.36, (i < 8 ? -3.05 : 1.0) + (i % 8) * .29);
  return c.gruppo();
}

function braciere() { // letto di brace dell'altare; il resto è in modelli/altare.glb. 20 x 20 x 10 cubiti [B 2Cr 4:1]; camminamento e rampa [P]
  const c = new Costruttore(C), X = 96.6, D = 13.4, Z1 = 51.5, W = 5.6; c.box('brace', X - 9, X + 9, 9.2, 9.42, -9, 9);
  blocca(X - D, X - W, -D, D); blocca(X + W, X + D, -D, D); blocca(X - W, X + W, -D, 10); for (const s of [-1, 1]) blocca(X + s * W - .3, X + s * W + .3, D, Z1);
  return c;
}

function mare() { // la vasca è in modelli/mare.glb; qui acqua, sostegno e basi dei tori
  // diametro 10, altezza 5 [B 1Re 7:23-26]; forma a bulbo (WOL, "Mare di metallo fuso")
  const c = new Costruttore(C), y0 = 3.05;
  c.add('acqua', new THREE.CircleGeometry(4.36, 96).rotateX(-Math.PI / 2), 0, y0 + 4.1);
  c.add('rame', lathe([[0, 2.75], [3.4, 2.75], [3.5, 2.9], [3.4, 3.1], [0, 3.1]], 64));
  for (let k = 0; k < 4; k++) c.add('rame', new THREE.BoxGeometry(4.6, .28, 5.6), Math.sin(k * Math.PI / 2) * 5, .14, Math.cos(k * Math.PI / 2) * 5, k * Math.PI / 2);
  return c;
}


function arredi() { // tutto d'oro [B 1Re 7:48-50; 2Cr 4:7, 8]
  const c = new Costruttore(C), O = 'oro', y = F + .12;
  // Arca: 2,5 x 1,5 x 1,5 cubiti [B Eso 25:10-22]
  const X = -20, Y = y + .45;
  return c.gruppo();
}

function cortile() {
  const c = new Costruttore(C), P = 'pietra', { x0, x1, z0, z1 } = CORTILE, B = Y_GRANDE_CORTILE / C, t = 4;
  c.box('lastre', x0, x1, B - 1, 0, z0, z1);
  // Muro: tre file di pietre squadrate e una di travi di cedro [B 1Re 6:36]
  const tratto = (a, b, d, e) => {
    c.box(P, a, b, B, 6.6, d, e); const g = .12;
    for (const y of [2.2, 4.4]) c.box('pietra', a - .09, b + .09, y - .1, y + .1, d - .09, e + .09);
    c.box('cedro', a - g, b + g, 6.6, 7.5, d - g, e + g).box(P, a - .4, b + .4, 7.5, 8, d - .4, e + .4); blocca(a, b, d, e);
  };
  const G0 = 90.7, G1 = 102.1; // porte nord e sud [P]
  for (const [a, b] of [[z0, z0 + t], [z1 - t, z1]]) { tratto(x0, G0 - 5.6, a, b); tratto(G1 + 5.6, x1, a, b); }
  tratto(x0, x0 + t, z0 + t, z1 - t); tratto(x1 - t, x1, z0 + t, -30); tratto(x1 - t, x1, 30, z1 - t);
  const pilone = (a, b, d, e) => { c.box(P, a, b, B, 9.6, d, e).box('cedro', a - .1, b + .1, 9.6, 10.4, d - .1, e + .1).box(P, a - .5, b + .5, 10.4, 11, d - .5, e + .5); blocca(a, b, d, e); };
  for (const s of [-1, 1]) {
    const d = s < 0 ? [z0 - 6.5, z0 + 9.5] : [z1 - 9.5, z1 + 6.5];
    pilone(G0 - 5.6, G0, ...d); pilone(G1, G1 + 5.6, ...d); c.box('cedro', G0, G1, 9.6, 10.4, ...d).box(P, G0, G1, 10.4, 11, ...d);
    c.box('lastre', G0, G1, B, 0, s < 0 ? z0 - 6.5 : z1, s < 0 ? z0 : z1 + 6.5);
    s < 0 ? c.scala(P, G0, G1, z0 - 14, z0 - 6.5, B, 0, 7, '+z') : c.scala(P, G0, G1, z1 + 6.5, z1 + 14, B, 0, 7, '-z');
  }
  for (let i = 0; i < 5; i++) pilone(x1 - 9.8, x1 + 6.6, -30 + i * 13.6 - .001, -30 + i * 13.6 + 5.6);
  c.box('cedro', x1 - 3, x1 + 1, 8.6, 9.6, -30, 30); c.box('lastre', x1, x1 + 6.6, B, 0, -30, 30).scala(P, x1 + 6.6, x1 + 14, -30, 30, B, 0, 7, '-x');
  // Stanze da pranzo lungo il perimetro [B 1Cr 28:12; P]
  const h = 6, pr = 7.5, passo = 5.7;
  const fila = (asse, a, b, m, s) => { // m = faccia interna del muro, s = verso il cortile
    const n = Math.floor((b - a) / passo), u = (b - a) / n, q = [Math.min(m, m + s * pr), Math.max(m, m + s * pr)], r = [Math.min(m, m + s * (pr + .8)), Math.max(m, m + s * (pr + .8))];
    const bx = (mat, p, o, y0, y1, w) => asse === 'x' ? c.box(mat, p, o, y0, y1, ...w) : c.box(mat, ...w, y0, y1, p, o);
    for (let i = 0; i <= n; i++) { const p = a + i * u; bx(P, p - .4, p + .4, 0, h, q); }
    const fr = [m + s * pr - .35, m + s * pr + .35]; bx('cedro', a - .4, b + .4, h - .7, h, fr); bx('cedro', a - .4, b + .4, h, h + .35, r); bx(P, a - .4, b + .4, h + .35, h + .9, r);
    asse === 'x' ? blocca(a, b, ...q) : blocca(...q, a, b);
  };
  for (const [m, s] of [[z0 + t, 1], [z1 - t, -1]]) { fila('x', x0 + t + 9, G0 - 7, m, s); fila('x', G1 + 7, x1 - t - 12, m, s); }
  fila('z', z0 + 14, z1 - 14, x0 + t, 1);
  // Palco di rame di Salomone: 5 x 5 x 3 cubiti [B 2Cr 6:13]
  c.box('rame', 129.5, 134.5, 0, 2.8, -2.5, 2.5).box('rame', 129.3, 134.7, 2.7, 3, -2.7, 2.7).box('rame', 129.3, 134.7, 0, .3, -2.7, 2.7).scala('rame', 134.5, 137.5, -1, 1, 0, 3, 6, '-x'); blocca(129.3, 137.5, -2.7, 2.7);
  return c.gruppo();
}

// Modelli di tools/blender/sacri.py: misure in cubiti, UV e colori propri (sporco, fuliggine, ombra di contatto)
const colorati = {}, colorato = n => colorati[n] ??= (() => { const b = M[{ ramo: 'corteccia' }[n] ?? n], m = b.clone(); m.onBeforeCompile = b.onBeforeCompile; m.customProgramCacheKey = b.customProgramCacheKey; m.vertexColors = true; m.color.multiplyScalar(2); m.name = b.name; m.side = THREE.DoubleSide; if (n === 'oro') M.oroV = m; return m; })();
const sacro = (n, posti) => carica('sacri/' + n).then(x => { const l = []; x.scene.updateMatrixWorld(true); x.scene.traverse(o => { const nome = o.name.replace(/_\d+$/, ''); if (!o.isMesh || nome.endsWith('_l')) return; const i = istanze(o.geometry.clone().applyMatrix4(o.matrixWorld), colorato(nome), posti); i.name = nome === "oro" ? "rame" : nome; l.push(i); }); return l; });

/** Cortina di blu, porpora, cremisi e lino fino, con cherubini ricamati [B 2Cr 3:14]; il disegno è illustrativo. */
function ricamo() {
  const t = document.createElement('canvas'); t.width = 512; t.height = 1536; const x = t.getContext('2d'), B = ['#28407e', '#5b2a68', '#8e1f2c']; for (let i = 0; i < 9; i++) { x.fillStyle = B[i % 3]; x.fillRect(i * 57, 0, 58, 1536); x.fillStyle = 'rgba(225,205,160,.55)'; x.fillRect(i * 57 - 2, 0, 4, 1536); }
  x.strokeStyle = x.fillStyle = '#c9a75a'; const penna = (a, L, w) => { x.save(); x.rotate(a); x.beginPath(); x.ellipse(0, -L / 2 - 14, w, L / 2, 0, 0, 7); x.fill(); x.restore(); }, fascia = y => { x.fillStyle = '#b8954c'; x.fillRect(0, y, 512, 8); x.fillRect(0, y + 62, 512, 8); for (let i = 0; i < 8; i++) { x.save(); x.translate(32 + i * 64, y + 35); for (let k = 0; k < 8; k++) penna(k * .785, 14, 4.5); x.restore(); } };
  for (const y of [20, 740, 1450]) fascia(y); x.fillStyle = '#c9a75a';
  for (const [cx, cy] of [[256, 330], [256, 1040]]) { x.save(); x.translate(cx, cy); for (const s of [-1, 1]) for (let k = 0; k < 9; k++) penna(s * (.55 + k * .2), 190 - k * 9, 11); x.fillStyle = '#d9bd78'; x.beginPath(); x.ellipse(0, -70, 27, 34, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(-34, -30); x.lineTo(34, -30); x.lineTo(66, 260); x.lineTo(-66, 260); x.fill(); x.strokeStyle = '#8c6a30'; x.lineWidth = 4; for (let k = -3; k <= 3; k++) { x.beginPath(); x.moveTo(k * 8, 0); x.lineTo(k * 17, 258); x.stroke(); } x.restore(); x.fillStyle = '#c9a75a'; }
  const m = new THREE.CanvasTexture(t); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return m;
}
export async function creaTempio() { for (const m of [M.cortina, M.cortinaC]) if (m) { m.map = ricamo(); m.color.set(0xffffff); m.needsUpdate = true; }
  const g = new THREE.Group(); g.scale.setScalar(C);
  const [toro] = await Promise.all(['toro'].map(modello));
  const [geoColonna, geoMare] = await Promise.all(['colonna', 'mare'].map(intero));
  const ed = new THREE.Group(); ed.name = 'edificio';
  const a20 = atrio(20), a120 = atrio(120), sez = sezioni(); a120.visible = false;
  ed.add(casa(), a20, a120, sez); g.add(ed, basamento(), porte(), cortile(), arredi());

  g.add(istanze(geoColonna, M.rame, [mat4(52.8, F + .25, 6, 0, 1 / C), mat4(52.8, F + .25, -6, 0, 1 / C)])); blocca(50, 56, 3, 9);
  g.add(braciere().gruppo());
  const M0 = [67.7, 51.4], ma = mare().gruppo(); ma.position.set(M0[0], 0, M0[1]); g.add(ma, istanze(geoMare, M.rame, [mat4(M0[0], 0, M0[1], 0, 1 / C)])); blocca(M0[0] - 7, M0[0] + 7, M0[1] - 7, M0[1] + 7);
  const tori = []; // 12 tori, tre per lato, con il dorso verso il centro [B 1Re 7:25]
  for (let k = 0; k < 4; k++) for (const d of [-1, 0, 1]) { const r = k * Math.PI / 2, f = 4.9, l = d * 1.62; tori.push(mat4(M0[0] + Math.sin(r) * f + Math.cos(r) * l, .28, M0[1] + Math.cos(r) * f - Math.sin(r) * l, r + d * .10, .92 / C)); }
  for (const { geo } of Object.values(toro)) g.add(istanze(geo, M.rame, tori));
  const car = []; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = -35.5 + i * 14.1; car.push(mat4(x, 0, s * 46)); blocca(x - 2.6, x + 2.6, s * 46 - 2.4, s * 46 + 2.4); }
  
  // Cherubini alti 10 cubiti, ali da 5 che toccano le pareti e si toccano al centro; volti verso il Santo [B 1Re 6:23-28; 2Cr 3:10-13]
  const cherubini = [mat4(-21.5, F + .12, -5, Math.PI / 2), mat4(-21.5, F + .12, 5, Math.PI / 2)];
  // Cherubini del coperchio dell'arca, uno di fronte all'altro
  cherubini.push(mat4(-20.95, F + 2.19, 0, Math.PI / 2, .125), mat4(-19.05, F + 2.19, 0, -Math.PI / 2, .125));
  const lampade = []; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) lampade.push([-1 + i * 7, s * 7.2]); // cinque per lato [B 1Re 7:49]
  const q = 3.68 / 600, fi = []; for (const [x, z] of lampade) for (const o of [-166, -111, -55.5, 0, 55.5, 111, 166]) fi.push(mat4(x + 30 * q, F + .12 + 610 * q, z + o * q));
  const fiamme = istanze(lathe([[.001, -.02], [.030, .02], [.042, .06], [.036, .12], [.018, .20], [.001, .27]], 10), M.fiamma, fi, false); g.add(fiamme);
  const tavole = []; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) tavole.push(mat4(-3.5 + i * 7, F + .12, s * 4.4)); // dieci tavole [B 2Cr 4:8]
  let sd = 5; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, legna = [];
  for (let i = 0; i < 74; i++) { const s = i % 2, a = (s ? Math.PI / 2 : 0) + (rnd() - .5) * .5, liv = i < 34 ? 0 : i < 60 ? 1 : 2, r = 7.4 - liv * 1.5; legna.push(mat4(96.6 + (rnd() * 2 - 1) * r, 9.38 + liv * .46, (rnd() * 2 - 1) * r, a, .85 + rnd() * .35)); }
  for (const l of await Promise.all([sacro('altare', [mat4(96.6, 0, 0)]), sacro('ceppo', legna), sacro('carrello', car), sacro('cherubino', cherubini), sacro('candelabro', lampade.map(([x, z]) => mat4(x, F + .12, z, Math.PI / 2))), sacro('tavola', tavole), sacro('incenso', [mat4(-6, F + .12, 0, Math.PI / 2)]), sacro('arca', [mat4(-20, F + .12, 0)]), sacro('attrezzi', [mat4(116, 0, 9, 1.2), mat4(113.5, 0, -10, 2.2), mat4(86, 0, 18.5, -.6), mat4(78, 0, 53, .4), mat4(-46, 0, 46, 1.6)])])) g.add(...l);
  const conche = istanze(new THREE.CircleGeometry(1.78, 40).rotateX(-Math.PI / 2), M.acqua, car.map(m => m.clone().multiply(mat4(0, 3.95, 0)))); conche.castShadow = false; g.add(conche);
  const luci = new THREE.Group();
  for (const [x, z, i] of [[2, 0, 42], [15, 0, 42], [27, 0, 26], [-17, 0, 30]]) { const l = new THREE.PointLight(0xffd0a0, i, 22, 1.7); l.position.set(x, F + 7.5, z); luci.add(l); }
  g.add(luci);
  g.traverse(o => { if (o.isMesh) o.updateMatrixWorld(); });
  return {
    gruppo: g, luci, fiamme, lampade,
    spaccato(on) { sez.visible = on; taglio.constant = on ? 9.86 * C : 100; },
    atrio(alto) { a20.visible = !alto; a120.visible = alto; },
  };
}

/** Quota del suolo calpestabile nel tempio, in cubiti; null se fuori dal cortile interno. */
export function suoloTempio(x, z) {
  const { x0, x1, z0, z1 } = CORTILE, B = Y_GRANDE_CORTILE / C, r = (a, b, d, e) => x >= a && x <= b && z >= d && z <= e, L = THREE.MathUtils.mapLinear;
  if (r(-44, 49.6, -14.8, 14.8) || r(-44, 35.6, -24, 24)) return F + .12;
  if (r(49.6, 61, -3, 3)) return L(x, 49.6, 61, F, 0);
  if (r(-9.7, -5.7, 24, 32)) return L(z, 24, 32, F, 0);
  if (r(83.2, 110, -13.4, 13.4)) return 7.16;
  if (r(91, 102.2, 13.4, 51.5)) return L(z, 13.4, 51.5, 7.1, 0);
  if (r(90.7, 102.1, z0 - 14, z0 - 6.5)) return L(z, z0 - 14, z0 - 6.5, B, 0);
  if (r(90.7, 102.1, z1 + 6.5, z1 + 14)) return L(z, z1 + 6.5, z1 + 14, 0, B);
  if (r(x1 + 6.6, x1 + 14, -30, 30)) return L(x, x1 + 6.6, x1 + 14, 0, B);
  if (r(x0, x1, z0, z1) || r(90.7, 102.1, z0 - 6.5, z1 + 6.5) || r(x1, x1 + 6.6, -30, 30)) return 0;
  return null;
}
