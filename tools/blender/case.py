"""Case di Gerusalemme: dieci tipi, ingombro massimo 7,2 x 5,8 m, fronte verso -y (nel glTF +z), terra a z 0, fondazioni fino a -4,2.
blender -b --factory-startup --python case.py -- <uscita> <anteprima.png|-> [numeri]
Ogni GLB: una maglia per materia + '<materia>_l' per la distanza. Scrive anche <uscita>/case.json (tetti liberi, porte)."""
import bpy, bmesh, os, sys, json, math, random, numpy as np
QUI = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(QUI, 'arredi.py'), encoding='utf8').read().split('# ---- vasi')[0])
OUT, ANT = A[0], None if A[1] == '-' else A[1]
LATI = dict(muro=6., casa=4., tetto=4., corteccia=.5, paglia=.8, buio=1., lastre=6.)
BASSO = -4.2
class Casa(Cosa):
    def __init__(s, lontano): super().__init__(); s.l = lontano; s.tetti = []; s.porte = []; s.corpi = []
    def tubo(s, mat, pts, rad, n=8, *a, **k): return super().tubo('corteccia' if mat == 'ramo' else mat, pts, rad, 4 if s.l else n, *a, **k)
    def scatola(s, mat, x0, x1, y0, y1, z0, z1, rag=.0, col=(1, 1, 1), storto=0.):
        """Parallelepipedo a mano: spigoli smussati, facce appena irregolari, proiezione a cubo in metri."""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(x1 - x0, y1 - y0, z1 - z0), verts=bm.verts); bmesh.ops.translate(bm, vec=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), verts=bm.verts)
        if rag and not s.l: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=rag, segments=1, affect='EDGES')
        if storto and not s.l:
            for q in bm.verts: q.co += V((rum(q.co, .9, 1), rum(q.co, .9, 2), rum(q.co, .9, 3))) * storto
        s.da_bm(mat, bm, col)
    def da_bm(s, mat, bm, col=(1, 1, 1)):
        bm.normal_update(); v, f, uv, ix = [], [], [], {}
        for q in bm.faces:
            nn = q.normal; ax = max(range(3), key=lambda i: abs(nn[i])); g = []
            for w in q.verts:
                k = (w.index, ax, round(nn.x, 1), round(nn.y, 1), round(nn.z, 1)) if False else (id(w), ax)
                if k not in ix: ix[k] = len(v); p = w.co; v.append(p.copy()); uv.append([(p.y, p.z), (p.x, p.z), (p.x, p.y)][ax])
                g.append(ix[k])
            f.append(tuple(g))
        s.add(mat, v, f, uv, col); bm.free()
    def corpo(s, x0, x1, y0, y1, h, base=0., fori=(), par=.62, mat='muro', fond=True, travi='x', sopra=False):
        """Muro pieno con parapetto e tetto incassato. fori: (faccia n/s/e/o, centro, quota, larghezza, altezza, 'porta'|'finestra'|'nicchia')."""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(x1 - x0, y1 - y0, h + par - base), verts=bm.verts); bmesh.ops.translate(bm, vec=((x0 + x1) / 2, (y0 + y1) / 2, (h + par + base) / 2), verts=bm.verts)
        tagli = [(x0 + .3, x1 - .3, y0 + .3, y1 - .3, h, h + 3)]; sp = .32
        for fc, c, z, w, a, t in fori:
            p = .24 if t == 'finestra' else .30; e = .06
            tagli.append({'s': (c - w / 2, c + w / 2, y0 - e, y0 + p, z, z + a), 'n': (c - w / 2, c + w / 2, y1 - p, y1 + e, z, z + a), 'o': (x0 - e, x0 + p, c - w / 2, c + w / 2, z, z + a), 'e': (x1 - p, x1 + e, c - w / 2, c + w / 2, z, z + a)}[fc])
        if not s.l:
            bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > .1 or min(v.co.z for v in e.verts) > h], offset=.11, segments=2, affect='EDGES')
            for ax, a, b, d in ((0, x0, x1, .8), (1, y0, y1, .8), (2, base, h + par, .8)):
                n = max(1, round((b - a) / d))
                for i in range(1, n): co = [0, 0, 0]; no = [0, 0, 0]; co[ax] = a + (b - a) * i / n; no[ax] = 1; bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no)
        me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('c', me); bpy.context.collection.objects.link(o)
        # con la distanza: solo il tetto incassato, le aperture diventano riquadri scuri
        bt = bmesh.new()
        for a, b, c, d, e, f in (tagli[:1] if s.l else tagli):
            k = bmesh.ops.create_cube(bt, size=1)['verts']; bmesh.ops.scale(bt, vec=(b - a, d - c, f - e), verts=k); bmesh.ops.translate(bt, vec=((a + b) / 2, (c + d) / 2, (e + f) / 2), verts=k)
        mt = bpy.data.meshes.new('t'); bt.to_mesh(mt); bt.free(); t = bpy.data.objects.new('t', mt); bpy.context.collection.objects.link(t)
        m = o.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = t; m.solver = 'EXACT'; m.use_self = True
        dg = bpy.context.evaluated_depsgraph_get(); r = bmesh.new(); r.from_mesh(o.evaluated_get(dg).to_mesh()); bpy.data.objects.remove(o); bpy.data.objects.remove(t)
        bmesh.ops.remove_doubles(r, verts=r.verts[:], dist=.004)
        tet = [q for q in r.faces if q.normal.z > .9 and abs(q.calc_center_median().z - h) < .02]
        bmesh.ops.triangulate(r, faces=[q for q in r.faces if len(q.verts) > 4])
        bmesh.ops.delete(r, geom=[q for q in r.faces if q.normal.z > .9 and abs(q.calc_center_median().z - h) < .02 and x0 + .25 < q.calc_center_median().x < x1 - .25 and y0 + .25 < q.calc_center_median().y < y1 - .25], context='FACES')
        if not s.l:
            for q in r.verts: # mano del muratore: onde larghe, parapetto consumato, spalle appena rastremate
                p = q.co.copy(); q.co += V((rum(p, .55, 1), rum(p, .55, 2), 0)) * .055 + V((rum(p, 1.7, 3), rum(p, 1.7, 4), 0)) * .018
                if p.z > h + par * .5: q.co.z += -.03 - .16 * abs(rum((p.x, p.y, 0), .75, 5)) + .05 * rum(p, 2.2, 6)
        s.da_bm(mat, r); s.scatola('tetto', x0 + .27, x1 - .27, y0 + .27, y1 - .27, h - .1, h + .03)
        for fc, c, z, w, a, t in fori: s.apertura(fc, c, z, w, a, t, x0, x1, y0, y1)
        if fond: s.fondo(x0, x1, y0, y1, base)
        zt = h - .30
        if not s.l: # teste delle travi del solaio, irregolari, dal lato giusto
            u = (y0 if travi == 'x' else x0) + .45
            while u < (y1 if travi == 'x' else x1) - .3:
                r_ = u_(.055, .085); l0, l1 = u_(.16, .42), u_(.16, .42)
                for lato, fuori in ((0, l0), (1, l1)):
                    q = (x0, x1)[lato] if travi == 'x' else (y0, y1)[lato]; sg = (-1, 1)[lato]; a, b = q - sg * .15, q + sg * fuori; dz = u_(-.03, .03)
                    s.tubo('ramo', [(a, u, zt + dz), (b, u + u_(-.02, .02), zt + dz - .015)] if travi == 'x' else [(u, a, zt + dz), (u + u_(-.02, .02), b, zt + dz - .015)], [r_, r_ * .93], 7, (.95, .88, .8))
                u += u_(.55, .95)
        if not sopra: s.tetti.append([round(k, 2) for k in (x0 + .35, x1 - .35, h + .03, -(y1 - .35), -(y0 + .35))])
    def fondo(s, x0, x1, y0, y1, top):
        """Zoccolo di pietrame a scarpa: sui pendii diventa un piano basso con feritoie e una porta sul retro."""
        bm = bmesh.new(); k = .22; q = [bm.verts.new((a + (k if a > 0 else -k) * t if False else a + (.10 + .28 * t) * sx, b + (.10 + .28 * t) * sy, z)) for z, t in ((BASSO, 1), (top + .28, 0)) for a, b, sx, sy in ((x0, y0, -.35, -.35), (x1, y0, .35, -.35), (x1, y1, .35, .35), (x0, y1, -.35, .35))]
        for i in range(4): j = (i + 1) % 4; bm.faces.new((q[i], q[j], q[4 + j], q[4 + i]))
        bm.faces.new(q[4:])
        if not s.l:
            for ax, a, b, d in ((0, x0, x1, .9), (1, y0, y1, .9), (2, BASSO, top, .7)):
                n = max(1, round((b - a) / d))
                for i in range(1, n): co = [0, 0, 0]; no = [0, 0, 0]; co[ax] = a + (b - a) * i / n; no[ax] = 1; bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no)
            for w in bm.verts:
                p = w.co.copy(); w.co += V((rum(p, .8, 7), rum(p, .8, 8), 0)) * .09 + V((0, 0, (.22 * rum((p.x, p.y, 0), .9, 9)) if p.z > top + .2 else 0))
        s.da_bm('casa', bm)
        for x in np.arange(x0 + 1.1, x1 - .7, 1.9): s.apertura('n', float(x), -1.75, .34, .42, 'feritoia', x0, x1, y0, y1 + .16)
        for y in np.arange(y0 + 1.2, y1 - .8, 2.1): [s.apertura(f, float(y), -1.75, .32, .42, 'feritoia', x0 - .16, x1 + .16, y0, y1) for f in 'eo']
    def apertura(s, fc, c, z, w, a, t, x0, x1, y0, y1):
        # sistema locale: u lungo il muro, d verso l'esterno
        O = {'s': lambda u, d: (u, y0 - d), 'n': lambda u, d: (u, y1 + d), 'e': lambda u, d: (x1 + d, u), 'o': lambda u, d: (x0 - d, u)}[fc]
        def sc(mat, u0, u1, d0, d1, z0, z1, rag=0, col=(1, 1, 1), storto=0): p, q = O(u0, d0), O(u1, d1); s.scatola(mat, min(p[0], q[0]), max(p[0], q[0]), min(p[1], q[1]), max(p[1], q[1]), z0, z1, rag, col, storto)
        u0, u1 = c - w / 2, c + w / 2; leg = (1.0, .9, .8)
        if s.l: sc('buio', u0, u1, -.05, .035, z, z + a); (t != 'feritoia') and sc('corteccia', u0 - .2, u1 + .2, -.05, .07, z + a, z + a + .16, 0, leg); return
        if t == 'feritoia': sc('buio', u0, u1, -.3, .02, z, z + a); sc('casa', u0 - .14, u1 + .14, -.1, .07, z + a, z + a + .15, .03); return
        fondo = -.24 if t == 'finestra' else -.30
        sc('buio', u0 - .02, u1 + .02, fondo - .02, fondo + .015, z, z + a)
        sc('corteccia', u0 - u_(.18, .30), u1 + u_(.18, .30), -.24, u_(.03, .07), z + a - .01, z + a + u_(.13, .19), .02, leg, .03) # architrave
        if t == 'finestra':
            n = max(3, int(w / .13)); [s.tubo('ramo', [O(u0 + (i + .5) * w / n, -.09) + (z - .03,), O(u0 + (i + .5) * w / n + u_(-.01, .01), -.09) + (z + a + .03,)], .017, 5, leg) for i in range(n)]
            [s.tubo('ramo', [O(u0 - .03, -.075) + (q,), O(u1 + .03, -.075) + (q,)], .019, 5, leg) for q in (z + a * .32, z + a * .7)]
            sc('casa', u0 - .1, u1 + .1, -.18, .06, z - .11, z + .005, .03, (1, 1, 1), .02)
        elif t == 'porta': # battente di tavole, socchiuso a caso
            ap = random.Random(int(c * 97 + x0 * 31 + z * 7)).random() < .35; L = w - .06; n = 5
            if ap: # aperto verso l'interno: si vede solo il buio e il taglio del battente
                sc('corteccia', u0 + .02, u0 + .08, -.29, -.05, z + .03, z + a - .03, .01, leg)
            else:
                for i in range(n): sc('corteccia', u0 + .03 + L * i / n + .006, u0 + .03 + L * (i + 1) / n - .006, -.21, -.165 + u_(0, .012), z + .03 + u_(0, .02), z + a - .03 - u_(0, .03), .006, tuple(k * u_(.72, 1.05) for k in leg))
                for q in (.25, a - .4): sc('corteccia', u0 + .05, u1 - .05, -.17, -.125, z + q, z + q + .13, .01, tuple(k * .8 for k in leg))
            sc('casa', u0 - .22, u1 + .22, -.25, .34, z - .16, z + .035, .04, (1.05, 1.03, 1), .03); s.porte.append([round(k, 2) for k in (*O(c, 0), z)])
    def scala_pietra(s, x, y, dx, dy, z0, z1, l=.95, n=None):
        """Scala esterna piena, addossata; parte da (x, y) e sale lungo (dx, dy)."""
        n = n or max(3, round((z1 - z0) / .25)); p = .29
        for i in range(n):
            a = i * p; z = z0 + (z1 - z0) * (i + 1) / n
            if dx: s.scatola('casa', min(x + dx * a, x + dx * (a + p + .03)), max(x + dx * a, x + dx * (a + p + .03)), y, y + l, BASSO if i % 1 == 0 else z0, z, .03, (1, 1, 1), .03)
            else: s.scatola('casa', x, x + l, min(y + dy * a, y + dy * (a + p + .03)), max(y + dy * a, y + dy * (a + p + .03)), BASSO, z, .03, (1, 1, 1), .03)
        return n * p
    def muretto(s, x0, x1, y0, y1, h, base=BASSO): s.muro_basso(x0, x1, y0, y1, h, base)
    def muro_basso(s, x0, x1, y0, y1, h, base):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(x1 - x0, y1 - y0, h - base), verts=bm.verts); bmesh.ops.translate(bm, vec=((x0 + x1) / 2, (y0 + y1) / 2, (h + base) / 2), verts=bm.verts)
        if not s.l:
            bmesh.ops.bevel(bm, geom=[e for e in bm.edges if max(v.co.z for v in e.verts) > h - .01], offset=.06, segments=1, affect='EDGES')
            for ax, a, b in ((0, x0, x1), (1, y0, y1)):
                n = max(1, round((b - a) / .5))
                for i in range(1, n): co = [0, 0, 0]; no = [0, 0, 0]; co[ax] = a + (b - a) * i / n; no[ax] = 1; bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no)
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, .3), plane_no=(0, 0, 1))
            for w in bm.verts: p = w.co.copy(); w.co += V((rum(p, 1.1, 1), rum(p, 1.1, 2), 0)) * .07 + V((0, 0, .16 * rum((p.x, p.y, 0), 1.3, 5) if p.z > h - .1 else 0))
        s.da_bm('casa', bm)
    def tettoia(s, x0, x1, y0, y1, z, pali, pend=.0, fitto=True):
        """Frasche su pali: pali = [(x, y, z di base)]."""
        for x, y, b in pali: s.ramo((x, y, b), (x + u_(-.04, .04), y + u_(-.04, .04), z), .06, .04, 6)
        for y in (y0 + .1, y1 - .1): s.ramo((x0 - .15, y, z + pend * (y - y0)), (x1 + .15, y, z + pend * (y - y0)), .05, .05, 6)
        if s.l: s.scatola('paglia', x0 - .1, x1 + .1, y0 - .15, y1 + .1, z + .05, z + .16, 0, (.85, .8, .62)); return
        for i in range(int((x1 - x0) / .32) + 1): x = x0 + i * .32 + u_(-.05, .05); s.ramo((x, y0 - u_(.1, .35), z + .07), (x + u_(-.08, .08), y1 + u_(.05, .25), z + .07 + pend * (y1 - y0)), u_(.018, .03), .06, 5, passi=3)
        nu, nv = 10, 8; g = u_(0, 50) # strato di canne e fronde secche, bordo sfrangiato
        def fn(a, b): x = x0 - .12 + (x1 - x0 + .24) * a; y = y0 - .22 + (y1 - y0 + .35) * b; o = .10 * rum((a * 5, b * 5, g), 1); return (x + (.12 * rum((b * 9, g, 1)) if a in (0, 1) else 0), y + (.22 * rum((a * 9, g, 2)) if b in (0, 1) else 0), z + .13 + o * .6 + pend * (y - y0) - (.07 if b == 0 else 0))
        s.telo('paglia', fn, nu, nv, x1 - x0, y1 - y0, lambda a, b: (.85, .80, .62))
        for i in range(26): x, y = u_(x0, x1), u_(y0 - .1, y1); a = u_(-.5, .5) + (0 if rnd.random() < .7 else 1.57); L = u_(.5, 1.1); s.ramo((x - math.sin(a) * L / 2, y - math.cos(a) * L / 2, z + .17 + u_(0, .05)), (x + math.sin(a) * L / 2, y + math.cos(a) * L / 2, z + .19 + u_(-.03, .05)), .011, .05, 3, (1.0, .95, .7), 2)
    def pioli(s, x, y, z0, z1, verso=(0, -1)):
        d = V((verso[0], verso[1], 0)); t = V((-d.y, d.x, 0)); b = V((x, y, 0)) + d * (z1 - z0) * .27
        for k in (-.22, .22): s.ramo(tuple(b + t * k + V((0, 0, z0))), tuple(V((x, y, 0)) + t * k * .85 + V((0, 0, z1 + .55)) - d * .1), .03, .03, 5)
        n = int((z1 - z0) / .32)
        if not s.l: [s.ramo(tuple(b.lerp(V((x, y, 0)), i / n) + t * -.27 + V((0, 0, z0 + (z1 - z0) * i / n))), tuple(b.lerp(V((x, y, 0)), i / n) + t * .27 + V((0, 0, z0 + (z1 - z0) * i / n))), .02, .01, 5, passi=2) for i in range(1, n + 1)]
