// Interfaccia: una pianta vera (mura, vie, acqua e volumi del Tempio presi dal modello) con l'elenco dei luoghi come legenda.
// La pianta sta in alto, col nord in su; ogni luogo ha lo stesso numero sulla pianta e nell'elenco.
import { CUBITO as C, GRANDE_CORTILE as G, SCALINATA as S, SCALA_EST as E, TERRAZZE } from './geo.js';
import { mura, interno, canale, vasche } from './pianta.js';
import { ostacoli } from './tempio.js';
import { BASI, linkBibbia, linkVoce } from './luoghi.js';
import { stretto } from './mezzo.js';

const $ = s => document.querySelector(s), NS = 'http://www.w3.org/2000/svg';
const crea = (tag, props = {}, ...figli) => { const e = Object.assign(document.createElement(tag), props); e.append(...figli.filter(f => f != null)); return e; };
const svg = (tag, attr = {}, ...figli) => { const e = document.createElementNS(NS, tag); for (const k in attr) e.setAttribute(k, attr[k]); e.append(...figli); return e; };
const P = l => 'M' + l.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'), R = (a, b, c, d) => `M${a.toFixed(1)} ${c.toFixed(1)}H${b.toFixed(1)}V${d.toFixed(1)}H${a.toFixed(1)}Z`;
const link = (testo, href) => crea('a', { href, target: '_blank', rel: 'noopener', textContent: testo });
/** Segno della certezza: pieno = misure bibliche, anello = dalla cartina, tratteggiato = ipotesi. */
const icona = n => svg('svg', { class: 'i', 'aria-hidden': 'true' }, svg('use', { href: '#i-' + n }));
const segno = base => svg('svg', { class: 'segno ' + base, viewBox: '-6 -6 12 12', 'aria-hidden': 'true' }, svg('circle', { r: 4 }));

/** Disegno della città in metri, riusato dalla pianta del pannello e da quella della camminata. */
function disegno(vie, case_) {
  const via = (...t) => vie.filter(v => t.includes(v.tipo)).map(v => P(v.p)).join('');
  return svg('g', { id: 'disegno' },
    svg('path', { class: 'd-mura', d: P(mura) + 'Z' }), svg('path', { class: 'd-sentieri', d: via('sentiero') }), svg('path', { class: 'd-vie', d: via('via', 'gradini') }), svg('path', { class: 'd-assi', d: via('principale') }),
    svg('path', { class: 'd-case', d: case_.map(c => R(c.x - 2.7, c.x + 2.7, c.z - 2.7, c.z + 2.7)).join('') }),
    svg('path', { class: 'd-acqua-linea', d: P(canale.filter((_, i) => i % 5 === 0).map(q => [q.x, q.z])) }), svg('path', { class: 'd-acqua', d: vasche.map(v => P(v.poli) + 'Z').join('') }),
    svg('path', { class: 'd-corte', d: R(G.x0, G.x1, G.z0, G.z1) + R(S.x0, S.x1, S.z0, S.z1) + R(G.x1, E.x1, E.z0, E.z1) }), svg('path', { class: 'd-palazzi', d: Object.values(TERRAZZE).map(t => R(...t)).join('') }),
    svg('path', { class: 'd-interno', d: P(interno) }), svg('path', { class: 'd-tempio', d: ostacoli.map(r => R(...r.map(v => v * C))).join('') }));
}

