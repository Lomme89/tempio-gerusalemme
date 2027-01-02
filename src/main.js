import './stile.css';
import * as THREE from 'three';
import './luce.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Resa, FERMI } from './resa.js';
import { Colore } from './colore.js';
import { CENTRI, creaFiamme, riflettiSala } from './sala.js';
import './interni.js';
import { dentroReggia, suoloReggia } from './reggia.js';
import { creaSonde } from './sonde.js';
import { creaRimbalzo } from './rimbalzo.js';
import { conMasse } from './orizzonti.js';
import { LEGGERO, riuscito, senza, sorveglia, stretto } from './mezzo.js';
import { avanza, disegnata, finita, guasta } from './attesa.js';
import { avviaApp, completaApp } from './app.js';
import { cieloConNubi, creaNubi } from './nubi.js';
import { arriva, creaAria } from './aria.js';
import { creaSuolo } from './suolo.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { creaLontananze } from './lontananze.js';
import { caricaTerreno, creaTerreno, quota, campiona } from './terreno.js';
import { creaAcque } from './acque.js';
import { creaTempio, suoloTempio, ostacoli, PODIO } from './tempio.js';
import { creaCitta } from './citta.js';
import { creaPersone } from './persone.js';
import { Camminata, creaMuri } from './piedi.js';
import { suStrada } from './abitato.js';
import { creaQuote } from './quote.js';
import { creaArredi, disponi, NOMI } from './arredi.js';
import { anticipa } from './modelli.js';
import { creaFumo } from './fumo.js';
import { NOTTE, astri, cieloNotturno, creaStelle, mappaLucerne } from './notte.js';
import { raggiIn } from './raggi.js';
import { specchianti } from './specchi.js';
import { creaPartenza } from './partenza.js';
import { BAGNATO } from './invecchia.js';
import { creaRitmo } from './ritmo.js';
import { SALE } from './reggia-pianta.js';
import { aggiornaSchiere, perCompilare, tutteInOmbra, tutte as schiere, rifai } from './schiera.js';
import { ktx, avviaFlusso, bozzePronte, collegaFlusso, apriFlusso, statoFlusso } from './flusso.js';
import { preparaAtlanti } from './impostori.js';
import { M } from './materiali.js';
import { CUBITO as C, GRANDE_CORTILE as GC, Y_GRANDE_CORTILE as YG } from './geo.js';
import { suScala } from './scalinate.js';
import { LUOGHI, RACCONTI } from './luoghi.js';
import { creaUI } from './ui.js';
import { creaSuoni } from './suoni.js';
import { vicine } from './strade.js';

const $ = s => document.querySelector(s); document.body.classList.toggle('con-pianta', !stretto.matches); // prima di misurare la scena
// Attesa: le mura si tracciano man mano che la città si carica; ogni passo lascia al browser il tempo di disegnarlo
addEventListener('error', e => { if (!window.app) guasta('La città non si è caricata. Ricarica la pagina; se succede ancora, aggiorna il browser o la scheda grafica.'); }); addEventListener('unhandledrejection', () => dispatchEvent(new Event('error')));
avviaApp(); const parametri = new URLSearchParams(location.search), leggero = LEGGERO;
// ?senza=colore,fiamme,riflessi spegne i singoli effetti, per confrontarli
const area = $('#scena'), LW = () => area.clientWidth, LH = () => area.clientHeight;
const scena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, LW() / LH(), .3, 9000);
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
// Tetto di 2,6 milioni di pixel: su schermi grandi il costo resta quello di una finestra media
const densita = () => Math.min(devicePixelRatio, 1.5, Math.sqrt(2.6e6 / (LW() * LH()))); renderer.setPixelRatio(densita()); renderer.setSize(LW(), LH());
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.AgXToneMapping; renderer.localClippingEnabled = true;
$('#scena').append(renderer.domElement); sorveglia(renderer.domElement);
const etich = new CSS2DRenderer(); etich.setSize(LW(), LH()); etich.domElement.className = 'strato'; etich.domElement.style.pointerEvents = 'none'; $('#scena').append(etich.domElement);
const orbita = new OrbitControls(camera, renderer.domElement);
Object.assign(orbita, { enableDamping: true, dampingFactor: .08, maxPolarAngle: 1.53, minDistance: 3, maxDistance: 2200, zoomToCursor: true });

// ---- Luce: sole alla latitudine di Gerusalemme (31,8° N), giornata di autunno (inaugurazione nel mese di etanim)
const cielo = new Sky(); cielo.material.fragmentShader = cielo.material.fragmentShader.replace('gl_FragColor = vec4( texColor, 1.0 );', 'texColor = mix( texColor, vec3( dot( texColor, vec3( .3, .5, .2 ) ) ) * vec3( 1.03, 1., .95 ), grigio ); gl_FragColor = vec4( min( texColor * .40, vec3( 40. ) ), 1.0 );').replace('uniform float showSunDisc;', 'uniform float showSunDisc, grigio;'); cielo.material.uniforms.grigio = { value: 0 }; const nubi = creaNubi(renderer, { leggero }); cieloConNubi(cielo.material, nubi.uniforms); const aria = creaAria(renderer); cieloNotturno(cielo.material, aria.cielo.texture); const stelle = await creaStelle(nubi.uniforms); scena.add(stelle); // rapporto cielo/sole realistico
 cielo.scale.setScalar(8000); scena.add(cielo);
