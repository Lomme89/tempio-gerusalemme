"""Arredi e membrature dei palazzi di Davide e Salomone. METRI, z in alto, fronte verso -y (in three.js: +z).
blender -b --factory-startup --python reggia.py -- <uscita> <anteprima.png|-> [nomi]
Fonti e ipotesi: docs/FONTI.md, "Palazzi reali". Leoni, disegni e forme degli oggetti sono illustrativi."""
import os, sys; QUI = os.path.dirname(os.path.abspath(__file__)); T_ = open(os.path.join(QUI, 'arredi.py'), encoding='utf8').read(); S_ = open(os.path.join(QUI, 'sacri.py'), encoding='utf8').read()
exec(T_.split('# ---- vasi')[0].replace('V((.13, .27, .95))', 'V((.02, 1, .03))')); exec('def scatola' + S_.split('def scatola')[1].split('def pannello')[0]); exec('def fiore' + S_.split('def fiore')[1].split('def calice')[0])
P_ = lambda x=0, y=0, z=0, r=0: M.Translation((x, y, z)) @ M.Rotation(r, 4, 'Z')
SU = M.Rotation(math.pi / 2, 4, 'X')  # piano x,y -> x,z, con la faccia verso -y
polvere = lambda p: tuple(c * (.9 + .2 * rum(p, 3.)) for c in (1, 1, 1))

def maglia(s, mat, pezzi, vox, tri, col, T=None, giri=3):
    """Fonde palle e tubi in un corpo unico (voxel), lo liscia e lo riduce a `tri` triangoli."""
    bm = bmesh.new()
    for a, b, ra, rb in pezzi:
        a, b = V(a), V(b); n = max(2, int((b - a).length / (min(ra, rb) * .35)) + 1)
        for i in range(n): t = i / (n - 1); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=ra + (rb - ra) * t, matrix=M.Translation(a.lerp(b, t)))
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(o)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = vox; q = o.modifiers.new('s', 'SMOOTH'); q.iterations = giri; q.factor = .5; d = o.modifiers.new('d', 'DECIMATE'); dg = bpy.context.evaluated_depsgraph_get(); n = len(o.evaluated_get(dg).data.polygons); d.ratio = 1; bpy.context.view_layer.update()
    e = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); k = sum(len(p.vertices) - 2 for p in e.polygons); d.ratio = min(1, tri / k); bpy.context.view_layer.update(); e = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    return s.add(mat, [v.co.copy() for v in e.vertices], [tuple(p.vertices) for p in e.polygons], [(v.co.y + v.co.x * .3, v.co.z) for v in e.vertices], col, T)

