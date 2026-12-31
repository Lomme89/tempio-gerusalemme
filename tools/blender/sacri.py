"""Arredi del tempio, ricalcati dalle tavole 09-13. Misure in CUBITI (il gruppo del tempio è scalato in tre.js), z in alto, fronte verso -y.
blender -b --factory-startup --python sacri.py -- <uscita> <anteprima.png|-> [nomi]"""
import os, sys; QUI = os.path.dirname(os.path.abspath(__file__)); RIF = os.path.join(QUI, '../../riferimenti'); T_ = open(os.path.join(QUI, 'arredi.py'), encoding='utf8').read()
exec(T_.split('# ---- vasi')[0].replace('V((.13, .27, .95))', 'V((.02, 1, .03))')); sys.path.insert(0, QUI); import ricalco as R
C = .445
def scatola(s, mat, x0, x1, y0, y1, z0, z1, bev=.03, sud=0, col=(1, 1, 1), T=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for q in bm.verts: q.co = V(((x0 + x1) / 2 + q.co.x * (x1 - x0), (y0 + y1) / 2 + q.co.y * (y1 - y0), (z0 + z1) / 2 + q.co.z * (z1 - z0)))
    if sud:
        for ax, a, b in ((0, x0, x1), (1, y0, y1), (2, z0, z1)):
            for i in range(1, max(1, round((b - a) / sud))): no = V((0, 0, 0)); no[ax] = 1; co = V((0, 0, 0)); co[ax] = a + (b - a) * i / max(1, round((b - a) / sud)); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no)
    if bev:
        ed = [e for e in bm.edges if len(e.link_faces) == 2 and e.link_faces[0].normal.dot(e.link_faces[1].normal) < .5]; bm.normal_update(); ed = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 1]; bmesh.ops.bevel(bm, geom=ed, offset=bev, segments=1, affect='EDGES')
    return bmcubo(s, mat, bm, col, T)
def bmcubo(s, mat, bm, col=(1, 1, 1), T=None): # proiezione a cubo, vertici separati per faccia dominante
    bm.normal_update(); vv, uv, ff, ix = [], [], [], {}
    for f in bm.faces:
        ax = max(range(3), key=lambda i: abs(f.normal[i])); g = []
        for q in f.verts:
            k = (q.index if q.index >= 0 else id(q), id(q), ax, f.normal[ax] > 0)
            if k not in ix: ix[k] = len(vv); vv.append(q.co.copy()); p = q.co; uv.append([(p.y, p.z), (p.x, p.z), (p.x, p.y)][ax])
            g.append(ix[k])
        ff.append(tuple(g))
    bm.free(); return s.add(mat, vv, ff, uv, col, T)
def borchia(s, mat, p, no, r, col=(1, 1, 1), T=None, n=7, sch=.6):
    K = M.Translation(V(p)) @ V((0, 0, 1)).rotation_difference(V(no)).to_matrix().to_4x4(); s.tornio(mat, [(r * 1.08, 0), (r * .8, r * sch * .62), (r * .1, r * sch)], n, col, T @ K if T else K, 0)
def gira(k): return M.Rotation(k * math.pi / 2, 4, 'Z')

def pannello(file, W, H, alto, passo=2, triangoli=9000):
    """Bassorilievo ricalcato dalla tavola: l'altezza viene da pannello.py."""
    h = np.load(os.path.join(QUI, file))[::passo, ::passo] * alto
    n, w = h.shape; me = bpy.data.meshes.new('p'); X, Z = np.meshgrid(np.linspace(-W / 2, W / 2, w), np.linspace(H, 0, n)); co = np.stack([X, -h, Z], -1).reshape(-1, 3); i = np.arange((n - 1) * w).reshape(n - 1, w)[:, :-1].ravel(); me.from_pydata(co.tolist(), [], np.stack([i, i + w, i + w + 1, i + 1], -1).tolist()); o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o)
    q = o.modifiers.new('d', 'DECIMATE'); q.ratio = min(1, triangoli / (2 * len(me.polygons))); dg = bpy.context.evaluated_depsgraph_get(); e = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); vv = [v.co.copy() for v in e.vertices]
    return vv, [tuple(p.vertices) for p in e.polygons], [(v.x, v.z) for v in vv], lambda p: (.62 + .62 * min(1, -p.y / alto),) * 3

def carrello(s): # 4 x 4 x 3 cubiti, ruote 1,5, bacino 4 (1Re 7:27-38); tavola chatgpt 09
    q = 1 / 127.5; patina = lambda p: tuple(c * (.92 + .22 * rum(p, 2.1)) for c in (1, 1, 1)); pan = pannello('pannello.npy', 3.42, 1.62, .085)
    for k in range(4):
        G = gira(k); s.add('rame', *pan, M.Translation((0, 0, 0)) @ G @ M.Translation((0, -1.78, 1.27)))
        for a, b in ((1.13, 1.30), (2.86, 3.0)): scatola(s, 'rame', -1.75, 1.75, -1.93, -1.74, a, b, .025, 0, patina, G) # cornici sopra e sotto
        for x in (-1.75, 1.62): scatola(s, 'rame', x, x + .13, -1.88, -1.72, 1.25, 2.9, .02, 0, patina, G)
        scatola(s, 'rame', -2.0, -1.7, -2.0, -1.7, .92, 3.0, .03, 0, patina, G); scatola(s, 'rame', -2.03, -1.67, -2.03, -1.67, 2.98, 3.10, .035, 0, patina, G) # montanti e capitelli
        for z in (1.12, 1.55, 2.05, 2.55, 2.84):
            for p, no in (((-1.85, -2.0, z), (0, -1, 0)), ((-2.0, -1.85, z), (-1, 0, 0))): borchia(s, 'rame', p, no, .058, (1.12,) * 3, G, 8, .7)
    scatola(s, 'rame', -1.9, 1.9, -1.9, 1.9, 2.9, 3.03, .02, 0, patina); scatola(s, 'rame', -1.8, 1.8, -1.8, 1.8, 1.10, 1.2, .02)
    for x in (-1.5, 1.5): # assi e ruote: mozzo, otto raggi, cerchio
        s.tubo('rame', [(x, -2.32, .75), (x, 2.32, .75)], .085, 10)
        for yy in (-1.6, 1.6): scatola(s, 'rame', x - .16, x + .16, yy - .12, yy + .12, .62, 1.16, .03) # sostegni degli assi
        for sg in (-1, 1):
            K = M.Translation((x, sg * 2.17, .75)) @ M.Rotation(math.pi / 2 * sg, 4, 'X'); cer = [(.60, -.085), (.60, .085), (.625, .10), (.735, .10), (.75, .085), (.75, -.085), (.735, -.10), (.625, -.10), (.60, -.085)]; s.tornio('rame', cer, 44, patina, K, 0)
            for j in range(8): a = TAU * j / 8 + .2; s.tubo('rame', [(.13 * math.cos(a), .13 * math.sin(a), 0), (.61 * math.cos(a), .61 * math.sin(a), 0)], [.055, .045], 7, (1, 1, 1), K)
            s.tornio('rame', [(.001, -.16), (.17, -.16), (.19, -.12), (.19, .10), (.165, .14), (.13, .15), (.125, .17), (.09, .23), (.001, .26)], 20, (1.1,) * 3, K, 0)
    B = [(214, 206), (222, 212), (222, 200), (214, 194), (212, 190), (228, 172), (244, 150), (251, 125), (245, 102), (236, 86), (240, 74), (254, 64), (262, 57), (262, 51)]; P = [(r * q * .985, 3 + (212 - y) * q) for r, y in B]; ro, zo = P[-1]
    s.tornio('rame', P[:4] + catena(P[4:], 4) + [(ro - .05, zo), (ro - .12, zo - .10)] + [(r - .06, z) for r, z in catena(P[5:11], 3)[::-1]] + [(.001, 3.16)], 72, patina, None, .002)

