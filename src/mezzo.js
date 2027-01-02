// Su che cosa gira: telefoni e tablet partono leggeri (?pieno per la versione da computer, ?leggero per forzarla ovunque).
// Se un avvio non arriva in fondo (memoria finita, scheda grafica bloccata) il successivo parte più leggero, da solo.
const q = new URLSearchParams(globalThis.location?.search ?? ''), CHIAVE = 'gerusalemme.avvio', pagina = typeof document !== 'undefined'; let falliti = 0;
if (pagina) try { const [n, quando] = (localStorage.getItem(CHIAVE) ?? '0 0').split(' ').map(Number); falliti = Date.now() - quando < 6e5 ? n : 0; localStorage.setItem(CHIAVE, `${falliti + 1} ${Date.now()}`); } catch {}
export const LEGGERO = q.has('leggero') || !q.has('pieno') && (falliti > 0 || pagina && matchMedia('(pointer: coarse)').matches);
export const senza = new Set((q.get('senza') ?? '').split(',')); if (falliti > 1 && !q.has('pieno')) for (const k of ['rimbalzo', 'nuvole', 'lontananze', 'scintille']) senza.add(k);
const azzera = () => { try { localStorage.removeItem(CHIAVE); } catch {} };
/** La scena si vede e risponde: l'avvio è riuscito. Chi chiude prima della fine non conta come guasto. */
export const riuscito = () => { finito = true; azzera(); }; let finito = false;
if (pagina) addEventListener('pagehide', () => { if (!finito && !perso) azzera(); });
let perso = false;
/** La scheda grafica si è fermata: una volta si ricarica da soli, più leggeri; poi si dice che cosa fare. */
export function sorveglia(tela) {
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); perso = true; const gia = q.has('ripresa'), u = new URL(location.href);
    try { localStorage.setItem(CHIAVE, `${Math.max(1, falliti + 1)} ${Date.now()}`); } catch {}
    const d = document.createElement('p'); d.className = 'guasto'; d.setAttribute('role', 'alert'); d.textContent = gia ? 'La scheda grafica si è fermata di nuovo. Chiudi le altre schede e le altre app, poi ricarica la pagina.' : 'La scheda grafica si è fermata. Riapro in versione più leggera…'; document.body.append(d);
    if (!gia) { u.searchParams.delete('pieno'); u.searchParams.set('leggero', ''); u.searchParams.set('ripresa', '1'); setTimeout(() => location.replace(u), 1500); } });
}
/** Schermi stretti o bassi: pianta a tutto schermo e schede che salgono dalla barra. La stessa condizione è in stile.css. */
export const stretto = globalThis.matchMedia?.('(max-width: 860px), (max-height: 520px)');
