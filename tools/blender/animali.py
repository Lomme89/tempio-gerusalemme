"""Capre, pecore e asini (cortili, strade, pascolo): volumi anatomici fusi, tinte del manto nei vertici, corna, orecchie, coda e some. Fronte verso -y.
blender -b --factory-startup --python animali.py -- <uscita> <anteprima.png|-> [nomi]"""
import os, sys; QUI = os.path.dirname(os.path.abspath(__file__)); T_ = open(os.path.join(QUI, 'arredi.py'), encoding='utf8').read(); exec(T_.split('TUTTI = [')[0])
def ell(c, r, rot=0.): # ellissoide; rot = inclinazione nel piano di lato
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=1); K = M.Translation(V(c)) @ M.Rotation(rot, 4, 'Y') @ M.Diagonal((*r, 1)); v = [K @ q.co for q in bm.verts]; f = [tuple(x.index for x in q.verts) for q in bm.faces]; bm.free(); return v, f
def arto(P): # catena di (x, y, z, r)
    s = Cosa(); Q = catena(P, 4); s.tubo('a', [q[:3] for q in Q], [max(.004, q[3]) for q in Q], 12); d = s.p['a']; return d[0], d[1]
def fondi(parti, passo, facce, lana=None):
    vv, ff = [], []
    for v, f in parti: k = len(vv); vv += v; ff += [tuple(i + k for i in q) for q in f]
    me = bpy.data.meshes.new('b'); me.from_pydata(vv, [], ff); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('b', me); bpy.context.collection.objects.link(o)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = passo; s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = 7
    if lana: # bioccoli di lana: rigonfi a cellule, solo su corpo e collo
        dg = bpy.context.evaluated_depsgraph_get(); m2 = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = m2; no = [q.vector.copy() for q in m2.vertex_normals]
        for p, n in zip(m2.vertices, no): q = p.co + V((rum(p.co, 9, 1), rum(p.co, 9, 5), rum(p.co, 9, 8))) * .035; dd = noise.voronoi(q / .042)[0]; p.co = p.co + n * lana(p.co) * (.020 * (1 - min(1, dd[0] * 1.5) ** 2) + .010 * rum(p.co, 5, 2))
        m2.update(); s = o.modifiers.new('s', 'SMOOTH'); s.factor = .4; s.iterations = 1
    d = o.modifiers.new('d', 'DECIMATE'); dg = bpy.context.evaluated_depsgraph_get(); n = len(bpy.data.meshes.new_from_object(o.evaluated_get(dg)).polygons) * 2; d.ratio = min(1, facce / n); dg = bpy.context.evaluated_depsgraph_get(); e = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); return e
def pelle(s, e, tinta, T): # UV: i peli scendono lungo il corpo; proiezione dal lato dominante
    vv, uv, ff, co, ix = [], [], [], [], {}; no = [q.vector.copy() for q in e.vertex_normals]
    for p in e.polygons:
        n = p.normal; ax = max(range(3), key=lambda i: abs(n[i]) * (1, 1.5, .9)[i]); g = []
        for i in p.vertices:
            if (i, ax) not in ix: ix[(i, ax)] = len(vv); q = e.vertices[i].co; vv.append(q.copy()); uv.append([(q.y, q.z), (q.x, q.z), (q.y, q.x)][ax]); co.append(tinta(q, no[i]))
            g.append(ix[(i, ax)])
        ff.append(tuple(g))
    it = iter(co); s.add('manto', vv, ff, uv, lambda p: next(it), T); s.nor = getattr(s, 'nor', []) + [None]
G90 = M.Rotation(-math.pi / 2, 4, 'Z') # x avanti -> -y
def foglia(s, mat, a, b, w, su, col, T, piega=.3): # orecchio: lancia incavata
    a, b, su = V(a), V(b), V(su).normalized(); d = b - a; t = d.cross(su).normalized(); v, f = [], []; n = 7
    for i in range(n + 1): r = i / n; la = w * math.sin(math.pi * min(1, .12 + .88 * r) ** .8) ; c = a + d * r + su * .10 * d.length * math.sin(math.pi * r); [v.append(c + t * la * e + su * la * piega * abs(e)) for e in (-1, -.5, 0, .5, 1)]
    s.add(mat, v, [(i * 5 + j, i * 5 + j + 1, i * 5 + j + 6, i * 5 + j + 5) for i in range(n) for j in range(4)], [(p.x, p.z) for p in v], col, T)