Object.entries({ rayleigh: 1.1, mieCoefficient: .0045, mieDirectionalG: .8, cloudCoverage: .27, cloudDensity: .5 }).forEach(([k, v]) => (cielo.material.uniforms[k].value = v));
const sole = new THREE.DirectionalLight(0xffffff, 4);
sole.castShadow = true; sole.shadow.mapSize.setScalar(leggero ? 2048 : 4096); scena.add(sole, sole.target);
// Seconda mappa d'ombra, fissa: tutta la città e i dintorni. Si ridisegna solo se cambia l'ora o ciò che si vede
const soleLontano = new THREE.DirectionalLight(0x000000, 0), cieca = new THREE.PerspectiveCamera(1, 1, .1, 1); let lontanaVecchia = 0;
{ const o = soleLontano.shadow, c = o.camera, R = 1350; soleLontano.castShadow = true; o.mapSize.setScalar(leggero ? 2048 : 4096); o.autoUpdate = false; c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 6000; const t = 2 * R / o.mapSize.x; o.normalBias = t * 1.1; o.bias = -(.05 + t * .5) / 5999; soleLontano.target.position.set(120, -30, 300); scena.add(soleLontano, soleLontano.target); cieca.position.y = 60000; cieca.lookAt(0, 90000, 1); cieca.updateMatrixWorld(); }
function ombraLontana() {
  lontanaVecchia = 0; soleLontano.position.copy(soleLontano.target.position).addScaledVector(dirSole, 3000); soleLontano.updateMatrixWorld(); soleLontano.target.updateMatrixWorld();
  tutteInOmbra(); soleLontano.shadow.needsUpdate = true; sole.shadow.autoUpdate = false; renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(bersaglio); renderer.render(scena, cieca); renderer.setRenderTarget(null);
  sole.shadow.autoUpdate = true; renderer.shadowMap.needsUpdate = true; ferma = 0;
}
// Il cielo senza sole né nuvole, in piccolo: dà il colore alla foschia in ogni direzione
const scenaAria = new THREE.Scene(), cuboAria = new THREE.WebGLCubeRenderTarget(64, { type: THREE.HalfFloatType }), occhioAria = new THREE.CubeCamera(.1, 9000, cuboAria); let valle = 0; scenaAria.add(cielo.clone());
// Per la luce ambiente: il cielo senza disco solare, più il terreno illuminato che rimanda luce calda dal basso
const scenaEnv = new THREE.Scene(), terraEnv = new THREE.Mesh(new THREE.CircleGeometry(8000, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial()); terraEnv.position.y = -30; scenaEnv.add(cielo.clone(), terraEnv);
const pmrem = new THREE.PMREMGenerator(renderer), dirSole = new THREE.Vector3(); let envCielo, ombraVecchia = '', espGiorno = 1, buio = 0, resa = null, luceOra = [1, 0], fumo, sonde, rimbalzo, ferma = 0; const soleBase = new THREE.Vector3();
const LUNA = 1;
// Forza del cielo col sole basso: l'occhio si abitua al buio, quindi cala molto meno del vero. [altezza del sole in gradi, forza]
const FORZA = [[-14, 0], [-10, 5], [-7, 7], [-5, 5.5], [-3.4, 3.8], [-2, 2.3], [0, 1.2], [4, .5], [10, .3], [90, .27]];
/** Alba, tramonto, crepuscolo: cielo dal modello dell'aria, dischi e luce sulle nuvole coi colori che l'aria lascia passare. La sera c'è più polvere che al mattino. */
function ariaOra(h, alt, dSole, luna, U, diNotte) {
  const ss = THREE.MathUtils.smoothstep, g = alt * 180 / Math.PI, polvere = h < 12 ? .7 : 1.5, i = Math.max(1, FORZA.findIndex(v => v[0] >= g)), a = FORZA[i - 1], b = FORZA[i], k = THREE.MathUtils.clamp((g - a[0]) / (b[0] - a[0]), 0, 1), forza = a[1] + (b[1] - a[1]) * k, peso = 1 - ss(alt, .14, .33);
  U.ariaK.value.set(forza, peso); if (peso > 0 && forza > 0) aria.calcola(dSole.y, polvere);
  const basso = diNotte ? luna.y : dSole.y, aTerra = arriva(dSole.y, .6, polvere), allaLuna = arriva(luna.y, .6, polvere); U.discoCol.value.fromArray(aTerra).multiplyScalar(44); U.lunaCol.value.fromArray(allaLuna.map(v => v ** .6)).multiplyScalar(.5 + 1.1 * U.chiaroLuna.value); U.schiaccia.value = 1 - .17 * Math.exp(-Math.max(0, basso) * 22);
  if (diNotte) return { luce: new THREE.Vector3(.60, .74, 1).multiply(U.lunaCol.value).multiplyScalar(1.5 * U.chiaroLuna.value), strati: [1, 1, 1] };
  const [c, p, v] = [2, 4.3, 8.2].map(q => arriva(dSole.y, q, polvere)), luce = new THREE.Vector3().fromArray(v).lerp(new THREE.Vector3().fromArray(p), .45).multiplyScalar(4.4 * forza / .27), rif = Math.max(1e-5, v[0] * .55 + p[0] * .45);
  const giorno = new THREE.Vector3().setFromColor(sole.color).multiplyScalar(sole.intensity); return { luce: giorno.lerp(luce, peso), strati: [c, p, v].map(q => 1 + (Math.min(1.3, q[0] / rif) - 1) * peso) };
}
function impostaOra(h) {
  const { H, alt, sole: dSole, luna, notte, crep } = astri(h), U = cielo.material.uniforms, diNotte = alt < -.05;
  dirSole.copy(diNotte ? luna : dSole); // di notte la stessa luce fa da luna piena
  const basso = 1 - THREE.MathUtils.smoothstep(alt, .02, .55), giorno = THREE.MathUtils.smoothstep(alt, -.04, .12);
  { const r = 1 - THREE.MathUtils.smoothstep(alt, -.02, .13); sole.color.setRGB(1, .955 - .25 * basso - .12 * r, .87 - .46 * basso - .13 * r); } sole.intensity = 8.5 * giorno * (1 - .35 * basso);
  const luceNubi = ariaOra(h, alt, dSole, luna, U, diNotte);
  if (diNotte) { sole.color.setRGB(.60, .76, 1); sole.intensity = LUNA * THREE.MathUtils.smoothstep(-alt, .05, .3); } buio = notte; NOTTE.notte.value = notte; NOTTE.soglia.value = notte * (h > 12 ? .72 - .09 * Math.max(0, h - 19.5) : .22 + .1 * Math.max(0, h - 4.5)); stelle.ora(H, 5 * notte, luna);
  U.crep.value = crep; U.luna.value.copy(luna); U.chiaroLuna.value = THREE.MathUtils.smoothstep(-alt, -.02, .2); U.cloudCoverage.value = .27 * (1 - THREE.MathUtils.smoothstep(-alt, -.03, .12)); fumo && (fumo.fuoco.value = .5 * notte);
  cielo.material.uniforms.sunPosition.value.copy(dSole).setY(Math.max(dSole.y, -.028)); cielo.material.uniforms.rayleigh.value = 1.1 + 1.3 * basso;
  luceOra = [giorno, basso]; espGiorno = .66 + 1.3 * (1 - giorno) + .25 * basso;
  terraEnv.material.color.setRGB(.33, .27, .19).multiply(sole.color).multiplyScalar(sole.intensity * Math.max(0, Math.sin(alt)) / Math.PI + .002 + .058 * crep);
  { const u = cielo.material.uniforms, nubi = u.cloudCoverage.value; u.showSunDisc.value = 0; u.cloudCoverage.value = 0; u.grigio.value = .12; occhioAria.update(renderer, scenaAria); u.cloudCoverage.value = nubi; valle = h < 12 ? THREE.MathUtils.smoothstep(basso, .15, .9) * giorno : 0; if (resa) resa.mix.uniforms.valle.value = valle; }
  cielo.material.uniforms.showSunDisc.value = 0; cielo.material.uniforms.grigio.value = .45; envCielo?.dispose(); envCielo = pmrem.fromScene(scenaEnv, 0, .1, 9000); cielo.material.uniforms.showSunDisc.value = 1; cielo.material.uniforms.grigio.value = 0;
  scena.environment = envCielo.texture; scena.environmentIntensity = 1 + .9 * THREE.MathUtils.smoothstep(-alt, -.03, .05) * (1 - THREE.MathUtils.smoothstep(-alt, .16, .3)); fumo?.luce.copy(sole.color).multiplyScalar(sole.intensity * .13).addScalar(.005 + .055 * crep); sonde?.avvia(); rimbalzo?.avvia(terraEnv.material.color, sole); nubi.avvia(luceNubi.luce, luceNubi.strati, dirSole, 1, h); ferma = 0; lontanaVecchia = performance.now();
  if (resa) resa.luci.value = notte; $('#barra').style.setProperty('--p', ((h - 5) / 18.95).toFixed(4)); $('#ora-testo').textContent = `${Math.floor(h) % 24}:${String(Math.floor((h % 1) * 60 / 5) * 5).padStart(2, '0')}`; ombraVecchia = '';
}
// Una sola mappa d'ombra che segue lo sguardo: fitta da vicino, ampia da lontano
function aggiornaOmbra(centro, dist) {
  const r = Math.min(900, Math.max(28, Math.pow(2, Math.ceil(Math.log2(dist * .95) * 2) / 2))), q = r / 12;
  const c = [centro.x, centro.y, centro.z].map(v => Math.round(v / q) * q), k = [r, ...c].join();
  if (k === ombraVecchia) return; ombraVecchia = k;
  const s = sole.shadow.camera; s.left = s.bottom = -r; s.right = s.top = r; s.near = 1; s.far = 2600; s.updateProjectionMatrix();
  const texel = 2 * r / sole.shadow.mapSize.x; sole.shadow.normalBias = texel * 1.1; sole.shadow.bias = -(.004 + texel * .35) / 2599; // in metri: l'ombra resta attaccata alla base
  sole.target.position.set(...c); sole.position.copy(sole.target.position).addScaledVector(dirSole, 1300); soleBase.copy(sole.position); ferma = 0; sole.target.updateMatrixWorld();
  renderer.shadowMap.needsUpdate = true;
}

// ---- Costruzione
avviaFlusso(renderer, { leggero, suCambio: () => { ferma = 0; } }); preparaAtlanti(ktx); anticipa([...['anziano', 'bambina', 'bambino', 'donna_a', 'donna_b', 'donna_c', 'sacerdote_1', 'sacerdote_2', 'seduto', 'uomo_a', 'uomo_b', 'uomo_c', 'macinatrice', 'tessitrice', 'vasaio', 'mercante', 'pastore', 'guardia'].map(n => 'persone/' + n), ...NOMI.map(n => 'arredi/' + n)]); await avanza(); await caricaTerreno(); impostaOra(7.6);
await avanza();
const [tempio, citta] = await Promise.all([creaTempio(), creaCitta()]), terreno = creaTerreno(), suoli = [terreno], acque = await creaAcque(campiona, tempio.gruppo); terreno.add(acque.sponda); citta.gruppo.add(acque.pietre); citta.minori.push(acque.pietre); terreno.updateMatrixWorld(true); citta.gruppo.updateMatrixWorld(true);
terreno.traverse(o => { if (o.isMesh && o !== terreno) suoli.push(o); }); citta.gruppo.traverse(o => { if (o.isMesh && [M.selciato, M.battuto, M.lastre].includes(o.material)) suoli.push(o); });
await avanza();
const quote = creaQuote(suoli.filter(o => o.isMesh)), aTerra = (x, z) => quote(x, z, citta.posti.terra(x, z) + .8) ?? citta.posti.terra(x, z), PASCOLI = [[262, 250, 26], [285, 60, 18], [150, 640, 16], [-95, 300, 20], [330, 420, 22], [110, 900, 14]], persone = await creaPersone(citta.vie, quote, citta.posti.case_, citta.posti.piazze, citta.posti.cortili, PASCOLI);
const arredi = await creaArredi(disponi({ ...citta.posti, terra: aTerra, pascoli: PASCOLI, YG: YG + .1, gente: persone.userData.elenco, corte: { sedili: citta.posti.sedili, gruppi: persone.userData.elenco.filter(p => p.y > YG - .5 && p.y < YG + .5) } }));
scena.add(terreno, tempio.gruppo, citta.gruppo, persone, arredi); if (!senza.has('lontananze')) scena.add(await creaLontananze());
fumo = creaFumo(new THREE.Vector3(96.6 * C, 9.6 * C, 0)); const suoloVivo = creaSuolo(); scena.add(suoloVivo.gruppo);
await avanza();
await bozzePronte(); collegaFlusso(scena, camera);
// L'oro interno riflette la sala, non il cielo
function ambienteInterno() {
  const oro = [M.oro, M.intaglio, M.oroC, M.intaglioC, M.oroV];
  const scatta = p => { const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cu = new THREE.CubeCamera(.1, 60, rt); cu.position.copy(p); renderer.shadowMap.needsUpdate = true; cu.update(renderer, scena); const t = pmrem.fromCubemap(rt.texture).texture; rt.dispose(); return t; };
  const era = tempio.gruppo.visible, tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; tempio.spaccato(false); 
  for (const m of oro) m.envMapIntensity = .5;
  if (senza.has('riflessi')) { const env = scatta(CENTRI[0]); for (const m of oro) { m.envMap = env; m.envMapIntensity = 1; m.needsUpdate = true; } }
  else for (let i = 0; i < 2; i++) { const [a, b] = CENTRI.map(scatta); riflettiSala(oro, a, b); for (const m of oro) m.envMapIntensity = 1; } // due giri: l'oro riflette oro che riflette oro
  renderer.toneMapping = tm; tempio.gruppo.visible = era;
}
// Le sonde guardano il tempio e il terreno, non case e ulivi; l'ombra per quel lotto copre tutto il cortile
const fiammelle = senza.has('fiamme') ? null : creaFiamme(renderer, scena, tempio);
let primaSonde; const minuti = []; scena.traverse(o => { if (o.isMesh && !citta.gruppo.getObjectById(o.id) && (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1) > 25000 && !/pietra|intagli|lastri/.test(o.material.name) && !(o.material.name === 'terra' && o.geometry.index.count < 2e5)) minuti.push(o); });
// Alla luce indiretta bastano le masse: pietra del tempio, pavimenti, interni, terreno
tempio.gruppo.traverse(o => { if (o.isMesh && !minuti.includes(o) && /^(cedro|rame|mura|tetto|buio|telo|pane|acqua|brace|ramo|ciottoli)$/.test(o.name)) minuti.push(o); }); citta.gruppo.children[0].traverse(o => { if (o.isMesh && o.name !== 'lastre') minuti.push(o); });
sonde = creaSonde(renderer, scena, () => {
  const s = sole.shadow.camera; primaSonde = [s.right, sole.position.clone(), sole.target.position.clone(), [sole.shadow.normalBias, sole.shadow.bias], tempio.stato?.spaccato];
  for (const m of citta.minori) m.visible = false; for (const m of minuti) m.visible = false;
  persone.visible = arredi.visible = suoloVivo.gruppo.visible = false; cielo.material.uniforms.showSunDisc.value = 0; cielo.material.uniforms.grigio.value = .45;
  s.left = s.bottom = -110; s.right = s.top = 110; s.updateProjectionMatrix(); sole.shadow.normalBias = .06; sole.shadow.bias = -.02 / 2599; sole.target.position.set(20, 5, 0); sole.position.set(20, 5, 0).addScaledVector(dirSole, 1300);
}, () => {
  const s = sole.shadow.camera, [r, p, t, nb] = primaSonde; s.left = s.bottom = -r; s.right = s.top = r; s.updateProjectionMatrix(); sole.position.copy(p); sole.target.position.copy(t); [sole.shadow.normalBias, sole.shadow.bias] = nb; sole.updateMatrixWorld(); sole.target.updateMatrixWorld();
  for (const m of citta.minori) m.visible = true; for (const m of minuti) m.visible = true;
  citta.case.visible = $('#case').getAttribute('aria-pressed') === 'true'; persone.visible = suoloVivo.gruppo.visible = true; arredi.visible = citta.case.visible; cielo.material.uniforms.showSunDisc.value = 1; cielo.material.uniforms.grigio.value = 0; renderer.shadowMap.needsUpdate = true;
});
if (!leggero && !senza.has('specchi')) specchianti([...new Set([M.oro, M.intaglio, M.oroC, M.intaglioC, M.oroV, M.oroR, M.rame, BAGNATO && M.lastre].filter(Boolean))]);
// Tutti gli shader insieme e nello stato definitivo (sonde già presenti): il driver li compila in parallelo
const bersaglio = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); aggiornaOmbra(new THREE.Vector3(), 60);
await avanza();
perCompilare(true); renderer.setRenderTarget(bersaglio); await renderer.compileAsync(scena, camera); perCompilare(false); ambienteInterno(); perCompilare(true); renderer.setRenderTarget(bersaglio); await renderer.compileAsync(scena, camera); renderer.setRenderTarget(null); perCompilare(false);
if (!parametri.has("nosonde")) sonde.avvia();

