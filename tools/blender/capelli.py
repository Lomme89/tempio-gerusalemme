"""Capelli, barbe, sopracciglia e ciglia in strisce, per tutte le figure: capelli.py <npz> <dati> <uscita> [nomi]
npz: teste misurate da persone.py (ESPR=1). dati: <nome>.f32 (vertici della pelle come li legge il sito) e <nome>_tunica_v.msh, _mantello_v.msh (stoffe).
Uomini e ragazzo: le strisce fatte con Tuftwork su uomo_a (asset/capelli/uomo_a.npz), trapiantate su ogni testa: tutte hanno la stessa maglia.
Donne: riga in mezzo, raccolti sulla nuca sotto il velo. Bambina: raccolti in una treccia. Uscita: <nome>.pelo (lo legge pelo() in src/persone.js)."""
import sys, os, re, gzip, struct, numpy as np, bpy
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
QUI = os.path.dirname(os.path.abspath(__file__)); A, B, C = sys.argv[-4:-1] if len(sys.argv) > 4 and not os.path.isdir(sys.argv[-1]) else sys.argv[-3:]
TUTTI = 'uomo_a uomo_b uomo_c anziano donna_a donna_b donna_c bambino bambina seduto sacerdote_1 sacerdote_2 macinatrice tessitrice vasaio mercante pastore guardia'.split()
NOMI = sys.argv[-1].split(',') if sys.argv[-1].split(',')[0] in TUTTI else TUTTI
BARBA = {m[0]: float(m[1]) for m in re.findall(r"^ '(\w+)': dict\(.*?barba=(\.\d+)", open(os.path.join(QUI, 'persone.py')).read(), re.M)}
# quanto sono lunghi i capelli rispetto a uomo_a, e quanto ricadono
CHIOMA = dict(uomo_a=(1., 0), uomo_b=(.72, 0), uomo_c=(1.22, .25), anziano=(1.12, .2), bambino=(.92, 0), seduto=(.9, 0), vasaio=(.9, 0), mercante=(1.05, .2), pastore=(.95, .1), guardia=(.85, 0))
TILE = dict(tuft=(0, 0, 512, 1024), fine=(512, 0, 512, 1024), sop=(1792, 768, 256, 256), eyelashes01=(1024, 768, 256, 256), eyelashes02=(1280, 768, 256, 256), eyelashes03=(1536, 768, 256, 256)) # foglio 2048x1024, y dall'alto
def uv_(t, u, w): x, y, a, b = TILE[t] if isinstance(t, str) else (1024 + (t - 2) % 4 * 256, (2 - (t - 2) // 4) * 256, 256, 256); return (x + 2 + np.clip(u, 0, 1) * (a - 4)) / 2048, (y + 2 + np.clip(w, 0, 1) * (b - 4)) / 1024
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
un = lambda q: q / (np.linalg.norm(q, axis=-1, keepdims=True) + 1e-12)
class Testa:
    def __init__(s, n):
        z = np.load(os.path.join(A, n + '_espr.npz')); s.n = n; s.z = z; R, c, T = z['R'], z['c'], z['T']; s.R = R; s.H = lambda u: (np.asarray(u) - T) @ R + c; s.fuori = lambda u: (np.asarray(u) - c) @ R.T + T # s.H: dritta, naso verso -y
        s.v0 = s.H(z['v']); s.v = s.H(z['v'] + z['base']); s.f = [tuple(int(i) for i in q if i >= 0) for q in z['facce']]; s.te = z['testa'] > .5; s.occ = s.H(z['occhi1']); s.e = s.occ.mean(0); s.su = s.v[s.te][:, 2].max() - s.e[2]
        no = np.zeros_like(s.v); q = z['facce']; w = np.cross(s.v[q[:, 2]] - s.v[q[:, 0]], s.v[np.where(q[:, 3] >= 0, q[:, 3], q[:, 2])] - s.v[q[:, 1]])
        for k in range(4): i = q[:, k]; m = i >= 0; np.add.at(no, i[m], w[m])
        s.no = un(no); s.bv = BVHTree.FromPolygons([V(p) for p in s.v], s.f); s.veste = []
        for t in ('tunica', 'mantello'):
            p = os.path.join(B, f'{n}_{t}_v.msh')
            if os.path.exists(p): d = np.fromfile(p, 'f4'); k = int(d[0]); g = d[1:1 + k * 3].reshape(-1, 3); g = s.H(np.c_[g[:, 0], -g[:, 2], g[:, 1]]); s.veste.append((t, BVHTree.FromPolygons([V(u) for u in g], [tuple(int(i) for i in u) for u in d[1 + k * 3:].reshape(-1, 3)])))
        cr = s.v[s.te & (s.v[:, 2] > s.e[2])]; s.C = (cr.min(0) + cr.max(0)) / 2
    def dist(s, p): h = s.bv.find_nearest(V(p)); n = np.array(h[1]); return float((np.asarray(p) - np.array(h[0])) @ n), n, np.array(h[0])
class Pelo:
    def __init__(s, T): s.T = T; s.p, s.n, s.uv, s.c, s.forma, s.rad = [], [], [], [], [], []; s.cod = None
    def striscia(s, G, t, u=(0, 1), w=(0, 1), tono=1., ao=None, piatta=.5, cute=None):
        """G: righe x colonne x 3, radice alla riga 0"""
        r, c = G.shape[:2]; lu = np.gradient(G, axis=0); la = np.gradient(G, axis=1); su = un(np.cross(la, lu)); la = un(la); N = np.zeros_like(G)
        for i in range(r):
            for j in range(c): n_ = s.T.dist(G[i, j])[1] if cute is None else cute[i]; q = su[i, j] * (1 if su[i, j] @ n_ > 0 else -1); e = j / (c - 1); N[i, j] = q * piatta + la[i, j] * (e * 2 - 1) * .35 + n_
        W = np.linspace(*w, r) if len(w) == 2 else np.asarray(w); U, Z = np.meshgrid(np.linspace(*u, c), W); a, b = uv_(t, U, Z); ao = np.ones(r) if ao is None else np.asarray(ao)
        s.p.append(G.reshape(-1, 3)); s.n.append(un(N).reshape(-1, 3)); s.uv.append(np.stack([a, b], -1).reshape(-1, 2)); s.c.append(np.repeat(ao * tono, c)); s.forma.append((r, c)); s.rad.append(G[0].mean(0))
def simili(P, Q, w): # rotazione, scala e spostamento che portano P su Q
    a, b = (P * w[:, None]).sum(0) / w.sum(), (Q * w[:, None]).sum(0) / w.sum(); M = ((Q - b) * w[:, None]).T @ (P - a); U, S, Vt = np.linalg.svd(M); D = np.diag([1, 1, np.sign(np.linalg.det(U @ Vt))]); R = U @ D @ Vt; k = np.trace(np.diag(S) @ D) / (w * ((P - a) ** 2).sum(1)).sum(); return R, k, a, b
def trapianta(T, P, rg):
    """Le strisce di Tuftwork seguono la pelle su cui nascono, dalla testa di uomo_a a questa."""
    S = Testa.sorg; d = np.load(os.path.join(QUI, '..', '..', 'asset', 'capelli', 'uomo_a.npz')); fo = d['forma']; ini = np.r_[0, np.cumsum(fo.prod(1))][:-1]; pt = S.H(d['punti'].astype(float)); ix = np.flatnonzero(S.te); kd = cKDTree(S.v0[ix]); L = BARBA.get(T.n); bvS = S.bv0
    zr = np.array([pt[a:a + c, 2].mean() for a, (r, c), b in zip(ini, fo, d['barba']) if b]); za, zb = np.percentile(zr, [97, 3]); prete = T.n.startswith('sacerdote'); lc, ca = CHIOMA.get(T.n, (1., 0)); eS = S.H(S.z['occhi']).mean(0)
    for a, (r, c), rq, ba in zip(ini, fo, d['riquadro'], d['barba']):
        if (ba and not L) or (not ba and prete and pt[a:a + c, 2].mean() > eS[2] + .030): continue
        copie = [pt[a:a + r * c].reshape(r, c, 3)]
        if ba and rq > 3 and copie[0][0, :, 2].mean() > za - .016:
            for su in (.011, .021): h = bvS.find_nearest(V(copie[0][0].mean(0) + [0, .0035 * su / .011, su])); copie.append(copie[0] + np.array(h[0]) - copie[0][0].mean(0) + np.array(h[1]) * .0008)
        for G0 in copie:
            dd, k = kd.query(G0[0].mean(0), 70); w = np.exp(-(dd / .016) ** 2) + 1e-4; i = ix[k]; R, sc, p, q = simili(S.v0[i], T.v[i], w); G = (G0 - p) @ R.T * sc + q; giu = 0.
            if ba and rq > 3: giu = float(ss(za - .012, zb + .012, G0[0, :, 2].mean())); al = 1.25 + L * 48 * giu; ce = G.mean(1, keepdims=True); t = np.linspace(0, 1, r)[:, None, None]; lu = np.linalg.norm(ce[-1] - ce[0]); G = ce[:1] + (ce - ce[:1]) * al + (G - ce) * (1.15 + .5 * giu) - np.array([0, 0, 1.]) * t ** 2 * lu * al * .35 * giu
            elif not ba: ce = G.mean(1, keepdims=True); t = np.linspace(0, 1, r)[:, None, None]; lu = np.linalg.norm(ce[-1] - ce[0]); G = ce[:1] + (ce - ce[:1]) * lc + (G - ce) - np.array([0, 0, 1.]) * t ** 2 * lu * ca
            if T.n == 'bambino' and not ba:
                o = T.C; r0 = G[0].mean(0); th = .235 * ss(100, 45, abs(np.degrees(np.arctan2(r0[0] - o[0], -(r0[1] - o[1]))))) * ss(.10, .35, (r0[2] - T.e[2]) / T.su) * (r0[1] < o[1] + .02); co, si = np.cos(th), np.sin(th); D = G - o; D = np.stack([D[..., 0], D[..., 1] * co - D[..., 2] * si, D[..., 1] * si + D[..., 2] * co], -1) + o; g1 = D[0].mean(0); e1, n1, s1 = T.dist(g1); G = D + n1 * (T.dist(r0)[0] - e1)
            for i_ in range(r):
                for j in range(c):
                    e, n, _ = T.dist(G[i_, j]); h0 = bvS.find_nearest(V(G0[i_, j])); e0 = float((G0[i_, j] - np.array(h0[0])) @ np.array(h0[1])); lim = .0008 + .0035 * i_ / (r - 1) * (.3 + giu) if ba and rq > 3 else max(.0006, min(e0, .004) * .9) if not prete or ba else .0015
                    if e < lim: G[i_, j] += n * (lim - e)
                    elif prete and not ba and e > .010: G[i_, j] -= n * (e - .010)
            t = np.linspace(0, 1, r); al = np.array([min(1, max(0, T.dist(g.mean(0))[0]) / (.004 if ba else .014)) for g in G]); gira = rg.random() < .5; P.striscia(G, 'tuft' if rq < 2 else int(rq), (.99, .01) if gira else (.01, .99), (.004, .996), rg.uniform(.82, 1.16), (.58 + .42 * np.minimum(1, t * 1.6)) if ba else (.36 + .30 * np.minimum(1, t * 1.8) + .34 * al)); P.tipo.append(1 if ba else 0)
def raccolti(T, P, rg, treccia):
    """Riga in mezzo; ogni ciocca scende di lato, passa sopra l'orecchio e va alla nuca."""
    v, e, su = T.v, T.e, T.su; az = np.abs(np.degrees(np.arctan2(v[:, 0] - T.C[0], -(v[:, 1] - T.C[1])))); alto = (v[:, 2] - e[2]) / su
    LINEA = [0, 20, 38, 50, 60, 70, 80, 90, 104, 120, 140, 180], [.655, .63, .54, .38, .14, -.10, -.14, .28, .24, -.12, -.42, -.52] # attaccatura: altezza sopra gli occhi, da 0 a 1 alla sommità, girando dalla fronte alla nuca
    cala = .125 if treccia else 0.; LINEA = LINEA[0], [h - cala * float(ss(66, 48, a)) for a, h in zip(*LINEA)] # le bambine l'hanno piu' bassa
    ox = np.percentile(np.abs(v[T.te & (np.abs(az - 90) < 6) & (alto > .3)][:, 0] - T.C[0]), 97)
    nuca = v[T.te & (az > 172) & (np.abs(alto + .30) < .12)]; Bn = nuca.mean(0); Bn[0] = T.C[0]; lx = np.percentile(np.abs(v[T.te & (alto > .25) & (alto < .5)][:, 0] - T.C[0]), 99); velo = next((b for t, b in T.veste if t == 'mantello'), None); tetto = [T.C[0], T.C[1], e[2] + su * .2]
    tri = np.array([(q[0], q[i], q[i + 1]) for q in T.f for i in range(1, len(q) - 1)]); tri = tri[T.te[tri].all(1) & (alto[tri].max(1) > -.6)]; ar = np.linalg.norm(np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]]), axis=1)
    k = rg.choice(len(tri), 60000, p=ar / ar.sum()); a, b = rg.random((2, len(k))); m = a + b > 1; a[m], b[m] = 1 - a[m], 1 - b[m]; Q = v[tri[k, 0]] * (1 - a - b)[:, None] + v[tri[k, 1]] * a[:, None] + v[tri[k, 2]] * b[:, None]
    qa = np.abs(np.degrees(np.arctan2(Q[:, 0] - T.C[0], -(Q[:, 1] - T.C[1])))); qh = (Q[:, 2] - e[2]) / su; sopra = qh - np.interp(qa, *LINEA) + rg.normal(0, .028, len(Q)); rag = np.hypot(Q[:, 0] - T.C[0], Q[:, 1] - T.C[1]); ok = (sopra > 0) & ~((np.abs(Q[:, 0] - T.C[0]) > ox + .004) & (qh < .30)) & (rag > .02 + .0 * qh) | (qh > .8); Q, qa, sopra = Q[ok], qa[ok], sopra[ok]
    def semi(n, peso): # punti sparsi a distanza regolare, più fitti dove conta
        ordine = np.argsort(rg.random(len(Q)) ** (1 / np.maximum(peso, 1e-6)))[::-1]; lim = .80 * np.sqrt(ar.sum() / 2 * ok.mean() / n); out = []
        for i in ordine:
            if len(out) >= n: break
            if not out or np.min(np.linalg.norm(np.array(out) - Q[i], axis=1)) > lim / np.sqrt(max(peso[i], .3)): out.append(Q[i])
        return out
    def via(p, h, passo=.0075):
        lato = 1 if p[0] >= T.C[0] else -1; G = [np.array(p)]; N = [T.dist(p)[1]]; orec = np.array([T.C[0] + lato * lx, T.C[1] + .012, e[2] + su * .36]); q = np.array(p); d0 = None
        for _ in range(60):
            den = ss(T.C[1] - .045, T.C[1] + .03, q[1]); 
            g1 = un(orec - q); g2 = un(Bn - q); d = g1 * (1 - den) + g2 * den; n = N[-1]; d = un(d - n * (d @ n)); d = d if d0 is None else un(d0 * .45 + d * .55); d0 = d; q = q + d * passo; _, n, s = T.dist(q); q = s; G.append(q); N.append(n)
            if np.linalg.norm(q - Bn) < .020: break
        return np.array(G), np.array(N)
    def carta(p, h, larg, tile, tono, corta=1.):
        G, N = via(p, h); m = max(4, int(len(G) * corta)); G, N = G[:m], N[:m]; s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=1))]; r = 9; t = np.linspace(0, s_[-1], r); I = lambda Q: np.stack([np.interp(t, s_, Q[:, k]) for k in range(3)], 1); G, N = I(G), un(I(N)); tt = t / s_[-1]; fase = rg.random() * 6.28
        alz = h * (1 - np.exp(-t / .016)) + .0006; lu = un(np.gradient(G, axis=0)); la = un(np.cross(N, lu)); G = G + N * alz[:, None] + la * (np.sin(t / .030 + fase) * .0012 * np.minimum(1, t / .03))[:, None]; l = larg * (.55 + .45 * np.minimum(1, t / .025)) * (1 - .45 * ss(.75, 1, tt)); K = G[:, None] + la[:, None] * np.linspace(-.5, .5, 3)[None, :, None] * l[:, None, None]; K[:, 1] += N * .0009; stringi(K)
        gira = rg.random() < .5; P.striscia(K, tile, (.98, .02) if gira else (.02, .98), (w0 := .05 - .035 * rg.random() * (1 - ss(.02, .10, (p[2] - e[2]) / su - np.interp(abs(np.degrees(np.arctan2(p[0] - T.C[0], -(p[1] - T.C[1])))), *LINEA))), w0 + min(.56, s_[-1] / .26)) if corta == 1. else (.0, .99), tono, .62 + .38 * np.minimum(1, t / .03) * (.55 + .45 * min(1, h / .005)), .35); P.tipo.append(0)
    def stringi(K): # niente capelli fuori dal velo né dentro la pelle
        o = V(tetto)
        for q in K.reshape(-1, 3):
            e_, n, s = T.dist(q)
            if e_ < .0006: q += n * (.0006 - e_)
            if velo:
                d = V(q) - o; L = d.length; h = velo.ray_cast(o, d / L, L + .006)
                if h[0]: q[:] = np.array(o + d / L * max(0., h[3] - .0045))
    dav = np.exp(-(sopra / .10) ** 2) * (qa < 84)
    for h, n, l, peso in ((.0014, 420, .013, 1 + 0 * sopra), (.0036, 330, .012, 1 + dav * 1.2), (.0058, 210, .010, .5 + (qa < 110) * 1.)):
        for p in semi(n, peso): carta(p, h * rg.uniform(.8, 1.2), l * rg.uniform(.8, 1.25), 'fine', rg.uniform(.84, 1.16))
    # sotto la riga: strisce pettinate all'indietro dalla fronte alla nuca, così fra i due lati si vedono capelli e mai pelle
    for h, l, passo in ((.0008, .017, .0045), (.0017, .015, .0050), (.0025, .012, .0060)):
        for x0 in np.arange(-.036, .0361, passo):
            G, N = [], []; x0 = x0 + rg.normal(0, .0008); alt = .640 - cala - .020 * np.exp(-(x0 / .012) ** 2) + abs(rg.normal(0, .030))
            for f in np.radians(np.arange(20, 186, 2.)):
                d = np.array([0, -np.cos(f), np.sin(f)]); hh = T.bv.ray_cast(V(T.C + [x0 * (1 - .5 * ss(2.2, 3.2, f)), 0, 0] + d * .25), V(-d), .30)
                if not hh[0] or (not G and (hh[0][2] - e[2]) / su < alt): continue
                G.append(np.array(hh[0])); N.append(np.array(hh[1]))
            G, N = np.array(G), np.array(N); s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=1))]; t = np.linspace(0, s_[-1], 14); I = lambda Z: np.stack([np.interp(t, s_, Z[:, k]) for k in range(3)], 1); G, N = I(G), un(I(N)); la = un(np.cross(N, np.gradient(G, axis=0)))
            K = G[:, None] + N[:, None] * (.0006 + h * np.minimum(1, t / .012))[:, None, None] + la[:, None] * np.linspace(-.5, .5, 3)[None, :, None] * l * (.7 + .3 * np.minimum(1, t / .02))[:, None, None]; stringi(K); P.striscia(K, 'fine', (.02, .98), (.045, .60), rg.uniform(.80, 1.06), .60 + .30 * np.minimum(1, t / .03), .35); P.tipo.append(0)
    for lato in (-1, 1): # la riga: radici fitte sui due lati
        for an in np.linspace(0, 1, 64):
            for h, l in ((.0012, .012), (.0034, .011)):
                f = np.radians(np.interp(an, [0, 1], [2, 118]) + rg.normal(0, .8)); d = np.array([lato * rg.uniform(.004, .030), -np.cos(f), np.sin(f)]); hh = T.bv.ray_cast(V(T.C + d * .25), V(-d), .30)
                if not hh[0]: continue
                q = np.array(hh[0]); a_ = abs(np.degrees(np.arctan2(q[0] - T.C[0], -(q[1] - T.C[1]))))
                if (q[2] - e[2]) / su < .575 - cala + rg.normal(0, .012) and q[1] < T.C[1]: continue
                carta(q, h, l * rg.uniform(.8, 1.2), 'fine', rg.uniform(.84, 1.14))
    for p in semi(300, dav + 1e-4): carta(p, rg.uniform(.001, .003), .0055, 'fine', rg.uniform(.9, 1.1), rg.uniform(.16, .30)) # peluria corta all'attaccatura
    if not treccia: # crocchia piatta sulla nuca
        n = T.dist(Bn)[1]; c = Bn + n * .010; x = np.array([1., 0, 0]); y = un(np.cross(n, x))
        for k in range(70):
            a0 = rg.random() * 6.28; rr = rg.uniform(.006, .021); an = a0 + np.linspace(0, 2.2, 9); q = c + (np.cos(an)[:, None] * x + np.sin(an)[:, None] * y) * rr + n * (np.sqrt(max(0, 1 - (rr / .025) ** 2)) * .013); la = un(q - c); K = q[:, None] + la[:, None] * np.linspace(-.5, .5, 3)[None, :, None] * .010; stringi(K); P.striscia(K, 'fine', (.02, .98), (.1, .5), rg.uniform(.8, 1.1), None, .5, [un(u - c + n * .01) for u in q]); P.tipo.append(0)
        return
    # treccia di tre ciocche lungo la schiena, appoggiata sulla tunica
    giu = -T.R[2] if False else un(np.array(T.H([[0, 0, 0]])[0]) - np.array(T.H([[0, 0, 1]])[0])); n0 = T.dist(Bn)[1]; dietro = un(np.array(T.H([[0, 1, 0]])[0]) - np.array(T.H([[0, 0, 0]])[0])); lung = .25; M = 54; s_ = np.linspace(0, lung, M); asse = []; tun = [b for t, b in T.veste] + [T.bv]
    for s in s_:
        q = Bn + giu * s; ys = [h[0] for b in tun for h in [b.ray_cast(V(q + dietro * .25), V(-dietro), .40)] if h[0]]; y = max([(np.array(h) - q) @ dietro for h in ys] or [0]); asse.append(y)
    asse = np.array(asse); 
    for i in range(1, M): asse[i] = max(asse[i], asse[i - 1] - .0022)
    for _ in range(6): asse[1:-1] = np.maximum(asse[1:-1], (asse[:-2] + asse[2:]) / 2)
    st = 1 - .35 * s_ / lung; ce = Bn + giu * s_[:, None] + dietro * (asse + .0125 * st)[:, None]; tg = un(np.gradient(ce, axis=0)); x = un(np.cross(tg, dietro)); y = np.cross(x, tg); y = y * np.sign((y @ dietro))[:, None]; om = 2 * np.pi / .046
    for k in range(3):
        f = s_ * om + k * 2 * np.pi / 3; q = ce + x * (np.sin(f) * .0115 * st)[:, None] + y * (np.sin(2 * f) * .0058 * st)[:, None]; t = un(np.gradient(q, axis=0)); u = un(np.cross(t, y)); w = np.cross(u, t)
        for j in range(5):
            a = j / 5 * 2 * np.pi; raggio = .0082 * st; n = np.cos(a) * u + np.sin(a) * w; l = un(np.cross(n, t)); K = q[:, None] + n[:, None] * raggio[:, None, None] + l[:, None] * np.linspace(-.5, .5, 3)[None, :, None] * (raggio * 1.7)[:, None, None]; K[:, 1] += n * .0012
            P.striscia(K, 'fine', (.02, .98), .12 + .38 * np.abs((np.linspace(0, 2.6, M) + j * .37) % 2 - 1), rg.uniform(.85, 1.12), .55 + .45 * np.clip((n @ dietro if n.ndim == 1 else (n * dietro).sum(1)) * .8 + .4, 0, 1), .6, list(n)); P.tipo.append(0)
    c = ce[-1]
    for k in range(5): # legaccio di lana
        a = k / 5 * 2 * np.pi; an = a + np.linspace(0, 1.4, 5); q = c + (np.cos(an)[:, None] * x[-1] * 1.1 + np.sin(an)[:, None] * y[-1]) * .0085; n = un(q - c); K = q[:, None] + tg[-1] * np.linspace(-.004, .004, 2)[None, :, None]; P.striscia(K, 'fine', (.3, .7), (.2, .3), 1.6, None, .5, list(n)); P.tipo.append(0)
    for k in range(16):
        d = un(tg[-1] + x[-1] * rg.normal(0, .16) + y[-1] * rg.normal(.05, .10)); t = np.linspace(0, .05, 5); n = un(y[-1] + x[-1] * rg.normal(0, .5)); q = c + n * .004 + d * t[:, None]; l = un(np.cross(n, d)); K = q[:, None] + l * np.linspace(-.5, .5, 2)[None, :, None] * .011; P.striscia(K, 'fine', (.02, .98), (.45, 1.), rg.uniform(.9, 1.1), None, .5, [n] * 5); P.tipo.append(0)
