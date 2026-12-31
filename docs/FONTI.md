# Fonti e scelte

I contenuti (misure, posizioni, descrizioni) vengono solo dalla Bibbia e dalle pubblicazioni su wol.jw.org. Unica eccezione concordata: il rilievo, da dati altimetrici pubblici. I testi nell'app sono parafrasati; nessuna illustrazione è stata copiata.

Ogni voce è all'indirizzo `https://wol.jw.org/it/wol/d/r6/lp-i/<numero>`.

## Misure bibliche
Cubito usato: 44,5 cm.

| Elemento | Misura | Riferimento |
|---|---|---|
| Casa | 60 × 20 × 30 cubiti | 1Re 6:2 |
| Santissimo | cubo di 20 cubiti | 1Re 6:20 |
| Atrio | 20 × 10 cubiti; alto 20 oppure 120 secondo i manoscritti | 1Re 6:3; 2Cr 3:4 e nota |
| Stanze laterali | tre piani, larghe 5, 6 e 7 cubiti | 1Re 6:6 |
| Cherubini | alti 10 cubiti, ali di 5 | 1Re 6:23-27 |
| Colonne | 18 cubiti più capitello di 5, circonferenza 12 | 1Re 7:15, 16 |
| Mare | diametro 10 cubiti, alto 5, su 12 tori | 1Re 7:23-26 |
| Altare di rame | 20 × 20 × 10 cubiti | 2Cr 4:1 |
| Palco di rame | 5 × 5 × 3 cubiti | 2Cr 6:13 |
| Casa della Foresta | 100 × 50 × 30 cubiti | 1Re 7:2 |
| Portico delle Colonne | 50 × 30 cubiti | 1Re 7:6 |

## Pubblicazioni consultate
- Planimetrie e illustrazioni: 1001061228 (App. B8), 1200001397, 1102003128
- Tempio: 1200004359, 1959684, 1200000884 (Capitello), 1200003105 (Mare), 1200000575 (Bacino)
- Città: 1200001398 (cartina), 1200002436, 1200001131, 1200001617 (Porte), 1200002096, 1200003363
- Abiti: 1200001224 (Abbigliamento), 1200001943 (Copricapo), 2012175
- Dintorni: 1200001691 (Ghihon), 1200002606 (Chidron), 1200002031 (Innom), 1200001374 (En-Roghel), 1200004452 (Tofet), 1200003318 (Monte degli Ulivi), 1200003114 (Moria)

## Dalla cartina WOL
Tracciato delle mura, porte, palazzi, scalinata, tenda dell'Arca, canale e piscina sono ricavati dalla cartina, con scala x 0,39 e z 0,50 m per pixel. Controlli: Ghihon–En-Roghel 709 m (WOL: circa 700); cima di fronte al tempio 812 m (come WOL).

## Rilievo
Tessere altimetriche pubbliche "Terrarium" (AWS Terrain Tiles), livello 14, circa 8 m per pixel. Il terreno di oggi è stato corretto verso lo stato antico: valle del Tiropeon riscavata fino a 17 m, dorsale della Città di Davide rialzata fino a 11 m, terrazze spianate sotto i palazzi. **Queste correzioni sono stime.**

## Ipotesi
- Il tempio è posto alla Cupola della Roccia, che WOL indica come luogo probabile.
- Forma esatta del cortile interno, sale da pranzo, scale esterne, altezza del podio.
- Aspetto dei palazzi: la Bibbia dà le dimensioni di due soli edifici.
- Scala della porta est del grande cortile: ipotesi, serve a colmare il dislivello col terreno.
- Rete stradale: ipotesi. La cartina WOL segna mura, porte, palazzi e scalinata, ma nessuna strada. Quei punti sono fissi (`src/pianta.js`); gli assi li uniscono col percorso meno faticoso sul rilievo, le vie minori seguono i pendii e i vicoli a gradini le collegano (`src/strade.js`). I nomi delle vie sono nostri.
- Case, cortili, tende, torri e merli: riempimento illustrativo. Dei palazzi sono bibliche le pietre squadrate con i corsi di cedro (1Re 7:9-12); finestre, portici e merli sono illustrativi. Le case si nascondono con il comando "Case".
- Alcune porte sono note solo da Neemia, secoli dopo Salomone.
- Grande cortile: le stanze lungo le mura si ispirano a 1Cr 28:12, le porte rivestite di rame a 2Cr 4:9; numero, forma, posizione e fasce del lastricato sono illustrativi.
- Colonne e Mare: misure bibliche; proporzioni confrontate in sovrapposizione con la tavola B8, forme e dettagli originali.
- Erba, sassi, cespugli e invecchiamento dei materiali.
- Colori, incisioni nei dettagli, abiti e posa delle persone.
- Vegetazione: le specie e alcuni luoghi vengono dalle fonti (palme, mirti e olivi sul Monte degli Ulivi, Ne 8:15; terrazze coltivate e irrigate nella valle; giardino del re presso la Porta della Fonte, Ne 3:15; vite e fico di casa, 1Re 4:25; issopo sui muri, 1Re 4:33). La stagione scelta è la primavera, dopo le piogge. Posizione, numero e le altre specie (cipressi, lentisco, ginestra, salvia, mandorli, capperi) sono illustrativi.
- Percorsi dei racconti: le tappe sono bibliche, il tragitto fra una e l'altra è indicativo.

