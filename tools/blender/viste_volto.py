"""Viste guida dei volti per il pittore di texture: fronte e tre quarti affiancati (1536x1024), testa rasata e senza barba.
Registra le camere in viste.json: proietta_volto.py riporta poi l'immagine ridipinta sulla mappatura del modello.
BLENDER_USER_RESOURCES=<profilo con MPFB> blender -b --python viste_volto.py -- <cartella> <nome...>"""
import bpy, sys, os, json, math, numpy as np
from mathutils import Vector as V
sys.path.insert(0, os.path.dirname(__file__)); import umani as U
A = sys.argv[sys.argv.index('--') + 1:]; OUT = os.path.abspath(A[0]); os.makedirs(OUT, exist_ok=True); sc = bpy.context.scene
LENTE, SENSORE, DIST, GIRI = 107, 24, 1.35, (0, 52) # verticale 24 mm
def fuoco(occhi): return V(occhi) + V((0, .075, -.026))
def camera(mira, giro, k): # giro in gradi verso la sinistra del soggetto (x positiva)
    a = math.radians(giro); return mira + V((math.sin(a), -math.cos(a), 0)) * DIST * k
def scheda(): # Cycles sulla scheda video se c'è
    pr = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA'):
        try: pr.compute_device_type = t; pr.get_devices(); [setattr(d, 'use', d.type == t) for d in pr.devices]; sc.cycles.device = 'GPU'; return t
        except TypeError: pass
if __name__ == '__main__':
    sc.render.engine = 'CYCLES'; print('motore', scheda()); sc.render.use_persistent_data = True
    for n in A[1:]:
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)
        b, pz, D, p = U.crea(n); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); e = b.evaluated_get(dg); v = np.array([q.co for q in e.data.vertices]); k = v[:, 2].max() / 1.69
        im = U.pelle_mista(D, p, os.path.join(OUT, n + '_base.jpg')); U.materiale(b, im, rug=.75); oc = bpy.data.images.load(os.path.join(D, 'eyes/materials/brown_eye.png')); U.senza_cornea(pz['occhi'], oc); U.materiale(pz['occhi'], oc, rug=.3)
        for x in ('capelli', 'barba', 'ciglia', 'sopracciglia'):
            if x in pz: bpy.data.objects.remove(pz[x])
        o = pz['occhi'].evaluated_get(dg) if 0 else pz['occhi']; q = np.array([o.matrix_world @ x.co for x in o.data.vertices]); occhi = q.mean(0); mira = fuoco(occhi); m = b.data.materials[0]; N = m.node_tree; bs = next(x for x in N.nodes if x.type == 'BSDF_PRINCIPLED'); ge = N.nodes.new('ShaderNodeNewGeometry'); vm = N.nodes.new('ShaderNodeVectorMath'); vm.operation = 'DISTANCE'; vm.inputs[1].default_value = (0, occhi[1] + .075, occhi[2] - .06); N.links.new(ge.outputs['Position'], vm.inputs[0]); lt = N.nodes.new('ShaderNodeMath'); lt.operation = 'GREATER_THAN'; lt.inputs[1].default_value = (.114 if n.startswith('bambin') else .140) * float(v[:, 2].max() - occhi[2]) / .115; N.links.new(vm.outputs['Value'], lt.inputs[0]); sz = N.nodes.new('ShaderNodeSeparateXYZ'); N.links.new(ge.outputs['Position'], sz.inputs[0]); so_ = N.nodes.new('ShaderNodeMath'); so_.operation = 'LESS_THAN'; so_.inputs[1].default_value = occhi[2] - .10; N.links.new(sz.outputs[2], so_.inputs[0]); e_ = N.nodes.new('ShaderNodeMath'); e_.operation = 'MULTIPLY'; N.links.new(lt.outputs[0], e_.inputs[0]); N.links.new(so_.outputs[0], e_.inputs[1]); mx = N.nodes.new('ShaderNodeMixRGB'); N.links.new(e_.outputs[0], mx.inputs[0]); N.links.new(bs.inputs['Base Color'].links[0].from_socket, mx.inputs[1]); mx.inputs[2].default_value = (.62, .55, .43, 1); N.links.new(mx.outputs[0], bs.inputs['Base Color']) # tunica: spalle coperte
        sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = True
        testa = v[v[:, 2] > occhi[2] - .13 * k]; kt = float(v[:, 2].max() - occhi[2]) / .115; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND'); bg.inputs[0].default_value = (.5, .5, .5, 1); bg.inputs[1].default_value = 1.15
        for rz, en in ((.7, .5), (-.7, .5)): so = bpy.data.lights.new('s', 'SUN'); so.energy = en; so.angle = 1.2; l = bpy.data.objects.new('s', so); l.rotation_euler = (1.0, 0, rz); sc.collection.objects.link(l)
        ca = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(ca); sc.camera = ca; ca.data.sensor_fit = 'VERTICAL'; ca.data.sensor_height = SENSORE; ca.data.lens = LENTE; sc.render.resolution_x, sc.render.resolution_y = 768, 1024; sc.view_settings.view_transform = 'Standard'; dati = dict(mira=list(mira), k=kt, giri=GIRI, viste=[])
        for j, g in enumerate(GIRI):
            ca.location = camera(mira, g, kt); ca.rotation_euler = (mira - ca.location).to_track_quat('-Z', 'Y').to_euler(); bpy.context.view_layer.update(); sc.render.filepath = os.path.join(OUT, f'{n}_{j}.png'); bpy.ops.render.render(write_still=True)
            M = ca.calc_matrix_camera(bpy.context.evaluated_depsgraph_get(), x=768, y=1024) @ ca.matrix_world.inverted(); dati['viste'].append([list(r) for r in M])
        json.dump(dati, open(os.path.join(OUT, n + '.json'), 'w')); print('FATTO', n, round(k * 1.69, 2), round(kt, 3))
