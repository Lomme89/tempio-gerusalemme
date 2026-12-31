// Rete stradale: nessuna cartina riporta le vie di allora. Sono fissi (cartina WOL) porte, palazzi, scalinata e piazze;
// fra quei punti ogni strada segue il percorso meno ripido sul rilievo, come fanno le strade vere.
// Gerarchia: principale (porta-porta) > via (lungo i pendii) > gradini (vicoli che risalgono) ; sentiero = fuori le mura.
// Nessuna dipendenza da three: si prova con node scripts/prova-strade.mjs
export const PASSO = 2; const CELLA = 8, chiave = (i, j) => i * 4096 + j;
let celle = new Map();
export const azzera = () => { celle = new Map(); };
/** Punto di strada più vicino entro r (oltre la mezza larghezza), scelto fra quelli che superano f. */
export function vicine(x, z, r, f = () => true) { const k = Math.ceil((r + 3) / CELLA), a = Math.floor(x / CELLA), b = Math.floor(z / CELLA); let m = null, dm = 1e9;
  for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) for (const q of celle.get(chiave(a + i + 512, b + j + 512)) ?? []) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < r + q[2] && d < dm && f(q)) { m = q; dm = d; } } return m; }
const segna = (p, w, id, i) => { const k = chiave(Math.floor(p[0] / CELLA) + 512, Math.floor(p[1] / CELLA) + 512); celle.has(k) || celle.set(k, []); celle.get(k).push([p[0], p[1], w, id, i]); };
/** Spiazzi selciati ai piedi delle due scalinate: si disegnano come tratti di via, ma non sono vie. */
export const SPIAZZI = [{ p: [[49, 300], [59, 300]], w: 15 }, { p: [[185, -2], [185, 2]], w: 12 }].map(s => ({ ...s, tipo: 'principale' }));
export const suStrada = (x, z, m = .2) => !!vicine(x, z, m) || SPIAZZI.some(({ p: [a, b], w }) => Math.hypot(x - Math.min(b[0], Math.max(a[0], x)), z - Math.min(b[1], Math.max(a[1], z))) < w / 2 + m);

