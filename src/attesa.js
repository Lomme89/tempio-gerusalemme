// Schermata di caricamento. La barra e l'alba scorrono con transizioni di transform e opacity, che proseguono anche mentre
// il programma è occupato; ogni passo dura quanto è durato l'ultima volta su questo apparecchio (alla prima visita, una stima).
const PASSI = ['Rilevo le valli', 'Preparo le case', 'Alzo le mura', 'Chiamo gli abitanti', 'Accendo la luce del mattino'], CHIAVE = 'gerusalemme.tempi', $ = s => document.querySelector(s);
let tempi = [1, 5, 3, .5, 14], n = -1, da = 0; const veri = [];
try { const t = JSON.parse(localStorage.getItem(CHIAVE)); if (t?.length === PASSI.length && t.every(v => v > 0)) tempi = t.map(v => Math.min(90, Math.max(.3, v))); } catch {}
const tutto = tempi.reduce((a, b) => a + b), fermo = matchMedia('(prefers-reduced-motion: reduce)').matches;
function porta(quota, secondi) { const c = $('#carico'); c.style.setProperty('--dura', `${secondi}s`); c.style.setProperty('--fatto', quota.toFixed(4)); }
const segna = () => { const ora = performance.now(); if (n >= 0) veri[n] = (ora - da) / 1000; da = ora; };
/** Comincia il passo seguente; la promessa si scioglie quando la scritta è sullo schermo. */
export function avanza() {
  segna(); n++; const prima = tempi.slice(0, n).reduce((a, b) => a + b, 0);
  // Si avvicina alla fine del passo senza toccarla: se il passo dura più del previsto la barra non mente
  porta((prima + (fermo ? 0 : tempi[n] * .93)) / tutto, tempi[n] * 1.25);
  $('#carico-testo').textContent = PASSI[n]; $('#carico-passo').textContent = `${n + 1} di ${PASSI.length}`; $('#carico-barra').setAttribute('aria-valuenow', n);
  return new Promise(r => { requestAnimationFrame(() => setTimeout(r)); setTimeout(r, 120); });
}
/** Il programma finisce prima della scheda grafica: si aspetta che il primo disegno sia davvero fatto (al massimo un minuto e mezzo). */
export async function disegnata(gl) {
  const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), fine = performance.now() + 9e4; gl.flush();
  while (s && !gl.isContextLost() && performance.now() < fine && gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.UNSIGNALED) await new Promise(r => setTimeout(r, 40));
  if (s) gl.deleteSync(s);
}
/** La prima immagine è pronta: l'attesa si dissolve nella scena. */
export function finita() {
  segna(); try { localStorage.setItem(CHIAVE, JSON.stringify(veri.map(v => +v.toFixed(2)))); } catch {}
  porta(1, .3); const c = $('#carico'); c.classList.add('via'); setTimeout(() => c.remove(), 1300);
}
export function guasta(testo) { const c = $('#carico'); if (!c) return; c.classList.add('guasta'); $('#carico-testo').textContent = testo; }