def attaccatura(T, P, rg, n):
    """Peli corti e sottili lungo il bordo dei capelli sulla fronte e alle tempie: fitti alla radice delle ciocche, radi verso la pelle nuda."""
    G = [(q.reshape(f[0], f[1], 3).mean(1)) for q, f, t in zip(P.p, P.forma, P.tipo) if t == 0]; ra = np.array([q[0] for q in G]); di = np.array([un(q[min(2, len(q) - 1)] - q[0]) for q in G]); e, su = T.e, T.su
    giro = lambda q: np.degrees(np.arctan2(q[:, 0] - T.C[0], -(q[:, 1] - T.C[1])))
    az = giro(ra); ok = (np.abs(az) < 84) & (ra[:, 2] > e[2] + su * .10); ra, di, az = ra[ok], di[ok], az[ok]; c = np.arange(-78, 79, 6.); li = np.array([np.percentile(ra[np.abs(az - k) < 7][:, 2], 6) if (np.abs(az - k) < 7).sum() > 3 else np.nan for k in c]); b = ~np.isnan(li); li = np.interp(c, c[b], li[b]); li = np.convolve(np.pad(li, 1, 'edge'), [.25, .5, .25], 'valid'); kd = cKDTree(ra)
    T.riga = c, li; fatti = 0
    for _ in range(n * 12):
        if fatti >= n: break
        a = rg.uniform(-74, 74); z = np.interp(a, c, li); s = rg.exponential(.0030) * (1 if rg.random() < .72 else -1.3); f = np.radians(a); o = np.array([T.C[0], T.C[1], z - s]); d = np.array([np.sin(f), -np.cos(f), 0]); h = T.bv.ray_cast(V(o + d * .25), V(-d), .30)
        if not h[0] or s > .0085: continue
        q = np.array(h[0]); m = np.array(h[1]); dd, k = kd.query(q, 6)
        if dd[0] > .022: continue
        v = (di[k] * np.exp(-dd / .006)[:, None]).sum(0); v = un(v + np.array([0, 0, 1.0]) * ss(-.002, .005, s)); v = un(v - m * (v @ m)); l = np.cross(m, v); v = un(v + l * rg.normal(0, .30)); lung = rg.uniform(.009, .020) * (1 - .5 * np.clip(s / .0085, 0, 1)); K = []; N = []; la = rg.uniform(.0010, .0019) * (1 - .35 * np.clip(s / .0085, 0, 1)); piega = rg.normal(0, .25)
        for i in range(5):
            _, m, t = T.dist(q); w = un(np.cross(m, v)); K.append(t + m * (.0005 + .0016 * i / 4) + w * np.array([[-.5], [.5]]) * la * (1, 1, .85, .6, .12)[i]); N.append(m); q = t + v * lung / 4; v = un(v - m * (v @ m) + w * piega * .25)
        u = rg.uniform(.05, .85); P.striscia(np.array(K), 'fine', (u, u + .07), (.10, .45), rg.uniform(.86, 1.10), None, .2, N); P.tipo.append(3); fatti += 1
