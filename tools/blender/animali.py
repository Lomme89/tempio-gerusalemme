"""Animali di città, pascolo e corte: il corpo è un campo di distanze (ossa e masse muscolari fuse con raccordi morbidi), tradotto in maglia, poi ridotto
tenendo più triangoli su muso e zampe. Pelo lungo, lana, criniere e code sono ciocche vere, con la normale della pelle sotto. Metri, fronte verso -y.
blender -b --factory-startup --python animali.py -- <uscita> <anteprima.png|-> [nomi]      Serve scikit-image (marching cubes). Fonti: docs/FONTI.md, "Animali"."""
import os, sys; QUI = os.path.dirname(os.path.abspath(__file__)); T_ = open(os.path.join(QUI, 'arredi.py'), encoding='utf8').read(); exec(T_.split('TUTTI = [')[0])
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.spatial import cKDTree
G90 = M.Rotation(-math.pi / 2, 4, 'Z') # x avanti -> -y
A3 = lambda *q: np.array(q, float)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def rumore(P, f, s=0): # rumore di valori, vettoriale
    q = P * f + s * 17.3; i = np.floor(q).astype(np.int64); t = q - i; t = t * t * (3 - 2 * t); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): h = np.sin((i[:, 0] + a) * 127.1 + (i[:, 1] + b) * 311.7 + (i[:, 2] + c) * 74.7) * 43758.5453; o = o + (h - np.floor(h)) * (t[:, 0] if a else 1 - t[:, 0]) * (t[:, 1] if b else 1 - t[:, 1]) * (t[:, 2] if c else 1 - t[:, 2])
    return o * 2 - 1
class Campo:
    """Masse: tratto([(x, y, z, r)...], sy) = catena di coni tondi, schiacciata di lato di sy. d='s': simmetrica (si dà il lato sinistro, y > 0)."""
    def __init__(s, passo): s.h = passo; s.L = []
    def tratto(s, P, sy=1., k=.03, d='s', n=3, scava=False): s.L.append((np.array(catena(P, n) if n > 1 and len(P) > 2 else P, float), sy, k, d, scava)); return s
    def massa(s, c, r, k=.03, d='s', rot=0., scava=False): s.L.append((np.array([*c], float), np.array(r, float), k, d, ('ell', rot, scava))); return s
    def risolvi(s, extra=None):
        lo, hi = np.full(3, 1e9), np.full(3, -1e9)
        for x in s.L:
            if isinstance(x[4], tuple): a, b = x[0] - max(x[1]), x[0] + max(x[1])
            else: a, b = (x[0][:, :3] - x[0][:, 3:]).min(0), (x[0][:, :3] + x[0][:, 3:]).max(0)
            lo, hi = np.minimum(lo, a), np.maximum(hi, b)
            if x[3] == 's': lo[1] = min(lo[1], -b[1]); hi[1] = max(hi[1], -a[1])
        m = s.h * 5 + .02; s.o = lo - m; s.n = np.ceil((hi + m - s.o) / s.h).astype(int) + 1; F = np.full(s.n, 1., np.float32); ax = [s.o[i] + np.arange(s.n[i], dtype=np.float32) * s.h for i in range(3)]
        for P, sy, k, d, sc in s.L:
            for lato in ((1, -1) if d == 's' else (1,)):
                ell = isinstance(sc, tuple); Q = P.copy()
                if ell: Q[1] *= lato; R = max(sy); a, b = Q - R, Q + R; scava = sc[2]
                else: Q[:, 1] *= lato; a, b = (Q[:, :3] - Q[:, 3:]).min(0), (Q[:, :3] + Q[:, 3:]).max(0); scava = sc
                g = k + s.h * 4; i0 = np.maximum(0, ((a - g - s.o) / s.h).astype(int)); i1 = np.minimum(s.n, ((b + g - s.o) / s.h).astype(int) + 2); X, Y, Z = np.meshgrid(*[ax[i][i0[i]:i1[i]] for i in range(3)], indexing='ij', sparse=True)
                if ell:
                    co, se = math.cos(sc[1]), math.sin(sc[1]); u, v, w = X - Q[0], Y - Q[1], Z - Q[2]; u, w = u * co - w * se, u * se + w * co; l = np.sqrt((u / sy[0]) ** 2 + (v / sy[1]) ** 2 + (w / sy[2]) ** 2); D = (l - 1) * min(sy) * np.where(l < 1, 1, 1.)
                else:
                    D = None
                    for p, q in zip(Q[:-1], Q[1:]):
                        e = q[:3] - p[:3]; l2 = max(1e-9, e @ e); t = np.clip(((X - p[0]) * e[0] + (Y - p[1]) * e[1] + (Z - p[2]) * e[2]) / l2, 0, 1); r = p[3] + (q[3] - p[3]) * t; c = np.sqrt((X - p[0] - e[0] * t) ** 2 + ((Y - p[1] - e[1] * t) / sy) ** 2 + (Z - p[2] - e[2] * t) ** 2) - r; D = c if D is None else np.minimum(D, c)
                S_ = tuple(slice(i0[i], i1[i]) for i in range(3)); F[S_] = -smin(-F[S_], D, k) if scava else smin(F[S_], D.astype(np.float32), k)
        s.F = F
        if extra is not None:
            ix = np.argwhere(np.abs(F) < .05); P = s.o + ix * s.h; F[tuple(ix.T)] -= extra(P).astype(np.float32)
        s.F = F; return s
    def leggi(s, P): return map_coordinates(s.F, ((P - s.o) / s.h).T, order=1, mode='nearest')
    def grad(s, P, e=None):
        e = e or s.h; g = np.stack([s.leggi(P + np.eye(3)[i] * e) - s.leggi(P - np.eye(3)[i] * e) for i in range(3)], 1); return g / np.maximum(np.linalg.norm(g, axis=1), 1e-9)[:, None]
    def maglia(s, facce, cura): # cura(P) in 0..1: dove tenere i triangoli
        v, f, _, _ = marching_cubes(s.F, 0., spacing=(s.h,) * 3); v = v + s.o; f = f[:, ::-1]; e = v[f]; no = np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]); 
        if (no * s.grad(e.mean(1))).sum() < 0: f = f[:, ::-1]
        me = bpy.data.meshes.new('b'); me.from_pydata(v.tolist(), [], f.tolist()); o = bpy.data.objects.new('b', me); bpy.context.collection.objects.link(o); g = o.vertex_groups.new(name='c'); w = np.clip(cura(v), 0, 1); [g.add([int(i) for i in np.where((w * 10).round() == q)[0]], q / 10, 'REPLACE') for q in range(1, 11)]
        d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, facce / len(f)); d.vertex_group = 'c'; d.invert_vertex_group = True; d.vertex_group_factor = 1.; e = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
        v = np.empty(len(e.vertices) * 3); e.vertices.foreach_get('co', v); return v.reshape(-1, 3), [tuple(p.vertices) for p in e.polygons]
def ombra(c, P, N, r=(.008, .02, .045, .09, .16)): # quanto cielo vede la pelle: dal campo stesso, a cinque distanze
    o = 0
    for q in r: o = o + np.clip((q - c.leggi(P + N * q)) / q, 0, 1) * .5
    return np.clip(1 - .62 * o / len(r) * 2, .32, 1)
class Bestia(Cosa):
    """Come Cosa, con la normale e l'ombra di ogni vertice (None = calcolate)."""
    def __init__(s): super().__init__(); s.N = {}; s.G = {}
    def pelle(s, mat, c, v, f, tinta, scala=1., pelo=None): # pelo(P, N): lunghezza del pelo corto in metri, letta dai gusci di src/pelo.js
        gl = np.clip(pelo(v, c.grad(v, c.h * 1.5)), 0, .08) if pelo else np.zeros(len(v)); gg = []
        N = c.grad(v, c.h * 1.5); col = np.clip(tinta(v, N), 0, 2) * ombra(c, v, N)[:, None]; vv, uv, ff, nn, co, ix = [], [], [], [], [], {}
        for p in f:
            q = v[list(p)]; n = np.cross(q[1] - q[0], q[2] - q[0]); a = max(range(3), key=lambda i: abs(n[i]) * (1, 1.5, .9)[i]); g = []
            for i in p:
                if (i, a) not in ix: ix[i, a] = len(vv); x, y, z = v[i]; vv.append(v[i]); uv.append([(y * scala, z * scala), (x * scala, z * scala), (y * scala, x * scala)][a]); nn.append(N[i]); co.append(col[i]); gg.append(gl[i])
                g.append(ix[i, a])
            ff.append(tuple(g))
        k0 = len(s.p.get(mat, ([],))[0]); s.metti(mat, vv, ff, uv, co, nn); s.G.setdefault(mat, []).append((k0, gg)); s.c = c; return v, f, N, col
    def metti(s, mat, v, f, uv, col, nor=None):
        k0 = len(s.p.get(mat, ([],))[0]); it = iter([tuple(q) for q in col]); s.add(mat, v, f, uv, lambda p: next(it)); L = s.N.setdefault(mat, [None] * k0); L += [None] * (k0 - len(L)); L += list(nor) if nor is not None else [None] * len(v)
    def ciocche(s, v, f, N, col, quante, dove, verso, lung, larg, alza=.25, tinta=None, piega=.5, mat='manto', seg=3, onda=0.):
        """Ciocche piatte a punta: nascono a caso sulla pelle secondo dove(P, N) in 0..1, lungo verso(P, N), e ricadono."""
        f3 = np.array([q[:3] for q in f] + [(q[0], q[2], q[3]) for q in f if len(q) == 4]); A_, B_, C_ = v[f3[:, 0]], v[f3[:, 1]], v[f3[:, 2]]; ar = np.linalg.norm(np.cross(B_ - A_, C_ - A_), axis=1); gen = np.random.default_rng(5); W = ar * np.clip(dove((A_ + B_ + C_) / 3, N[f3[:, 0]]), 0, 1)
        if W.sum() <= 0: return
        t = gen.choice(len(f3), quante, p=W / W.sum()); u = gen.random((quante, 2)); u = np.where(u.sum(1, keepdims=True) > 1, 1 - u, u); b = np.c_[1 - u.sum(1), u]; P = A_[t] * b[:, :1] + B_[t] * b[:, 1:2] + C_[t] * b[:, 2:]; n = sum(N[f3[t, i]] * b[:, i:i + 1] for i in range(3)); n /= np.linalg.norm(n, axis=1)[:, None]; c0 = sum(col[f3[t, i]] * b[:, i:i + 1] for i in range(3))
        d = verso(P, n); d = d + gen.normal(0, .16, d.shape); d -= n * (d * n).sum(1)[:, None]; d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; L = (lung(P, n) if callable(lung) else np.full(quante, lung)) * gen.uniform(.65, 1.2, quante); L = np.minimum(L, np.maximum(P[:, 2] - .006, .012) * 1.15); w = larg * gen.uniform(.7, 1.3, quante); tt = tinta(P, c0) if tinta else c0; tt = tt * gen.uniform(.78, 1.18, (quante, 1)); la = np.cross(d, n); vv, ff, uv, co, nn = [], [], [], [], []
        for i in range(quante):
            p = P[i] - n[i] * .003; x = d[i] + n[i] * alza; x /= np.linalg.norm(x); k = len(vv); fa = gen.random() * 6
            for j in range(seg + 1):
                h = j / seg; e = w[i] * (1 - h ** 2.2) * .5 + .0006; l_ = la[i] * (e); q = p + la[i] * math.sin(h * 5 + fa) * onda * L[i]; vv += [q - l_, q + l_]; m = .80 + .28 * h; co += [tt[i] * m] * 2; uu = i * .0137 % 1; uv += [(uu - e, p[2]), (uu + e, p[2])]; nn += [n[i]] * 2; x = x + A3(0, 0, -piega / seg); x /= np.linalg.norm(x); p = p + x * L[i] / seg
                if j: ff.append((k + 2 * j - 2, k + 2 * j - 1, k + 2 * j + 1, k + 2 * j))
        s.metti(mat, vv, ff, uv, co, nn)
    def fune(s, mat, pts, r, col, n=8): s.tubo(mat, pts, r, n, col)
