"""Rocce dell'acqua: parete con la grotta di Ghihon, massi di sponda, lastroni che coprono il canale.
blender -b --factory-startup --python tools/blender/acque.py -- asset/modelli/acque
Locale: x = verso in cui sgorga l'acqua, z = alto, origine sul pelo dell'acqua alla bocca della grotta. Metri."""
import bpy, bmesh, math, os, sys
from mathutils import Vector as V, noise
USCITA = os.path.abspath(sys.argv[sys.argv.index('--') + 1]); os.makedirs(USCITA, exist_ok=True)
def fr(p, f, s=0, o=5): # rumore frattale in -1..1 circa
    v = 0; a = 1; q = V(p) * f + V((s * 7.3, s * 3.1, s * 5.7))
    for _ in range(o): v += a * noise.noise(q); q *= 2.07; a *= .5
    return v
def ss(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def strati(z, y, s=0): # il calcare si rompe a banchi: sporgenze a gradino lungo la quota
    u = (z + .25 * fr((y, 0, 0), .35, s, 2)) / .62; k = math.floor(u); f = u - k; h = noise.noise(V((k * 3.7 + s, .5, y * .25)))
    return .30 * h - .16 * ss(.82, 1., f) + .05 * ss(0, .2, f)
def fine(nome, bm):
    bm.normal_update()
    if nome == 'grotta':
        if sum(f.normal.x * f.calc_area() for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    else: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    uv = bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        f.smooth = True; n = f.normal; a = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops: c = l.vert.co; l[uv].uv = ((c.y, c.z) if a == 0 else (c.x, c.z) if a == 1 else (c.x, c.y)); l[uv].uv = l[uv].uv / 4
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); tri = sum(len(p.vertices) - 2 for p in me.polygons); bm.free()
    m = bpy.data.materials.get('roccia') or bpy.data.materials.new('roccia'); me.materials.append(m); me.set_sharp_from_angle(angle=math.radians(38))
    o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.export_scene.gltf(filepath=f'{USCITA}/{nome}.glb', export_format='GLB', use_selection=True, export_apply=True, export_materials='EXPORT', export_image_format='NONE'); print('FATTO', nome, tri, 'triangoli', flush=True)
def grotta():
    L, NY, NZ, NT = 7.4, 104, 50, 18; bm = bmesh.new(); g = []
    for i in range(NY + 1):
        y = (i / NY * 2 - 1) * L; k = abs(y) / L; H = max(.25, 4.5 * (1 - k ** 2.4 * .93) + .55 * fr((y, 0, 3), .45, 2, 3)); riga = []
        davanti = 3.6 * k ** 2.6 # la parete abbraccia la polla
        for j in range(NZ + NT + 1):
            if j <= NZ: # parete
                z = -1.1 + (H + 1.1) * j / NZ; b = .12 * (z + 1.1) ** 1.15
                x = davanti - b + .42 * fr((y, z, 0), .42, 1, 6) + strati(z, y)
                r = math.hypot((y + .15 * fr((0, z, 0), .9, 5, 2)) / (1.45 + .3 * noise.noise(V((y, z, 9)))), (z + .5) / 2.05) # bocca della grotta
                if r < 1: x -= 3.4 * math.sqrt(1 - r * r) ** .7
                p = V((x, y + .12 * fr((z, y, 4), .8, 7, 3), z))
            else: # ciglio: torna indietro sul pendio e vi si infila
                t = (j - NZ) / NT; p0 = riga[NZ]; p = V((p0.x - 3.4 * t, p0.y, p0.z + 1.75 * t * (1 - k * .5) + .20 * fr((3 * t, y, 0), .9, 8, 4) - 1.5 * ss(.72, 1, t)))
            riga.append(p)
        g.append([bm.verts.new(p) for p in riga])
    for i in range(NY):
        for j in range(NZ + NT): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
    fine('grotta', bm)
def masso(n, dim, s, liv=3):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=liv, radius=1)
    for v in bm.verts:
        c = v.co.copy(); q = V([math.copysign(abs(a) ** .72, a) for a in c]); q *= 1 + .26 * fr(c, .9, s, 5); q.z += .10 * strati(c.z * 1.4, c.x, s) * 2
        for a, w in ((V((.7, .3, .64)), .78), (V((-.5, .8, .33)), .82), (V((.2, -.9, .38)), .8)): # facce di rottura
            a = a.normalized(); e = q.dot(a) - w
            if e > 0: q -= a * e * .8
        v.co = V((q.x * dim[0], q.y * dim[1], q.z * dim[2]))
    fine(f'masso_{n}', bm)
def lastra(n, a, b, h, s): # a lungo il canale, b di traverso
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=7, use_grid_fill=True)
    for v in bm.verts:
        c = v.co.copy(); r = V([math.copysign(min(.5, abs(k) + 0), k) for k in c]); e = sorted(abs(k) for k in c); sp = max(0, e[1] - .36) * .5
        x = r.x * a * (1 - sp * .35); y = r.y * b * (1 - sp * .3); z = r.z * h * (1 - sp * 1.2)
        x += .07 * fr((c.x * 2, c.y * 2, s), 1.1, s, 4) * a; y += .05 * fr((c.y * 2, c.x * 2, s + 4), 1.1, s, 4) * b; z += (.035 * fr((x, y, 2), 1.6, s, 5) if c.z > 0 else -.02)
        v.co = V((x, y, z))
    fine(f'lastra_{n}', bm)
grotta()
for i, d in enumerate([(.36, .27, .17), (.27, .24, .20), (.48, .30, .16), (.62, .46, .40), (.20, .16, .11)]): masso(i, d, 11 + i, 2 if i == 4 else 3)
for i, d in enumerate([(.86, 2.5, .24), (.70, 2.3, .21), (1.05, 2.6, .27)]): lastra(i, *d, 31 + i)