P, F = 'porta', 'finestra'
def c0(s): # un piano, panca di pietra, capanno di frasche sul tetto
    s.corpo(-3.5, 3.5, -2.8, 2.8, 2.95, fori=[('s', .9, .04, .95, 1.85, P), ('s', -1.6, 1.45, .55, .62, F), ('s', 2.55, 1.6, .45, .5, F), ('o', .6, 1.6, .5, .55, F), ('e', -.6, 1.6, .5, .55, F), ('n', 1.2, 1.7, .5, .5, F)])
    s.scatola('casa', -3.1, -.5, -3.22, -2.75, -1, .42, .05, (1, 1, 1), .05); s.tettoia(-3., -.3, -.2, 2.3, 4.95, [(-2.9, -.1, 2.95), (-.4, -.1, 2.95), (-2.9, 2.2, 2.95), (-.4, 2.2, 2.95)])
def c1(s): # due piani a elle, terrazza e scala esterna sul fianco
    s.corpo(-3.5, 3.2, -2.8, 2.8, 2.85, fori=[('s', 1.5, .04, .95, 1.85, P), ('s', -1.7, 1.5, .55, .6, F), ('n', -1.4, 1.6, .5, .5, F), ('o', 0, 1.6, .5, .5, F)])
    s.corpo(-3.5, -.2, -2.3, 2.8, 5.45, base=2.7, fori=[('s', -1.9, 4.0, .6, .7, F), ('e', .5, 2.89, .8, 1.75, P), ('o', .4, 4.1, .5, .55, F), ('n', -1.8, 4.1, .5, .55, F)], fond=False, travi='y', sopra=False)
    s.scala_pietra(3.12, 2.7, 0, -1, 0, 2.85, .75, 12)
