# Stato al 2 gennaio 2027

Sito: https://lomme89.github.io/tempio-gerusalemme/ (si aggiorna a ogni push su `main`).

## Fatto
- Occlusione ambientale e luce rimbalzata, occhi, shader dei capelli, ciocche sotto il velo.
- Capelli e barbe nuovi per tutte le figure (`tools/blender/capelli.py`), espressioni calme, teste dei bambini e versioni a media distanza rifatte: vedi la fine di `STUDIO_RESA.md`.
- Prima ancora: `uomo_a` con capelli e barba di Tuftwork, 7,5 ms con 10 persone vicine (`scripts/costo-folla.mjs`).
- Pannello: pianta a tutta larghezza, numeri uguali su pianta ed elenco.

- Mura e porte in `src/cinta.js`, luoghi di lavoro e sepolture in `src/siti.js` (posti in `SITI`, `src/pianta.js`; modelli da `tools/blender/luoghi.py`), attacco a terra in `src/piede.js`: vedi la fine di `STUDIO_RESA.md`.
- Campagna rifatta: uso del suolo in `src/campagna.js`, alberi a rametti, erba, cereali e boschi: vedi «Verde» in fondo a `STUDIO_RESA.md`.
- Braccia e mani rifatte su tutte le figure (`tools/blender/ossa.py`): la presa decide polso, gomito e spalla, le dita si chiudono a contatto. Per provarne una: i limiti superati compaiono con ` !` nel registro di `persone.py`.
- Mestieri in città: macinatrice, tessitrice, vasaio, mercante, pastore, guardia. Il corpo è di un'altra figura (`volto` in `persone.py`, `VOLTO` in `src/persone.js`); i posti sono in `elenco()`, gli oggetti in `src/arredi.js`. Niente impostor: versione media fino a 150 m, poi la sagoma.
- Abiti rifatti sulla tavola di WOL (`tunica`, `meil`, `scialle`, `telo`, `anello` in `tools/blender/persone.py`). La stoffa che finisce nelle mani viene spostata da `libera`: il registro dice quanti triangoli restano, l'obiettivo è 0. La pelle scoperta dalle maniche risalite torna visibile da sola.
- Animali rifatti (`tools/blender/animali.py`, serve scikit-image): 22 modelli da un campo di distanze. Pelo da vicino in `src/pelo.js`, posti in `fauna()` di `src/arredi.js`. Gli impostor pelosi hanno un atlante loro (`animali_*`); i rari e i piccioni (`POCHI`) non ne hanno.
- Palazzi reali rifatti (`src/reggia.js`): sale, cortili, arredi, recinti con porte, vie d'accesso. Luce degli interni in `src/interni.js`: le stanze sono scatole scritte in `src/reggia-pianta.js`, da aggiornare se si spostano i muri.
- Ritmo, riflessi e ombre del fuoco (`src/ritmo.js`, `src/specchi.js`, `coperta` in `src/notte.js`): vedi la fine di `STUDIO_RESA.md`. Guadagno da misurare su una scheda vera con `?misura`
- Ricostruzione da meno punti (`sale` in `src/resa.js`, scala decisa da `src/ritmo.js`, trame più nitide con `conNitore` in `src/luce.js`) e orizzonti di occlusione (`src/orizzonti.js`): vedi la fine di `STUDIO_RESA.md`.
- Luce rimbalzata in città (`src/rimbalzo.js`) e nuvole a volume (`src/nubi.js`): si calcolano sulla scheda grafica a ogni cambio d'ora, a pezzetti; niente da scaricare. Non ancora misurate su un telefono vero.
- Notte e raggi di luce (`src/notte.js`, `src/raggi.js`): luna piena, stelle, crepuscolo, lucerne nelle case, fuoco dell'altare, fasci di sole nelle sale. Le luci notturne si aggiungono sull'immagine in `src/resa.js`; le lucerne sono due per punto in una mappa di 1,5 m. Le scatole delle sale vengono da `src/reggia-pianta.js`.

## Da fare
0. Palazzi: misurare i fotogrammi al secondo su una scheda grafica vera (provati solo con disegno via software) e rifare gli impostori se serve.
0b. Misurare su un telefono vero il costo del pelo (6 gusci entro 7 m; 14 entro 11 m sul computer).
3. Ombre a blocchi da vicinissimo.
4. Capelli e barbe nuovi: mai provati su un telefono vero.
5. Chiedere agli autori di Tuftwork (plugin GPL) la licenza delle acconciature prodotte.

## Tuftwork: come si ripete
I passi 1-6 in `tools/blender/tuftwork/` sono quelli usati dal vivo su `uomo_a`: misure del viso e nomi sono scritti dentro, da adattare a ogni testa.
- Il passo 1 vuole la figura già importata nella scena "Capelli prima e dopo".
- Con Blender in italiano va spento `use_translate_new_dataname` durante il caricamento dei preset (lo fanno i passi 2 e 3).
- Il passo 5 scrive anche una prima `barba.png`: il passo 6 va eseguito dopo.
- Se esiste `asset/capelli/<figura>.npz`, `persone.py` lo usa da solo. Poi: `comprimi-modelli`, `comprimi-texture`, `impostori.mjs - persone`.
