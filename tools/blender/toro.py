"""Toro di rame del Mare (1Re 7:25), ricalcato sulla tavola 08 (Gemini): blender -b --factory-startup --python toro.py -- <uscita glb> <cartella confronti>"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); import bpy, math, numpy as np
sys.argv, ARG = ['x', '--', '/dev/null'], sys.argv[sys.argv.index('--') + 1:]
src = open(os.path.join(os.path.dirname(__file__), 'forme.py'), encoding='utf8').read().split('todo = {')[0]; exec(src)
from ricalco import *
bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
R = os.path.join(os.path.dirname(__file__), '../../riferimenti/gemini/08_toro.jpg'); img = immagine(os.path.abspath(R))
bronzo = lambda p: distanza(distanza((p.max(2) - p.min(2)) / np.maximum(p.max(2), .02) > .16) > -1.5) > 1.5
def pulita(p): m = (p.max(2) - p.min(2)) / np.maximum(p.max(2), .02) > .17; return riempi(distanza(~(distanza(m) <= 2)) > 2, 160)
lato = Vista(img, (225, 235, 680, 622), 450, 620, pulita, pieni=[(345, 350, 620, 470), (290, 310, 345, 390)]); fronte = Vista(img, (40, 235, 222, 623), 131, 621, pulita, pieni=[(105, 290, 158, 390), (80, 395, 182, 470)])
P = lambda x, y, r: (Vector((x - 450, y, 620 - r)))
def nodo(x, r, rx, rz, ry, y=0): return ell(P(x, y, r), (rx, ry, rz), n=24)
def gamba(pt, y, sy=1.): # catena di segmenti (x, riga, raggio) con lato y
    return join([caps(P(a[0], y, a[1]), P(b[0], y, b[1]), a[2], b[2], 14) for a, b in zip(pt, pt[1:])])
corpo = [nodo(395, 418, 56, 78, 56), nodo(425, 378, 60, 46, 44), nodo(470, 414, 95, 74, 62), nodo(540, 408, 80, 66, 60), nodo(597, 400, 52, 65, 54), nodo(378, 462, 26, 36, 20),
         nodo(365, 372, 48, 62, 38), nodo(340, 352, 40, 50, 33), nodo(318, 326, 26, 28, 30), nodo(309, 306, 17, 20, 36), nodo(330, 322, 26, 22, 30), nodo(296, 338, 26, 27, 31), nodo(302, 364, 24, 24, 24), nodo(272, 362, 22, 20, 24), nodo(253, 384, 15, 16, 21), nodo(262, 378, 18, 15, 21)]
corpo += [both_y for y in (-1, 1) for both_y in (nodo(287, 328, 13, 8, 8, 28 * y), nodo(284, 334, 6, 6, 5, 34 * y))]
corpo += [nodo(405, 440, 40, 56, 26, -36), nodo(405, 440, 40, 56, 26, 36), nodo(605, 435, 42, 62, 28, -32), nodo(600, 435, 42, 62, 28, 32)]
corpo += [gamba([(405, 470, 26), (411, 510, 20), (407, 548, 16.5), (404, 575, 12), (400, 595, 13.5), (397, 608, 13)], -40), gamba([(415, 470, 24), (424, 510, 18), (424, 548, 15), (425, 575, 11.5), (424, 595, 12.5), (421, 608, 13)], 40),
          gamba([(606, 470, 32), (618, 500, 22), (632, 526, 16), (626, 560, 11), (620, 592, 12.5), (613, 608, 13)], -38), gamba([(590, 470, 30), (598, 498, 20), (600, 526, 15), (592, 560, 11), (584, 592, 12), (577, 608, 13)], 38)]
m = mat('rame', (.72, .33, .17), 1, .35)
b = fuse('corpo', corpo, m, 2.6, 16, 10 ** 9)
print('SAGOME', aderisci(b, [(lato, 0), (fronte, 1)], 9, tieni=lambda c: np.clip((c[:, 2] - 32) / 14, 0, 1)))
rilievo(b, lato, 0, 34); rilievo(b, fronte, 1, 40, -1)
for md in ('s',): s_ = b.modifiers.new(md, 'SMOOTH'); s_.factor = .4; s_.iterations = 1; bpy.context.view_layer.objects.active = b; bpy.ops.object.modifier_apply(modifier=md)
t = sum(len(p.vertices) - 2 for p in b.data.polygons); d = b.modifiers.new('d', 'DECIMATE'); d.ratio = 15000 / t; bpy.ops.object.modifier_apply(modifier='d'); b.data.shade_smooth()
extra = []
for y in (-1, 1):
    extra += [tube(*curva([(P(318, 16 * y, 292), 14), (P(315, 34 * y, 293), 13), (P(310, 52 * y, 296), 11.5), (P(302, 67 * y, 289), 9.5), (P(292, 74.5 * y, 270), 6), (P(281, 72 * y, 245), 1)], 5), 16),
              tube([P(321, 34 * y, 312), P(322, 48 * y, 316), P(321, 62 * y, 318), P(320, 74 * y, 318), P(320, 83 * y, 317)], [(5, 6), (6, 12), (6, 13.5), (5, 11), (1.5, 2)], 12)]
extra += [tube([P(612, 0, 345), P(640, 0, 348), P(653, 0, 368), P(659, 0, 410), P(658, 0, 460), P(654, 0, 492), P(653, 0, 515), P(656, 0, 535), P(658, 0, 553)], [10, 8, 7, 6, 5.5, 6.5, 10, 8, 1.5], 12)]
zoc = [(397, -40), (421, 40), (613, -38), (577, 38)]
extra += [tube([P(x + 3, y, 598), P(x, y, 607), P(x - 3, y, 619.5)], [(13, 13), (14.5, 15), (17, 17.5)], 14) for x, y in zoc]
q = obj('corna', *join(extra), m); q.data.shade_smooth()
confronto('toro', [b, q], [(lato, 0), (fronte, 1)], ARG[1])
# in metri: alto come prima (1,76 m alle corna), rivolto verso -y (nel glTF +z)
k = 1.76 / 374; M_ = Matrix.Rotation(math.pi / 2, 4, 'Z') @ Matrix.Scale(k, 4)
for o in (b, q): o.data.transform(M_); o.data.update()
bpy.ops.object.select_all(action='SELECT'); [x.select_set(x.type == 'MESH') for x in bpy.data.objects]; bpy.ops.export_scene.gltf(filepath=ARG[0], use_selection=True, export_yup=True); print('FATTO', [len(o.data.polygons) for o in (b, q)], [round(v, 2) for v in b.dimensions])
