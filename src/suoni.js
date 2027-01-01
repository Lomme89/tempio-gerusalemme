import giorno from './audio/giorno.mp3';
import notte from './audio/notte.mp3';
import tocco from './audio/tocco.wav';

export function creaSuoni(pulsante) {
  const chiave = 'gerusalemme.suoni';
  let attivi = true, audio, filtro, clic, buio = 0, interno = false;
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
      const livello = Math.sqrt(i ? buio : 1 - buio) * (interno ? .38 : 1);
      volume.gain.setTargetAtTime(livello, audio.currentTime, .55);
    });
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
      filtro.frequency.value = interno ? 950 : 18000;
      filtro.connect(audio.destination);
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

  return (nuovoBuio, dentro) => {
    if (buio === nuovoBuio && interno === dentro) return;
    buio = nuovoBuio;
    interno = dentro;
    if (!audio) return;
    filtro.frequency.setTargetAtTime(interno ? 950 : 18000, audio.currentTime, .24);
    miscela();
  };
}
