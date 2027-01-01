// Pianta dei palazzi reali: misure e posizioni. La usano la costruzione, la luce degli interni, le persone e i luoghi.
import { CUBITO as C } from './geo.js';
import { TERRAZZE_Y as T } from './terreno.js';
export const PAV = .45; // pavimenti sopra la terrazza: tre gradini
const L = 100 * C, W = 50 * C;
export const FORESTA = { x0: 97 - L / 2, x1: 97 + L / 2, z0: 276 - W / 2, z1: 276 + W / 2, zm: 276, file: [268.1, 271.5, 280.5, 283.9], corte: [271.9, 280.1] };
export const TRONO = { x0: 76.5, x1: 107.5, z0: 194, z1: 217.5, xm: 92, porta: 206, seggio: 196.5 };
export const COLONNE = { x0: 92 - 15 * C, x1: 92 + 15 * C, z1: 217.5 + 50 * C };
export const SALOMONE = { x0: -9, x1: 13, z0: 172, z1: 236, tagli: [178.5, 195, 216], porta: 205, camera: 2, vasca: [2, 186.75, 3.1, 1.9] };
export const FARAONE = { x0: -14, x1: 2, z0: 239, z1: 265, tagli: [246.5, 257.5], porta: 252 };
export const DAVIDE = { x0: -11, x1: 6, z0: 507, z1: 532, taglio: 513.5, porta: 522 };
export const CANCELLI = { palazzo: { lato: 'e', u: 205, w: 2.1 }, davide: { lato: 'n', u: 14, w: 2 } }; // quella di Davide guarda a nord: a levante la collina cade di 15 metri
// Stanze chiuse: [x0, y0, z0, x1, y1, z1]; quanta luce del cielo vi si diffonde; vani da cui entra (centro, normale verso l'interno, mezza larghezza, area); lucerne
const st = (y, x0, x1, z0, z1, h) => [x0, y + PAV - .2, z0, x1, y + h, z1];
export const SALE = [
  { b: st(T.foresta, FORESTA.x0 + .85, FORESTA.x1 - .85, FORESTA.z0 + .85, 271.9, 5.0), cielo: .24, vani: [[97, T.foresta + 3, 271.9, 0, -1, 20, 14]], lumi: [[82, 269.8], [97, 269.8], [112, 269.8]].map(([x, z]) => [x, T.foresta + 2.6, z]) },
  { b: st(T.foresta, FORESTA.x0 + .85, FORESTA.x1 - .85, 280.1, FORESTA.z1 - .85, 5.0), cielo: .24, vani: [[97, T.foresta + 3, 280.1, 0, 1, 20, 14]], lumi: [[82, 282.2], [97, 282.2], [112, 282.2]].map(([x, z]) => [x, T.foresta + 2.6, z]) },
  { b: st(T.portici, TRONO.x0 + .85, TRONO.x1 - .85, TRONO.z0 + .85, TRONO.z1 - .85, 9), cielo: .21, vani: [[92, T.portici + 3, TRONO.z1, 0, -1, 1.4, 18], [TRONO.x1, T.portici + 2.4, TRONO.porta, -1, 0, .8, 9]], lumi: [[88.4, 199.8], [95.6, 199.8], [88.4, 207], [95.6, 207]].map(([x, z]) => [x, T.portici + 2.3, z]) },
  { b: st(T.palazzo, SALOMONE.x0 + .85, SALOMONE.x1 - .85, 195.85, 216.3, 8.9), cielo: .22, vani: [[SALOMONE.x1, T.palazzo + 2.8, 205, -1, 0, 1.2, 15], [2, T.palazzo + 2.5, 195, 0, 1, 1, 11]], lumi: [[-1.2, 200.7], [5.2, 200.7], [-1.2, 209.3], [5.2, 209.3]].map(([x, z]) => [x, T.palazzo + 2.2, z]) },
  { b: st(T.palazzo, SALOMONE.x0 + .85, 2, 216.3, SALOMONE.z1 - .85, 4.95), cielo: .23, vani: [[SALOMONE.x0, T.palazzo + 2.3, 226, 1, 0, 7, 3], [-3.5, T.palazzo + 2.3, 236, 0, -1, 3, 2.4]], lumi: [[-5.5, 233.6], [-1.9, 233.6]].map(([x, z]) => [x, T.palazzo + 2.0, z]) },
  { b: st(T.palazzo, 2, SALOMONE.x1 - .85, 216.3, SALOMONE.z1 - .85, 4.95), cielo: .24, vani: [[SALOMONE.x1, T.palazzo + 2.3, 226, -1, 0, 7, 3], [7, T.palazzo + 2.3, 236, 0, -1, 3, 2.4]], lumi: [[10.9, T.palazzo + 2.0, 232]] },
  { b: st(T.davide, DAVIDE.x0 + .85, DAVIDE.x1 - .85, 513.5, DAVIDE.z1 - .85, 7.4), cielo: .23, vani: [[DAVIDE.x1, T.davide + 2.5, 522, -1, 0, 1, 12]], lumi: [[-7, 519.7], [-7, 524.3]].map(([x, z]) => [x, T.davide + 2.2, z]) },
];
/** Chi vive e serve a palazzo: [modello, x, z, verso, quota della terrazza]. Guardie alle porte (1Re 14:27, 28), servitori e coppieri (10:5). */
const P = T.palazzo + PAV, R = T.portici + PAV, B = T.foresta + PAV, V = T.davide + PAV;
export const CORTE = [
  ['guardia', 25.8, 202.2, 1.57, T.palazzo + .1], ['guardia', 25.8, 207.8, 1.57, T.palazzo + .1], ['guardia', 15.4, 200.8, 1.57, P], ['guardia', 15.4, 209.2, 1.57, P], ['uomo_c', 4.6, 203, -1.2, P], ['donna_a', -3.6, 207.2, 1.9, P], ['uomo_a', 7.6, 212.4, -2.4, P], ['donna_c', 9.6, 224, -1.2, P], ['donna_b', -3, 182.2, .4, P], ['donna_c', -2.1, 182.9, -2.4, P],
  ['guardia', 89.5, 218.4, 0, R], ['guardia', 94.5, 218.4, 0, R], ['anziano', 89.9, 205.2, 2.6, R], ['uomo_c', 92.4, 204.8, 3.2, R], ['donna_a', 90.4, 207.4, 2.9, R], ['anziano', 84.8, 201, 1.3, R], ['uomo_a', 99.3, 202.6, -1.4, R], ['uomo_c', 89.2, 231, 2, R], ['anziano', 90.4, 230.6, -1.6, R], ['uomo_b', 79, 232, 1.4, T.portici + .1], ['guardia', 110, 202.9, 1.57, R], ['guardia', 110, 209.1, 1.57, R],
  ['guardia', 72.4, 272.6, -1.57, B], ['guardia', 72.4, 279.4, -1.57, B], ['uomo_a', 84.5, 273.6, .5, B], ['uomo_c', 101.6, 278.4, 2.6, B], ['anziano', 102.3, 277.2, -.6, B],
  ['guardia', 11.2, 496.6, 3.14], ['guardia', 8.4, 518.4, 1.57, V], ['guardia', 8.4, 525.6, 1.57, V], ['anziano', -1.2, 522.9, -1.57, V], ['donna_a', 2.6, 526, -2.6, V], ['donna_b', 18, 514, .6, T.davide + .1], ['bambino', 18.8, 514.8, -2.2, T.davide + .1],
];