def c2(s): # cortile aperto sulla via dietro un muretto, due ali
    s.corpo(-3.5, .3, -2.8, 2.8, 3.0, fori=[('s', -2.3, 1.5, .55, .6, F), ('e', -1.2, .04, .9, 1.8, P), ('o', .2, 1.6, .5, .5, F), ('n', -1.5, 1.6, .5, .5, F)])
    s.corpo(.3, 3.5, .7, 2.8, 2.5, fori=[('s', 2.0, .04, .85, 1.75, P), ('n', 2, 1.4, .45, .45, F)], par=.45); s.muro_basso(.3, 1.1, -2.8, -2.45, 1.7, BASSO); s.muro_basso(2.1, 3.5, -2.8, -2.45, 1.75, BASSO); s.muro_basso(3.16, 3.5, -2.45, .7, 1.7, BASSO); s.scatola('tetto', .3, 3.2, -2.8, .75, -4, .03)
    s.scatola('corteccia', 1.05, 2.15, -2.75, -2.5, 1.72, 1.9, .02, (1, .9, .8), .03); s.pioli(2.9, .66, .03, 2.5); s.tettoia(.5, 2.0, -.9, .6, 2.25, [(.6, -.8, 0), (1.95, -.8, 0)], .08)
def c3(s): # casa stretta e alta
    s.corpo(-2.6, 2.6, -2.6, 2.6, 2.75, fori=[('s', -1.0, .04, .95, 1.85, P), ('s', 1.3, 1.5, .5, .6, F), ('e', 0, 1.6, .5, .5, F), ('n', 0, 1.6, .5, .5, F)], sopra=True, par=.05)
    s.corpo(-2.55, 2.55, -2.55, 2.55, 5.35, base=2.7, fori=[('s', -1.0, 3.9, .6, .75, F), ('s', 1.2, 3.9, .6, .75, F), ('e', .8, 4., .5, .6, F), ('o', -.6, 4., .5, .6, F), ('n', .7, 4., .5, .6, F)], fond=False, travi='y')
    s.scatola('casa', .3, 2.4, -3.0, -2.55, -1, .45, .05, (1, 1, 1), .05); s.muro_basso(2.6, 3.4, 1.9, 2.25, 1.6, BASSO)