def fiore(s, mat, K, r, n=8, col=(1, 1, 1), alto=.35): # rosetta sbalzata
    v, f = [(0, 0, r * alto * .55)], []
    for i in range(n):
        for a, d, z in ((-.40, .55, .30), (0, .62, .62), (.40, .55, .30), (-.30, .95, .18), (.30, .95, .18), (0, 1.06, .10)): t = TAU * (i + a) / n; v.append((r * d * math.cos(t), r * d * math.sin(t), r * alto * z))
        k = 1 + i * 6; f += [(0, k, k + 1), (0, k + 1, k + 2), (k, k + 3, k + 5, k + 1), (k + 1, k + 5, k + 4, k + 2)]
    s.add(mat, v, f, [(p[0], p[1]) for p in v], col, K); borchia(s, mat, K @ V((0, 0, r * alto * .4)), (K.to_3x3() @ V((0, 0, 1))), r * .30, col, None, 7, .9)
def calice(s, K, r, h, n=6): # calice di mandorlo: petali che si aprono
    for i in range(n):
        a = TAU * i / n; pt = []; L = 5
        for j in range(L + 1):
            t = j / L; w = .62 * math.sin(math.pi * min(1, .18 + t * .82) ** 1.0) * r * (1 if t < 1 else .02); rr = r * (.42 + .30 * t + .55 * t ** 3); z = h * (t - .10 * t ** 4)
            for b in (-1, 0, 1): pt.append(V(((rr + (.05 * r if b == 0 else 0)) * math.cos(a) - b * w * math.sin(a), (rr + (.05 * r if b == 0 else 0)) * math.sin(a) + b * w * math.cos(a), z)))
        s.add('oro', pt, [(j * 3 + b, j * 3 + b + 1, j * 3 + b + 4, j * 3 + b + 3) for j in range(L) for b in (0, 1)], [(p.x, p.z) for p in pt], (1.05,) * 3, K)
def candelabro(s): # Eso 25:31-37; tavola gemini 11 (1 px = q cubiti)
    q = 3.68 / 600; martello = lambda p: tuple(.95 + .3 * rum(p, 5.) for _ in range(3)); X = lambda x: (x - 208) * q; Z = lambda y: (768 - y) * q
    asta = [(.1, 768), (94, 768), (97, 763), (96, 755), (90, 745), (74, 728), (52, 702), (36, 676), (25, 652), (18, 636), (15, 632), (21, 629), (22, 625), (15, 620), (12, 612), (10, 580), (9.5, 566), (15, 563), (17, 558), (10, 552), (8.5, 540), (8, 300), (8, 214)]
    s.tornio('oro', [(r * q, Z(y)) for r, y in asta], 32, martello, None, .006)
    def pomo(p, r): s.palla('oro', p, r, (1.06,) * 3, 14, .9)
    for y in (497, 437, 376, 316, 257): pomo((0, 0, Z(y)), 15.5 * q)
    def verso(p, d): return M.Translation(V(p)) @ V((0, 0, 1)).rotation_difference(V(d).normalized()).to_matrix().to_4x4()
    def lume(x):
        z = Z(216)
        for i in range(8): a = TAU * i / 8; s.palla('oro', (x + 10.5 * q * math.cos(a), 10.5 * q * math.sin(a), z), 4.6 * q, (1.05,) * 3, 7)
        s.tornio('oro', [(8 * q, Z(214)), (10 * q, Z(204)), (14 * q, Z(192)), (17 * q, Z(186)), (.001, Z(185))], 16, martello, M.Translation((x, 0, 0)), 0); calice(s, M.Translation((x, 0, Z(214))), 17 * q, 30 * q, 8)
        n = 28; v, f = [], [] # coppa a beccuccio, col lucignolo sul davanti
        for r, y, bec in ((.1, 185, 0), (9, 184, 0), (16, 179, .15), (20, 172, .6), (21.5, 167, 1), (19.5, 167.4, 1), (17, 172, .5), (.1, 174, 0)):
            for j in range(n): a = TAU * j / n; k = r * (1 + bec * .62 * max(0, math.cos(a + math.pi / 2)) ** 7); v.append((x + k * q * math.cos(a), k * q * math.sin(a), Z(y - bec * 1.5 * max(0, math.cos(a + math.pi / 2)) ** 7)))
        for i in range(7): f += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
        s.add('oro', v, f, [(p[0] - x, p[1] + p[2]) for p in v], martello); s.tubo('buio', [(x, -13 * q, Z(172)), (x, -27 * q, Z(167)), (x, -30 * q, Z(160))], [2.4 * q, 2.4 * q, 1.4 * q], 6, (.1, .08, .07))
    lume(0)
    for dx, y0, nodi in ((55.5, 322, (.24, .56, .86)), (111, 386, (.22, .50, .80)), (166, 456, (.20, .47, .76))):
        for sg in (-1, 1):
            P = [(sg * dx * math.sin(a), y0 - dx * (1 - math.cos(a))) for a in np.linspace(0, math.pi / 2, 15)]; P += [(sg * dx, y) for y in np.linspace(P[-1][1], 216, 5)[1:]] if P[-1][1] > 222 else []; pt = [V((x * q, 0, Z(y))) for x, y in P]; s.tubo('oro', pt, 7.6 * q, 10, martello)
            L = [0]; [L.append(L[-1] + (b - a).length) for a, b in zip(pt, pt[1:])]
            for t in nodi: # tre calici per braccio, ciascuno con pomo e fiore
                l = t * L[-1]; i = next(i for i in range(1, len(L)) if L[i] >= l); p = pt[i - 1].lerp(pt[i], (l - L[i - 1]) / (L[i] - L[i - 1])); d = pt[i] - pt[i - 1]; pomo(p, 11.5 * q); calice(s, verso(p + d.normalized() * 5 * q, d), 13 * q, 17 * q, 6)
            lume(sg * dx * q)

