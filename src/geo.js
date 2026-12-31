// Riferimenti geografici condivisi fra lo script del terreno e la scena.
// Assi: x = est, z = sud, y = alto, in metri. L'origine è il centro della casa,
// ancorato alla Cupola della Roccia (sito probabile secondo WOL, voce "Gerusalemme").
export const CUBITO = 0.445;            // m, valore adottato da WOL, voce "Tempio"
export const LAT0 = 31.7780, LON0 = 35.2354;
export const QUOTA0 = 744;              // m s.l.m. del cortile interno (y = 0)
export const Y_GRANDE_CORTILE = -1.6;

// Cartina WOL "Gerusalemme, sotto i regni di Davide e Salomone" (1200x2407 px) -> metri.
// Verticale 0,5 m/px; orizzontale 0,39 m/px, tarato sulla posizione reale di Ghihon.
export const KX = 0.39, KZ = 0.5;
export const daCartina = (px, py) => [(px - 532) * KX, (py - 419) * KZ];

export const GRANDE_CORTILE = { x0: -52, x1: 154, z0: -81.5, z1: 144 };
export const SCALINATA = { x0: 48, x1: 60, z0: 144, z1: 292 };
export const SCALA_EST = { x0: 158, x1: 178, z0: -6, z1: 6 }; // dalla porta est del grande cortile verso la Porta dell'Ispezione

// Piattaforme spianate per gli edifici: [x0, x1, z0, z1]
export const TERRAZZE = {
  palazzo: [-16, 24, 148, 280],
  portici: [72, 112, 190, 250],
  foresta: [72, 122, 256, 296],
  davide: [-20, 26, 499, 558],
};

// Mura esterne (px cartina), in senso orario da nord-ovest
export const MURA_PX = [
  [400, 98], [470, 78], [550, 72], [640, 80], [755, 112], [860, 160], [950, 232], [1005, 305], [1026, 365],
  [1035, 440], [1047, 515], [1052, 625], [1050, 737], [1040, 860], [1016, 965], [977, 1030], [880, 1115],
  [820, 1175], [728, 1292], [687, 1357], [705, 1392], [708, 1465], [692, 1505], [653, 1595], [638, 1640],
  [617, 1757], [573, 1870], [495, 2015], [470, 2027], [412, 1985], [380, 1870], [360, 1745], [352, 1680],
  [377, 1595], [425, 1500], [510, 1345], [545, 1283], [549, 1245], [507, 1085], [474, 935], [370, 710],
  [330, 595], [295, 440], [274, 310], [290, 205], [335, 140],
];
// Muro nord della Città di Davide
export const MURO_INTERNO_PX = [[545, 1283], [614, 1317], [660, 1337], [687, 1357]];
