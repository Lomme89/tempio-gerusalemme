// A piedi: visuale in prima persona. Mouse agganciato (FPS), andatura umana: inerzia, passo legato ai metri percorsi, collisioni.
import * as THREE from 'three';
const OCCHI = 1.66, RAGGIO = .32, PETTO = .6, CELLA = 4, CAMMINO = 1.55, CORSA = 4.4;
const smorza = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);

/** Muri della città: ogni triangolo tagliato a 60 cm dal suolo dà un segmento in pianta. */
export function creaMuri(radice, suolo, { salta = () => false, tronchi = null } = {}) {
  const griglia = new Map(), ch = (i, j) => i * 73856093 ^ j * 19349663; let n = 0;
  const metti = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az); if (L < .04) return; n++; const s = [ax, az, bx, bz], passi = Math.ceil(L / (CELLA * .5)); let u = null; for (let k = 0; k <= passi; k++) { const c = ch(Math.floor((ax + (bx - ax) * k / passi) / CELLA), Math.floor((az + (bz - az) * k / passi) / CELLA)); if (c === u) continue; u = c; (griglia.get(c) ?? griglia.set(c, []).get(c)).push(s); } };
  const taglia = (P, ind, alt, fn) => { const c = ind ? ind.count : P.length / 3; for (let t = 0; t < c; t += 3) { const q = []; for (let k = 0; k < 3; k++) { const a = ind ? ind.getX(t + k) : t + k, b = ind ? ind.getX(t + (k + 1) % 3) : t + (k + 1) % 3, ha = alt[a], hb = alt[b]; if (ha < 0 !== hb < 0) { const f = ha / (ha - hb); q.push(P[a * 3] + (P[b * 3] - P[a * 3]) * f, P[a * 3 + 2] + (P[b * 3 + 2] - P[a * 3 + 2]) * f); } } if (q.length === 4) fn(...q); } };
  radice.updateMatrixWorld(true); const m = new THREE.Matrix4(), v = new THREE.Vector3();
  const visita = o => {
    if (salta(o) || o.userData.salta) return;
    if (o.isMesh) {
      const p = o.geometry.attributes.position, N = p.count, ind = o.geometry.index, P = new Float32Array(N * 3), alt = new Float32Array(N);
      if (o.isInstancedMesh) { // un taglio per altezza, riusato da tutte le copie
        for (let i = 0; i < N; i++) { P[i * 3] = p.getX(i); P[i * 3 + 1] = p.getY(i); P[i * 3 + 2] = p.getZ(i); } const memo = new Map();
        const tutte = o.userData.matrici, copie = tutte?.length ?? o.count; for (let k = 0; k < copie; k++) { if (tutte) m.copy(tutte[k]); else o.getMatrixAt(k, m); m.premultiply(o.matrixWorld); const e = m.elements, sy = Math.hypot(e[4], e[5], e[6]) || 1, h = Math.round((suolo(e[12], e[14]) + PETTO - e[13]) / sy * 5) / 5; let s = memo.get(h);
          if (!s) { s = []; for (let i = 0; i < N; i++) alt[i] = P[i * 3 + 1] - h - 1e-4; taglia(P, ind, alt, (...q) => s.push(q)); memo.set(h, s); }
          for (const [a, b, c, d] of s) metti(e[0] * a + e[8] * b + e[12], e[2] * a + e[10] * b + e[14], e[0] * c + e[8] * d + e[12], e[2] * c + e[10] * d + e[14]); }
      } else { for (let i = 0; i < N; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; alt[i] = v.y - suolo(v.x, v.z) - PETTO; } taglia(P, ind, alt, metti); }
    }
    o.children.forEach(visita);
  };
  visita(radice);
  for (const [x, z, r] of tronchi ?? []) { metti(x - r, z, x, z - r); metti(x, z - r, x + r, z); metti(x + r, z, x, z + r); metti(x, z + r, x - r, z); }
  return { n, vicini(x, z, f) { const a = Math.floor(x / CELLA), b = Math.floor(z / CELLA); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of griglia.get(ch(a + i, b + j)) ?? []) f(s); } };
}

