"""Luoghi fuori e dentro le mura: torre e strettoio della vigna (Isa 5:2), aia, sepolcri nella roccia, deposito a pilastri, cisterna. Fronte verso -y, terra a z 0.
python luoghi.py -- <uscita> <anteprima.png|-> [nomi]   Stessi attrezzi di case.py; ogni GLB: una maglia per materia + '<materia>_l' per la distanza."""
import sys, os
QUI = os.path.dirname(os.path.abspath(__file__)); T_ = open(os.path.join(QUI, 'case.py'), encoding='utf8').read()
exec(T_.split("P, F = 'porta'")[0].replace("__file__", "QUI_")) if False else exec(T_.split("P, F = 'porta'")[0])
P, F = 'porta', 'finestra'; LATI.update(roccia=4., grano=1., massi=8.)
def boole(s, mat, pieno, tagli, passo=.5, ruv=.12, sopra=1e9, col=(1, 1, 1)):
    """Roccia viva: parallelepipedo irregolare con vani scavati netti. pieno, tagli: (x0, x1, y0, y1, z0, z1)."""
    def cubo(bm, a, b, c, d, e, f): k = bmesh.ops.create_cube(bm, size=1)['verts']; bmesh.ops.scale(bm, vec=(b - a, d - c, f - e), verts=k); bmesh.ops.translate(bm, vec=((a + b) / 2, (c + d) / 2, (e + f) / 2), verts=k)
    bm = bmesh.new(); cubo(bm, *pieno); p = passo * (2.4 if s.l else 1)
    for ax in range(3):
        a, b = pieno[ax * 2], pieno[ax * 2 + 1]; n = max(1, round((b - a) / p))
        for i in range(1, n): co = [0, 0, 0]; no = [0, 0, 0]; co[ax] = a + (b - a) * i / n; no[ax] = 1; bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no)
    cx, cy = (pieno[0] + pieno[1]) / 2, (pieno[2] + pieno[3]) / 2
    for v in bm.verts:
        q = v.co.copy(); e = max(abs(q.x - cx) / (pieno[1] - pieno[0]), abs(q.y - cy) / (pieno[3] - pieno[2])) * 2; v.co += V((rum(q, .45, 1), rum(q, .45, 2), rum(q, .4, 3) * .8)) * ruv * 3 + V((rum(q, 1.6, 4), rum(q, 1.6, 5), rum(q, 1.6, 6))) * ruv
        if q.z > pieno[5] - .01: v.co.z -= max(0, e - .55) ** 2 * (5 if pieno[5] < 1 else 6.5) * (pieno[5] - max(pieno[4], -1)) * .5
    me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('c', me); bpy.context.collection.objects.link(o); bt = bmesh.new(); [cubo(bt, *t) for t in tagli]; mt = bpy.data.meshes.new('t'); bt.to_mesh(mt); bt.free(); t = bpy.data.objects.new('t', mt); bpy.context.collection.objects.link(t)
    m = o.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = t; m.solver = 'EXACT'; m.use_self = True; r = bmesh.new(); r.from_mesh(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()); bpy.data.objects.remove(o); bpy.data.objects.remove(t)
    bmesh.ops.triangulate(r, faces=[q for q in r.faces if len(q.verts) > 4]); s.da_bm(mat, r, col)
def disco(s, mat, R, z, n, anelli, alt, col, sf=.0, bordo=.12):
    """Superficie tonda appena mossa: alt(r, a) è il rilievo."""
    n = n // (2 if s.l else 1); v, f, uv = [(0, 0, z + alt(0, 0))], [], [(0, 0)]
    for i in range(1, anelli + 1):
        for k in range(n): a = TAU * k / n; r = R * i / anelli * (1 + (bordo * rum((math.cos(a) * 2, math.sin(a) * 2, R), 1, 3) if i == anelli else 0)); x, y = r * math.cos(a), r * math.sin(a); v.append((x, y, z + alt(r, a) - (sf if i == anelli else 0))); uv.append((x, y))
    for k in range(n): f.append((0, 1 + k, 1 + (k + 1) % n))
    for i in range(anelli - 1):
        for k in range(n): a, b = 1 + i * n + k, 1 + i * n + (k + 1) % n; f.append((a, a + n, b + n, b))
    s.add(mat, v, f, uv, col)
