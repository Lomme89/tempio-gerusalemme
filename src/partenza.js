// Scelta del punto da cui partire a piedi: si tocca la scena, la pianta o il nome di un luogo; un segnale mostra dove si comincia.
import * as THREE from 'three';
import { inAcqua } from './pianta.js';
const $ = s => document.querySelector(s), LONTANO = 1500, PASSO = .6, FUGA = 14;

/** Un punto libero vicino a (x, z) da cui ci si può allontanare: mai chiusi dentro una casa o dentro l'acqua. */
export function puntoLibero(cam, x, z) {
  const visti = new Set(), k = (i, j) => i * 100003 + j, ok = (a, b) => cam.libero(a, b) && !inAcqua(a, b, .1);
  const esce = (x0, z0) => { // allagamento a maglie di 60 cm
    const i0 = Math.round(x0 / PASSO), j0 = Math.round(z0 / PASSO); if (visti.has(k(i0, j0))) return false; visti.add(k(i0, j0)); const f = [[i0, j0]]; let n = 0;
    while (f.length && n++ < 1500) { const [i, j] = f.pop(); if (Math.hypot(i - i0, j - j0) * PASSO > FUGA) return true;
      const giri = [[1, 0], [0, 1], [-1, 0], [0, -1]].sort((p, q) => Math.hypot(i + q[0] - i0, j + q[1] - j0) - Math.hypot(i + p[0] - i0, j + p[1] - j0)).reverse(); // in cima alla pila chi si allontana di più
      for (const [a, b] of giri) { const I = i + a, J = j + b, c = k(I, J); if (visti.has(c)) continue; visti.add(c); if (ok(I * PASSO, J * PASSO) && cam.passabile(i * PASSO, j * PASSO, I * PASSO, J * PASSO)) f.push([I, J]); } }
    return false; };
  for (let r = 0; r < 26; r += .7) for (let a = 0; a < 6.28; a += r ? Math.max(.25, .8 / r) : 7) { const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (ok(X, Z) && esce(X, Z)) return [X, Z]; }
  return null;
}

/** Se davanti c'è un muro, la direzione libera più vicina a quella voluta. */
export function giroLibero(cam, x, z, giro, basta = 7) {
  const vista = g => { let d = .5; while (d < 9 && cam.libero(x - Math.sin(g) * d, z - Math.cos(g) * d)) d += .5; return d; }; let m = giro, dm = vista(giro);
  for (let i = 1; i <= 8 && dm < basta; i++) for (const v of [i, -i]) { const g = giro + v * Math.PI / 8, d = vista(g); if (d > dm + 1) { dm = d; m = g; } } return m;
}