# frangia dei più giovani: ciocche, lunghezza minima e massima, apertura in gradi, divisa sulla riga
FRANGIA = dict(bambino=(95, .022, .037, 42, 0), uomo_b=(85, .013, .023, 40, 0), guardia=(85, .014, .025, 40, 0), bambina=(64, .020, .036, 46, 1), donna_a=(34, .016, .030, 50, 1), tessitrice=(30, .015, .028, 50, 1))
def frangia(T, P, rg, n, l0, l1, ap, divisa):
    """Ciocche corte e irregolari che scendono sulla fronte, appoggiate alla pelle e ferme ben sopra le sopracciglia."""
    c, li = T.riga; sotto = T.e[2] + T.su * .27
    for k in range(n):
        a = (k + rg.random()) / n * 2 * ap - ap; z = np.interp(a, c, li) + rg.uniform(.001, .009); f = np.radians(a); d = np.array([np.sin(f), -np.cos(f), 0]); h = T.bv.ray_cast(V(np.array([T.C[0], T.C[1], z]) + d * .25), V(-d), .30)
        if not h[0]: continue
        q = np.array(h[0]); m = np.array(h[1]); lato = np.sign(a) * (.75 + .5 * rg.random()) if divisa else .42; v = np.array([lato + rg.normal(0, .16), 0, -1.]); v = un(v - m * (v @ m)); L = rg.uniform(l0, l1) * (1 - .25 * (abs(a) / ap) ** 2 if not divisa else .65 + .5 * abs(a) / ap); alza = rg.uniform(.0016, .0042); larg = rg.uniform(.0035, .0075); K = []; N = []; piega = rg.normal(0, .5); R = 8
        for i in range(R):
            t = i / (R - 1); _, m, x = T.dist(q); w = un(np.cross(m, v)); K.append(x + m * (.0009 + alza * np.sin(np.pi * min(1, .15 + t * .75))) + w * np.linspace(-.5, .5, 3)[:, None] * larg * (1 - .55 * t ** 2) + m * np.array([0, .0007, 0])[:, None]); N.append(m); q = x + v * L / (R - 1)
            if q[2] < sotto: q[2] = sotto + (x[2] - sotto) * .5
            v = un(v - m * (v @ m) + w * piega * .12)
        u = rg.uniform(.02, .66); P.striscia(np.array(K), 'fine', (u, u + .32), np.linspace(.05, .92, R) ** 1.0, rg.uniform(.84, 1.14), .7 + .3 * np.linspace(0, 1, R), .35, N); P.tipo.append(3)