// ---- Post-produzione
/** Chiarore che esce di sera dalle porte: case con la lucerna accesa e portoni dei palazzi. */
function luciSoglia() {
  const p = new THREE.Vector3(), l = citta.posti.case_.filter(c => c.porta).map(c => { p.set(c.porta[0], c.porta[2] + 1.25, c.porta[1] + .35).applyMatrix4(c.m); return [p.x, p.y, p.z, c.luci[0]]; });
  for (const s of SALE) for (const [x, y, z, nx, nz, larga] of s.vani) if (larga < 2) l.push([x - nx * .9, y, z - nz * .9, 0]); return l;
}
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }));
resa = new Resa(scena, camera, fumo.punti, leggero); resa.mix.uniforms.sole.value = dirSole; resa.conNubi(nubi.uOmbra); resa.conAcqua(acque.acqua, acque.mat, () => true); if (leggero) acque.mat.defines.PASSI = 0; resa.tempo = !senza.has('tempo'); if (senza.has('specchi')) resa.specchi = false; if (senza.has('ombrefuoco')) (resa.mix.defines ??= {}).SENZA_OMBRE_FUOCO = ''; if (senza.has('contatto')) resa.mix.uniforms.contatto.value = 0; if (senza.has('occlusione')) resa.mix.uniforms.usaAo.value = 0; if (senza.has('nuvole')) { resa.mix.uniforms.nubi.value = 0; nubi.spegni(); } resa.mix.uniforms.cieloAria.value = cuboAria.texture; resa.mix.uniforms.valle.value = valle; if (senza.has('aria')) resa.mix.uniforms.foschia.value = .3;
resa.conLuci(mappaLucerne(luciSoglia()), new THREE.Vector3(96.6 * C, 9.6 * C + 1, 0)); resa.luci.value = buio;
const dopo = Object.assign([], { visti: 0 }); // lavori pesanti da fare a scena già visibile, uno ogni venti fotogrammi
// Luce rimbalzata nelle vie: conta ciò che è solido, non piante, tende, oggetti e persone
if (!senza.has('rimbalzo')) { rimbalzo = creaRimbalzo(renderer, { dirSole, cubo: cuboAria.texture, leggero }); resa.conRimbalzo(rimbalzo.uniforms); rimbalzo.avvia(terraEnv.material.color, sole);
  dopo.push(() => rimbalzo.fotografa(scena, () => { const via = [citta.piante, persone, arredi, suoloVivo.gruppo, cielo, stelle, ...scena.children.filter(o => ![terreno, tempio.gruppo, citta.gruppo].includes(o))], era = via.map(o => o.visible); via.forEach(o => { o.visible = false; }); const cv = citta.case.visible; citta.case.visible = true; tutteInOmbra(true); return () => { via.forEach((o, i) => { o.visible = era[i]; }); citta.case.visible = cv; rifai(); }; }));
  // Mura e palazzi fanno da schermo a ciò che hanno dietro; il tempio no, perché si può aprire in spaccato
  if (!leggero) dopo.push(() => conMasse(rimbalzo.masse(scena, () => { const via = [...scena.children.filter(o => o !== citta.gruppo), citta.case, citta.piante], era = via.map(o => o.visible); via.forEach(o => { o.visible = false; }); return () => via.forEach((o, i) => { o.visible = era[i]; }); }))); }
composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(LW(), LH());
composer.addPass(resa);
const colore = senza.has('colore') ? null : new Colore(); let sala = 0; if (colore) composer.addPass(colore); else composer.addPass(new UnrealBloomPass(new THREE.Vector2(LW(), LH()), .05, .4, 6)); if (!colore) composer.addPass(new OutputPass());

// ---- Etichette
let scelto = null, conEtichette = true;
for (const l of LUOGHI) {
  l.pos = new THREE.Vector3(l.p[0], l.p[1] + (l.p[3] ? quota(l.p[0], l.p[2]) : 0), l.p[2]);
  const e = document.createElement('div'); e.className = 'et'; e.append(l.nome);
  e.addEventListener('pointerdown', ev => { ev.stopPropagation(); apri(l); });
  l.et = new CSS2DObject(e); l.et.center.set(.5, 1.77); l.et.position.copy(l.pos); l.et.userData.el = e; scena.add(l.et);
}
const v = new THREE.Vector3();
function aggiornaEtichette() { // mostra le più pertinenti senza sovrapporle
  const d0 = camera.position.length(), presi = [], sch = $('#scheda'), bordo = area.getBoundingClientRect(), rs = sch.hidden ? null : sch.getBoundingClientRect(), w = LW(), h = LH();
  const ord = LUOGHI.map(l => ({ l, d: camera.position.distanceTo(l.pos) })).sort((a, b) => (b.l === scelto) - (a.l === scelto) || a.d - b.d);
  for (const { l, d } of ord) {
    let ok = conEtichette && !cammina && (l.g === 'Tempio' ? d0 < 210 && d > 4 : d > 12 && d < 1500 && d0 > 120);
    if (l === scelto) ok = !cammina;
    if (ok) { v.copy(l.pos).project(camera); const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h, b = l.nome.length * 3.9 + 14; ok = v.z < 1 && x > b && x < w - b && y > 50 && y < h - 8 && !(rs && x + b > rs.left - bordo.left && x - b < rs.right - bordo.left && y > rs.top && y - 50 < rs.bottom) && Math.abs(v.y) < 1 && !presi.some(p => Math.abs(p[0] - x) < b + p[2] && Math.abs(p[1] - y) < 54); if (ok) presi.push([x, y, b]); }
    l.et.visible = ok; l.et.userData.el.classList.toggle('scelta', l === scelto);
  }
}