def c4(s): # portico di pali e frasche sulla fronte
    s.corpo(-3.5, 3.5, -1.5, 2.8, 2.95, fori=[('s', 0, .20, .95, 1.85, P), ('s', -2.2, 1.55, .55, .6, F), ('s', 2.2, 1.55, .55, .6, F), ('o', .6, 1.6, .5, .5, F), ('e', .6, 1.6, .5, .5, F), ('n', -.8, 1.6, .5, .5, F)])
    s.scatola('casa', -3.5, 3.5, -2.85, -1.4, -4, .16, .06, (1, 1, 1), .05); s.tettoia(-3.4, 3.4, -2.75, -1.5, 2.45, [(-3.2, -2.65, .1), (-1.1, -2.65, .1), (1.1, -2.65, .1), (3.2, -2.65, .1)], .1); s.pioli(3.52, 1.5, 0, 2.95, (1, 0))
def c5(s): # tre volumi a gradoni con corte d'angolo
    s.corpo(-3.5, -.3, -2.8, 2.8, 2.75, fori=[('s', -1.9, .04, .95, 1.85, P), ('o', -.6, 1.55, .5, .5, F), ('n', -2, 1.5, .5, .5, F)])
    s.corpo(-.3, 3.5, -.5, 2.8, 3.6, fori=[('s', 1.0, .04, .85, 1.8, P), ('s', 2.6, 1.7, .5, .6, F), ('e', 1.2, 1.7, .5, .5, F)], travi='y')
    s.corpo(.9, 3.5, .4, 2.8, 5.9, base=3.5, fori=[('s', 2.3, 4.5, .55, .65, F), ('o', 1.6, 3.65, .75, 1.6, P), ('n', 2.2, 4.5, .5, .55, F), ('e', 1.6, 4.5, .5, .55, F)], fond=False)
    s.muro_basso(3.16, 3.5, -2.8, -.5, 1.5, BASSO); s.muro_basso(1.2, 3.5, -2.8, -2.45, 1.45, BASSO); s.scatola('tetto', -.35, 3.2, -2.8, -.45, -4, .03); s.pioli(-.1, -.55, .03, 3.6)