def ciuffo(s, pts, r, col, T, n=9): # setole: coda, barba, criniera
    for i in range(n): a = u_(0, TAU); k = u_(.2, 1) * r; Q = [V(p) + V((math.cos(a) * k * (j / (len(pts) - 1)), math.sin(a) * k * (j / (len(pts) - 1)), 0)) for j, p in enumerate(pts)]; s.tubo('manto', Q, [r * .34 * (1 - j / (len(Q) - 1)) + .001 for j in range(len(Q))], 4, col, T)
def occhi(s, c, dy, r, T): [s.tornio('buio', [(.001, -r), (r * .8, -r * .6), (r, 0), (r * .8, r * .6), (.001, r)], 10, (.06, .05, .04), T @ M.Translation(V((c[0], y, c[2]))), 0) for y in (-dy, dy)]
def capra_base(s, posa, tinta, corna=1., pecora=False):
    lana = .5 if pecora else 0; g = .035 if pecora else 0; zb = -.335 if posa == 'giace' else 0
    P = [ell((.22, 0, .52 + zb), (.17 + g, .115 + g, .165 + g)), ell((0, 0, .515 + zb), (.25 + g, .135 + g, .155 + g)), ell((-.25, 0, .545 + zb), (.165 + g, .115 + g, .145 + g)), ell((.19, 0, .625 + zb), (.12, .055 + g, .07 + g)), ell((-.02, 0, .45 + zb), (.21, .12 + g, .125)), ell((-.04, 0, .605 + zb), (.27, .07 + g, .062 + g))]
    if posa == 'bruca': nk = [(.27, 0, .60, .115 + g), (.42, 0, .47, .080 + g), (.525, 0, .30, .058 + g * .7)]; T0, T1 = V((.545, 0, .235)), V((.605, 0, .055)); 
    else: nk = [(.26, 0, .59 + zb, .115 + g), (.38, 0, .70 + zb, .080 + g), (.455, 0, .845 + zb, .058 + g * .7)]; T0, T1 = V((.485, 0, .875 + zb)), V((.645, 0, .775 + zb))
    P += [arto(nk)]; d = (T1 - T0); su = V((-d.z, 0, d.x)).normalized(); su = su if su.z > 0 or posa == 'bruca' else -su; f = d.normalized(); ang = -math.atan2(d.z, d.x)
    P += [ell(T0, (.072, .048, .058), ang), ell(T0 + d * .45, (.075, .036, .043), ang), ell(T1 - f * .02, (.042, .026, .029), ang), ell(T0 + d * .25 - su * .02, (.06, .034, .034), ang)]
    if posa == 'giace':
        for y in (-1, 1): P += [ell((.20, .10 * y, .14), (.09, .055, .10)), ell((-.24, .115 * y, .13), (.14, .06, .115), .2)]
        P += [arto([(.20, .11, .10, .045), (.33, .13, .055, .032), (.30, .15, .035, .026), (.17, .165, .025, .021), (.10, .17, .022, .023)]), arto([(.20, -.11, .11, .045), (.30, -.12, .06, .032), (.40, -.125, .035, .026), (.50, -.12, .028, .021), (.56, -.115, .022, .023)])]
        P += [arto([(-.22, .13, .10, .07), (-.08, .17, .055, .045), (-.12, .20, .035, .030), (-.22, .21, .03, .024), (-.10, .215, .022, .022), (-.03, .215, .02, .023)]), arto([(-.22, -.12, .10, .07), (-.10, -.17, .05, .045), (-.16, -.19, .033, .028), (-.06, -.20, .022, .022)])]
    else:
        o_ = .05 if posa == 'bruca' else 0
        for y, a, b in ((.075, .03 + o_, 0), (-.075, -.03, .05)):
            P += [ell((.225 + a * .3, y, .46), (.07, .045, .13)), arto([(.225 + a * .3, y, .44, .055), (.21 + a * .6, y, .335, .037), (.222 + a, y, .205, .0255), (.216 + a, y, .10, .0165), (.218 + a, y, .055, .020), (.235 + a, y, .008, .024)])]
            P += [ell((-.27 + b * .3, y * .95, .47), (.105, .055, .14), .3), arto([(-.27 + b * .3, y, .44, .085), (-.215 + b * .6, y, .35, .055), (-.325 + b, y, .235, .0265), (-.315 + b, y, .10, .0175), (-.31 + b, y, .055, .021), (-.292 + b, y, .008, .025)])]
        if not pecora: P.append(ell((-.16, 0, .345), (.065, .055, .05)))
    e = fondi(P, .008 if pecora else .009, 9000 if pecora else 4000, (lambda p: liscia(.27, .36, p.z) * liscia(.085, .13, (p - T0 - d * .3).length)) if pecora else None); T = G90; pelle(s, e, tinta(T0, T1, zb), T); chi = tinta(T0, T1, zb)
    c0 = chi(T0 + V((0, .04, 0)), V((0, 1, 0))); occhi(s, T0 + d * .18 + su * .018, .041, .0095, T)
    for y in (-1, 1):
        base = T0 - f * .035 + su * .022 + V((0, .040 * y, 0)); foglia(s, 'manto', base, base + V((.0, .085 * y, -.02)) - su * (.10 if not pecora else .03) + f * .03, .030, V((0, 0, 1)) if posa != 'bruca' else su, tuple(x * .85 for x in c0), T)
        if corna and not pecora:
            b0 = T0 - f * .03 + su * .045 + V((0, .020 * y, 0)); C_ = catena([(*b0, .0145), (*(b0 + su * .07 - f * .03 + V((0, .008 * y, 0))), .0125), (*(b0 + su * .115 - f * .10 + V((0, .022 * y, 0))), .009), (*(b0 + su * .11 - f * .175 + V((0, .038 * y, 0))), .002)], 4); s.tubo('basalto', [q[:3] for q in C_], [q[3] * (1 + .10 * (i % 2)) * corna for i, q in enumerate(C_)], 8, (1.25, 1.05, .85), T)
    zc = .60 + zb; cd = chi(V((-.3, 0, zc)), V((0, 0, 1)))
    if pecora: ciuffo(s, [(-.42, 0, zc), (-.47, 0, zc - .05), (-.48, 0, zc - .20), (-.475, 0, zc - .30)], .045, cd, T, 12)
    else: ciuffo(s, [(-.40, 0, zc), (-.45, 0, zc + .05), (-.50, 0, zc + .06), (-.545, 0, zc + .03)], .028, cd, T, 10); ciuffo(s, [T0 + d * .55 - su * .035, T0 + d * .6 - su * .07 , T0 + d * .62 - su * .11 + V((0, 0, -.02))], .012, tuple(x * .8 for x in c0), T, 7)