// ---- Volo della camera
let volo = null;
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
function vola(pos, mira, sec = 2.2) {
  if (cammina) esciPiedi();
  const minY = quota(pos.x, pos.z) + 3; if (pos.y < minY && pos.length() > 90) pos.y = minY;
  volo = { a: camera.position.clone(), b: pos, c: orbita.target.clone(), d: mira, t: 0, s: calmo ? .01 : sec, alza: Math.min(120, camera.position.distanceTo(pos) * .12) };
}
const VISTE = {
  tempio: () => { spaccato(false); vola(new THREE.Vector3(92, 27, 58), new THREE.Vector3(14, 5, 3)); },
  interno: () => { spaccato(false); vola(new THREE.Vector3(12.6, 5.6, 1.6), new THREE.Vector3(-6, 6.0, -.2)); },
  citta: () => { spaccato(false); vola(new THREE.Vector3(430, 270, 860), new THREE.Vector3(30, -35, 250)); },
  notte: () => { spaccato(false); $('#ora').value = 20; impostaOra(20); vola(new THREE.Vector3(112, 13, 34), new THREE.Vector3(16, 7, -2)); },
  ulivi: () => { spaccato(false); $('#ora').value = 8.5; impostaOra(8.5); vola(new THREE.Vector3(640, quota(640, 60) + 22, 60), new THREE.Vector3(40, -10, 110)); },
};
document.querySelectorAll('[data-vista]').forEach(b => (b.onclick = () => { chiudi(); VISTE[b.dataset.vista](); }));