def c6(s): # due botteghe con panca e tettoia, tetto lungo
    s.corpo(-3.55, 3.55, -2.2, 2.7, 2.9, fori=[('s', -2.0, .04, 1.25, 1.9, 'nicchia'), ('s', 1.5, .04, 1.25, 1.9, 'nicchia'), ('s', -.25, 1.6, .5, .55, F), ('o', .3, 1.6, .5, .5, F), ('n', 1.6, 1.6, .5, .5, F), ('n', -1.6, 1.6, .5, .5, F)])
    s.scatola('casa', -1.2, .7, -2.7, -2.15, -1, .5, .05, (1, 1, 1), .05); s.tettoia(-3.3, 3.3, -2.8, -2.15, 2.35, [(-3.2, -2.72, 0), (-.25, -2.72, 0), (3.2, -2.72, 0)], .12)
def c7(s): # casa a quattro vani: corpo di fondo alto, davanti basso con terrazza
    s.corpo(-3.5, 3.5, .5, 2.8, 5.3, fori=[('n', -1.6, 4, .5, .6, F), ('n', 1.6, 4, .5, .6, F), ('s', -1.3, 2.74, .8, 1.75, P), ('s', 1.4, 3.8, .6, .7, F), ('o', 1.6, 4, .5, .6, F), ('e', 1.6, 4, .5, .6, F), ('n', 0, 1.5, .45, .5, F)], travi='y')
    s.corpo(-3.45, 3.45, -2.8, .55, 2.7, fori=[('s', 0, .04, 1.0, 1.9, P), ('s', -2.1, 1.5, .55, .6, F), ('s', 2.1, 1.5, .55, .6, F), ('o', -1.2, 1.5, .5, .5, F), ('e', -1.2, 1.5, .5, .5, F)])
    s.tettoia(.6, 3.0, -.9, .5, 4.6, [(.7, -.8, 2.7), (2.9, -.8, 2.7)], .06)
