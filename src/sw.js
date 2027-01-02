// Copia sul dispositivo, per chi installa il sito come app (src/app.js lo registra solo lì). Non passa da Vite: vite.config.js vi scrive
// l'elenco dei file con l'impronta del contenuto e lo mette in dist/sw.js. La chiave di ogni copia contiene l'impronta: a una pubblicazione
// si riscaricano solo i file cambiati, e un file arrivato a metà o di un'altra versione non viene conservato.
const FILE = {}, NOME = 'gerusalemme', BASE = new URL('./', self.location).href, SUBITO = /^(index\.html|manifest|assets\/|basis\/|attesa\/|icone\/)/;
const chiave = p => `${BASE}${p}?h=${FILE[p][0]}`, corso = new Map(); let chiesto = false;
const impronta = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(v => v.toString(16).padStart(2, '0')).join('');
/** Conserva la risposta se è proprio quella dell'elenco. */
async function conserva(p, r) {
  if (r.status !== 200) return false; const b = await r.arrayBuffer(); if (await impronta(b) !== FILE[p][0]) return false;
  await (await caches.open(NOME)).put(chiave(p), new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') ?? 'application/octet-stream', 'Content-Length': b.byteLength } })); return true;
}
/** Scarica un file che manca; se la memoria del browser ne ha una versione vecchia, la salta. */
function prendi(p) {
  if (!corso.has(p)) corso.set(p, (async () => { if (await (await caches.open(NOME)).match(chiave(p))) return; for (const cache of ['no-cache', 'reload']) if (await conserva(p, await fetch(BASE + p, { cache }))) return; throw new Error('diverso'); })().finally(() => corso.delete(p)));
  return corso.get(p);
}
self.addEventListener('install', e => e.waitUntil(Promise.all(Object.keys(FILE).filter(p => SUBITO.test(p)).map(prendi))));
self.addEventListener('activate', e => e.waitUntil((async () => { const c = await caches.open(NOME), buone = new Set(Object.keys(FILE).map(chiave)); for (const r of await c.keys()) if (!buone.has(r.url)) await c.delete(r); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(BASE) || e.request.headers.has('range')) return;
  let p = decodeURIComponent(u.href.slice(BASE.length).split(/[?#]/)[0]); const pagina = e.request.mode === 'navigate'; if (pagina && !p) p = 'index.html'; if (!Object.hasOwn(FILE, p) || u.searchParams.has('fresca')) return;
  e.respondWith((async () => {
    // Versione nuova già pronta: all'apertura le si lascia il posto e la pagina riparte subito con quella
    if (pagina && self.registration.waiting && !chiesto && (await self.clients.matchAll({ type: 'window' })).length < 2) { chiesto = true; self.registration.waiting.postMessage({ che: 'subentra' }); return new Response('<!doctype html><meta http-equiv="refresh" content="0"><body style="background:#2b1c15">', { headers: { 'Content-Type': 'text/html; charset=utf-8' } }); }
    const c = await (await caches.open(NOME)).match(chiave(p)); if (c) return c;
    const r = await fetch(BASE + p, { cache: 'no-cache' }); /* chiede sempre se è cambiato: la memoria del browser può avere ancora quello di prima */ if (r.status === 200) e.waitUntil(conserva(p, r.clone()).catch(() => {})); return r;
  })());
});
self.addEventListener('message', e => {
  const { che, file } = e.data, porta = e.ports[0]; if (che === 'subentra') return self.skipWaiting();
  e.waitUntil((async () => {
    if (che === 'stato') { const c = new Set((await (await caches.open(NOME)).keys()).map(r => r.url)); let tutti = 0, qui = 0; const mancano = []; for (const [p, [, n]] of Object.entries(FILE)) { tutti += n; if (c.has(chiave(p))) qui += n; else mancano.push([p, n]); } porta.postMessage({ tutti, qui, mancano }); }
    if (che === 'salva') porta.postMessage(await prendi(file).then(() => ({ ok: true }), x => ({ errore: x.name })));
  })());
});