// ---- Comandi
const premi = (id, f) => { const b = $(id); b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); f(on); }; };
function spaccato(on) { $('#spaccato').setAttribute('aria-pressed', on); tempio.spaccato(on); renderer.shadowMap.needsUpdate = true; ferma = 0; }
premi('#spaccato', on => { spaccato(on); if (on) vola(new THREE.Vector3(8, 17, 52), new THREE.Vector3(1, 7.5, 0)); });
premi('#atrio', on => { tempio.atrio(on); sonde.avvia(); ferma = 0; renderer.shadowMap.needsUpdate = true; });
premi('#etichette', on => (conEtichette = on));
premi('#case', on => { citta.case.visible = on; ferma = 0; renderer.shadowMap.needsUpdate = true; });
$('#ora').oninput = e => impostaOra(+e.target.value);

// ---- Pianta, scheda, racconti (src/ui.js)
const suoni = creaSuoni($('#suoni')), guarda = new THREE.Vector3();
const ui = creaUI({ LUOGHI, RACCONTI, vie: citta.vie, case_: citta.posti.case_, vicine, su: { apri: l => apri(l), racconta: (r, i) => racconta(r, i), chiudi: () => chiudi(), piedi: () => entraPiedi(), punto: (x, z) => partenza.scegli(x, z) } });
let linea = null; const matVia = new THREE.MeshBasicMaterial({ color: new THREE.Color(.62, .012, .045), transparent: true, opacity: .92, depthTest: true });
function togliVia() { if (linea) { scena.remove(linea); linea.geometry.dispose(); linea = null; } }
function chiudi() { scelto = null; togliVia(); ui.stato(null); }
function apri(l, racconto) {
  if (partenza.attiva && !racconto && !l.dentro) { ui.stringi(); partenza.scegli(...postoDi(l)); return; }
  if (partenza.attiva) partenza.chiudi();
  scelto = l; if (!racconto) togliVia(); ui.stato(l, racconto);
  spaccato(!!l.dentro); const mira = l.pos.clone().add(new THREE.Vector3(...(l.mira ?? [0, -4, 0]))); const occhio = l.pos.clone().add(new THREE.Vector3(...l.occhio));
  vola(occhio, mira);
}
function racconta(r, i) {
  if (!linea || linea.name !== r.id) { togliVia();
    const c = new THREE.CatmullRomCurve3(r.via.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = 260, pts = c.getSpacedPoints(n).map(p => p.setY(suolo(p.x, p.z) + .55));
    linea = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, .32, 6), matVia); linea.name = r.id; scena.add(linea); }
  apri(LUOGHI.find(l => l.id === r.tappe[i]), { r, i });
}