LEONE = {}
def leone(s, mat, T, verso=1): # modello: il leone del sigillo di Sema, servitore di Geroboamo (Meghiddo, VIII secolo a.E.V.): corpo asciutto, criniera a fasce di ciocche pettinate con un collare attorno al muso, fauci aperte, coda alzata, un passo avanti
    if verso not in LEONE: # scolpito una volta sola e poi copiato
        p = []; L = lambda a, b, ra, rb: p.append(((a[0] * verso, *a[1:]), (b[0] * verso, *b[1:]), ra, rb))
        L((0, -.08, .350), (0, .10, .362), .088, .070); L((0, .10, .362), (0, .25, .372), .070, .078); L((0, .25, .372), (0, .30, .350), .076, .064) # torace, vita stretta, groppa
        for z, r in ((.300, .078), (.360, .098), (.425, .104), (.480, .096)): L((0, -.085, z), (0, -.215, z + .012), r, r * .96) # blocco della criniera, alto e squadrato
        L((0, -.25, .520), (0, -.290, .515), .070, .064); L((0, -.30, .518), (0, -.392, .512), .046, .034); L((0, -.400, .530), (0, -.408, .524), .018, .016) # cranio, muso, naso
        L((0, -.27, .448), (0, -.352, .410), .042, .026); L((0, -.352, .410), (0, -.368, .416), .024, .018) # mandibola abbassata: ruggisce
        for x in (-1, 1):
            L((x * .024, -.380, .500), (x * .026, -.396, .496), .024, .020); L((x * .016, -.318, .556), (x * .050, -.292, .556), .013, .013); L((x * .050, -.285, .500), (x * .044, -.300, .465), .028, .024); L((x * .052, -.236, .588), (x * .057, -.234, .598), .021, .017) # labbra, sopracciglia, guance, orecchie
            a = -.055 if x > 0 else .025 # zampa destra avanti
            L((x * .062, -.125, .33), (x * .068, -.14 + a * .6, .20), .058, .038); L((x * .068, -.14 + a * .6, .20), (x * .068, -.15 + a, .055), .034, .029); L((x * .068, -.155 + a, .034), (x * .068, -.212 + a, .030), .037, .033)
            b = .035 if x > 0 else -.045
            L((x * .054, .255, .345), (x * .064, .235 + b * .6, .225), .070, .044); L((x * .064, .235 + b * .6, .225), (x * .064, .290 + b, .130), .036, .025); L((x * .064, .290 + b, .130), (x * .064, .268 + b, .045), .025, .027); L((x * .064, .266 + b, .032), (x * .064, .208 + b, .028), .034, .031)
            for q in (-1, 0, 1): L((x * .068 + q * .020, -.235 + a, .024), (x * .068 + q * .021, -.250 + a, .020), .014, .012); L((x * .064 + q * .019, .188 + b, .022), (x * .064 + q * .020, .174 + b, .019), .013, .011)
        Q = [(0, .345, .385), (0, .395, .415), (0, .425, .480), (0, .415, .555), (0, .370, .600), (0, .325, .590)]
        for a, b in zip(Q, Q[1:]): L(a, b, .0165, .0150)
        L((0, .325, .588), (0, .305, .560), .024, .016) # fiocco
        for i in range(30): # collare attorno al muso
            a = TAU * i / 30; b = a + TAU / 30; f = lambda u: (math.cos(u) * .094, -.243 - .008 * math.sin(u), .497 + math.sin(u) * (.104 if math.sin(u) > 0 else .128)); L(f(a), f(b), .0165, .0165)
        for g, (y, n) in enumerate(((-.205, 24), (-.140, 24), (-.075, 22))): # tre fasce di ciocche corte, tutte pettinate all'indietro
            for i in range(n):
                a = TAU * (i + .5 * (g % 2)) / n + math.pi / 2; zc = .418 - .022 * g; k = math.sin(a); x = math.copysign(abs(math.cos(a)) ** .8, math.cos(a)) * ((.099 if g < 2 else .091) - .012 * max(0, -k)); z = zc + k * (.172 - .020 * g)
                if z < .262: continue
                L((x, y - .026, z), (x, y + .030, z - .010), .0150, .0125)
        u = Cosa(); maglia(u, 'x', p, .0062, 4200, None, None, 2); LEONE[verso] = u.p['x'][:2]
    v, f = LEONE[verso]; s.add(mat, v, f, [(q.y + q.x * .3, q.z) for q in v], lambda q: tuple(c * (.78 + .32 * liscia(.02, .5, q.z)) * (.55 if abs(q.x) < .03 and q.y < -.27 and .43 < q.z < .49 else 1) for c in (1, 1, 1)), T)
    for x in (-1, 1): s.palla('avorio', (x * .034, -.330, .538), .0095, (1.1,) * 3, 8, 1, T); s.palla('buio', (x * .037, -.337, .538), .0055, (.4,) * 3, 6, 1, T)
    for x in (-.018, -.006, .006, .018): # denti
        for y, z, h in ((-.398, .484, -.016), (-.366, .430, .014)): k = 1.5 if abs(x) > .01 else 1; s.tornio('avorio', [(.0052, 0), (.0042, abs(h) * .5 * k), (.0005, abs(h) * k)], 6, (1.15,) * 3, T @ M.Translation((x, y, z)) @ (M.Rotation(math.pi, 4, 'X') if h < 0 else M()), 0)

def voluta(s, mat, c, r, verso, T, raggio=.022, giri=1.6, col=polvere): # cordone a spirale nel piano x,z
    q = [(c[0] + verso * math.cos(t) * r * (1 - .82 * k), 0, c[1] + math.sin(t) * r * (1 - .82 * k)) for k, t in ((i / 30, math.pi * .5 - TAU * giri * i / 30) for i in range(31))]; s.tubo(mat, q, [raggio * (1 - .45 * i / 30) for i in range(31)], 7, col, T)

def capitello(s): # a volute ("proto-eolico"): 1,27 x 0,63 x 0,42 m come quello della Città di Davide
    L, H, D = 1.27, .63, .42; scatola(s, 'pietra', -L / 2 + .06, L / 2 - .06, -D / 2, D / 2, H - .11, H, .012, 0, polvere); scatola(s, 'pietra', -.30, .30, -D / 2 + .03, D / 2 - .03, 0, .09, .012, 0, polvere)
    bm = bmesh.new(); pr = [(-.27, .08), (.27, .08), (.36, .16), (.60, .22), (.63, .36), (.53, .50), (.40, H - .10), (-.40, H - .10), (-.53, .50), (-.63, .36), (-.60, .22), (-.36, .16)]; y = D / 2 - .045
    a, b = [[bm.verts.new((x, w, z)) for x, z in pr] for w in (-y, y)]; bm.faces.new(a); bm.faces.new(b[::-1]); [bm.faces.new((a[i - 1], b[i - 1], b[i], a[i])[::-1]) for i in range(len(pr))]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmcubo(s, 'pietra', bm, polvere)
    for k in (0, math.pi):
        T = P_(0, 0, 0, k) @ M.Translation((0, -y, 0))
        for v in (-1, 1): voluta(s, 'pietra', (v * .385, .345), .215, v, T, .036, 1.55); s.palla('pietra', (v * .385, 0, .345), .045, polvere, 10, .6, T @ M.Translation((v * .385, 0, .345)) @ M.Rotation(0, 4, 'X') @ M.Translation((-v * .385, 0, -.345))); s.tubo('pietra', [(v * .235, .0, .10), (v * .10, 0, .40)], [.022, .02], 6, polvere, T) # triangolo centrale
        s.tubo('pietra', [(-.235, 0, .11), (.235, 0, .11)], .022, 6, polvere, T)
        for i in range(5): a = (i - 2) * .42; s.tubo('pietra', [(0, -.005, .40), (math.sin(a) * .06, -.012, .40 + math.cos(a) * .06), (math.sin(a) * .125, -.004, .40 + math.cos(a) * .115)], [.012, .024, .010], 6, polvere, T) # palmetta