def torre(s): # torretta di pietre a secco, capanno del guardiano sul tetto
    s.corpo(-1.9, 1.9, -1.9, 1.9, 3.5, fori=[('s', .5, .04, .85, 1.6, P), ('e', .2, 2.1, .36, .5, F), ('n', 0, 2.2, .36, .5, F), ('o', -.3, 2.1, .36, .5, F)], mat='casa', par=.4); s.tettoia(-1.5, 1.5, -1.3, 1.4, 5.5, [(-1.4, -1.2, 3.5), (1.4, -1.2, 3.5), (-1.4, 1.3, 3.5), (1.4, 1.3, 3.5)], .05); s.pioli(-1.1, -2.0, 0, 3.7)
def strettoio(s): # due vasche nella roccia unite da un canaletto: in alto si pigia, in basso si raccoglie (WOL 1200003550)
    boole(s, 'roccia', (-3.6, 3.6, -2.7, 2.7, -3, .62), [(-2.9, .25, -1.6, 1.7, .22, 2), (1.0, 2.5, -.75, .85, -.75, 2), (.1, 1.1, -.06, .12, .18, 2)], .6, .07)
    # vasche asciutte: la scena è in primavera, si vendemmia a fine estate
    for x, y in ((-3.05, -1.9), (.45, -1.9)): s.ramo((x, y, .3), (x, y, 2.5), .06, .04, 6)
    s.ramo((-3.3, -1.9, 2.42), (.7, -1.9, 2.45), .045, .03, 6); [s.ramo((x, -1.9, 2.42), (x + .05, -1.75, 1.5), .012, .02, 4, passi=2) for x in (-2.2, -1.3, -.5)] # si pigia reggendosi alle corde
def aia(s): # spiazzo tondo battuto, cordolo di pietre, strato di spighe calpestate, mucchi (WOL 1200004389: fino a 15 m)
    R = 7.3; disco(s, 'massi', R, .06, 56, 6, lambda r, a: .03 * rum((r * math.cos(a), r * math.sin(a), 0), .8, 2), (1.05, 1.02, .95), .3, .03)
    n = 30 if s.l else 58
    for k in range(n): a = TAU * k / n + u_(-.02, .02); w = TAU * R / n * .94; c, q = math.cos(a), math.sin(a); z = u_(.2, .36); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', V((v.co.x * u_(.85, 1.1) * .42, v.co.y * w * u_(.9, 1.05), -.35 if v.co.z < 0 else z * u_(.85, 1.1)))) for v in bm.verts]; bmesh.ops.transform(bm, matrix=M.Translation((c * (R + .1), q * (R + .1), 0)) @ M.Rotation(a + u_(-.08, .08), 4, 'Z'), verts=bm.verts); s.da_bm('massi', bm)
    disco(s, 'paglia', 5.1, .1, 48, 9, lambda r, a: (.17 + .09 * rum((r * math.cos(a), r * math.sin(a), 1), 1.1, 5)) * (.35 if 2.5 < r < 3.7 else 1), (1.05, .95, .66), .14)
    def cono(x, y, r, h, mat, col, k=24):
        k = k // (2 if s.l else 1); v, f, uv = [(x, y, h + .1)], [], [(0, 0)]
        for i, (t, q) in enumerate(((.3, .80), (.62, .42), (.88, .10), (1, -.03))):
            for j in range(k): a = TAU * j / k; w = r * t * (1 + .10 * rum((math.cos(a) * 1.5 + x, math.sin(a) * 1.5, t), 1, 7)); v.append((x + w * math.cos(a), y + w * math.sin(a), .1 + h * q)); uv.append((w * math.cos(a), w * math.sin(a)))
        for j in range(k): f.append((0, 1 + j, 1 + (j + 1) % k)); [f.append((1 + i * k + j, 1 + i * k + k + j, 1 + i * k + k + (j + 1) % k, 1 + i * k + (j + 1) % k)) for i in range(3)]
        s.add(mat, v, f, uv, col)
    cono(5.6, 2.6, 1.15, .62, 'paglia', (1.12, .88, .5)); cono(-5.4, 3.0, 1.5, 1.25, 'paglia', (1.1, 1.02, .75)); cono(-3.4, 5.0, 1.0, .8, 'paglia', (1.12, 1.05, .8))
    # Treggia: tavole curvate davanti, tirata dai buoi (Isa 41:15)
    for i in range(4): s.scatola('corteccia', 2.3 + i * .27, 2.55 + i * .27, -.9, .8, .36, .42, .01, (1, .9, .8)); s.scatola('corteccia', 2.3 + i * .27, 2.55 + i * .27, -1.25, -.9, .42, .52, .01, (1, .9, .8))
    for y in (-.5, .45): s.scatola('corteccia', 2.25, 3.4, y, y + .1, .42, .5, .01, (.9, .8, .7))