// ---- A piedi
function suolo(x, z) {
  const s = suoloTempio(x / C, z / C); if (s !== null) return s * C;
  if (x > GC.x0 - .05 && x < GC.x1 + .05 && z > GC.z0 - .05 && z < GC.z1 + 2) return YG + .1; // spigoli compresi, se no il lastricato si taglia da sé in un muro
  const g = suScala(x, z); if (g !== null) return g; const r = suoloReggia(x, z); if (r !== null) return r;
  return quota(x, z);
}
let cammina = false, muri = null;
const terra = (x, z) => { const b = suolo(x, z); if (suoloTempio(x / C, z / C) !== null || (x > GC.x0 - 3 && x < GC.x1 + 3 && z > GC.z0 - 3 && z < GC.z1 + 3)) return b; return quote(x, z, b + 1.1) ?? b; };
function preparaMuri() { const fissi = creaMuri(citta.gruppo, terra, { salta: o => o === citta.case || o === citta.piante, tronchi: citta.piante.userData.tronchi }), case_ = creaMuri(citta.case, terra); muri = { n: fissi.n + case_.n, vicini(x, z, f) { fissi.vicini(x, z, f); if (citta.case.visible) case_.vicini(x, z, f); } }; }
const camminata = new Camminata(camera, renderer.domElement, { suolo: terra, blocchi: ostacoli.map(r => r.map(v => v * C)), muri: () => muri, gente: () => persone.userData.elenco, cose: () => arredi.visible ? arredi.userData.ingombri() : [] }, () => { const d = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize(), p = camera.position.clone(); orbita.target.copy(p).addScaledVector(d, 6); vola(p.clone().addScaledVector(d, -26).setY(p.y + 17), p.clone().addScaledVector(d, 6)); });
/** Dove ci si mette per guardare un luogo. */
const postoDi = l => { const [x, z] = l.piedi ?? [l.pos.x + Math.sign(l.occhio[0]) * 9, l.pos.z + Math.sign(l.occhio[2]) * 9]; return [x, z, Math.atan2(x - l.pos.x, z - l.pos.z)]; };
const INIZIO = [150 * C, 16 * C, 1.72]; // porta est del cortile interno, verso il tempio
const partenza = creaPartenza({ scena, camera, tela: renderer.domElement, resa, renderer, terra, camminata, nome: ui.posto, prepara: () => { muri ?? preparaMuri(); }, parti: (x, z, giro) => entraPiedi([x, z, giro]), vola: (p, m) => vola(p, m), iniziale: INIZIO, sveglia: () => { ferma = 0; } });
/** Prima si sceglie da dove partire: si propone il luogo della scheda aperta o la porta est. */
function scegliPartenza() { const l = scelto; chiudi(); partenza.apri(l && !l.dentro ? postoDi(l) : INIZIO); }
/** Si parte dal punto dato, dal luogo scelto o dalla porta est. */
function entraPiedi(da) {
  muri ?? preparaMuri(); const l = scelto; if (partenza.attiva) partenza.chiudi(); chiudi(); spaccato(false); volo = null; cammina = true; orbita.enabled = false; document.body.classList.add('piedi'); $('#piedi').setAttribute('aria-pressed', true); dispatchEvent(new Event('resize'));
  if (da) return camminata.entra(...da); if (l && !l.dentro) { const [x0, z0] = postoDi(l), [x, z] = camminata.posto(x0, z0); camminata.entra(x, z, Math.atan2(x - l.pos.x, z - l.pos.z)); } else camminata.entra(...INIZIO);
}
function esciPiedi() { cammina = false; camminata.lascia(); orbita.enabled = true; camera.fov = 42; document.body.classList.remove('piedi'); $('#piedi').setAttribute('aria-pressed', false); dispatchEvent(new Event('resize')); }
$('#piedi').onclick = scegliPartenza;
// Da piedi: si risale sopra il punto in cui si è e se ne sceglie un altro
$('#altro-punto').onclick = $('#altro-tocco').onclick = () => { const { x, z, giro } = camminata; camminata.esci(); partenza.apri([x, z, giro]); };
addEventListener('keydown', e => { if (e.key === 'Escape' && !cammina && !(e.target.tagName === 'INPUT' && e.target.type === 'search')) chiudi(); });