def tavola(s): # 2 x 1 x 1,5 cubiti (Eso 25:23), due pile di sei pani (Le 24:5, 6); tavola chatgpt 13
    vec = lambda p: tuple(.86 + .4 * rum(p, 4.) for _ in range(3))
    scatola(s, 'oro', -1, 1, -.5, .5, 1.27, 1.47, .012, .25, vec); scatola(s, 'oro', -.93, .93, -.43, .43, 1.16, 1.28, .01, 0, vec)
    for y in (-.485, .485): scatola(s, 'oro', -1.02, 1.02, y - .035, y + .035, 1.46, 1.505, .012, 0, (1.1,) * 3); scatola(s, 'oro', -1.015, 1.015, y - .03, y + .03, 1.25, 1.28, .01, 0, (1.1,) * 3)
    for x in (-.985, .985): scatola(s, 'oro', x - .035, x + .035, -.5, .5, 1.46, 1.505, .012, 0, (1.1,) * 3); scatola(s, 'oro', x - .03, x + .03, -.5, .5, 1.25, 1.28, .01, 0, (1.1,) * 3)
    for k, L, D in ((0, 2, .5), (1, 1, 1.), (2, 2, .5), (3, 1, 1.)):
        n = 14 if L == 2 else 7; G = gira(k)
        for i in range(n):
            x = (i + .5) / n * L - L / 2; K = G @ M.Translation((x, -D, 1.367)) @ M.Rotation(math.pi / 2, 4, 'X'); fiore(s, 'oro', K, .056 if i % 2 else .052, 8 if i % 2 else 12, (1.12,) * 3)
            if i < n - 1: borchia(s, 'oro', G @ V((x + L / n / 2, -D, 1.367)), G.to_3x3() @ V((0, -1, 0)), .015, (1.1,) * 3, None, 5)
    for a in (-1, 1):
        for b in (-1, 1):
            K = M.Translation((a * .84, b * .36, 0)); scatola(s, 'oro', -.115, .115, -.115, .115, 1.04, 1.17, .015, 0, vec, K); scatola(s, 'oro', -.098, .098, -.098, .098, .0, .17, .016, 0, lambda p: (.8, .78, .74), K); z0, z1 = .17, 1.04; r0, r1 = .080, .102
            for k in range(4): # gambe rastremate con tre scanalature
                G = K @ gira(k); u = [-1, -.72, -.60, -.42, -.30, -.12, .0, .12, .30, .42, .60, .72, 1]; pr = [0, 0, 1, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0]; u = [-1, -.74, -.62, -.38, -.26, -.13, .13, .26, .38, .62, .74, 1]; pr = [0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0]; v, f = [], []
                for z, ap in ((z0, 0), (z0 + .08, 0), (z0 + .11, 1), (z1 - .11, 1), (z1 - .08, 0), (z1, 0)):
                    r = r0 + (r1 - r0) * (z - z0) / (z1 - z0); v += [(a_ * r, -r + (.018 if d and ap else 0), z) for a_, d in zip(u, pr)]
                m = len(u); f = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(5) for j in range(m - 1)]; s.add('oro', v, f, [(p[0], p[2]) for p in v], lambda p: (.62, .58, .52) if False else vec(p), G)
    for x in (-.47, .47):
        for i in range(6):
            n, sem, z0 = 26, i * 3.1 + x * 9, 1.475 + i * .118; rot = u_(0, 6); v, f, uv = [], [], []; H = .058
            for r, h in ((.0, -1), (.30, -1), (.365, -.75), (.40, -.15), (.392, .4), (.35, .78), (.26, .92), (.13, .95), (.0, .9)):
                for j in range(n): a = TAU * j / n; k = r * (1 + .05 * rum((math.cos(a), math.sin(a), sem), 1.2)); b = .016 * rum((k * math.cos(a) * 8, k * math.sin(a) * 8, sem), 1.) if h > .3 else 0; v.append((k * math.cos(a), k * math.sin(a), H * h + b)); uv.append((k * math.cos(a) + sem, k * math.sin(a) + (H * h if r > .33 else 0)))
            for i_ in range(8): f += [(i_ * n + j, i_ * n + (j + 1) % n, (i_ + 1) * n + (j + 1) % n, (i_ + 1) * n + j) for j in range(n)]
            def cotto(p, s_=sem): b = liscia(.16, .42, rum((p.x * 5, p.y * 5, s_), 1.)); b *= liscia(-.01, .05, p.z); return tuple(c * (1 - b * k) * (.92 if p.z > 0 else 1.1) for c, k in zip((1.12, 1.02, .92), (.72, .82, .88)))
            CO = [cotto(V(p)) for p in v]; it = iter(CO); s.add('pane', v, f, uv, lambda p: next(it), M.Translation((x + u_(-.012, .012), u_(-.012, .012), z0 + H)) @ M.Rotation(rot, 4, 'Z'))