def c8(s): # tutta in pietrame, bassa, con stalla e muretto
    s.corpo(-3.5, 1.2, -2.8, 2.6, 2.6, fori=[('s', -.4, .04, .9, 1.75, P), ('s', -2.3, 1.4, .5, .5, F), ('o', 0, 1.5, .45, .45, F), ('n', -1, 1.5, .45, .45, F)], mat='casa'); s.corpo(1.2, 3.5, -.6, 2.6, 2.15, fori=[('s', 2.35, .04, 1.1, 1.6, 'nicchia')], par=.3, mat='casa')
    s.muro_basso(1.2, 1.5, -2.8, -2.45, 1.1, BASSO); s.muro_basso(2.5, 3.5, -2.8, -2.45, 1.1, BASSO); s.muro_basso(3.18, 3.5, -2.45, -.6, 1.15, BASSO); s.scatola('tetto', 1.2, 3.2, -2.8, -.55, -4, .02); s.scala_pietra(-3.4, 2.55, 1, 0, 0, 2.6, .6, 10)
def c9(s): # casa agiata: due piani, loggia di legno, camera alta sul tetto
    s.corpo(-3.5, 3.5, -2.0, 2.8, 2.9, fori=[('s', -.2, .04, 1.05, 1.95, P), ('s', -2.3, 1.5, .55, .65, F), ('s', 2.2, 1.5, .55, .65, F), ('e', .5, 1.6, .5, .55, F), ('o', .5, 1.6, .5, .55, F)], sopra=True, par=.05)
    s.corpo(-3.45, 3.45, -1.95, 2.75, 5.6, base=2.85, fori=[('s', -.2, 3.0, .85, 1.8, P), ('s', -2.3, 4.0, .6, .75, F), ('s', 2.2, 4.0, .6, .75, F), ('e', .5, 4.1, .5, .6, F), ('o', .5, 4.1, .5, .6, F), ('n', -1.7, 4.1, .5, .6, F), ('n', 1.7, 4.1, .5, .6, F)], fond=False, travi='y')
    s.corpo(1.0, 3.4, .4, 2.7, 7.7, base=5.5, fori=[('o', 1.6, 5.66, .75, 1.6, P), ('s', 2.2, 6.5, .5, .55, F), ('e', 1.6, 6.5, .5, .55, F)], fond=False, par=.4)
    for x in (-3.3, -1.1, 1.1, 3.3): s.ramo((x, -2.75, -.3), (x, -2.75, 4.95), .075, .03, 7)
    s.scatola('corteccia', -3.5, 3.5, -2.85, -1.95, 2.72, 2.84, .01, (1, .9, .8), .01); s.ramo((-3.5, -2.75, 3.75), (3.5, -2.75, 3.75), .045, .03, 6)
    if not s.l: [s.ramo((x, -2.75, 2.8), (x, -2.75, 3.75), .022, .01, 4, passi=2) for x in np.arange(-3.1, 3.3, .3)]
    s.tettoia(-3.4, 3.4, -2.8, -1.95, 4.95, [], .1)