def viso(T, P, rg):
    """Sopracciglia a peli, lungo l'arco vero del modello; ciglia superiori rifatte sugli occhi corretti."""
    sp = T.H(T.z['sop']); donna = T.n in DONNE
    for l in (-1, 1) if T.n not in ('bambino', 'bambina', 'donna_a', 'macinatrice', 'tessitrice') else (): # a loro basta il sopracciglio dipinto sulla pelle
        q = sp[(sp[:, 0] - T.e[0]) * l > .002]; x = np.abs(q[:, 0] - T.e[0]); a, b = np.percentile(x, [4, 97]); n = 95 if donna else 125
        for k in range(n):
            u = rg.random() ** .9 * (.70 if donna or T.n in PICCOLI else .84); xx = a + (b - a) * u; m = np.abs(x - xx) < .0045; 
            if m.sum() < 2: continue
            z0, z1 = np.percentile(q[m][:, 2], [22, 78]); al = (z1 - z0) * (1 - .72 * ss(.50, .95, u)) * (.55 if donna else .8); mz = (z0 + z1) / 2; w = rg.random(); p = np.array([T.e[0] + l * xx, 0, mz + (w - .5) * al]); h = T.bv.ray_cast(V((p[0], T.e[1] - .12, p[2])), V((0, 1, 0)))
            if not h[0]: continue
            p = np.array(h[0]); nn = np.array(h[1]); an = np.radians(np.interp(u, [0, .15, .5, 1], [78, 52, 22, -14]) + rg.normal(0, 8) - (w - .5) * 26); d = np.array([l * np.cos(an), 0, np.sin(an)]); d = un(d - nn * (d @ nn)); L = rg.uniform(.006, .0095) * (1 - .35 * ss(.6, .95, u)) * (.85 if donna else 1) * (.75 if T.n in PICCOLI else 1); la = un(np.cross(nn, d)); t = np.linspace(0, 1, 3)[:, None]; G = np.array([(lambda y: y[2] + y[1] * (.0009 + .0008 * np.sin(j * 2.4)))(T.dist(p + d * L * j)) for j in (0, .5, 1)]); K = G[:, None] + la * np.linspace(-.5, .5, 2)[None, :, None] * .0034; P.striscia(K, 'sop', (.02, .98), (0, 1), rg.uniform(.8, 1.1), None, .2, [nn] * 3); P.tipo.append(2)
    c, cf, cu = T.H(T.z['ciglia']), T.z['ciglia_f'], T.z['ciglia_u']; t = str(T.z['ciglia_n']); iso = list(range(len(c)))
    def rr(a):
        while iso[a] != a: a = iso[a]
        return a
    for q in cf:
        for i in q[1:]:
            if i >= 0: iso[rr(i)] = rr(q[0])
    gr = np.array([rr(i) for i in range(len(c))]); vs, ns, uvs, fs = [], [], [], []
    for g in np.unique(gr):
        m = gr == g; o = T.occ[(T.occ[:, 0] - T.e[0]) * (c[m][:, 0].mean() - T.e[0]) > 0].mean(0)
        if c[m][:, 2].mean() < o[2]: continue # quelle di sotto facevano una riga di trucco
        for q, uq in zip(cf, cu):
            if gr[q[0]] != g: continue
            k = [i for i in range(4) if q[i] >= 0]; b0 = len(vs)
            for i in k: vs.append(c[q[i]]); ns.append(un(c[q[i]] - o)); uvs.append(uv_(t, uq[i][0], 1 - uq[i][1]))
            fs += [(b0, b0 + k[i], b0 + k[i + 1]) for i in range(1, len(k) - 1)]
    P.cod = (np.array(vs), np.array(ns), np.array(uvs), np.array(fs))