def altare(s): # 20 x 20 x 10 cubiti (2Cr 4:1), rampa verso sud = -y; tavola chatgpt 10
    D, X, W, Z1, h = 13.4, 10., 5.6, 51.5, 7.1; bruno = lambda p: tuple(c * (.86 + .42 * rum(p, .7) + .22 * rum(p, 2.6, 3)) * (.80 + .20 * liscia(.4, 1.6, p.z)) for c in (1, .97, .95))
    def nero(p): k = liscia(7.6, 10., p.z + 1.1 * rum((p.x * 1.6, p.y * 1.6, p.z * .35), 1.)) * .84; b = bruno(p); return tuple(c * (1 - k) for c in b)
    pie = lambda p: tuple(c * (.84 + .3 * rum(p, .8) + .16 * rum(p, 3.)) for c in (.92, .88, .82))
    scatola(s, 'rame', -D, D, -D, D, 0, .55, .07, 2.4, bruno); scatola(s, 'rame', -D + .9, D - .9, -D + .9, D - .9, .5, 6.62, .04, 1.6, bruno); scatola(s, 'ciottoli', -D, D, -D, D, 6.6, 7.1, .06, 2.0, pie)
    scatola(s, 'rame', -X, X, -X, X, 7.08, 9.2, .05, .8, nero); d = X + .16
    for k in range(4): # fascia alta a lastre ribattute, cornice, corni
        G = gira(k); n = 5; P = lambda x, z, G=G: G @ V((x, -d, z)); no = G.to_3x3() @ V((0, -1, 0))
        for i in range(n):
            a = -d + 2 * d * i / n; b = a + 2 * d / n; scatola(s, 'rame', a + .02, b - .02, -d, -X + .9, 8.75, 10 + u_(-.015, .015), .035, .7, nero, G)
            for z in (8.95, 9.35, 9.75): [borchia(s, 'rame', P(x, z), no, .075, (.75,) * 3 if z > 9 else (.95,) * 3) for x in (a + .16, b - .16)]
            for j in range(1, 7): borchia(s, 'rame', P(a + (b - a) * j / 7, 8.93), no, .07, (.95,) * 3)
        for i in range(25): borchia(s, 'rame', G @ V((-X + .2 + i * (2 * X - .4) / 24, -X, 7.32)), no, .07)
        L = D - .9; pas = 2 * L / 4 # specchiature del basamento
        lati = [i for i in range(4)] if k else [] # davanti c'è la rampa: specchiature solo ai lati
        for i in range(4):
            a, b = -L + i * pas, -L + (i + 1) * pas
            if k == 0 and i in (1, 2): continue
            for x0, x1, z0, z1 in ((a + .02, a + .42, .55, 6.6), (b - .42, b - .02, .55, 6.6), (a + .42, b - .42, .55, 1.05), (a + .42, b - .42, 6.1, 6.6)): scatola(s, 'rame', x0, x1, -L - .10, -L + .1, z0, z1, .03, 1.3, bruno, G)
            for x0, x1, z0, z1 in ((a + .60, a + .70, 1.2, 5.95), (b - .70, b - .60, 1.2, 5.95), (a + .6, b - .6, 1.2, 1.3), (a + .6, b - .6, 5.85, 5.95)): scatola(s, 'rame', x0, x1, -L - .05, -L + .1, z0, z1, .02, 0, bruno, G)
            for j in range(9): [borchia(s, 'rame', G @ V((x, -L - .10, .95 + j * .65)), no, .07) for x in (a + .22, b - .22)]
            for j in range(1, 7): [borchia(s, 'rame', G @ V((a + .42 + (b - a - .84) * j / 7, -L - .10, z)), no, .07) for z in (.8, 6.35)]
        v, f, uv = [], [], []; m = 22; H = 2.15 # corno: cono battuto che si piega verso l'esterno
        for i in range(12):
            t = i / 11; r = .98 * (1 - t) ** .80 * (1 - .16 * math.sin(math.pi * t)) + .13 * (1 - t ** 6) ; r = r if i < 11 else .01
            for j in range(m + 1): a = TAU * (j % m) / m; g = r * (1 + .05 * rum((math.cos(a) * 1.5, math.sin(a) * 1.5, t * 4 + k), 1.5)); v.append((-X + .55 - .42 * t ** 1.6 + g * math.cos(a), -X + .55 - .42 * t ** 1.6 + g * math.sin(a), 9.96 + H * t)); uv.append((TAU * .7 * j / m, H * t))
        for i in range(11): f += [(i * (m + 1) + j, i * (m + 1) + j + 1, (i + 1) * (m + 1) + j + 1, (i + 1) * (m + 1) + j) for j in range(m)]
        def corno(p): q_ = liscia(10.1, 11.3, p.z + .5 * rum(p, 1.3)); b = bruno(p); return tuple(c * (.16 + 1.0 * q_) for c in b)
        s.add('rame', v, f, uv, corno, G)
    c_ = lambda p: tuple(c * (.8 + .5 * rum(p, 1.5)) for c in (.30, .28, .26)); scatola(s, 'rame', -X + .7, X - .7, -X + .7, X - .7, 9.1, 9.35, 0, 1, c_)
    # rampa: fianchi di rame ribattuto, bordo e pavimento di pietra
    zR = lambda y: h * (Z1 - y) / (Z1 - D); N = 14
    for sg in (-1, 1):
        x = sg * W; v, uv, f = [], [], []
        for i in range(N + 1): y = D - .8 + (Z1 + .6 - D + .8) * i / N; z = max(.02, zR(y)); [(v.append((x, -y, z * t)), uv.append((y, z * t))) for t in (0, .5, 1)]
        for i in range(N): f += [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for j in (0, 1)]
        s.add('rame', v, f, uv, bruno)
        for i in range(62):
            y = D + .2 + (Z1 - D - 2) * i / 61; borchia(s, 'rame', (x, -y, max(.1, zR(y) - .28)), (sg, 0, 0), .07)
            if i % 2 == 0 and zR(y) > .9: borchia(s, 'rame', (x, -y, .25), (sg, 0, 0), .07)
        for y in np.arange(D + 6, Z1 - 5, 6.4): [borchia(s, 'rame', (x, -y + e, z), (sg, 0, 0), .07) for z in np.arange(.6, zR(y) - .5, .62) for e in (-.14, .14)]
        for i in range(12): # bordo di pietra a conci
            a, b = D - .05 + (Z1 + .5 - D) * i / 12, D - .05 + (Z1 + .5 - D) * (i + 1) / 12 - .03; za, zb = zR(a), zR(b); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
            for q in bm.verts: y = a if q.co.y > 0 else b; q.co = V((x + q.co.x * .75 - sg * .12, -y, max(0, zR(y)) + (.30 if q.co.z > 0 else -.12)))
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.05, segments=1, affect='EDGES'); bmcubo(s, 'ciottoli', bm, pie)
    s.telo('ciottoli', lambda u, w: (W - u * 2 * W, -(D - .1 + (Z1 - D + .1) * w), zR(D - .1 + (Z1 - D + .1) * w) + .012 * rum((u * 9, w * 34, 0), 1.)), 8, 28, 2 * W, Z1 - D, pie_uv)
