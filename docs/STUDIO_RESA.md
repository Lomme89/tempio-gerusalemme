# Studio della resa: da ENBSeries alle tecniche attuali

30 dicembre 2026. **Fatti:** colore (punto 10, senza HDR vero) e interni (punto 1; punto 3a; al posto della normale piegata, riflessi spenti nelle pieghe del rilievo). I candelabri sono calcolati tutti e dieci, non due a caso: solo dentro la sala il costo lo permette e non c'è grana. Il resto è solo studio. I costi indicati come "stima" non sono stati misurati qui.
Legenda fonti: [letta] pagina aperta; [ricerca] solo riassunto del motore di ricerca, da rileggere prima di usarla.

## Il vincolo: WebGL o WebGPU
Quasi tutto il nuovo in three.js esiste solo per WebGPURenderer (SSGI, SSR, TRAA, TAAU, raggi, luci a grappoli: già in `node_modules/three/examples/jsm/tsl`). Il progetto usa WebGLRenderer, con shader propri o `onBeforeCompile` in 11 file, che su WebGPURenderer vanno riscritti in TSL.
**Scelta consigliata:** restare in WebGL e portare gli algoritmi. Il passaggio a WebGPU è un lavoro a parte, da valutare dopo.

Due fatti del progetto semplificano molto: la scena è quasi tutta ferma, e a camera ferma si accumulano già 72 fotogrammi (gli effetti casuali si ripuliscono da soli).

## 1. Luci dalle fiamme
- **ENB:** luci da particelle e fuochi. **Oggi:** 4 luci puntiformi senza ombra.
- **Moderno:** MegaLights (Unreal, SIGGRAPH 2025): poche luci estratte a caso per pixel secondo l'importanza, costo fisso [ricerca]. Luci a grappoli: `ClusteredLighting` di three, solo WebGPU.
- **Per noi:** una luce per candelabro, con la visibilità calcolata una volta sola (sala e arredi sono fermi) in una texture array; per pixel 2 candelabri estratti a caso. Il tremolio cambia solo l'intensità, quindi non costa ombre nuove.
- **Sperimentale:** ReSTIR, riuso dei campioni fra pixel e fotogrammi. Eccessivo per una decina di luci.

## 2. Stabilità in movimento
- **Fatto (30/12/2026):** `moto` in `src/resa.js`: riproiezione dalla profondità, Catmull-Rom, limite a varianza in YCoCg, rifiuto delle zone scoperte, nitidezza finale fuori dalla storia. Il fumo si disegna dopo, quindi non lascia scie. Misura: `scripts/prova-moto.mjs`.
- **Oggi:** MSAA in movimento, accumulo solo da fermi.
- **Moderno:** TAA con storia filtrata Catmull-Rom e limite sui colori vicini; TAAU/FSR ricostruiscono da una risoluzione minore. `@pmndrs/upscaler` è solo WebGPU [letta].
- **Per noi:** riproiezione dalla sola profondità (la scena è ferma, non servono vettori di moto), con maschera per ciò che si muove. È la base che ripulisce i punti 3, 4, 5 e 9.
- **Sperimentale, scartato:** il port nel browser di DLSS 5 impiega 1–2 s a fotogramma e usa pesi estratti da una libreria trapelata [ricerca].

## 3. Riflessi
- **Oggi:** riflesso della sala da una cubemap, senza parallasse; niente riflessi degli oggetti.
- **Moderno:** la ricetta dei giochi [letta]: raggio GGX, piramide di profondità, mezza risoluzione, riuso dei raggi vicini, e ciò che manca riempito dalle sonde secondo la copertura. Frostbite: 2,19 ms in tutto su PS4 a 1600×900.
- **Per noi, in due passi:** (a) cubemap corretta a scatola: il Santo *è* una scatola, resa molto alta per poche righe; (b) SSR a mezza risoluzione solo su oro, rame e acqua.
- **Sperimentale:** raggi analitici contro la scatola più gli arredi in un BVH: riflessi esatti anche fuori schermo.

## 4. Raggi di luce e aria
- **Oggi:** prospettiva aerea analitica, fumo a particelle.
- **Moderno:** griglia 3D allineata alla vista (froxel) con rumore blu e storia temporale; un motore nativo dichiara 0,18 ms [ricerca].
- **Per noi:** marcia nella mappa d'ombra a mezza risoluzione con rumore blu: raggi da finestre e porta, pulviscolo, incenso. I froxel in WebGL2 si possono fare a strati, ma servono solo se vogliamo molte sorgenti nel fumo.