## Strumenti
Texture generate con Patina (`tools/patina`), modelli organici con Blender (`tools/blender`), three.js. Caratteri Alegreya e Alegreya Sans (licenza OFL).

## Persone

Da WOL (in sintesi):
- Tunica portata da uomini e donne, quella femminile probabilmente più lunga, quasi sempre con cintura; sopra, il mantello, un grande telo quadrato; stoffe colorate, a righe, a volte ricamate (1200001224).
- Frange e cordoncino blu all'orlo degli abiti: Nu 15:38-40 (1200001224, 2012175).
- La gente comune in genere non portava copricapi e all'occorrenza si copriva col mantello; copricapo proprio per i sacerdoti (1200001943).
- Uomini con barba curata e capelli di media lunghezza; capelli grigi segno di età (1200000590, 1200001821).

Illustrativo, senza fonte: i lineamenti (gli ebrei non lasciarono monumenti con la propria immagine, 1200000590), la carnagione, i colori precisi, le pose, il numero e la posizione delle persone, il velo così frequente fra le donne, i piedi scalzi dei sacerdoti.

## Risorse tecniche

- Corpi, volti, pelli, occhi, capelli e base delle barbe: MPFB 2.0.18 / MakeHuman, pacchetti "system assets", "skins02" e "bodyparts05" (CC0). Il programma MPFB è GPL e non è incluso nel progetto.
- Pelle dei volti, sopracciglia, ciocche di capelli e barba, iridi: dipinte con GPT Images sulle nostre teste 3D (`riferimenti/volti/PROMPT.md`, originali in `asset/volti`). Nessuna persona reale.
- Abiti, ciocche, sandali e oggetti: modellati e simulati per questo progetto (`tools/blender/persone.py`).

## Arredi, oggetti e animali

Le tavole in `riferimenti/` sono immagini generate (ChatGPT e Gemini): guidano forme e proporzioni, **non sono fonti**. Dove contrastano con la Bibbia vince la Bibbia.

| Oggetto | Dato biblico seguito | Scostamento dalla tavola |
|---|---|---|
| Carrelli | 4 × 4 × 3 cubiti, ruote 1,5, bacino 4; leoni, tori, cherubini (1Re 7:27-38) | base più alta e ruote più grandi |
| Altare di rame | 20 × 20 × 10 cubiti (2Cr 4:1) | lamine, chiodi, camminamento e rampa sono ipotesi |
| Cherubini | alti 10 cubiti, ali da 5 (1Re 6:23-26) | ali distese fino a toccarsi; volto e veste illustrativi |
| Candelabri | sette bracci, calici di mandorlo (Eso 25:31-37); dieci (1Re 7:49) | tre calici per braccio |
| Tavole | dieci (2Cr 4:8), 2 × 1 × 1,5 cubiti come nel tabernacolo (Eso 25:23) | gambe più alte, sei pani per pila (Le 24:6) |
| Arca, altare dell'incenso | Eso 25:10-22; 30:1-5 | pannelli e rosette illustrativi |
| Cortina | blu, porpora, cremisi, lino, cherubini (2Cr 3:14) | disegno illustrativo |
| Utensili | recipienti, palette, scodelle, forchettoni (1Re 7:45; 2Cr 4:16) | forme illustrative |
| Macina | a mano, a sella | la tavola mostrava una macina rotante, più tarda |

Tutto illustrativo: oggetti di case, cortili e tetti; mercato e anziani alle porte (idea da Ru 4:1, 2); spiazzi spianati dentro le porte; bandelle dei battenti (chiodi di ferro: 1Cr 22:3); capre, pecore, asini; muretti, vigne e fichi in valle.

## Strade: riscontri archeologici
- Via anulare parallela alle mura, con case addossate al muro, e vicoli radiali: schema tipico delle città di Giuda del IX-VII sec. a.E.V. (Beersheba, Tell en-Nasbeh, Tell Beit Mirsim, Bet-Semes). A Beersheba le vie sono larghe circa 2,5 m, con canalette per l'acqua piovana: https://en.wikipedia.org/wiki/Tel_Be'er_Sheva . A Gerusalemme non è dimostrata: qui è un'ipotesi per analogia, e quelle città sono in parte più tarde di Salomone.
- Canaletta sotto la via coperta da lastre: scarico monumentale del Ferro IIA tardo al parcheggio Givati, con il piano di strada sulle lastre: https://armstronginstitute.org/1567-another-iron-age-tunnel-revealed-in-the-city-of-david
- Il grande selciato a gradoni della Città di Davide è romano (anni 30 E.V. o dopo) e non è usato come modello: https://en.wikipedia.org/wiki/Stepped_street_(Jerusalem)
- Pietre di campo consumate invece di lastre squadrate, larghezze esatte e tracciati: ricostruzione illustrativa.

## Ghihon, canale e piscina
- Il canale lungo il Chidron (Età del Bronzo Medio) era scavato nella roccia, coperto in parte da lastroni e con uscite verso i campi: https://en.wikipedia.org/wiki/Gihon_Spring , https://en.wikipedia.org/wiki/Siloam_tunnel . Qui è mostrato in gran parte scoperto, per farlo vedere.
- La polla è spostata di 8-10 m a valle rispetto alla cartina, per staccarla dal sentiero della Porta delle Acque. Grotta, massi e sponde sono illustrativi.
