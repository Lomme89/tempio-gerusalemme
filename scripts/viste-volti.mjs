// Primi piani degli occhi, col volto al sole e in ombra: node scripts/viste-volti.mjs <cartella> <prefisso> [tipo...]   (TESTA=1: testa intera, di fronte e di lato, per i capelli)
import { chromium } from 'playwright-core';
const [dir, pre, ...solo] = process.argv.slice(2), testa = !!process.env.TESTA, tipi = solo.length ? solo : ['uomo_a', 'donna_a', 'sacerdote_1', 'bambina'];
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 900, height: 600 } });
p.on('console', m => { if (/error|warn/.test(m.type())) console.log(m.type(), m.text().slice(0, 1200)); }); p.on('pageerror', e => console.log('ERRORE', e.message));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:5190/') + (process.env.Q ?? '')); await p.waitForFunction(() => window.app, null, { timeout: 40000 });
await p.addStyleTag({ content: '#indice,#barra,#scheda,.strato,#aiuto,#apri-indice{display:none!important}#scena{left:0!important}' }); await p.evaluate(() => { dispatchEvent(new Event('resize')); app.fineVolo(); app.orbita.minDistance = .1; });
for (const t of tipi) for (const luce of testa ? ['fronte', 'lato'] : ['sole', 'ombra']) {
  const r = await p.evaluate(([t, luce, testa]) => { const V = app.THREE.Vector3, l = app.persone.userData.elenco.filter(q => q.t === t && q.m); let best = null;
    // Si sceglie, a ore sensate, la persona col sole più di fronte (di tre quarti) o alle spalle
    for (const h of [8, 9, 10, 14, 15, 16]) { app.impostaOra(h); const s = app.resa.mix.uniforms.sole.value; for (const q of l) { const d = Math.sin(q.r) * s.x + Math.cos(q.r) * s.z, v = luce !== 'ombra' ? -Math.abs(d - .6) : -d; if (!best || v > best.v) best = { v, h, q }; } }
    const { q, h } = best; app.impostaOra(h); app.camera.position.set(q.x + Math.sin(q.r), q.y + 1.6, q.z + Math.cos(q.r)); app.persone.userData.aggiorna(app.camera.position);
    const m = app.persone.children.find(i => i.name === 'pelle' && i.visible && Array.from({ length: i.count }, (_, k) => k).some(k => { const e = i.instanceMatrix.array; return Math.hypot(e[k * 16 + 12] - q.x, e[k * 16 + 14] - q.z) < .01; }));
    const P = m.geometry.attributes.position, C = m.geometry.attributes.color, o = new V(), w = new V(); let n = 0; for (let i = 0; i < P.count; i++) if (C.getW(i) < .1) { o.add(w.fromBufferAttribute(P, i)); n++; } o.divideScalar(n).applyMatrix4(q.m);
    const a = q.r + (luce === 'lato' ? 1.25 : .35), d = testa ? 1.05 : .75; if (testa) o.set(o.x - Math.sin(q.r) * .05, o.y + .02, o.z - Math.cos(q.r) * .05); app.camera.position.set(o.x + Math.sin(a) * d, o.y + (testa ? .10 : .02), o.z + Math.cos(a) * d); app.orbita.target.copy(o); app.camera.fov = testa ? 21 : 16; app.camera.updateProjectionMatrix(); app.pronta(); return { h, assi: m.geometry.userData.assi?.map(([a, r, b, n]) => [a.toArray().map(v => +v.toFixed(2)), +(r * 1000).toFixed(1), b, n]) }; }, [t, luce, testa]);
  await p.waitForTimeout(200); await p.waitForFunction(() => app.resa.n >= 72 && !app.flusso().attesa && !app.sonde.attiva, null, { timeout: 15000, polling: 100 }).catch(() => console.log(t, luce, 'non convergente')); console.log(t, luce, JSON.stringify(r)); await p.screenshot({ path: `${dir}/${pre}_${t}_${luce}.png` });
}
await b.close();