DONNE = {'donna_a', 'donna_b', 'donna_c', 'bambina', 'macinatrice', 'tessitrice'}; PICCOLI = {'bambino', 'bambina'}
def fai(n):
    T = Testa(n); rg = np.random.default_rng(sum(map(ord, n))); P = Pelo(T); P.tipo = []
    raccolti(T, P, rg, n == 'bambina') if n in DONNE else trapianta(T, P, rg)
    if not n.startswith('sacerdote'): attaccatura(T, P, rg, 620)
    if n in FRANGIA: frangia(T, P, rg, *FRANGIA[n])
    viso(T, P, rg); tp = np.array(P.tipo); ra = np.array(P.rad); p = np.concatenate(P.p + [P.cod[0]]); no = np.concatenate(P.n + [P.cod[1]]); uv = np.concatenate(P.uv + [P.cod[2]]); c = np.concatenate(P.c + [np.full(len(P.cod[0]), .5)]); ns = sum(len(q) for q in P.p)
    # ombra dei peli sulla pelle, dove nascono
    def ombra(t, r1, r0, forza):
        q = ra[tp == t]
        if not len(q): return np.zeros(len(T.v))
        d, _ = cKDTree(q).query(T.v, 3); return forza * ss(r1, r0, d.mean(1)) * T.te
    cuf = np.maximum(ombra(0, .012, .004, .92), ombra(1, .010, .003, .50)); ed = T.z['facce']; ed = np.concatenate([ed[ed[:, 3] >= 0][:, [i, (i + 1) % 4]] for i in range(4)]); 
    for _ in range(2): s = np.zeros(len(cuf)); k = np.zeros(len(cuf)); np.add.at(s, ed[:, 0], cuf[ed[:, 1]]); np.add.at(s, ed[:, 1], cuf[ed[:, 0]]); np.add.at(k, ed[:, 0], 1); np.add.at(k, ed[:, 1], 1); cuf = .5 * cuf + .5 * s / np.maximum(k, 1)
    gira = lambda q: np.c_[q[:, 0], q[:, 2], -q[:, 1]]; g = np.fromfile(os.path.join(B, n + '.f32'), 'f4').reshape(-1, 4); cg = cuf[cKDTree(gira(T.z['v'])).query(g[:, :3])[1]] * (g[:, 3] > .1)
    p = gira(T.fuori(p)); no = gira(no @ T.R.T); mi = p.min(0); sc = (p.max(0) - mi).max(); pq = np.round((p - mi) / sc * 65535).astype('<u2'); fo = np.array(P.forma, 'u1'); cod = P.cod[3] + ns; tin = T.z['tinta']; tin = tin * (1 - .42 * ss(.12, .40, tin.mean())) # i grigi, non bianchi
    # ogni componente a parte, come differenza dal vertice prima e coi byte alti separati dai bassi: gzip lo riduce a meno di meta'
    piani = lambda q, t: b''.join(np.diff(c.astype(np.int64), prepend=0).astype(t).view('u1').reshape(len(c), -1).T.tobytes() for c in q.reshape(len(q), -1).T)
    dati = struct.pack('<4I7f', len(p), len(fo), cod.size, len(g), *mi, sc, *tin) + piani(pq, '<u2') + piani(np.round(no * 127).astype('i1'), 'u1') + piani(np.round(np.clip(uv, 0, 1) * 65535), '<u2') + piani(np.round(np.clip(c / 1.6, 0, 1) * 255), 'u1') + fo.tobytes() + piani(cod.reshape(-1), '<u2') + np.round(cg * 255).astype('u1').tobytes(); dati = gzip.compress(dati, 9, mtime=0)
    open(os.path.join(C, n + '.pelo'), 'wb').write(dati); print('PELO', n, 'strisce', len(fo), 'triangoli', int(((fo[:, 0].astype(int) - 1) * (fo[:, 1] - 1) * 2).sum() + len(cod)), 'KB', len(dati) // 1024, flush=True)
S = Testa('uomo_a'); S.bv0 = BVHTree.FromPolygons([V(p) for p in S.v0], S.f); Testa.sorg = S
for n in NOMI: fai(n)