def pie_uv(u, w): k = .82 + .3 * rum((u * 9, w * 30, 1), 1.); return (.92 * k, .88 * k, .82 * k)
def ceppo(s): # legno che arde: scorza carbonizzata a scaglie, testate chiare di cenere
    n, m = 14, 18; v, f, uv, co = [], [], [], []
    for i in range(m + 1):
        t = i / m
        for j in range(n + 1): a = TAU * (j % n) / n; cr = abs(rum((math.cos(a) * 1.6, math.sin(a) * 1.6, t * 11), 1.6)); r = .27 * (1 + .10 * rum((math.cos(a), math.sin(a), t * 3), 1.2) - .16 * max(0, .14 - cr) / .14) * (1 if 0 < i < m else .90); v.append(((t - .5) * 5, r * math.cos(a) + .12 * rum((t * 2, 0, 5), 1.), .25 + r * math.sin(a) + .10 * rum((t * 2, 9, 5), 1.))); uv.append((TAU * .27 * j / n, t * 5)); g = .10 + .30 * liscia(.05, .4, rum((a, t * 9, 2), 1.3)) + .5 * liscia(.42, .5, abs(t - .5)) * u_(.2, 1); co.append((g, g * .95, g * .9))
    for i in range(m): f += [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for j in range(n)]
    for q in (0, m): f.append(tuple(q * (n + 1) + j for j in range(n))[::1 if q else -1])
    it = iter(co); s.add('ramo', v, f, uv, lambda p: next(it))
def incenso(s): # altare d'oro 1 x 1 x 2 cubiti con corona e corni (Eso 30:1-5)
    vec = lambda p: tuple(.9 + .4 * rum(p, 4.) for _ in range(3)); scatola(s, 'oro', -.46, .46, -.46, .46, .12, 1.78, .012, .3, vec)
    for a, b, r in ((0, .07, .56), (.07, .14, .52), (1.72, 1.78, .50), (1.78, 1.86, .55), (1.86, 1.90, .52)): scatola(s, 'oro', -r, r, -r, r, a, b, .015, 0, vec)
    for k in range(4):
        G = gira(k)
        for i in range(6): fiore(s, 'oro', G @ M.Translation(((i + .5) / 6 * .9 - .45, -.46, 1.62)) @ M.Rotation(math.pi / 2, 4, 'X'), .055, 8, (1.12,) * 3)
        for x in (-.46, .40): scatola(s, 'oro', x, x + .06, -.485, -.45, .14, 1.5, .01, 0, vec, G)
        scatola(s, 'oro', -.44, .44, -.485, -.45, 1.46, 1.52, .01, 0, vec, G)
        s.tubo('oro', [(-.49, -.49, 1.88), (-.50, -.50, 1.97), (-.53, -.53, 2.06), (-.57, -.57, 2.12)], [.065, .055, .035, .008], 8, vec, G)
        for i in range(-7, 8): borchia(s, 'oro', G @ V((i * .066, -.55, 1.82)), G.to_3x3() @ V((0, -1, 0)), .02, (1.1,) * 3, None, 6)
    s.tornio('oro', [(.001, 1.90), (.30, 1.90), (.34, 1.94), (.33, 1.95), (.001, 1.93)], 20, vec); s.sasso('buio', (0, 0, 1.94), (.42, .42, .07), 3, 2, .3, 0, (.12, .10, .09))

