import * as THREE from 'three';
import { finestre } from './notte.js';
import { invecchia, telo, fuoriSale, RUMORE, RUMORE3 } from './invecchia.js';

import { texturaViva, sdoppia } from './flusso.js';

const cache = {}, METALLI = new Set(['rame', 'oro', 'oro_intagliato']);
// Lato in metri di ogni texture Patina (tile_size delle ricette in tools/patina)
export const LATO = { pietra_tempio: 5, lastricato: 6, muro_casa: 6, rame: 1.2, oro: 1.5, oro_intagliato: 4.45, cedro: 2, casa: 4, mura: 8, massi: 8, intonaco: 4, terra: 5, coccio: .6, vimini: .3, tela: .2, ramo: .5, argilla: 1, basalto: .5, paglia: .8, pane: .4, greto: 2, roccia: 4, acciottolato: 3, avorio: .6, cedro_riquadri: 1.2, tappeto: 1.6 };

export function texture(nome) {
  if (cache[nome]) return cache[nome];
  const t = k => texturaViva(`texture/${nome}_${k}`, { srgb: k === 'col' });
  return (cache[nome] = { map: t('col'), normalMap: t('nor'), arm: t('arm') });
}

export function pbr(nome, extra = {}) {
  const { map, normalMap, arm } = texture(nome);
  return invecchia(new THREE.MeshStandardMaterial({ map, normalMap, aoMap: arm, roughnessMap: arm, roughness: 1, metalness: METALLI.has(nome) ? 1 : 0, name: nome, ...extra }));
}