def base(s): # base di colonna a campana con foglie pendenti, come a Tell Tayinat; raggio del fusto 0,36
    s.tornio('pietra', [(.001, 0), (.60, 0), (.62, .03), (.62, .10), (.58, .13)] + catena([(.57, .14), (.60, .20), (.57, .28), (.47, .35)], 3) + [(.45, .37), (.47, .40), (.45, .43), (.40, .45), (.001, .45)], 28, polvere, None, .002)
    for i in range(14): a = TAU * i / 14; R = M.Rotation(a, 4, 'Z'); s.tubo('pietra', [(.475, 0, .35), (.585, 0, .285), (.625, 0, .205), (.60, 0, .15)], [.022, .045, .05, .012], 6, polvere, R)
def loto(s): # capitello di cedro a corolla di palma, colli fasciati d'oro; base z 0, alto 0,80, raggio 0,30 -> 0,62
    s.tornio('cedro', [(.30, 0), (.31, .18)] + catena([(.31, .18), (.34, .36), (.42, .52), (.50, .60)], 3) + [(.001, .60)], 20, polvere, None, 0)
    for z in (.03, .09, .15): s.tornio('oro', [(.30, z - .02), (.335, z - .014), (.335, z + .014), (.30, z + .02)], 20, (1.05,) * 3, None, 0)
    for i in range(12):
        R = M.Rotation(TAU * i / 12, 4, 'Z'); pt, L = [], 6
        for j in range(L + 1):
            t = j / L; r = .325 + .05 * t + .25 * t ** 3; z = .19 + .44 * t - .07 * max(0, t - .7) ** 1.0 * 3 * t; w = .105 * math.sin(math.pi * min(1, .22 + .78 * t)) ** .6 + .004
            pt += [(r - .012, -w, z), (r + .022, 0, z), (r - .012, w, z)]
        s.add('cedro', pt, [(j * 3 + b, j * 3 + b + 1, j * 3 + b + 4, j * 3 + b + 3) for j in range(L) for b in (0, 1)], [(p[1], p[2]) for p in pt], lambda p: (1.25 - .5 * abs(p.y if False else 0),) * 3, R)
    scatola(s, 'cedro', -.56, .56, -.56, .56, .60, .80, .02, 0, polvere)
    for k in range(4): scatola(s, 'oro', -.50, .50, -.572, -.555, .68, .72, .004, 0, (1.05,) * 3, gira(k))
def balaustra(s): # parapetto di finestra a colonnine di palma (Ramat Rahel): 1,0 x 0,55 m
    scatola(s, 'pietra', -.5, .5, -.07, .07, 0, .07, .01, 0, polvere); scatola(s, 'pietra', -.5, .5, -.08, .08, .47, .55, .01, 0, polvere)
    for x in (-.375, -.125, .125, .375):
        T = P_(x, 0, .07); s.tornio('pietra', [(.055, 0), (.055, .03), (.036, .05), (.032, .19), (.045, .205), (.032, .22), (.040, .235), (.075, .30), (.085, .31), (.05, .32), (.05, .40)], 9, polvere, T, 0)
        for v in (-1, 1): s.tornio('pietra', [(.001, -.05), (.036, -.05), (.036, .05), (.001, .05)], 9, polvere, T @ M.Translation((v * .052, 0, .345)) @ SU, 0)

