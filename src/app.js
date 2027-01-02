// Sito installato come app: i file restano sul dispositivo (src/sw.js). Nel browser non si conserva niente in più: compare solo l'invito a installare.
const $ = s => document.querySelector(s), MB = n => Math.round(n / 1e6), sw = navigator.serviceWorker;
export const APP = navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia(`(display-mode: ${m})`).matches) && !document.fullscreenElement;
const scrivi = (titolo, testo, su) => { const b = $('#installa'); b.hidden = false; b.disabled = !su; b.querySelector('b').textContent = titolo; b.querySelector('small').textContent = testo; b.onclick = su ?? null; };
const chiedi = (che, file) => new Promise((si, no) => { const c = new MessageChannel(), t = setTimeout(() => no(new Error('attesa')), 12e4); c.port1.onmessage = e => { clearTimeout(t); si(e.data); }; sw.controller.postMessage({ che, file }, [c.port2]); });
let registro;
/** Da chiamare all'avvio: in app registra la copia, così anche i file di questo caricamento vengono tenuti. */
export function avviaApp() {
  if (!import.meta.env.PROD) return;
  if (APP && sw) { registro = sw.register('./sw.js').catch(e => { console.warn('copia', e.message); }); return; }
  const invita = () => scrivi('Installa come app', `Poi si apre senza riscaricare, anche senza connessione. Occupa circa ${__MB__} MB`, async () => { const i = window.invito; window.invito = null; $('#installa').hidden = true; await i?.prompt(); });
  if (window.invito) invita(); addEventListener('invito', invita); addEventListener('appinstalled', () => { $('#installa').hidden = true; });
}
let corre = false;
/** La scena è aperta: scarica con calma ciò che manca. Su rete cellulare aspetta un tocco. */
export async function completaApp(chiesto = false) {
  const r = await registro; if (!r || corre) return; corre = true;
  const nuova = () => { if (!r.waiting || !sw.controller) return false; scrivi('Versione nuova pronta', 'Tocca per aprirla', () => location.reload()); return true; };
  try {
    await sw.ready; if (!sw.controller) await new Promise(si => { sw.addEventListener('controllerchange', si, { once: true }); setTimeout(si, 1e4); }); if (!sw.controller) return;
    navigator.storage?.persist?.().catch(() => {});
    r.addEventListener('updatefound', () => { const n = r.installing; n?.addEventListener('statechange', () => n.state === 'installed' && nuova()); });
    let { tutti, qui, mancano } = await chiedi('stato'); const resto = tutti - qui, rete = navigator.connection, costa = rete?.saveData || rete?.type === 'cellular', ancora = () => completaApp(true);
    const completa = () => nuova() || scrivi('Copia completa', `${MB(tutti)} MB sul dispositivo: si apre anche senza connessione`);
    if (!mancano.length) return completa();
    if (!navigator.onLine) { scrivi('Copia da completare', `Mancano ${MB(resto)} MB: riprende con la connessione`); addEventListener('online', () => completaApp(), { once: true }); return; }
    if (costa && !chiesto) return scrivi('Completa la copia', `Mancano ${MB(resto)} MB per aprirla senza connessione. Tocca per scaricarli`, ancora);
    let guasto = ''; const mostra = () => nuova() || scrivi('Copia sul dispositivo', `${MB(qui)} di ${MB(tutti)} MB`); mostra();
    await Promise.all([0, 1].map(async () => { for (let f; !guasto && (f = mancano.shift());) { const x = await chiedi('salva', f[0]); if (x.ok) { qui += f[1]; mostra(); } else guasto = x.errore; } }));
    if (!guasto) return completa();
    scrivi('Copia da completare', guasto === 'QuotaExceededError' ? 'Non c’è abbastanza spazio sul dispositivo. Tocca per riprovare' : `Mancano ${MB(tutti - qui)} MB. Tocca per riprendere`, ancora);
  } catch (e) { console.warn('copia', e.message); scrivi('Copia da completare', 'Si è interrotta. Tocca per riprendere', () => completaApp(true)); } finally { corre = false; }
}
