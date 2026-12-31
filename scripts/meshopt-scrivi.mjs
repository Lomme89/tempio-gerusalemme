// Codificatore dei flussi EXT_meshopt_compression (attributi v0, triangoli v1), scritto dalla specifica Khronos dell'estensione. Lo legge il decoder ufficiale incluso in three.
const zz = d => { d = (d << 24) >> 24; return ((d >> 7) ^ (d << 1)) & 255; };
/** Attributi: differenze byte per byte rispetto al vertice precedente, in gruppi di 16 a 0, 2, 4 o 8 bit. */
export function attributi(buf, n, passo) {
  const out = [0xa0], blocco = Math.min(256, Math.floor(8192 / passo) & ~15), prec = Uint8Array.from(buf.subarray(0, passo)), D = new Uint8Array(256);
  for (let da = 0; da < n; da += blocco) { const m = Math.min(blocco, n - da), g = Math.ceil(m / 16);
    for (let k = 0; k < passo; k++) { D.fill(0); let p = prec[k]; for (let i = 0; i < m; i++) { const v = buf[(da + i) * passo + k]; D[i] = zz(v - p); p = v; } prec[k] = p;
      const testa = out.length, corpo = []; for (let i = 0; i < Math.ceil(g / 4); i++) out.push(0);
      for (let q = 0; q < g; q++) { const s = D.subarray(q * 16, q * 16 + 16); let mx = 0, e2 = 0, e4 = 0; for (const v of s) { if (v > mx) mx = v; if (v >= 3) e2++; if (v >= 15) e4++; } const costo = [mx ? 1e9 : 0, 4 + e2, 8 + e4, 16]; let modo = 0; for (let c = 1; c < 4; c++) if (costo[c] < costo[modo]) modo = c;
        out[testa + (q >> 2)] |= modo << ((q & 3) * 2); if (modo === 3) corpo.push(...s); else if (modo) { const bit = modo * 2, sen = (1 << bit) - 1, per = 8 / bit; for (let i = 0; i < 16; i += per) { let b = 0; for (let j = 0; j < per; j++) b = (b << bit) | Math.min(sen, s[i + j]); corpo.push(b); } for (const v of s) if (v >= sen) corpo.push(v); } }
      for (const b of corpo) out.push(b); } }
  for (let i = passo; i < 32; i++) out.push(0); for (let k = 0; k < passo; k++) out.push(buf[k]); return Uint8Array.from(out);
}
/** Riordina i triangoli per adiacenza (cache dei vertici della GPU e codici corti) e i vertici per primo uso. Restituisce [indici, ordine dei vertici]. */
export function riordina(ind, nv) {
  const nt = ind.length / 3, capo = new Int32Array(nv + 1), usati = new Uint8Array(nt); for (const v of ind) capo[v + 1]++; for (let i = 0; i < nv; i++) capo[i + 1] += capo[i]; const pos = capo.slice(), lista = new Int32Array(ind.length); ind.forEach((v, i) => { lista[pos[v]++] = Math.floor(i / 3); });
  const out = new Uint32Array(ind.length), cache = []; let o = 0, seme = 0; const vivi = new Int32Array(nv); for (const v of ind) vivi[v]++;
  while (o < out.length) { let best = -1, bp = -1; for (let c = cache.length - 1, r = 0; c >= 0 && r < 16; c--, r++) { const v = cache[c]; if (!vivi[v]) continue; for (let i = capo[v]; i < capo[v + 1]; i++) { const t = lista[i]; if (usati[t]) continue; let p = 0; for (let k = 0; k < 3; k++) { const w = ind[t * 3 + k], q = cache.lastIndexOf(w); if (q >= 0) p += 4 + (q - cache.length + 24) * .12; p += 1.5 / vivi[w]; } if (p > bp) { bp = p; best = t; } } if (bp > 10) break; }
    if (best < 0) { while (usati[seme]) seme++; best = seme; } usati[best] = 1; for (let k = 0; k < 3; k++) { const v = ind[best * 3 + k]; out[o++] = v; vivi[v]--; const q = cache.lastIndexOf(v); if (q >= 0) cache.splice(q, 1); cache.push(v); } while (cache.length > 24) cache.shift(); }
  const nuovo = new Int32Array(nv).fill(-1), ordine = []; for (let i = 0; i < out.length; i++) { const v = out[i]; if (nuovo[v] < 0) { nuovo[v] = ordine.length; ordine.push(v); } out[i] = nuovo[v]; } return [out, ordine];
}
/** Triangoli: ogni faccia riusa uno degli ultimi 15 lati e uno degli ultimi vertici. */
export function triangoli(ind) {
  const codici = [], dati = [], E = Array.from({ length: 16 }, () => [-1, -1]), V = new Array(16).fill(-1); let eo = 0, vo = 0, next = 0, last = 0;
  const pe = (a, b) => { E[eo] = [a, b]; eo = (eo + 1) & 15; }, pv = v => { V[vo] = v; vo = (vo + 1) & 15; }, idx = v => { let d = v - last; d = ((d << 1) ^ (d >> 31)) >>> 0; last = v; do { dati.push((d & 127) | (d > 127 ? 128 : 0)); d >>>= 7; } while (d); }, cerca = (v, da, max) => { for (let i = da; i < max; i++) if (V[(vo - i) & 15] === v) return i; return -1; };
  for (let t = 0; t < ind.length; t += 3) { const T = [ind[t], ind[t + 1], ind[t + 2]]; let fe = -1, rot = 0; for (let e = 0; e < 15 && fe < 0; e++) { const [x, y] = E[(eo - 1 - e) & 15]; for (let r = 0; r < 3; r++) if (T[r] === x && T[(r + 1) % 3] === y) { fe = e; rot = r; break; } }
    if (fe >= 0) { const a = T[rot], b = T[(rot + 1) % 3], c = T[(rot + 2) % 3]; let q; if (c === next) { q = 0; next++; pv(c); } else { q = -1; for (let i = 1; i < 13; i++) if (V[(vo - 1 - i) & 15] === c) { q = i; break; } if (q < 0) { if (c === last - 1) { q = 13; last = c; } else if (c === last + 1) { q = 14; last = c; } else q = 15; pv(c); } } codici.push((fe << 4) | q); if (q === 15) idx(c); pe(c, b); pe(a, c); continue; }
    let r = [0, 1, 2].find(k => T[k] === next) ?? 0; const a = T[r], b = T[(r + 1) % 3], c = T[(r + 2) % 3]; const nuovo = a === next; let nx = nuovo ? next + 1 : next, fb, fc; if (b === nx) { fb = 0; nx++; } else { fb = cerca(b, 1, 15); if (fb < 0) fb = 15; } if (c === nx) { fc = 0; nx++; } else { fc = cerca(c, 1, 15); if (fc < 0) fc = 15; }
    if (!fb && !fc && nuovo && next === 0) { fb = 15; nx = next + 1; if (c === nx) { fc = 0; nx++; } else fc = 15; } // aux 0 azzera il contatore: si evita
    if (nuovo && fb === 0 && fc === 0) { codici.push(0xf0); next = nx; } else { codici.push(nuovo ? 0xfe : 0xff); dati.push((fb << 4) | fc); next = nx; if (!nuovo) idx(a); if (fb === 15) idx(b); if (fc === 15) idx(c); }
    pv(a); if (fb === 0 || fb === 15) pv(b); if (fc === 0 || fc === 15) pv(c); pe(b, a); pe(c, b); pe(a, c); }
  return Uint8Array.from([0xe1, ...codici, ...dati, ...new Array(16).fill(0)]);
}
