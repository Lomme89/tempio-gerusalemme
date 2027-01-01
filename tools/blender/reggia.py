"""Arredi e membrature dei palazzi di Davide e Salomone. METRI, z in alto, fronte verso -y (in three.js: +z).
blender -b --factory-startup --python reggia.py -- <uscita> <anteprima.png|-> [nomi]
Fonti e ipotesi: docs/FONTI.md, "Palazzi reali". Leoni, disegni e forme degli oggetti sono illustrativi."""
import os, sys; QUI = os.path.dirname(os.path.abspath(__file__)); T_ = open(os.path.join(QUI, 'arredi.py'), encoding='utf8').read(); S_ = open(os.path.join(QUI, 'sacri.py'), encoding='utf8').read()
exec(T_.split('# ---- vasi')[0].replace('V((.13, .27, .95))', 'V((.02, 1, .03))')); exec('def scatola' + S_.split('def scatola')[1].split('def pannello')[0]); exec('def fiore' + S_.split('def fiore')[1].split('def calice')[0])
P_ = lambda x=0, y=0, z=0, r=0: M.Translation((x, y, z)) @ M.Rotation(r, 4, 'Z')
SU = M.Rotation(math.pi / 2, 4, 'X')  # piano x,y -> x,z, con la faccia verso -y
polvere = lambda p: tuple(c * (.9 + .2 * rum(p, 3.)) for c in (1, 1, 1))

def maglia(s, mat, pezzi, vox, tri, col, T=None):
    """Fonde palle e tubi in un corpo unico (voxel), lo liscia e lo riduce a `tri` triangoli."""
    bm = bmesh.new()
    for a, b, ra, rb in pezzi:
        a, b = V(a), V(b); n = max(2, int((b - a).length / (min(ra, rb) * .35)) + 1)
        for i in range(n): t = i / (n - 1); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=ra + (rb - ra) * t, matrix=M.Translation(a.lerp(b, t)))
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(o)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = vox; q = o.modifiers.new('s', 'SMOOTH'); q.iterations = 5; q.factor = .5; d = o.modifiers.new('d', 'DECIMATE'); dg = bpy.context.evaluated_depsgraph_get(); n = len(o.evaluated_get(dg).data.polygons); d.ratio = 1; bpy.context.view_layer.update()
    e = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); k = sum(len(p.vertices) - 2 for p in e.polygons); d.ratio = min(1, tri / k); bpy.context.view_layer.update(); e = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    return s.add(mat, [v.co.copy() for v in e.vertices], [tuple(p.vertices) for p in e.polygons], [(v.co.y + v.co.x * .3, v.co.z) for v in e.vertices], col, T)

