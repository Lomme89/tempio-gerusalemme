"""Riporta il volto dipinto (asset/volti/NN.png: fronte e 52 gradi) sulla mappatura MPFB, pixel per pixel, con le camere registrate da viste_volto.py."""
import bpy, os, json, numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
QUI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'asset', 'volti')
ORDINE = ['uomo_a', 'uomo_b', 'uomo_c', 'anziano', 'donna_a', 'donna_b', 'donna_c', 'bambino', 'bambina', 'seduto', 'sacerdote_1', 'sacerdote_2']
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def carica(p): im = bpy.data.images.load(os.path.abspath(p), check_existing=False); a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)
def triangola(f, uvf): # indici dei vertici e uv per triangolo
    T, U = [], []
    for q, u in zip(f, uvf):
        for j in range(1, len(q) - 1): T.append((q[0], q[j], q[j + 1])); U.append((u[0], u[j], u[j + 1]))
    return np.array(T), np.array(U, float)
def stendi(T, U, attr, lato): # riempie la mappa uv coi valori dei vertici; restituisce valori e maschera
    n = attr.shape[1]; out = np.zeros((lato, lato, n), np.float32); m = np.zeros((lato, lato), bool); P = U * lato - .5
    for t, p in zip(T, P):
        x0, y0 = np.maximum(np.floor(p.min(0) - 1).astype(int), 0); x1, y1 = np.minimum(np.ceil(p.max(0) + 1).astype(int), lato - 1)
        if x1 < x0 or y1 < y0: continue
        d = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (p[1, 1] - p[0, 1])
        if abs(d) < 1e-9: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); b = ((X - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (Y - p[0, 1])) / d; c = ((p[1, 0] - p[0, 0]) * (Y - p[0, 1]) - (X - p[0, 0]) * (p[1, 1] - p[0, 1])) / d; a = 1 - b - c; e = .8 / max(np.sqrt(abs(d)), 1); k = (a >= -e) & (b >= -e) & (c >= -e)
        if k.any(): w = np.stack([a[k], b[k], c[k]], 1); out[Y[k], X[k]] = w @ attr[t]; m[Y[k], X[k]] = True
    return out, m
def sfuma(a, r): # media mobile, tre passate (quasi gaussiana)
    for _ in range(3):
        for ax in (0, 1): p = np.pad(a, [(r + 1, r) if i == ax else (0, 0) for i in range(a.ndim)], 'edge').cumsum(ax, dtype=np.float64); n = a.shape[ax]; a = ((np.take(p, np.arange(2 * r + 1, 2 * r + 1 + n), ax) - np.take(p, np.arange(n), ax)) / (2 * r + 1)).astype(np.float32)
    return a
def leggi(im, x, y): # bilineare, origine in basso
    h, w = im.shape[:2]; x = np.clip(x - .5, 0, w - 1.001); y = np.clip(y - .5, 0, h - 1.001); i, j = x.astype(int), y.astype(int); a, b = (x - i)[..., None], (y - j)[..., None]; return (im[j, i] * (1 - a) + im[j, i + 1] * a) * (1 - b) + (im[j + 1, i] * (1 - a) + im[j + 1, i + 1] * a) * b
def proietta(nome, v, f, uvf, base, lato=3072):
    """v, f, uvf: corpo a riposo; base: immagine della pelle MPFB (sRGB). Restituisce l'immagine col volto fotografico."""
    dati = json.load(open(os.path.join(QUI, nome + '.json'))); foto = carica(os.path.join(QUI, f'{ORDINE.index(nome) + 1:02d}.png'))[..., :3] ** 2.2; H, W = foto.shape[:2]; mira = np.array(dati['mira']); kt = dati['k']
    base.scale(lato, lato); B = np.empty(lato * lato * 4, np.float32); base.pixels.foreach_get(B); B = B.reshape(lato, lato, 4)[..., :3] ** 2.2
    q = np.array([a if len(a) == 4 else (*a, a[2]) for a in f]); nq = np.cross(v[q[:, 2]] - v[q[:, 0]], v[q[:, 3]] - v[q[:, 1]]); N = np.zeros_like(v); [np.add.at(N, q[:, j], nq) for j in range(4)]; N /= np.linalg.norm(N, axis=1)[:, None] + 1e-12
    vicino = np.linalg.norm(v - mira, axis=1) < .26 * kt; T, U = triangola(f, uvf); k = vicino[T].all(1); T, U = T[k], U[k]; bvh = BVHTree.FromPolygons([V(a) for a in v], f); viste = []
    for j, g in enumerate(dati['giri']): M = np.array(dati['viste'][j]); a = np.radians(g); cam = mira + np.array([np.sin(a), -np.cos(a), 0]) * 1.35 * kt; viste.append((M, cam, j, 1))
    viste.append((viste[1][0], viste[1][1], 1, -1)) # l'altro lato: la stessa vista specchiata
    vis = np.zeros((len(v), 3))
    for j, (M, cam, _, sp) in enumerate(viste):
        for i in np.where(vicino)[0]: p = V(v[i] * (sp, 1, 1)) if 0 else V(v[i]); c = V(cam * (sp, 1, 1)); d = c - p; vis[i, j] = bvh.ray_cast(p + V(N[i]) * .0015 + d.normalized() * .001, d.normalized(), d.length)[0] is None
    S, m = stendi(T, U, np.c_[v, N, vis], lato); ys, xs = np.where(m); D = S[ys, xs]; P, n, vv = D[:, :3], D[:, 3:6], D[:, 6:]; n = n / (np.linalg.norm(n, axis=1)[:, None] + 1e-9); dist = np.linalg.norm(P - (mira + [0, 0, -.034 * kt]), axis=1) / kt; col, pes = [], []
    lim = .098 if nome.startswith('bambin') else .120
    for j, (M, cam, pan, sp) in enumerate(viste):
        s = np.array([sp, 1, 1]); p = P * s; h = np.c_[p, np.ones(len(p))] @ M.T; x, y = (h[:, 0] / h[:, 3] * .5 + .5) * W / 2 + pan * W / 2, (h[:, 1] / h[:, 3] * .5 + .5) * H; d = cam - p; d /= np.linalg.norm(d, axis=1)[:, None]; co = (n * s * d).sum(1); col.append(leggi(foto, x, y)); den = (x > pan * W / 2 + 3) & (x < (pan + 1) * W / 2 - 3) & (y > 3) & (y < H - 3)
        c = col[-1]; sat = (c.max(1) - c.min(1)) / (c.max(1) + 1e-4); sfondo = (sat < .10) & (c.mean(1) > .30); lino = np.where((dist > .088) & (P[:, 2] < mira[2] - .075 * kt), ss(.40, .52, sat), 1); pes.append(ss(.45, .95, vv[:, j]) * den * lino * ~sfondo * (ss(.22, .62, co) if j == 0 else ss(.12, .45, co)))
    w0 = pes[0]; w1 = pes[1] * (1 - w0) * ss(-.004, .012, P[:, 0]); w2 = pes[2] * (1 - w0) * ss(.004, -.012, P[:, 0]); tot = w0 + w1 + w2; copre = np.minimum(1, tot * 1.6) * np.where(P[:, 2] < mira[2] - .075 * kt, ss(lim + .008, lim - .012, dist), 1)
    C = (col[0] * w0[:, None] + col[1] * w1[:, None] + col[2] * w2[:, None]) / (tot[:, None] + 1e-5); full = np.zeros((lato, lato, 3), np.float32); al = np.zeros((lato, lato, 1), np.float32); full[ys, xs] = C * copre[:, None]; al[ys, xs, 0] = copre
    collo = (copre > .7) & (P[:, 2] < mira[2] - .085 * kt) & (P[:, 2] > mira[2] - .16 * kt); b0 = B[ys, xs][collo]; c0 = C[collo]; g = np.exp(np.log(c0 + 1e-3).mean(0) - np.log(b0 + 1e-3).mean(0)); print('  volto dipinto: copertura', round(float(copre.mean()), 2), 'collo', int(collo.sum()), 'tinta del corpo', np.round(g, 2))
    B = np.clip(B * g, 0, 1); r = sfuma(np.concatenate([full, al], 2), 5); est = r[..., :3] / (r[..., 3:] + 1e-4); vuoto = al < .02; alto = (al > 0) # margine di qualche pixel fuori dalle isole
    out = full + B * (1 - al); fuori = ~m[..., None] & (r[..., 3:] > .02); out = np.where(fuori, est, out); im = bpy.data.images.new('pelle_' + nome, lato, lato); im.pixels.foreach_set(np.concatenate([np.clip(out, 0, 1) ** (1 / 2.2), np.ones((lato, lato, 1), np.float32)], 2).astype(np.float32).ravel()); im.update(); return im
