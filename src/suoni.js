import giorno from './audio/giorno.mp3';
import notte from './audio/notte.mp3';
import tocco from './audio/tocco.wav';
import { ascolta } from './acustica.js';

export function creaSuoni(pulsante) {
  const chiave = 'gerusalemme.suoni';
  let attivi = true, audio, filtro, verso, eco, umido, clic, buio = 0, qui = null, mandato = null;
  const ambienti = [];
  try { attivi = localStorage.getItem(chiave) !== 'off'; } catch {}
  pulsante.setAttribute('aria-pressed', attivi);

  async function carica(url) {
    const risposta = await fetch(url);
    if (!risposta.ok) throw new Error(url);
    return audio.decodeAudioData(await risposta.arrayBuffer());
  }

  function miscela() {
    // La luce della scena guida la dissolvenza, anche spostando di colpo l'ora.
    ambienti.forEach((volume, i) => {
      const livello = Math.sqrt(i ? buio : 1 - buio);
      volume.gain.setTargetAtTime(livello, audio.currentTime, .55);
    });
  }

  // Coda della stanza: rumore che si spegne di 60 dB in `durata` secondi, sempre più scuro (Moorer 1979)
  const code = new Map();
  function coda(durata) {
    const chi = durata.toFixed(1);
    if (code.has(chi)) return code.get(chi);
    const f = audio.sampleRate, n = Math.ceil(f * durata), b = audio.createBuffer(2, n, f);
    for (let c = 0; c < 2; c++) {
      const x = b.getChannelData(c); let y = 0;
      for (let i = 0; i < n; i++) { const t = i / n, a = .45 * (1 - t) ** 2 + .04; y += a * (Math.random() * 2 - 1 - y); x[i] = y * Math.min(1, i / (f * .012)) * 10 ** (-3 * t); }
    }
    code.set(chi, b); return b;
  }

  function stanza(subito) {
    if (!qui || !audio) return;
    const t = audio.currentTime, va = (param, v, k) => subito ? param.setValueAtTime(v, t) : param.setTargetAtTime(v, t, k);
    va(filtro.frequency, qui.taglio, .18); va(verso.gain, qui.livello, .18); if (verso.pan) va(verso.pan.pan, qui.lato, .12);
    // Il riverbero lavora solo dentro le sale; all'aperto è staccato e non costa nulla
    if (qui.stanza && qui.stanza !== eco.stanza) { eco.stanza = qui.stanza; eco.disconnect(); eco.buffer = null; eco.buffer = coda(qui.coda); umido.gain.cancelScheduledValues(t); umido.gain.setValueAtTime(0, t); eco.connect(umido); }
    if (qui.stanza && !eco.acceso) { eco.acceso = true; verso.connect(eco); }
    va(umido.gain, qui.eco, .25);
    if (!qui.stanza && eco.acceso) { eco.acceso = false; verso.disconnect(eco); }
  }

  async function ambiente(url, i) {
    const buffer = await carica(url);
    const fonte = audio.createBufferSource(), volume = audio.createGain();
    fonte.buffer = buffer;
    fonte.loop = true;
    volume.gain.value = 0;
    fonte.connect(volume).connect(filtro);
    ambienti[i] = volume;
    miscela();
    fonte.start();
  }

  function avvia() {
    if (!attivi || document.hidden) return;
    if (!audio) {
      try { audio = new AudioContext(); } catch { pulsante.disabled = true; return; }
      filtro = audio.createBiquadFilter();
      filtro.Q.value = .5;
      verso = audio.createGain(); eco = audio.createConvolver(); umido = audio.createGain(); umido.gain.value = 0;
      verso.pan = audio.createStereoPanner?.();
      filtro.connect(verso);
      if (verso.pan) verso.connect(verso.pan).connect(audio.destination); else verso.connect(audio.destination);
      umido.connect(audio.destination);
      stanza(true);
      // Un file mancante non deve bloccare la scena o gli altri suoni.
      carica(tocco).then(buffer => { clic = buffer; }).catch(console.warn);
      [giorno, notte].forEach((url, i) => ambiente(url, i).catch(console.warn));
    }
    if (audio.state !== 'running') audio.resume().catch(console.warn);
  }

  function aggiorna() {
    if (!attivi || document.hidden) audio?.suspend().catch(console.warn);
    else if (audio) avvia();
  }
  document.addEventListener('visibilitychange', aggiorna);
  pulsante.onclick = () => {
    attivi = !attivi;
    pulsante.setAttribute('aria-pressed', attivi);
    try { localStorage.setItem(chiave, attivi ? 'on' : 'off'); } catch {}
    if (attivi) avvia();
    else aggiorna();
  };

  // Sblocca Web Audio solo dopo un gesto. Nessun suono su hover o trascinamento.
  for (const evento of ['pointerdown', 'pointerup', 'keydown']) {
    document.addEventListener(evento, e => {
      if (!e.repeat && !e.target.closest?.('#suoni')) avvia();
    }, true);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b === pulsante || !attivi || document.hidden) return;
    avvia();
    if (!clic) return;
    const fonte = audio.createBufferSource();
    fonte.buffer = clic;
    fonte.playbackRate.value = b.matches('.chiudi, .indietro, .prima, [aria-expanded=true], [aria-pressed=true], #chiudi-indice') ? .8 : 1;
    fonte.connect(audio.destination);
    fonte.start();
  }, true);

  /** A ogni fotogramma: quanto è notte, dove sta l'orecchio, dove guarda, se il Tempio è chiuso. */
  return (nuovoBuio, p, d, chiuso) => {
    const ora = ascolta(p, d, chiuso), cambia = !mandato || ora.stanza !== mandato.stanza || Math.abs(ora.livello - mandato.livello) > .015 || Math.abs(ora.lato - mandato.lato) > .03 || Math.abs(Math.log2(ora.taglio / mandato.taglio)) > .08;
    if (buio !== nuovoBuio) { buio = nuovoBuio; if (audio) miscela(); }
    if (cambia) { mandato = qui = ora; stanza(); }
  };
}