def cherubino(s): # alto 10 cubiti, ali da 5 (1Re 6:23-26); corpo e veste misurati sulla tavola gemini 12, di fronte e di lato (1 px = q cubiti)
    q = 10 / 622; X = lambda x: (x - 208) * q; Z = lambda y: (774 - y) * q; Y = lambda x: -(x - 645) * q; lam = lambda p: tuple(.92 + .28 * rum(p, 1.6) + .12 * rum(p, 6.) for _ in range(3))
    # riga: y, metà larghezza, dietro, davanti (px), pieghe
    RIGHE = [(716, 91, 565, 708, 1), (700, 90, 566, 707, 1), (640, 87, 570, 705, .9), (560, 79, 578, 700, .8), (480, 68, 586, 693, .55), (430, 60, 595, 689, .25), (412, 55, 599, 686, .05), (392, 53, 600, 687, 0), (360, 54, 599, 689, 0), (325, 58, 597, 687, 0), (298, 61, 597, 676, 0), (280, 58, 600, 668, 0), (268, 46, 605, 662, 0), (259, 27, 618, 658, 0), (250, 20, 626, 656, 0), (236, 19, 628, 656, 0)]
    P = catena([(X(208 + b), Y(c), Y(d), Z(a), e) for a, b, c, d, e in RIGHE], 4); n = 132; v, f, uv = [], [], []
    for i, (hw, yb, yf, z, pi_) in enumerate(P):
        cy, hy = (yb + yf) / 2, abs(yb - yf) / 2
        for j in range(n): a = TAU * j / n; ca, sa = math.cos(a), math.sin(a); e = 2.25; k = (abs(ca) ** e + abs(sa) ** e) ** (-1 / e); g = math.sin(a * 22 + .7 * math.sin(a * 5) + .5 * rum((ca, sa, z * .25), 2.)); pl = 1 + pi_ * (.030 * g - .020 * (1 - abs(g)) ** 2 + .018 * rum((ca * 2, sa * 2, z * .3), 1.)); v.append((hw * ca * k * pl, cy + hy * sa * k * pl, z)); uv.append((a * 1.3, z))
    for i in range(len(P) - 1): f += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    c0 = len(v); v.append((0, Y(637), Z(712))); uv.append((0, 0)); f += [(c0, (j + 1) % n, j) for j in range(n)]; s.add('oro', v, f, uv, lam)
    scatola(s, 'oro', X(115), X(301), Y(719), Y(562), 0, Z(722), .06, .6, lam)
    for sg in (-1, 1): # maniche, polsini, pugni chiusi davanti al petto
        a, b, c = V((sg * 57 * q, Y(640), Z(288))), V((sg * 84 * q, Y(652), Z(368))), V((sg * 27 * q, Y(716), Z(345)))
        T_1 = catena([(*(a + V((-sg * 25 * q, 0, 9 * q))), 9), (*(a + V((-sg * 9 * q, 0, 2 * q))), 20), (*a, 24), (*a.lerp(b, .35), 24), (*a.lerp(b, .75), 23), (*(b + V((-sg * 2 * q, 0, -4 * q))), 22), (*b.lerp(c, .3), 21), (*b.lerp(c, .65), 17), (*c, 14.5)], 4); s.tubo('oro', [t[:3] for t in T_1], [t[3] * q for t in T_1], 22, lam, None, .05); d = (c - b).normalized()
        s.tubo('oro', [c - d * 4 * q, c - d * 1.5 * q, c + d * 1.5 * q, c + d * 3 * q], [14.5 * q, 16.5 * q, 16.5 * q, 13 * q], 22, lam); m0 = c + d * 12 * q; s.tubo('oro', [c, c + d * 6 * q, m0, m0 + d * 6 * q], [10 * q, 11 * q, 12 * q, 10 * q], 14, lam)
        for i in range(4): # dita piegate
            z = (9 - i * 5.6) * q; p0 = m0 + V((0, 0, z)); F = catena([p0 + d * 2 * q + V((0, -7 * q, 0)), p0 + d * 11 * q + V((0, -9 * q, 0)), p0 + d * 15 * q + V((0, -2 * q, 0)), p0 + d * 9 * q + V((0, 5 * q, 0))], 3); s.tubo('oro', F, [3.5 * q] * (len(F) - 1) + [2.4 * q], 8, lam)
        s.tubo('oro', catena([m0 + V((0, -6 * q, 9 * q)), m0 + d * 6 * q + V((0, -12 * q, 9 * q)), m0 + d * 13 * q + V((0, -13 * q, 5 * q))], 3), [4 * q] * 6 + [2.6 * q], 8, lam)
        for i in range(5): # piedi sporgenti dall'orlo
            r = (5.2, 4.4, 4.1, 3.7, 3.3)[i]; x = sg * (18 + i * 6.6) * q; s.tubo('oro', [(x, Y(688), Z(712)), (x, Y(701 - i * 1.8), Z(713)), (x, Y(709 - i * 2.2), Z(717)), (x, Y(713 - i * 2.4), Z(718.5))], [r * q, r * q * 1.02, r * q, r * q * .5], 8, lam)
        s.sasso('oro', (sg * 31 * q, Y(676), Z(713)), (38 * q, 62 * q, 20 * q), 4, 3, .02, 0, (1, 1, 1), None, 0, .9)
    P = [(X(208 + b) * 1.05, Y(c) + .06, Y(d) - .06, Z(a)) for a, b, c, d in ((415, 56, 599, 686), (412, 58, 597, 688), (404, 57, 598, 688), (396, 56, 598, 689), (393, 54, 600, 687))] # fascia ritorta e capo pendente
    for k in range(3):
        pt, zc = [], Z(410 - k * 6.5)
        for j in range(61): a = TAU * j / 60; e = 2.25; ca, sa = math.cos(a), math.sin(a); r = (abs(ca) ** e + abs(sa) ** e) ** (-1 / e); pt.append((X(208 + 56.5) * ca * r, (Y(599) + Y(687)) / 2 + abs(Y(599) - Y(687)) / 2 * 1.03 * sa * r, zc + .035 * math.sin(a * 3 + k * 2)))
        s.tubo('oro', pt, 5.2 * q, 8, lam, None, .1)
    L = [(Y(691), 402), (Y(693), 440), (Y(696), 500), (Y(700), 560), (Y(701), 580)]; pt = [V((X(195), y, Z(z))) for y, z in L]; v, f = [], []
    for p in pt: v += [p + V((dx * q, dy * q, 0)) for dx, dy in ((-11, 3), (-10, -2), (-7, 0), (-3.5, -1.5), (0, 0), (3.5, -1.5), (7, 0), (10, -2), (11, 3))]
    s.add('oro', v, [(i * 9 + j, i * 9 + j + 1, i * 9 + j + 10, i * 9 + j + 9) for i in range(4) for j in range(8)], [(p.x, p.z) for p in v], (1.05,) * 3)
    # volto umano: modello delle persone, portato alle misure della tavola
    prima = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(QUI, '../../asset/modelli/persone', VOLTO + '.glb')); nuovi = [o for o in bpy.data.objects if o not in prima]
    for o in nuovi:
        if o.type != 'MESH' or o.name.split('.')[0] != 'pelle': continue
        w = [o.matrix_world @ p.co for p in o.data.vertices]; top = max(p.z for p in w); ok = [p.z > top - .315 and abs(p.x) < .15 for p in w]; F = [tuple(p.vertices) for p in o.data.polygons if all(ok[i] for i in p.vertices)]; us = sorted({i for t in F for i in t}); ix = {i: k for k, i in enumerate(us)}; vv = [w[i] for i in us]
        mento = [p for p in vv if p.z > top - .235]; cx = sum(p.x for p in mento) / len(mento); fr = min(p.y for p in mento); k = (258 - 170) * q / .262
        s.add('oro', [V(((p.x - cx) * k * .97, Y(684) + (p.y - fr) * k * .92, Z(170) + (p.z - top) * k)) for p in vv], [tuple(ix[i] for i in t) for t in F], [(p.x * k, p.z * k) for p in vv], (1.02,) * 3)
    for o in nuovi: bpy.data.objects.remove(o)
    for r, z in ((24, 259), (27, 262)): s.tubo('oro', [(r * 1.02 * q * math.cos(TAU * i / 40), Y(640) + r * .92 * q * math.sin(TAU * i / 40), Z(z + 3.5 * (.5 - .5 * math.sin(TAU * i / 40)))) for i in range(41)], 1.7 * q, 7, (1.05,) * 3)
    # corona e capelli a trecce ritorte
    cy = Y(641); el = lambda a, r, z: V((r * math.cos(a), cy + r * 1.04 * math.sin(a), z)); K = M.Translation((0, cy, 0)) @ M.Diagonal((1, 1.04, 1, 1)); s.tornio('oro', [(.1 * q, Z(176)), (30 * q, Z(176)), (33 * q, Z(178)), (33 * q, Z(173)), (31.5 * q, Z(171)), (32.5 * q, Z(160)), (34.5 * q, Z(158)), (34.5 * q, Z(153)), (31 * q, Z(153)), (30 * q, Z(158)), (.1 * q, Z(159))], 40, lam, K, 0)
    for j in range(26): a = TAU * j / 26; s.palla('oro', el(a, 33.5 * q, Z(153)), 3.4 * q, (1.05,) * 3, 7); s.palla('oro', el(a, 33 * q, Z(182)), 4.4 * q, (1.05,) * 3, 8, 1.1)
    for r0, z0, z1 in ((30, 180, 196),): s.tornio('oro', [(31 * q, Z(178)), (31 * q, Z(190)), (27 * q, Z(196))], 40, lam, K, 0)
    for j in range(34): # ciocche a cordone: lunghe dietro e ai lati, corte sulla fronte
        a = TAU * j / 34; fr = -math.sin(a); viso = fr > .50; corto = fr > .50; r0 = 31; zf = 197 if corto else 250 - 6 * max(0, fr); p0 = el(a, r0 * q, Z(184)); p1 = el(a, (30 if corto else 33) * q, Z((184 + zf) / 2)); p2 = el(a, (28.5 if corto else 31.5) * q, Z(zf)); m = 4 if corto else 15; D = catena([p0, p1, p2], m)
        s.tubo('oro', D, [(3.7 + (.9 * math.sin(i * 1.55 + j) if not corto else 0)) * q for i in range(len(D) - 1)] + [2.2 * q], 8, lam)
    # ali distese, quattro ordini di penne, osso rivestito di lamina
    for sg in (-1, 1):
        B = catena([(40, 292, 14), (62, 262, 17), (98, 214, 15), (138, 186, 13), (200, 178, 11.5), (262, 180, 9.5), (294, 190, 6), (303, 202, 3)], 6); yb = Y(596); asse = [V((sg * x * q, yb + .05 * math.sin(x / 90), Z(y))) for x, y, r in B]; s.tubo('oro', asse, [r * q for *_, r in B], 14, lam); lung = [0]; [lung.append(lung[-1] + (b - a).length) for a, b in zip(asse, asse[1:])]
        def su(t): l = t * lung[-1]; i = next((i for i in range(1, len(lung)) if lung[i] >= l), len(lung) - 1); return asse[i - 1].lerp(asse[i], (l - lung[i - 1]) / max(1e-6, lung[i] - lung[i - 1]))
        for o, (n, L0, L1, W, dy) in enumerate(((17, 262, 150, 13.5, .02), (16, 165, 105, 12.5, -.07), (15, 98, 66, 11, -.14), (14, 50, 36, 9.5, -.20))):
            for i in range(n):
                t = .10 + .88 * i / (n - 1); p = su(t); ang = math.radians(3 + 66 * max(0, t - .28) ** 1.7 * 1.55); Lp = (L0 + (L1 - L0) * t) * q * (1 - .10 * (i % 2 == 0) * (o > 0)) * (1 + .03 * u_(-1, 1))
                if ang > .3: Lp = min(Lp, max(.4, (300 * q - abs(p.x)) / math.sin(ang)))
                R_ = M.Translation(p + V((0, dy - .012 * (i % 2), 0))) @ M.Rotation(-sg * ang, 4, 'Y'); w0 = W * q; n1, n2 = 11, 6; v, f, uv, co = [], [], [], []
                for a in range(n1 + 1):
                    r = 1 - (1 - a / n1) ** 1.8; la = w0 * (.55 + .45 * min(1, r * 3)) * (math.sqrt(max(0, 1 - max(0, (r - .86) / .14) ** 2)) if r > .86 else 1); la = max(la, .01)
                    for b in range(n2 + 1): e = b / n2 * 2 - 1; h = .055 * (1 - e * e) + (.05 if b == n2 // 2 else 0) * (1 - r * .6) ; v.append((e * la, -h, -r * Lp - .08 * abs(e) * w0 * 0)); uv.append((e * la + i, r * Lp)); g = .72 + .36 * (1 - abs(e)) + .10 * r; co.append((g, g * .98, g * .94))
                f = [(a * (n2 + 1) + b, a * (n2 + 1) + b + 1, (a + 1) * (n2 + 1) + b + 1, (a + 1) * (n2 + 1) + b) for a in range(n1) for b in range(n2)]; it = iter(co); s.add('oro', v, f, uv, lambda p: next(it), R_)
def arca(s): # 2,5 x 1,5 x 1,5 cubiti, corona d'oro, anelli agli angoli, stanghe (Eso 25:10-15; 1Re 8:8); coperchio 25:17
    vec = lambda p: tuple(.92 + .34 * rum(p, 3.) for _ in range(3)); W, D, z0 = 1.25, .75, .45
    scatola(s, 'oro', -W, W, -D, D, z0, z0 + 1.5, .012, .3, vec)
    for a, b, r in ((0, .10, .07), (.10, .15, .04), (1.32, 1.37, .04), (1.37, 1.46, .085), (1.46, 1.50, .05)): scatola(s, 'oro', -W - r, W + r, -D - r, D + r, z0 + a, z0 + b, .014, 0, vec)
    scatola(s, 'oro', -W, W, -D, D, z0 + 1.50, z0 + 1.62, .015, .4, vec)
    for k, L, E_ in ((0, W, D), (1, D, W), (2, W, D), (3, D, W)):
        G = gira(k); no = G.to_3x3() @ V((0, -1, 0)); n = round(L * 9)
        for i in range(n): borchia(s, 'oro', G @ V((-L + (i + .5) * 2 * L / n, -E_ - .085, z0 + 1.415)), no, .035, (1.1,) * 3, None, 7)
        m = round(L * 2.4)
        for i in range(m): # riquadri con rosetta
            x0, x1 = -L + .08 + i * (2 * L - .16) / m + .03, -L + .08 + (i + 1) * (2 * L - .16) / m - .03; [scatola(s, 'oro', a, b, -E_ - .03, -E_ + .02, c, d, .008, 0, vec, G) for a, b, c, d in ((x0, x0 + .035, z0 + .24, z0 + 1.24), (x1 - .035, x1, z0 + .24, z0 + 1.24), (x0, x1, z0 + .24, z0 + .275), (x0, x1, z0 + 1.205, z0 + 1.24))]
            fiore(s, 'oro', G @ M.Translation(((x0 + x1) / 2, -E_ + .005, z0 + .74)) @ M.Rotation(math.pi / 2, 4, 'X'), min(.20, (x1 - x0) * .36), 12, (1.08,) * 3)
    for a in (-1, 1):
        s.tubo('oro', [(-4.5, a * .93, .75), (4.5, a * .93, .75)], .068, 14, vec); [s.tornio('oro', [(.068, -.05), (.09, -.04), (.09, .04), (.068, .05)], 14, (1.1,) * 3, M.Translation((x, a * .93, .75)) @ M.Rotation(math.pi / 2, 4, 'Y'), 0) for x in (-4.45, 4.45)]
        for b in (-1, 1):
            s.tubo('oro', [(b * 1.05, a * .93 + .125 * math.cos(t), .75 + .125 * math.sin(t)) for t in np.linspace(0, TAU, 19)], .032, 8, (1.1,) * 3); scatola(s, 'oro', b * 1.05 - .07, b * 1.05 + .07, min(a * .75, a * .82), max(a * .75, a * .82), .68, .82, .012, 0, vec)
            s.tubo('oro', [(b * 1.12, a * .62, .46), (b * 1.13, a * .63, .30), (b * 1.12, a * .62, .16), (b * 1.14, a * .64, .05), (b * 1.18, a * .68, .0)], [.10, .075, .06, .085, .10], 10, vec)
def attrezzi(s): # recipienti, palette, scodelle e forchettoni di rame levigato (1Re 7:45; 2Cr 4:16)
    ba = lambda p: tuple(c * (.95 + .3 * rum(p, 2.4)) for c in (1, 1, 1))
    def paiolo(T, r=.62, H=.85): P = catena([(.02, .0), (r * .55, .03), (r * .92, H * .28), (r, H * .52), (r * .88, H * .82), (r * .80, H * .92), (r * .92, H)], 4); s.tornio('rame', P + [(r * .86, H), (r * .76, H * .90)] + [(q - .035, z + .02) for q, z in P[4:18][::-1]] + [(.01, .06)], 30, lambda p: tuple(c * (.35 + .65 * liscia(.1, .6, p.z)) for c in ba(p)), T, .01); [s.tubo('rame', catena([(b * r * .93, -.13, H * .78), (b * r * 1.12, -.11, H * .92), (b * r * 1.12, .11, H * .92), (b * r * .93, .13, H * .78)], 4), .032, 7, ba, T) for b in (-1, 1)]
    def scodella(T, r=.34): s.tornio('rame', catena([(.02, 0), (r * .5, .015), (r * .9, r * .28), (r, r * .52)], 4) + [(r * .95, r * .53), (r * .84, r * .3), (r * .4, .05), (.01, .04)], 26, ba, T, .008)
    def paletta(T):
        s.tubo('rame', [(0, .35, .06), (0, 1.2, .09), (0, 2.1, .07)], [.034, .028, .034], 8, ba, T); s.tornio('rame', [(.001, -.02), (.05, 0), (.05, .06), (.001, .08)], 10, ba, T @ M.Translation((0, 2.12, .07)) @ M.Rotation(-math.pi / 2, 4, 'X'))
        scatola(s, 'rame', -.30, .30, -.42, .36, .01, .045, .012, 0, ba, T); [scatola(s, 'rame', a, b, c, d, .02, .16, .012, 0, ba, T) for a, b, c, d in ((-.32, -.285, -.38, .38), (.285, .32, -.38, .38), (-.32, .32, .345, .38))]
    def forca(T): s.tubo('rame', [(0, .5, .05), (0, 2.4, .06)], .028, 8, ba, T); s.tubo('rame', catena([(-.14, 0, .05), (-.15, .3, .05), (0, .52, .05), (.15, .3, .05), (.14, 0, .05)], 5), [.012] + [.024] * 19 + [.012], 7, ba, T); s.tubo('rame', [(0, .5, .05), (0, 0, .05)], [.026, .010], 7, ba, T)
    P = lambda x, y, r=0., z=0.: M.Translation((x, y, z)) @ M.Rotation(r, 4, 'Z')
    paiolo(P(0, 0)); paiolo(P(1.35, .35, .8), .50, .70); scodella(P(.75, -.75)); scodella(P(1.35, -.62), .30); scodella(P(1.36, -.63, .4, .07), .29); scodella(P(-.85, -.55), .36); paletta(P(-1.5, .2, .5)); paletta(P(-2.15, .1, .32)); forca(P(2.1, -.6, -.35))
VOLTO = os.environ.get('VOLTO', 'uomo_a')
TUTTI = [arca, attrezzi, cherubino, carrello, candelabro, tavola, altare, ceppo, incenso]
exec('def lin' + T_.split('def lin')[1].split('OUT, ANT =')[0].replace("('tela', 'paglia', 'vimini', 'argilla', 'buio')", "('tela', 'ciottoli')")); LATI = dict(rame=1.2 / C, oro=1.5 / C, pane=.4 / C, ramo=.5 / C, ciottoli=4 / C, buio=1.); LATI['buio'] = 1.
exec('OUT, ANT =' + T_.split('OUT, ANT =')[1].replace('meta = min(360, max(60, tot // 12))', 'meta = max(400, tot // 9)'))
