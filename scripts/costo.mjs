// Costo di un fotogramma con la camera in movimento (a camera ferma il disegno si interrompe e gli fps non dicono nulla).
// node scripts/costo.mjs [http://127.0.0.1:5190/]
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1600, height: 900 } });
p.on('console', m => { if (/error|warn/.test(m.type()) || /^vie|^case/.test(m.text())) console.log(m.type(), m.text().slice(0, 600)); }); p.on('pageerror', e => console.log('ERRORE', e.message));
const t0 = Date.now(); await p.goto(process.argv[2] ?? 'http://127.0.0.1:5190/'); await p.waitForFunction(() => window.app, null, { timeout: 50000 }); console.log('avvio s', (Date.now() - t0) / 1000);
await p.evaluate(() => app.fineVolo()); await p.waitForFunction(() => !app.sonde.attiva, null, { timeout: 40000, polling: 200 }).catch(() => console.log('sonde ancora attive'));
console.log('rete', await p.evaluate(() => { const l = app.citta.vie; if (!l) return; const u = l.map((_, i) => i), r = i => u[i] === i ? i : (u[i] = r(u[i])); l.forEach((a, i) => l.forEach((b, j) => { if (i !== j && [a.p[0], a.p.at(-1)].some(q => b.p.some(w => Math.hypot(q[0] - w[0], q[1] - w[1]) < 2.5))) u[r(i)] = r(j); })); return `${l.length} vie, gruppi separati ${new Set(l.map((_, i) => r(i))).size}`; }));
const V = { citta: [[250, 60, 640], [20, -45, 380]], strada: [[46, 'suolo', 372], [46.8, 'occhi', 366]], valle: [[196, 'suolo', 372], [160, 'occhi', 352]], cortile: [[60, 1.75, 34], [18, 7, 2]] };
console.log(JSON.stringify(await p.evaluate(V => { const o = {}, gl = app.renderer.getContext(), px = new Uint8Array(4), I = app.renderer.info;
  for (const [n, [c, t]] of Object.entries(V)) { if (c[1] === 'suolo') c[1] = app.suolo(c[0], c[2]) + 1.65; if (t[1] === 'occhi') t[1] = c[1] - .35; app.orbita.target.set(...t); const ms = []; I.autoReset = false; let tri, dc;
    for (let i = 0; i < 40; i++) { const s = performance.now(); app.camera.position.set(c[0] + i * .12, c[1], c[2]); I.reset(); app.fotogramma(.016, 50 + i * .016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - s); tri = I.render.triangles; dc = I.render.calls; }
    ms.splice(0, 10); ms.sort((a, b) => a - b); o[n] = { ms: +ms[15].toFixed(1), peggio: +ms[28].toFixed(1), Mtri: +(tri / 1e6).toFixed(2), chiamate: dc }; } return o; }, V), null, 1)); await b.close();