class Testa:
    """Riferimento del muso: u dalla nuca al naso, y di lato, w in su."""
    def __init__(t, p, ang, k=1.): t.p = A3(*p); t.u = A3(math.cos(ang), 0, math.sin(ang)); t.w = A3(-math.sin(ang), 0, math.cos(ang)); t.k = k; t.a = ang
    def __call__(t, u, y, w, r=None): q = t.p + (t.u * u + t.w * w) * t.k + A3(0, y * t.k, 0); return (*q, r * t.k) if r is not None else q
    def loc(t, P): d = P - t.p; return np.stack([d @ t.u, d[:, 1], d @ t.w], 1) / t.k
def occhio(s, T, c, r, iride, pupilla=None): # bulbo lucido; pupilla orizzontale nei ruminanti
    q = np.linspace(.3, 2.6, 260) * c[1]; l = s.c.leggi(np.array([T(c[0], y, c[2]) for y in q])); pelle_ = q[np.where(l < .002)[0][-1]] if (l < .002).any() else c[1]; c = (c[0], max(c[1], pelle_ - .42 * r), c[2]) # mai sepolto sotto la pelle
    for y in (-1, 1):
        o = T(c[0], c[1] * y, c[2]); v, f, co = [], [], []; n, m = 14, 9; fuori = T.u * .30 + T.w * .12 + A3(0, y, 0); fuori /= np.linalg.norm(fuori); a = np.cross(T.w * .55 + A3(0, 0, .6), fuori); a /= np.linalg.norm(a); b = np.cross(fuori, a)
        for i in range(m + 1):
            for j in range(n): h = i / m * 1.75; t_ = j / n * TAU; d = fuori * math.cos(h) + (a * math.cos(t_) + b * math.sin(t_)) * math.sin(h); v.append(o + d * r * T.k); px, pz = math.cos(t_) * math.sin(h), math.sin(t_) * math.sin(h); co.append((.03, .025, .02) if (pupilla and abs(pz) < .22 and abs(px) < .60) or (not pupilla and h < .5) or h > .98 else iride)
            if i: f += [((i - 1) * n + j, (i - 1) * n + (j + 1) % n, i * n + (j + 1) % n, i * n + j) for j in range(n)]
        s.metti('buio', v, f, [(0, 0)] * len(v), co)
def palpebre(c, T, e, r, k=.004): # orlo sopra e sotto l'occhio, incavo davanti
    c.tratto([T(e[0] - r * 1.25, e[1] - r * .15, e[2] - r * .1, r * .26), T(e[0] - r * .5, e[1] + r * .5, e[2] + r * .82, r * .34), T(e[0] + r * .6, e[1] + r * .5, e[2] + r * .80, r * .34), T(e[0] + r * 1.45, e[1] - r * .05, e[2] - r * .25, r * .22)], k=k * T.k); c.tratto([T(e[0] - r * 1.1, e[1] - r * .1, e[2] - r * .25, r * .2), T(e[0], e[1] + r * .5, e[2] - r * .88, r * .24), T(e[0] + r * 1.4, e[1] - r * .1, e[2] - r * .35, r * .2)], k=k * T.k)
def orecchio(s, pts, larghe, fuori, col, dentro, cavo=.55, mat='manto', spess=.004): # lamina incavata con il suo spessore: pts linea di mezzo, `fuori` direzione del cavo
    C = catena([tuple(p) for p in pts], 4); n = len(C); W = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(larghe)), larghe); v, f, co, uv = [], [], [], []; m = 7; fu = A3(*fuori)
    for lato in (0, 1):
        for i in range(n):
            t = np.array(C[min(i + 1, n - 1)]) - np.array(C[max(i - 1, 0)]); t /= np.linalg.norm(t); a = np.cross(t, fu); a /= np.linalg.norm(a) + 1e-9; b = np.cross(a, t)
            for j in range(m): e = j / (m - 1) * 2 - 1; v.append(np.array(C[i]) + a * e * W[i] * .5 + b * (abs(e) ** 1.8 * W[i] * cavo - lato * spess * (1 - abs(e) ** 4))); co.append(np.array(dentro if lato == 0 and abs(e) < .75 else col) * (.75 + .25 * abs(e) if lato == 0 else 1)); uv.append((e * W[i] * .5, i * .02))
        k = lato * n * m; f += [(k + i * m + j, k + i * m + j + 1, k + (i + 1) * m + j + 1, k + (i + 1) * m + j)[::-1 if lato else 1] for i in range(n - 1) for j in range(m - 1)]
    s.metti(mat, v, f, uv, co)
def corno(s, pts, r, col, anelli=.12, passo=.018, mat='basalto', n=12, piatto=1.): # anelli di crescita; il riferimento gira col corno, senza strozzature
    C = np.array(catena(pts, 9)); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; q = l / l[-1]; R = np.interp(q, np.linspace(0, 1, len(r)), r) * (1 + anelli * (np.abs(np.sin(l / passo * math.pi)) - .5) * (1 - q)); v, f, co, uv = [], [], [], []; t0 = C[1] - C[0]; t0 /= np.linalg.norm(t0); a = np.cross(t0, (0, 1, 0)); a /= np.linalg.norm(a)
    for i, p in enumerate(C):
        t = C[min(i + 1, len(C) - 1)] - C[max(i - 1, 0)]; t /= np.linalg.norm(t); a = a - t * (a @ t); a /= np.linalg.norm(a); b = np.cross(t, a)
        for k in range(n): e = k / n * TAU; v.append(p + (a * math.cos(e) + b * math.sin(e) * piatto) * R[i]); co.append(np.array(col) * (.55 + .55 * q[i]) * (.80 + .30 * abs(math.sin(l[i] / passo * math.pi)))); uv.append((e * .02, l[i]))
        if i: f += [((i - 1) * n + k, (i - 1) * n + (k + 1) % n, i * n + (k + 1) % n, i * n + k) for k in range(n)]
    s.metti(mat, v, f, uv, co)
