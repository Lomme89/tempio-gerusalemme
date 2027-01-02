"""Distende i triangoli ripiegati della stoffa (cuciture delle maniche accartocciate) e chiude i buchini, direttamente nei GLB di asset/modelli/persone.
stira.py <file.glb...>   poi: node scripts/comprimi-modelli.mjs persone; togli_pelo.py public/modelli/persone/*.glb"""
import sys, json, struct, numpy as np
from collections import defaultdict
from scipy.spatial import cKDTree
import scipy.sparse as sp
def leggi(f): b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), bytearray(b[28 + n:])
def vista(j, bn, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5126: 'f4', 5123: 'u2', 5125: 'u4', 5121: 'u1'}[a['componentType']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; assert v.get('byteStride', 0) in (0, c * np.dtype(t).itemsize)
    return np.frombuffer(bn, t, a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c) if c > 1 else np.frombuffer(bn, t, a['count'], v.get('byteOffset', 0) + a.get('byteOffset', 0))
def prim(j, nome): return [p for n in j['nodes'] if n.get('name', '').split('.')[0] == nome for p in j['meshes'][n['mesh']]['primitives']]
def normali(u, f): N = np.cross(u[f[:, 1]] - u[f[:, 0]], u[f[:, 2]] - u[f[:, 0]]); return N, N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-15)
def lati(f): # spigolo -> due facce, e spigoli di bordo
    e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), axis=1); t = np.tile(np.arange(len(f)), 3); o = np.lexsort((e[:, 1], e[:, 0])); e, t = e[o], t[o]; ug = (e[1:] == e[:-1]).all(1); i = np.flatnonzero(ug); solo = np.ones(len(e), bool); solo[i] = solo[i + 1] = False; return e[i], t[i], t[i + 1], e[solo]
def piegati(u, f, L): _, n = normali(u, f); return (n[L[1]] * n[L[2]]).sum(1)
def stira(u, f, pelle, pn, cima=None, max_=.030):
    L = lati(f); bordo = np.zeros(len(u), bool); bordo[L[3]] = True; u0 = u.copy(); kd = cKDTree(pelle); n = len(u)
    def media(e): A = sp.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); return A, np.asarray(A.sum(1)).ravel()
    A, ga = media(np.concatenate([L[0], L[3]])); B, gb = media(L[3]); lap = lambda u: np.where(bordo[:, None], (B @ u) / np.maximum(gb, 1)[:, None], (A @ u) / np.maximum(ga, 1)[:, None]) - u
    d0, i0 = kd.query(u); fuori0 = ((u - pelle[i0]) * pn[i0]).sum(1)
    alto = u[:, 1].max() if cima is None else cima; zona = np.clip((u[:, 1] - alto + .44) / .08, 0, 1) # dalle spalle alla vita: più giù le pieghe sono del panneggio
    for giro in range(14):
        d = piegati(u, f, L); w = np.zeros(n); w[L[0][d < (-.1 if giro else .0)]] = 1
        if not (w * zona).any(): break
        for _ in range(2): w = np.maximum(w, .5 * (A.multiply(w[None, :]).max(1).toarray().ravel()))
        w = w * zona
        for k in range(5): u = u + lap(u) * (w * .5)[:, None]
        for k in range(4): u = u + lap(u) * (w * .5)[:, None]; u = u - lap(u) * (w * .53)[:, None] # Taubin: liscia senza sgonfiare
        s = u - u0; l = np.linalg.norm(s, axis=1); u = u0 + s * np.minimum(1, max_ / np.maximum(l, 1e-9))[:, None]
        dd, i = kd.query(u); e = ((u - pelle[i]) * pn[i]).sum(1); m = (dd < .03) & (e < np.minimum(.0035, fuori0)) & (l > 1e-5); u[m] += pn[i[m]] * (np.minimum(.0035, fuori0[m]) - e[m])[:, None]
    return u
