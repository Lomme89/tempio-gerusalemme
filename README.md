# Gerusalemme al tempo di Salomone

Ricostruzione 3D da esplorare nel browser: https://lomme89.github.io/tempio-gerusalemme/

    npm install
    npm run dev       # http://127.0.0.1:5190
    npm run build     # versione statica in dist/

Telefoni e tablet partono da soli in versione leggera (meno ombre ed effetti, `src/mezzo.js`); `?leggero` la forza ovunque, `?pieno` dà quella da computer. Se un avvio non riesce, il successivo è più leggero; `?luogo=mare` apre un luogo (gli id sono in `src/luoghi.js`).

Installato come app (menu del browser o «Mostra»), tiene tutti i file sul dispositivo, circa 145 MB, e si apre anche senza connessione.

- `src/tempio.js`: tempio e arredi, in cubiti
- `src/citta.js`: mura, palazzi, terrazze
- `src/acque.js`: polla di Ghihon, canale, piscina, pozzo di En-Roghel e materiale dell'acqua (anche del Mare di metallo fuso); si disegna dopo l'accumulo (`conAcqua` in `src/resa.js`)
- `src/mappa-strade.js`: le strade non sono mesh; una mappa a 1 m (distanza dal bordo, selciato, centro) letta dal materiale del terreno. Hanno volume solo gradini e lastre della canaletta (`pietreVie` in `src/abitato.js`)
- `src/scalinate.js`: le due salite al grande cortile (terreno attorno, gradini, parapetti, spiazzi)
- `src/ui.js`, `src/stile.css`: pianta, elenco, scheda, racconti e piantina a piedi
- `src/suoni.js`, `src/audio/`: ambienti diurni e notturni e tocchi dei pulsanti generati con Sound. Partono al primo gesto. **Mostra → Suoni** salva la preferenza nel browser.
- `src/acustica.js`: dentro il Tempio e i palazzi il suono di fuori entra da porte e finestre, ovattato e con la coda della sala
- `scripts/attesa.mjs`: fotografa la prima inquadratura per la schermata di caricamento; `scripts/attesa.py` ne fa i ritagli in `public/attesa` (da rifare se cambia la vista d'apertura). Passi e barra sono in `src/attesa.js`
- `src/pianta.js`, `src/strade.js`: punti fissi della cartina e rete stradale (`node scripts/prova-strade.mjs [pianta.svg]` verifica che sia tutta collegata)
- `src/abitato.js`, `src/piante.js`: case e vegetazione; modelli da `tools/blender/case.py` e `tools/blender/piante.py`
- Con il server acceso: `scripts/prova-cammino.mjs` percorre a piedi tutte le vie, `scripts/costo.mjs` misura il costo in movimento
- `src/luoghi.js`: testi, riferimenti, racconti (qui si aggiungono luoghi nuovi)
- `src/terreno.js`, `scripts/build-terrain.mjs`: rilievo
- `scripts/foto.mjs`: scatti di controllo
- `docs/FONTI.md`: fonti, misure e ciò che è ipotesi
- `src/arredi.js`: oggetti, animali e vigne, con versione semplice da lontano
- `src/orizzonti.js`: da terra non disegna ciò che case e pendii nascondono
- `src/rimbalzo.js`: luce che rimbalza fra case e strade, rifatta a ogni cambio d'ora
- `src/nubi.js`: cumuli a volume, calcolati una volta per ora e tenuti come immagine della cupola; fanno anche l'ombra a terra
- `src/pelo.js`: pelo degli animali da vicino (gusci)
- `src/partenza.js`: scelta del punto da cui partire a piedi (scena, pianta o nome di un luogo)
- `src/piedi.js`: camminata in prima persona; `src/quote.js`: quota del suolo visibile

Modelli (Blender 5.2, `blender -b --factory-startup --python <script> -- <uscita> -`): `arredi.py` e `animali.py` → `asset/modelli/arredi`, `acque.py` (grotta, massi, lastre) → `asset/modelli/acque`, `reggia.py` (palazzi) → `asset/modelli/reggia`, `sacri.py` → `asset/modelli/sacri` (il rilievo dei carrelli nasce da `pannello.py`), `toro.py`, `persone.py` + `compatta.cjs` → `asset/modelli/persone`. Texture: `tools/patina/pack.py <nome>`.

## Prestazioni e risorse compresse

Gli originali stanno in `asset/` (è lì che scrivono Blender e Patina); in `public/` ci sono solo le versioni compresse, da non modificare a mano. Dopo aver cambiato un originale:

- `node scripts/comprimi-modelli.mjs [filtro]`: gradi di dettaglio, quantizzazione, flussi meshopt (codificatore in `scripts/meshopt-scrivi.mjs`)
- `node scripts/comprimi-texture.mjs [filtro]`: KTX2/Basis più una versione da 128 px (serve `ktx` di KTX-Software)
- Volti: `viste_volto.py` fotografa le teste rasate da due lati e registra le camere (`asset/volti/*.json`); un pittore di immagini le ridipinge senza spostare nulla (`asset/volti/01-12.png`); `proietta_volto.py`, chiamato da `persone.py`, riporta la pelle sulla mappatura. `tools/volti_foto.py` prepara ciocche e occhi (13-15). Se cambi lineamenti o espressioni (`umani.py`), le viste vanno ridipinte.
- `node scripts/impostori.mjs [-] [piante|arredi|persone]`: vedute di piante, oggetti e persone per gli impostor (server acceso, dopo aver cambiato un modello; circa 2 minuti per tutti)
- `node scripts/prova-modelli.mjs`: confronta le maglie compresse con gli originali (server acceso)

A runtime: `src/schiera.js` sceglie il dettaglio di ogni copia e scarta ciò che è fuori vista; `src/impostori.js` disegna piante, oggetti e persone lontani con due triangoli (vedute con profondità e materie); i passaggi fra i gradi sfumano (`SFUMA` in `src/luce.js`); `src/flusso.js` scarica le texture piene quando servono; `src/resa.js` calcola l'occlusione a mezza risoluzione in movimento.

## Colore e luce interna

- `src/colore.js`: alone senza soglia, adattamento dell'occhio, esposizione locale, curva di Gran Turismo 7 (Polyphony Digital, SIGGRAPH 2025, codice MIT) e correzione per ora del giorno (tabella `ORE`).
- `src/sala.js`: dieci candelabri con ombre calcolate una volta all'avvio, riflessi dell'oro corretti sulla forma della sala.
- In movimento ogni fotogramma riusa il precedente riportato al suo posto (`src/resa.js`); `node scripts/prova-moto.mjs` misura tremolio ed errore (serve il server di sviluppo).
- Paesaggio lontano: `node scripts/build-lontananze.mjs` rigenera `public/lontananze.bin` (scarica le quote in `data/dem/` se mancano).
- Ombre del sole in due mappe: una vicina che segue chi guarda, una fissa per tutta la città (`ombraLontana` in `src/main.js`), sfumate l'una nell'altra.
- All'aperto: ombre di contatto, ombre delle nuvole e luce attraverso foglie e tende.
- `?misura` mostra fotogrammi al secondo, tempo della scheda grafica e risoluzione in uso (si tocca per copiare); `?fissa` tiene la risoluzione piena anche in movimento.
- `?senza=colore,fiamme,riflessi,tempo,contatto,nuvole,trasparenze,aria,lontananze,specchi,rimbalzo,ombrefuoco,ruvido,bagnato,scintille` spegne i singoli effetti, anche uno solo, per confrontarli.

## Pubblicazione

Ogni push su `main` compila e pubblica su GitHub Pages (`.github/workflows/pages.yml`). `riferimenti/` (immagini di lavoro) e `asset/prove/` (file Blender di prova) restano fuori dal repo.
