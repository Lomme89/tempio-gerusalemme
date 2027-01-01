"""Oggetti d'uso (vasi, ceste, forni, telai...), proporzioni misurate sulle tavole 14-18. Metri, z in alto, base a z 0.
blender -b --factory-startup --python arredi.py -- <uscita> <anteprima.png|-> [nomi]   Ogni GLB: una maglia per materia + '<materia>_l' per la distanza."""
import bpy, bmesh, math, os, random, sys, numpy as np
from mathutils import Vector as V, Matrix as M, noise, Euler
from mathutils.bvhtree import BVHTree
A = sys.argv[sys.argv.index('--') + 1:]; TAU = math.tau
rnd = random.Random(7); u_ = rnd.uniform
def misto(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b))
def liscia(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def rum(p, f=1., s=0): return noise.noise(V(p) * f + V((s * 7.3, s * 3.1, s)))
def catena(P, n=5): # Catmull-Rom su tuple qualsiasi
    A_ = [np.array(p, float) for p in P]; A_ = [2 * A_[0] - A_[1]] + A_ + [2 * A_[-1] - A_[-2]]; o = []
    for a, b, c, d in zip(A_, A_[1:], A_[2:], A_[3:]): o += [.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for t in np.arange(n) / n]
    return [tuple(q) for q in o + [A_[-2]]]
class Cosa:
    def __init__(s): s.p = {}
    def add(s, mat, v, f, uv, col=(1, 1, 1), T=None):
        """uv: una coppia per vertice; col: colore o funzione(punto)."""
        d = s.p.setdefault(mat, ([], [], [], [])); k = len(d[0]); v = [V(q) for q in v]; d[3].extend([col(q) if callable(col) else col for q in v]); d[0].extend([T @ q for q in v] if T else v); d[1].extend([tuple(i + k for i in q) for q in f]); d[2].extend(uv); return s
    def tornio(s, mat, prof, seg=28, col=(1, 1, 1), T=None, storto=.012, seme=0, trama=None):
        v, f, uv = [], [], []; n = seg + 1; l = 0; R = max(p[0] for p in prof)
        for i, (r, z) in enumerate(prof):
            if i: l += math.hypot(r - prof[i - 1][0], z - prof[i - 1][1])
            for j in range(n): a = TAU * (j % seg) / seg; k = r * (1 + storto * rum((math.cos(a), math.sin(a), z * 2), 1.4, seme) * 2) + (trama(i, j) if trama else 0); v.append((k * math.cos(a), k * math.sin(a), z)); uv.append((TAU * R * j / seg, l))
        for i in range(len(prof) - 1):
            for j in range(seg): f.append((i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j))
        return s.add(mat, v, f, uv, col, T)
    def tubo(s, mat, pts, rad, n=8, col=(1, 1, 1), T=None, nodi=0., giro=0.):
        pts = [V(p) for p in pts]; v, f, uv = [], [], []; l = 0; su = V((.13, .27, .95)); base = u_(0, 5)
        for i, p in enumerate(pts):
            t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); su = V((1, .1, 0)) if abs(t.dot(su)) > .95 else su; x = t.cross(su).normalized(); y = t.cross(x); r = rad[i] if hasattr(rad, '__len__') else rad; l += (p - pts[i - 1]).length if i else 0
            for j in range(n + 1): a = TAU * (j % n) / n + giro * l; k = r * (1 + nodi * rum((math.cos(a) * .6, math.sin(a) * .6, l * 5 + base), 1.6)); v.append(p + x * math.cos(a) * k + y * math.sin(a) * k); uv.append((base + TAU * r * j / n, base + l))
        m = n + 1
        for i in range(len(pts) - 1):
            for j in range(n): f.append((i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j))
        for q, e in ((0, -1), (len(pts) - 1, 1)):
            c = len(v); v.append(pts[q]); uv.append((base, base)); f += [(c, q * m + j, q * m + j + 1) if e < 0 else (c, q * m + j + 1, q * m + j) for j in range(n)]
        return s.add(mat, v, f, uv, col, T)
    def ramo(s, a, b, r, storto=.02, n=7, col=(1, 1, 1), passi=6, T=None): # palo o ramo storto
        a, b = V(a), V(b); L = (b - a).length; k = u_(0, 99); q = [a.lerp(b, i / passi) + V((rum((i * .6, k, 0)), rum((i * .6, k, 9)), rum((i * .6, k, 18)))) * storto * (1 if 0 < i < passi else .3) for i in range(passi + 1)]
        return s.tubo('ramo', q, [r * (1 - .12 * i / passi) for i in range(passi + 1)], n, col, T, nodi=.22)
    def sasso(s, mat, c, d, seme=0, liv=2, ruv=.16, piatto=0, col=(1, 1, 1), T=None, rot=0., tondo=.55):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=2 ** liv - 1, use_grid_fill=True); v, uv = [], []; R = M.Rotation(rot, 3, 'Z')
        for q in bm.verts:
            p = q.co.copy(); m = max(abs(x) for x in p) * 2; p = p.lerp(p.normalized() * .5 * m, tondo); p *= 1 + ruv * rum(p, 2.2, seme) * 2 + ruv * .5 * rum(p, 6, seme); p = V((p.x * d[0], p.y * d[1], p.z * d[2]))
            if piatto and p.z > d[2] * .3: p.z = d[2] * .3 + (p.z - d[2] * .3) * (1 - piatto)
            v.append(R @ p + V(c))
        f = [tuple(q.index for q in x.verts) for x in bm.faces]; bm.free(); vv, ff, uv = [], [], [] # proiezione a cubo: vertici separati per faccia dominante
        ix = {}
        for q in f:
            nn = (v[q[1]] - v[q[0]]).cross(v[q[2]] - v[q[0]]); ax = max(range(3), key=lambda i: abs(nn[i])); g = []
            for i in q:
                if (i, ax) not in ix: ix[(i, ax)] = len(vv); vv.append(v[i]); p = v[i]; uv.append([(p.y, p.z), (p.x, p.z), (p.x, p.y)][ax])
                g.append(ix[(i, ax)])
            ff.append(tuple(g))
        return s.add(mat, vv, ff, uv, col, T)
    def telo(s, mat, fn, nu, nv, U, W, col=(1, 1, 1), T=None): # fn(u, v) in 0..1 -> punto; doppia faccia dal materiale
        v = [fn(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; uv = [(U * i / nu, W * j / nv) for j in range(nv + 1) for i in range(nu + 1)]; f = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
        if callable(col): C_ = [col(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; it = iter(C_); return s.add(mat, v, f, uv, lambda p: next(it), T)
        return s.add(mat, v, f, uv, col, T)
    def palla(s, mat, c, r, col, n=8, sch=1., T=None, picciolo=0.):
        pr = [(max(1e-4, r * math.sin(math.pi * i / (n // 2 + 1))), -r * sch * math.cos(math.pi * i / (n // 2 + 1)) + (picciolo * r if i == n // 2 + 1 else 0)) for i in range(n // 2 + 2)]; R = M.Translation(V(c)) @ Euler((u_(-.6, .6), u_(-.6, .6), u_(0, 6))).to_matrix().to_4x4(); return s.tornio(mat, pr, n, col, (T @ R) if T else R, .03, u_(0, 9))

# ---- frutta e pane posati con la fisica: cadono davvero nei piatti (corpi rigidi di Blender), nel modello resta solo la posa finale
K_ = 10  # il motore lavora male sotto i 5 cm: si simula dieci volte più grande, con la gravità in proporzione
def posa(fermi, corpi, nodi=(), fotogrammi=230):
    """fermi: [(Cosa)]; corpi: [(punti, matrice, massa)], giunti `nodi`: [(i, j, punto)]. Restituisce le matrici a riposo."""
    sc = bpy.data.scenes.new('fisica') # scena a parte, buttata via alla fine: nella principale il mondo fisico lascia il grafo sporco e Blender cade
    with bpy.context.temp_override(scene=sc, view_layer=sc.view_layers[0]): bpy.ops.rigidbody.world_add()
    w = sc.rigidbody_world; W = bpy.data.collections.new('fisica'); J = bpy.data.collections.new('giunti'); [sc.collection.children.link(c) for c in (W, J)]
    w.collection = W; w.constraints = J; w.substeps_per_frame = 24; w.solver_iterations = 40; w.point_cache.frame_start = 1; w.point_cache.frame_end = fotogrammi; sc.gravity = (0, 0, -9.81 * K_); sc.frame_set(1)
    def nuovo(v, f, T):
        me = bpy.data.meshes.new('f'); me.from_pydata([V(q) * K_ for q in v], [], f); o = bpy.data.objects.new('f', me); T = M(T); T.translation *= K_; o.matrix_world = T; W.objects.link(o); return o
    for c in fermi:
        for m in c.p.values(): o = nuovo(m[0], m[1], M()); r = o.rigid_body; r.type = 'PASSIVE'; r.collision_shape = 'MESH'; r.friction = .7; r.use_margin = True; r.collision_margin = .004
    O = []
    for v, T, massa in corpi:
        bm = bmesh.new(); [bm.verts.new(q) for q in v]; bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[q for q in bm.verts if not q.link_faces], context='VERTS'); bm.verts.index_update(); o = nuovo([q.co.copy() for q in bm.verts], [[q.index for q in f.verts] for f in bm.faces], T); bm.free()
        r = o.rigid_body; r.type = 'ACTIVE'; r.mass = massa; r.collision_shape = 'CONVEX_HULL'; r.friction = .75; r.restitution = .05; r.linear_damping = .35; r.angular_damping = .45; r.use_margin = True; r.collision_margin = .004; O.append(o)
    for i, j, q in nodi:
        e = bpy.data.objects.new('g', None); e.location = V(q) * K_; J.objects.link(e); c = e.rigid_body_constraint; c.type = 'POINT'; c.object1, c.object2 = O[i], O[j]; c.disable_collisions = True
    for k in range(1, fotogrammi + 1): sc.frame_set(k); dg = sc.view_layers[0].depsgraph; P0 = [o.evaluated_get(dg).matrix_world.translation.copy() for o in O] if k == fotogrammi - 12 else (P0 if k > fotogrammi - 12 else None)
    R = []; moto = 0
    for o, a in zip(O, P0): T = o.evaluated_get(dg).matrix_world.copy(); moto = max(moto, (T.translation - a).length / K_); T.translation /= K_; R.append(T)
    print('FISICA', len(corpi), 'corpi, moto residuo mm', round(moto * 1000, 2)); bpy.data.scenes.remove(sc); [bpy.data.objects.remove(o) for c in (W, J) for o in list(c.objects)]; [bpy.data.collections.remove(c) for c in (W, J)]; return R
sfera_ = lambda c, r, n=10, sz=1.: [(c[0] + r * math.sin(a) * math.cos(b), c[1] + r * math.sin(a) * math.sin(b), c[2] + r * sz * math.cos(a)) for a in np.linspace(.0, math.pi, n) for b in np.linspace(0, TAU, n * 2, endpoint=False)]
def melagrana(s, T, r, c=None): # con la coroncina del calice
    c = c or (.17 + .09 * (r * 977 % 1), .030, .020); s.tornio('frutta', [(max(1e-4, r * math.sin(math.pi * j / 7)), -r * .93 * math.cos(math.pi * j / 7)) for j in range(8)], 12, c, T, 0); s.tornio('frutta', [(r * .22, r * .80), (r * .24, r * 1.02), (r * .40, r * 1.26), (r * .30, r * 1.20), (r * .05, r * .95)], 6, tuple(q * .8 for q in c), T, 0)

# ---- vasi: profili (raggio, altezza) presi dalle sagome
fumo = lambda k, z0=0., z1=.25: (lambda p: tuple(1 - k * (1 - liscia(z0, z1, p.z)) for _ in range(3)))
def giara(s, H, prof, T=None, manici=(), col=(1, 1, 1), seg=28, anelli=(), bande=(), bocca=.012, mat='coccio'):
    P = catena([(r * H, z * H) for r, z in prof], 4); P = [(max(r, .001) * (1 + sum(.05 * math.exp(-((z / H - a) / .012) ** 2) for a in anelli)), z) for r, z in P]; ro, zo = P[-1]
    dentro = [(ro - bocca, zo + .002), (ro - bocca * 1.7, zo - .03 * H)] + [(max(.01, r - bocca * 1.6), z) for r, z in P[::-1][2:] if z > H * .30] + [(.001, H * .30)]
    def tinta(p): b = sum(math.exp(-((p.z / H - a) / .012) ** 4) for a in bande); g = .86 + .28 * rum(p, 3 / H, 3); d = .72 + .28 * liscia(0, .12 * H, p.z); return tuple(c * g * d * (1 - x * min(1, b)) for c, x in zip(col, (.72, .80, .84)))
    s.tornio(mat, [(.001, 0)] + P + dentro, seg, tinta, T, .010, H * 9)
    for a, z0, z1, r0, r1, sp, w in manici: # angolo, attacchi, raggi, sporgenza, spessore
        c, d = math.cos(a), math.sin(a); Q = catena([(r0 * H - .01, z0 * H), (r0 * H + sp * .8, z0 * H + (z1 - z0) * H * .22), (r1 * H + sp, z0 * H + (z1 - z0) * H * .72), (r1 * H + sp * .55, z1 * H + .004), (r1 * H - .008, z1 * H - .01)], 3); s.tubo(mat, [(x * c, x * d, z) for x, z in Q], w, 7, tinta, T)
PITHOS = [(.10, .0), (.135, .05), (.205, .25), (.262, .50), (.274, .66), (.258, .78), (.19, .875), (.115, .915), (.112, .95), (.137, .985), (.134, 1.)]
TONDA = [(.13, 0), (.19, .06), (.31, .28), (.36, .52), (.34, .70), (.25, .84), (.165, .89), (.165, .94), (.19, .985), (.185, 1.)]
ANFORA = [(.10, 0), (.13, .03), (.20, .2), (.255, .45), (.262, .60), (.21, .74), (.125, .81), (.112, .90), (.138, .975), (.135, 1.)]
BROCCA = [(.18, 0), (.21, .03), (.32, .22), (.345, .42), (.29, .62), (.175, .76), (.155, .88), (.205, .985), (.20, 1.)]
def pithos(s): giara(s, 1.05, PITHOS, None, [(a, .80, .90, .245, .155, .035, .017) for a in (.4, .4 + math.pi)], seg=36, anelli=(.62, .72))
def pithos_b(s): giara(s, .74, TONDA, col=(1.22, 1.30, 1.42), seg=32, anelli=(.84,))
def anfora(s): giara(s, .60, ANFORA, None, [(a, .66, .93, .235, .115, .035, .013) for a in (0, math.pi)], seg=26)
def brocca(s): giara(s, .34, BROCCA, None, [(0, .50, .95, .325, .18, .035, .011)], (1.0, .92, .88), 24, bande=(.50, .60, .64))
def ciotole(s):
    c = [(.35, 0), (.4, .06), (.8, .55), (1, 1)]
    for i, (x, y, z, R, H, inc) in enumerate([(0, 0, 0, .14, .07, 0), (.004, .003, .026, .137, .07, .04), (-.004, .004, .052, .135, .07, -.05), (.25, .10, 0, .10, .06, 0), (.22, -.14, .045, .11, .06, 1.25)]):
        P = [(r * R, z_ * H) for r, z_ in catena(c, 3)]; s.tornio('coccio', [(.001, 0)] + P + [(r - .007, z_ + .001) for r, z_ in P[::-1]] + [(.001, .010)], 22, lambda p, i=i: tuple(q * (.85 + .2 * rum(p, 9, i)) for q in (1.05, 1.0, .95)), M.Translation((x, y, z)) @ M.Rotation(inc, 4, 'X'), .012, i)
def cocci(s):
    for i in range(11):
        a, r = u_(0, TAU), .34 * rnd.random() ** .6; w = u_(.03, .075); T = M.Translation((r * math.cos(a), r * math.sin(a), .008)) @ Euler((u_(-.25, .25), u_(-.25, .25), u_(0, 6))).to_matrix().to_4x4(); k = [(u_(.7, 1.2) * w * math.cos(TAU * j / 5), u_(.7, 1.2) * w * math.sin(TAU * j / 5)) for j in range(5)]; h = lambda x, y: -.6 * (x * x + y * y) / w * .25
        v = [(x, y, .008 + h(x, y)) for x, y in k] + [(x, y, h(x, y)) for x, y in k]; s.add('coccio', v, [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)] + [(j, j + 5, (j + 1) % 5 + 5, (j + 1) % 5) for j in range(5)], [(x, y) for x, y, _ in v], (.95, .9, .88), T)
# ---- vimini
def cesta(s, R0, R1, H, T=None, pancia=.0, seg=48, col=(1, 1, 1), manici=0, giri=None):
    n = giri or max(6, int(H / .016)); tr = lambda i, j: .0035 * (1 if (j // 2 + i) % 2 else -1) * (0 < i < n)
    P = [(R0 + (R1 - R0) * i / n + pancia * math.sin(math.pi * i / n), H * i / n) for i in range(n + 1)]; t = lambda p: tuple(c * (.80 + .3 * rum(p, 6, 1)) * (.7 + .3 * liscia(0, .08, p.z)) for c in col)
    s.tornio('vimini', P, seg, t, T, .015, R1 * 31, tr); s.tornio('vimini', [(.001, .006), (R0 * .96, .006)] + [(r - .012, z) for r, z in P[1:]], seg // 2, tuple(c * .62 for c in col), T, .015, R1 * 31)
    for k in (0, 1): s.tubo('vimini', [((R1 + .003 + .006 * math.cos(a * 9 + k * math.pi)) * math.cos(a), (R1 + .003 + .006 * math.cos(a * 9 + k * math.pi)) * math.sin(a), H + .007 * math.sin(a * 9 + k * math.pi)) for a in [TAU * i / 54 for i in range(55)]], .008, 5, tuple(c * .92 for c in col), T)
    for k in range(manici): a = math.pi * k; s.tubo('vimini', catena([(R1 * math.cos(a + e), R1 * math.sin(a + e), H + h) if h == 0 else ((R1 + .02) * math.cos(a + e), (R1 + .02) * math.sin(a + e), H + h) for e, h in ((-.3, 0), (-.2, .06), (.2, .06), (.3, 0))], 4), .009, 6, col, T)
def cesta_alta(s): cesta(s, .15, .20, .40, pancia=.03, manici=2)
def cesta_bassa(s): cesta(s, .15, .24, .13)
def mucchio(s, R, z, h, r, n, col, mat='frutta', sch=1., seg=8, pic=0.):
    s.tornio(mat, [(R * 1.02, z), (R * .5, z + h * .72), (.001, z + h * .95)], 14, tuple(c * .35 for c in col(0)), None, .0)
    for i in range(n):
        q = (i + .5) / n; d = R * .92 * math.sqrt(q); a = i * 2.39996 + u_(-.2, .2); s.palla(mat, (d * math.cos(a), d * math.sin(a), z + h * (1 - (d / R) ** 2) + r * .25), r * u_(.85, 1.12), col(i), seg, sch, None, pic)
def versa(s, R, z, h, r, n, col, sch=1., seg=10, fondo=.98, strato=7, largo=.62, corona=False): # come mucchio, ma la frutta è rovesciata davvero nella cesta e si ferma dove vuole; quella caduta fuori si toglie
    s.tornio('frutta', [(R * fondo, z), (R * .5, z + h * .55), (.001, z + h * .7)], 14, tuple(c * .35 for c in col(0)), None, .0); fermi = Cosa(); fermi.p = {m: list(c) for m, c in s.p.items()}; fermi.add('terra', [(-2, -2, 0), (2, -2, 0), (2, 2, 0), (-2, 2, 0)], [(0, 1, 2, 3)], [(0, 0)] * 4); C, D, k, dentro = [], [], seg // 2 + 1, 0
    for i in range(n):
        q = r * u_(.85, 1.12); g = i // strato; a = i * 2.39996; d = R * largo * math.sqrt((i % strato + .5) / strato); C.append((sfera_((0, 0, 0), q, 9, sch) + ([(q * .36 * math.cos(b), q * .36 * math.sin(b), q * 1.24) for b in np.linspace(0, TAU, 6, endpoint=False)] if corona else []), M.Translation((d * math.cos(a), d * math.sin(a), z + h + r * 1.5 + g * r * 2.1)) @ M.Rotation(u_(-1.5, 1.5), 4, 'X') @ M.Rotation(u_(-1.5, 1.5), 4, 'Y'), q)); D.append(q)
    for T, q, i in zip(posa([fermi], C), D, range(n)):
        if T.translation.z > z and math.hypot(*T.translation.xy) < R * 1.15: dentro += 1; melagrana(s, T, q, col(i)) if corona else s.tornio('frutta', [(max(1e-4, q * math.sin(math.pi * j / k)), -q * sch * math.cos(math.pi * j / k)) for j in range(k + 1)], seg, col(i), T, 0)
    print('NELLA CESTA', dentro, 'su', n)
def melagrane(s):
    cesta(s, .17, .27, .15); versa(s, .24, .060, .09, .045, 40, lambda i: misto((.30, .010, .012), (.42, .06, .02), rnd.random() ** 2), sch=.93, fondo=.84, strato=5, largo=.55, corona=True)
def fichi(s): cesta(s, .15, .23, .17); versa(s, .20, .105, .06, .029, 85, lambda i: misto((.17, .085, .035), (.32, .19, .085), rnd.random()), sch=.62, seg=8)
def olive(s): cesta(s, .15, .25, .12); mucchio(s, .22, .085, .06, .0145, 230, lambda i: misto((.16, .17, .035), (.055, .03, .045), rnd.random() > .6), sch=1.35, seg=6)
def grano(s, R, z, h, n):
    s.tornio('grano', [(R * q, z + h * (1 - q * q)) for q in (1., .75, .5, .25)] + [(.001, z + h)], 20, (.50, .33, .13), None, .01)
    for i in range(n): d = R * .97 * math.sqrt((i + .5) / n); a = i * 2.39996; s.palla('grano', (d * math.cos(a), d * math.sin(a), z + h * (1 - (d / R) ** 2) + .003), .0055, misto((.62, .42, .17), (.44, .27, .10), rnd.random()), 4, 1.8)
def cesta_grano(s): cesta(s, .14, .24, .11, col=(1.15, 1.1, 1.)); grano(s, .215, .075, .035, 420)
def cesta_pani(s):
    cesta(s, .16, .25, .07)
    for i in range(6): a = i * 1.1; s.tornio('pane', [(.001, 0)] + [(.095 * math.sin(math.pi * .5 * q), .024 * (1 - math.cos(math.pi * q)) + .0) for q in (.4, .8, 1.)] + [(.095 * math.cos(q), .035 + .03 * math.sin(q)) for q in (.5, 1., 1.57)][:2] + [(.001, .066)], 18, (1, 1, 1), M.Translation((.10 * math.cos(a) * (i < 5), .10 * math.sin(a) * (i < 5), .045 + .035 * (i % 2) + .05 * (i == 5))) @ M.Rotation(u_(-.35, .35), 4, 'X'), .05, i)
# ---- sacchi
def sacco_forma(s, R, H, chiuso, T=None, col=(1, 1, 1)):
    P = [(.001, .01), (R * .8, .0), (R * 1.02, .05), (R * 1.1, H * .3), (R * 1.0, H * .6)] + ([(R * .7, H * .8), (R * .26, H * .88), (R * .2, H * .91), (R * .34, H * .97), (R * .42, H)] if chiuso else [(R * .93, H * .85), (R * .95, H * .93), (R * 1.08, H * .96), (R * 1.12, H * .90), (R * 1.06, H * .84)])
    P = [P[0]] + catena(P[1:], 3); s.tornio('tela', P, 36, lambda p: tuple(c * (.72 + .28 * liscia(0, .12, p.z)) * (.9 + .2 * rum(p, 5, 2)) for c in col), T, .035, R * 77, lambda i, j: R * (.03 + .05 * (chiuso and i > len(P) * .55)) * math.sin(j * TAU / 36 * 7 + i * .35))
def sacco(s): sacco_forma(s, .20, .62, True, col=(.86, .78, .66)); s.tubo('ramo', [(.047 * math.cos(a), .047 * math.sin(a), .565 + .004 * math.sin(a * 2)) for a in [TAU * i / 12 for i in range(13)]], .008, 5, (.8, .7, .5))
def sacco_grano(s): sacco_forma(s, .21, .50, False, col=(.92, .84, .70)); grano(s, .19, .41, .045, 380)
def sacchi(s):
    for x, y, a, i in ((0, 0, 0, 0), (.42, .06, 1, 0), (.20, .36, 2, 0)): sacco_forma(s, .20, .60, True, M.Translation((x, y, 0)) @ M.Rotation(a, 4, 'Z') @ M.Rotation(.10 * (i + 1), 4, 'X'), [(.86, .78, .66), (.70, .60, .48), (.95, .88, .76)][a])
# ---- casa
def macina(s): # macina a sella: lastra incavata e pietra a pagnotta
    s.sasso('basalto', (0, 0, .085), (.60, .34, .19), 3, 3, .10, .85); s.sasso('basalto', (.03, 0, .178), (.14, .33, .085), 5, 3, .03, col=(1.15, 1.1, 1.05), tondo=.95)
    for i in range(260): a, r = u_(0, TAU), rnd.random() ** .5; s.palla('grano', (.24 * r * math.cos(a) - .05, .13 * r * math.sin(a), .147 + .004 * rnd.random()), .0055, misto((.62, .42, .17), (.80, .68, .45), rnd.random()), 4, 1.8)
def forno(s):
    R, H, n, m = .58, .66, 72, 30; v, f, uv = [], [], []; bocca = lambda a, z: ((a / .42) ** 2 + max(0, z - .10) ** 2 / .055) < 1 # bocca verso -y
    for g, (dr, inv) in enumerate(((0, 0), (-.07, 1))):
        for i in range(m + 1):
            q = i / m * 1.43; z = H * math.sin(q) + (0 if g == 0 else -.03 * math.sin(q)); r = (R + dr) * max(.12, math.cos(q)) ** .72
            for j in range(n + 1): a = TAU * (j % n) / n; k = r * (1 + .05 * rum((math.cos(a), math.sin(a), z * 2), 1.6, 5) + .012 * rum((math.cos(a), math.sin(a), z), 7, 2)); v.append((k * math.sin(a), -k * math.cos(a), z)); uv.append((R * TAU * j / n, q * .6))
        for i in range(m):
            for j in range(n):
                a = (j + .5) / n * TAU; a = a - TAU if a > math.pi else a
                if bocca(a, H * math.sin((i + .5) / m * 1.43)): continue
                b = g * (m + 1) * (n + 1); q = (b + i * (n + 1) + j, b + i * (n + 1) + j + 1, b + (i + 1) * (n + 1) + j + 1, b + (i + 1) * (n + 1) + j); f.append(q[::-1] if inv else q)
    o = (m + 1) * (n + 1) # labbro della bocca e della cima
    E = {}
    for q in f[:]:
        if q[0] < o:
            for e in zip(q, q[1:] + q[:1]): E[e] = E.get((e[1], e[0]), 0) + 1; E[(e[1], e[0])] = E.get((e[1], e[0]), 0) + 0
    lati = {}
    for q in f:
        if max(q) < o:
            for a, b in zip(q, q[1:] + q[:1]): a_, b_ = [(x // (n + 1)) * (n + 1) + (x % (n + 1)) % n for x in (a, b)]; lati.setdefault(frozenset((a_, b_)), []).append((a, b))
    f += [(b, a, a + o, b + o) for l in lati.values() if len(l) == 1 for a, b in l if v[a][2] > .001 or v[b][2] > .001]
    def tinta(p): d = math.hypot(p.x * .9, (p.z - .30) * .75) if p.y < 0 else 9; top = liscia(.52, .66, p.z); n_ = .5 + .5 * rum(p, 5, 4); b = max(1 - liscia(.12, .42 + .12 * n_, d), .75 * top * (1 - liscia(.0, .30, math.hypot(p.x, p.y)))); dentro = .75 if math.hypot(p.x, p.y) < R * max(.12, math.sqrt(max(0, 1 - (p.z / H) ** 2))) ** .72 * .94 else 0; k = 1 - .90 * max(b, dentro); return (1.0 * k, .96 * k, .92 * k)
    s.add('argilla', v, f, uv, tinta)
    s.tornio('basalto', [(.001, .035), (.25, .03), (.42, .012), (.46, .0)], 18, (.5, .48, .46), M.Translation((0, -.42, 0)), .12, 3)
    for i in range(7): a = u_(-1.9, -1.2); d = u_(.25, .62); s.ramo((d * math.cos(a) - .12, d * math.sin(a), .045), (d * math.cos(a) + u_(.05, .16), d * math.sin(a) + u_(-.1, .1), .06), .014, .01, 6, (.16, .13, .11), 3)
def fascina(s):
    for i in range(46): a, r = u_(0, TAU), .15 * rnd.random() ** .5; y, z = r * math.cos(a), .15 + r * math.sin(a) * .9; L = u_(.42, .62); s.ramo((-L, y * 1.35 + u_(-.03, .03), max(.012, z + u_(-.05, .05))), (L, y * 1.35 + u_(-.03, .03), max(.012, z + u_(-.05, .05))), u_(.006, .013), .05, 5, (u_(.55, .95),) * 3, 5)
    for x in (-.2, .22): s.tubo('ramo', [(x + .01 * math.sin(a * 3), .19 * math.cos(a), .15 + .15 * math.sin(a)) for a in [TAU * i / 14 for i in range(15)]], .008, 5, (.9, .75, .5))
def catasta(s):
    for r in range(4):
        for i in range(7 - r): z = .055 + r * .088; x = (i - (6 - r) / 2) * .108 + u_(-.01, .01); q = u_(.040, .056); L = u_(.36, .46); s.ramo((x, -L, z), (x + u_(-.02, .02), L, z), q, .012, 8, (u_(.7, 1.05),) * 3, 3)
def scala(s):
    for x in (-.21, .21): s.ramo((x * 1.15, -.42, 0), (x * .9, .42, 3.1), .032, .03, 8, passi=8)
    for i in range(9): q = (i + .7) / 9.4; y, z = -.42 + .84 * q, 3.1 * q; s.ramo((-.27, y - .03, z), (.27, y - .03, z), .019, .012, 6, (.95, .9, .85), 3); [s.tubo('ramo', [(x + .04 * math.cos(a), y - .015 + .035 * math.sin(a), z + .012 * math.sin(a * 2)) for a in [TAU * j / 8 for j in range(9)]], .006, 4, (.95, .8, .55)) for x in (-.21, .21)]
def sgabello(s):
    s.sasso('ramo', (0, 0, .40), (.40, .24, .055), 4, 2, .03, .6)
    for x in (-1, 1):
        for y in (-1, 1): s.ramo((.19 * x, .12 * y, 0), (.13 * x, .07 * y, .39), .021, .01, 7, passi=3)
        s.ramo((.165 * x, -.10, .14), (.165 * x, .10, .14), .012, .004, 6, passi=2)
def telaio(s): # verticale, coi pesi
    for x in (-.62, .62): s.ramo((x, -.18, 0), (x * .94, .20, 2.0), .034, .025, 8, passi=7)
    P = lambda z: -.18 + .19 * z
    for z, r in ((1.78, .034), (1.30, .022), (.95, .024), (.46, .02)): s.ramo((-.74, P(z) - .035, z), (.74, P(z) - .035, z), r, .015, 7, passi=6)
    onda = lambda u, z: .006 * math.sin(u * 70)
    def filo(u, w): z = 1.80 - 1.36 * w; return (-.40 + .80 * u, P(z) - .075 - .02 * math.sin(w * 3.1), z)
    s.telo('tela', lambda u, w: V(filo(u, .62 + .38 * w)) + V((0, onda(u * .3, 0), .008 * math.sin(u * 40) * (w > .99))), 24, 12, .8, .5, lambda u, w: (.42, .13, .09) if .30 < w < .38 or .46 < w < .50 or .60 < w < .64 else (1, .96, .88))
    for i in range(44): u = (i + .5) / 44; s.tubo('tela', [filo(u, w) for w in (0, .3, .64)], .0032, 3, (1.0, .92, .78))
    for i in range(9): u = (i + .5) / 9; a = V(filo(u, 1.)); z = .22 + .05 * (i % 2); [s.tubo('tela', [V(filo(u + e, 1.)), (a.x, a.y, z + .06)], .0028, 3, (1., .9, .75)) for e in (-.035, 0, .035)]; s.tornio('coccio', [(.001, 0), (.030, .012), (.042, .045), (.030, .085), (.010, .11), (.001, .112)], 10, (.95, .9, .9), M.Translation((a.x, a.y, z - .045)), .05, i)
def stuoia(s):
    s.telo('vimini', lambda u, w: (-.95 + 1.9 * u, -.42 + .84 * w, .014 + .010 * rum((u * 5, w * 3, 0), 1, 3) + .03 * liscia(.93, 1, u) * abs(math.sin(w * 4))), 26, 12, 1.9, .84, (1.25, 1.18, 1.0))
    s.telo('tela', lambda u, w: (-.78 + .62 * u + .05 * math.sin(w * 5), -.30 + .55 * w + .04 * math.sin(u * 6), .035 + .035 * abs(rum((u * 4, w * 4, 1), 1.3)) + .05 * (1 - abs(2 * u - 1)) ** .5), 22, 18, .9, .7, lambda u, w: (.35, .20, .14) if (u * 7) % 1 < .22 else (.80, .70, .56))
def stuoia_rotolo(s): s.tubo('vimini', [(-.42 + .84 * i / 6, 0, .085) for i in range(7)], .083, 16, (1.2, 1.12, .95)); [s.tubo('ramo', [(x, .087 * math.cos(a), .087 + .087 * math.sin(a)) for a in [TAU * i / 12 for i in range(13)]], .006, 4, (.9, .75, .5)) for x in (-.25, .25)]
def rullo(s): s.tubo('basalto', [(-.34, 0, .125), (-.33, 0, .125), (0, 0, .125), (.33, 0, .125), (.34, 0, .125)], [.10, .124, .127, .124, .10], 20, (1.35, 1.28, 1.15)); s.ramo((-.46, 0, .125), (.46, 0, .125), .018, .004, 6, passi=2)
def panni(s):
    for x in (-1.5, 1.5): s.ramo((x, 0, 0), (x * 1.03, 0, 1.9), .03, .03, 7)
    corda = lambda x: 1.80 - .10 * (1 - (x / 1.5) ** 2); s.tubo('ramo', [(x, 0, corda(x)) for x in np.linspace(-1.52, 1.52, 13)], .007, 5, (1, .85, .6))
    for x0, L, H, c, rg in ((-1.25, .72, .95, (1.05, 1., .92), None), (-.35, .55, .80, (.95, .86, .72), (.30, .22, .20)), (.40, .80, 1.05, (.42, .13, .09), None)):
        for lato, h in ((1, H), (-1, H * .55)): s.telo('tela', lambda u, w: (x0 + L * u + .02 * math.sin(w * 4), lato * (.012 + .05 * w + .045 * math.sin(u * 17 + x0 * 5) * w ** .7), corda(x0 + L * u) + .008 - h * w - .02 * math.sin(u * 9) * w), 20, 9, L, h, lambda u, w: rg if rg and (w * 9) % 1 < .25 else c)
def tettoia(s):
    for x in (-1.25, 1.25):
        for y in (-.85, .85): s.ramo((x, y, 0), (x * .97, y * .97, 2.15), .055, .05, 8, (.95, .9, .85), 7)
        s.ramo((x * .97, -1.15, 2.2), (x * .97, 1.15, 2.2), .045, .04, 7)
    for y in np.linspace(-1.0, 1.0, 6): s.ramo((-1.6, y, 2.26), (1.6, y + u_(-.05, .05), 2.26), .026, .05, 6)
    s.telo('paglia', lambda u, w: (-1.55 + 3.1 * u, -1.15 + 2.3 * w, 2.29 + .05 * rum((u * 6, w * 5, 0), 1, 3) - .10 * liscia(.42, .5, abs(w - .5)) ** 2), 16, 12, 3.1, 2.3, (.9, .85, .75))
    for i in range(150): x, y, a = u_(-1.5, 1.5), u_(-1.15, 1.15), rnd.gauss(1.57, .35); L = u_(.25, .6); s.ramo((x - L * math.cos(a), y - L * math.sin(a), 2.31 + u_(-.02, .05)), (x + L * math.cos(a), y + L * math.sin(a), 2.30 + u_(-.06, .07)), u_(.005, .012), .06, 4, (u_(.8, 1.3), u_(.75, 1.2), u_(.6, 1.0)), 3)
def paglia_terra(s): # solo steli sparsi, più fitti al centro: niente disco sotto
    for i in range(330):
        a, r = u_(0, TAU), .85 * math.sqrt(u_(0, 1)) * u_(.45, 1); x, y, b, L = r * math.cos(a), r * .8 * math.sin(a), u_(0, TAU), u_(.05, .15); d, t = V((math.cos(b), math.sin(b), 0)) * L, V((-math.sin(b), math.cos(b), 0)) * .0045; z = .006 + .035 * max(0, 1 - r * 1.4) * u_(0, 1); p = V((x, y, z)); k = u_(.8, 1.45)
        s.add('paglia', [p - d - t, p - d + t, p + d + t + V((0, 0, u_(0, .02))), p + d - t + V((0, 0, u_(0, .02)))], [(0, 1, 2, 3)], [(x, y), (x + .01, y), (x + .01, y + L), (x, y + L)], (k * 1.1, k, k * .72))
def covone(s):
    for i in range(120): a, r = u_(0, TAU), .085 * rnd.random() ** .5; h = u_(.75, 1.0); s.tubo('paglia', [(r * 1.9 * math.cos(a), r * 1.9 * math.sin(a), 0), (r * math.cos(a), r * math.sin(a), h * .5), (r * 2.4 * math.cos(a), r * 2.4 * math.sin(a), h), (r * 2.9 * math.cos(a), r * 2.9 * math.sin(a), h + .09)], [.0045, .004, .0045, .009], 3, (1.25, 1.15, .9))
    s.tubo('paglia', [(.10 * math.cos(a), .10 * math.sin(a), .48 + .01 * math.sin(a * 2)) for a in [TAU * i / 12 for i in range(13)]], .012, 5, (1.0, .9, .7))
def sassi(s):
    for i in range(13): a, r = u_(0, TAU), .55 * rnd.random() ** .5; d = u_(.05, .16) * (1.5 if i < 2 else 1); s.sasso('basalto', (r * math.cos(a), r * math.sin(a), d * .22), (d * u_(1, 1.5), d, d * u_(.55, .8)), i, 2, .2, .3, tuple(c * u_(.9, 1.15) for c in (1.75, 1.60, 1.35)), rot=u_(0, 3))
def sedile(s): s.sasso('basalto', (0, 0, .21), (1.25, .42, .46), 9, 3, .07, .8, (1.8, 1.62, 1.35))
def abbeveratoio(s):
    s.sasso('basalto', (0, 0, .20), (1.15, .50, .42), 12, 3, .06, .9, (1.7, 1.55, 1.3)); z = .335
    s.telo('buio', lambda u, w: ((u - .5) * .92, (w - .5) * .32, z), 1, 1, 1, 1, (.05, .07, .07)); [s.sasso('basalto', c, d, i, 2, .06, .5, (1.7, 1.55, 1.3)) for i, (c, d) in enumerate((((0, -.20, .37), (1.12, .085, .10)), ((0, .20, .37), (1.12, .085, .10)), ((-.52, 0, .37), (.10, .46, .10)), ((.52, 0, .37), (.10, .46, .10))))]
def pala(s): s.sasso('ramo', (0, 0, .22), (.24, .02, .46), 2, 2, .02); s.ramo((0, 0, .42), (.01, 0, 1.35), .017, .01, 7)
def bastoni(s): [s.ramo((i * .06 - .2, u_(0, .04), 0), (i * .05 - .16 + u_(-.05, .05), .32, u_(1.5, 1.9)), u_(.012, .02), .06, 6) for i in range(7)]
def muretto(s): # terrazza a secco: due metri di pietre incastrate
    for f in range(5):
        x, z = -1.06 + u_(0, .12), f * .155
        while x < 1.0: L, tn = u_(.20, .44), u_(.8, 1.12); s.sasso('basalto', (x + L / 2, u_(-.03, .03) - f * .015, z + .08), (L * 1.04, u_(.30, .40), .175 * u_(.92, 1.1)), x * 9 + f * 3, 1, .13, 0, tuple(c * tn for c in (2.0, 1.85, 1.55)), None, u_(-.09, .09), .32); x += L
def fogliame_(s, c, R, n, col, lato, sch=.8):
    for i in range(n):
        d = V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(.2, .9))).normalized(); p = V(c) + V((d.x * R, d.y * R, d.z * R * sch)) * u_(.5, 1.05); a = (d + V((u_(-.7, .7), u_(-.7, .7), u_(-.2, .9)))).normalized(); t = a.cross(V((0, .1, 1))).normalized(); b = a.cross(t); L = lato * u_(.7, 1.25); k = u_(.65, 1.25) * (.55 + .55 * max(0, d.z * .5 + .5)); s.add('grano', [p - b * L * .30] + [p + b * L * (math.cos(w) * k_ * .62 + .08) + t * L * math.sin(w) * k_ * .62 - a * L * .14 * abs(math.sin(w)) for w, k_ in ((-2.2, .72), (-1.45, 1.), (-1.0, .62), (-.62, 1.), (-.3, .66), (0, 1.12), (.3, .66), (.62, 1.), (1.0, .62), (1.45, 1.), (2.2, .72))], [(0, i, i + 1) for i in range(1, 11)], [(0, 0)] * 12, tuple(x * k for x in misto(col, (.42, .40, .10), max(0, u_(-.6, .8)))))
def vite(s): # ceppo basso con tralci su un paletto
    s.tubo('ramo', catena([(0, 0, -.1), (.05, .02, .25), (-.04, .03, .55), (.03, 0, .82)], 4), [.055 - .0022 * i for i in range(13)], 7, (.8, .72, .62), None, .4); s.ramo((.12, .05, -.1), (.10, .04, 1.35), .022, .02, 5)
    for a in (.2, 2.3, 4.2): s.ramo((.02, 0, .78), (.55 * math.cos(a), .4 * math.sin(a), 1.02), .014, .06, 5)
    fogliame_(s, (0, 0, .98), .60, 230, (.20, .30, .07), .17, .52)
    for i in range(5): a = u_(0, TAU); c = V((.36 * math.cos(a), .32 * math.sin(a), .70)); [s.palla('frutta', c + V((u_(-.035, .035), u_(-.035, .035), -.13 * (j / 14))), .013, (.12, .045, .12), 5) for j in range(14)]
def fico(s): # fico largo e basso
    for a in (.4, 1.9, 3.3, 4.9): e = (1.0 * math.cos(a), 1.0 * math.sin(a), 1.7); s.tubo('ramo', catena([(0, 0, -.2), (.12 * math.cos(a), .12 * math.sin(a), .45), (.6 * math.cos(a + .3), .6 * math.sin(a + .3), 1.15), e], 4), [.13 - .008 * i for i in range(13)], 8, (1.5, 1.45, 1.35), None, .2); fogliame_(s, e, .85, 130, (.17, .30, .08), .27, .75)
    fogliame_(s, (0, 0, 2.15), .95, 170, (.19, .33, .09), .27, .7)
def roccia(s): # banco di calcare che affiora
    for i, (c, d) in enumerate((((0, 0, .18), (2.3, 1.3, .95)), ((.95, .35, .10), (1.4, 1.0, .75)), ((-.9, -.3, .05), (1.2, .95, .6)), ((.2, -.75, .02), (.9, .6, .45)))): s.sasso('basalto', c, d, 3 + i * 4, 3, .17, .35, (1.95, 1.8, 1.52), None, i * .7, .35)
TUTTI = [muretto, vite, fico, roccia, pithos, pithos_b, anfora, brocca, ciotole, cocci, cesta_alta, cesta_bassa, melagrane, fichi, olive, cesta_grano, cesta_pani, sacco, sacco_grano, sacchi, macina, forno, fascina, catasta, scala, sgabello, telaio, stuoia, stuoia_rotolo, rullo, panni, tettoia, paglia_terra, covone, sassi, sedile, abbeveratoio, pala, bastoni]
LATI = dict(coccio=.6, vimini=.3, tela=.2, ramo=.5, argilla=1., basalto=.5, paglia=.8, pane=.4, frutta=1., grano=1., buio=1.)

def lin(m): # materiale di prova coi colori di Patina
    mt = bpy.data.materials.get(m)
    if mt: return mt
    mt = bpy.data.materials.new(m); mt.use_nodes = True; t = mt.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .85; c = t.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'Color'; p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/texture', m + '_col.webp')
    if ANT and os.path.exists(p): i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(p, check_existing=True); x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; t.links.new(i.outputs[0], x.inputs[6]); t.links.new(c.outputs[0], x.inputs[7]); t.links.new(x.outputs[2], b.inputs['Base Color'])
    else: t.links.new(c.outputs[0], b.inputs['Base Color'])
    return mt
def fai(fn):
    rnd.seed(fn.__name__); s = Cosa(); fn(s); V_ = [q for m in s.p.values() for q in m[0]]; F = []; k = 0
    for m in s.p.values(): F += [tuple(i + k for i in q) for q in m[1]]; k += len(m[0])
    g = len(V_); V_ += [V((x, y, -.001)) for x, y in ((-9, -9), (9, -9), (9, 9), (-9, 9))]; bvh = BVHTree.FromPolygons(V_, F + [(g, g + 1, g + 2, g + 3)]); dirs = [V((math.sqrt(1 - z * z) * math.cos(i * 2.39996), math.sqrt(1 - z * z) * math.sin(i * 2.39996), z)) for i in range(20) for z in [1 - (i + .5) / 20]]; ris = []
    for mt, (v, f, uv, col) in s.p.items():
        me = bpy.data.meshes.new(mt); me.from_pydata(v, [], f); me.update(); bm = bmesh.new(); bm.from_mesh(me)
        if mt not in ('tela', 'paglia', 'vimini', 'argilla', 'buio'): bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free(); me.shade_smooth(); L = LATI[mt]; ul = me.uv_layers.new(name='UVMap'); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); ul.data.foreach_set('uv', (np.array(uv) / L)[vi].astype(np.float32).ravel()); no = [q.vector.copy() for q in me.vertex_normals]; ao = []
        for p, n in zip(me.vertices, no): # occlusione a corto raggio, terreno compreso
            q = V((0, 0, 1)).rotation_difference(n); c = p.co + n * .004; h = sum(1 - min(1, (x[3] or 9) / .35) for x in (bvh.ray_cast(c, q @ d, .35) for d in dirs) if x[0]) / 20; ao.append(max(.30, 1 - 1.05 * h))
        C = np.clip(np.array(col, float), 0, 2) * np.array(ao)[:, None]; me.attributes.new('Color', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[C / 2, np.ones(len(C))].astype(np.float32).ravel()); me.color_attributes.active_color_name = 'Color'; me.materials.append(lin(mt)); o = bpy.data.objects.new(f'{mt}', me); bpy.context.collection.objects.link(o); ris.append(o)
    return ris
OUT, ANT = A[0], None if A[1] == '-' else A[1]; bpy.ops.wm.read_factory_settings(use_empty=True); os.makedirs(OUT, exist_ok=True); scelti = [f for f in TUTTI if len(A) < 3 or f.__name__ in A[2:]]; mostra = []
for i, fn in enumerate(scelti):
    oo = fai(fn); tri = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons); tot = sum(map(tri, oo)); lon = []; meta = {'vite': 620, 'fico': 760, 'muretto': 420, 'roccia': 260}.get(fn.__name__, min(360, max(60, tot // 12)))
    for o in oo:
        q = o.copy(); q.data = o.data.copy(); q.name = o.name + '_l'; bpy.context.collection.objects.link(q); d = q.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, max(meta / tot, 12 / max(1, tri(o)))); dg = bpy.context.evaluated_depsgraph_get(); q.data = bpy.data.meshes.new_from_object(q.evaluated_get(dg)); q.modifiers.clear(); lon.append(q)
    for x in bpy.data.objects: x.select_set(x in oo or x in lon)
    bpy.context.view_layer.objects.active = oo[0]; n_ = [(x, x.name) for x in oo + lon]
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{fn.__name__}.glb', use_selection=True, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='NONE' if False else 'PLACEHOLDER'); co = [o.matrix_world @ v.co for o in oo for v in o.data.vertices]; print('FATTO', fn.__name__, tot, '->', sum(map(tri, lon)), [round(max(p[k] for p in co) - min(p[k] for p in co), 2) for k in range(3)], flush=True)
    for q in lon: bpy.data.objects.remove(q)
    if ANT: x, y = (i % 7) * 1.9, -(i // 7) * 2.4; k = 1.5 / max(.55, max(max(abs(c) for c in p) for p in co) * 1.5); [setattr(o, 'matrix_world', M.Translation((x, y, 0)) @ M.Scale(k, 4)) for o in oo]
    else: [bpy.data.objects.remove(o) for o in oo]
    for o in oo if ANT else (): o.name = f'{i}_{o.name}'
if ANT:
    sc = bpy.context.scene; ng = max(1, (len(scelti) + 6) // 7); me = bpy.data.meshes.new('t'); me.from_pydata([(-20, -30, 0), (30, -30, 0), (30, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)]); t = bpy.data.objects.new('t', me); sc.collection.objects.link(t); mt = bpy.data.materials.new('t'); mt.use_nodes = True; next(n for n in mt.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (.32, .27, .20, 1); me.materials.append(mt)
    for m in bpy.data.materials: # i colori sono dimezzati per stare in 0..1
        for n in (m.node_tree.nodes if m.node_tree else ()):
            if n.type == 'MIX': n.inputs[0].default_value = 1
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .68, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.1; l = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); l.data.energy = 7; l.data.angle = .01; l.rotation_euler = (.75, .25, -.6); sc.collection.objects.link(l)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'; c.data.ortho_scale = 13.6; n_c = (5.7, -(ng - 1) * 1.2, .4); c.matrix_world = M.Translation(V(n_c) + V((0, -20, 14))) @ M.Rotation(math.atan2(20, 14), 4, 'X'); sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 1750, 60 + 215 * ng; sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = .4; sc.render.filepath = ANT; bpy.ops.render.render(write_still=True)
