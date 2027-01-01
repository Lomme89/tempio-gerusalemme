// Ritmo: misura quanto lavora la scheda grafica e, mentre ci si muove, abbassa la risoluzione interna se non ce la fa. Da fermi si torna sempre alla piena.
// ?misura mostra i numeri; ?fissa tiene la risoluzione piena.
const LIVELLI = [1, .8, .67, .58, .5]; // sotto l'uno l'immagine piena si ricostruisce dai fotogrammi prima (sale in resa.js)
export function creaRitmo(renderer, { misura, fissa, leggero }) {
  const gl = renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), attese = [], libere = [], ultimi = [], passi = []; let liv = leggero ? 2 : 0, su = 0, pausa = 0, aperta = null, mosso = 0, gpu = 0, scala = 1, buoni = 0, attesa = 240;
  const mediana = l => [...l].sort((a, b) => a - b)[l.length >> 1];
  const cambia = n => { liv = n; ultimi.length = 0; pausa = 20; buoni = 0; };
  function decidi(ms, obiettivo) { // ms del fotogramma alla scala di adesso
    ultimi.push(ms); if (ultimi.length > 15) ultimi.shift(); if (ultimi.length < 12 || pausa-- > 0) return; const m = mediana(ultimi);
    if (m > obiettivo && liv < LIVELLI.length - 1) { if (su) attesa = Math.min(attesa * 2, 4000); su = 0; cambia(liv + 1); }
    else if (liv && m * (ext ? (LIVELLI[liv - 1] / LIVELLI[liv]) ** 2 : 1) < obiettivo * .85) { if (++buoni > (ext ? 30 : attesa)) { su = 1; cambia(liv - 1); } } else buoni = 0;
  }
  const quadro = misura ? document.body.appendChild(Object.assign(document.createElement('pre'), { id: 'misura' })) : null; let scritto = 0, testo = '';
  if (quadro) { quadro.title = 'Tocca per copiare'; quadro.onclick = () => navigator.clipboard?.writeText(testo).then(() => { quadro.dataset.fatto = '1'; setTimeout(() => delete quadro.dataset.fatto, 1200); }); }
  const info = gl.getExtension('WEBGL_debug_renderer_info'), scheda = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 90);
  return {
    get scala() { return scala; },
    /** Prima del disegno: dice la scala da usare. ms: tempo dal fotogramma prima; muove: l'occhio si è spostato. */
    inizio(ora, ms, muove) {
      if (muove) mosso = ora; const inMoto = ora - mosso < 180; scala = inMoto && !fissa ? LIVELLI[liv] : 1;
      if (ms > 0 && ms < 400) { passi.push(ms); if (passi.length > 60) passi.shift(); if (!ext && inMoto && muove) decidi(ms, 21); }
      if (ext) { while (attese.length && gl.getQueryParameter(attese[0].q, gl.QUERY_RESULT_AVAILABLE)) { const a = attese.shift(); if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) { const t = gl.getQueryParameter(a.q, gl.QUERY_RESULT) / 1e6; gpu = gpu ? gpu + (t - gpu) * .1 : t; if (a.moto && a.scala === LIVELLI[liv]) decidi(t, 14); } libere.push(a.q); }
        if (attese.length < 6) { aperta = { q: libere.pop() ?? gl.createQuery(), moto: inMoto && muove, scala }; gl.beginQuery(ext.TIME_ELAPSED_EXT, aperta.q); } }
      return scala;
    },
    fine(ora, righe) {
      if (aperta) { gl.endQuery(ext.TIME_ELAPSED_EXT); attese.push(aperta); aperta = null; }
      if (quadro && ora - scritto > 400 && passi.length) { scritto = ora; const m = passi.reduce((a, b) => a + b) / passi.length, p = [...passi].sort((a, b) => b - a)[Math.floor(passi.length * .05)];
        testo = [`${(1000 / m).toFixed(0)} fotogrammi/s (peggiori ${(1000 / p).toFixed(0)})`, `scheda grafica ${ext ? gpu.toFixed(1) + ' ms' : 'tempo non leggibile'}`, `risoluzione ${Math.round(scala * 100)}% in uso, ${Math.round(LIVELLI[liv] * 100)}% in movimento`, ...righe, scheda].join('\n'); quadro.textContent = testo + (quadro.dataset.fatto ? '\nCopiato' : '\nTocca per copiare'); }
    },
  };
}
