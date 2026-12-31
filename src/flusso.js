// Flusso delle texture: all'avvio arriva solo la versione da 128 px; quella piena si scarica la prima volta che il materiale entra in scena.
// KTX2/Basis: restano compresse anche nella memoria video (BC7, ASTC o ETC2 secondo la scheda).
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
export const ktx = new KTX2Loader().setTranscoderPath(`${import.meta.env.BASE_URL}basis/`).setWorkerLimit(4), tutte = [], attesa = []; let attivo = false, aperto = false, corso = 0, avvisa = () => {}, ridotte = false;
const metti = (t, s) => { for (const x of [t, ...t.userData.figlie]) { x.dispose(); let l = s.mipmaps; if (ridotte && l.length > 9) l = l.slice(1); x.mipmaps = l; x.image = { width: l[0].width, height: l[0].height }; x.format = s.format; x.type = s.type; x.minFilter = s.minFilter; x.magFilter = s.magFilter; x.needsUpdate = true; } };
const leggi = async (t, suff) => { const s = await ktx.loadAsync(`${import.meta.env.BASE_URL}${t.userData.file}${suff}.ktx2`); metti(t, s); };
/** Texture che si riempie da sola; le copie (stessa immagine, altra ripetizione) si fanno con sdoppia(). */
export function texturaViva(file, { srgb = false, ripeti = true, aniso = 8 } = {}) {
  const t = new THREE.CompressedTexture([], 1, 1); t.userData = { file, figlie: [], piena: false }; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (ripeti) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.flipY = false; t.generateMipmaps = false;
  t.userData.pronta = new Promise(r => { t.userData.via = () => leggi(t, '_lo').then(r); }); tutte.push(t); if (attivo) t.userData.via(); return t;
}
export function sdoppia(t) { const c = new THREE.CompressedTexture([], 1, 1); for (const k of ['colorSpace', 'wrapS', 'wrapT', 'anisotropy', 'flipY', 'generateMipmaps']) c[k] = t[k]; c.userData = { madre: t }; t.userData.figlie.push(c); return c; }
export function avviaFlusso(renderer, { suCambio, leggero }) { ktx.detectSupport(renderer); attivo = true; avvisa = suCambio; ridotte = leggero; for (const t of tutte) t.userData.via(); }
export const bozzePronte = () => Promise.all(tutte.map(t => t.userData.pronta));
const gira = () => { while (corso < 3 && attesa.length) { const t = attesa.shift(); corso++; leggi(t, '').then(() => avvisa()).catch(e => console.warn('texture', t.userData.file, e.message)).finally(() => { corso--; gira(); }); } };
const chiedi = t => { t = t.userData.madre ?? t; if (t.userData.piena || !t.userData.file) return; t.userData.piena = true; attesa.push(t); gira(); };
/** Aggancia ai materiali la richiesta della versione piena, al primo disegno vero. */
export function collegaFlusso(radice, camera) { const visti = new Set(); radice.traverse(o => { for (const m of [o.material].flat()) if (m && !visti.has(m)) { visti.add(m); const l = [...new Set([m.map, m.normalMap, m.aoMap, m.roughnessMap, ...(m.userData.altre ?? [])])].filter(t => t?.userData && (t.userData.file || t.userData.madre)); if (l.length) m.onBeforeRender = (r, s, c) => { if (!aperto || c !== camera) return; l.forEach(chiedi); delete m.onBeforeRender; }; } }); }
export const apriFlusso = () => { aperto = true; };
export const statoFlusso = () => ({ piene: tutte.filter(t => t.userData.piena).length, tutte: tutte.length, attesa: attesa.length + corso });