### Profondità del paesaggio (fatto, 30/12/2026)
- **Problema:** aria tarata su circa 37 km di visibilità e di colore fisso; terreno che finiva a 2,7 km con un bordo.
- **Aria (`mix` in `src/resa.js`):** densità che cala con la quota (integrale esatto), estinzione per canale, circa 12 km di visibilità, colore letto dal cielo dietro (cubo 64 px rifatto a ogni cambio d'ora), foschia bassa nelle valli la mattina. Non fisico di proposito: primi 500 m più limpidi, oltre 3 km l'aria pesa meno.
- **Lontananze (`src/lontananze.js`, `scripts/build-lontananze.mjs`):** due anelli di quote vere (±16 km a 160 m, ±75,6 km a 900 m), curvatura terrestre, sette centri abitati come sagome. Mar Morto a circa -395 m (stima, oggi è più basso). Colori del suolo e alberi sono inventati in modo plausibile; le quote no.
- **Sfocatura:** sotto il pixel, solo oltre 350 m. Una sfocatura vera farebbe sembrare tutto un plastico.
- Fonti: https://iquilezles.org/articles/fog/ · https://blog.runevision.com/2025/06/notes-on-atmospheric-perspective-and.html · https://diglib.eg.org/handle/10.1111/cgf14050 (Hillaire, solo riassunto)

## 5. Ombre
- **Fatto il contatto (30/12/2026):** 14 passi (8 con `?leggero`) fino a 140 m; toglie solo la luce del sole, grazie alla quota salvata in alpha da `src/luce.js`. Restano da fare le due cascate contro i picchi.
- **Oggi:** una mappa 4096 che segue la camera; ridisegnarla causa gran parte dei picchi.
- **Moderno:** ombre nello spazio schermo di Bend Studio (Days Gone), codice pubblico [letta la pagina, non il codice].
- **Per noi:** 12–16 passi nella profondità verso il sole: ciottoli, pieghe, foglie. Per i picchi: due cascate, quella lontana ridisegnata di rado.
- **Sperimentale:** virtual shadow maps, proposta aperta per three.js (PR 36080), legata al nuovo renderer [ricerca].

### Due mappe d'ombra, dissolvenze e impostor (fatto, 30/12/2026)

- Il taglio delle ombre a metà schermo era il bordo dell'unica mappa. Ora ce n'è una seconda, fissa, larga 2,7 km (0,66 m per punto): si ridisegna solo al cambio d'ora. È portata da una luce nera che gli shader non calcolano.
- I gradi di dettaglio si sovrappongono fra il 72% e il 100% della distanza, con rumore complementare che l'accumulo rende una sfumatura. In Direct3D i varying `flat` costavano 2 ms: evitarli. Lo scarto dei pixel sta solo nei materiali che sfumano (`SFUMA`): in tutti costava altri 2 ms.
- Impostor: 64 vedute per modello con colore, sagoma, normale, profondità, rugosità e maschere delle tinte, cotte coi materiali veri. Lo sguardo cerca la profondità in tre vedute (2 passi), poi il punto trovato riceve luce, ombra e profondità. 73 modelli, 19 MB. Limite noto: le righe dei mantelli diventano una tinta media.
- Riferimenti: Brucks (impostor ottaedrici), GPU Gems 3 cap. 21, arycama.github.io (parallasse e profondità del pixel), Instant Impostors per Blender.

## 6. Ombre delle nuvole
- **Rifatto (1/1/2027):** ora vengono dalle nuvole a volume (`src/nubi.js`, in fondo): ombra e nuvola coincidono davvero, e la corsia fra la città e il sole resta sgombra per scelta.
- **Moderno:** Beer shadow map da nuvole volumetriche; `@takram/three-clouds` funziona in WebGL ma è pesante: 60 fps su una 4090 in 4K al livello Ultra [letta].
- **Per noi:** la stessa funzione di nuvole del cielo proiettata sul terreno lungo il sole. Quasi gratis, e ombra e nuvola coincidono. Dà vita alle vedute dall'alto.

## 7. Luce attraverso foglie, stoffe, pelle
- **Fatto (30/12/2026):** `attraversa()` e `telo()` in `src/invecchia.js` per foglie, sagome lontane, tende e frasche. La peluria sui panni c’era già; il velo del tempio non è cambiato.
- **Oggi:** foglie con retroilluminazione semplice, SSS sulla pelle.
- **Moderno:** foglie con trasmissione fisica (Habel 2007, ancora il riferimento); stoffe con strato di peluria e trasmissione (SIGGRAPH 2024) e modello raggi-onde (SIGGRAPH Asia 2025), non pensati per il tempo reale [ricerca].
- **Per noi:** due lobi (riflesso + trasmesso) con spessore dalla trama, peluria ai bordi per lana e lino, trasmissione colorata per tende e velo.

## 8. Acqua
**Fatto** (`src/acque.js`): corrente a due fasi, rifrazione, assorbimento per lunghezza d'onda, caustiche, riflessi sullo schermo (esclusi da `?leggero`), schiuma dove il letto scende. Costo misurato: da 0 a 0,9 ms a 1600×900. Le strade nel terreno (`src/mappa-strade.js`) usano una mappa di distanza con unione morbida agli incroci e fusione per altezza fra terra e selciato.
- **Oggi:** superficie liscia opaca.
- **Moderno:** caustiche dal determinante jacobiano della rifrazione, calcolate per pixel [letta]; assorbimento per colore con la profondità.
- **Per noi:** onde piccole, fondo rifratto, rosso assorbito per primo, caustiche nel Mare di rame, nelle piscine e a Ghihon; riflessi dal punto 3.

## 9. Luce indiretta (skylighting e SSIL di ENB)
- **Fatto (31/12/2026):** maschera di visibilità a 32 settori in `src/resa.js` (`geo` + `ao`): spessore finito, il rimbalzo non attraversa ciò che è già coperto. Normale e profondità dei campioni in una texture a mezza risoluzione. Stessi campioni da fermo e in movimento, altrimenti fra le foglie l'ombra cambia. Tempi invariati entro 0,5 ms; errore in movimento città 2,32 -> 1,21, giardino 1,67 -> 1,55, strada 2,15 -> 2,07. `?senza=occlusione` la spegne. Manca la normale piegata per i riflessi.
- **Occhi (31/12/2026):** cornea ricostruita in `src/pelle.js` (direzioni da `sguardo()` in `src/persone.js`), più un punto di luce messo ad arte accanto alla pupilla. Prova: `scripts/viste-volti.mjs`.
- **Sonde con visibilità (three PR 35174):** ancora bozza, non pubblicata, dimostrata solo su WebGPU, fino a +53% di tempo di disegno. Da riguardare.
- **Prima:** occlusione e rimbalzo nello spazio schermo a 18 campioni, più sonde.
- **Moderno:** maschera di visibilità a bit (Therrien 2023), usata da `SSGINode`: gli oggetti sottili non oscurano tutto. Normale "piegata" per spegnere i riflessi nelle pieghe [letta].
- **Per noi:** sostituire il nostro calcolo con la maschera a bit e ricavarne la normale piegata: rilievi d'oro molto più leggibili.
- **Sperimentale:** Split Radiance Cascades (arXiv 2607.20384, ottobre 2026) [letto l'abstract]: rimbalzo 3D senza rumore, WebGPU.

## 10. Colore
Provato sui nostri fotogrammi HDR a pari luminosità media: `docs/studio_resa_colore.jpg`. Per ogni vista: in alto attuale (AgX) e Khronos Neutral, in basso GT7 e proposta mista.

- **Curva.** AgX porta l'oro verso il rosa-salmone. Neutral lo tiene saturo ma dà zone rosate sulle pareti. **GT7** (SIGGRAPH 2025, codice MIT) lavora su luminosità e tinta insieme: l'oro resta oro fino alle alte luci. Vincitore netto negli interni; in strada cielo più profondo e più contrasto.
- **Limite trovato:** sulla città al tramonto GT7 toglie saturazione (0,19 contro 0,23). Lì serve una correzione legata all'ora.
- **Esposizione locale** (griglia bilaterale più gaussiana, Ghost of Tsushima/Unreal; fusione di esposizioni di Wronski [letta]). Apre le ombre in strada, ma nella mia prova **appiattisce** la città: va usata a metà forza e legata alla scena.
- **Colore da pellicola:** saturazione sottrattiva (il colore pieno si scurisce invece di accendersi), luci calde e ombre fresche. La simulazione spettrale (spektrafilm, GPLv3) è lenta: usarla al più come riferimento visivo.
- **Correzione per ora del giorno:** alba, mezzogiorno, tramonto, notte, interno con fiamme; tabella 3D (LUT) interpolata, non un filtro unico.
- **Adattamento:** oggi l'esposizione è fissa per ora e luogo; misurarla dall'immagine, con limiti.
- **Bloom:** oggi soglia fissa (6). Meglio una piramide senza soglia a energia conservata, molto debole, con alone più ampio sulle fiamme.
- **HDR vero:** uscita per schermi HDR; GT7 la prevede. Sperimentale nel browser.

## 11. Altro dal confronto ENB / Community Shaders
La [tabella del progetto](https://github.com/community-shaders/skyrim-community-shaders/wiki) [letta] mostra cos'altro esiste:
- **Scintille sul metallo battuto** (Deliot-Belcour 2023): adatte a oro e rame martellati.
- **Superfici bagnate:** attorno al Mare, ai carrelli e a Ghihon.
- **Riflesso di pelle e capelli:** due lobi, anisotropo.
- **Profondità di campo:** solo in una modalità foto.
- Da evitare: aberrazione cromatica, sporco sull'obiettivo, grana forte. Fanno "filtro", non realismo.

## Ordine consigliato
1. **Colore:** GT7, correzione per ora, bloom, adattamento. Tocca ogni immagine, costo minimo.
2. **Interni:** cubemap a scatola, luci dei candelabri con ombre, normale piegata.
3. **Riproiezione temporale:** base per il resto.
4. **Esterni (fatti):** ombre delle nuvole, ombre di contatto, foglie e stoffe.
5. **SSR, raggi, acqua, scintille.**
Ogni effetto con il suo interruttore, tempo misurato prima e dopo, pesanti esclusi da `?leggero`. Margine: a 60 fps restano circa 9 ms in strada e 10 nel cortile (RTX 3060 Ti, 1600×900).

## Fonti
- Luce e riflessi in three.js: https://ben3d.ca/blog/building-the-aaa-lighting-pipeline-in-threejs · https://ben3d.ca/blog/how-games-do-screen-space-reflections
- MegaLights: https://advances.realtimerendering.com/s2025/content/MegaLights_Stochastic_Direct_Lighting_2025.pdf
- GT7: https://blog.selfshadow.com/publications/s2025-shading-course/ · https://github.com/mmarklar/gt7-tonemapper
- Esposizione locale: https://bartwronski.com/2022/02/28/exposure-fusion-local-tonemapping-for-real-time-rendering/
- Ombre nello schermo: https://www.bendstudio.com/blog/inside-bend-screen-space-shadows/ · virtual shadow maps: https://github.com/mrdoob/three.js/pull/36080
- Upscaler: https://github.com/pmndrs/upscaler · nuvole: https://github.com/takram-design-engineering/three-geospatial
- Maschera a bit: https://arxiv.org/abs/2301.11376 · Split Radiance Cascades: https://arxiv.org/abs/2607.20384
- Foglie: https://www.cg.tuwien.ac.at/research/publications/2007/Habel_2007_RTT/ · stoffe: https://research.nvidia.com/labs/rtr/publication/yu2025realistic/
- Caustiche: https://threejsdemos.com/demos/shaders/caustics · scintille: https://arxiv.org/abs/2306.05051 · pellicola: https://github.com/andreavolpato/agx-emulsion/
- ENB: https://stepmodifications.org/wiki/SkyrimSE:ENBSeries_INI_Guide/Effect · DLSS 5 nel browser: https://www.tomshardware.com/pc-components/gpus/modder-gets-nvidias-dlss-5-working-in-a-web-browser-using-webgpu-147mb-browser-port-runs-on-non-nvidia-gpus-and-macos-but-takes-two-seconds-per-render

## Capelli (31 dicembre 2026)

- **Velo:** ogni ciocca si toglie o si spinge sotto la stoffa intera, non vertice per vertice (era la causa dei gradini).
- **Luce:** tre riflessi per capello (R, TT, TRT) e luce diffusa fra le ciocche, sul modello di Karis 2016. Costanti ricordate dal codice di Unreal, non verificate sulle slide.
- **Costo:** con 10 persone entro 5 m, 7,3 ms contro 6,4 di prima.
- **Tuftwork 0.71 (Blender):** capelli e barba di `uomo_a` nel gioco. `asset/capelli/uomo_a.npz` contiene le strisce ricampionate (circa 53.000 triangoli, da 134.000), `capelli.png` e `barba.png` le ciocche; `tuft()` in `tools/blender/persone.py` le monta se il file della figura esiste. La lunghezza segue `barba` della figura. Costo invariato: 7,5 ms.
- Confronto: `docs/prima_dopo_capelli.jpg`.

## Ritmo, riflessi, ombre del fuoco (1 gennaio 2027)

- **Rumore da texture:** i valori di `N3` stanno in una texture 3D 64³; una lettura al posto di otto calcoli. Le rive del torrente usano già 16 texture, il massimo su molte schede: lì resta calcolato (`RUMORE_CALCOLATO`). Terreno normale 15, oro 14, contando anche le mappe d'ombra.
- **Risoluzione interna** (`src/ritmo.js`): 100, 85, 72 o 60%. Scende solo in movimento e solo se la scheda supera 14 ms; da fermi torna piena in meno di 0,2 s. La storia passa da una risoluzione all'altra (`conScala` in `src/resa.js`). Dove il tempo della scheda non si legge conta la durata dei fotogrammi.
- **`SENZA_SALE`:** i materiali che non stanno mai in un palazzo saltano i conti sulle lampade delle sale.
- **Fasci di sole a mezza risoluzione**, ricomposti secondo la profondità.
- **Riflessi** (`src/specchi.js`, non con `?leggero`): oro e rame riflettono il fotogramma precedente; fuori schermo resta il riflesso della sala. Lobo ristretto apposta, per togliere la grana: riflessi un po' più netti del vero. Le fiamme riflesse sono limitate, perché arrivano già come luce diretta.
- **Ombre del fuoco e delle lucerne:** 12 passi nella profondità. Proiettano ombra solo le cose inquadrate.
- **Non misurato:** il guadagno in ms. Qui il disegno è via software e conta quasi solo la geometria: tempi uguali a prima. Serve `?misura` su una scheda vera.

## Finiture dei materiali (1 gennaio 2027)

Tutte in `src/invecchia.js`, spente da `?leggero`.
- **Pietra, intonaco, terra:** luce diffusa per superfici ruvide EON (Portsmouth, Kutz, Hill 2025, https://arxiv.org/abs/2410.18026). La funzione è quella già inclusa in three 0.188, [letta] nel codice; l'articolo no.
- **Scintille su oro e rame:** faccette inclinate a caso, grandi almeno un punto dello schermo, che si attenuano con la distanza. L'idea viene da Deliot e Belcour 2023 [ricerca]; qui è una versione molto più semplice, non la loro conta statistica.
- **Pietra bagnata** attorno al Mare e ai carrelli: più scura, più lucida, liscia dove l'acqua ristagna. Principio da Lagarde, Water drop 3b [ricerca]; i valori sono scelti a occhio.
- **Penombra:** non serviva. Da fermi il sole viene già spostato entro il suo disco a ogni fotogramma.
- **Corretto:** mentre le sonde lavorano `n` resta fermo, e con esso il seme casuale: la grana dei riflessi si fissava. Ora il seme avanza sempre.

## Ricostruzione e occlusione (2 gennaio 2027)

- **Ricostruzione (`sale` in `src/resa.js`):** in movimento la scena si disegna all'80, 67, 58 o 50% per lato; la storia resta a piena risoluzione e raccoglie punti spostati ogni volta di una frazione (fino a 32 posizioni). Principio di TAAU e di SGSR 2 di Qualcomm (https://github.com/SnapdragonGameStudios/snapdragon-gsr, [letto il README]), codice nostro. Da fermi tutto come prima.
- **Trame:** con meno punti si leggono livelli più nitidi (`nitore`), scritto nei programmi solo quando cambia.
- **Misura** (via software, 384×240, strada, in movimento, al 50%): errore 2,14 contro 2,77 senza storia; dettaglio 2,67 contro 2,32 (immagine ferma: 3,87). A piena risoluzione l'errore in movimento è 1,28.
- **Orizzonti (`src/orizzonti.js`):** da Downs, Akenine-Möller, Séquin, "Occlusion Horizons for Driving Through Urban Scenery", I3D 2001 [ricerca, solo riassunto]. Nascondono solo case e terreno; mura e palazzi non contano ancora come ostacoli. Si guarda anche da 1,1 m più avanti nel verso in cui si cammina, così dietro gli angoli nulla compare in ritardo.
- **Misura:** su 36 punti nelle vie, triangoli delle schiere circa -45%, zero punti visibili tolti per errore (con la posizione falsata apposta il controllo li trova). Ricalcolo dell'orizzonte: circa 2 ms ogni metro percorso.

## Luce rimbalzata in città (1/1/2027)

- L'idea iniziale era calcolarla prima con Blender e scaricarla. Non serve: la città vista dall'alto è una mappa di quote (620×1220 m, 1 punto al metro) e i raggi si lanciano lì dentro, sulla scheda grafica, a ogni cambio d'ora. Niente da scaricare e vale per qualunque ora, non solo per quelle preparate.
- Griglia di 2 m (3 m sui telefoni), quattro altezze dal suolo, 192 raggi per punto (120 sui telefoni). Si tiene lo **scarto** dalla luce di un prato aperto, che i materiali già usano: colore e direzione. `resa.js` lo applica solo alla parte di luce che non viene dal sole.
- Un solo rimbalzo di sole, più una stima fissa dei successivi. Colori medi di intonaco e terra, non quelli di ogni casa. Case e muri contano, piante e tende no. Forza 0,55: a piena forza le vie in ombra diventavano troppo scure e arancioni.
- Cortile e tempio restano alle loro sonde.

## Nuvole a volume (1/1/2027)

- Base piatta a 1250 m, cime fino a 2750 m [scelta nostra: cumuli di bel tempo, non un dato storico]. Densità da rumore Perlin-Worley in 3D, come nei giochi recenti.
- Luce: assorbimento verso il sole e tre ordini di diffusione approssimati, ognuno più debole e meno direzionale.
- Il conto è pesante ma il cielo è fermo: si fa una volta per ora e resta un'immagine della cupola (4096×1024, 3072×768 sui telefoni). Poi bastano due letture per punto di cielo.
- L'immagine tiene luce del sole, luce del cielo, distanza e copertura: il colore lo mette il cielo.
- La luce ambiente usa ancora le nuvole piatte di Sky.

## Terreno a esagoni e mura come schermo (1/1/2027)

- Terreno: ogni esagono legge la stessa trama spostata e girata a caso (idea di Mikkelsen, JCGT 2022), ora anche per rilievo e ruvidezza, che prima non seguivano il colore. Due letture invece di tre, perché il peso minore si sottrae. Da vicino le pietre non si ripetono; da lontano cambia poco.
- Orizzonti: contano anche le mura, prese dall'alto una volta all'avvio. Dove c'è un vuoto sotto (porte, portici, tetti) la cella non vale come ostacolo: per questo i palazzi restano quasi tutti fuori. 36 punti provati, nessun punto visibile nascosto. Guadagno: di solito 0-6% di triangoli, fino all'80% accanto alle mura.

## Suono nelle sale (1/1/2027)

- Il suono di fuori entra dalle porte e dalle finestre di `reggia-pianta.js`, le stesse della luce (`src/acustica.js`). Modello a stanze e aperture come in Wwise [ricerca]: https://www.audiokinetic.com/en/blog/rooms-and-portals-with-wwise-spatial-audio . Anche Project Acoustics di Microsoft tratta le porte come passaggio graduale fra aperto e chiuso [ricerca].
- Vicino all'apertura passa quasi tutto; allontanandosi il livello scende, i toni alti spariscono (da 18 kHz a circa 1 kHz) e il suono si sposta dalla parte della porta.
- Livello di fondo e durata della coda dalla formula di Sabine, T = 0,161·V/A [ricerca]: https://www.montana.edu/rmaher/eele217_fl19/lectures/lecture_12a.html . Gli assorbimenti medi (0,06 e 0,14) sono una scelta nostra; la coda si ferma a 2,6 s.
- Coda: rumore che si spegne e si scurisce (Moorer), generato al momento, nessun file. Il riverbero è collegato solo dentro le sale.

## Schermata di caricamento

- **Attesa oltre i dieci secondi**: serve un avanzamento che cresce sempre, non un'animazione che gira, e si dice che cosa si sta facendo (Nielsen Norman Group, nngroup.com/articles/progress-indicators, letto solo nel riassunto di ricerca). Qui: cinque passi con nome, numero e una barra. La barra usa le durate dell'ultima visita sullo stesso apparecchio e non tocca mai la fine di un passo prima del tempo.
- **Programma occupato**: barra e alba sono transizioni di `transform` e `opacity`, che il browser può portare avanti anche mentre il programma prepara la scena. Se è la scheda grafica a essere occupata, possono fermarsi lo stesso.
- **Foto della scena al posto del disegno**: è la prima inquadratura vera. La camera tiene fisso l'angolo verticale, quindi un ritaglio centrato ad altezza piena coincide con il 3D fino a 2,4:1.
- **Forme di schermo**: foglio nel posto della pianta sul computer, in basso sul telefono dritto, di lato sul telefono coricato.
- **Fine vera**: si aspetta che la scheda grafica abbia finito il primo disegno (`fenceSync`), non solo che il programma l'abbia chiesto.

## Interfaccia agganciata (2/1/2027)

- **Problema**: sei riquadri separati con margini e ombre, sopra una scena a tutto schermo. Sembravano sospesi e coprivano il soggetto.
- **Regola**: un solo telaio. La scena finisce dove cominciano i comandi; `ui.js` misura barra e scheda e ridimensiona la scena (`--sotto`, `--fianco`), così il luogo scelto resta al centro di ciò che si vede.
- **Fonti** [ricerca, solo riassunto]: fogli dal basso larghi quanto lo schermo sul telefono (Material, material.io/components/sheets-bottom); ancorati al bordo e attenti a non coprire il contenuto che serve, non uno sopra l'altro (Nielsen Norman Group, nngroup.com/articles/bottom-sheet). La barra con la giornata è una scelta nostra.
- **Nomi**: cartellino, gambo e un punto piantato sul luogo.
- **Chromium**: un foglio del tutto opaco largo quanto la scena faceva ritagliare male il canvas (grigio in alto, visto con il disegno via software). `opacity: .999` lo evita.
- La condizione "schermo stretto" è in `mezzo.js` e, uguale, in `stile.css`.
- **Colori**: fondo di cedro scuro, scritte color lino, oro per le azioni, cremisi per ciò che è scelto (materiali di 1Re 6:15-22 e 2Cr 3:14; le tinte esatte sono una scelta nostra). Contrasto delle scritte sempre oltre 6 a 1.
- **Forme**: angoli di 10 px sui comandi, 20 px su fogli e scena, pillole per ora e versetti. La preferenza per le forme curve è documentata su oggetti e linee (Bar e Neta 2006; Palumbo 2017) [ricerca, solo riassunto], non sulle interfacce: qui è soprattutto gusto.
- **Icone**: sempre con la scritta accanto, perché poche sono davvero universali (Nielsen Norman Group, nngroup.com/articles/icon-usability) [ricerca, solo riassunto]. Lucide, licenza ISC in `docs/licenze/lucide.txt`; Tempio, città, casa con scala esterna e Monte degli Ulivi sono disegnate qui, con i tetti piani.
- **Altre finiture**: elenco e testi sfumano dove continuano, i fogli salgono dalla barra, i tasti cedono un po' sotto il dito. Con "riduci movimento" niente animazioni.

## Nuvole, alba, tramonto, luna
- **Mappa del tempo** (Schneider, Nubis, SIGGRAPH 2015-2022 [ricerca, solo riassunto]): l'altezza delle nuvole si calcola una volta per ora in una mappa 1024x1024, poi ogni passo del raggio la legge.
- **Tre strati**: cumuli a volume (in file lungo il vento, con batuffoli piccoli fra i grandi), pecorelle a 4,3 km, cirri a 8,2 km. Quantità diversa per ogni ora (`GIORNATA` in `nubi.js`): è una scelta verosimile, non un dato per Gerusalemme, che non ho trovato.
- **Aria vera** (Hillaire, EGSR 2020 [ricerca, solo riassunto]; coefficienti dal metodo): sotto i 19° di sole subentra al cielo di three, sotto gli 8° lo sostituisce. Ne escono da soli arco rosso, ombra della terra e fascia rosa opposta, e nuvole alte ancora accese quando a terra il sole è già sceso.
- **Aggiustamenti a occhio**: forza del cielo al calare del sole (`FORZA`, per l'adattamento dell'occhio), riporto al blu del crepuscolo, polvere 0,7 al mattino e 1,5 la sera.
- **Luna**: piena piatta, senza bordo scuro; mari e crateri chiari alle loro coordinate (a memoria, non riverificate), nord verso la stella polare; arancio e schiacciata all'orizzonte. Disco di un terzo più grande del vero; sole circa il doppio del vero.

## Volti più vivi
- **Che cosa fa sembrare vivo un volto fermo:** soprattutto gli occhi, poi la bocca (Looser e Wheatley 2010 [ricerca, solo riassunto]); un volto con un'espressione più di uno neutro (Bowling e Banissy 2017 [ricerca, solo riassunto]).
- **Sguardo** (`animo` in `persone.js`): chi ha qualcuno davanti entro 3,4 m lo guarda negli occhi, chi lavora guarda le mani. Il bulbo gira nello shader, i due occhi convergono, le palpebre seguono.
- **Espressioni** (`ESPR` in `tools/blender/persone.py`, unite da `espressioni.py`, file `.espr`): sorriso con gli occhi (AU12 + AU6), chi parla, sopracciglia, palpebre. Labbra solo dischiuse: il modello non ha denti né lingua.
- **Errore da non rifare:** la prima versione aveva espressioni forti e asimmetriche, sommate a quelle già nei modelli e alla variazione dei lineamenti: ghigni e occhiate oblique. Ora sono simmetriche e deboli, lo sguardo laterale si ferma a 0,20 rad, i lineamenti variano il 40% in meno. Controllare sempre molti volti insieme, partendo dai casi estremi, non pochi ritratti.
- **Occhi:** bianco rosato verso gli angoli, ombra della palpebra, bordo scuro dell'iride, punto di luce più piccolo.
- **Pelle:** fronte più gialla, guance, naso e orecchie più rossi, mento più freddo (zone dei ritrattisti; Gurney avverte di non prenderle per regola [ricerca, solo riassunto]). Valori a occhio.
- Per rifarle: `ESPR=1` con `persone.py`, poi `espressioni.py` con i vertici `pelle` letti dal sito.
- **Guance e occhi storti, la causa:** MPFB cercava i parametri col nome abbreviato e rendeva il primo file che cominciava così: a sinistra «decr», a destra «incr». Differenza fra i due lati fino a 10 mm sulle guance e 4,7 mm attorno agli occhi; ora al massimo 0,5 e 1,6 mm (`parametro` e `raddrizza` in `umani.py`). Anche la variazione `zigomi` nei GLB era storta.
- I GLB non sono stati rifatti: la correzione sta nei file `.espr` (serie `base` e `zigomi`) e si applica al caricamento, fino a dove vale la figura vicina. **Se si rifanno i GLB con `persone.py`, la serie `base` va tolta**, perché il corpo nasce già diritto.

## Capelli, barbe e teste dei bambini
- **Uomini e ragazzo:** le strisce fatte con Tuftwork su `uomo_a` trapiantate su ogni testa (stessa maglia, quindi ogni striscia segue la pelle su cui nasce). Lunghezze in `CHIOMA`, barba da `FIG`.
- **Donne:** riga in mezzo e capelli raccolti sulla nuca, sempre sotto il velo. Sotto la riga c'è uno strato pettinato all'indietro, e le ciocche partono dal 5% del disegno: prima è quasi trasparente e lasciava una pelata. **Bambina:** treccia appoggiata alla tunica. Scelta nostra, non documentata. Strisce a strati, peluria corta all'attaccatura (pratica comune nei giochi [ricerca, solo riassunto]).
- **Sopracciglia** a peli singoli (a bambini, `donna_a`, macinatrice e tessitrice basta quello dipinto sulla pelle); solo ciglia superiori: quelle inferiori facevano una riga di trucco.
- **Come si rifà:** `persone.py` con `ESPR=1`, `espressioni.py`, `capelli.py`; il foglio con `foglio_pelo.py` (poi KTX2 ETC1S, 2048 e 256, `asset/capelli/foglio.png`). Nei GLB il pelo non c'è più (`togli_pelo.py`); i vecchi `asset/modelli/persone/*_pelo.webp` non servono.
- **Attaccatura** (`attaccatura`): peli sottili che si diradano verso la pelle, per non avere un taglio netto. Ai bambini è abbassata di uno o due centimetri.
- **Frangia** (`FRANGIA`): corta e irregolare per bambino, `uomo_b` e guardia; poche ciocche aperte sulla riga per bambina, `donna_a` e tessitrice. Scelta nostra, non documentata.
- **Teste dei bambini** (`RITOCCO` in `umani.py`): larghezza agli zigomi da 13,6 a 12,7 cm (bambino) e da 13,0 a 12,1 (bambina), fronte più bassa, sottogola tolto. Valori a occhio contro gli adulti: le tabelle di Farkas non erano raggiungibili.
- **Grana dei capelli**: la soglia casuale segue `resa.passi`, non `resa.n`. `n` resta fermo mentre si calcolano sonde, rimbalzo e nuvole, e la trama si fissava in puntini. Il corpo della ciocca è pieno, sfumano solo le punte, se no la barba è trasparente.
- **In movimento**: bordo largo un punto sui campioni del multicampionamento (alpha to coverage, [Golus](https://bgolus.medium.com/anti-aliased-alpha-test-the-esoteric-alpha-to-coverage-8b177335ae4f) [ricerca, solo riassunto]).
- **Ciocche specchiate**: le normali escono sempre dalla testa (`faceDirection` a 1): prima metà barba era illuminata al contrario.
- **Figure fra 10 e 42 m** (7 sui telefoni): `comprimi-modelli.mjs` le ricava da stoffa vicina, viso con la sua trama e ciocche scelte da `.pelo`. Prima una tunica aveva un centinaio di triangoli. Le strisce di `.espr` e `.pelo` vanno quindi rigenerate prima dei modelli. Oltre 42 m restano le vedute di prima: lì un centimetro è meno di mezzo punto.
- **Stoffa**: `tools/blender/stira.py` distende sui GLB di `asset/modelli/persone` i triangoli ripiegati dalla vita alle spalle e chiude i buchini; poi `comprimi-modelli.mjs persone` e `togli_pelo.py`.
- **Costo** (disegno via software, 11 persone vicine, versione leggera, stesso punto): persone 1,31 milioni di triangoli nella versione del 1 gennaio, circa 0,8 adesso; circa 290 ms contro 250 a fotogramma. Da rimisurare su una scheda vera.

## Copia sul dispositivo (sito installato come app)
- Solo in app (`src/app.js`): nel browser non si registra niente e non si occupa spazio. Il pulsante in «Mostra» invita a installare, poi dice quanto è stato salvato.
- `src/sw.js` riconosce ogni file dall'impronta del contenuto, scritta da `vite.config.js` durante `npm run build`. Dopo una pubblicazione si riscaricano solo i file cambiati; quelli interrotti o di un'altra versione non vengono conservati.
- Subito si salvano pagina e programma; il resto a scena aperta, due file alla volta. Su rete cellulare (se il browser lo dice) o con il risparmio dati si aspetta un tocco.
- La versione nuova si prepara alla prima apertura dopo la pubblicazione e parte alla seguente, o toccando «Versione nuova pronta».
- Provato con un server che imita GitHub Pages: prima apertura, copia interrotta e ripresa, server spento, aggiornamento. Mai provato su un telefono vero.

## Verde: erba, alberi, boschi, campi (2/1/2027)
- **Una sola mappa della campagna** (`src/campagna.js`): appezzamenti di circa 60 m con confini irregolari; pendenza, esposizione e distanza dalla città decidono fra cereali, uliveto, pascolo, macchia e bosco. La leggono semina, erba e colore del terreno, quindi da vicino e da lontano si vede la stessa campagna.
- **Boschi cresciuti, non sparsi**: i semi cadono vicino alla madre, le chiome crescono e dove si toccano muore la pianta più debole, da [Deussen e altri, SIGGRAPH 1998](https://algorithmicbotany.org/papers/ecosys.sig98.html). Circa 15.000 semi per cinque generazioni; il conto si fa a ogni apertura (mezzo secondo su un computer).
- **Alberi a rametti**: `tools/blender/foglio_foglie.py` disegna 16 rametti, `piante.py` li monta in ritagli di 4 triangoli. Un ulivo vicino passa da circa 18.000 a 5.500-8.600 triangoli ed è più folto. A media distanza il 40% dei ritagli, ingranditi: l'idea è di [Cook e altri, SIGGRAPH 2007](https://graphics.pixar.com/library/StochasticSimplification) (letto solo il riassunto, il sito non si apriva). Le riduzioni del foglio conservano la copertura, da [Castaño](https://ludicon.com/castano/blog/articles/computing-alpha-mipmaps/).
- **Lontano**: oltre 230 m (90 m i cespugli) una sola veduta dell'impostor e due letture di texture invece di una quindicina (`LONTANO` in `src/impostori.js`).
- **Erba** (`src/suolo.js`): fili curvi entro 11 m, poi triangoli singoli, meno e più larghi; spariscono uno per uno, non tutti insieme ([Jahrmann e Wimmer, I3D 2017](https://www.cg.tuwien.ac.at/research/publications/2017/JAHRMANN-2017-RRTG/)). La tinta alla radice è la stessa funzione del terreno (`PRATERIA`). Cereali in file, con spighe.
- **Ombra a reticolo**: col sole radente i pendii si facevano ombra da soli; margine più ampio per terreno ed erba (`ombraRadente`).
- **Rifare le vedute**: `CHROMIUM=/percorso/chromium node scripts/impostori.mjs - piante`, col server su 5190 e `ktx` nel percorso.
- **Triangoli** (leggera, 640x420): prato, piante da 702.000 a 312.000, erba da 541.000 a 512.000; collina, piante da 43.000 a 33.000, erba da 179.000 a 118.000. Tempi da rimisurare su una scheda vera.
- Da leggere: [Bruneton e Neyret, foreste in tempo reale (2012)](https://inria.hal.science/hal-00650120), per la luce sui boschi lontani.

## Mura, porte, luoghi e attacco a terra (2/1/2027)
- Trame ripetute. Le mura sono lunghe e la stessa pietra chiara tornava ogni 8 m. La fusione fra copie (Heitz e Neyret 2018; Mikkelsen, JCGT 2022) va bene per trame disordinate, ma su pietre e mattoni le sdoppia: lo notano Lutz e altri. Qui ogni zona legge la trama con uno scorrimento diverso e, dove due zone si toccano, non si sfuma: vince la copia più alta, così il confine segue quasi sempre i giunti (`VARIA` in `src/invecchia.js`).
- Copie dello stesso modello (case, merli, cantonali): ognuna prende un altro pezzo di trama, scelto dalla sua posizione. Torri a intervalli disuguali, cantonali di misure diverse, colori delle case fra terra e calce.
- Mura (`src/cinta.js`): tratti tagliati a mitra, con la trama che prosegue da uno all'altro. Prima si accavallavano e ogni 7 m si vedeva una riga.
- Attacco a terra (`src/piede.js`): la mappa delle strade tiene anche la distanza dalla costruzione più vicina. Il terreno la usa per la striscia di terra battuta e l'ombra ai piedi dei muri, l'erba per non nascere dentro le case e infittirsi fuori lungo le mura. I muri leggono la quota del terreno davanti a loro: fango e polvere partono da lì, anche sui pendii. Pietre cadute lungo le mura.
- Corretto `src/schiera.js`: se cambiava solo la presenza della prima copia di un gruppo, i dati non si aggiornavano e l'oggetto poteva sparire.
- Costo, a parità di veduta: triangoli quasi invariati (strada 7,4 milioni contro 7,5; mura 3,2 contro 3,0). I tempi con disegno via software sono troppo irregolari per un confronto. Da misurare su una scheda vera.