// ---- Ciclo
const ritmo = creaRitmo(renderer, { misura: parametri.has('misura'), fissa: parametri.has('fissa'), leggero }); let primaF = 0;
let esposizione = espGiorno; const posa = new Array(18).fill(0), posaPrima = new Array(18).fill(0), lato1 = new THREE.Vector3(), lato2 = new THREE.Vector3();
const orologio = new THREE.Timer(), ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
renderer.domElement.addEventListener('pointerdown', () => (volo = null)); renderer.domElement.addEventListener('wheel', () => (volo = null), { passive: true });
function fotogramma(dt = .016, t = 0) {
  if (volo) { volo.t = Math.min(1, volo.t + dt / volo.s); const e = ease(volo.t); camera.position.lerpVectors(volo.a, volo.b, e); camera.position.y += Math.sin(e * Math.PI) * volo.alza; orbita.target.lerpVectors(volo.c, volo.d, e); if (volo.t === 1) volo = null; }
  if (cammina) { if (!camminata.pausa) camminata.passo(dt); } else { orbita.update(); const y = quota(camera.position.x, camera.position.z) + 1.5; if (camera.position.y < y && camera.position.length() > 100) camera.position.y = y; }
  partenza.passo();
  if (lontanaVecchia && performance.now() - lontanaVecchia > 150) ombraLontana(); // non mentre si trascina l'ora
  const dist = cammina ? 60 : camera.position.distanceTo(orbita.target); camera.near = cammina ? .12 : THREE.MathUtils.clamp(dist * .012, .08, 6); camera.updateProjectionMatrix();
  aggiornaOmbra(cammina ? camera.position : orbita.target, dist);
  // Esposizione: l'occhio si adatta passando dal cortile alla penombra del Santo
  const p = camera.position, dentro = Math.abs(p.x) < 15.5 && Math.abs(p.z) < 5 && p.y > 2 && p.y < 17 && $('#spaccato').getAttribute('aria-pressed') !== 'true', voluta = dentro ? Math.min(espGiorno, .95) * 1.05 : dentroReggia(p) ? Math.min(espGiorno, 1.7) * 1.75 : espGiorno; // dentro, di notte, la luce è quella delle lucerne di sempre
  suoni(buio, p, camera.getWorldDirection(guarda), $('#spaccato').getAttribute('aria-pressed') !== 'true');
  if (Math.abs(voluta - esposizione) > .002) esposizione += (voluta - esposizione) * Math.min(1, dt * 1.8); renderer.toneMappingExposure = esposizione;
  sala += (+dentro - sala) * Math.min(1, dt * 2.5); colore?.ora(esposizione, ...luceOra, sala); fiammelle?.tremola(t);
  camera.updateMatrixWorld(); camera.matrixWorld.toArray(posa); posa[16] = camera.fov; posa[17] = camera.near;
  const muove = posa.some((v, i) => Math.abs(v - posaPrima[i]) > (i > 11 && i < 15 ? 4e-4 : 2e-5)); if (muove) { ferma = 0; for (let i = 0; i < 18; i++) posaPrima[i] = posa[i]; }
  arredi.visible = citta.case.visible; arredi.userData.aggiorna(camera.position); const gente = persone.userData.aggiorna(camera.position), erba = suoloVivo.aggiorna(camera, !volo && ferma === 0 && !cammina), schiere = aggiornaSchiere(camera, sole, dirSole); suoloVivo.componi(camera, schiere > 0);
  const stanze = citta.reggia.aggiorna(camera.position); if (erba || gente || stanze || schiere > 1) { ferma = 0; renderer.shadowMap.needsUpdate = true; }
  resa.raggi(raggiIn(camera.position), sole);
  if (dopo.length && ++dopo.visti > 20) { dopo.visti = 0; dopo.shift()(); ferma = 0; }
  if (sonde.lavora(ferma > 3 ? 9 : 0)) ferma = Math.min(ferma, 6); if (rimbalzo?.lavora() || !rimbalzo?.attivo && nubi.lavora()) ferma = Math.min(ferma, 2);
  const adesso = performance.now(), passato = adesso - primaF; primaF = adesso; if (resa.conScala(ritmo.inizio(adesso, resa.n >= FERMI ? 0 : passato, muove))) ferma = 0;
  resa.n = Math.min(resa.n, ferma); ferma++; persone.userData.seme.value = resa.n ? resa.passi % 720 + 1 : 0; // avanza anche quando n è trattenuto dalle luci in calcolo, se no la grana si fissa in puntini
  if (resa.n && resa.n < FERMI) { const [, , r, a] = resa.tremolio(); lato1.set(-dirSole.z, 0, dirSole.x).normalize(); lato2.crossVectors(dirSole, lato1); sole.position.copy(soleBase).addScaledVector(lato1, Math.cos(a) * r * 1300).addScaledVector(lato2, Math.sin(a) * r * 1300); renderer.shadowMap.needsUpdate = true; }
  acque.mat.uniforms.t.value = t; acque.mat.uniforms.sole.value.copy(dirSole); acque.mat.uniforms.luceA.value.copy(sole.color).multiplyScalar(sole.intensity); acque.sacre.visible = tempio.gruppo.visible;
  fumo.aggiorna(t); tempio.fiamme.material.color.setRGB(9, 4.6, 1.5).multiplyScalar(.92 + .08 * Math.sin(t * 11) * Math.sin(t * 7.3));
  camera.updateMatrixWorld(); aggiornaEtichette(); ui.segui(camera, camera.getWorldDirection(v), cammina); composer.render(dt); ritmo.fine(adesso, [`${resa.w} x ${resa.hh} punti`]); etich.render(scena, camera);
}
addEventListener('resize', () => { camera.aspect = LW() / LH(); camera.updateProjectionMatrix(); renderer.setPixelRatio(densita()); renderer.setSize(LW(), LH()); composer.setPixelRatio(densita()); composer.setSize(LW(), LH()); etich.setSize(LW(), LH()); if (window.app) fotogramma(); });
camera.position.set(150, 60, 110); orbita.target.set(14, 5, 3); VISTE.tempio();
if (parametri.has('luogo')) { const l = LUOGHI.find(l => l.id === parametri.get('luogo')); if (l) apri(l); }
if (parametri.has('fresca')) { const u = new URL(location.href); u.searchParams.delete('fresca'); history.replaceState(null, '', u); } // vedi index.html
fotogramma(); await disegnata(renderer.getContext()); setTimeout(riuscito, 6000); apriFlusso(); finita(); setTimeout(completaApp, 8000);
window.app = { ritmo, partenza, scegliPartenza, acque, schiere, rifai, flusso: statoFlusso, arredi, persone, minuti, resa, sonde, suolo, camminata, rimbalzo, nubi, cielo, muri: () => muri, esciPiedi, THREE, composer, sole, scena, camera, orbita, renderer, VISTE, apri, racconta, RACCONTI, LUOGHI, impostaOra, spaccato, entraPiedi, tempio, citta, fotogramma, fineVolo() { if (volo) volo.t = .999; }, pronta() { esposizione = dentroReggia(camera.position) ? Math.min(espGiorno, 1.7) * 1.75 : Math.abs(camera.position.x) < 15.5 && Math.abs(camera.position.z) < 5 && camera.position.y > 2 && camera.position.y < 17 ? Math.min(espGiorno, .95) * 1.05 : espGiorno; if (colore) colore.pronto = false; sala = +(Math.abs(camera.position.x) < 15.5 && Math.abs(camera.position.z) < 5 && camera.position.y > 2 && camera.position.y < 17); }, colore, fiammelle };
// A immagine finita si muove solo il fumo: 30 disegni al secondo bastano e la scheda riposa. Ogni gesto risveglia subito.
let sveglia = 0, disegnato = 0; for (const e of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchmove', 'resize']) addEventListener(e, () => (sveglia = performance.now()), { passive: true, capture: true });
renderer.setAnimationLoop(ms => { if (resa.n >= FERMI && !rimbalzo?.attivo && !nubi.attivo && !volo && !cammina && performance.now() - sveglia > 250 && ms - disegnato < 31) return; disegnato = ms; orologio.update(ms); fotogramma(THREE.MathUtils.clamp(orologio.getDelta(), 0, .05), ms / 1000); });