export function creaUI({ LUOGHI, RACCONTI, vie, case_, vicine, su }) {
  document.body.append(svg('svg', { class: 'riserva', 'aria-hidden': 'true' }, svg('defs', {}, disegno(vie, case_))));
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const elenco = $('#elenco'), quadro = $('#quadro'), tab = [...document.querySelectorAll('[data-gruppo]')], perId = Object.fromEntries(LUOGHI.map(l => [l.id, l]));
  const mondo = svg('g', { class: 'mondo' }, svg('use', { href: '#disegno' }), svg('path', { class: 'd-percorso' })), linee = svg('g', { class: 'linee' }), punti = svg('g', { class: 'punti' }), occhio = svg('g', { class: 'occhio' }, svg('path', { d: 'M0 0L-10 -23A25 25 0 0 1 10 -23Z' }), svg('circle', { r: 4 }));
  const nord = svg('g', { class: 'nord' }, svg('path', { d: 'M0 9V-9M-3.5 -4.5L0 -9L3.5 -4.5' }), svg('text', { y: -13 }, 'N')); quadro.append(mondo, occhio, linee, punti, nord);
  let gruppo = 'Tempio', scelto = null, racconto = null, cerca = '', righe = [], M = null, sopra = null, prima = '';

  // ---- Inquadratura della pianta: ciò che si elenca, col nord in alto
  function inquadra() {
    const w = quadro.clientWidth, h = quadro.clientHeight; if (!w || !h) return; let x0, x1, z0, z1; const di = (l, m) => { x0 = Math.min(...l.map(p => p[0])) - m; x1 = Math.max(...l.map(p => p[0])) + m; z0 = Math.min(...l.map(p => p[1])) - m; z1 = Math.max(...l.map(p => p[1])) + m; };
    if (gruppo === 'Dintorni' && !cerca && !racconto) di([...mura, ...righe.map(r => [r.l.pos.x, r.l.pos.z])], 40); else if (racconto) di([...racconto.r.via, ...righe.map(r => [r.l.pos.x, r.l.pos.z])], 40); else if (gruppo === 'Tempio' && !cerca) [x0, x1, z0, z1] = [-39, 87, -46, 50]; else { const l = righe.length ? righe.map(r => r.l) : LUOGHI.filter(l => l.g === 'Città'); di(l.map(l => [l.pos.x, l.pos.z]), 45); }
    const s = Math.min((w - 24) / (x1 - x0), (h - 24) / (z1 - z0), 3.4); M = [s, 0, 0, s, w / 2 - s * (x0 + x1) / 2, h / 2 - s * (z0 + z1) / 2];
    mondo.style.transform = `matrix(${M.map(v => v.toFixed(4)).join()})`; nord.style.transform = `translate(20px, ${h - 18}px)`; mondo.lastChild.setAttribute('d', racconto ? P(racconto.r.via) : '');
  }
  const su_ = (x, z) => [M[0] * x + M[2] * z + M[4], M[1] * x + M[3] * z + M[5]];
  /** Numeri sulla pianta. Quelli che si coprirebbero si scostano, con un trattino fino al punto vero. */
  function lega() {
    if (!M) return; const w = quadro.clientWidth, h = quadro.clientHeight, q = righe.map(r => { const [x, y] = su_(r.l.pos.x, r.l.pos.z); return { r, x0: x, y0: y, x, y }; }), D = 20;
    for (let k = 0; k < 60; k++) { let mosso = false; for (let i = 0; i < q.length; i++) for (let j = 0; j < i; j++) { const a = q[i], b = q[j]; let dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy); if (d >= D) continue; if (d < .1) { dx = Math.cos(i * 2.4); dy = Math.sin(i * 2.4); d = 1; } const m = (D - Math.min(d, D)) / 2 + .1; a.x += dx / d * m; a.y += dy / d * m; b.x -= dx / d * m; b.y -= dy / d * m; mosso = true; } for (const a of q) { a.x = Math.max(12, Math.min(w - 12, a.x)); a.y = Math.max(12, Math.min(h - 12, a.y)); } if (!mosso) break; }
    linee.replaceChildren(...q.filter(a => Math.hypot(a.x - a.x0, a.y - a.y0) > 5).flatMap(a => [svg('path', { d: `M${a.x0.toFixed(1)} ${a.y0.toFixed(1)}L${a.x.toFixed(1)} ${a.y.toFixed(1)}` }), svg('circle', { cx: a.x0, cy: a.y0, r: 2 })]));
    const vivo = a => a.r.l === scelto || a.r.l === sopra; punti.replaceChildren(...q.sort((a, b) => vivo(a) - vivo(b)).map(a => { const g = svg('g', { class: a.r.l.base + (vivo(a) ? ' vivo' : ''), transform: `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)})` }, svg('circle', { r: 9 }), svg('text', { y: 4 }, a.r.n), svg('title', {}, a.r.l.nome)); g.onclick = () => a.r.el.click(); g.onpointerenter = () => a.r.el.classList.add('sopra'); g.onpointerleave = () => a.r.el.classList.remove('sopra'); return g; }));
  }
  const riga = (l, n) => { const el = crea('button', { type: 'button', className: 'riga' + (l === scelto ? ' scelta' : ''), onclick: () => racconto ? su.racconta(racconto.r, racconto.r.tappe.indexOf(l.id)) : su.apri(l) }, crea('span', { className: 'num ' + l.base, textContent: n }), crea('span', { className: 'nome', textContent: l.nome })); if (l === scelto) el.setAttribute('aria-current', 'true');
    for (const [ev, v] of [['pointerenter', l], ['pointerleave', null], ['focus', l], ['blur', null]]) el.addEventListener(ev, () => { sopra = v; lega(); }); righe.push({ el, l, n }); return el; };
  const colonne = l => crea('div', { className: 'colonne' }, ...l);

  function mostra() {
    const k = cerca.trim().toLowerCase(), chiave = k + '|' + gruppo + '|' + (racconto?.r.id ?? ''), nuova = chiave !== prima; prima = chiave; righe = []; sopra = null; const f = [], y = elenco.scrollTop;
    for (const t of tab) t.setAttribute('aria-selected', !k && t.dataset.gruppo === gruppo);
    const storie = l => l.map(r => crea('button', { type: 'button', className: 'storia', onclick: () => su.racconta(r, 0) }, crea('span', { className: 'nome', textContent: r.nome }), crea('span', { className: 'passo', textContent: `${r.rif}, ${r.tappe.length} tappe` })));
    if (k) { const l = LUOGHI.filter(l => (l.nome + ' ' + l.testo + ' ' + l.rif.join(' ')).toLowerCase().includes(k)).sort((a, b) => b.nome.toLowerCase().includes(k) - a.nome.toLowerCase().includes(k)), r = RACCONTI.filter(r => (r.nome + r.testo + r.rif).toLowerCase().includes(k)); f.push(colonne(l.map((l, i) => riga(l, i + 1))), ...storie(r)); if (!l.length) f.shift();
      if (!f.length) f.push(crea('p', { className: 'vuoto', textContent: `Nessun luogo per “${cerca.trim()}”. Prova un nome, come Ghihon, o un riferimento, come 1Re 7.` })); }
    else if (racconto) f.push(crea('button', { type: 'button', className: 'indietro', textContent: 'Tutti i racconti', onclick: () => su.chiudi() }), crea('h2', { textContent: racconto.r.nome }), crea('p', { className: 'trama' }, racconto.r.testo + ' ', link(racconto.r.rif, linkBibbia(racconto.r.rif))), colonne(racconto.r.tappe.map((t, i) => riga(perId[t], i + 1))));
    else if (gruppo === 'Racconti') f.push(...storie(RACCONTI));
    else { const l = LUOGHI.filter(l => l.g === gruppo); f.push(colonne((l.every(l => l.n) ? l.sort((a, b) => a.n - b.n) : l.sort((a, b) => a.pos.z - b.pos.z)).map((l, i) => riga(l, l.n ?? i + 1)))); }
    elenco.replaceChildren(...f); elenco.scrollTop = nuova ? 0 : y; $('#legenda').hidden = !k && gruppo === 'Racconti' && !racconto; righe.find(r => r.l === scelto)?.el.scrollIntoView({ block: 'nearest' });
    inquadra(); lega(); if (nuova && !calmo) { quadro.classList.remove('entra'); void quadro.getBoundingClientRect(); quadro.classList.add('entra'); }
  }

  // ---- Pannello, schede e finestre
  const apriPannello = si => { document.body.classList.toggle('con-pianta', si); $('#apri-indice').setAttribute('aria-expanded', si); dispatchEvent(new Event('resize')); if (si) { quadro.classList.add('subito'); inquadra(); lega(); quadro.getBoundingClientRect(); requestAnimationFrame(() => quadro.classList.remove('subito')); } };
  $('#apri-indice').onclick = $('#pianta-partenza').onclick = () => { const si = !document.body.classList.contains('con-pianta'); apriPannello(si); if (si) $('#chiudi-indice').focus({ focusVisible: false }); }; $('#chiudi-indice').onclick = () => { apriPannello(false); $('#apri-indice').focus({ focusVisible: false }); };
  stretto.addEventListener('change', e => { apriPannello(!e.matches); scheda(); });
  for (const t of tab) t.onclick = () => { gruppo = t.dataset.gruppo; cerca = $('#cerca').value = ''; if (scelto || racconto) su.chiudi(); else mostra(); }; // la scheda sta al posto dell'elenco
  $('#gruppi').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const n = tab[(tab.indexOf(document.activeElement) + d + tab.length) % tab.length]; n.focus(); n.click(); });
  $('#cerca').oninput = e => { cerca = e.target.value; if (scelto) su.chiudi(); else mostra(); }; new ResizeObserver(() => { inquadra(); lega(); }).observe(quadro);
  // Fogli che salgono dalla barra: uno alla volta, si chiudono toccando altrove
  const fogli = [['#apri-opzioni', '#opzioni', (e, si) => { e.hidden = !si; }], ['#apri-viste', '#viste', (e, si) => e.classList.toggle('aperte', si)]].map(([b, f, metti]) => ({ b: $(b), f: $(f), si: false, apri(si) { this.si = si; metti(this.f, si); this.b.setAttribute('aria-expanded', si); } }));
  for (const o of fogli) o.b.onclick = () => { const si = !o.si; fogli.forEach(a => a.apri(a === o && si)); if (stretto.matches) apriPannello(false); };
  $('#viste').addEventListener('click', () => fogli[1].apri(false));
  addEventListener('pointerdown', e => { for (const o of fogli) if (o.si && !o.f.contains(e.target) && !o.b.contains(e.target)) o.apri(false); }, true); addEventListener('keydown', e => { const o = e.key === 'Escape' && fogli.find(o => o.si); if (o) { o.apri(false); o.b.focus(); e.stopImmediatePropagation(); } }, true);
  // La scena occupa solo lo spazio lasciato libero da barra, scheda e scelta della partenza
  const radice = document.documentElement, alto = e => e.offsetParent === null && !e.offsetHeight ? 0 : e.offsetHeight; let misure = '';
  function assesta() { const s = $('#scheda'), base = Math.max(alto($('#barra')), alto($('#partenza'))), su = stretto.matches && alto(s), lato = su && s.offsetTop === 0, a = `${base + (lato ? 0 : su || 0)}px`, b = `${lato ? s.offsetWidth : 0}px`; if (document.body.classList.contains('con-pianta') && stretto.matches || misure === a + b) return; misure = a + b; radice.style.setProperty('--sotto', a); radice.style.setProperty('--fianco', b); dispatchEvent(new Event('resize')); }
  const occhi = new ResizeObserver(assesta); for (const e of ['#barra', '#partenza', '#scheda', '#indice']) occhi.observe($(e));

  function scheda() {
    const s = $('#scheda'), casa = stretto.matches ? document.body : $('#pianta'); if (s.parentNode !== casa) casa.append(s); document.body.classList.toggle('con-scheda', !!scelto); s.hidden = !scelto; if (!scelto) return; const l = scelto, f = [racconto ? crea('p', { className: 'tappa', textContent: `${racconto.r.nome}, tappa ${racconto.i + 1} di ${racconto.r.tappe.length}` }) : null, crea('button', { type: 'button', className: 'chiudi', onclick: su.chiudi }, icona('chiudi'), 'Chiudi'), crea('h2', { textContent: l.nome }), crea('p', { className: 'base' }, segno(l.base), BASI[l.base]), crea('p', { className: 'testo', textContent: l.testo }),
      l.rif.length ? crea('ul', { className: 'rif' }, ...l.rif.map(r => crea('li', {}, link(r, linkBibbia(r))))) : null, crea('p', { className: 'voce' }, icona('voce'), link('Leggi la voce su WOL', linkVoce(l.voce)))];
    if (racconto) { const { r, i } = racconto, vai = (j, c) => crea('button', { type: 'button', className: c, onclick: () => su.racconta(r, j) }, ...(c === 'avanti' ? [crea('span', { textContent: 'Avanti: ' + perId[r.tappe[j]].nome }), icona('avanti')] : [icona('indietro'), 'Indietro'])); f.push(crea('div', { className: 'azioni' }, crea('div', { className: 'filo', ariaHidden: 'true' }, ...r.tappe.map((_, j) => crea('i', { className: j <= i ? 'fatta' : '' }))), crea('div', { className: 'tappe' }, i ? vai(i - 1, 'prima') : null, i < r.tappe.length - 1 ? vai(i + 1, 'avanti') : crea('button', { type: 'button', className: 'avanti', textContent: 'Fine del racconto', onclick: su.chiudi })))); }
    else if (!l.dentro) f.push(crea('div', { className: 'azioni' }, crea('button', { type: 'button', className: 'cammina', onclick: su.piedi }, icona('piedi'), crea('span', { textContent: 'Cammina qui' }))));
    s.replaceChildren(...f.filter(Boolean)); s.scrollTop = 0;
  }

  // ---- Dove sei: segno sulla pianta e, a piedi, una piantina con il nome del posto
  const passi = $('#passi'), mini = svg('g', {}, svg('use', { href: '#disegno' })), freccia = svg('path', { class: 'io', d: 'M0 -9L6.5 7L0 3.5L-6.5 7Z' }); $('#piantina').append(mini, freccia); let quando = 0, dove = '';
  const nomi = new Map(vie.map(v => [v.id, v.nome])), posto = (x, z) => { let m = null, dm = 34; for (const l of LUOGHI) { if (l.dentro) continue; const d = Math.hypot(l.pos.x - x, l.pos.z - z); if (d < dm) { dm = d; m = l; } } if (m) return m.nome; const q = vicine(x, z, 2); return q && nomi.get(q[3]) || (x > G.x0 && x < G.x1 && z > G.z0 && z < G.z1 ? 'Grande cortile' : ''); };
  function segui(camera, d, cammina) {
    const t = performance.now(); if (t - quando < 90) return; quando = t; const p = camera.position, a = Math.atan2(d.x, -d.z) * 180 / Math.PI;
    if (cammina) { mini.setAttribute('transform', `scale(1.5) translate(${-p.x.toFixed(2)} ${-p.z.toFixed(2)})`); freccia.setAttribute('transform', `rotate(${a.toFixed(1)})`); const n = posto(p.x, p.z); if (n !== dove) { dove = n; $('#dove').textContent = n; } return; }
    if (!M) return; const [x, y] = su_(p.x, p.z); occhio.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${a.toFixed(1)}deg)`;
  }
  // Mentre si sceglie la partenza, ogni punto della pianta è buono
  quadro.addEventListener('click', e => { if (!M || e.target.closest('.punti') || !document.body.classList.contains('scegli')) return; const b = quadro.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (stretto.matches) apriPannello(false); su.punto((x - M[4]) / M[0], (y - M[5]) / M[3]); });
  const stato = (l, r) => { scelto = l; racconto = r ?? null; if (l && !r && !cerca) gruppo = l.g; if (r) { gruppo = 'Racconti'; cerca = $('#cerca').value = ''; } if (l) apriPannello(!stretto.matches); mostra(); scheda(); inquadra(); lega(); };
  mostra(); return { stato, segui, passi, posto, stringi: () => { if (stretto.matches) apriPannello(false); } };
}