/** a: { scena, camera, tela, resa, renderer, terra, camminata, nome(x, z), prepara(), parti(x, z, giro), vola(pos, mira), iniziale: [x, z, giro], sveglia() } */
export function creaPartenza(a) {
  const barra = $('#partenza'), testo = $('#partenza-testo'), g = new THREE.Group(), rosso = new THREE.MeshBasicMaterial({ color: new THREE.Color(.62, .012, .045) }), bianco = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.55, 1.45) });
  const anello = new THREE.Mesh(new THREE.RingGeometry(.55, .8, 40).rotateX(-Math.PI / 2), rosso), orlo = new THREE.Mesh(new THREE.RingGeometry(.8, .9, 40).rotateX(-Math.PI / 2), bianco), spillo = new THREE.MeshBasicMaterial({ color: rosso.color, transparent: true, depthTest: false, depthWrite: false }), punta = new THREE.Mesh(new THREE.ConeGeometry(.42, 1.1, 24).rotateX(Math.PI).translate(0, 1.2, 0), spillo), testa = new THREE.Mesh(new THREE.SphereGeometry(.42, 24, 16).translate(0, 1.75, 0), spillo); punta.renderOrder = testa.renderOrder = 20; // lo spillo si vede anche dietro gli edifici
 
  const freccia = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[-.3, .95], [0, 1.5], [.3, .95]].map(p => new THREE.Vector2(...p)))).rotateX(-Math.PI / 2), rosso); g.add(anello, orlo, punta, testa, freccia); g.visible = false; g.name = 'partenza'; a.scena.add(g);
  const s = { attiva: false, punto: null }, px = new Float32Array(4), dir = new THREE.Vector3(), q = new THREE.Vector3();
  const avviso = t => { testo.replaceChildren(t); };
  function metti(x, z, giro, libera = false) { const p = puntoLibero(a.camminata, x, z); if (!p) { avviso('Qui non si può camminare. Tocca un altro punto.'); return false; }
    giro = giroLibero(a.camminata, ...p, giro, libera ? 7 : 4); // verso un luogo scelto ci si gira solo se il muro è proprio davanti
    s.punto = [p[0], p[1], giro]; const y = a.terra(...p); g.position.set(p[0], y + .06, p[1]); const n = q.set(a.terra(p[0] - .4, p[1]) - a.terra(p[0] + .4, p[1]), .8, a.terra(p[0], p[1] - .4) - a.terra(p[0], p[1] + .4)).normalize(); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giro)); g.visible = true;
    const nome = a.nome(...p); testo.replaceChildren('Partenza: ', Object.assign(document.createElement('b'), { textContent: nome || 'punto scelto' })); a.sveglia(); return true; }
  /** Il punto del mondo sotto il dito: si legge la profondità dell'ultimo fotogramma. */
  function sotto(cx, cy) { const b = a.tela.getBoundingClientRect(), u = (cx - b.left) / b.width, v = 1 - (cy - b.top) / b.height, t = a.resa.h[0]; a.renderer.readRenderTargetPixels(t, Math.min(t.width - 1, Math.floor(u * t.width)), Math.min(t.height - 1, Math.floor(v * t.height)), 1, 1, px); const z = px[3];
    if (!(z > 0 && z < LONTANO)) return null; dir.set(u * 2 - 1, v * 2 - 1, .5).unproject(a.camera).sub(a.camera.position).normalize(); a.camera.getWorldDirection(q); return a.camera.position.clone().addScaledVector(dir, z / dir.dot(q)); }
  const verso = () => { a.camera.getWorldDirection(dir); return Math.atan2(-dir.x, -dir.z); };
  let giu = null, dita = 0;
  a.tela.addEventListener('pointerdown', e => { dita++; giu = s.attiva && dita === 1 && e.button === 0 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; });
  addEventListener('pointercancel', () => { dita = 0; giu = null; });
  addEventListener('pointerup', e => { dita = Math.max(0, dita - 1); const g0 = giu; giu = null; if (!s.attiva || !g0 || Math.hypot(e.clientX - g0.x, e.clientY - g0.y) > 9 || performance.now() - g0.t > 500) return; const p = sotto(e.clientX, e.clientY); if (p) metti(p.x, p.z, verso(), true); else avviso('Troppo lontano. Tocca un punto a terra più vicino.'); });
  addEventListener('keydown', e => { if (!s.attiva) return; if (e.key === 'Escape') { s.chiudi(); e.stopImmediatePropagation(); } else if (e.key === 'Enter' && !/^(BUTTON|INPUT|A)$/.test(e.target.tagName)) $('#parti').click(); }, true);
  s.apri = (punto = a.iniziale) => { a.prepara(); s.attiva = true; document.body.classList.add('scegli'); barra.hidden = false; metti(...punto); };
  s.chiudi = () => { s.attiva = false; g.visible = false; document.body.classList.remove('scegli'); barra.hidden = true; a.sveglia(); };
  /** Vola alle spalle del segnale, guardando dove guarderà chi parte. */
  const mostra = () => { const [X, Z, giro] = s.punto, y = a.terra(X, Z); dir.set(Math.sin(giro), 0, Math.cos(giro)); a.vola(new THREE.Vector3(X, y + 15, Z).addScaledVector(dir, 19), new THREE.Vector3(X, y + 1, Z).addScaledVector(dir, -3)); };
  /** Dalla pianta o dal nome di un luogo. */
  s.scegli = (x, z, giro) => { if (Math.hypot(x, z) < LONTANO && metti(x, z, giro ?? verso(), giro === undefined)) mostra(); };
  s.passo = () => { if (g.visible) { const k = THREE.MathUtils.clamp(a.camera.position.distanceTo(g.position) * .028, .6, 14); if (Math.abs(g.scale.x - k) > .01 * k) g.scale.setScalar(k); } };
  $('#parti').onclick = () => { const p = s.punto; s.chiudi(); if (p) a.parti(...p); }; $('#annulla-partenza').onclick = () => s.chiudi();
  return s;
}