export class Camminata {
  /** ambiente: { suolo(x, z), blocchi: [x0, x1, z0, z1] in metri, muri: () => muri, gente: () => [{x, z}] } */
  constructor(camera, tela, ambiente, esci) {
    Object.assign(this, { camera, tela, amb: ambiente, esci, attiva: false, pausa: false, giro: 0, su: 0, giroV: 0, suV: 0, vx: 0, vz: 0, fase: 0, ampiezza: 0, corsa: 0, y: 0, vy: 0, molla: 0, vMolla: 0, x: 0, z: 0 });
    this.tasti = new Set(); this.calmo = matchMedia('(prefers-reduced-motion: reduce)').matches; this.tocco = null; this.leva = [0, 0];
    this.pannello = document.querySelector('#pausa'); this.guida = document.querySelector('#aiuto');
    document.querySelector('#riprendi').onclick = () => this.aggancia(); document.querySelector('#esci-piedi').onclick = document.querySelector('#esci-tocco').onclick = () => esci();
    document.addEventListener('pointerlockchange', () => { if (!this.attiva) return; if (document.pointerLockElement === tela) this.sospendi(false); else this.sospendi(true); });
    addEventListener('keydown', e => { if (!this.attiva) return; if (e.code === 'Escape') { if (this.pausa) esci(); else if (!document.pointerLockElement) this.sospendi(true); return; } if (this.pausa) return; if (/^(Arrow|Key[WASD]|Space)/.test(e.code)) e.preventDefault(); this.tasti.add(e.code); });
    addEventListener('keyup', e => this.tasti.delete(e.code)); addEventListener('blur', () => this.tasti.clear());
    tela.addEventListener('pointerdown', e => { if (!this.attiva) return; if (e.pointerType !== 'touch') { if (!document.pointerLockElement) this.aggancia(); return; } tela.setPointerCapture(e.pointerId); if (e.clientX < innerWidth * .42 && !this.tocco) this.tocco = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    tela.addEventListener('pointermove', e => { if (!this.attiva || this.pausa) return; if (this.tocco?.id === e.pointerId) { const dx = (e.clientX - this.tocco.x) / 60, dy = (e.clientY - this.tocco.y) / 60, l = Math.max(1, Math.hypot(dx, dy)); this.leva = [dx / l, -dy / l]; return; } if (document.pointerLockElement === tela || e.buttons) this.guarda(e.movementX, e.movementY, e.pointerType === 'touch' ? .0052 : .0021); });
    for (const t of ['pointerup', 'pointercancel']) tela.addEventListener(t, e => { if (this.tocco?.id === e.pointerId) { this.tocco = null; this.leva = [0, 0]; } });
  }
  guarda(dx, dy, k) { if (Math.abs(dx) > 400 || Math.abs(dy) > 400) return; this.giroV -= dx * k; this.suV = THREE.MathUtils.clamp(this.suV - dy * k, -1.45, 1.45); } // oltre 400 px è un salto del browser
  async aggancia() { this.sospendi(false); if (matchMedia('(pointer: coarse)').matches) return; try { await this.tela.requestPointerLock(); } catch { /* senza aggancio si guarda trascinando */ } }
  sospendi(si) { this.pausa = si; this.pannello.hidden = !si; this.tasti.clear(); if (si) document.querySelector('#riprendi').focus(); }
  entra(x, z, giro) {
    [x, z] = this.posto(x, z); Object.assign(this, { attiva: true, x, z, giro, giroV: giro, su: 0, suV: 0, vx: 0, vz: 0, fase: 0, ampiezza: 0, corsa: 0, y: this.amb.suolo(x, z), vy: 0, molla: 0, vMolla: 0 });
    this.guida.hidden = false; this.guida.classList.remove('via'); clearTimeout(this.t); this.t = setTimeout(() => this.guida.classList.add('via'), 7000); this.aggancia(); this.posa();
  }
  lascia() { this.attiva = false; this.pausa = false; this.pannello.hidden = this.guida.hidden = true; clearTimeout(this.t); this.tasti.clear(); if (document.pointerLockElement) document.exitPointerLock(); }
  /** Il punto libero più vicino. */
  posto(x, z) { for (let r = 0; r < 30; r += .7) for (let a = 0; a < 6.28; a += r ? Math.max(.25, .8 / r) : 7) { const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (this.libero(X, Z)) return [X, Z]; } return [x, z]; }
  dentro(x, z) { return this.amb.blocchi.some(([a, b, c, d]) => x > a - RAGGIO && x < b + RAGGIO && z > c - RAGGIO && z < d + RAGGIO); }
  libero(x, z) { if (this.dentro(x, z)) return false; const [a, b] = this.spingi(x, z); return Math.hypot(a - x, b - z) < .02; }
  /** Allontana il corpo da muri e persone: ne risulta uno scivolamento lungo la parete. */
  spingi(x, z) {
    for (let g = 0; g < 3; g++) { let mosso = false;
      this.amb.muri().vicini(x, z, ([ax, az, bx, bz]) => { const ux = bx - ax, uz = bz - az, t = THREE.MathUtils.clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz), 0, 1), dx = x - ax - ux * t, dz = z - az - uz * t, d = Math.hypot(dx, dz); if (d < RAGGIO && d > 1e-5) { x += dx / d * (RAGGIO - d); z += dz / d * (RAGGIO - d); mosso = true; } });
      for (const p of this.amb.gente()) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), R = RAGGIO + .26; if (d < R && d > 1e-5) { x += dx / d * (R - d); z += dz / d * (R - d); mosso = true; } }
      for (const p of this.amb.cose()) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), R = RAGGIO * .8 + p.raggio; if (d < R && d > 1e-5 && Math.abs(p.y - this.y) < 1.2) { x += dx / d * (R - d); z += dz / d * (R - d); mosso = true; } }
      if (!mosso) break; }
    return [x, z];
  }
  passabile(x, z, X, Z) { const d = Math.hypot(X - x, Z - z); if (d < 1e-6) return true; const k = .3 / d, y = this.amb.suolo(x, z); return Math.abs(this.amb.suolo(x + (X - x) * k, z + (Z - z) * k) - y) < .55 && Math.abs(this.amb.suolo(X, Z) - y) < .55; }
  passo(dt) {
    const T = this.tasti, k = (...c) => c.some(x => T.has(x)) ? 1 : 0, { suolo } = this.amb;
    let av = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') + this.leva[1], la = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + this.leva[0]; const l = Math.hypot(av, la); if (l > 1) { av /= l; la /= l; }
    this.giro = smorza(this.giro, this.giroV, 38, dt); this.su = smorza(this.su, this.suV, 38, dt);
    // Velocità voluta: più lenti di lato e all'indietro, in salita e sulle scale
    const corre = k('ShiftLeft', 'ShiftRight') && av > .3, s = Math.sin(this.giro), c = Math.cos(this.giro), dx = -s * av + c * la, dz = -c * av - s * la; let V = corre ? CORSA : CAMMINO; if (av < 0) V *= .68; else if (la && !av) V *= .82;
    if (l) { const m = Math.hypot(dx, dz) || 1, pend = (suolo(this.x + dx / m * .7, this.z + dz / m * .7) - suolo(this.x, this.z)) / .7; V /= 1 + 1.7 * Math.min(1, Math.max(0, pend)) + .5 * Math.min(1, Math.max(0, -pend)); }
    const acc = l ? (corre ? 4.2 : 6.5) : 8; this.vx = smorza(this.vx, dx * V, acc, dt); this.vz = smorza(this.vz, dz * V, acc, dt); if (!l && Math.hypot(this.vx, this.vz) < .015) this.vx = this.vz = 0;
    // Spostamento a tratti brevi, con scivolamento sui muri
    const x0 = this.x, z0 = this.z, n = Math.max(1, Math.ceil(Math.hypot(this.vx, this.vz) * dt / .12));
    if (this.vx || this.vz) for (let i = 0; i < n; i++) { const mx = this.vx * dt / n, mz = this.vz * dt / n, bloccato = this.dentro(this.x, this.z), va = (X, Z) => (bloccato || !this.dentro(X, Z)) && this.passabile(this.x, this.z, X, Z); let X = this.x, Z = this.z; if (va(X + mx, Z + mz)) { X += mx; Z += mz; } else if (va(X + mx, Z)) X += mx; else if (va(X, Z + mz)) Z += mz; const [a, b] = this.spingi(X, Z); if (!this.dentro(a, b) || bloccato) { this.x = a; this.z = b; } }
    const v = dt ? Math.hypot(this.x - x0, this.z - z0) / dt : 0; if (v < Math.hypot(this.vx, this.vz) * .5 && dt) { this.vx = smorza(this.vx, (this.x - x0) / dt, 12, dt); this.vz = smorza(this.vz, (this.z - z0) / dt, 12, dt); }
    // Andatura: un passo ogni 72 cm camminando, 1,35 m correndo; il corpo scende quando il piede appoggia
    this.corsa = smorza(this.corsa, THREE.MathUtils.clamp((v - 1.8) / 2, 0, 1), 5, dt); this.ampiezza = smorza(this.ampiezza, Math.min(1, v / 1.2), v > .1 ? 7 : 5, dt); if (this.ampiezza < .002) { this.ampiezza = 0; if (!v) this.fase = 0; }
    const prima = Math.floor(this.fase); this.fase += v * dt / (.72 + .63 * this.corsa); if (Math.floor(this.fase) > prima && this.ampiezza > .3) this.vMolla -= .07 + .16 * this.corsa;
    this.vMolla += (-this.molla * 190 - this.vMolla * 19) * dt; this.molla += this.vMolla * dt; if (Math.abs(this.molla) + Math.abs(this.vMolla) < 1e-4) this.molla = this.vMolla = 0;
    // Quota: gambe che ammortizzano dislivelli e gradini
    const y = suolo(this.x, this.z); this.vy += ((y - this.y) * 150 - this.vy * 24.5) * dt; this.y += this.vy * dt; if (Math.abs(y - this.y) < 2e-4 && Math.abs(this.vy) < 1e-3) { this.y = y; this.vy = 0; } this.y = THREE.MathUtils.clamp(this.y, y - .35, y + .35);
    this.camera.fov = smorza(this.camera.fov, 60 + 5 * this.corsa, 4, dt); if (Math.abs(this.camera.fov - 60 - 5 * this.corsa) < .01) this.camera.fov = 60 + 5 * this.corsa; this.posa();
  }
  posa() {
    const a = this.calmo ? 0 : this.ampiezza, r = this.corsa, f = this.fase * Math.PI, sale = -Math.cos(2 * f) * (.019 + .021 * r) * a, lato = Math.sin(f) * (.017 + .008 * r) * a, s = Math.sin(this.giro), c = Math.cos(this.giro), laterale = this.vx * c - this.vz * s;
    this.camera.position.set(this.x + c * lato, this.y + OCCHI + sale + (this.calmo ? 0 : this.molla) - .03 * r * a, this.z - s * lato);
    this.camera.rotation.set(this.su + Math.cos(2 * f + .5) * (.0016 + .003 * r) * a, this.giro + Math.sin(f) * .0016 * a, (-Math.sin(f) * (.0028 + .003 * r) - (this.calmo ? 0 : laterale * .0045)) * a, 'YXZ');
  }
}