def sepolcro(s): # fronte tagliata nella roccia, porta bassa, lastra che la chiude
    boole(s, 'roccia', (-3.4, 3.4, -1.9, 4.2, -3, 3.0), [(-1.9, 1.9, -5, -.15, .0, 9), (-.48, .48, -.5, 1.4, .3, 1.35), (-.72, .72, -.3, .08, .25, 1.55)], .62, .2)
    s.scatola('buio', -.5, .5, .55, .6, .28, 1.36); s.scatola('roccia', -1.7, -.58, -.44, -.18, .02, 1.28, .07, (1.1, 1.06, 1), .05); s.scatola('roccia', -.6, .6, -.75, -.14, -.2, .2, .04, (1, 1, 1), .03); s.scatola('roccia', .95, 1.85, -1.6, -.25, -.2, .42, .05, (1, 1, 1), .04)
def sepolcro_re(s): # più ampio, tre ingressi dietro un cortile tagliato nella roccia
    boole(s, 'roccia', (-7.5, 7.5, -3.2, 5.2, -3, 3.9), [(-5.6, 5.6, -8, .1, .0, 9), (-.62, .62, -.5, 2, .3, 2.0), (-3.8, -2.8, -.5, 2, .3, 1.6), (2.8, 3.8, -.5, 2, .3, 1.6), (-4.6, 4.6, -.3, .32, .2, 2.5)], .7, .19)
    for x in (-3.3, 0, 3.3): s.scatola('buio', x - .64, x + .64, .95, 1.0, .28, 2.02)
    for x in (-1.65, 1.65): s.scatola('casa', x - .28, x + .28, -.25, .25, .05, 2.5, .03)
    s.scatola('casa', -4.9, 4.9, -1.1, -.3, -.2, .18, .03)
def deposito(s): # navata centrale più alta fra due ali basse: sale a pilastri usate come depositi o stalle
    for a, b in ((-5.4, -1.75), (1.75, 5.4)): s.corpo(a, b, -8.5, 8.5, 2.75, fori=[('s', (a + b) / 2, .04, 1.1, 1.85, P)] + [('o' if a < 0 else 'e', y, 1.75, .42, .5, F) for y in (-6.4, -3.6, -.8, 2, 4.8, 7)], travi='x', mat='casa')
    s.corpo(-1.75, 1.75, -8.7, 8.7, 4.2, fori=[('s', 0, .04, 1.9, 2.5, P), ('n', 0, 2.9, .6, .6, F)] + [(f, y, 3.3, .6, .42, F) for f in 'oe' for y in (-6.6, -4.2, -1.8, .6, 3, 5.4, 7.6)], travi='x'); s.scatola('casa', -5.2, -3.0, -9.3, -8.5, -1, .45, .05, (1, 1, 1), .04)
def cisterna(s): # vera di un blocco solo, solchi della corda, coperchio scostato
    n = 12 if s.l else 26; prof = [(.62, -.3), (.60, .0), (.56, .42), (.50, .50), (.36, .50), (.31, .42), (.30, -.25)]; v, f, uv = [], [], []
    for i, (r, z) in enumerate(prof):
        for k in range(n): a = TAU * k / n; w = r * (1 + .05 * rum((math.cos(a), math.sin(a), z), 1.3, 3)) + (.03 * max(0, math.cos(a * 5)) ** 8 if 3 <= i <= 5 else 0); v.append((w * math.cos(a), w * math.sin(a), z)); uv.append((a * .6, i * .2))
    for i in range(len(prof) - 1): f += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    s.add('roccia', v, f, uv, (1.1, 1.07, 1)); s.scatola('buio', -.28, .28, -.28, .28, .0, .02); s.scatola('roccia', -1.05, 1.05, -1.05, 1.05, -.5, .03, .05, (1.02, 1, .96), .03); s.scatola('roccia', .62, .74, -.38, .40, .02, .74, .03, (1, 1, 1), .03)
TUTTE = [torre, strettoio, aia, sepolcro, sepolcro_re, deposito, cisterna]
if len(A) > 2: TUTTE = [f for f in TUTTE if f.__name__ in A[2:]]
coda = T_[T_.index("def materia(m):"):].replace("[int(a) for a in A[2:]] or range(len(TUTTE))", "range(len(TUTTE))").replace("casa_{i}.glb", "{TUTTE[i].__name__}.glb").replace("    json.dump(fatti[i], open(f'{OUT}/casa_{i}.json', 'w'))\n", "").replace("(i % 5) * 9.5, (i // 5) * 14, 0", "(i % 4) * 15 - 12, (i // 4) * 17 - 4, 0")
exec(coda)
