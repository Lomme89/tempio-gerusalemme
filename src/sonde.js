// Luce indiretta: griglie di sonde che registrano cielo visibile e rimbalzi. Il calcolo procede a piccoli lotti.
import * as THREE from 'three';
import { LightProbeGridWebGL } from 'three/addons/lighting/LightProbeGridWebGL.js';
import { PODIO } from './tempio.js';
import { CUBITO as C } from './geo.js';
const griglia = (x0, x1, y0, y1, z0, z1, passo, priority) => { const g = new LightProbeGridWebGL(x1 - x0, y1 - y0, z1 - z0, ...[x1 - x0, y1 - y0, z1 - z0].map(v => Math.max(2, Math.round(v / passo)))); g.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.priority = priority; g.intensity = 0; g.userData.tot = g.resolution.x * g.resolution.y * g.resolution.z; return g; };

export function creaSonde(renderer, scena, prima, dopo) {
  const y = PODIO * C, casa = griglia(-13.6, 13.6, y - .1, y + 13.5, -4.7, 4.7, 1.9, 2), corte = griglia(-36, 78, -2.2, 25, -44, 44, 7, 1);
  const griglie = [casa, corte]; scena.add(...griglie); for (const g of griglie) g._ensureTextures(); let coda = [], recinto = null; const gl = renderer.getContext();
  // Un solo lotto alla volta sulla GPU: senza questo freno la coda cresce fino a bloccare la scheda
  const occupata = () => { if (!recinto) return false; if (gl.clientWaitSync(recinto, 0, 0) === gl.TIMEOUT_EXPIRED) return true; gl.deleteSync(recinto); recinto = null; return false; };
  const lotto = (g, start, count, pass) => { prima(); try { g.bake(renderer, scena, { cubemapSize: 8, near: .05, far: 9000, start, count, pass }); } finally { dopo(); } };
  return {
    griglie, get attiva() { return coda.length > 0; },
    avvia() { coda = []; for (const g of griglie) for (const pass of g === casa ? [0, 1] : [0]) for (let i = 0; i < g.userData.tot; i += 12) coda.push([g, i, Math.min(12, g.userData.tot - i), pass]); for (const g of griglie) g.userData.pronta ??= false; },
    /** Lavora per circa `ms` millisecondi; vero quando ha appena finito. */
    lavora(ms) {
      if (ms && coda.length && !occupata()) { const t = performance.now(); do { const l = coda.shift(); lotto(...l); if (l[3] === (l[0] === casa ? 1 : 0) && l[1] + l[2] >= l[0].userData.tot) l[0].userData.pronta = true; } while (coda.length && performance.now() - t < ms); recinto = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); }
      let cambia = false; for (const g of griglie) if (g.userData.pronta && g.intensity < 1) { g.intensity = Math.min(1, g.intensity + .04); cambia = true; }
      return cambia || coda.length > 0;
    },
  };
}