def trono(s): # 1Re 10:18-20; 2Cr 9:17-19: avorio rivestito d'oro, sei gradini, schienale tondo in alto, braccioli, due leoni accanto e dodici sui gradini, sgabello d'oro
    G, A, W = .44, .19, 2.0; av = lambda p: (1.02 + .1 * rum(p, 3),) * 3; fr = 6 * G
    for i in range(6): y0 = -fr + i * G; scatola(s, 'avorio', -W, W, y0, 1.25, i * A, (i + 1) * A - .03, .008, 0, av); scatola(s, 'oro', -W - .015, W + .015, y0 - .02, y0 + (G if i < 5 else G), (i + 1) * A - .035, (i + 1) * A, .006, .5)
    z = 6 * A; scatola(s, 'oro', -W - .015, W + .015, 0, 1.27, z - .035, z, .006, .5)
    for i in range(6):
        for x in (-1, 1): leone(s, 'oro', P_(x * (W - .22), -fr + i * G + .20, (i + 1) * A, 0) @ M.Scale(.80, 4), -x)
    pt = [(-.72, -fr - 1.2, .012), (.72, -fr - 1.2, .012)]; v, uv = [], [] # passatoia
    for y, h in [(-fr - 2.4, .012), (-fr - .012, .012)] + [q for i in range(6) for q in ((-fr + i * G - .034, (i + 1) * A + .012), (-fr + (i + 1) * G - .034, (i + 1) * A + .012))]: l = (uv[-1][1] + math.hypot(y - v[-1][1], h - v[-1][2])) if v else 0; v += [(-.72, y, h), (.72, y, h)]; uv += [(0, l), (1.44, l)]
    s.add('tappeto', v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(v) // 2 - 1)], uv)
    S = lambda *a, **k: scatola(s, *a, **k); y0, y1 = .16, .86 # seggio
    S('avorio', -.44, .44, y0, y1, z + .10, z + .50, .01, 0, av)
    for x in (-.44, .44):
        for y in (y0, y1): S('oro', x - .05, x + .05, y - .05, y + .05, z, z + .54, .01); s.tornio('oro', [(.03, 0), (.07, .02), (.075, .06), (.05, .09)], 12, (1.1,) * 3, P_(x, y, z), 0)
    S('oro', -.50, .50, y0 - .04, y1 + .04, z + .50, z + .56, .01); cuscino(s, 'tappeto', (0, (y0 + y1) / 2 - .02, z + .575), .42, (y1 - y0) / 2, .085, (1, 1, 1))
    n = 20; prof = [(-.48, .56), (.48, .56)] + [(.48 * math.cos(t), 1.42 + .42 * math.sin(t)) for t in np.linspace(0, math.pi, n)] # schienale tondo in cima
    for mat, k, a, b in (('oro', 1.0, .80, .90), ('avorio', .86, .785, .80)):
        bm = bmesh.new(); c = (0, 1.16); q = [((x - c[0]) * k + c[0], (w - c[1]) * k + c[1] + (1 - k) * .0) for x, w in prof]; f, g = [[bm.verts.new((x, yy, z + w)) for x, w in q] for yy in (a, b)]; bm.faces.new(f); bm.faces.new(g[::-1]); [bm.faces.new((f[i - 1], g[i - 1], g[i], f[i])) for i in range(len(q))]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmcubo(s, mat, bm, av)
    fiore(s, 'oro', M.Translation((0, .783, z + 1.42)) @ SU, .22, 12, (1.1,) * 3); s.tornio('oro', [(.30, -.012), (.325, 0), (.30, .012), (.275, 0), (.30, -.012)], 28, (1.08,) * 3, M.Translation((0, .783, z + 1.42)) @ SU, 0)
    for a in (-1, 1): s.tubo('oro', [(a * .60, 1.08, z), (a * .60, 1.08, z + 2.36)], .032, 10, av); s.palla('oro', (a * .60, 1.08, z + 2.42), .06, (1.1,) * 3, 10); s.tubo('oro', catena([(a * .60, 1.08, z + 2.0), (a * .62, .80, z + 2.22), (a * .55, .5, z + 2.32)], 4), .02, 8, av) # baldacchino rotondo alle spalle
    K = M.Translation((0, .45, z + 2.34)); s.tornio('oro', [(.84, -.02), (.87, 0), (.87, .05), (.84, .07)], 40, av, K, 0); s.tornio('tappeto', [(.85, -.24), (.86, .0)], 40, (1, 1, 1), K, 0); s.tornio('tappeto', [(.84, .05), (.72, .15), (.45, .25), (.18, .30), (.001, .31)], 40, (1, 1, 1), K, 0); s.palla('oro', (0, .45, z + 2.69), .06, (1.1,) * 3, 10)
    for i in range(40): a = TAU * i / 40; s.palla('oro', (.855 * math.cos(a), .45 + .855 * math.sin(a), z + 2.09), .016, (1.1,) * 3, 6)
    for a in (-1, 1):
        for i in range(9): t = math.pi * (i + .5) / 9; borchia(s, 'oro', (.445 * math.cos(t), .80, z + 1.42 + .385 * math.sin(t)), (0, -1, 0), .022, (1.15,) * 3)
        S('avorio', a * .46 - .035, a * .46 + .035, y0 + .02, y1, z + .56, z + .84, .008, 0, av); S('oro', a * .46 - .06, a * .46 + .06, y0 - .06, y1, z + .84, z + .90, .018) # braccioli
        leone(s, 'oro', P_(a * .80, .36, z) @ M.Scale(1.38, 4), -a)
    S('oro', -.34, .34, -.32, .04, z, z + .17, .015); cuscino(s, 'tappeto', (0, -.14, z + .18), .31, .16, .04, (1, 1, 1)) # sgabello

def umbone(s, x, z, y, r, h): # borchia a cupola, chiusa in punta, che guarda verso -y
    s.tornio('oro', [(.001, h)] + [(r * math.sin(a), h * math.cos(a)) for a in (.35, .7, 1.05, 1.35)] + [(r * 1.0, .002), (r * 1.22, .001), (r * 1.22, -.006)], 18, (1.1,) * 3, M.Translation((x, y, z)) @ SU, 0)
def cuscino(s, mat, c, l, p_, h, col, T=None, T0=0): # imbottito, gonfio al centro e basso agli orli
    n = 10; U = [math.sin((i / n - .5) * math.pi) for i in range(n + 1)]; g = lambda u, w: max(0, (1 - abs(u) ** 5) * (1 - abs(w) ** 5)) ** .42; v = []
    for k in (1, -1): v += [(c[0] + u * l * (1 - .035 * abs(w) ** 3), c[1] + w * p_ * (1 - .035 * abs(u) ** 3), c[2] + k * (h if k > 0 else h * .35) * g(u, w)) for w in U for u in U]
    m = n + 1; q = m * m; f = [(j * m + i, j * m + i + 1, (j + 1) * m + i + 1, (j + 1) * m + i) for j in range(n) for i in range(n)]; f += [tuple(q + k for k in x[::-1]) for x in f]; s.add(mat, v, f, [(a[0], a[1]) for a in v], col, T)
def zampa(s, x, y, v=-1): # piede a zampa di leone con quattro dita
    s.palla('oro', (x, y + v * .004, .045), .046, (1.05,) * 3, 10, .95); s.palla('oro', (x, y + v * .030, .026), .036, (1.05,) * 3, 9, .7); [s.palla('oro', (x + d * .0165, y + v * (.060 - .006 * abs(d)), .017), .0165, (1.1,) * 3, 7, .95) for d in (-1.5, -.5, .5, 1.5)]; s.tornio('oro', [(.036, .078), (.046, .084), (.046, .096), (.034, .104)], 12, (1.1,) * 3, P_(x, y), 0)
# ---- natura morta: la fisica (posa) sta in arredi.py
def pagnotta(s, T): s.tornio('pane', [(.001, -.022), (.085, -.022), (.108, -.008), (.100, .012), (.060, .023), (.001, .026)], 14, polvere, T, .03)
RACIMOLI = 6 # un grappolo: sei racimoli snodati lungo il raspo
def racimolo(k): # acini attorno al raspo, larghi in alto e uno solo in punta
    n = (5, 7, 7, 5, 4, 2)[k]; w = (.017, .025, .024, .020, .014, .006)[k]; return [(w * math.cos(b), w * math.sin(b), .006 * math.sin(i * 2.1 + k)) for i in range(n) for b in [TAU * i / n + k * .7]] + ([(0, 0, -.006)] if k in (0, 5) else [])
def natura(s, fermi, frutti, pani=(), uva=()):
    """frutti: [(x, y, z, r)], pani: [(x, y, z)], uva: [(x, y, z, direzione)]. Li lascia cadere e li scolpisce dove si fermano."""
    C, N = [], []; g = __import__('random').Random(7); giro = lambda a: M.Rotation(g.uniform(-a, a), 4, 'X') @ M.Rotation(g.uniform(-a, a), 4, 'Y') @ M.Rotation(g.uniform(0, TAU), 4, 'Z')
    for x, y, z, r in frutti: C.append((sfera_((0, 0, 0), r, 10, .93) + [(r * .36 * math.cos(b), r * .36 * math.sin(b), r * 1.24) for b in np.linspace(0, TAU, 6, endpoint=False)], M.Translation((x, y, z)) @ giro(1.2), .25))
    for x, y, z in pani: C.append(([(r * math.cos(b), r * math.sin(b), h) for r, h in ((.085, -.022), (.108, -.008), (.100, .012), (.060, .023)) for b in np.linspace(0, TAU, 20, endpoint=False)], M.Translation((x, y, z)) @ giro(.25), .3))
    for x, y, z, a in uva:
        b0 = len(C); d = V((math.cos(a), math.sin(a), 0)); Q = d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        for k in range(RACIMOLI): p = V((x, y, z)) + d * (k - 2.5) * .021; C.append(([q for c in racimolo(k) for q in sfera_(c, .0115, 5)], M.Translation(p) @ Q, .05)); k and N.append((b0 + k - 1, b0 + k, p - d * .0105))
    R = posa(fermi, C, N); i = 0
    for f in frutti: melagrana(s, R[i], f[3]); i += 1
    for _ in pani: pagnotta(s, R[i]); i += 1
    for u in uva:
        for k in range(RACIMOLI): [s.palla('frutta', c, .0115, (.045 + .02 * (q % 2), .010, .050 - .012 * (q % 3)), 7, 1, R[i + k]) for q, c in enumerate(racimolo(k))]
        raspo = [R[i + k].translation.copy() for k in range(RACIMOLI)]; raspo = [raspo[0] + (raspo[0] - raspo[1]).normalized() * .035] + raspo; s.tubo('frutta', raspo, .0022, 5, (.10, .075, .025)); i += RACIMOLI

def bombato(s, sag, R=.14, bordo=.03, rosette=True, seg=1): # scudo convesso da una sagoma x,z attorno al centro
    n = len(sag); an = (1, .93, .88, .55, .26, 0.0); v, f, uv = [], [], []
    for k in an:
        for x, z in sag: q = R * (1 - k * k) + (bordo if .9 < k else 0); v.append((x * k, -q, z * k)); uv.append((x * k, z * k))
    for i in range(len(an) - 1): f += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    s.add('oro', v, f, uv, lambda p: (1.02 + .1 * rum(p, 6),) * 3)
def scudo_grande(s): # 1Re 10:16: duecento scudi grandi, a figura intera
    bombato(s, [(-.29, -.56), (0, -.57), (.29, -.56), (.312, -.53), (.318, -.2), (.318, .25)] + [(.318 * math.cos(a), .25 + .32 * math.sin(a)) for a in np.linspace(0, math.pi, 13)[1:-1]] + [(-.318, .25), (-.318, -.2), (-.312, -.53)], .10); umbone(s, 0, 0, -.095, .085, .05); s.tubo('oro', [(.15 * math.cos(a), -.088, .15 * math.sin(a)) for a in np.linspace(0, TAU, 25)], .008, 5, (1.1,) * 3)
    for z in (-.34, .34): umbone(s, 0, z, -.082, .034, .024)
def scudo_piccolo(s): # 1Re 10:17: trecento scudi piccoli, rotondi
    bombato(s, [(.26 * math.cos(TAU * i / 24), .26 * math.sin(TAU * i / 24)) for i in range(24)], .065, .012); fiore(s, 'oro', M.Translation((0, -.062, 0)) @ SU, .11, 8, (1.12,) * 3, .3); umbone(s, 0, 0, -.064, .030, .024)

def coppa(s, T, r=.055, h=.13): s.tornio('oro', [(.001, 0), (r * .62, 0), (r * .5, .012), (r * .2, .03), (r * .2, h * .4), (r * .7, h * .55), (r, h * .8), (r * 1.05, h), (r * .95, h), (r * .8, h * .75), (.001, h * .55)], 12, (1.05,) * 3, T, 0)
def brocca_(s, T, h=.34): s.tornio('oro', [(.001, 0), (h * .18, 0), (h * .16, .012)] + catena([(h * .16, .02), (h * .32, h * .32), (h * .30, h * .55), (h * .12, h * .78), (h * .13, h * .92), (h * .19, h)], 3) + [(h * .15, h), (h * .09, h * .9)], 16, (1.05,) * 3, T, .004); s.tubo('oro', catena([(h * .13, 0, h * .9), (h * .36, 0, h * .88), (h * .40, 0, h * .66), (h * .30, 0, h * .5)], 3), h * .028, 6, (1.05,) * 3, T)
def piatto(s, T, r=.17): s.tornio('oro', [(.001, 0), (r * .6, 0), (r, .03), (r * .97, .036), (r * .6, .010), (.001, .008)], 18, (1.05,) * 3, T, 0)
def gamba(s, x, y, h, av): # piede tornito con fasce d'avorio e zampa di leone
    s.tornio('cedro', [(.030, .10), (.042, .14), (.034, .20), (.034, h * .55), (.05, h * .60), (.036, h * .66), (.045, h)], 10, polvere, P_(x, y), 0); s.tornio('avorio', [(.036, h * .32), (.046, h * .34), (.046, h * .46), (.036, h * .48)], 12, av, P_(x, y), 0); zampa(s, x, y, 1 if y > 0 and h > .5 else -1)
def tavola(s): # 1Re 10:5, 21: la tavola del re, vasellame tutto d'oro
    av = (1.05,) * 3; scatola(s, 'cedro', -1.2, 1.2, -.45, .45, .68, .74, .012, 0, polvere); scatola(s, 'avorio', -1.14, 1.14, -.40, .40, .56, .68, .008, 0, av)
    for x in (-1.08, 1.08):
        for y in (-.35, .35): gamba(s, x, y, .58, av)
    z = .74; scatola(s, 'tappeto', -.95, .95, -.20, .20, z, z + .006, 0)
    for i, x in enumerate((-.9, -.3, .3, .9)):
        for y in (-.31, .31): piatto(s, P_(x, y, z)); coppa(s, P_(x + .22, y * .95, z))
    brocca_(s, P_(-.6, 0, z)); brocca_(s, P_(.62, .02, z, 2.2), .30); s.tornio('oro', [(.001, 0), (.10, 0), (.07, .03), (.05, .06), (.14, .11), (.24, .17), (.23, .175), (.12, .12), (.001, .10)], 20, (1.05,) * 3, P_(0, 0, z), 0)
    F, P, U = [], [], []; fermi = Cosa(); fermi.p = {m: list(c) for m, c in s.p.items()} # tavola e vasellame come sono, prima della frutta
    for i, x in enumerate((-.9, -.3, .3, .9)):
        for y in (-.31, .31):
            if (i + (y > 0)) % 2: P += [(x, y, z + .06), (x + .03, y - .03, z + .13)]
            elif i % 2: F += [(x + .05 * math.cos(a), y + .05 * math.sin(a), z + .09 + .03 * k, .034 + .003 * k) for k, a in enumerate((.3, 2.4, 4.5))]
            else: U += [(x, y - .03, z + .07, .6), (x + .01, y + .03, z + .13, 2.9)]
    for k in range(6): a = k * TAU / 6; F.append((.10 * math.cos(a), .10 * math.sin(a), z + .22 + .012 * k, .038 + .002 * (k % 3)))
    F += [(.03, 0, z + .36, .040), (-.05, .04, z + .46, .037)]; U += [(.12 * math.cos(a), .12 * math.sin(a), z + .50 + .06 * k, a) for k, a in enumerate((.5, 2.6, 4.7))]
    natura(s, [fermi], F, P, U)
def sedia(s): # sedile con pannelli d'avorio traforati, come nei mobili levantini
    av = (1.05,) * 3
    for x in (-.24, .24):
        for y in (-.22, .22): gamba(s, x, y, .44, av)
    scatola(s, 'cedro', -.28, .28, -.26, .26, .42, .47, .01, 0, polvere); cuscino(s, 'tappeto', (0, 0, .485), .25, .23, .055, (1, 1, 1))
    for x in (-.25, .25): s.tubo('cedro', [(x, .24, .44), (x, .28, .75), (x, .33, 1.0)], .024, 8, polvere)
    for z0, z1 in ((.60, .74), (.80, .96)): scatola(s, 'avorio', -.24, .24, -.012, .012, z0, z1, .004, 0, av, M.Translation((0, .285 + (z0 - .6) * .2, 0)))
def letto(s): # "letti d'avorio" (Am 6:4); stoffe colorate (Pr 7:16)
    av = (1.05,) * 3
    for x in (-.58, .58):
        for y in (-1.05, 1.05): gamba(s, x, y, .46, av)
    scatola(s, 'cedro', -.62, .62, -1.1, 1.1, .36, .46, .012, 0, polvere); [scatola(s, 'avorio', x - .012, x + .012, -1.0, 1.0, .345, .475, .004, 0, av) for x in (-.625, .625)]
    scatola(s, 'tela', -.56, .56, -1.0, 1.02, .46, .58, .05, 0, (1.5, 1.45, 1.3)); scatola(s, 'tappeto', -.60, .60, -1.03, .45, .50, .61, .05)
    for x in (-.6, .6): s.tubo('cedro', [(x, 1.06, .40), (x, 1.10, .85), (x, 1.19, 1.10)], .032, 8, polvere); s.palla('oro', (x, 1.20, 1.13), .045, (1.1,) * 3, 10)
    for z0, z1, y in ((.56, .78, 1.075), (.84, 1.04, 1.13)): scatola(s, 'avorio', -.57, .57, y - .014, y + .014, z0, z1, .005, 0, av)
    for x, c in ((-.27, (.9, .35, .4)), (.27, (.4, .45, .9))): cuscino(s, 'tela', (x, .80, .60), .25, .19, .11, c)
def lampada(s): # candeliere di bronzo a tre piedi con lucerna, tipo cipro-fenicio
    for k in range(3): R = M.Rotation(TAU * k / 3, 4, 'Z'); s.tubo('rame', catena([(0, .03, .36), (0, .12, .30), (0, .20, .12), (0, .27, .02), (0, .31, .03)], 3), .018, 7, polvere, R)
    s.tornio('rame', [(.03, .30), (.045, .34), (.022, .40), (.018, 1.16)], 10, polvere, None, 0)
    for z in (.62, .88, 1.12): s.tornio('rame', [(.02, z), (.085, z - .05), (.09, z - .058), (.02, z + .025)], 14, polvere, None, 0)
    s.tornio('rame', [(.001, 1.16), (.05, 1.17), (.15, 1.21), (.155, 1.23), (.14, 1.225), (.05, 1.19), (.001, 1.185)], 18, polvere, None, 0)
def lance(s): # rastrelliera dell'armeria (Isa 22:8)
    for x in (-.85, .85): scatola(s, 'cedro', x - .04, x + .04, -.05, .05, 0, 1.35, .01, 0, polvere); scatola(s, 'cedro', x - .05, x + .05, -.28, .24, 0, .07, .01, 0, polvere)
    for z in (.45, 1.28): scatola(s, 'cedro', -.92, .92, -.06, .06, z, z + .07, .008, 0, polvere)
    for i in range(9): x = -.72 + i * .18; s.tubo('ramo', [(x, -.15, .02), (x, .0, 2.05)], .014, 6, polvere); s.add('rame', [(x, .0, 2.02), (x - .032, .006, 2.12), (x, .012, 2.34), (x + .032, .006, 2.12), (x, -.012, 2.12), (x, .030, 2.12)], [(0, 1, 4), (0, 4, 3), (4, 1, 2), (3, 4, 2), (0, 5, 1), (0, 3, 5), (5, 2, 1), (3, 2, 5)], [(.1, 0), (0, .1), (.1, .3), (.2, .1), (.1, .1), (.1, .1)])
def vasellame(s): # credenza con i vasi d'oro della Casa della Foresta (1Re 10:21)
    for z in (.10, .62, 1.14): scatola(s, 'cedro', -.95, .95, -.24, .24, z, z + .05, .008, 0, polvere); scatola(s, 'avorio', -.93, .93, -.252, -.24, z - .045, z + .03, .002, 0, (1.05,) * 3)
    for x in (-.92, .92):
        for y in (-.21, .21): scatola(s, 'cedro', x - .035, x + .035, y - .035, y + .035, 0, 1.30, .008, 0, polvere)
    for k, z in enumerate((.15, .67, 1.19)):
        for i in range(5):
            x = -.74 + i * .37; t = (i * 2 + k) % 4
            if t == 0: brocca_(s, P_(x, .02, z, i), .36)
            elif t == 1: [coppa(s, P_(x + a, b, z), .05, .13) for a, b in ((-.07, -.08), (.07, -.06), (0, .08))]
            elif t == 2: s.tornio('oro', [(.001, 0), (.08, 0), (.05, .03), (.15, .12), (.17, .17), (.155, .17), (.12, .10), (.001, .05)], 18, (1.05,) * 3, P_(x, 0, z), 0)
            else: piatto(s, P_(x, .10, z + .17) @ SU, .165)
def cofano(s):
    scatola(s, 'cedro', -.5, .5, -.28, .28, .08, .52, .012, 0, polvere); scatola(s, 'cedro', -.53, .53, -.31, .31, .52, .60, .016, 0, polvere)
    for x in (-.45, .45):
        for y in (-.23, .23): scatola(s, 'oro', x - .05, x + .05, y - .05, y + .05, 0, .08, .015)
    for k in (0, math.pi): scatola(s, 'avorio', -.42, .42, -.292, -.276, .15, .45, .004, 0, (1.05,) * 3, P_(0, 0, 0, k))
    s.palla('oro', (0, -.32, .54), .03, (1.1,) * 3, 8)
def cetra(s): # 1Re 10:12: cetre e strumenti a corda
    scatola(s, 'cedro', -.20, .20, -.04, .04, 0, .22, .02, 0, polvere); [s.tubo('cedro', catena([(x * .17, 0, .2), (x * .27, 0, .36), (x * .20, 0, .55), (x * .25, 0, .68)], 4), .017, 7, polvere) for x in (-1, 1)]; s.tubo('avorio', [(-.30, 0, .66), (.30, 0, .66)], .017, 8); fiore(s, 'oro', M.Translation((0, -.042, .11)) @ SU, .05, 8)
    for i in range(8): x = -.13 + i * .037; s.tubo('oro', [(x * .8, -.05, .08), (x, -.018, .66)], .0022, 3)

TUTTI = [capitello, base, loto, balaustra, trono, scudo_grande, scudo_piccolo, tavola, sedia, letto, lampada, lance, vasellame, cofano, cetra]
exec('def lin' + T_.split('def lin')[1].split('OUT, ANT =')[0].replace('../../public/texture', '../../asset/texture').replace("m + '_col.webp'", "{'pietra': 'pietra_tempio'}.get(m, m) + '_col.webp'")); LATI = dict(rame=1.2, oro=1.5, pane=.4, ramo=.5, buio=1., frutta=1., avorio=.3, cedro=2., tappeto=1.6, pietra=5., tela=.2)
exec('OUT, ANT =' + T_.split('OUT, ANT =')[1].replace('min(360, max(60, tot // 12))', 'max(56, tot // 8)'))
