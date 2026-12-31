// Scatti fissi senza interfaccia, per confrontare la resa: node scripts/viste.mjs <cartella> <prefisso> [vista...]
import { chromium } from 'playwright-core';
const [dir, pre, ...solo] = process.argv.slice(2);
export const V = {
  cortile: [15.2, [60, 1.75, 34], [18, 7, 2], 50], facciata: [9, [52, 2.2, 13], [20, 7, 0], 50], mare: [15.2, [38.6, 2.6, 15.5], [30.2, 1.9, 22.9], 50], interno: [15.2, [12.6, 5.0, 1.6], [-6, 5.6, -.2], 55],
  terra: [9.2, [150, 'suolo', 452], [146.5, 'occhi', 448], 55], porta: [9.5, [34, 4.6, 0.6], [14, 5, 0], 45], soglia: [9.5, [19.5, 4.4, 0.4], [5, 4.6, 0], 60], grande: [9.5, [95, 30, 150], [10, -4, 40], 50], strada: [9.5, [46, 'suolo', 372], [46.8, 'occhi', 366], 60], vicolo: [15.5, [33, 'suolo', 520], [32.6, 'occhi', 526], 60, 1], corte: [9.5, [54, 0.2, 128], [50, 0.6, 100], 60],
  capitello: [10.2, [32, 15, 8], [23.5, 11.2, 0], 40], vasca: [10.2, [36.5, 4.2, 31], [30.1, 2.1, 22.9], 45], altare: [15.2, [55, 6.3, 9], [40, 4, -2], 45],
  carrello: [15.2, [-9.2, 1.7, 26.2], [-3.4, 1.1, 20.6], 45], fuoco: [16, [36.4, 6.4, 7.6], [43, 4.3, 0], 50], cherubini: [15.2, [-5.2, 4.2, .4], [-10, 3.6, 0], 75], tavola: [15.2, [7.4, 3.0, .2], [4.7, 2.2, 2.4], 50],
  tempio: [15.2, [92, 27, 58], [14, 5, 3], 42], citta: [16.2, [250, 60, 640], [20, -45, 380], 42], valle: [9, [196, 'suolo', 372], [160, 'occhi', 352], 60], giardino: [9.5, [52, 'suolo', 1000], [10, 'occhi', 930], 55], orto: [10, [85, -60, 1040], [0, -100, 900], 45], alto: [10.5, [60, 260, 800], [30, -40, 480], 45], tetti: [9.8, [52, -26, 640], [20, -42, 560], 50], reggia: [10, [62, 12, 262], [8, -4, 205], 50], via2: [10, [31, 'suolo', 610], [27, 'occhi', 600], 60], gradini: [10, [70, -18, 372], [48, -30, 350], 50],
  portaint: [10, [36, -20, 415], [32, -34, 449], 50], discesa: [10, [40, 'suolo', 500], [51, 'suolo', 512], 60], notte: [20.5, [250, 60, 640], [20, -45, 380], 42], mercato: [10, [33, 'suolo', 392], [38, 'occhi', 372], 60], sud: [10, [2, 'suolo', 742], [-6, 'occhi', 762], 60],
  moab: [10, [900, 'suolo', 60], [1400, 'occhi', 90], 45], giunta: [10, [1900, 330, 0], [3400, -40, 200], 50], sud2: [9.5, [40, 60, 760], [-300, -60, 4000], 45], est: [15.5, [200, 220, 300], [1500, -60, 500], 50], crinale: [9, [-60, 45, 330], [200, 25, 120], 50], nord: [16, [60, 160, 620], [30, 40, -200], 50],
  pendio: [9.5, [185, -28, 420], [60, -20, 300], 45], ulivi: [8.5, [560, 40, 120], [60, -10, 110], 38],
};
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
p.on('console', m => { if (/error|warn/.test(m.type())) console.log(m.type(), m.text().slice(0, 1500)); }); let rotto; const errore = new Promise((_, no) => (rotto = no)); errore.catch(() => {}); p.on('pageerror', e => { console.log('ERRORE', e.stack?.slice(0, 500)); rotto(e); });
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:5190/') + (process.env.Q ?? ''), { timeout: 30000 }); try { await Promise.race([errore, p.waitForFunction(() => window.app, null, { timeout: 25000 })]); } catch { await b.close(); process.exit(1); }
await p.addStyleTag({ content: '#indice,#barra,#scheda,.strato,#aiuto,#apri-indice{display:none!important}#scena{left:0!important}' }); await p.evaluate(() => { dispatchEvent(new Event('resize')); app.fineVolo(); });
await p.waitForTimeout(+(process.env.ATTESA ?? 300));
for (const n of solo.length ? solo : Object.keys(V)) {
  await p.evaluate(([h, c, t, f, via]) => { if (via) { const v = app.citta.vie.filter(v => v.tipo === 'via' && v.p[0][1] > 500).sort((a, b) => b.p.length - a.p.length)[0].p, k = v.length >> 2; c = [v[k][0], 'suolo', v[k][1]]; t = [v[k + 5][0], 'occhi', v[k + 5][1]]; } app.impostaOra(h); if (c[1] === 'suolo') c[1] = app.suolo(c[0], c[2]) + 1.65; if (t[1] === 'suolo') t[1] = app.suolo(t[0], t[2]) + 1; if (t[1] === 'occhi') t[1] = c[1] - .35; app.camera.position.set(...c); app.orbita.target.set(...t); app.camera.fov = f; app.camera.updateProjectionMatrix(); app.pronta?.(); }, V[n]);
  await p.waitForTimeout(250); await p.waitForFunction(() => !app.sonde.attiva && app.resa.n >= 72, null, { timeout: 25000, polling: 100 }).catch(() => console.log(n, 'non convergente')); await p.screenshot({ path: `${dir}/${pre}_${n}.png` });
}
console.log(await p.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(), f = () => ++n < 60 ? requestAnimationFrame(f) : r('fps ' + Math.round(6e4 / (performance.now() - t))); f(); })));
await b.close();
