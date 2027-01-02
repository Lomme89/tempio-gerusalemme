import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
const QUI = new URL('./', import.meta.url).pathname;
const tutti = d => readdirSync(d, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => statSync(`${d}/${f}`).isFile()).sort();
const MB = Math.round(tutti(QUI + 'public').reduce((a, f) => a + statSync(`${QUI}public/${f}`).size, 2e6) / 1e6);
/** dist/sw.js: la copia sul dispositivo (src/sw.js) con l'elenco dei file, la loro impronta e il peso. */
const copia = () => { let d; return { name: 'copia', apply: 'build', configResolved: c => { d = resolve(c.root, c.build.outDir); }, closeBundle() {
  const e = Object.fromEntries(tutti(d).filter(f => f !== 'sw.js').map(f => { const b = readFileSync(`${d}/${f}`); return [f, [createHash('sha256').update(b).digest('hex').slice(0, 16), b.length]]; })), s = readFileSync(QUI + 'src/sw.js', 'utf8'), n = s.replace('const FILE = {}', () => `const FILE = ${JSON.stringify(e)}`);
  if (n === s) throw new Error('sw.js: manca il posto dell’elenco'); writeFileSync(`${d}/sw.js`, n); } }; };
export default defineConfig({ base: './', define: { __MB__: MB }, plugins: [copia()], build: { target: 'esnext', chunkSizeWarningLimit: 1500 }, server: { host: '127.0.0.1', port: 5190 } });