def cade(T, b, y, lung, largo): b = A3(*T(b[0], b[1] * y, b[2])); return [b, b + A3(-.004, y * largo * .55, .004), b + A3(0, y * largo, -lung * .22), b + A3(.006, y * largo * 1.08, -lung * .62), b + A3(.014, y * largo * .95, -lung)]
def zoccolo(s, x, y, a, r, h, fesso, col, avanti=.35): # unghia: tronco inclinato; fesso = due unghioni
    for e in ((-1, 1) if fesso else (0,)):
        v, f = [], []; n = 12; la = r * (.50 if fesso else 1.); yy = y + e * r * .53
        for i, (z, k) in enumerate(((h * 1.15, .80), (h * .55, .93), (.0, 1.06), (.0, .01))):
            for j in range(n): t = j / n * TAU; px = math.cos(t) * r * (1.18 if math.cos(t) > 0 else .86) * k + (h - z) * avanti; py = math.sin(t) * la * k * (1 - (.35 * max(0, math.cos(t)) if fesso else 0)); v.append((x + px * math.cos(a) - py * math.sin(a), yy + px * math.sin(a) + py * math.cos(a), z))
            if i: f += [((i - 1) * n + j, (i - 1) * n + (j + 1) % n, i * n + (j + 1) % n, i * n + j)[::-1] for j in range(n)]
        s.metti('manto', v, f, [(p[0] + p[1], p[2]) for p in v], [np.array(col) * (.85 + .2 * (i // n == 0)) for i in range(len(v))])
def gamba(c, P, dx, k, sy=1., z0=None): # P: dall'alto in basso; il piede si sposta di dx e l'arto lo segue dalla radice
    z0 = z0 or P[0][2]; Q = [(x + dx * ss(z0, 0, z) if 0 else x + dx * float(np.clip((z0 - z) / z0, 0, 1)), y, z, r) for x, y, z, r in P]; c.tratto(Q, sy, k, d=0, n=4); return Q[-1]
def misti(a, b, t): return np.asarray(a) * (1 - t[:, None]) + np.asarray(b) * t[:, None]

# ---------- capre e pecore: capra siriaca, nera, orecchie lunghe e cadenti, corna ricurve all'indietro; pecora a coda larga (1200001726, 1200003981)
def testa_capra(c, T, pec=False):
    k = 1.10 if pec else 1.
    c.tratto([T(-.01, 0, .002, .050), T(.045, 0, .006, .0465 * k)], .88, .03, 0); c.tratto([T(.04, 0, .002, .044), T(.10, 0, -.006 + .010 * pec, .0365 * k), T(.155, 0, -.017 + .007 * pec, .029 * k), T(.196, 0, -.026, .0225)], .74, .028, 0) # cranio, canna (montonina nella pecora)
    c.tratto([T(.005, .020, -.030, .034), T(.055, .020, -.040, .027), T(.115, .010, -.044, .0165), T(.180, .003, -.046, .0125)], .8, .02); c.tratto([T(.186, 0, -.044, .0115), T(.196, 0, -.040, .010)], 1.1, .01, 0)
    c.tratto([T(.015, .030, .026, .012), T(.058, .036, .027, .0095), T(.088, .030, .014, .006)], 1, .016); c.massa(T(.190, .010, -.018), (.014, .010, .012), .010) # arcata, narici in rilievo
    c.massa(T(.060, .046, .012), (.014, .010, .012), .010, scava=True); c.massa(T(.204, .0115, -.019), (.007, .004, .0035), .005, rot=-T.a + .5, scava=True); c.tratto([T(.208, .004, -.037, .0022), T(.185, .013, -.0395, .0026), T(.150, .020, -.0385, .0020)], 1, .004, scava=True); palpebre(c, T, (.060, .0385, .0125), .0115)
def corpo_capra(c, z0=0., pec=False):
    g = .016 if pec else 0; z = lambda q: q + z0
    c.tratto([(.29, 0, z(.565), .120 + g), (.19, 0, z(.560), .150 + g), (.05, 0, z(.545), .166 + g), (-.10, 0, z(.545), .164 + g), (-.23, 0, z(.575), .134 + g), (-.34, 0, z(.605), .095 + g)], .74, .05, 0); c.massa((-.03, .025, z(.490)), (.20, .125 + g, .120), .06) # gabbia, ventre
    c.tratto([(.20, 0, z(.69), .030), (.0, 0, z(.688), .024), (-.20, 0, z(.694), .024), (-.33, 0, z(.680), .026)], .9, .05, 0) # schiena
def zampe_capra(c, s, dx, pec=False, col=(.10, .085, .07)):
    f = [(.205, .050, .645, .052), (.285, .082, .530, .050), (.215, .084, .440, .046), (.212, .083, .340, .0315), (.222, .082, .245, .0215), (.230, .082, .215, .0245), (.228, .082, .185, .0195), (.222, .082, .115, .0138), (.221, .082, .070, .0188), (.236, .082, .036, .0155)]
    d = [(-.300, .040, .620, .072), (-.265, .085, .520, .082), (-.205, .094, .425, .055), (-.262, .090, .335, .034), (-.335, .085, .262, .0215), (-.348, .084, .235, .0225), (-.338, .084, .190, .0170), (-.330, .084, .115, .0148), (-.326, .084, .070, .0190), (-.310, .084, .036, .0155)]
    for y, a, b in ((1, dx[0], dx[1]), (-1, dx[2], dx[3])):
        for P, o in ((f, a), (d, b)): q = gamba(c, [(x, yy * y, z, r) for x, yy, z, r in P], o, .028, .84); zoccolo(s, q[0] + .006, q[1], 0, .0205, .030, True, col)
        c.tratto([(-.355 + b * .6, .084 * y, .285, .012), (-.368 + b * .62, .084 * y, .262, .013)], 1, .014, 0) # calcagno
def manto_capra(T, base, scuro, chiaro, seme, macchia):
    def t(P, N):
        r = rumore(P, 3.1, seme) + .4 * rumore(P, 8, seme); k = misti(base, scuro, ss(macchia - .08, macchia + .08, r)); L = T.loc(P); m = L[:, 0]; testa = (np.abs(L[:, 1]) < .09) & (m > -.06) & (np.abs(L[:, 2]) < .09)
        k = misti(k, chiaro, .45 * ss(-.3, -.9, N[:, 2]) * ss(.50, .40, P[:, 2])); k = misti(k, chiaro, .55 * testa * ss(.150, .185, m)); k = misti(k, (.05, .035, .035), testa * ss(.192, .206, m) * ss(-.05, -.03, L[:, 2])); k = misti(k, chiaro, .35 * testa * ss(.008, .002, np.abs(L[:, 2] + .002 - (L[:, 0] - .06) * -.35)) * ss(.05, .07, m) * (np.abs(L[:, 1]) > .02)); return k * (.86 + .22 * rumore(P, 26, 3) * .6 + .10)[:, None]
    return t
giu = lambda P, N: np.stack([-.45 - .0 * P[:, 0], np.zeros(len(P)), np.full(len(P), -1.)], 1)
def capra_(s, posa, base, scuro, chiaro, seme, macchia, corna=1., barba=True, dx=(.0, .0, .0, .0), lungo=1., k=1.):
    c = Campo(.0062); z0 = -.325 if posa == 'giace' else 0
    if posa == 'bruca': nk = [(.28, 0, .600, .108), (.385, 0, .515, .086), (.470, 0, .425, .068), (.525, 0, .325, .056)]; T = Testa((.545, 0, .285), -1.18)
    else: nk = [(.27, 0, .610 + z0, .112), (.365, 0, .715 + z0, .086), (.435, 0, .830 + z0, .066), (.470, 0, .910 + z0, .056)]; T = Testa((.487, 0, .950 + z0), -.60)
    corpo_capra(c, z0); c.tratto(nk, .66, .06, 0); testa_capra(c, T)
    if posa == 'giace':
        for y in (1, -1):
            c.tratto([(.21, .055 * y, .32, .055), (.30, .088 * y, .20, .050), (.215, .100 * y, .095, .042), (.325, .112 * y, .052, .028), (.345, .114 * y, .040, .024), (.25, .125 * y, .026, .015), (.17, .130 * y, .024, .018), (.135, .130 * y, .026, .016)], .9, .026, 0); zoccolo(s, .125, .130 * y, math.pi, .020, .030, True, (.1, .085, .07)) # anteriori ripiegati sotto
            c.tratto([(-.27, .05 * y, .29, .085), (-.20, .115 * y, .19, .090), (-.06, .150 * y, .085, .052), (-.20, .170 * y, .048, .030), (-.29, .172 * y, .040, .022), (-.18, .182 * y, .024, .0155), (-.10, .186 * y, .024, .019), (-.065, .187 * y, .024, .016)], .9, .03, 0); zoccolo(s, -.055, .187 * y, 0, .020, .030, True, (.1, .085, .07))
    else: zampe_capra(c, s, dx)
    if posa != 'giace' and barba != 'becco': c.massa((-.205, .022, .395), (.055, .038, .050), .03) # mammelle
    c.risolvi(lambda P: .0016 * rumore(P, 42, 1) + .0022 * rumore(P, 17, 2)); tinta = manto_capra(T, base, scuro, chiaro, seme, macchia); v, f = c.maglia(8200, lambda P: np.maximum(ss(.20, .10, np.linalg.norm(P - (T.p + T.u * .09), axis=1)), .5 * ss(.30 if not z0 else .1, .1, P[:, 2]))); V_, F_, N, col = s.pelle('manto', c, v, f, tinta, pelo=lambda P, N: np.where(T.loc(P)[:, 0] > .01, .0045, (.016 + .020 * ss(.62 + z0, .46 + z0, P[:, 2])) * (ss(.20, .34, P[:, 2]) * .85 + .15 if not z0 else 1.))); loc = lambda P: T.loc(P); sulmuso = lambda P: ss(-.03, .03, loc(P)[:, 0]) * (np.linalg.norm(loc(P)[:, 1:], axis=1) < .1)
    basso = .0 if z0 else .30; s.ciocche(V_, F_, N, col, 1750, lambda P, N_: ss(basso, basso + .12, P[:, 2]) * (1 - sulmuso(P)) * (.25 + .75 * ss(.62 + z0, .46 + z0, P[:, 2])), giu, lambda P, n: lungo * (.040 + .075 * ss(.60 + z0, .44 + z0, P[:, 2])), .0130, .16, piega=.7, onda=.03) # mantello lungo, di più sui fianchi
    occhio(s, T, (.060, .0385, .0125), .0115, (.40, .24, .08), True)
    for y in (1, -1): orecchio(s, cade(T, (.004, .044, .010), y, .165, .060), (.020, .040, .050, .046, .012), A3(.75, y * .55, -.1), np.array(tinta(np.array([T(.0, .03 * y, .0)]), A3(0, y, 0)[None])[0]), (.50, .33, .27), .40)
    if corna: [corno(s, [T(.010, .019 * y, .040), T(-.004, .024 * y, .085), T(-.045, .034 * y, .130), T(-.105, .054 * y, .140), T(-.160, .080 * y, .105), T(-.185, .100 * y, .060)], [.0155 * corna, .0145 * corna, .0115 * corna, .0075 * corna, .0015], (.46, .38, .31)) for y in (1, -1)]
    if barba: s.ciocche(V_, F_, N, col, 130, lambda P, n: ss(.085, .11, loc(P)[:, 0]) * ss(.175, .15, loc(P)[:, 0]) * ss(-.040, -.050, loc(P)[:, 2]) * (np.abs(loc(P)[:, 1]) < .014), lambda P, n: np.tile(A3(-.2, 0, -1), (len(P), 1)), .105, .008, .5, piega=.9)
    q = A3(-.405, 0, .648 + z0); s.ciocche(*coda_corta(s, q, tinta), 110, lambda P, n: np.ones(len(P)), lambda P, n: np.tile(A3(-.8, 0, .25), (len(P), 1)), .055, .010, .2, piega=.5)
def coda_corta(s, q, tinta): # moncone rialzato, da cui partono le ciocche
    c = Campo(.005); c.tratto([(q[0] + .05, 0, q[2] - .01, .022), (q[0], 0, q[2] + .03, .017), (q[0] - .05, 0, q[2] + .045, .012), (q[0] - .08, 0, q[2] + .040, .007)], 1, .01, 0).risolvi(); v, f = c.maglia(260, lambda P: np.zeros(len(P))); return s.pelle('manto', c, v, f, tinta)
NERO, MARRONE, GRIGIO, FULVO, PANNA = (.050, .042, .038), (.17, .085, .05), (.30, .27, .25), (.44, .27, .155), (.82, .74, .62)
def capra(s): capra_(s, 'bruca', NERO, (.085, .060, .05), GRIGIO, 3, .35, dx=(.07, -.03, -.05, .05))
def capra_nera(s): capra_(s, 'giace', NERO, (.075, .055, .045), (.34, .27, .22), 5, .2, .95)
def capra_bianca(s): capra_(s, 'ritta', PANNA, FULVO, PANNA, 11, .12, .9, dx=(-.02, .03, .04, -.05)) # le macchiate erano l'eccezione (Ge 30:32, 35)
def becco(s): capra_(s, 'ritta', NERO, MARRONE, GRIGIO, 8, .42, 1.45, 'becco', dx=(.03, -.04, -.03, .04), lungo=1.25)
def pecora_(s, posa, corna=False, k=1., tinta_muso=(.16, .085, .055), lana=(.80, .71, .57), dx=(0, 0, 0, 0), agnello=False):
    c = Campo(.0066); z0 = -.315 if posa == 'giace' else 0
    if posa == 'bruca': nk = [(.28, 0, .585, .122), (.39, 0, .490, .096), (.475, 0, .380, .070), (.520, 0, .310, .054)]; T = Testa((.540, 0, .280), -1.12, 1.06)
    else: nk = [(.27, 0, .600 + z0, .125), (.365, 0, .685 + z0, .098), (.430, 0, .775 + z0, .072), (.462, 0, .835 + z0, .055)]; T = Testa((.482, 0, .870 + z0), -.52, 1.06)
    corpo_capra(c, z0, True); c.tratto(nk, .78, .07, 0); testa_capra(c, T, True)
    if not agnello: c.tratto([(-.37, 0, .610 + z0, .085), (-.445, 0, .530 + z0, .088), (-.465, 0, .420 + z0, .092), (-.462, 0, .345 + max(z0, -.25), .060)], 1.25, .045, 0); c.massa((-.475, .045, .40 + max(z0, -.24)), (.050, .055, .080), .03); c.tratto([(-.462, 0, .33 + max(z0, -.25), .028), (-.475, 0, .245 + max(z0, -.19), .012)], .9, .03, 0) # coda larga: fin oltre 5 kg (Le 3:9)
    else: c.tratto([(-.37, 0, .640, .035), (-.43, 0, .56, .028), (-.44, 0, .42, .020)], .8, .02, 0)
    if posa == 'giace':
        for y in (1, -1): c.tratto([(.21, .055 * y, .32, .055), (.30, .088 * y, .20, .050), (.215, .100 * y, .095, .042), (.325, .112 * y, .052, .028), (.345, .114 * y, .040, .024), (.25, .125 * y, .026, .015), (.17, .130 * y, .024, .018), (.135, .130 * y, .026, .016)], .9, .026, 0); zoccolo(s, .125, .130 * y, math.pi, .020, .030, True, (.1, .085, .07)); c.tratto([(-.27, .05 * y, .29, .085), (-.20, .115 * y, .19, .090), (-.06, .150 * y, .085, .052), (-.20, .170 * y, .048, .030), (-.29, .172 * y, .040, .022), (-.18, .182 * y, .024, .0155), (-.10, .186 * y, .024, .019), (-.065, .187 * y, .024, .016)], .9, .03, 0); zoccolo(s, -.055, .187 * y, 0, .020, .030, True, (.1, .085, .07))
    else: zampe_capra(c, s, dx, True)
    gen = np.random.default_rng(4); cen = gen.uniform((-.62, -.28, -.02), (.62, .28, 1.05), (int(9000 if not agnello else 16000), 3)); kd = cKDTree(cen); L_ = T.loc
    def vello(P): # dove c'è lana: corpo, collo, cosce; non muso, pancia nuda, zampe
        l = L_(P); muso = np.maximum(ss(-.035, .015, l[:, 0]) * (np.linalg.norm(l[:, 1:], axis=1) < .12), ss(.030, .0, np.linalg.norm(P - np.array(T(.0, 0, -.03)), axis=1) - .05)); return ss(.27, .38, P[:, 2] - (0 if not z0 else -.26)) * (1 - muso)
    def bioccoli(P): d, _ = kd.query(P + .010 * np.stack([rumore(P, 30, i) for i in range(3)], 1), 2); a = d[:, 0]; return vello(P) * (.5 if agnello else 1.) * (.021 * (1 - np.clip(a / .030, 0, 1) ** 2) + .010 * rumore(P, 9, 2) + .005 * rumore(P, 60, 4)) + .0012 * rumore(P, 40, 1)
    c.risolvi(bioccoli)
    def tinta(P, N):
        w = vello(P); l = L_(P); k_ = misti(np.array(lana) * .94, np.array(lana) * (.62, .55, .46), .55 * ss(.1, .9, rumore(P, 6, 7) * .5 + .5) * ss(.55, .30, P[:, 2] - z0)); m = misti(tinta_muso, np.array(tinta_muso) * 1.7, .5 * ss(-.2, .6, rumore(P, 7, 3))); m = misti(m, (.045, .032, .03), ss(.192, .206, l[:, 0]) * (np.abs(l[:, 1]) < .03) * ss(-.05, -.03, l[:, 2])); d, _ = kd.query(P); return misti(m, k_, w) * (1 - .30 * w * ss(.012, .030, d))[:, None] * (.93 + .16 * rumore(P, 30, 5))[:, None]
    v, f = c.maglia(9500 if not agnello else 7000, lambda P: np.maximum(ss(.20, .10, np.linalg.norm(P - (T.p + T.u * .09), axis=1)), .4)); V_, F_, N, col = s.pelle('vello', c, v, f, tinta, pelo=lambda P, N: .0035 + (.019 if not agnello else .016) * vello(P))
    s.ciocche(V_, F_, N, col, 1500 if not agnello else 420, lambda P, n: vello(P) ** 2, giu, (.030 if not agnello else .014), .0095, .30, piega=1.1, onda=.20, mat='vello')
    occhio(s, T, (.061, .0405, .013), .0118, (.34, .20, .07), True); pel = np.array(tinta_muso)
    for y in (1, -1): orecchio(s, cade(T, (.004, .044, .006), y, .110 if not agnello else .085, .062), (.018, .034, .042, .036, .010), A3(.7, y * .5, .1), pel, pel * 1.9 + .05, .38)
    if corna: # montone: la spirale che gira attorno all'orecchio (foto: testa di awassi)
        for y in (1, -1): pt = [np.array(T(.006 - .068 * (1 - math.cos(a)) * 1.02 + .004, (.034 + .020 * a) * y * 1., .030 + .072 * math.sin(a) * (1 - .05 * a) - .012 * a)) for a in np.linspace(0, 5.1, 9)]; corno(s, [tuple(q) for q in pt], [.024, .023, .020, .016, .011, .003], (.62, .52, .40), .22, .014, n=14, piatto=.8)
def pecora(s): pecora_(s, 'bruca', dx=(.06, -.03, -.05, .05))
def pecora_b(s): pecora_(s, 'ritta', tinta_muso=(.05, .038, .034), dx=(-.02, .03, .03, -.04))
def pecora_giace(s): pecora_(s, 'giace', lana=(.74, .64, .50))
def montone(s): pecora_(s, 'ritta', True, tinta_muso=(.20, .095, .055), dx=(.03, -.03, -.02, .04))
def agnello(s): # un quarto del peso, zampe lunghe in proporzione
    pecora_(s, 'ritta', tinta_muso=(.55, .40, .29), lana=(.90, .83, .70), agnello=True, dx=(.03, .0, -.03, .04)); rimpicciolisci(s, .56, lambda z: z * (1.12 if z < .4 else 1.) + (.048 if z >= .4 else 0))
def rimpicciolisci(s, k, fz=lambda z: z): 
    for m in s.p.values(): m[0][:] = [V((p[0] * k, p[1] * k, fz(p[2]) * k)) for p in m[0]]

# ---------- equini: asino, mulo, cavallo (zoccolo intero, criniera, coda) — misure in altezze al garrese
def equino(s, H, tinta, pelo=.013, testa='alta', orecchie=.20, coda='asino', crin='ritta', dx=(0, 0, 0, 0), snello=1., mus=1., collo=1.):
    """Tutto è disegnato per un garrese di 1,10 m e poi scalato a H."""
    c = Campo(.0092); k = mus
    c.tratto([(.43, 0, .855, .165 * k), (.30, 0, .840, .215 * k), (.08, 0, .825, .228 * k), (-.16, 0, .830, .218 * k), (-.35, 0, .875, .195 * k), (-.50, 0, .905, .140 * k)], .76, .08, 0); c.massa((-.06, .03, .760), (.34, .195 * k, .165), .09)
    c.tratto([(.30, 0, 1.055, .038), (.12, 0, 1.030, .034), (-.16, 0, 1.030, .034), (-.38, 0, 1.055, .038), (-.55, 0, .985, .030)], .9, .07, 0) # garrese e groppa
    c.massa((-.40, .115, .860), (.20, .105, .195), .08, rot=.25); c.massa((.34, .125, .80), (.105, .075, .20), .06, rot=-.30); c.massa((.47, .060, .770), (.075, .070, .095), .05) # coscia, spalla, petto
    if testa == 'bassa': nk = [(.44, 0, .900, .175), (.60, 0, .895, .145), (.76, 0, .845, .118), (.875, 0, .770, .100)]; T = Testa((.925, 0, .735), -1.10, 1.)
    else: nk = [(.43, 0, .925, .180), (.555, 0, 1.060, .148 * collo), (.665, 0, 1.195, .120 * collo), (.745, 0, 1.290, .100)]; T = Testa((.785, 0, 1.335), -.92, 1.)
    c.tratto(nk, .56, .08, 0)
    c.tratto([T(-.02, 0, -.005, .088), T(.09, 0, .008, .084)], .84, .04, 0); c.tratto([T(.08, 0, .006, .080), T(.20, 0, -.004, .066), T(.32, 0, -.020, .054), T(.395, 0, -.030, .052)], .74, .04, 0); c.tratto([T(.03, .036, -.070, .062), T(.12, .034, -.078, .046), T(.22, .018, -.072, .028), T(.34, .006, -.074, .024)], .8, .035); c.tratto([T(.375, 0, -.066, .026), T(.415, 0, -.062, .022)], 1.25, .02, 0) # cranio, canna, ganascia, labbra
    c.tratto([T(.055, .060, .040, .020), T(.125, .062, .036, .016), T(.175, .046, .024, .010)], 1, .03); c.tratto([T(.16, .055, -.014, .008), T(.25, .040, -.022, .007)], 1, .02); c.massa(T(.392, .026, -.012), (.026, .018, .024), .02); c.massa(T(.408, .0345, -.010), (.015, .008, .012), .010, rot=-T.a + .9, scava=True); c.tratto([T(.432, .006, -.048, .003), T(.40, .030, -.054, .0038), T(.345, .038, -.052, .003)], 1, .006, scava=True)
    c.massa(T(.118, .076, .016), (.022, .014, .018), .016, scava=True); palpebre(c, T, (.118, .0635, .016), .0185)
    q = snello
    f = [(.330, .090, .740, .100), (.300, .118, .640, .080), (.318, .118, .520, .056 * q), (.335, .116, .405, .0385 * q), (.345, .115, .360, .0435 * q), (.340, .115, .310, .0330 * q), (.338, .114, .215, .0250 * q), (.338, .114, .135, .0335 * q), (.360, .114, .082, .0275 * q), (.372, .114, .060, .0300 * q)]
    d = [(-.420, .085, .800, .120), (-.370, .122, .680, .105), (-.330, .130, .590, .075 * q), (-.420, .122, .470, .047 * q), (-.492, .118, .390, .0375 * q), (-.496, .117, .350, .0385 * q), (-.486, .116, .300, .0300 * q), (-.474, .116, .215, .0265 * q), (-.468, .116, .135, .0350 * q), (-.445, .116, .082, .0285 * q), (-.432, .116, .060, .0305 * q)]
    for y, a, b in ((1, dx[0], dx[1]), (-1, dx[2], dx[3])):
        for P, o in ((f, a), (d, b)): u = gamba(c, [(x, yy * y, z, r) for x, yy, z, r in P], o, .05, .84); zoccolo(s, u[0] + .010, u[1], 0, .040 * (.8 + .2 * q), .062, False, (.13, .11, .095), .42)
        c.tratto([(-.515 + b * .6, .117 * y, .455, .017), (-.530 + b * .62, .117 * y, .410, .019)], 1, .022, 0); c.tratto([(.325 + a * .7, .114 * y, .30, .011), (.318 + a * .8, .114 * y, .16, .012)], 1, .014, 0) # calcagno, tendini
    if coda == 'asino': c.tratto([(-.60, 0, .955, .030), (-.665, 0, .865, .026), (-.685, 0, .740, .019), (-.680, 0, .620, .014)], 1, .03, 0)
    else: c.tratto([(-.60, 0, .965, .034), (-.665, 0, .900, .030), (-.690, 0, .800, .022)], 1, .03, 0)
    c.risolvi(lambda P: .0022 * rumore(P, 24, 1) + .004 * rumore(P, 7, 2)); fn = lambda P, N: tinta(P, N, T.loc(P)); v, f_ = c.maglia(10500, lambda P: np.maximum(ss(.38, .2, np.linalg.norm(P - (T.p + T.u * .18), axis=1)), .45 * ss(.55, .2, P[:, 2]))); V_, F_, N, col = s.pelle('manto', c, v, f_, fn, pelo=lambda P, N: pelo * np.where(T.loc(P)[:, 0] > .05, .45, .55 + .45 * ss(.35, .7, P[:, 2])))
    occhio(s, T, (.120, .0685, .017), .0190, (.045, .028, .018)); pe = np.array(fn(np.array([T(.0, .07, .04)]), A3([0, 1, 0]))[0]); scu = (.055, .042, .036)
    for y in (1, -1): b = A3(*T(-.010, .046 * y, .066)); u_r = -T.u * .30 + T.w * .95 + A3(0, .24 * y, 0); u_r /= np.linalg.norm(u_r); orecchio(s, [b, b + u_r * orecchie * .35 + A3(0, .012 * y, 0), b + u_r * orecchie * .75 + A3(.006, .010 * y, 0), b + u_r * orecchie * 1.05], (.040, .062, .050, .006), A3(.72, .55 * y, .1), pe, pe * 1.3 + .12, .55, spess=.006)
    cresta = np.array([[q[0] - q[3] * .62 * (1 if testa == 'alta' else .25), 0, q[2] + q[3] * (.72 if testa == 'alta' else .92)] for q in catena(nk, 6)] + [T(-.03, 0, .085)]); kc = cKDTree(np.array(catena([tuple(q) for q in cresta], 6))); sul = lambda P: ss(.045, .018, np.hypot(kc.query(P)[0] * .8, P[:, 1]))
    if crin == 'ritta': s.ciocche(V_, F_, N, col, 620, lambda P, n: sul(P) * (np.abs(P[:, 1]) < .020), lambda P, n: np.tile(A3(-.25, 0, 1), (len(P), 1)) * .3 + n * .1, .085, .011, 2.6, lambda P, c_: np.tile(A3(*scu) * 1.1, (len(P), 1)), piega=-.1)
    else: s.ciocche(V_, F_, N, col, 900, lambda P, n: sul(P) * (P[:, 1] > -.025), lambda P, n: np.stack([np.full(len(P), -.25), np.where(rumore(P, 9, 3) > -.35, .9, -.9), np.full(len(P), -.35)], 1), .20, .013, .35, lambda P, c_: np.tile(A3(*scu), (len(P), 1)), piega=2.2, onda=.03, seg=5)
    bassa = (lambda P: ss(.73, .66, P[:, 2])) if coda == 'asino' else (lambda P: np.ones(len(P))); s.ciocche(V_, F_, N, col, 420, lambda P, n: bassa(P) * (P[:, 0] < -.640) * (P[:, 2] > .55), lambda P, n: np.tile(A3(-.05, 0, -1), (len(P), 1)), .26 if coda == 'asino' else .60, .016, .02, lambda P, c_: np.tile(A3(*scu), (len(P), 1)), piega=3.2, onda=.02, seg=5)
    if H > 1.3 or True: s.ciocche(V_, F_, N, col, 60, lambda P, n: ss(.05, .0, T.loc(P)[:, 0]) * ss(.05, .07, T.loc(P)[:, 2]) * (np.abs(P[:, 1]) < .03) * (T.loc(P)[:, 0] > -.06), lambda P, n: np.tile(T.u, (len(P), 1)), .075 if crin == 'ritta' else .16, .010, .5, lambda P, c_: np.tile(A3(*scu), (len(P), 1)), piega=.6)
    s.T, s.nk, s.H = T, nk, H; return V_, F_, N, col
def manto_asino(base, chiaro, scuro, croce=True, bianco=True):
    def t(P, N, L):
        k = misti(base, np.array(base) * .72, ss(-.3, .5, rumore(P, 2.6, 6))); testa = (L[:, 0] > -.05) & (np.linalg.norm(L[:, 1:], axis=1) < .16)
        if bianco: k = misti(k, chiaro, .9 * ss(.74, .62, P[:, 2]) * ss(.14, .03, np.abs(P[:, 1])) * (P[:, 2] > .45) * ~testa); k = misti(k, chiaro, .92 * testa * ss(.27, .32, L[:, 0])); k = misti(k, chiaro, .38 * testa * ss(.060, .03, np.hypot(L[:, 0] - .118, L[:, 2] - .014)) * (np.abs(L[:, 1]) > .03))
        if croce: k = misti(k, scuro, .9 * ss(.024, .010, np.abs(P[:, 1])) * (N[:, 2] > .3) * (P[:, 0] < .5) * ~testa); k = misti(k, scuro, .85 * ss(.032, .014, np.abs(P[:, 0] - .30 + .10 * (1.05 - P[:, 2]))) * ss(.74, .84, P[:, 2]) * ~testa) # la riga lungo il dorso e la croce sulle spalle
        k = misti(k, (.055, .045, .042), testa * ss(.375, .41, L[:, 0]) * (1. if bianco else .9)); k = misti(k, scuro, (.30 if croce else .9) * ss(.50, .25, P[:, 2]) * ss(.0, .5, P[:, 2] * 4)); return k * (.92 + .16 * rumore(P, 30, 2))[:, None]
    return t
def basto(s, carico): # coperta, sella di legno e corde, ceste o sacchi
    c = s.c
    def sopra(x, a, agio): # punto sul fianco, nella direzione a (0 = in alto)
        o = A3(x, 0, .84); d = A3(0, math.sin(a), math.cos(a)); t = np.linspace(.05, .5, 90); q = o + d * t[:, None]; l = c.leggi(q); i = int(np.argmax(l > 0)) if (l > 0).any() else 60; return q[i] + d * agio
    def coperta(x0, x1, amp, agio, mat, tinta, bordo=.0):
        nu, nv = 18, 34; P = np.array([[sopra(x0 + (x1 - x0) * i / nu, (j / nv * 2 - 1) * amp, agio + .004 * math.sin(i * 1.3 + j * .8)) for i in range(nu + 1)] for j in range(nv + 1)]); 
        for _ in range(3): P[1:-1] = .5 * P[1:-1] + .25 * (P[2:] + P[:-2]); P[:, 1:-1] = .5 * P[:, 1:-1] + .25 * (P[:, 2:] + P[:, :-2])
        s.metti(mat, P.reshape(-1, 3), [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)], [((x1 - x0) * i / nu, amp * .5 * j / nv) for j in range(nv + 1) for i in range(nu + 1)], [tinta(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)])
    righe = lambda u, w: (.42, .13, .08) if int(w * 17) % 4 == 0 else (.66, .55, .38) if int(w * 17) % 4 in (1, 3) else (.10, .13, .24)
    coperta(-.30, .24, 1.75 if carico else 1.45, .012, 'tela', righe)
    if not carico: return
    for x in (-.17, .12): s.tubo('ramo', [tuple(sopra(x, a, .030)) for a in np.linspace(-1.1, 1.1, 11)], .014, 7, (1., .8, .58)); s.tubo('ramo', [tuple(sopra(x, a, .026)) for a in np.linspace(1.1, 5.18, 21)], .0065, 5, (1.2, 1., .7))
    for a in (-.75, .75): s.tubo('ramo', [tuple(sopra(x, a, .045)) for x in np.linspace(-.24, .20, 5)], .013, 7, (1., .8, .58))
    for y in (-1, 1):
        q = Cosa(); cesta(q, .15, .195, .40, pancia=.03, manici=0); [grano(q, .18, .355, .05, 260)] if y > 0 else None; lato = sopra(-.02, y * 1.35, .0); K = M.Translation(V((-.025, lato[1] + y * .205, .50))) @ M.Rotation(-.12 * y, 4, 'X')
        for m_, (v, f_, uv, co) in q.p.items(): s.metti(m_, [K @ p for p in v], f_, uv, co)
        for x in (-.15, .10): s.tubo('ramo', [tuple(sopra(x, y * .5, .05)), tuple(sopra(x, y * .95, .07)), (x * .8, lato[1] + y * .16, .90), (x * .8, lato[1] + y * .20, .87)], .0075, 5, (1.2, 1., .7))
def cavezza(s, libera=True, col=(.9, .62, .40)):
    T = s.T; c = s.c
    def anello_(u0, du, n=26): # giro attorno al muso, appoggiato alla pelle
        o = []
        for a in np.linspace(0, TAU, n): d = A3(0, math.cos(a), 0) + T.w * math.sin(a); p0 = A3(*T(u0 + du * math.sin(a), 0, -.03)); t = np.linspace(.01, .2, 80); q = p0 + d * t[:, None]; l = c.leggi(q); i = int(np.argmax(l > 0)) if (l > 0).any() else 40; o.append(tuple(q[i] + d * .005))
        return o
    a, b = anello_(.265, .0), anello_(-.005, -.055); s.tubo('ramo', a, .0075, 6, col); s.tubo('ramo', b, .0075, 6, col); n = len(a)
    for i in (0, n // 2): s.tubo('ramo', [a[i], tuple((np.array(a[i]) + b[i]) / 2 + A3(0, .018 * (1 if i == 0 else -1), 0)), b[i]], .0075, 6, col)
    m = A3(*a[int(n * .75)]); pet = A3(.52, .14, .80)
    s.tubo('ramo', catena([tuple(m), tuple(m + A3(-.05, .03, -.16)), tuple((m + pet) / 2 + A3(.03, .06, -.20)), tuple(pet), (.30, .235, .97), (.15, .12, 1.09)] if libera else [tuple(m), tuple(m + A3(.01, .01, -.10)), tuple(m + A3(.02, .03, -.22))], 5), .0075, 6, col)
ASINO = manto_asino((.30, .255, .225), (.78, .72, .63), (.075, .058, .05)); ASINO_B = manto_asino((.19, .135, .105), (.70, .62, .52), (.05, .04, .035))
def asino(s): equino(s, 1.1, ASINO, dx=(.06, -.05, -.05, .07)); basto(s, True); cavezza(s)
def asino_b(s): equino(s, 1.1, ASINO_B, testa='bassa', dx=(.0, .05, .05, -.05)); cavezza(s, False)
def asinello(s): equino(s, 1.1, manto_asino((.36, .29, .24), (.82, .76, .67), (.09, .07, .06)), dx=(.03, -.02, -.04, .05), snello=1.12); rimpicciolisci(s, .66, lambda z: z * 1.10) # il puledro (Ge 32:15; Zac 9:9)
def mulo(s): equino(s, 1.42, manto_asino((.115, .060, .036), (.34, .23, .15), (.035, .026, .024), False, False), .0055, orecchie=.185, coda='cavallo', dx=(-.03, .05, .05, -.05), snello=.92, collo=1.05); basto(s, False); cavezza(s, True, (.55, .28, .16)); rimpicciolisci(s, 1.42 / 1.1) # cavalcatura dei figli del re e di Salomone (2Sa 13:29; 1Re 1:33)
def cavallo(s): equino(s, 1.48, manto_asino((.20, .085, .042), (.30, .16, .09), (.030, .022, .020), False, False), .0045, orecchie=.125, coda='cavallo', crin='lunga', dx=(.04, -.05, -.03, .06), snello=.90, mus=1.05, collo=1.30); cavezza(s, False, (.50, .24, .14)); rimpicciolisci(s, 1.48 / 1.1) # 1Re 10:26, 28

# ---------- dromedario (1200000871; 1Re 10:2): gobba sola, collo a esse, cuscinetti ai piedi, callosità
def dromedario_(s, posa, carico):
    c = Campo(.0125); gi = posa == 'giace'; z0 = -.86 if gi else 0
    c.tratto([(.62, 0, 1.43 + z0, .245), (.42, 0, 1.46 + z0, .315), (.15, 0, 1.47 + z0, .345), (-.18, 0, 1.52 + z0, .310), (-.48, 0, 1.56 + z0, .225), (-.70, 0, 1.50 + z0, .160)], .78, .12, 0); c.massa((.10, 0, 1.30 + z0), (.48, .255, .25), .14); c.massa((.50, 0, 1.13 + z0), (.13, .12, .10), .08) # corpo, ventre, cuscino del petto
    c.tratto([(.30, 0, 1.78 + z0, .10), (.08, 0, 1.93 + z0, .125), (-.08, 0, 2.00 + z0, .105), (-.25, 0, 1.90 + z0, .115), (-.42, 0, 1.76 + z0, .09)], .95, .16, 0) # gobba
    nk = [(.74, 0, 1.42 + z0, .215), (.96, 0, 1.30 + z0, .165), (1.17, 0, 1.37 + z0, .130), (1.29, 0, 1.58 + z0, .108), (1.335, 0, 1.80 + z0, .096), (1.355, 0, 1.935 + z0, .092)]; c.tratto(nk, .74, .12, 0); T = Testa((1.385, 0, 2.005 + z0), -.17, 1.)
    c.tratto([T(-.03, 0, .0, .088), T(.10, 0, .004, .082)], .86, .05, 0); c.tratto([T(.09, 0, -.006, .078), T(.22, 0, -.020, .062), T(.33, 0, -.030, .055), T(.395, 0, -.036, .050)], .80, .05, 0); c.tratto([T(.02, .030, -.060, .055), T(.14, .026, -.080, .040), T(.28, .012, -.086, .030), T(.38, .004, -.090, .030)], .9, .035); c.tratto([T(.375, .012, -.090, .027), T(.415, .010, -.086, .022)], 1.1, .02) # labbro pendulo
    c.tratto([T(.05, .060, .045, .024), T(.125, .066, .046, .022), T(.18, .048, .028, .013)], 1, .03); c.massa(T(.405, .022, -.022), (.030, .020, .020), .02); c.tratto([T(.395, .030, -.006, .005), T(.425, .022, -.022, .006)], 1, .010, scava=True); c.tratto([T(.442, .003, -.064, .004), T(.40, .030, -.072, .005), T(.33, .038, -.066, .004)], 1, .008, scava=True); c.tratto([T(.445, 0, -.030, .003), T(.442, 0, -.060, .003)], 1, .008, 0, scava=True) # narici a fessura, labbro spaccato
    c.massa(T(.128, .078, .012), (.024, .014, .020), .018, scava=True); palpebre(c, T, (.128, .066, .012), .020, .008)
    f = [(.52, .11, 1.42, .165), (.55, .165, 1.20, .115), (.46, .160, 1.03, .098), (.50, .155, .85, .062), (.525, .150, .66, .057), (.530, .150, .585, .066), (.520, .150, .50, .045), (.515, .150, .32, .037), (.515, .150, .175, .050), (.545, .150, .085, .050)]
    d = [(-.58, .09, 1.45, .165), (-.56, .150, 1.24, .135), (-.43, .160, 1.05, .092), (-.52, .150, .88, .056), (-.645, .145, .715, .050), (-.660, .145, .655, .052), (-.645, .145, .56, .039), (-.625, .145, .34, .036), (-.615, .145, .175, .050), (-.580, .145, .085, .050)]
    if not gi:
        for y, a, b in ((1, .05, -.06), (-1, -.09, .10)):
            for P, o in ((f, a), (d, b)): q = gamba(c, [(x, yy * y, z, r) for x, yy, z, r in P], o, .06, .82); c.massa((q[0] + .035, q[1], .036), (.125, .098, .040), .05, 0); c.massa((q[0] + .135, q[1] + .036, .034), (.030, .026, .028), .02, 0); c.massa((q[0] + .135, q[1] - .036, .034), (.030, .026, .028), .02, 0)
            c.tratto([(-.690 + b * .52, .145 * y, .80, .024), (-.705 + b * .55, .145 * y, .735, .026)], 1, .03, 0)
    else: # accosciato: avambraccio e stinco ripiegati sotto
        for y in (1, -1):
            c.tratto([(.50, .12 * y, .55, .16), (.56, .19 * y, .36, .115), (.72, .20 * y, .13, .068), (.77, .20 * y, .075, .070), (.60, .215 * y, .060, .047), (.40, .225 * y, .055, .040), (.24, .230 * y, .060, .050)], .9, .05, 0); c.massa((.16, .235 * y, .045), (.10, .085, .042), .05, 0)
            c.tratto([(-.55, .10 * y, .60, .17), (-.45, .20 * y, .40, .140), (-.18, .265 * y, .16, .090), (-.38, .285 * y, .085, .055), (-.64, .280 * y, .075, .050), (-.45, .320 * y, .050, .038), (-.25, .335 * y, .050, .046)], .9, .05, 0); c.massa((-.16, .340 * y, .042), (.10, .080, .040), .05, 0)
    c.tratto([(-.80, 0, 1.52 + z0, .050), (-.88, 0, 1.36 + z0, .036), (-.90, 0, 1.15 + z0, .026), (-.895, 0, (.98 if not gi else 1.02) + z0, .020)], 1, .05, 0)
    c.risolvi(lambda P: .005 * rumore(P, 15, 1) + .010 * rumore(P, 5, 2) + .0025 * rumore(P, 40, 3))
    def tinta(P, N):
        L = T.loc(P); te = (L[:, 0] > -.06) & (np.linalg.norm(L[:, 1:], axis=1) < .16); k = misti((.47, .285, .150), (.36, .195, .095), ss(-.2, .6, rumore(P, 3, 2) + .5 * rumore(P, 11, 5))); k = misti(k, (.60, .44, .29), .75 * np.maximum(ss(1.25 + z0, 1.05 + z0, P[:, 2]) * ss(-.1, .5, P[:, 0]), te * ss(.05, .3, L[:, 0]))); k = misti(k, (.22, .115, .06), .75 * ss(1.80 + z0, 1.98 + z0, P[:, 2]) * (P[:, 0] < .6)); k = misti(k, (.30, .175, .10), .6 * (P[:, 0] > .8) * ss(1.45 + z0, 1.25 + z0, P[:, 2])); return misti(k, (.12, .08, .065), te * ss(.425, .445, L[:, 0]) * .7) * (.88 + .22 * rumore(P, 22, 4))[:, None]
    v, f_ = c.maglia(15000, lambda P: .2 + .8 * np.maximum(ss(.45, .2, np.linalg.norm(P - (T.p + T.u * .18), axis=1)), .4 * ss(.7, .2, P[:, 2]))); V_, F_, N, col = s.pelle('manto', c, v, f_, tinta, pelo=lambda P, N: np.where(T.loc(P)[:, 0] > .04, .005, .010 + .018 * ss(1.84 + z0, 1.98 + z0, P[:, 2]) * (P[:, 0] < .6) + .014 * ss(.9, 1.1, P[:, 0])) * (.45 + .55 * ss(.5, .9, P[:, 2] - z0 * .7))); occhio(s, T, (.130, .0715, .013), .0205, (.035, .022, .014)); s.T, s.nk = T, nk
    folto = lambda P, n: np.clip(.10 + ss(1.84 + z0, 1.96 + z0, P[:, 2]) * (P[:, 0] < .6) + .9 * ss(1.0, 1.15, P[:, 0]) * ss(1.5 + z0, 1.3 + z0, P[:, 2] - .0 * P[:, 0]) * (P[:, 0] < 1.3) + .5 * ss(1.72 + z0, 1.60 + z0, P[:, 2]) * ss(.45, .6, P[:, 0]) * (P[:, 0] < .8), 0, 1) * (P[:, 2] > 1.0 + z0) * (T.loc(P)[:, 0] < .02)
    s.ciocche(V_, F_, N, col, 1900, folto, giu, lambda P, n: .045 + .05 * ss(1.84 + z0, 1.96 + z0, P[:, 2]) + .05 * (P[:, 0] > 1.0), .014, .25, piega=.8, onda=.06); s.ciocche(V_, F_, N, col, 90, lambda P, n: (P[:, 0] < -.86) * ss(1.2 + z0, 1.05 + z0, P[:, 2]), lambda P, n: np.tile(A3(0, 0, -1), (len(P), 1)), .16, .016, .1, lambda P, c_: c_ * .35)
    for y in (1, -1): b = A3(*T(-.005, .070 * y, .050)); orecchio(s, [b, b + A3(-.02, .030 * y, .030), b + A3(-.045, .045 * y, .070), b + A3(-.050, .046 * y, .100)], (.030, .052, .046, .008), A3(.6, .8 * y, 0), (.33, .19, .10), (.50, .34, .24), .6, spess=.007)
    if carico:
        def giro(x, a, ag): o = A3(x, 0, 1.52 + z0); d_ = A3(0, math.sin(a), math.cos(a)); t = np.linspace(.05, .75, 130); q = o + d_ * t[:, None]; l = c.leggi(q); i = int(np.argmax(l > 0)) if (l > 0).any() else 80; return q[i] + d_ * ag
        nu, nv = 26, 36; P = np.array([[giro(-.50 + .92 * i / nu, (j / nv * 2 - 1) * 1.75, .016) for i in range(nu + 1)] for j in range(nv + 1)])
        for _ in range(3): P[1:-1] = .5 * P[1:-1] + .25 * (P[2:] + P[:-2]); P[:, 1:-1] = .5 * P[:, 1:-1] + .25 * (P[:, 2:] + P[:, :-2])
        K_r = [(.34, .055, .045), (.62, .48, .30), (.08, .10, .22), (.34, .055, .045), (.50, .25, .09)]
        s.metti('tela', P.reshape(-1, 3), [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)], [(.92 * i / nu, 1.3 * j / nv) for j in range(nv + 1) for i in range(nu + 1)], [K_r[int(i / (nu + 1) * 11) % 5] for j in range(nv + 1) for i in range(nu + 1)])
        frange = [(P[j, i], j, i) for j in (0, nv) for i in range(nu + 1)]
        for p, j, i in frange: s.tubo('tela', [tuple(p), tuple(p + A3(0, .004 * (1 if j else -1), -.05)), tuple(p + A3(.004, .004 * (1 if j else -1), -.10))], [.006, .008, .004], 5, K_r[i % 5])
        for x in (.28, -.36): s.tubo('ramo', [tuple(giro(x, a, .05)) for a in np.linspace(-.9, .9, 9)], .020, 8, (1., .78, .55))
        for y in (-1, 1): # balle di tela legate e anfore: resine, spezie, oro (1Re 10:2, 10)
            p0 = giro(-.03, y * 1.25, .17); q = Cosa(); q.sasso('tela', (0, 0, 0), (.74, .34, .46), 3 + y, 3, .05, col=(.60, .46, .30), tondo=.45)
            for m_, (v_, g_, uv, co) in q.p.items(): s.metti(m_, [V(tuple(p0)) + V(p) for p in v_], g_, uv, co)
            for x in (-.22, .0, .22): s.tubo('ramo', [(p0[0] + x, p0[1] + .187 * math.cos(a), p0[2] + .245 * math.sin(a)) for a in np.linspace(0, TAU, 17)], .009, 5, (1.2, .95, .65))
            for x in (-.20, .20): s.tubo('ramo', [(p0[0] + x, p0[1], p0[2] + .24), tuple(giro(p0[0] + x, y * .75, .05)), tuple(giro(p0[0] + x, 0, .04))], .009, 5, (1.2, .95, .65))
        s.H = 2; cavezza_dromedario(s, T, c)
def cavezza_dromedario(s, T, c):
    def anello_(u0, du, n=26):
        o = []
        for a in np.linspace(0, TAU, n): d = A3(0, math.cos(a), 0) + T.w * math.sin(a); p0 = A3(*T(u0 + du * math.sin(a), 0, -.03)); t = np.linspace(.01, .25, 90); q = p0 + d * t[:, None]; l = c.leggi(q); i = int(np.argmax(l > 0)) if (l > 0).any() else 40; o.append(tuple(q[i] + d * .006))
        return o
    a, b = anello_(.27, 0), anello_(-.02, -.04); [s.tubo('ramo', x, .009, 6, (.75, .22, .14)) for x in (a, b)]; n = len(a); [s.tubo('ramo', [a[i], b[i]], .008, 6, (.75, .22, .14)) for i in (0, n // 2)]
    m = A3(*a[int(n * .75)]); k = np.array(s.nk[2][:3]) + A3(.02, .10, -.02); s.tubo('ramo', catena([tuple(m), tuple(m + A3(-.03, .04, -.30)), tuple(k + A3(.06, .02, -.05)), tuple(np.array(s.nk[0][:3]) + A3(.05, .17, .1))], 6), .008, 6, (1.1, .9, .62))
def dromedario(s): dromedario_(s, 'ritto', True)
def dromedario_giace(s): dromedario_(s, 'giace', False)

# ---------- bue: bestiame piccolo e robusto del Levante, per l'aratro, la trebbia e i sacrifici (1Re 8:63; 1200000838)
def bue(s):
    c = Campo(.0110); dx = (.05, -.05, -.06, .06)
    c.tratto([(.55, 0, .845, .215), (.38, 0, .860, .285), (.10, 0, .850, .305), (-.20, 0, .855, .290), (-.45, 0, .905, .235), (-.64, 0, .945, .155)], .74, .09, 0); c.massa((-.02, .03, .740), (.42, .225, .190), .10); c.tratto([(.42, 0, 1.130, .060), (.15, 0, 1.100, .040), (-.20, 0, 1.100, .040), (-.50, 0, 1.125, .048), (-.68, 0, 1.085, .045)], .95, .08, 0)
    c.massa((-.50, .120, .900), (.20, .105, .215), .08, rot=.2); c.massa((-.43, .175, 1.040), (.07, .045, .045), .06); c.massa((.45, .150, .830), (.125, .085, .235), .07, rot=-.25) # coscia, punta dell'anca, spalla
    nk = [(.52, 0, .960, .225), (.70, 0, 1.010, .185), (.85, 0, 1.055, .150), (.94, 0, 1.085, .125)]; c.tratto(nk, .62, .10, 0); c.tratto([(.58, 0, .66, .075), (.72, 0, .74, .060), (.86, 0, .86, .045), (.96, 0, .94, .035)], .35, .06, 0) # collo e giogaia
    T = Testa((1.005, 0, 1.135), -.86, 1.)
    c.tratto([T(-.02, 0, 0, .098), T(.10, 0, .010, .092)], .98, .05, 0); c.tratto([T(.09, 0, .004, .088), T(.21, 0, -.006, .072), T(.33, 0, -.014, .066), T(.385, 0, -.020, .064)], .88, .05, 0); c.tratto([T(.02, .040, -.070, .060), T(.14, .034, -.078, .046), T(.28, .016, -.078, .034), T(.37, .006, -.074, .032)], .85, .035); c.massa(T(.385, .030, -.014), (.032, .030, .034), .025); c.massa(T(.412, .038, -.006), (.014, .012, .010), .012, rot=-T.a, scava=True); c.tratto([T(.432, .006, -.066, .004), T(.38, .045, -.064, .005), T(.30, .055, -.058, .004)], 1, .008, scava=True)
    c.tratto([T(.06, .080, .034, .024), T(.13, .078, .030, .020), T(.18, .058, .016, .012)], 1, .03); c.massa(T(.120, .094, .008), (.022, .014, .018), .016, scava=True); palpebre(c, T, (.120, .080, .008), .0185); c.tratto([T(-.030, .05, .075, .036), T(-.032, .090, .078, .034)], 1, .04)
    f = [(.44, .11, .82, .125), (.42, .150, .64, .088), (.45, .145, .50, .062), (.465, .140, .395, .051), (.465, .140, .350, .054), (.460, .140, .29, .039), (.455, .140, .19, .034), (.455, .140, .115, .045), (.480, .140, .068, .038)]
    d = [(-.55, .10, .88, .145), (-.52, .145, .70, .118), (-.44, .150, .59, .078), (-.54, .142, .47, .050), (-.620, .138, .385, .044), (-.625, .138, .345, .045), (-.612, .138, .28, .036), (-.600, .138, .19, .034), (-.592, .138, .115, .046), (-.565, .138, .068, .039)]
    for y, a, b in ((1, dx[0], dx[1]), (-1, dx[2], dx[3])):
        for P, o in ((f, a), (d, b)): u = gamba(c, [(x, yy * y, z, r) for x, yy, z, r in P], o, .05, .84); zoccolo(s, u[0] + .012, u[1], 0, .052, .060, True, (.10, .08, .07))
        c.tratto([(-.650 + b * .6, .138 * y, .46, .018), (-.662 + b * .62, .138 * y, .405, .021)], 1, .025, 0)
    c.tratto([(-.72, 0, 1.06, .036), (-.79, 0, .97, .028), (-.80, 0, .76, .018), (-.795, 0, .52, .014)], 1, .04, 0); c.risolvi(lambda P: .0025 * rumore(P, 22, 1) + .007 * rumore(P, 6, 2) + .003 * np.sin(P[:, 0] * 95) * ss(.6, .8, P[:, 0]) * ss(.95, .8, P[:, 2]))
    def tinta(P, N): L = T.loc(P); te = (L[:, 0] > -.06) & (np.linalg.norm(L[:, 1:], axis=1) < .2); k = misti((.27, .115, .050), (.17, .070, .034), ss(-.3, .5, rumore(P, 2.4, 3))); k = misti(k, (.085, .045, .030), .8 * np.maximum(ss(.50, .25, P[:, 2]), .8 * ss(.62, .85, P[:, 0]) * ~te)); k = misti(k, (.55, .40, .28), .8 * te * ss(.27, .31, L[:, 0]) * ss(.37, .34, L[:, 0])); k = misti(k, (.050, .038, .036), te * ss(.355, .375, L[:, 0])); return k * (.9 + .2 * rumore(P, 26, 4))[:, None]
    v, f_ = c.maglia(15000, lambda P: .25 + .75 * np.maximum(ss(.45, .2, np.linalg.norm(P - (T.p + T.u * .18), axis=1)), .4 * ss(.5, .2, P[:, 2]))); V_, F_, N, col = s.pelle('manto', c, v, f_, tinta, pelo=lambda P, N: np.where(T.loc(P)[:, 0] > .1, .003, .007 + .006 * ss(.5, .8, P[:, 0]))); occhio(s, T, (.122, .0870, .009), .0190, (.035, .022, .015))
    s.ciocche(V_, F_, N, col, 260, lambda P, n: ss(.08, .0, T.loc(P)[:, 0]) * ss(.06, .08, T.loc(P)[:, 2]) * (T.loc(P)[:, 0] > -.09), lambda P, n: np.tile(T.u, (len(P), 1)), .075, .011, .5, piega=.9, onda=.2); s.ciocche(V_, F_, N, col, 140, lambda P, n: (P[:, 0] < -.76) * ss(.60, .54, P[:, 2]), lambda P, n: np.tile(A3(0, 0, -1), (len(P), 1)), .19, .014, .1, lambda P, c_: c_ * .3)
    for y in (1, -1): b = A3(*T(-.020, .098 * y, .030)); pe = (.20, .085, .040); orecchio(s, [b, b + A3(-.02, .050 * y, .004), b + A3(-.035, .120 * y, -.016), b + A3(-.035, .175 * y, -.050)], (.034, .072, .070, .010), A3(.9, .2 * y, -.1), pe, (.34, .20, .14), .5, spess=.007); corno(s, [T(-.032, .085 * y, .078), T(-.035, .145 * y, .092), T(-.005, .215 * y, .125), T(.020, .245 * y, .205), T(.000, .240 * y, .275)], [.034, .030, .024, .015, .003], (.72, .62, .48), .05, .03)

# ---------- cane: randagio di città, asciutto (1Re 14:11; Sl 59:6, 14, 15; 1200001209)
def cane_(s, posa):
    c = Campo(.0062); gi = posa == 'giace'; z0 = -.315 if gi else 0
    c.tratto([(.215, 0, .435 + z0, .088), (.13, 0, .425 + z0, .110), (.02, 0, .435 + z0, .100), (-.10, 0, .462 + z0, .078), (-.20, 0, .475 + z0, .070)], .68, .04, 0); c.tratto([(.14, 0, .530 + z0, .020), (-.05, 0, .530 + z0, .018), (-.20, 0, .525 + z0, .022)], 1, .04, 0)
    if gi: nk = [(.22, 0, .165, .072), (.30, 0, .150, .056), (.37, 0, .125, .050)]; T = Testa((.405, 0, .115), -.12, 1.2)
    else: nk = [(.215, 0, .475, .084), (.270, 0, .535, .068), (.318, 0, .590, .058)]; T = Testa((.350, 0, .625), -.30, 1.2)
    c.tratto(nk, .78, .05, 0); c.tratto([T(-.01, 0, 0, .049), T(.045, 0, .004, .044)], .98, .03, 0); c.tratto([T(.05, 0, -.010, .035), T(.095, 0, -.015, .0275), T(.142, 0, -.017, .0225)], .82, .024, 0); c.tratto([T(.03, .018, -.030, .020), T(.09, .008, -.033, .0125), T(.132, .003, -.032, .009)], .9, .014); c.massa(T(.154, 0, -.006), (.011, .011, .009), .006, 0); c.tratto([T(.145, .008, -.026, .0022), T(.10, .017, -.026, .0026), T(.065, .024, -.022, .002)], 1, .004, scava=True); c.massa(T(.052, .030, .010), (.011, .008, .008), .008, scava=True); palpebre(c, T, (.052, .0265, .010), .0082, .0035)
    f = [(.16, .042, .44, .052), (.215, .062, .375, .038), (.145, .064, .290, .030), (.155, .062, .200, .0185), (.162, .060, .115, .0160), (.160, .060, .095, .0165), (.165, .060, .045, .0130), (.178, .060, .022, .0165)]
    d = [(-.20, .030, .47, .055), (-.19, .055, .38, .052), (-.125, .064, .300, .030), (-.20, .060, .225, .0190), (-.268, .057, .155, .0150), (-.262, .057, .090, .0125), (-.255, .057, .045, .0125), (-.240, .057, .022, .0165)]
    if not gi:
        for y, a, b in ((1, .03, -.04), (-1, -.05, .06)):
            for P, o in ((f, a), (d, b)): q = gamba(c, [(x, yy * y, z, r) for x, yy, z, r in P], o, .022, .86); [c.massa((q[0] + .026 - abs(e) * 6 * .1, q[1] + e, .012), (.016, .0075, .012), .006, 0) for e in (-.014, -.005, .005, .014)]
    else:
        for y in (1, -1): c.tratto([(.17, .05 * y, .13, .045), (.14, .078 * y, .07, .034), (.10, .085 * y, .030, .022), (.24, .088 * y, .020, .016), (.34, .085 * y, .016, .014), (.375, .084 * y, .014, .015)], .9, .02, 0); c.tratto([(-.19, .04 * y, .15, .055), (-.12, .085 * y, .085, .046), (-.03, .105 * y, .038, .026), (-.15, .115 * y, .024, .017), (-.20, .112 * y, .020, .015), (-.10, .120 * y, .015, .012), (-.045, .120 * y, .014, .015)], .9, .02, 0)
    co = [(-.255, 0, .505, .024), (-.31, 0, .470, .019), (-.345, 0, .380, .016), (-.370, 0, .300, .008)] if not gi else [(-.255, 0, .180, .024), (-.33, .03, .090, .019), (-.36, .11, .026, .016), (-.30, .20, .018, .009)]; c.tratto(co, 1, .02, 0); c.risolvi(lambda P: .0016 * rumore(P, 50, 1) + .0025 * rumore(P, 15, 2) - .0035 * ss(.3, .9, np.sin(P[:, 0] * 180)) * ss(.0, .06, P[:, 0]) * ss(.16, .10, P[:, 0]) * ss(.03, .06, np.abs(P[:, 1])))
    def tinta(P, N): L = T.loc(P); te = (L[:, 0] > -.04) & (np.linalg.norm(L[:, 1:], axis=1) < .08); k = misti((.50, .315, .165), (.36, .205, .105), ss(-.2, .5, rumore(P, 5, 2))); k = misti(k, (.74, .62, .46), .8 * np.maximum(ss(.40 + z0, .33 + z0, P[:, 2]) * ss(-.1, -.6, N[:, 2]), te * ss(.0, -.02, L[:, 2]))); k = misti(k, (.09, .065, .055), te * ss(.085, .135, L[:, 0]) * .8); k = misti(k, (.022, .018, .018), te * ss(.143, .148, L[:, 0]) * (L[:, 2] > -.02)); return k * (.9 + .22 * rumore(P, 40, 4))[:, None]
    v, f_ = c.maglia(8500, lambda P: np.maximum(ss(.18, .09, np.linalg.norm(P - (T.p + T.u * .07), axis=1)), .4 * ss(.3, .1, P[:, 2]))); V_, F_, N, col = s.pelle('manto', c, v, f_, tinta, pelo=lambda P, N: np.where(T.loc(P)[:, 0] > .02, .0035, .006 + .009 * ss(.2, .36, P[:, 2] - z0))); occhio(s, T, (.055, .0300, .011), .0088, (.15, .075, .025))
    s.ciocche(V_, F_, N, col, 1500, lambda P, n: np.clip(.25 + ss(.03, .0, np.abs(P[:, 1])) * (n[:, 2] > .3), 0, 1) * (T.loc(P)[:, 0] < -.01) * (P[:, 2] > .30 + z0), giu, .024, .0045, .18); s.ciocche(V_, F_, N, col, 260, lambda P, n: P[:, 0] < -.27, lambda P, n: np.tile(A3(-.4, .2 * gi, -.7), (len(P), 1)), .055, .006, .25)
    for y in (1, -1): b = A3(*T(-.006, .030 * y, .034)); pe = (.33, .19, .10); orecchio(s, [b, b + A3(-.016, .014 * y, .030), b + A3(-.026, .026 * y, .054), b + A3(-.030, .034 * y, .074)], (.036, .046, .030, .004), A3(.8, .6 * y, 0), pe, (.45, .30, .22), .5, spess=.0035)
def cane(s): cane_(s, 'ritto')
def cane_giace(s): cane_(s, 'giace')

# ---------- uccelli: piccione selvatico di Palestina (1200001216; Isa 60:8) e pavone portato dalle navi (1Re 10:22; 1200003410)
def penna(s, a, b, su, larg, col, mat='manto', punta=1., n=4, piega=0.): # penna o timoniera: lamina a V rovesciata
    a, b, su = A3(*a), A3(*b), A3(*su); d = b - a; L = np.linalg.norm(d); d /= L; la = np.cross(d, su); la /= np.linalg.norm(la); nn = np.cross(la, d); v, f, co, uv = [], [], [], []
    for i in range(n + 1):
        h = i / n; w = larg * .5 * min(1, .45 + h * 2) * (1 if h < .85 else 1 - .55 * punta * (h - .85) / .15); m = a + d * L * h - nn * piega * L * h * h
        for e in (-1, 0, 1): v.append(m + la * w * e + nn * (.10 * w * (1 - abs(e)))); co.append(np.array(col(h) if callable(col) else col) * (1 if e else .8)); uv.append((e * w, L * h))
        if i: k = (i - 1) * 3; f += [(k, k + 1, k + 4, k + 3), (k + 1, k + 2, k + 5, k + 4)]
    s.metti(mat, v, f, uv, co, [nn] * len(v))
GR, GC, NE = (.30, .33, .38), (.46, .49, .54), (.045, .045, .055)
def colomba_(s, becca, bianca=False):
    c = Campo(.0032); T = Testa((.088, 0, .060), -1.0) if becca else Testa((.080, 0, .188), -.12); a = -.18 if becca else .30
    X = lambda x, z: (x * math.cos(a) - (z - .085) * math.sin(a), .085 + x * math.sin(a) + (z - .085) * math.cos(a)); g = lambda x, z, r: (X(x, z)[0], 0, X(x, z)[1], r)
    c.tratto([g(.055, .088, .038), g(.018, .084, .050), g(-.035, .088, .043), g(-.080, .096, .025), g(-.105, .100, .012)], .98, .02, 0); c.tratto([g(.050, .100, .034), ((g(.050, .1, .0)[0] + T.p[0]) / 2 + .006, 0, (g(.050, .1, 0)[2] + T.p[2]) / 2, .022), (*T.p, .0165)], .95, .015, 0); c.massa(tuple(T.p), (.018, .0155, .0165), .008, 0); c.tratto([T(.014, 0, -.001, .0075), T(.024, 0, -.003, .0040), T(.034, 0, -.007, .0016)], .8, .004, 0); c.massa(T(.0185, .0022, .0035), (.005, .003, .003), .002)
    for y in (1, -1): c.tratto([(-.006, .020 * y, .052, .012), (.004, .021 * y, .030, .0045), (.004, .021 * y, .008, .0034)], 1, .006, 0); [c.tratto([(.004, .021 * y, .006, .0034), (.004 + .026 * math.cos(q), .021 * y + .026 * math.sin(q), .0035, .0022)], 1, .003, 0) for q in (-.45, 0, .45, math.pi)]
    c.risolvi()
    def tinta(P, N): L = T.loc(P); te = np.linalg.norm(P - T.p, axis=1); k = np.tile(A3(*GR) if not bianca else A3(.80, .77, .72), (len(P), 1)); k = misti(k, (.055, .17, .13) if not bianca else (.72, .70, .68), .75 * ss(.016, .030, te) * ss(.085, .050, te) * (P[:, 0] > .02) * (.6 + .4 * rumore(P, 90, 1))); k = misti(k, (.22, .07, .16) if not bianca else (.74, .70, .68), .55 * ss(.05, .07, te) * ss(.10, .08, te) * (P[:, 0] > .02)); k = misti(k, (.10, .09, .09), ss(.016, .020, L[:, 0]) * (te < .05)); k = misti(k, (.62, .60, .58), (te < .05) * ss(.005, .002, np.linalg.norm(L - A3(.019, 0, .004), axis=1))); return misti(k, (.50, .10, .075), ss(.042, .036, P[:, 2]) * (np.abs(P[:, 1]) > .008) * (P[:, 0] < .035))
    v, f_ = c.maglia(3000, lambda P: ss(.06, .03, np.linalg.norm(P - T.p, axis=1))); s.pelle('manto', c, v, f_, tinta, 2.); occhio(s, T, (.005, .0138, .003), .0035, (.60, .18, .04))
    ali = GC if not bianca else (.86, .83, .78); scu = NE if not bianca else (.70, .67, .62); S_ = lambda x, y, z: (X(x, z)[0], y, X(x, z)[1]); u_s = A3(-math.sin(a), 0, math.cos(a))
    for y in (1, -1):
        for i in range(7): h = i / 6; penna(s, S_(.005 - .030 * h, y * (.047 + .003 * h), .075 + .022 * h), S_(-.115 - .020 * h, y * (.020 + .006 * (1 - h)), .078 + .018 * h), A3(0, y, .30) + u_s * .5, .020, lambda q, i=i: misto(ali, scu, 1. if q > .8 or (i % 3 == 1 and q > .55) else 0), 'manto', 1., 4)
        for i in range(35): r, k = i % 5, i // 5; m = (k % 2) * .005; penna(s, S_(.050 - .0125 * k, y * (.041 + .007 * math.sin(r * .75)), .066 + .0105 * r + m), S_(.024 - .0150 * k, y * (.0475 + .004 * math.sin(r * .75) - .0006 * k), .067 + .0105 * r + m), A3(0, y, .10 + .16 * r) + u_s * .3, .0165, tuple(np.array(ali) * (.90 + .10 * math.sin(i * 2.4))), 'manto', 1., 3)
    for i in range(7): e = i / 6 * 2 - 1; penna(s, S_(-.085, e * .008, .099), S_(-.165, e * .020, .100 - .002 * abs(e)), u_s, .016, lambda q: misto(GR if not bianca else ali, scu, 1 if q > .8 else 0), 'manto', .5, 3)
def colomba(s): colomba_(s, False)
def colomba_b(s): colomba_(s, True)
def pavone(s):
    c = Campo(.0062); T = Testa((.250, 0, .800), -.16)
    c.tratto([(.13, 0, .400, .088), (.03, 0, .385, .118), (-.10, 0, .405, .098), (-.21, 0, .440, .055)], .86, .04, 0); c.tratto([(.13, 0, .450, .072), (.195, 0, .560, .046), (.205, 0, .680, .030), (.225, 0, .765, .025), (.248, 0, .800, .026)], .95, .04, 0); c.massa(tuple(T.p), (.033, .025, .027), .01, 0); c.tratto([T(.026, 0, -.003, .013), T(.045, 0, -.006, .008), T(.064, 0, -.013, .003)], .75, .006, 0)
    for y, o in ((1, .05), (-1, -.05)): c.tratto([(-.02 + o * .2, .05 * y, .30, .045), (-.01 + o * .5, .052 * y, .215, .018), (-.045 + o * .8, .052 * y, .170, .0095), (-.01 + o, .052 * y, .016, .0085)], 1, .015, 0); [c.tratto([(-.01 + o, .052 * y, .014, .0085), (-.01 + o + .075 * math.cos(q), .052 * y + .075 * math.sin(q), .007, .0048)], 1, .006, 0) for q in (-.5, 0, .5, math.pi)]
    c.risolvi(); BLU, VER, ORO = (.010, .045, .30), (.010, .17, .085), (.26, .19, .035)
    def tinta(P, N): te = np.linalg.norm(P - T.p, axis=1); L = T.loc(P); k = misti(BLU, VER, ss(.06, -.08, P[:, 0]) * .9); k = k * (.7 + .5 * np.abs(rumore(P, 55, 2)) + .5 * np.clip(N[:, 2], 0, 1))[:, None]; k = misti(k, (.75, .72, .66), (te < .05) * np.maximum(ss(.006, .003, np.abs(L[:, 2] - .010)), ss(.006, .003, np.abs(L[:, 2] + .009))) * (np.abs(L[:, 0] - .008) < .018)); k = misti(k, (.24, .21, .18), ss(.026, .034, L[:, 0]) * (te < .09)); return misti(k, (.26, .22, .18), ss(.235, .20, P[:, 2]))
    v, f_ = c.maglia(4200, lambda P: ss(.10, .05, np.linalg.norm(P - T.p, axis=1))); s.pelle('manto', c, v, f_, tinta, 1.5); occhio(s, T, (.008, .0225, .002), .006, (.05, .03, .02))
    for i in range(9): e = (i / 8 * 2 - 1); a = A3(*T(-.004, e * .004, .026)); b = a + A3(-.012 + .0 * e, e * .018, .052 - .010 * abs(e)); s.tubo('manto', [tuple(a), tuple(b)], .0010, 4, (.10, .12, .10)); s.palla('manto', tuple(b), .0058, (.010, .10, .26), 6) # ciuffetto
    gen = np.random.default_rng(2)
    for y in (1, -1): # ali barrate e remiganti castane
        for i in range(6): h = i / 5; penna(s, (.02 - .05 * h, y * (.100 - .012 * h), .345 + .050 * h), (-.29 - .03 * h, y * .055, .375 + .035 * h), (0, y, .5), .050, (.30, .13, .055), 'manto', 1., 4)
        for i in range(42): r, k = i % 6, i // 6; m = (k % 2) * .012; penna(s, (.095 - .030 * k, y * (.086 + .012 * math.sin(r * .7)), .340 + .025 * r + m), (.030 - .035 * k, y * (.100 + .006 * math.sin(r * .7) - .003 * k), .340 + .025 * r + m), (0, y, .10 + .14 * r), .038, lambda q, i=i: (.50, .43, .32) if int(q * 7 + i) % 2 else (.055, .050, .045), 'manto', 1., 5)
    for i in range(70): # strascico: coperture lunghe, ognuna col suo occhio
        q = gen.random(); e = gen.uniform(-1, 1); L = .28 + .95 * q; z_ = .455 + .030 * (1 - abs(e)) ; fine = A3(-.18 - L, e * (.05 + .17 * q), max(.022 + .030 * (1 - q) + .035 * (1 - abs(e)), z_ - .40 * ss(0, .95, q * 1.05) - .02)); a = A3(-.13, e * .045, z_)
        penna(s, a, fine, (0, 0, 1), .030 + .010 * q, lambda h: misto(VER, ORO, .35 + .3 * math.sin(h * 9)), 'manto', .2, 5, piega=-.02); d = (fine - a) / np.linalg.norm(fine - a); su = A3(0, 0, 1) - d * d[2]; su /= np.linalg.norm(su); la = np.cross(d, su)
        for r, al, co in ((.0270, .0030, (.16, .20, .030)), (.0205, .0042, (.34, .15, .035)), (.0140, .0054, (.010, .20, .24)), (.0078, .0066, (.012, .012, .10))): o = fine - d * .018; n = 12; s.metti('manto', [o + su * al] + [o + su * al + (d * math.cos(t) * 1.25 + la * math.sin(t)) * r for t in np.linspace(0, TAU, n, endpoint=False)], [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)], [(0, 0)] * (n + 1), [co] * (n + 1), [su] * (n + 1))
BESTIE = ['capra', 'capra_nera', 'capra_bianca', 'becco', 'pecora', 'pecora_b', 'pecora_giace', 'montone', 'agnello', 'asino', 'asino_b', 'asinello', 'mulo', 'cavallo', 'dromedario', 'dromedario_giace', 'bue', 'cane', 'cane_giace', 'colomba', 'colomba_b', 'pavone']; PICCOLI = ('colomba', 'colomba_b')

# ---------- esportazione: come arredi.py, ma con le normali date e una versione lontana più ricca
exec('LATI =' + T_.split('LATI =')[1].split('def fai(fn):')[0].replace('public/texture', 'asset/texture')); ANT = None if A[1] == '-' else A[1]; LATI.update(manto=.3, vello=.36)
def pelame(s, mt, n):
    a = np.zeros(n)
    for k, g in s.G.get(mt, []): a[k:k + len(g)] = np.array(g) / .08
    return a
def fai(fn):
    rnd.seed(fn.__name__); s = Bestia(); fn(s); ris = []
    for mt, (v, f, uv, col) in s.p.items():
        me = bpy.data.meshes.new(mt); me.from_pydata([tuple(G90 @ V(q)) for q in v], [], f); me.update(); me.shade_smooth(); ul = me.uv_layers.new(name='UVMap'); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); ul.data.foreach_set('uv', (np.array(uv) / LATI[mt])[vi].astype(np.float32).ravel())
        no = [q.vector.copy() for q in me.vertex_normals]; N = s.N.get(mt, []); N = list(N) + [None] * (len(v) - len(N)); me.normals_split_custom_set_from_vertices([tuple(G90.to_3x3() @ V(q)) if q is not None else tuple(d) for q, d in zip(N, no)]); C = np.clip(np.array(col, float), 0, 2)
        me.attributes.new('Color', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[C / 2, pelame(s, mt, len(C))].astype(np.float32).ravel()); me.color_attributes.active_color_name = 'Color'; me.materials.append(lin(mt)); o = bpy.data.objects.new(mt, me); bpy.context.collection.objects.link(o); ris.append(o)
    return ris
ANT = None; OUT, ANT = A[0], None if A[1] == '-' else A[1]; bpy.ops.wm.read_factory_settings(use_empty=True); os.makedirs(OUT, exist_ok=True); TUTTI = [v for k, v in list(globals().items()) if k in BESTIE]; scelti = [f for f in TUTTI if len(A) < 3 or f.__name__ in A[2:]]
for fn in scelti:
    oo = fai(fn); tri = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons); tot = sum(map(tri, oo)); lon = []; meta = 520 if fn.__name__ in PICCOLI else 1500
    for o in oo: # da lontano le ciocche si sfoltiscono e il corpo si semplifica
        q = o.copy(); q.data = o.data.copy(); q.name = o.name + '_l'; bpy.context.collection.objects.link(q); d = q.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, max(meta / tot, 24 / max(1, tri(o)))); q.data = bpy.data.meshes.new_from_object(q.evaluated_get(bpy.context.evaluated_depsgraph_get())); q.modifiers.clear(); lon.append(q)
    for x in bpy.data.objects: x.select_set(x in oo or x in lon)
    bpy.context.view_layer.objects.active = oo[0]
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{fn.__name__}.glb', use_selection=True, export_yup=True, export_normals=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='PLACEHOLDER'); co = np.array([v.co[:] for o in oo for v in o.data.vertices]); print('FATTO', fn.__name__, tot, '->', sum(map(tri, lon)), np.round(np.ptp(co, axis=0), 2), 'suolo', round(co[:, 2].min(), 3), flush=True)
    [bpy.data.objects.remove(q) for q in lon]
    if ANT: # due viste per animale
        sc = bpy.context.scene; h = co[:, 2].max(); L_ = max(np.ptp(co[:, 1]), h); me = bpy.data.meshes.new('t'); me.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)]); t = bpy.data.objects.new('t', me); sc.collection.objects.link(t); mt = bpy.data.materials.new('t'); mt.use_nodes = True; next(n for n in mt.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (.30, .25, .18, 1); me.materials.append(mt)
        for m in bpy.data.materials:
            for n in m.node_tree.nodes if m.node_tree else ():
                if n.type == 'MIX' and not n.label: # i colori sono dimezzati per stare in 0..1
                    n.label = 'x'; g = m.node_tree.nodes.new('ShaderNodeVectorMath'); g.operation = 'SCALE'; g.inputs[3].default_value = 2; lk = n.outputs[2].links[0]; to = lk.to_socket; m.node_tree.links.new(n.outputs[2], g.inputs[0]); m.node_tree.links.new(g.outputs[0], to)
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .68, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7; l = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); l.data.energy = 4; l.data.angle = .01; l.rotation_euler = (.85, .15, -.9); sc.collection.objects.link(l); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 60; sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.render.resolution_x, sc.render.resolution_y = 560, 460
        m_ = V(((co[:, 0].max() + co[:, 0].min()) / 2, (co[:, 1].max() + co[:, 1].min()) / 2, h * .5)); D = V((co[:, 0][co[:, 1] < co[:, 1].min() + .12 * L_].mean(), co[:, 1].min() + .07 * L_, co[:, 2][co[:, 1] < co[:, 1].min() + .12 * L_].mean()))
        for i, (p, mira) in enumerate(((m_ + V((-2.35 * L_, -.9 * L_, .45 * L_)), m_), (D + V((-.62, -.72, .16)) * L_ * 1.0, D))): cam.location = p; cam.rotation_euler = (mira - p).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{ANT}/{fn.__name__}_{i}.png'; bpy.ops.render.render(write_still=True)
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