def c10(s): # recinto di pietrame dietro casa, aperto verso la casa (+z nel glTF)
    s.muro_basso(-3.1, 3.1, 2.6, 2.95, 1.55, -2.6); s.muro_basso(-3.1, -2.76, -2.9, 2.6, 1.5, -2.6); s.muro_basso(2.76, 3.1, -2.9, 2.6, 1.45, -2.6)
TUTTE = [c0, c1, c2, c3, c4, c5, c6, c7, c8, c9, c10]
def materia(m):
    mt = bpy.data.materials.get(m)
    if mt: return mt
    mt = bpy.data.materials.new(m); mt.use_nodes = True; t = mt.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .9; c = t.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'Color'; p = os.path.join(QUI, '../../public/texture', {'muro': 'muro_casa', 'tetto': 'intonaco', 'corteccia': 'ramo', 'lastre': 'lastricato'}.get(m, m) + '_col.webp')
    if ANT and os.path.exists(p): i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(p, check_existing=True); x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; t.links.new(i.outputs[0], x.inputs[6]); t.links.new(c.outputs[0], x.inputs[7]); t.links.new(x.outputs[2], b.inputs['Base Color'])
    else: t.links.new(c.outputs[0], b.inputs['Base Color'])
    return mt
def monta(s, coda):
    V_, F_, k, ris = [], [], 0, []
    for m in s.p.values(): V_ += m[0]; F_ += [tuple(i + k for i in q) for q in m[1]]; k += len(m[0])
    bvh = BVHTree.FromPolygons(V_, F_); N = 24; dirs = [V((math.sqrt(1 - z * z) * math.cos(i * 2.39996), math.sqrt(1 - z * z) * math.sin(i * 2.39996), z)) for i in range(N) for z in [1 - (i + .5) / N]]
    for mt, (v, f, uv, col) in s.p.items():
        me = bpy.data.meshes.new(mt + coda); me.from_pydata(v, [], f); me.update()
        if mt in ('corteccia', 'paglia'): me.shade_smooth()
        else: me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(38))
        ul = me.uv_layers.new(name='UVMap'); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); ul.data.foreach_set('uv', (np.array(uv, float) / LATI[mt])[vi].astype(np.float32).ravel()); ao = []
        for p, n in zip(me.vertices, [q.vector.copy() for q in me.vertex_normals]):
            q = V((0, 0, 1)).rotation_difference(n); c = p.co + n * .02; h = sum(1 - x[3] / 1.3 for x in (bvh.ray_cast(c, q @ d, 1.3) for d in dirs) if x[0]) / N; t = min(1, max(0, (p.co.z + .1) / .9)); ao.append(max(.32, 1 - .85 * h) * (.86 + .14 * t if p.co.z > -.1 else 1))
        C = np.clip(np.array(col, float), 0, 1.2) * np.array(ao)[:, None]; me.attributes.new('Color', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[np.clip(C, 0, 1), np.ones(len(C))].astype(np.float32).ravel()); me.color_attributes.active_color_name = 'Color'; me.materials.append(materia(mt)); o = bpy.data.objects.new(mt + coda, me); bpy.context.collection.objects.link(o); ris.append(o)
    return ris
