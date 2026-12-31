"""Forme organiche della scena, scolpite da primitive e fuse con un voxel remesh.
Uso: blender --background --factory-startup --python tools/blender/forme.py -- <cartella di uscita> [cartella anteprime]
Metri, z in alto, fronte verso -y (nel glTF: y in alto, fronte verso +z)."""
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, noise, Euler
args = sys.argv[sys.argv.index("--") + 1:]
OUT = args[0]; PREV = args[1] if len(args) > 1 else None
C = 0.445
MATS = {}

def mat(name, col, metal=0.0, rough=0.6):
    if name not in MATS:
        m = bpy.data.materials.new(name); m.use_nodes = True
        b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rough
        m.use_backface_culling = False; m.diffuse_color = (*col, 1); MATS[name] = m
    return MATS[name]

def obj(name, verts, faces, m, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if smooth: me.shade_smooth()
    me.materials.append(m); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o

def ell(loc, s, rot=(0, 0, 0), n=20):
    M = Matrix.Translation(loc) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((*s, 1))
    v, f = [], []
    for i in range(n // 2 + 1):
        a = math.pi * i / (n // 2)
        for j in range(n): b = 2 * math.pi * j / n; v.append(M @ Vector((math.sin(a) * math.cos(b), math.sin(a) * math.sin(b), math.cos(a))))
    for i in range(n // 2):
        for j in range(n): f.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    return v, f

def tube(pts, rad, n=12, closed_ends=True):
    pts = [Vector(p) for p in pts]; v, f = [], []; up = Vector((0.13, 0.27, 0.95))
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        if abs(t.dot(up)) > .95: up = Vector((1, 0.1, 0))
        x = t.cross(up).normalized(); y = t.cross(x).normalized(); r = rad[i] if hasattr(rad, "__len__") else rad
        rx, ry = r if hasattr(r, "__len__") else (r, r)
        for j in range(n): a = 2 * math.pi * j / n; v.append(p + x * math.cos(a) * rx + y * math.sin(a) * ry)
    for i in range(len(pts) - 1):
        for j in range(n): f.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    if closed_ends: f += [tuple(range(n))[::-1], tuple(range((len(pts) - 1) * n, len(pts) * n))]
    return v, f

def caps(p, q, r1, r2, n=14):
    a = tube([p, q], [r1, r2], n); return join([a, ell(p, (r1,) * 3, n=n), ell(q, (r2,) * 3, n=n)])

def join(parts):
    v, f = [], []
    for a, b in parts: k = len(v); v += list(a); f += [tuple(i + k for i in x) for x in b]
    return v, f

def mirror(p): v, f = p; return [Vector((-a[0], a[1], a[2])) for a in v], [x[::-1] for x in f]
def both(p): return join([p, mirror(p)])
def tf(p, M): return [M @ Vector(a) for a in p[0]], p[1]

def turned(prof, n=32, ring=None):
    v, f = [], []
    for r, z in prof:
        for j in range(n): a = 2 * math.pi * j / n; k = r * (ring(a, z) if ring else 1); v.append(Vector((k * math.cos(a), k * math.sin(a), z)))
    for i in range(len(prof) - 1):
        for j in range(n): f.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    return v, f

def fuse(name, parts, m, voxel, smooth=6, tris=4000, shape=None):
    o = obj(name, *join(parts), m); bpy.context.view_layer.objects.active = o
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True)
    a = o.modifiers.new("r", "REMESH"); a.mode = "VOXEL"; a.voxel_size = voxel; a.use_smooth_shade = True
    b = o.modifiers.new("s", "SMOOTH"); b.factor = .5; b.iterations = smooth
    for x in ("r", "s"): bpy.ops.object.modifier_apply(modifier=x)
    if shape:
        for v in o.data.vertices: v.co = shape(v.co.copy(), v.normal.copy())
    t = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if t > tris:
        d = o.modifiers.new("d", "DECIMATE"); d.ratio = tris / t; bpy.ops.object.modifier_apply(modifier="d")
    o.data.shade_smooth(); return o

# ---------------------------------------------------------------- toro (1Re 7:25)
def toro():
    m = mat("rame", (.72, .33, .17), 1, .35)
    p = [ell((0, .42, 1.02), (.30, .46, .33)), ell((0, -.02, .98), (.33, .55, .36)), ell((0, -.42, 1.05), (.29, .36, .40)), ell((0, -.40, 1.33), (.15, .27, .14)),
         ell((0, .72, 1.12), (.20, .16, .18)), ell((0, -.62, .90), (.13, .16, .24)),
         caps((0, -.55, 1.18), (0, -.92, 1.34), .25, .17), ell((0, -.80, 1.06), (.05, .22, .15), (25, 0, 0)),
         ell((0, -1.02, 1.36), (.145, .17, .14)), caps((0, -1.08, 1.32), (0, -1.33, 1.13), .115, .082), ell((0, -1.36, 1.11), (.088, .06, .07))]
    p += [both(ell((.12, -1.02, 1.44), (.05, .06, .04))), both(ell((.115, -1.12, 1.35), (.03, .04, .034)))]
    # zampe anteriori e posteriori con ginocchia e garretti
    p += [both(join([caps((.19, -.45, .86), (.19, -.47, .50), .125, .075), ell((.19, -.475, .47), (.07, .075, .07)), caps((.19, -.47, .46), (.19, -.46, .13), .052, .048), ell((.19, -.47, .11), (.062, .07, .05))]))]
    p += [both(join([ell((.19, .55, .86), (.13, .22, .28)), caps((.19, .56, .72), (.19, .70, .50), .11, .068), caps((.19, .70, .50), (.19, .63, .13), .058, .05), ell((.19, .62, .11), (.062, .07, .05))]))]
    b = fuse("corpo", p, m, .018, 5, 7000)
    q = [both(tube([(.09, -1.0, 1.47), (.19, -1.0, 1.51), (.29, -1.04, 1.56), (.345, -1.08, 1.66), (.335, -1.10, 1.76)], [.042, .038, .031, .02, .004], 10)),
         both(ell((.215, -.985, 1.41), (.10, .022, .05), (0, 12, 10), 12)), both(tube([(.19, -.47, .10), (.19, -.485, .0)], [(.062, .07), (.075, .085)], 12)),
         both(tube([(.19, .62, .10), (.19, .605, .0)], [(.062, .07), (.075, .085)], 12)),
         tube([(0, .86, 1.2), (0, .93, 1.08), (0, .93, .8), (0, .91, .55)], [.035, .028, .02, .016], 8), ell((0, .91, .47), (.035, .035, .11), n=10)]
    return [b, obj("corna", *join(q), m)]

# ---------------------------------------------------------------- figura umana in lunga veste (altezza ~1,75 m)
def veste(hem=.30, folds=11, seed=0, waist=1.06):
    def ring(a, z):
        t = max(0, min(1, (waist - z) / waist)); s = math.sin(a * folds + 1.3 * math.sin(a * 2 + seed) + z * .7)
        return (1 + .085 * t * s + .03 * t * math.sin(a * 23 + seed)) * (1 - .24 * abs(math.sin(a)) ** 2)
    prof = [(hem * .97, .035), (hem, .05), (hem * .95, .25), (hem * .84, .55), (hem * .70, .85), (.175, waist), (.20, 1.2), (.215, 1.34), (.19, 1.44), (.10, 1.49), (.0, 1.5)]
    fine = []
    for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
        for k in range(3): fine.append((r0 + (r1 - r0) * k / 3, z0 + (z1 - z0) * k / 3))
    return turned(fine + [prof[-1]], 88, ring)

def testa(z=1.62):
    return [caps((0, .0, 1.46), (0, -.005, 1.56), .058, .055), ell((0, -.005, z), (.076, .095, .115)), ell((0, -.045, z - .055), (.055, .055, .06)),
            ell((0, -.103, z - .012), (.013, .02, .024), (18, 0, 0), 10), both(ell((.079, 0, z - .01), (.012, .022, .032), n=10)), both(ell((.032, -.083, z + .022), (.026, .016, .008), n=10))]

def sacerdote(nome, posa):
    lino, pelle, fascia, barba = mat("lino", (.86, .83, .76)), mat("pelle", (.50, .30, .19)), mat("fascia", (.10, .13, .34)), mat("barba", (.16, .11, .08))
    arms = {"riposo": ((.215, 1.38), (.27, .0, 1.12), (.23, -.10, .88)), "porta": ((.215, 1.38), (.265, -.04, 1.13), (.16, -.30, 1.10)), "prega": ((.215, 1.38), (.34, -.08, 1.25), (.36, -.22, 1.55))}[posa]
    (sx, sz), el, wr = arms
    body = obj("veste", *veste(.27, 10, 2), lino)
    sl = obj("maniche", *both(join([caps((sx - .03, 0, sz), el, .078, .075), tube([el, Vector(el).lerp(Vector(wr), .8)], [.075, .092], 14)])), lino)
    mano = Vector(wr) + (Vector(wr) - Vector(el)).normalized() * .05
    hands = obj("mani", *both(join([caps(el, wr, .036, .028), ell(mano, (.036, .03, .055))])), pelle)
    head = fuse("testa", testa(), pelle, .008, 3, 1500)
    beard = obj("barba", *join([ell((0, -.062, 1.535), (.058, .048, .075), (10, 0, 0), 14)]), barba)
    turb = [tube([(.092 * math.cos(a) * (1 - .1 * k), .004 + .108 * math.sin(a) * (1 - .1 * k), 1.675 + .033 * k + .012 * math.sin(a + k * 2)) for a in [2 * math.pi * i / 24 for i in range(25)]], .029, 8, False) for k in range(3)] + [ell((0, .004, 1.725), (.082, .095, .055), n=16)]
    t = obj("turbante", *join(turb), lino)
    belt = obj("cintura", *join([turned([(.178, 1.0), (.193, 1.01), (.193, 1.1), (.182, 1.11)], 40, lambda a, z: 1 - .24 * abs(math.sin(a)) ** 2), tube([(.03, -.15, 1.03), (.04, -.2, .8), (.035, -.21, .6)], [(.03, .008)] * 3, 8)]), fascia)
    feet = obj("piedi", *both(ell((.09, -.08, .03), (.045, .12, .035), n=12)), pelle)
    return [body, sl, hands, head, beard, t, belt, feet]

# ---------------------------------------------------------------- cherubino (1Re 6:23-28): 10 cubiti, ali di 5 cubiti ciascuna
def penna(L, W, curl=.05):
    v, f = [], []; n = 7
    for i in range(n + 1):
        t = i / n; w = W * math.sin(math.pi * min(1, .12 + .80 * t)) ** .6 if i < n else W * .12
        for x, h in ((-w, 0), (-w * .5, .10 * W), (0, .30 * W), (w * .5, .10 * W), (w, 0)): v.append(Vector((x, h + curl * L * t * t, -L * t)))
    for i in range(n):
        for j in range(4): a = i * 5 + j; f.append((a, a + 1, a + 6, a + 5))
    return v, f

def ala(span, S):
    """Ala destra: dalla spalla verso +x fino a span, penne pendenti."""
    bone = [Vector((.10 * S, .07 * S, 1.36 * S)), Vector((.30 * S, .13 * S, 1.60 * S)), Vector((span * .55, .13 * S, 1.70 * S)), Vector((span * .86, .11 * S, 1.60 * S))]
    def at(t):
        t *= 3; i = min(2, int(t)); return bone[i].lerp(bone[i + 1], t - i)
    parts = [tube([at(i / 12) for i in range(13)], [.055 * S * (1 - .5 * i / 12) for i in range(13)], 10)]
    for row, (n, L0, L1, W, off) in enumerate(((17, .62, .80, .050, .0), (15, .40, .46, .043, -.018), (13, .22, .24, .036, -.034), (11, .11, .12, .03, -.046))):
        for i in range(n):
            t = i / (n - 1); p = at(t); a = math.radians(4 + 72 * t ** 2.2); L = (L0 + (L1 - L0) * t) * S
            reach = (span - p.x) / max(.05, math.sin(a)); L = min(L, reach) if t > .5 else L
            M = Matrix.Translation(p + Vector((0, off * S, .02 * S))) @ Matrix.Rotation(-a, 4, "Y") @ Matrix.Rotation(math.pi, 4, "Z")
            parts.append(tf(penna(L, W * S * 1.12, .03), M))
    return join(parts)

def cherubino():
    m = mat("oro", (.93, .66, .26), 1, .28); S = 10 * C / 1.80; k = Matrix.Diagonal((S, S, S, 1))
    b = obj("veste", *tf(veste(.29, 12, 1), k), m)
    arms = both(join([caps((.185, 0, 1.38), (.27, -.05, 1.14), .072, .066), tube([(.27, -.05, 1.14), (.14, -.24, 1.20)], [.066, .085], 14), caps((.14, -.24, 1.20), (.05, -.30, 1.235), .034, .03), ell((.025, -.315, 1.25), (.028, .05, .032))]))
    a = obj("braccia", *tf(arms, k), m)
    hair = [ell((0, .02, 1.655), (.092, .10, .105)), both(ell((.078, .025, 1.56), (.036, .06, .10))), ell((0, .07, 1.54), (.085, .05, .13))]
    curls = [ell((.098 * math.cos(t), .02 + .105 * math.sin(t), z), (.024, .024, .024), n=8) for z in (1.70, 1.655, 1.61, 1.565) for t in [2 * math.pi * i / 18 for i in range(18)] if math.sin(t) > (-.45 if z < 1.69 else -1.1)]
    h = fuse("testa", [tf(join(testa()), k)], m, .018, 3, 5000); c = obj("capelli", *tf(join(hair + curls), k), m)
    belt = obj("cintura", *tf(join([turned([(.176, .99), (.196, 1.005), (.196, 1.09), (.182, 1.105)], 48, lambda a, z: 1 - .24 * abs(math.sin(a)) ** 2), tube([(.0, -.15, 1.03), (.015, -.205, .8), (.01, -.23, .5)], [(.035, .01)] * 3, 8)]), k), m)
    f = obj("piedi", *tf(both(ell((.09, -.12, .035), (.045, .12, .035), n=12)), k), m)
    w = obj("ali", *both(ala(5 * C, S)), m)
    return [b, a, h, c, belt, f, w]

# ---------------------------------------------------------------- candelabro a sette bracci (Eso 25:31-37; 1Re 7:49)
def candelabro():
    m = mat("oro", (.93, .66, .26), 1, .28); H = 1.5; top = 1.38; p = []
    p.append(turned([(0, 0), (.235, 0), (.24, .02), (.20, .045), (.15, .06), (.10, .11), (.055, .17), (.035, .22), (.03, .26), (.05, .28), (.05, .30), (.022, .33), (.02, .60), (.018, top - .06)], 28))
    def nodo(x, z, s=1): return turned([(.0, -.03 * s), (.017, -.03 * s), (.036 * s, -.008 * s), (.036 * s, .008 * s), (.017, .03 * s), (0, .03 * s)], 12)
    def add(q, x, z): p.append(tf(q, Matrix.Translation((x, 0, z))))
    def lampada(x): add(turned([(.014, -.07), (.02, -.05), (.042, -.02), (.036, -.012), (.014, -.008), (.03, .0), (.062, .02), (.066, .034), (.056, .034), (.03, .016), (0, .012)], 16), x, top); p.append(ell((x, -.062, top + .03), (.016, .03, .012), n=10))
    for z in (.45, .60, .75, .90, 1.05, 1.2): add(nodo(0, 0, 1.15), 0, z)
    lampada(0)
    for R, zc in ((.17, 1.06), (.34, .90), (.51, .74)):
        zc = top - .06 - .10; pts = [(R * math.sin(a), 0, zc - R * math.cos(a) * 1.0) for a in [math.pi / 2 * i / 14 for i in range(15)]] + [(R, 0, top - .06)]
        p.append(both(tube(pts, .0165, 10)))
        for i in (4, 8, 12): x, _, z = pts[i]; add(nodo(0, 0, .95), x, z); add(nodo(0, 0, .95), -x, z)
        lampada(R); lampada(-R)
    return [obj("candelabro", *join(p), m)]

# ---------------------------------------------------------------- ulivo
def ulivo(seed):
    random.seed(seed); bark, leaf = mat("corteccia", (.23, .19, .15), 0, .95), mat("foglie", (.30, .36, .20), 0, .75)
    tips, parts = [], []
    def ramo(p, d, r, L, depth):
        pts, rad = [p.copy()], [r]
        for i in range(4):
            d = (d + Vector([random.uniform(-.28, .28) for _ in range(3)]) + Vector((0, 0, .06))).normalized(); p = p + d * L / 4; pts.append(p.copy()); rad.append(r * (1 - .13 * (i + 1)))
        parts.append(tube(pts, rad, 7 if depth else 10, False))
        if depth == 2: tips.append(p); return
        for i in range(3 if depth else 4):
            a = 2 * math.pi * (i + random.random() * .6) / (3 if depth else 4); ramo(p, (d * .7 + Vector((math.cos(a), math.sin(a), .35 + .3 * random.random())) * .85).normalized(), r * .52, L * .72, depth + 1)
    ramo(Vector((0, 0, -.25)), Vector((.12, .05, 1)).normalized(), .25, 1.15, 0)
    t = obj("tronco", *join(parts), bark)
    for v in t.data.vertices: v.co += v.normal * .10 * noise.noise(v.co * 3.1) * (1.6 - min(1.4, v.co.z * .6))
    v, f = [], []
    for c in tips:
        R = random.uniform(.50, .78)
        for _ in range(84):
            n = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(.15, 1))).normalized(); q = c + n * R * random.uniform(.55, 1.05); q.z = c.z + (q.z - c.z) * .75
            d = (n + Vector([random.uniform(-.8, .8) for _ in range(3)])).normalized(); s = d.cross(n + Vector((.01, .3, .02))).normalized(); L, W = random.uniform(.16, .28), random.uniform(.05, .085); k = len(v)
            v += [q - d * L / 2, q + s * W, q + d * L / 2, q - s * W]; f.append((k, k + 1, k + 2, k + 3))
    me = obj("chioma", v, f, leaf, False); me.data.shade_smooth()
    cen = sum(tips, Vector()) / len(tips); me.data.normals_split_custom_set_from_vertices([(Vector(x.co) - cen + Vector((0, 0, .8))).normalized() for x in me.data.vertices])
    return [t, me]

todo = {"toro": toro, "cherubino": cherubino, "candelabro": candelabro, "sacerdote_a": lambda: sacerdote("a", "riposo"), "sacerdote_b": lambda: sacerdote("b", "porta"), "sacerdote_c": lambda: sacerdote("c", "prega"), "ulivo_a": lambda: ulivo(4), "ulivo_b": lambda: ulivo(9)}
for name, fn in todo.items():
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete()
    obs = fn()
    for o in obs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + ".glb"), use_selection=True, export_apply=True, export_texcoords=False)
    lo = [min((o.matrix_world @ v.co)[i] for o in obs for v in o.data.vertices) for i in range(3)]; hi = [max((o.matrix_world @ v.co)[i] for o in obs for v in o.data.vertices) for i in range(3)]
    print("FORMA", name, "tri", sum(len(p.vertices) - 2 for o in obs for p in o.data.polygons), "da", [round(x, 2) for x in lo], "a", [round(x, 2) for x in hi], flush=True)
    if PREV:
        s = bpy.context.scene
        if not s.camera:
            cd = bpy.data.cameras.new("c"); cd.type = "ORTHO"
        cd = bpy.data.cameras.new("c"); cd.type = "ORTHO"; cam = bpy.data.objects.new("c", cd); s.collection.objects.link(cam); s.camera = cam
        c = Vector([(a + b) / 2 for a, b in zip(lo, hi)]); d = Vector((.75, -1.1, .45)).normalized() if name == "toro" else Vector((.3, -1, .16)).normalized()
        cam.location = c + d * 30; cam.rotation_euler = d.to_track_quat("Z", "Y").to_euler(); cd.ortho_scale = max(b - a for a, b in zip(lo, hi)) * 1.12
        s.render.engine = "BLENDER_WORKBENCH"; s.display.shading.light = "STUDIO"; s.display.shading.color_type = "MATERIAL"; s.display.shading.show_cavity = True; s.display.shading.show_shadows = True
        s.render.resolution_x = s.render.resolution_y = 640; s.render.filepath = os.path.join(PREV, name + ".png"); bpy.ops.render.render(write_still=True)