if __name__ == '__main__':
    for file in sys.argv[1:]:
        j, bn = leggi(file); P = prim(j, 'pelle')[0]; pelle, pn = vista(j, bn, P['attributes']['POSITION']).astype(float), vista(j, bn, P['attributes']['NORMAL']).astype(float); nuovi = []; detto = []
        cima = vista(j, bn, prim(j, 'tunica_v')[0]['attributes']['POSITION'])[:, 1].max()
        for nome in ('tunica_v', 'mantello_v'):
            for p in prim(j, nome):
                at = p['attributes']; v = vista(j, bn, at['POSITION']); f0 = vista(j, bn, p['indices']).astype(int).reshape(-1, 3); u, i = np.unique(np.round(v.astype(float), 5), axis=0, return_inverse=True); i = i.ravel(); f = i[f0]; buono = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); f = f[buono]
                # buchini: anelli di bordo di pochi punti, lontani dagli orli veri
                _, _, _, b = lati(f); vic = defaultdict(list); [(vic[x].append(y), vic[y].append(x)) for x, y in b]; visti = set(); buchi = []
                for s in list(vic):
                    if s in visti: continue
                    g = [s]; visti.add(s)
                    while True:
                        k = [w for w in vic[g[-1]] if w not in visti]
                        if not k: break
                        g.append(k[0]); visti.add(k[0])
                    if 3 <= len(g) <= 14 and all(len(vic[x]) == 2 for x in g) and g[0] in vic[g[-1]]: buchi.append(g)
                verso = {(q[a], q[(a + 1) % 3]) for q in f for a in range(3)}; agg = [] # un ventaglio, girato come i vicini
                for g in buchi:
                    if (g[0], g[1]) in verso: g = g[::-1]
                    agg += [(g[0], g[k], g[k + 1]) for k in range(1, len(g) - 1)]
                F = np.concatenate([f, np.array(agg, int).reshape(-1, 3)]); L = lati(F); prima = (piegati(u, F, L) < -.2).sum(); u2 = stira(u, F, pelle, pn, cima); dopo = (piegati(u2, F, L) < -.2).sum(); s = np.linalg.norm(u2 - u, axis=1)
                N, _ = normali(u2, F); nv = np.zeros_like(u2); [np.add.at(nv, F[:, k], N) for k in range(3)]; nv /= np.linalg.norm(nv, axis=1, keepdims=True) + 1e-15; mosso = s > 2e-4; mosso[F[len(f):].ravel()] = True; near = mosso.copy(); near[F[mosso[F].any(1)].ravel()] = True
                n0 = vista(j, bn, at['NORMAL']); seg = np.sign((n0 * nv[i]).sum(1).mean()); v[:] = np.where(mosso[i][:, None], u2[i], v); n0[:] = np.where(near[i][:, None], nv[i] * seg, n0)
                a = j['accessors'][at['POSITION']]; a['min'], a['max'] = v.min(0).tolist(), v.max(0).tolist()
                if agg: nuovi.append((p, np.concatenate([f0, np.array([[int(np.flatnonzero(i == x)[0]) for x in t] for t in agg])])))
                detto.append(f'{nome[:-2]}: pieghe {prima}->{dopo}, buchi {len(buchi)}, spostati oltre 3 mm {(s > .003).sum()} su {len(u)} (max {s.max() * 1000:.0f} mm)')
        bn = bytearray(bytes(bn))
        for p, q in nuovi: # indici in fondo al file
            while len(bn) % 4: bn.append(0)
            d = q.astype('<u4').tobytes(); j['bufferViews'].append(dict(buffer=0, byteOffset=len(bn), byteLength=len(d), target=34963)); bn += d; j['accessors'].append(dict(bufferView=len(j['bufferViews']) - 1, componentType=5125, count=q.size, type='SCALAR')); p['indices'] = len(j['accessors']) - 1
        while len(bn) % 4: bn.append(0)
        j['buffers'][0]['byteLength'] = len(bn); t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); open(file, 'wb').write(b'glTF' + struct.pack('<II', 2, 28 + len(t) + len(bn)) + struct.pack('<I', len(t)) + b'JSON' + t + struct.pack('<I', len(bn)) + b'BIN\0' + bytes(bn)); print(file.split('/')[-1][:-4], '|', ' | '.join(detto), flush=True)