const oro = 0.72; // l'oro riflette soprattutto altro oro: l'ambiente interno è una mappa a parte
const patina = (n, extra = {}) => { const { map, normalMap, arm } = texture(n); return new THREE.MeshStandardMaterial({ map, normalMap, aoMap: arm, roughnessMap: arm, name: n, ...extra }); };
export const M = {
  pietra: pbr('pietra_tempio', { color: 0xfff0d9 }),
  lastre: pbr('lastricato', { color: 0xf2e4cd }),
  rame: pbr('rame', { color: new THREE.Color(.74, 1.12, 1.18) }),
  oro: pbr('oro', { envMapIntensity: oro }),
  intaglio: pbr('oro_intagliato', { envMapIntensity: oro }),
  cedro: pbr('cedro'),
  casa: pbr('casa', { color: 0xffeeda, normalScale: new THREE.Vector2(.8, .8) }),
  mura: pbr('mura', { color: new THREE.Color(1.85, 1.64, 1.44) }), massi: pbr('massi', { color: new THREE.Color(1.95, 1.72, 1.50) }), cantone: pbr('pietra_tempio', { color: 0xe3d2b4 }), // calcare chiaro e caldo; spigoli squadrati dello stesso calcare
  intonaco: pbr('intonaco'),
  tetto: pbr('intonaco', { color: 0xd9c6a4 }),
  selciato: pbr('lastricato', { color: 0xd9c39c, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }),
  battuto: pbr('casa', { color: 0xcdb68e, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }),
  paglia: patina('paglia'),
  telo: patina('tela', { side: THREE.DoubleSide, color: new THREE.Color(1.5, 1.5, 1.5) }),
  corteccia: patina('ramo', { color: new THREE.Color(.95, .86, .74), normalScale: new THREE.Vector2(1.8, 1.8) }),
  scorza: (() => { const m = patina('ramo', { vertexColors: true, color: new THREE.Color(.92, .86, .78), normalScale: new THREE.Vector2(1.1, 1.1) }); for (const k of ['map', 'normalMap', 'aoMap']) { m[k] = sdoppia(m[k]); m[k].repeat.set(.55, .16); } m.roughnessMap = m.aoMap; return m; })(), // tronchi: la stessa trama più larga e allungata
  vaso: patina('coccio'),
  sassi: pbr('roccia', { color: 0xeae0ce }), ciottoli: pbr('casa', { color: 0xf2ece0 }), greto: pbr('greto'), roccia: pbr('roccia', { color: 0xfff2dc, normalScale: new THREE.Vector2(1.5, 1.5) }),
  muroCasa: pbr('muro_casa', { vertexColors: true, color: 0xfff1de }), pietrame: pbr('casa', { vertexColors: true, color: 0xe2cca4 }), tettoCasa: pbr('intonaco', { vertexColors: true, color: 0xd9c6a4 }),
  rupe: pbr('roccia', { vertexColors: true, color: 0xfff2dc, normalScale: new THREE.Vector2(1.3, 1.3) }), massiV: pbr('massi', { vertexColors: true, color: new THREE.Color(2.0, 1.78, 1.55) }), portone: pbr('cedro', { color: 0xb09a84 }), // battenti delle porte, al sole e alla pioggia
  trave: patina('ramo', { vertexColors: true, color: new THREE.Color(1.25, 1.08, .9), normalScale: new THREE.Vector2(1.4, 1.4) }), frasche: patina('paglia', { vertexColors: true, side: THREE.DoubleSide, color: new THREE.Color(1.15, 1.1, .95) }),
  buio: new THREE.MeshStandardMaterial({ color: 0x17120d, roughness: 1 }),
  buioCasa: finestre(new THREE.MeshStandardMaterial({ color: 0x17120d, roughness: 1 }), true), buioR: finestre(new THREE.MeshStandardMaterial({ color: 0x17120d, roughness: 1 }), false), // la sera vi si accendono le lucerne
  acqua: new THREE.MeshPhysicalMaterial({ color: 0x24484d, roughness: .04, metalness: 0, clearcoat: 1 }),
  sezione: new THREE.MeshStandardMaterial({ color: 0x9c4a35, roughness: .95 }),
  cortina: new THREE.MeshStandardMaterial({ color: 0x3b2f86, roughness: .85, side: THREE.DoubleSide }),
  pane: patina('pane'),
  brace: new THREE.MeshStandardMaterial({ color: 0x1a0d07, emissive: 0xff5a14, emissiveIntensity: 2.4, roughness: 1 }),
  fiamma: new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.6, 1.5) }),
  tenda: patina('tela', { side: THREE.DoubleSide }),
  oroR: pbr('oro'), riquadri: pbr('cedro_riquadri'), avorio: patina('avorio'), tappeto: patina('tappeto', { side: THREE.DoubleSide }), // reggia: pannelli di cedro, avorio intagliato, tessuti di lana
};
telo(M.telo, .3); telo(M.tenda, .35); telo(M.frasche, .18, .3);
// Copie per l'edificio: solo queste vengono tagliate dallo spaccato
// Braci: cenere e carbone con fessure incandescenti
M.brace.onBeforeCompile = s => { s.uniforms.rumore3 = RUMORE3; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPm;').replace('#include <project_vertex>', '#include <project_vertex>\nvPm = ( modelMatrix * vec4( transformed, 1. ) ).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPm;' + RUMORE).replace('#include <emissivemap_fragment>', `float a = N3( vPm * 5. ) * .6 + N3( vPm * 13. ) * .4, b = abs( N3( vPm * 8. + 40. ) - .5 ) * 2.; float f = smoothstep( .28, .0, b ) * smoothstep( .35, .7, a );
    diffuseColor.rgb = mix( vec3( .02, .017, .015 ), vec3( .30, .28, .26 ), smoothstep( .5, .75, N3( vPm * 21. ) * .5 + a * .5 ) );
    totalEmissiveRadiance = vec3( 1., .33, .03 ) * ( f * 3.2 + .25 * smoothstep( .45, .8, a ) );`); };
for (const k of ['mura', 'massi', 'massiV', 'rupe', 'muroCasa', 'pietrame', 'tettoCasa', 'trave', 'frasche', 'buioCasa', 'scorza', 'greto', 'roccia']) fuoriSale(M[k]);
export const taglio = new THREE.Plane(new THREE.Vector3(0, 0, -1), 100);
for (const k of ['pietra', 'oro', 'intaglio', 'cedro']) {
  const m = invecchia(M[k].clone()); m.clippingPlanes = [taglio]; m.clipShadows = true; m.side = THREE.DoubleSide; M[k + 'C'] = m;
}
