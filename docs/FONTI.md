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
- Lastricato bagnato attorno al Mare e ai carrelli: la Bibbia dice che i sacerdoti si lavavano al Mare e che nelle conche si sciacquavano le offerte (2Cr 4:6); le chiazze a terra e la loro estensione sono una deduzione.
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

## Notte e raggi di luce
| Che cosa si vede | Fonte | Parte illustrativa |
|---|---|---|
| Luna piena | la festa del settimo mese, etanim (1Re 8:2); luna piena per il giorno della festa (Sl 81:3) | la data di metà mese vale per tutte le notti |
| Stelle | Gb 38:31, 32 nomina costellazioni come Chima e Chesil | catalogo Hipparcos fino alla magnitudine 5,6, portato al 1026 a.E.V. con la sola precessione |
| Fuoco acceso sull'altare di notte | non doveva spegnersi (Le 6:12, 13) | quanto illumina il cortile |
| Persone nel cortile di notte | chi stava di notte nella casa di Geova (Sl 134:1); cantori in servizio giorno e notte (1Cr 9:33) | numero e posizioni |
| Candelabri accesi | dalla sera alla mattina (Eso 27:20, 21); ogni sera (2Cr 13:11) | di giorno restano accesi solo per scelta visiva |
| Lucerne nelle case | la lampada che non si spegne di notte (Pr 31:18) | quali case, e che siano meno a notte fonda |
| Fumo sull'altare dell'incenso | mattina e crepuscolo (Eso 30:7, 8) | si vede a ogni ora |
| Finestre a strombatura | 1Re 6:4 | misure, e il lato largo verso l'interno: il testo non dice da che parte |

I fasci di sole seguono la posizione vera del sole: nel Santo entra dalle finestre a sud fra le 10 e le 14 circa. La loro intensità è accentuata.
Catalogo delle stelle: d3-celestial 0.7.35 di Olaf Frohn (BSD-3-Clause, testo in `docs/licenze/d3-celestial.txt`), ricavato da Hipparcos; conversione in `scripts/build-stelle.mjs`.

## Strumenti
Texture generate con Patina (`tools/patina`), modelli organici con Blender (`tools/blender`), three.js. Caratteri Alegreya e Alegreya Sans (licenza OFL).

## Persone

Da WOL (in sintesi):
- Tunica portata da uomini e donne, quella femminile probabilmente più lunga, quasi sempre con cintura; sopra, il mantello, un grande telo quadrato; stoffe colorate, a righe, a volte ricamate (1200001224).
- Frange e cordoncino blu all'orlo degli abiti: Nu 15:38-40 (1200001224, 2012175).
- La gente comune in genere non portava copricapi e all'occorrenza si copriva col mantello; copricapo proprio per i sacerdoti (1200001943).
- Uomini con barba curata e capelli di media lunghezza; capelli grigi segno di età (1200000590, 1200001821).

Illustrativo, senza fonte: i lineamenti (gli ebrei non lasciarono monumenti con la propria immagine, 1200000590), la carnagione, i colori precisi, le pose, il numero e la posizione delle persone, il velo così frequente fra le donne, i piedi scalzi dei sacerdoti.

### Pose e mani

Ogni braccio parte dalla presa: si decide dove la mano tocca l'oggetto e da lì si ricavano polso, gomito e spalla (`tools/blender/ossa.py`).
- Dita: le falangi si piegano insieme. Uno studio su cadaveri misura circa 0,7 gradi alla terza articolazione per ogni grado alla seconda, con ampia variabilità (0,692 ± 0,358): J Orthop Surg Res 2008, 3:27, https://link.springer.com/doi/10.1186/1749-799X-3-27 (letto nel riassunto del motore di ricerca).
- Mani a riposo: morbide e piegate dal proprio peso, idea da Neff e Seidel, *Modeling Relaxed Hand Shape for Character Animation*, AMDO 2006, https://www.cs.ucdavis.edu/~neff/papers/amdo.html (letto il riassunto; il loro modello fisico non è riprodotto).
- Presa: ogni dito si chiude finché tocca l'oggetto; il pollice si oppone. Tecnica comune dell'animazione, come la torsione distribuita lungo l'avambraccio e la catena a due ossa per il braccio.
- Limiti degli angoli di gomito, polso e avambraccio: valori di buon senso scelti da noi, usati solo come avviso.

Gesti e mestieri da WOL e dalla Bibbia:

| Figura | Dato seguito | Illustrativo |
|---|---|---|
| Donna con la giara | sulla spalla (Ge 24:15, 45) | forma della giara |
| Uomo col sacco | Ge 42:25-27 | sacco sulla spalla |
| Anziano | bastone in mano (Zac 8:4) | |
| Seduto alla porta | Ru 4:1, 2 | |
| Sacerdoti | legna e bacini per l'altare (Le 1:5, 7; 6:12) | fattura degli oggetti |
| Macinatrice | macina a sella: in ginocchio dietro la pietra, tenuta con tutt'e due le mani; lavoro quotidiano delle donne (1200003060; Eso 11:5; Isa 47:1, 2) | una per cortile |
| Vasaio | seduto al tornio, vaso formato con le mani (1200003537; Ger 18:3, 4) | il tornio a due ruote è detto un'aggiunta successiva: al tempo di Salomone è un'ipotesi. Vicino alla valle di Innom per Ger 19:2 |
| Tessitrice | la donna che lavora lana e lino (Pr 31:13, 19) | telaio verticale a pesi, gesto delle mani |
| Mercante | bilancia a due piatti appesa a una corda (1200003850; Le 19:36; Pr 11:1) | argento e peso di pietra sui piatti |
| Pastore | verga, veste in cui avvolgersi (1200004016; 1Sa 17:34, 40; Sl 23:4) | un pastore per gregge |
| Guardia | guardia del re (2Sa 23:23); guardie alla porta con scudi di rame sotto Roboamo, al posto di quelli d'oro di Salomone (1Re 14:26-28) | scudo di cuoio con umbone, lancia, abito |

## Risorse tecniche

