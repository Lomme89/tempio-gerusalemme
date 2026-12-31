// Caricatore unico dei modelli: decodifica meshopt fuori dal filo principale, un file si scarica una volta sola.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const glb = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); MeshoptDecoder.useWorkers?.(4);
const anticipi = new Map(), prendi = n => glb.loadAsync(`${import.meta.env.BASE_URL}modelli/${n}.glb`);
/** Comincia a scaricare e decodificare prima che qualcuno chieda: chi arriva dopo trova pronto. */
export const anticipa = l => { for (const n of l) if (!anticipi.has(n)) { const p = prendi(n); p.catch(() => {}); anticipi.set(n, p); } };
export const carica = n => { const p = anticipi.get(n); anticipi.delete(n); return p ?? prendi(n); };