def macchie(base, scuro, chiaro, seme, quota=.05):
    def f(T0, T1, zb):
        def c(p, n):
            t = liscia(-.02, .10, rum(p, 2.6, seme) + quota); k = misto(base, scuro, t); k = misto(k, chiaro, .75 * liscia(.0, -.5, n.z) * liscia(.52 + zb, .42 + zb, p.z)); k = misto(k, scuro, .7 * liscia(.20, .10, p.z) * (zb == 0)); k = misto(k, (.10, .085, .07), liscia(.045, .030, p.z) * (zb == 0)); m = (p - T1).length; k = misto(k, chiaro, .7 * liscia(.075, .045, m)); k = misto(k, (.16, .10, .09), liscia(.030, .016, m)); g = .88 + .3 * rum(p, 9, 2); return tuple(x * g for x in k)
        return c
    return f
BRUNA, NERA, FULVA, BIANCA = (.42, .27, .17), (.085, .065, .055), (.62, .44, .29), (.98, .90, .78)
def capra(s): capra_base(s, 'bruca', macchie(FULVA, BRUNA, BIANCA, 3))
def capra_nera(s): capra_base(s, 'giace', macchie(NERA, (.20, .10, .06), (.30, .22, .17), 5, -.02))
def capra_bianca(s): capra_base(s, 'ritta', macchie(BIANCA, BRUNA, BIANCA, 11, -.03), .9)
def lanosa(T0, T1, zb):
    def c(p, n): h = liscia(.10, .055, (p - T0).length); k = misto((1.02, .92, .77), (.66, .55, .42), liscia(-.1, .4, rum(p, 5, 4)) * .5 + .5 * liscia(.42, .25, p.z)); k = misto(k, (.36, .28, .21), max(h * .9, liscia(.13, .07, (p - T1).length), liscia(.30, .20, p.z))); return tuple(x * (.85 + .35 * rum(p, 16, 2)) for x in misto(k, (.12, .10, .08), liscia(.045, .03, p.z)))
    return c