/** Percorso di minor fatica su griglia: costa la lunghezza, molto di più la pendenza, meno dove una strada c'è già. */
function percorso(da, a, { quota, ok, L = 4, x0, x1, z0, z1, ripido = .11, riuso = .5, capi = 16 }) {
  const nx = Math.ceil((x1 - x0) / L) + 1, nz = Math.ceil((z1 - z0) / L) + 1, id = p => Math.round((p[1] - z0) / L) * nx + Math.round((p[0] - x0) / L), S = id(da), T = id(a), g = new Float32Array(nx * nz).fill(1e9), pre = new Int32Array(nx * nz).fill(-1), h = [], fatto = new Uint8Array(nx * nz);
  const X = k => x0 + (k % nx) * L, Z = k => z0 + Math.floor(k / nx) * L, eu = k => Math.hypot(X(k) - a[0], Z(k) - a[1]) * .5;
  const su = (f, k) => { let i = h.push([f, k]) - 1; while (i) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } }, giu = () => { const r = h[0], u = h.pop(); if (h.length) { h[0] = u; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++; if (h[i][0] <= h[c][0]) break; [h[c], h[i]] = [h[i], h[c]]; i = c; } } return r[1]; };
  const V = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]]; g[S] = 0; su(0, S);
  while (h.length) { const k = giu(); if (fatto[k]) continue; fatto[k] = 1; if (k === T) break; const i = k % nx, j = Math.floor(k / nx), x = X(k), z = Z(k), y = quota(x, z);
    for (const [di, dj] of V) { const u = i + di, v = j + dj; if (u < 0 || v < 0 || u >= nx || v >= nz) continue; const n = v * nx + u; if (fatto[n]) continue; const X1 = X(n), Z1 = Z(n), vicinoCapo = Math.min(Math.hypot(X1 - a[0], Z1 - a[1]), Math.hypot(X1 - da[0], Z1 - da[1])) < capi; if (!vicinoCapo && !(ok(X1, Z1) && ok((x + X1) / 2, (z + Z1) / 2))) continue;
      const d = Math.hypot(di, dj) * L, p = Math.abs(quota(X1, Z1) - y) / d, c = g[k] + d * (1 + (p / ripido) ** 2) * (vicine(X1, Z1, 1) ? riuso : 1); if (c < g[n]) { g[n] = c; pre[n] = k; su(c + eu(n), n); } } }
  if (pre[T] < 0) return null; const o = []; for (let k = T; k >= 0; k = pre[k]) o.push([X(k), Z(k)]); o.reverse(); o[0] = da; o[o.length - 1] = a; return o;
}
/** Ammorbidisce e ricampiona a passo costante, senza spostare i capi. */
function liscia(p, giri = 6, fissi = []) {
  const fermo = p.map(v => fissi.some(f => f[0] === v[0] && f[1] === v[1]));
  let q = p.map(v => [...v]); for (let g = 0; g < giri; g++) q = q.map((v, i) => i && i < q.length - 1 && !fermo[i] ? [(q[i - 1][0] + v[0] * 2 + q[i + 1][0]) / 4, (q[i - 1][1] + v[1] * 2 + q[i + 1][1]) / 4] : v);
  let L = 0; const s = [0]; for (let i = 1; i < q.length; i++) s.push(L += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const n = Math.max(1, Math.round(L / PASSO)), o = []; let k = 1;
  for (let i = 0; i <= n; i++) { const t = L * i / n; while (k < q.length - 1 && s[k] < t) k++; const f = (t - s[k - 1]) / ((s[k] - s[k - 1]) || 1); o.push([q[k - 1][0] + (q[k][0] - q[k - 1][0]) * f, q[k - 1][1] + (q[k][1] - q[k - 1][1]) * f]); } return o;
}
/** assi: [{ nome, w, da, per: [...], a }] in metri. ok(x, z): dove può passare una strada. fuori: assi oltre le mura con okFuori. */
export function rete({ quota, ok, okFuori, assi, fuori = [], area = [-110, 215, -176, 806], rnd }) {
  azzera(); const vie = [], nodi = []; const pend = (x, z, d = 14) => [(quota(x + d, z) - quota(x - d, z)) / (2 * d), (quota(x, z + d) - quota(x, z - d)) / (2 * d)];
  const nodo = (p, a, b) => nodi.push({ x: p[0], z: p[1], a, b });
  const posa = (p, w, tipo, nome) => { const v = { p, w, tipo, nome, id: vie.length }; vie.push(v); p.forEach((q, i) => segna(q, w / 2, v.id, i)); return v; };
  const tratta = (asse, campo, tipo) => { const punti = [asse.da, ...(asse.per ?? []), asse.a]; let tutto = []; for (let i = 1; i < punti.length; i++) { const t = percorso(punti[i - 1], punti[i], campo); if (!t) { console.warn('strada senza percorso', asse.nome, punti[i - 1], punti[i]); return; } tutto.push(...(i > 1 ? t.slice(1) : t)); }
    // Dove ricalca una strada già posata si fonde con quella: restano solo i tratti nuovi, attaccati ai capi
    const l = liscia(tutto, asse.giri ?? 9, asse.fissi ?? asse.per), sopra = l.map(q => vicine(q[0], q[1], .6)), pezzi = []; let c = null; l.forEach((q, i) => { if (!sopra[i]) (c ??= { da: i, p: [] }).p.push(q); else if (c) { pezzi.push(c); c = null; } }); if (c) pezzi.push(c);
    for (const z of pezzi) { const i0 = z.da, i1 = z.da + z.p.length - 1, prima = i0 ? sopra[i0 - 1] : null, dopo = i1 < l.length - 1 ? sopra[i1 + 1] : null; if (z.p.length < 5 && (prima || dopo)) continue; const p = [...(prima ? [[prima[0], prima[1]]] : []), ...z.p, ...(dopo ? [[dopo[0], dopo[1]]] : [])], id = vie.length; if (prima) nodo(prima, id, prima[3]); if (dopo) nodo(dopo, id, dopo[3]); posa(p, asse.w, asse.tipo ?? tipo, asse.nome).max = asse.max; } };
  const dentro = { quota, ok, x0: area[0], x1: area[1], z0: area[2], z1: area[3] }; for (const a of assi) tratta(a, dentro, 'principale');
  // Vie secondarie: seguono le curve di livello e finiscono innestandosi nella prima strada che incontrano
  const cammina = (x, z, s) => { const o = []; let giro = 0, ux = 0, uz = 0, x0 = x, z0 = z;
    for (let i = 0; i < 80; i++) { const [gx, gz] = pend(x, z), g = Math.hypot(gx, gz); let dx = -gz * s, dz = gx * s; if (i && dx * ux + dz * uz < 0) { dx = -dx; dz = -dz; } if (g < .025) { dx = ux || 0; dz = uz || s; } const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n; if (i) { dx = ux * .72 + dx * .28; dz = uz * .72 + dz * .28; const m = Math.hypot(dx, dz); dx /= m; dz /= m; } if (i) giro += Math.atan2(ux * dz - uz * dx, ux * dx + uz * dz); if (Math.abs(giro) > 1.9) break; ux = dx; uz = dz; const X = x + dx * PASSO, Z = z + dz * PASSO;
      const q = i > 1 && vicine(X, Z, 7.5, q => (q[0] - x) * ux + (q[1] - z) * uz > .5 && Math.abs(quota(q[0], q[1]) - quota(x, z)) < 2.6); if (q) { const d = Math.hypot(q[0] - x, q[1] - z), k = Math.max(1, Math.round(d / PASSO)); for (let j = 1; j <= k; j++) o.push([x + (q[0] - x) * j / k, z + (q[1] - z) * j / k]); return { o, q }; }
      if (!ok(X, Z) || vicine(X, Z, 6)) break; if (o.length > 14 && Math.hypot(X - x0, Z - z0) < 10) break; x = X; z = Z; o.push([x, z]); } return { o, q: null }; };
  const semi = []; for (let x = area[0]; x < area[1]; x += 4) for (let z = area[2]; z < area[3]; z += 4) semi.push([x, z, 0]); 
  // si parte vicino alle strade già tracciate, così la trama cresce dagli assi verso le mura a isolati di profondità costante
  for (let giro = 0; giro < 400; giro++) { let scelto = null, best = 1e9; for (const s of semi) { if (s[2]) continue; const [x, z] = s; if (!ok(x, z)) { s[2] = 1; continue; } if (vicine(x, z, 14.5)) { s[2] = 1; continue; } const q = vicine(x, z, 34), d = q ? Math.hypot(q[0] - x, q[1] - z) : 60; if (d < best) { best = d; scelto = s; } }
    if (!scelto) break; scelto[2] = 1; const [x, z] = scelto, a = cammina(x, z, -1), b = cammina(x, z, 1), p = [...a.o.slice().reverse(), [x, z], ...b.o]; if (p.length < 8) continue; const id = vie.length; let ql = b.q;
    if (!a.q && !b.q) { // isolata: la si collega col percorso più dolce, altrimenti non esiste
      const capo = p[p.length - 1], v = vicine(capo[0], capo[1], 45); if (!v) continue; const t = percorso(capo, [v[0], v[1]], { ...dentro, ripido: .16, capi: 3 }); if (!t || t.length > 22) continue; p.push(...liscia(t, 3).slice(1)); ql = v; }
    if (a.q) nodo(a.q, id, a.q[3]); if (ql) nodo(ql, id, ql[3]); posa(p, 2.4, 'via'); }
  // Vie cieche: dove una strada passa vicino ci si allaccia, le altre restano vicoli chiusi fra le case
  for (const v of vie.slice()) if (v.tipo === 'via') for (const capo of [0, 1]) { const q = v.p[capo ? v.p.length - 1 : 0]; if (nodi.some(n => Math.hypot(n.x - q[0], n.z - q[1]) < 2.5)) continue; const o = vicine(q[0], q[1], 24, r => r[3] !== v.id); if (!o) continue; const t = percorso(q, [o[0], o[1]], { ...dentro, L: 3, ripido: .14, capi: 3 }); if (!t || t.length > 14 || t.length < 2) continue; const c = liscia(t, 4), id = vie.length; nodo(q, id, v.id); nodo(o, id, o[3]); posa(c, 2.2, 'via'); }
  // Vicoli a gradini: a intervalli regolari risalgono il pendio da una via alla successiva
  const scale = []; for (const v of vie.slice()) for (let i = 5; i < v.p.length - 4; i += 13) { for (const s of [1, -1]) { let [x, z] = v.p[i]; if (scale.some(q => Math.hypot(q[0] - x, q[1] - z) < 19)) continue; const a = v.p[i - 1], b = v.p[i + 1], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, [gx, gz] = pend(x, z), nx = -(b[1] - a[1]) / m, nz = (b[0] - a[0]) / m, verso = s * (Math.sign(nx * gx + nz * gz) || 1), o = [[x, z]]; let q = null;
        for (let k = 0; k < 17; k++) { const X = x + nx * verso * PASSO, Z = z + nz * verso * PASSO; if (!ok(X, Z) || Math.abs(quota(X, Z) - quota(x, z)) > PASSO * .72) { q = null; break; } q = k > 2 && vicine(X, Z, 1.6, q => q[3] !== v.id); if (q) { o.push([q[0], q[1]]); break; } o.push([X, Z]); x = X; z = Z; } if (!q || o.length < 5) continue; const id = vie.length; nodo(v.p[i], id, v.id); nodo(q, id, q[3]); scale.push(o[0], o[o.length >> 1], o[o.length - 1]); posa(o, 1.8, 'gradini'); } }
  if (okFuori) for (const a of fuori) tratta({ w: 2.4, ...a }, { quota, ok: okFuori, L: 8, x0: -420, x1: 940, z0: -420, z1: 1290, ripido: .14, riuso: .6 }, 'sentiero');
  return { vie, nodi };
}