bpy.ops.wm.read_factory_settings(use_empty=True); os.makedirs(OUT, exist_ok=True); scelte = [int(a) for a in A[2:]] or range(len(TUTTE)); fatti = {}
for i in scelte:
    ris = []
    for l in (False, True):
        rnd.seed(100 + i); s = Casa(l); TUTTE[i](s); ris += monta(s, '_l' if l else '')
        if not l: fatti[i] = {'tetti': s.tetti, 'porte': [[p[0], -p[1], p[2]] for p in s.porte]}
    for x in bpy.data.objects: x.select_set(x in ris)
    bpy.context.view_layer.objects.active = ris[0]; bpy.ops.export_scene.gltf(filepath=f'{OUT}/casa_{i}.glb', use_selection=True, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='PLACEHOLDER')
    tri = lambda c: sum(len(p.vertices) - 2 for o in ris if o.name.split('.')[0].endswith('_l') == c for p in o.data.polygons); print('FATTO', i, tri(False), '->', tri(True), flush=True)
    json.dump(fatti[i], open(f'{OUT}/casa_{i}.json', 'w'))
    for o in ris:
        if ANT and not o.name.split('.')[0].endswith('_l'): o.matrix_world = M.Translation(((i % 5) * 9.5, (i // 5) * 14, 0))
        else: bpy.data.objects.remove(o)
if ANT:
    sc = bpy.context.scene; me = bpy.data.meshes.new('t'); me.from_pydata([(-60, -60, 0), (100, -60, 0), (100, 100, 0), (-60, 100, 0)], [], [(0, 1, 2, 3)]); t = bpy.data.objects.new('t', me); sc.collection.objects.link(t); g = bpy.data.materials.new('g'); g.use_nodes = True; next(n for n in g.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (.34, .27, .18, 1); me.materials.append(g)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.5, .66, .92, 1); bg.inputs[1].default_value = 1; l = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); l.data.energy = 6; l.rotation_euler = (.8, .1, -.7); sc.collection.objects.link(l)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.lens = 38; c.location = (12, -27, 19); c.rotation_euler = ((V((19, 5, 1)) - c.location).to_track_quat('-Z', 'Y')).to_euler(); sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = True
    try: q = bpy.context.preferences.addons['cycles'].preferences; q.compute_device_type = 'OPTIX'; q.get_devices(); [setattr(d, 'use', True) for d in q.devices]; sc.cycles.device = 'GPU'
    except Exception as e: print(e)
    sc.render.resolution_x, sc.render.resolution_y = 1700, 900; sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = .3; sc.render.filepath = ANT; bpy.ops.render.render(write_still=True)