def pecora(s): capra_base(s, 'bruca', lanosa, 0, True)
def pecora_b(s): capra_base(s, 'ritta', lanosa, 0, True)
def asino_base(s, soma, basso=False): # 1,08 m al garrese
    P = [ell((.40, 0, .83), (.22, .165, .235)), ell((.02, 0, .82), (.40, .205, .225)), ell((-.40, 0, .87), (.25, .185, .215)), ell((.33, 0, 1.00), (.17, .075, .09)), ell((-.36, 0, 1.0), (.18, .10, .09)), ell((0, 0, .73), (.33, .18, .18)), ell((-.02, 0, .985), (.40, .10, .062))]
    if basso: nk, T0, T1 = [(.46, 0, .93, .175), (.67, 0, .87, .125), (.86, 0, .74, .09)], V((.93, 0, .68)), V((1.09, 0, .335))
    else: nk, T0, T1 = [(.44, 0, .93, .175), (.60, 0, 1.10, .125), (.74, 0, 1.26, .09)], V((.80, 0, 1.285)), V((1.09, 0, 1.00))
    P.append(arto(nk)); d = T1 - T0; f = d.normalized(); su = V((-f.z, 0, f.x)); ang = -math.atan2(d.z, d.x)
    P += [ell(T0, (.125, .078, .098), ang), ell(T0 + d * .22 - su * .02, (.12, .068, .095), ang), ell(T0 + d * .55, (.13, .050, .060), ang), ell(T1 - f * .035, (.068, .050, .056), ang), ell(T0 + d * .12 + su * .05, (.08, .066, .03), ang)]
    for y, a, b in ((.115, .05, -.05), (-.115, -.04, .06)):
        P += [ell((.38, y, .74), (.11, .07, .19)), arto([(.38, y, .70, .085), (.36 + a * .5, y, .54, .056), (.375 + a, y, .355, .043), (.37 + a, y, .20, .0265), (.375 + a, y, .125, .034), (.40 + a, y, .065, .031), (.41 + a, y, .008, .043)])]
        P += [ell((-.42, y * 1.0, .76), (.17, .085, .22), .3), arto([(-.42, y, .72, .13), (-.35 + b * .5, y, .57, .083), (-.50 + b, y, .40, .046), (-.485 + b, y, .22, .030), (-.475 + b, y, .13, .036), (-.45 + b, y, .065, .032), (-.438 + b, y, .008, .044)])]
    e = fondi(P, .014, 5200); T = G90
    def tinta(p, n):
        k = misto((.44, .375, .32), (.33, .27, .225), liscia(-.1, .4, rum(p, 2.2, 6))); k = misto(k, (.86, .80, .70), .9 * liscia(.76, .62, p.z) * liscia(.13, .02, abs(p.y)) * (p.x < .6) * (p.z > .45)); k = misto(k, (.09, .07, .06), .85 * liscia(.022, .010, abs(p.y)) * (n.z > .4) * (p.x < .75)); k = misto(k, (.09, .07, .06), .8 * liscia(.035, .015, abs(p.x - .33 - .1 * rum((p.z, 0, 0), 2))) * (p.z > .80)); m = (p - T1).length; k = misto(k, (.92, .86, .78), .92 * liscia(.17, .10, m)); k = misto(k, (.17, .14, .13), liscia(.055, .035, m)); o_ = (V((p.x, 0, p.z)) - (T0 + d * .20 + su * .03)).length; k = misto(k, (.90, .84, .75), .85 * liscia(.052, .03, o_)); k = misto(k, (.10, .085, .075), liscia(.06, .045, p.z)); return tuple(x * (.86 + .34 * rum(p, 8, 2)) for x in k)
    pelle(s, e, tinta, T); occhi(s, T0 + d * .20 + su * .03, .066, .017, T)
    for y in (-1, 1):
        b0 = T0 - f * .05 + su * .07 + V((0, .045 * y, 0)); foglia(s, 'manto', b0, b0 + su * .19 - f * .13 + V((0, .07 * y, .04)), .038, f, (.36, .30, .25), T, .55); s.tornio('buio', [(.001, .004), (.011, .002), (.013, 0)], 8, (.04, .03, .03), T @ M.Translation(T1 + f * .018 + su * .008 + V((0, .028 * y, 0))) @ V((0, 0, 1)).rotation_difference(V((f.x, y * .7, f.z))).to_matrix().to_4x4(), 0)
    N_ = catena([(.30, 0, 1.06)] + [(p[0] - .07 * (1 if basso else .8), 0, p[2] + p[3] * (.98 if basso else .85)) for p in nk[1:]] + [tuple(T0 - f * .05 + su * .09)], 9)
    for p in N_: # criniera corta e ritta
        for k in range(3): s.tubo('manto', [V(p) + V((0, u_(-.014, .014), -.03)), V(p) + V((u_(-.03, .02), u_(-.02, .02), .035)), V(p) + V((u_(-.05, .02), u_(-.03, .03), .085))], [.013, .010, .002], 4, (.13, .105, .09), T)
    s.tubo('manto', [(-.62, 0, .97), (-.68, 0, .90), (-.69, 0, .74), (-.685, 0, .60)], [.024, .022, .016, .012], 7, (.36, .30, .25), T); ciuffo(s, [(-.685, 0, .62), (-.69, 0, .52), (-.685, 0, .38), (-.68, 0, .30)], .035, (.12, .10, .085), T, 14)
    if soma: # panno, basto di corde e due ceste
        def panno(u, w): a = (w - .5) * 2.5; r = .245 + .012 * rum((u * 6, w * 8, 0), 1.); return V((-.30 + .56 * u, r * .95 * math.sin(a), .815 + r * 1.04 * math.cos(a) + .012 * (1 - abs(u - .5))))
        s.telo('tela', panno, 10, 20, .56, .7, lambda u, w: misto((.50, .22, .16), (.80, .70, .55), 1 if int(u * 9) % 3 == 0 else 0), T)
        for y in (-1, 1):
            q = Cosa(); cesta(q, .15, .20, .40, pancia=.03, manici=0); [grano(q, .185, .36, .04, 200)] if y > 0 else None
            K = T @ M.Translation(V((-.02, .43 * y, .56))) @ M.Rotation(-.10 * y, 4, 'X')
            for m_, (v, f_, uv, co) in q.p.items(): it = iter(co); s.add(m_, v, f_, uv, lambda p: next(it), K)
        for x in (-.16, .12): s.tubo('ramo', [V((x, .24 * math.sin(a) * (1.03 if abs(a) < 1.2 else 1.12), .82 + .262 * math.cos(a))) for a in np.linspace(-1.55, 1.55, 13)], .011, 6, (1.3, 1.1, .8), T); [s.tubo('ramo', [(x, .27 * y, .84), (x, .30 * y, .97), (x * .6, .42 * y, .955)], .010, 6, (1.3, 1.1, .8), T) for y in (-1, 1)]
    h = T0 + d * .62; s.tubo('ramo', [h + su * .062 * math.cos(a) + V((0, .056 * math.sin(a), 0)) for a in np.linspace(0, TAU, 15)], .008, 6, (1.3, 1.1, .8), T); s.tubo('ramo', catena([tuple(h - su * .06), tuple(h - su * .10 - V((.12, 0, .16))), (.62, .10, .80), (.45, .19, 1.0), (.20, .14, 1.05)], 5), .008, 6, (1.3, 1.1, .8), T)
def asino(s): asino_base(s, True)
def asino_b(s): asino_base(s, False, True)
TUTTI = [capra, capra_nera, capra_bianca, pecora, pecora_b, asino, asino_b]
exec('LATI =' + T_.split('LATI =')[1].split('OUT, ANT =')[0].replace("('tela', 'paglia', 'vimini', 'argilla', 'buio')", "('tela', 'vimini', 'buio')")); LATI['manto'] = .3
exec('OUT, ANT =' + T_.split('OUT, ANT =')[1].replace('meta = min(360, max(60, tot // 12))', 'meta = max(420, tot // 14)'))