- Corpi, volti, pelli, occhi, capelli e base delle barbe: MPFB 2.0.18 (2.0.19 per le pose attuali) / MakeHuman, pacchetti "system assets", "skins02" e "bodyparts05" (CC0). Il programma MPFB è GPL e non è incluso nel progetto.
- Pelle dei volti, sopracciglia, ciocche di capelli e barba, iridi: dipinte con GPT Images sulle nostre teste 3D (`riferimenti/volti/PROMPT.md`, originali in `asset/volti`). Nessuna persona reale.
- Abiti, ciocche, sandali e oggetti: modellati e simulati per questo progetto (`tools/blender/persone.py`).
- Pelo degli animali visti da vicino (`src/pelo.js`): gusci e pinne, da Lengyel, Praun, Finkelstein e Hoppe, «Real-Time Fur over Arbitrary Surfaces», 2001 (https://hhoppe.com/proj/fur/); riflesso lungo il pelo secondo Kajiya e Kay, 1989. Non abbiamo trovato una descrizione di Rockstar del pelo di Red Dead Redemption 2.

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

Tutto illustrativo: oggetti di case, cortili e tetti; mercato e anziani alle porte (idea da Ru 4:1, 2); spiazzi spianati dentro le porte; bandelle dei battenti (chiodi di ferro: 1Cr 22:3); muretti, vigne e fichi in valle.

## Abiti
Fonte principale: WOL, *Perspicacia*, «Abbigliamento» (1200001224), con la sua tavola. Nessun capo di Gerusalemme del X secolo a.E.V. è conservato: tagli, colori e pieghe sono una ricostruzione.

| Capo | Che cosa seguiamo | Chi lo porta nella scena |
|---|---|---|
| Kuttòneth (tunica) | mezze maniche o maniche lunghe, al ginocchio o alla caviglia; più corta per chi lavora | tutti |
| Me'il | senza maniche, sopra la tunica, spesso aperto davanti (1Sa 2:19; 15:27; 18:4; 24:4) | un uomo, l'anziano |
| Simlàh (mantello) | rettangolo di stoffa sulla spalla sinistra, braccio destro libero; tolto per lavorare | un uomo, il pastore |
| Cintura o fascia | stoffa ripiegata, annodata davanti | quasi tutti |
| Scialle della donna | sul capo, lungo dietro le spalle (Ge 24:65; 38:14) | le donne |
| Frange e cordoncino blu | sull'orlo del manto (Nu 15:38-41; De 22:12) | gli uomini con il manto |

Lana e lino, tinte e righe: Gdc 5:30. Lunghezze esatte, disegno delle righe e nodo sono ipotesi.

## Animali
Modelli in `tools/blender/animali.py`, pelo in `src/pelo.js`. Le voci sono di *Perspicacia* su WOL. Pose, numeri e posti nella scena sono illustrativi.

| Animale | Che cosa seguiamo | Dove sta |
|---|---|---|
| Capra (1200001726) | capra siriaca: orecchie lunghe e pendenti, corna curve all'indietro, di solito nera; le macchiate erano l'eccezione (Ge 30:32, 35) | cortili, pascoli |
| Pecora (1200003981) | razza dalla coda larga e grassa (Eso 29:22; Le 3:9), per lo più bianca (Ge 30:32); agnello allevato in casa (2Sa 12:3) | pascoli, cortili, Porta delle Pecore (Ne 3:1) |
| Asino (1200000440) | criniera corta, orecchie lunghe, ciuffo in fondo alla coda | strade, porte, cortili |
| Mula (1200003132) | cavalcatura reale (2Sa 13:29; 1Re 1:33) | casa del re, Porta dei Cavalli |
| Cavallo (1200002083) | 1Re 10:26, 28 | casa del re, Porta dei Cavalli |
| Dromedario (1200000871) | carovana con balsamo, oro e pietre (1Re 10:2) | dentro due porte |
| Bue (1200000838) | bestiame per il lavoro e i sacrifici (1Re 8:63) | pascoli |
| Cane (1200001209) | randagio, in cerca di avanzi (Eso 22:31; 1Re 14:11; Sl 59:6, 14, 15) | strade, porte |
| Colombe e piccioni (1200001216, 1200003483) | piccione selvatico (Isa 60:8) | piazze, cortili, tetti |
| Pavone (1200003410) | portato dalle navi di Tarsis (1Re 10:22) | cortile della casa del re |

- Ipotesi: la razza degli animali del tempo di Salomone non è documentata in dettaglio; la pecora segue l'awassi di oggi. Dove sostassero carovane, cavalli e pavoni non è scritto.
- Riscontro archeologico sugli animali nella Gerusalemme dell'Età del Ferro: L. Sapir-Hen, Y. Gadot, I. Finkelstein, «Animal Economy in a Temple City and Its Countryside» (https://cris.haifa.ac.il/en/publications/animal-economy-in-a-temple-city-and-its-countryside-iron-age-jeru/). Le nostre proporzioni fra specie non ne derivano.

## Strade: riscontri archeologici
- Via anulare parallela alle mura, con case addossate al muro, e vicoli radiali: schema tipico delle città di Giuda del IX-VII sec. a.E.V. (Beersheba, Tell en-Nasbeh, Tell Beit Mirsim, Bet-Semes). A Beersheba le vie sono larghe circa 2,5 m, con canalette per l'acqua piovana: https://en.wikipedia.org/wiki/Tel_Be'er_Sheva . A Gerusalemme non è dimostrata: qui è un'ipotesi per analogia, e quelle città sono in parte più tarde di Salomone.
- Canaletta sotto la via coperta da lastre: scarico monumentale del Ferro IIA tardo al parcheggio Givati, con il piano di strada sulle lastre: https://armstronginstitute.org/1567-another-iron-age-tunnel-revealed-in-the-city-of-david
- Il grande selciato a gradoni della Città di Davide è romano (anni 30 E.V. o dopo) e non è usato come modello: https://en.wikipedia.org/wiki/Stepped_street_(Jerusalem)
- Pietre di campo consumate invece di lastre squadrate, larghezze esatte e tracciati: ricostruzione illustrativa.

## Ghihon, canale e piscina
- Il canale lungo il Chidron (Età del Bronzo Medio) era scavato nella roccia, coperto in parte da lastroni e con uscite verso i campi: https://en.wikipedia.org/wiki/Gihon_Spring , https://en.wikipedia.org/wiki/Siloam_tunnel . Qui è mostrato in gran parte scoperto, per farlo vedere.
- La polla è spostata di 8-10 m a valle rispetto alla cartina, per staccarla dal sentiero della Porta delle Acque. Grotta, massi e sponde sono illustrativi.

## Palazzi reali
Modulo `src/reggia.js`, pianta in `src/reggia-pianta.js`, arredi in `tools/blender/reggia.py`. La posizione degli edifici viene dalla cartina WOL.

### Che cosa dice il testo
| Cosa | Dato | Fonte |
|---|---|---|
| Casa della Foresta | 100 × 50 × 30 cubiti, quattro file di colonne di cedro, travi e rivestimento di cedro sopra 45 (15 per fila), tre ordini di finestre una di fronte all'altra, porte a riquadri | 1Re 7:2-5; WOL 1200002096 |
| Portico delle Colonne | 50 × 30 cubiti, davanti un portico con colonne e tettoia | 1Re 7:6 |
| Portico del Trono, o del Giudizio | rivestito di cedro dal pavimento alle travi | 1Re 7:7 |
| Casa del re e casa della figlia del faraone | nell'altro cortile; fattura simile al Portico del Trono | 1Re 7:8 |
| Muratura | pietre di 8 e 10 cubiti nelle fondamenta, pietre segate dentro e fuori; cortile con tre file di pietre e una di travi di cedro | 1Re 7:9-12; WOL 1200003363 |
| Scudi | 200 grandi e 300 piccoli, d'oro, nella Casa della Foresta; con loro i vasi d'oro puro. Il modulo li conta e si ferma se non tornano | 1Re 10:16, 17, 21 |
| Trono | avorio rivestito d'oro, sei gradini, baldacchino rotondo dietro, braccioli con due leoni accanto, dodici leoni sui gradini, sgabello d'oro | 1Re 10:18-20; 2Cr 9:17-19 |
| Tavola del re | cibi, posti dei servitori, coppieri, coppe d'oro | 1Re 10:5, 21 |
| Strumenti a corda | cetre | 1Re 10:12 |
| Guardie | alla porta della casa del re | 1Re 14:27, 28 |
| Casa di Davide | di cedro, fatta dagli artigiani di Hiram | 2Sa 5:11; 7:2 |

### Riscontri archeologici (fuori dal testo biblico)
- Capitelli a volute: esemplare della Città di Davide, circa 1,27 × 0,63 × 0,42 m, misure usate per il modello. La sua data è discussa: di solito è posto fra il IX e il VII secolo a.E.V. (https://armstronginstitute.org/258-proto-aeolic-capital-points-to-king-davids-palace)
- Testate di travi a gruppi di tre e porte a riquadri rientranti: modellino in pietra di Khirbet Qeiyafa, circa 1020-980 a.E.V. Garfinkel e Mumcuoglu vi leggono i 45 elementi di 1Re 7:3 come 15 gruppi di tre. Nella scena i gruppi di tre ornano tutte le cornici; sono un motivo, non quel conteggio. (https://armstronginstitute.org/1007-triglyphs-another-new-style-of-monumental-architecture)
- Parapetti di finestra a colonnine: Ramat Rahel e Armon HaNatziv, VIII-VII secolo a.E.V., quindi più tardi. (https://armstronginstitute.org/1006-ashlars-and-capitals-a-new-style-of-monumental-architecture)
- Portico a colonne fra due ante e basi a foglie: palazzi levantini di tipo *bit-hilani*, per esempio Tell Tayinat. (Wikipedia, "Bit-hilani", "Tell Tayinat")
- Avori intagliati sui mobili: avori levantini e fenici ritrovati a Nimrud, IX-VIII secolo a.E.V. (Wikipedia, "Nimrud ivories")

### Ipotesi
- Cortile scoperto al centro della Casa della Foresta: è una delle ricostruzioni che WOL riporta. Le 45 sono intese come stanze, 15 per ordine; il testo può riferirsi alle travi o alle colonne. Le quattro file seguono l'ebraico (la Settanta ne ha tre); quindici colonne per fila sono un'ipotesi.
- Dimensioni e facciata della sala del trono, disposizione delle stanze nelle case del re, di Davide e della figlia del faraone, piani superiori, merli, torri alle porte dei recinti, giardini, vasca.
- Dove fossero appesi gli scudi e disposti i vasi. L'armeria con le lance si ispira a Isa 22:8, più tardo.
- Leoni del trono: il testo ne dà numero e posto, non la forma. Il modello segue il sigillo di Sema, servitore di Geroboamo, trovato a Meghiddo nel 1904 (VIII secolo a.E.V., quindi dopo Salomone): corpo asciutto, criniera a fasce con collare attorno al muso, fauci aperte, coda alzata. Immagine: Armstrong Institute, «Ancient Seal Proves Biblical King Jeroboam». Che siano d'oro è un'ipotesi: il testo lo dice del rivestimento del trono, non dei leoni.
- Avorio intagliato: il registro di rosette riprende gli intarsi trovati a Gerusalemme nello scavo Givati (Armstrong Institute, «Where Did Biblical Ivory Come From?»), quello di palmette gli avori levantini. Anche questi sono posteriori a Salomone.
- Frutta e pane sulla tavola del re e nelle ceste di melagrane e fichi: posizioni illustrative, ottenute lasciandoli cadere con una simulazione fisica in Blender (`posa` in `tools/blender/arredi.py`); nel sito c'è solo la posa finale. Uva, fichi e melagrane sono fra i prodotti del paese (De 8:8).
- Letto, sedie, tavole, cofani, lucerne, drappi e tappeti: illustrativi, ispirati agli avori e ai bronzi levantini. Il pannello dietro il trono non è descritto.
- I due pianerottoli della scalinata e le quattro vie che portano ai palazzi: servono a collegare edifici che la cartina lascia senza accesso.
- Le stanze sopra la Casa della Foresta e i corpi di servizio si vedono solo da fuori.

## Capelli e barbe (tecnica)
- Strisce a strati, dalla base alle ciocche sciolte: [80.lv](https://80.lv/articles/tips-tricks-on-hair-for-games/).
- Bordi: [Golus, alpha to coverage](https://bgolus.medium.com/anti-aliased-alpha-test-the-esoteric-alpha-to-coverage-8b177335ae4f) (letta solo l'introduzione) e [Wyman e McGuire, Hashed Alpha Testing](https://research.nvidia.com/sites/default/files/pubs/2017-02_Hashed-Alpha-Testing/Wyman2017Hashed.pdf).

## Campagna e boschi
- WOL 1200003317 «Olivo»: pendii rocciosi a terrazze o fondovalle, oltre 6 m, foglioline grigioverdi. 1200000565 «Orzo»: seminato dopo le prime piogge, maturo in nisan, alto circa 1 m. 1200001552 «Foresta»: un tempo foreste estese (1Sa 22:5; 2Cr 27:4). 1200003318 «Monte degli Ulivi»: soprattutto olivi, con palme e mirti (Ne 8:15).
- Fuori dal testo biblico: i pollini dell'età del Ferro nella zona di Giuda indicano macchia mediterranea (quercia, terebinto, pino d'Aleppo) e molti olivi ([Radiocarbon](https://resolve.cambridge.org/core/journals/radiocarbon/article/abs/vegetation-and-climate-changes-during-the-bronze-and-iron-ages-3600600-bce-in-the-southern-levant-based-on-palynological-records/BDE82D9216327EA34C71CF9F64FF3C46)).
- Illustrativi: posizione e confini di campi, uliveti e boschi, la scelta dei versanti a nord per il bosco, le proporzioni fra le specie.

## Edifici e luoghi
- Case: WOL 1200002095 «Casa», 1200003510 «Intonaco» (Ez 13:11, 15). Pietra o mattoni su base di pietra, intonaco di terra o calce.
- Mura e porte: WOL 1200001556 «Fortificazioni». Grosse pietre, base inclinata, merli verso l'esterno, feritoie, torri sporgenti più alte fino a 3 m. Le porte con camere laterali riprendono quella di [Khirbet Qeiyafa](https://library.biblicalarchaeology.org/?p=116088), del X secolo a.E.V.; le panche servono agli anziani che sedevano alla porta (De 21:19; Ru 4:1, 2).
- Terrapieno (2Sa 5:9; 1Re 9:15, 24; 11:27; WOL 1200003124): non si sa che cosa fosse. La forma a gradoni riprende la [struttura in pietra a gradoni](https://en.wikipedia.org/wiki/Stepped_Stone_Structure), di data discussa; il legame con il terrapieno è un'ipotesi.
- Depositi: 1Re 9:19; 1Cr 27:25; WOL 1200004241. Aie: De 25:4; Isa 41:15; Ru 3:2; WOL 1200004389. Torre e strettoio della vigna: Isa 5:1, 2; WOL 1200003550, 1200004459. Cisterne: WOL 1200000978.
- Sepolcri: dei re nella Città di Davide (1Re 2:10; 11:43; Ne 3:16); scavati nella roccia sui pendii (WOL 1200000842; Isa 22:16, più tardo).
- Illustrativi: posto, numero e aspetto di tutti questi luoghi, numero e distanza delle torri, scale.
- Non messi perché attestati solo più tardi: via dei fornai (Ger 37:21), casa del vasaio (Ger 18:2), tunnel e mura di Ezechia.