def leone(s, mat, T, tri=1500): # in piedi, guarda verso -y; 0,62 m di lunghezza, 0,58 di altezza
    p = [((0, -.14, .36), (0, .20, .345), .105, .088), ((0, .20, .345), (0, .26, .33), .09, .075), ((0, -.15, .36), (0, -.205, .47), .128, .135), # tronco e criniera
         ((0, -.20, .47), (0, -.27, .50), .098, .070), ((0, -.29, .492), (0, -.375, .468), .056, .040), ((0, -.29, .455), (0, -.350, .438), .040, .030), ((0, -.13, .47), (0, -.08, .41), .11, .10), ((0, -.19, .34), (0, -.20, .30), .10, .07)]
    for x in (-1, 1): p += [((x * .062, -.17, .32), (x * .066, -.17, .14), .046, .032), ((x * .066, -.17, .14), (x * .066, -.175, .035), .030, .030), ((x * .066, -.18, .03), (x * .066, -.215, .026), .034, .026),
        ((x * .062, .21, .31), (x * .068, .19, .19), .060, .040), ((x * .068, .19, .19), (x * .068, .235, .10), .034, .026), ((x * .068, .235, .10), (x * .068, .225, .03), .026, .028), ((x * .068, .225, .028), (x * .068, .185, .024), .032, .025), ((x * .062, -.215, .565), (x * .066, -.215, .58), .024, .018)]
    p += [((0, .29, .35), (0, .335, .25), .018, .015), ((0, .335, .25), (0, .33, .12), .015, .014), ((0, .33, .12), (0, .345, .09), .024, .020)]
    maglia(s, mat, p, .0105, tri, lambda q: tuple(c * (.82 + .30 * liscia(.02, .5, q.z) + .22 * rum(q, 24.) * liscia(-.05, -.16, q.y) * liscia(.28, .4, q.z)) for c in (1, 1, 1)), T)
    for g, (n, rr, y, lu) in enumerate(((13, .112, -.262, .075), (15, .138, -.205, .085), (15, .142, -.140, .085))): # criniera a ciocche, in tre giri attorno al muso
        for i in range(n):
            a = TAU * (i + .5 * (g % 2)) / n; d = V((math.cos(a), 0, math.sin(a))); c = V((0, y, .475 - .012 * g)) + d * rr * .86; k = lu * (1.25 if math.sin(a) < 0 else 1)
            s.tubo(mat, [c - d * .02 + V((0, -.012, 0)), c + d * .022 + V((0, .018, 0)), c + d * .024 + V((0, k, -.022))], [.016, .023, .004], 5, lambda q: (.80 + .25 * rum(q, 30),) * 3, T)
    for x in (-1, 1): s.palla('buio', (x * .034, -.340, .508), .008, (.5, .5, .5), 6, 1, T)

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
        for x in (-1, 1): leone(s, 'oro', P_(x * (W - .22), -fr + i * G + .25, (i + 1) * A, 0) @ M.Scale(.86, 4))
    pt = [(-.72, -fr - 1.2, .012), (.72, -fr - 1.2, .012)]; v, uv = [], [] # passatoia
    for y, h in [(-fr - 2.4, .012), (-fr - .012, .012)] + [q for i in range(6) for q in ((-fr + i * G - .034, (i + 1) * A + .012), (-fr + (i + 1) * G - .034, (i + 1) * A + .012))]: l = (uv[-1][1] + math.hypot(y - v[-1][1], h - v[-1][2])) if v else 0; v += [(-.72, y, h), (.72, y, h)]; uv += [(0, l), (1.44, l)]
    s.add('tappeto', v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(v) // 2 - 1)], uv)
    S = lambda *a, **k: scatola(s, *a, **k); y0, y1 = .16, .86 # seggio
    S('avorio', -.44, .44, y0, y1, z + .10, z + .50, .01, 0, av)
    for x in (-.44, .44):
        for y in (y0, y1): S('oro', x - .05, x + .05, y - .05, y + .05, z, z + .54, .01); s.tornio('oro', [(.03, 0), (.07, .02), (.075, .06), (.05, .09)], 12, (1.1,) * 3, P_(x, y, z), 0)
    S('oro', -.50, .50, y0 - .04, y1 + .04, z + .50, z + .56, .01); S('tappeto', -.42, .42, y0, y1 - .04, z + .555, z + .64, .035)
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
        leone(s, 'oro', P_(a * .80, .36, z) @ M.Scale(1.45, 4), 2600)
    S('oro', -.34, .34, -.32, .04, z, z + .17, .015); S('tappeto', -.31, .31, -.30, .02, z + .165, z + .20, .015) # sgabello

def bombato(s, sag, R=.14, bordo=.03, rosette=True, seg=1): # scudo convesso da una sagoma x,z attorno al centro
    n = len(sag); an = (1, .93, .88, .55, .26, 0.0); v, f, uv = [], [], []
    for k in an:
        for x, z in sag: q = R * (1 - k * k) + (bordo if .9 < k else 0); v.append((x * k, -q, z * k)); uv.append((x * k, z * k))
    for i in range(len(an) - 1): f += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    s.add('oro', v, f, uv, lambda p: (1.02 + .1 * rum(p, 6),) * 3)
def scudo_grande(s): # 1Re 10:16: duecento scudi grandi, a figura intera
    bombato(s, [(-.30, -.56), (.0, -.57), (.30, -.56), (.315, -.2), (.315, .28), (.27, .42), (.16, .53), (0, .57), (-.16, .53), (-.27, .42), (-.315, .28), (-.315, -.2)], .10); borchia(s, 'oro', (0, -.10, 0), (0, -1, 0), .085, (1.1,) * 3, None, 10, .7)
    for z in (-.34, .34): borchia(s, 'oro', (0, -.07, z), (0, -1, 0), .035, (1.1,) * 3, None, 7)
def scudo_piccolo(s): # 1Re 10:17: trecento scudi piccoli, rotondi
    bombato(s, [(.26 * math.cos(TAU * i / 16), .26 * math.sin(TAU * i / 16)) for i in range(16)], .065, .012); fiore(s, 'oro', M.Translation((0, -.062, 0)) @ SU, .11, 8, (1.12,) * 3, .3)

def coppa(s, T, r=.055, h=.13): s.tornio('oro', [(.001, 0), (r * .62, 0), (r * .5, .012), (r * .2, .03), (r * .2, h * .4), (r * .7, h * .55), (r, h * .8), (r * 1.05, h), (r * .95, h), (r * .8, h * .75), (.001, h * .55)], 12, (1.05,) * 3, T, 0)
def brocca_(s, T, h=.34): s.tornio('oro', [(.001, 0), (h * .18, 0), (h * .16, .012)] + catena([(h * .16, .02), (h * .32, h * .32), (h * .30, h * .55), (h * .12, h * .78), (h * .13, h * .92), (h * .19, h)], 3) + [(h * .15, h), (h * .09, h * .9)], 16, (1.05,) * 3, T, .004); s.tubo('oro', catena([(h * .13, 0, h * .9), (h * .36, 0, h * .88), (h * .40, 0, h * .66), (h * .30, 0, h * .5)], 3), h * .028, 6, (1.05,) * 3, T)
def piatto(s, T, r=.17): s.tornio('oro', [(.001, 0), (r * .6, 0), (r, .03), (r * .97, .036), (r * .6, .010), (.001, .008)], 18, (1.05,) * 3, T, 0)
def gamba(s, x, y, h, av): # piede tornito con fasce d'avorio e zampa di leone
    s.tornio('cedro', [(.030, .10), (.042, .14), (.034, .20), (.034, h * .55), (.05, h * .60), (.036, h * .66), (.045, h)], 10, polvere, P_(x, y), 0); s.tornio('avorio', [(.036, h * .32), (.046, h * .34), (.046, h * .46), (.036, h * .48)], 12, av, P_(x, y), 0); scatola(s, 'oro', x - .045, x + .045, y - .06, y + .045, 0, .10, .02)
def tavola(s): # 1Re 10:5, 21: la tavola del re, vasellame tutto d'oro
    av = (1.05,) * 3; scatola(s, 'cedro', -1.2, 1.2, -.45, .45, .68, .74, .012, 0, polvere); scatola(s, 'avorio', -1.14, 1.14, -.40, .40, .56, .68, .008, 0, av)
    for x in (-1.08, 1.08):
        for y in (-.35, .35): gamba(s, x, y, .58, av)
    z = .74; scatola(s, 'tappeto', -.95, .95, -.20, .20, z, z + .006, 0)
    for i, x in enumerate((-.9, -.3, .3, .9)):
        for y in (-.31, .31): piatto(s, P_(x, y, z)); coppa(s, P_(x + .22, y * .95, z))
        for y in (-.31, .31):
            if (i + (y > 0)) % 2: s.tornio('pane', [(.001, 0), (.10, 0), (.115, .02), (.09, .045), (.001, .05)], 12, polvere, P_(x, y, z + .01), .03)
            else: [s.palla('frutta', (x + .06 * math.cos(a), y + .06 * math.sin(a), z + .04 + .02 * (k > 4)), .032, (.42, .10, .09) if k % 2 else (.34, .24, .09), 7) for k, a in enumerate(np.linspace(0, 5.2, 6))]
    brocca_(s, P_(-.6, 0, z)); brocca_(s, P_(.62, .02, z, 2.2), .30); s.tornio('oro', [(.001, 0), (.10, 0), (.07, .03), (.05, .06), (.14, .11), (.24, .17), (.23, .175), (.12, .12), (.001, .10)], 20, (1.05,) * 3, P_(0, 0, z), 0)
    for k in range(16): a = k * 2.4; r = .04 + .15 * (k / 16); s.palla('frutta', (r * math.cos(a), r * math.sin(a), z + .20 + .05 * (1 - k / 16)), .038, ((.45, .09, .08), (.20, .09, .22), (.42, .30, .10))[k % 3], 8)
def sedia(s): # sedile con pannelli d'avorio traforati, come nei mobili levantini
    av = (1.05,) * 3
    for x in (-.24, .24):
        for y in (-.22, .22): gamba(s, x, y, .44, av)
    scatola(s, 'cedro', -.28, .28, -.26, .26, .42, .47, .01, 0, polvere); scatola(s, 'tappeto', -.25, .25, -.23, .23, .465, .53, .03)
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
    for x, c in ((-.27, (.9, .35, .4)), (.27, (.4, .45, .9))): s.sasso('tela', (x, .80, .655), (.25, .19, .10), int(x * 9) + 5, 3, .02, 0, c, None, 0, .42)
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
