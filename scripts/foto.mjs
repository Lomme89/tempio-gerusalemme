// Scatti di controllo con Edge: node scripts/foto.mjs <cartella> nome=espressioneJS ...   (l'app è window.app)
import { chromium } from 'playwright-core';
const [dir, ...scatti] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +(process.env.L ?? 1440), height: +(process.env.A ?? 810) } });
p.on('console', m => { if (!/vite|DevTools/.test(m.text())) console.log(m.type(), m.text().slice(0, 700)); }); let rotto; const errore = new Promise((_, no) => (rotto = no)); errore.catch(() => {});
p.on('pageerror', e => { console.log('ERRORE', e.stack?.slice(0, 600)); rotto(e); }); p.on('response', r => { if (r.status() >= 400) { console.log(r.status(), r.url()); rotto(new Error('HTTP')); } });
const t0 = Date.now(); await p.goto('http://127.0.0.1:5190/' + (process.env.Q ?? ''), { timeout: 40000 });
try { await Promise.race([errore, p.waitForFunction(() => window.app, null, { timeout: 35000 })]); } catch (e) { console.log('STOP', e.message.slice(0, 200)); await b.close(); process.exit(1); } console.log('pronta in', Date.now() - t0, 'ms');
for (const s of scatti) {
  const i = s.indexOf('='); const r = await p.evaluate(async c => { const v = await (0, eval)(`(async()=>{${c}})()`); app.fineVolo(); return v; }, s.slice(i + 1)); if (r !== undefined) console.log(s.slice(0, i), JSON.stringify(r));
  await p.waitForTimeout(900); await p.screenshot({ path: `${dir}/${s.slice(0, i)}.png` });
}
console.log(JSON.stringify(await p.evaluate(async () => { let n = 0; const t = performance.now(); await new Promise(r => { const f = () => (++n < 60 ? requestAnimationFrame(f) : r()); f(); }); const g = app.renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return { fps: Math.round(6e4 / (performance.now() - t)), gpu: g.getParameter(e.UNMASKED_RENDERER_WEBGL), tri: app.renderer.info.memory }; })));
await b.close();
