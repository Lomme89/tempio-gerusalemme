"""Corpi e volti con MPFB (MakeHuman, risorse CC0): lineamenti, pelle mescolata, occhi, sopracciglia, ciglia, capelli, barba.
blender -b --python umani.py -- <cartella> <nome...>   (BLENDER_USER_RESOURCES = profilo con MPFB)"""
import bpy, sys, os, math, importlib, numpy as np
from mathutils import Vector as V
def servizi():
    m = next(k for k in sys.modules if k.endswith('.mpfb') and k.startswith('bl_ext')); s = lambda n, c: getattr(importlib.import_module(f'{m}.services.{n}'), c); return s('humanservice', 'HumanService'), s('targetservice', 'TargetService'), s('locationservice', 'LocationService')
# lineamenti: nomi dei parametri MPFB senza suffisso; positivo = incr, negativo = decr
P = {
 'uomo_a':  dict(sesso=1, eta=.56, musc=.60, peso=.48, alt=.52, afr=.16, asi=.06, scuro=.34, pelle='middleage_%s_male', capelli='short02', barba='grinsegold_beard_sigmund_wip', ciglia='eyelashes02', sop='eyebrow001', tinta=(.055, .038, .030),
   e={'mouth-corner-puller': .30, 'eyebrows-inner-up': .25},
   a={'brown-1-l': .5, 'nose-1-r': .35, 'mouth-1-l': .3}, t={'nose/nose-hump': .45, 'nose/nose-scale-vert': .25, 'nose/nose-width2': -.2, 'cheek/cheek-bones': .3, 'chin/chin-width': .2, 'head/head-oval': .4}),
 'uomo_b':  dict(sesso=1, eta=.42, musc=.72, peso=.52, alt=.45, afr=.30, asi=.05, scuro=.55, pelle='young_%s_male', capelli='short01', barba='grinsegold_beard_sigmund_wip', ciglia='eyelashes02', sop='eyebrow008', tinta=(.030, .022, .019), corta=.6,
   e={'eye-slit': .12, 'eyebrows-extern-up': .20},
   a={'jaw-1-r': .4, 'eye-2-l': .35, 'nose-2-l': .3}, t={'nose/nose-flaring': .3, 'nose/nose-width3': .25, 'nose/nose-hump': .1, 'mouth/mouth-lowerlip-volume': .4, 'mouth/mouth-upperlip-volume': .3, 'head/head-square': .45, 'cheek/cheek-volume': .3}),
 'uomo_c':  dict(sesso=1, eta=.66, musc=.45, peso=.40, alt=.60, afr=.10, asi=.08, scuro=.28, pelle='middleage_%s_male', capelli='short04', barba='grinsegold_beard_sigmund_wip', ciglia='eyelashes02', sop='eyebrow012', tinta=(.080, .052, .036),
   e={'eye-closure': .08, 'eyebrows-inner-up': .45, 'mouth-corner-puller': .12},
   a={'cheek-1-l': .5, 'brown-2-r': .45}, t={'nose/nose-scale-vert': .3, 'nose/nose-hump': .35, 'nose/nose-point-down': .12, 'cheek/cheek-volume': -.5, 'cheek/cheek-bones': .5, 'head/head-rectangular': .3, 'head/head-scale-vert': .2, 'eyes/eye-bag': .3}),
 'anziano': dict(sesso=1, eta=.93, musc=.35, peso=.42, alt=.42, afr=.12, asi=.06, scuro=.30, pelle='old_%s_male', capelli='short02', barba='grinsegold_beard_sigmund_wip', sotto=1, ciglia='eyelashes02', sop='eyebrow009', tinta=(.50, .47, .43),
   e={'mouth-corner-puller': .45, 'eye-slit': .10, 'eyebrows-inner-up': .40},
   a={'eye-1-r': .5, 'mouth-2-r': .4, 'nose-1-l': .4, 'jaw-2-l': .3}, t={'nose/nose-scale-vert': .35, 'nose/nose-volume': .3, 'nose/nose-hump': .35, 'cheek/cheek-volume': -.4, 'eyes/eye-bag': .5, 'mouth/mouth-lowerlip-volume': -.4, 'ears/ear-scale': .4}),
 'donna_a': dict(sesso=0, eta=.44, musc=.45, peso=.45, alt=.50, afr=.18, asi=.08, scuro=.36, pelle='young_%s_female', capelli='long01', ciglia='eyelashes01', sop='eyebrow005', tinta=(.045, .030, .024),
   e={'mouth-corner-puller': .35, 'eyebrows-up': .15},
   a={'brown-1-r': .35, 'mouth-1-r': .25}, t={'nose/nose-hump': .2, 'nose/nose-scale-vert': .15, 'cheek/cheek-bones': .4, 'mouth/mouth-lowerlip-volume': .3, 'mouth/mouth-upperlip-volume': .25, 'head/head-oval': .5, 'eyes/eye-scale': .5}),
 'donna_b': dict(sesso=0, eta=.53, musc=.45, peso=.60, alt=.42, afr=.10, asi=.12, scuro=.22, pelle='middleage_%s_female', capelli='long01', ciglia='eyelashes01', sop='eyebrow001', tinta=(.075, .045, .032),
   e={'mouth-corner-puller': .55, 'eye-slit': .12, 'eyebrows-inner-up': .15},
   a={'cheek-2-l': .35, 'eye-3-r': .3}, t={'head/head-round': .55, 'cheek/cheek-volume': .45, 'nose/nose-point-up': .2, 'nose/nose-width3': .2, 'mouth/mouth-scale-horiz': .2, 'chin/chin-height': -.2}),
 'donna_c': dict(sesso=0, eta=.86, musc=.38, peso=.55, alt=.38, afr=.16, asi=.06, scuro=.34, pelle='old_%s_female', capelli='long01', ciglia='eyelashes03', sop='eyebrow004', tinta=(.38, .35, .32),
   e={'eyebrows-inner-up': .55, 'mouth-corner-puller': .30, 'eye-slit': .08},
   a={'eye-1-l': .45, 'jaw-1-l': .35, 'mouth-1-r': .35}, t={'nose/nose-scale-vert': .3, 'nose/nose-hump': .3, 'cheek/cheek-volume': -.3, 'eyes/eye-bag': .5, 'mouth/mouth-upperlip-volume': -.4, 'head/head-diamond': .4}),
 'bambino': dict(sesso=.75, eta=.20, musc=.5, peso=.45, alt=.5, afr=.18, asi=.08, scuro=.36, pelle='young_%s_male', capelli='short02', ciglia='eyelashes01', sop='eyebrow011', tinta=(.050, .033, .026), e={'eyebrows-up': .45, 'mouth-corner-puller': .20},
   a={'brown-2-l': .25}, t={'head/head-round': .3, 'cheek/cheek-volume': .2}),
 'bambina': dict(sesso=.1, eta=.205, musc=.5, peso=.45, alt=.5, afr=.12, asi=.08, scuro=.26, pelle='young_%s_female', capelli='ponytail01', ciglia='eyelashes01', sop='eyebrow011', tinta=(.080, .048, .033), e={'mouth-corner-puller': .60, 'eye-slit': .15, 'eyebrows-up': .20},
   a={'mouth-1-l': .25}, t={'head/head-oval': .3}),
 'seduto':  dict(sesso=1, eta=.74, musc=.55, peso=.66, alt=.44, afr=.24, asi=.05, scuro=.46, pelle='middleage_%s_male', capelli='afro01', barba='grinsegold_beard_sigmund_wip', ciglia='eyelashes02', sop='eyebrow009', tinta=(.16, .14, .125),
   e={'eyebrows-left-up': .45, 'mouth-corner-puller': .25},
   a={'nose-4-l': .45, 'cheek-1-r': .4, 'brown-1-l': .4}, t={'nose/nose-volume': .4, 'nose/nose-flaring': .4, 'head/head-round': .4, 'head/head-fat': .35, 'eyes/eye-bag': .35, 'chin/chin-width': .3}),
 'sacerdote_1': dict(sesso=1, eta=.58, musc=.55, peso=.46, alt=.55, afr=.12, asi=.05, scuro=.26, pelle='middleage_%s_male', capelli='short01', barba='grinsegold_beard_sigmund_wip', ciglia='eyelashes02', sop='eyebrow012', tinta=(.060, .040, .030), e={'eyebrows-inner-up': .20, 'mouth-compression': .15, 'mouth-corner-puller': .15},
   a={'brown-2-l': .4, 'nose-2-r': .35, 'jaw-3-l': .3}, t={'nose/nose-hump': .35, 'nose/nose-scale-vert': .35, 'head/head-rectangular': .3, 'cheek/cheek-bones': .3}),
 'sacerdote_2': dict(sesso=1, eta=.80, musc=.50, peso=.58, alt=.50, afr=.20, asi=.05, scuro=.38, pelle='old_%s_male', capelli='short01', barba='grinsegold_beard_sigmund_wip', ciglia='eyelashes02', sop='eyebrow008', tinta=(.27, .25, .23), e={'eye-slit': .10, 'eyebrows-inner-up': .30, 'mouth-corner-puller': .28},
   a={'eye-4-l': .45, 'nose-3-l': .4, 'mouth-2-l': .35}, t={'nose/nose-volume': .3, 'nose/nose-hump': .5, 'head/head-square': .4, 'chin/chin-width': .3}),
}
INVERTITI = ('mouth-scale-horiz', 'nose-flaring', 'nose-hump', 'nose-scale-vert', 'nose-volume', 'nose-width3', 'head-fat', 'head-scale-vert') # parametri che per errore erano al contrario ma uguali sui due lati: l'aspetto approvato è quello, restano così
def parametro(TS, f, su, vecchio=False):
    """File di un parametro. Il nome va chiesto intero: abbreviato, MPFB rende il primo file che comincia così, e a sinistra usciva «decr» e a destra «incr» (una guancia gonfia e una vuota, un occhio grande e uno piccolo). vecchio=True rifà quell'errore, serve solo a riconoscere i vertici dei modelli già pubblicati."""
    if vecchio: return (su and TS.target_full_path(f)) or TS.target_full_path(f + ('-incr' if su else '-decr'))
    if su and f in INVERTITI: su = False
    q = TS.target_full_path(f + ('-incr' if su else '-decr')); return q or TS.target_full_path(f)
# Bambini: la testa di MPFB a quell'età è larga quanto quella di un adulto, con fronte alta e sottogola pieno. Qui si stringe e si alleggerisce (nomi esatti, senza INVERTITI)
RITOCCO = {
 'bambino': {'head/head-round': -9, 'head/head-oval': .55, 'head/head-scale-horiz': -.45, 'forehead/forehead-scale-vert': -.55, 'neck/neck-double': -.6, 'neck/neck-scale-horiz': -.35, 'cheek/cheek-volume': -.35, 'chin/chin-width': -.25, 'chin/chin-prominent': .25},
 'bambina': {'head/head-scale-horiz': -.35, 'forehead/forehead-scale-vert': -.75, 'neck/neck-double': -.5, 'cheek/cheek-volume': -.25, 'chin/chin-width': -.2, 'chin/chin-prominent': .2},
}
def ritocca(b, TS, nome):
    for t, v in RITOCCO.get(nome, {}).items():
        sez, n = t.split('/')
        if v == -9: # toglie un lineamento di partenza
            for q in b.data.shape_keys.key_blocks:
                if n in q.name: q.value = 0
            continue
        for l in (('l-', 'r-') if sez in ('cheek', 'eyes', 'ears') else ('',)):
            q = TS.target_full_path(l + n + ('-incr' if v > 0 else '-decr')) or TS.target_full_path(l + n); TS.load_target(b, q, weight=abs(v), name='r_' + l + n)
def raddrizza(b, p): # guance, mascella e bocca pari, guance non gonfie, labbra quasi neutre
    for q in b.data.shape_keys.key_blocks:
        if q.name.startswith(('a_cheek', 'a_jaw', 'a_mouth')) or 'cheek-volume-incr' in q.name: q.value = 0
        elif q.name.startswith(('a_nose', 'a_eye', 'a_brown')): q.value *= .4
        elif 'mouth-corner-puller' in q.name: q.value *= min(1, .10 / p['e']['mouth-corner-puller'])
def crea(nome, vecchio=False):
    HS, TS, LS = servizi(); p = P[nome]; D = LS.get_user_data(); D = str(D); cauc = 1 - p['afr'] - p['asi']
    b = HS.create_human(macro_detail_dict=dict(gender=p['sesso'], age=p['eta'], muscle=p['musc'], weight=p['peso'], proportions=.55, height=p['alt'], cupsize=.4, firmness=.5, race=dict(asian=p['asi'], caucasian=cauc, african=p['afr'])))
    b.name = 'corpo'
    for t, v in {'eyes/eye-scale': .42 if vecchio else .25, 'eyes/eye-height2': .45 if vecchio else .05, **p['t']}.items(): # gli occhi di base sono più piccoli del vero
        sez, n = t.split('/'); coppia = sez in ('cheek', 'eyes', 'ears')
        for l in (('l-', 'r-') if coppia else ('',)):
            q = parametro(TS, l + n, v > 0, vecchio)
            if not q: print('  parametro assente', l + n); continue
            TS.load_target(b, q, weight=min(abs(v) * 1.35, 1))
    rad = os.path.dirname(os.path.dirname(TS.target_full_path('nose-hump-incr'))) # espressione (unità dei muscoli, mediate fra le tre morfologie) e asimmetrie
    for n, v in p.get('e', {}).items():
        nomi = [n] if any(k in n for k in ('left', 'right')) or n.startswith('mouth') else [n.replace(n.split('-')[0], n.split('-')[0] + l, 1) for l in ('-left', '-right')]
        for i, q in enumerate(nomi):
            for r, w in (('caucasian', cauc), ('african', p['afr']), ('asian', p['asi'])): TS.load_target(b, os.path.join(rad, 'expression', 'units', r, q + '.target.gz'), weight=v * w * (.88 if i else 1), name=f'e_{r[:2]}_{q}')
    for n, v in p.get('a', {}).items(): TS.load_target(b, os.path.join(rad, 'asym', f'asym-{n}.target.gz'), weight=v * .55, name='a_' + n)
    if not vecchio: raddrizza(b, p); ritocca(b, TS, nome)
    pezzi = {}
    def asset(tipo, cart, n):
        d = os.path.join(D, cart, n); f = next(os.path.join(d, x) for x in os.listdir(d) if x.endswith('.mhclo')); o = HS.add_mhclo_asset(f, b, asset_type=tipo, subdiv_levels=0, material_type='MAKESKIN'); return o
    pezzi['occhi'] = asset('Eyes', 'eyes', 'high-poly'); pezzi['sopracciglia'] = asset('Eyebrows', 'eyebrows', p['sop']); pezzi['ciglia'] = asset('Eyelashes', 'eyelashes', p['ciglia']); pezzi['capelli'] = asset('Hair', 'hair', p['capelli'])
    if p.get('barba'): pezzi['barba'] = asset('Clothes', 'clothes', p['barba'])
    if p.get('baffi'): pezzi['baffi'] = asset('Clothes', 'clothes', p['baffi'])
    for k, o in pezzi.items(): o.name = k
    return b, pezzi, D, p
def senza_cornea(o, im): # il guscio trasparente della cornea si toglie: il riflesso umido lo fa il materiale
    w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[..., 3]; uv = o.data.uv_layers.active.data; import bmesh; via = []
    for q in o.data.polygons: c = np.mean([uv[i].uv[:] for i in q.loop_indices], axis=0); via.append(a[int(c[1] % 1 * (h - 1)), int(c[0] % 1 * (w - 1))] < .5)
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i, x in enumerate(via) if x], context='FACES'); bm.to_mesh(o.data); bm.free(); return sum(via)
def immagine(D, cart): d = os.path.join(D, cart); f = [x for x in os.listdir(d) if x.lower().endswith(('.png', '.jpg', '.tif')) and not any(k in x.lower() for k in ('normal', 'bump', 'spec', '_n.', 'disp', '_ao'))]; return os.path.join(d, sorted(f, key=lambda x: ('diffuse' not in x.lower(), x))[0])
def pelle_mista(D, p, out, lato=2048): # chiaro e scuro hanno la stessa mappatura: si mescolano in lineare
    px = []
    for r in ('caucasian', 'african'):
        im = bpy.data.images.load(immagine(D, 'skins/' + p['pelle'] % r)); im.scale(lato, lato); a = np.empty(lato * lato * 4, np.float32); im.pixels.foreach_get(a); px.append(a.reshape(-1, 4)[:, :3] ** 2.2)
    k = p['scuro']; m = np.exp((1 - k) * np.log(px[0] + 1e-4) + k * np.log(px[1] + 1e-4)); g = m.mean(1, keepdims=True); m = g + (m - g) * .92; im = bpy.data.images.new('pelle', lato, lato); im.pixels.foreach_set(np.c_[np.clip(m, 0, 1) ** (1 / 2.2), np.ones(len(m))].astype(np.float32).ravel()); im.filepath_raw = out; im.file_format = 'JPEG'; im.save(quality=90); return im
def materiale(o, im, tinta=None, alfa=False, sss=False, rug=.5):
    m = bpy.data.materials.new(o.name); m.use_nodes = True; N = m.node_tree; b = next(n for n in N.nodes if n.type == 'BSDF_PRINCIPLED'); t = N.nodes.new('ShaderNodeTexImage'); t.image = im; c = t.outputs['Color']
    if tinta: x = N.nodes.new('ShaderNodeRGBToBW'); N.links.new(c, x.inputs[0]); y = N.nodes.new('ShaderNodeVectorMath'); y.operation = 'MULTIPLY'; N.links.new(x.outputs[0], y.inputs[0]); y.inputs[1].default_value = tinta; c = y.outputs[0]
    N.links.new(c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = rug
    if alfa: N.links.new(t.outputs['Alpha'], b.inputs['Alpha']); m.surface_render_method = 'DITHERED'
    if sss: b.inputs['Subsurface Weight'].default_value = .25; b.inputs['Subsurface Radius'].default_value = (.012, .004, .002); b.inputs['Subsurface Scale'].default_value = 1
    o.data.materials.clear(); o.data.materials.append(m); return m
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:]; OUT = A[0]; os.makedirs(OUT, exist_ok=True)
    for n in A[1:]:
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)
        b, pz, D, p = crea(n); sc = bpy.context.scene; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); e = b.evaluated_get(dg); print(n, 'v', len(b.data.vertices), 'visibili', len(e.data.vertices), 'alto', [round(x, 3) for x in e.dimensions], {k: len(o.data.polygons) for k, o in pz.items()}, [m.type for m in b.modifiers], [u.name for u in b.data.uv_layers])
        im = pelle_mista(D, p, os.path.join(OUT, n + '_pelle.jpg')); materiale(b, im, sss=True, rug=.48)
        im = bpy.data.images.load(os.path.join(D, 'eyes/materials/brown_eye.png')) if os.path.exists(os.path.join(D, 'eyes/materials/brown_eye.png')) else None; print('  occhi', os.listdir(os.path.join(D, 'eyes/materials'))[:30] if not im else 'ok')
        if im: print('  cornea tolta', senza_cornea(pz['occhi'], im)); materiale(pz['occhi'], im, alfa=False, rug=.08)
        for k, cart in (('sopracciglia', 'eyebrows/' + p['sop']), ('ciglia', 'eyelashes/' + p['ciglia']), ('capelli', 'hair/' + p['capelli']), ('barba', 'clothes/' + p.get('barba', '')), ('baffi', 'clothes/' + p.get('baffi', ''))):
            if k in pz: i = bpy.data.images.load(immagine(D, cart)); a = np.empty(len(i.pixels), np.float32); i.pixels.foreach_get(a); a = a.reshape(-1, 4); lum = (a[:, :3].mean(1) ** 2.2)[a[:, 3] > .5].mean(); print('  ', k, os.path.basename(i.filepath), tuple(i.size), 'lum', round(float(lum), 3)); f = 1 / max(lum, .02); materiale(pz[k], i, tuple(c * f * (.45 if k in ('sopracciglia', 'ciglia') else .55 if p['tinta'][0] < .1 else .8) for c in p['tinta']), alfa=True, rug=.55)
        occ = pz['occhi'].evaluated_get(dg); q = np.array([occ.matrix_world @ v.co for v in occ.data.vertices]); c = V(((q[:, 0].min() + q[:, 0].max()) / 2, q[:, 1].min(), (q[:, 2].min() + q[:, 2].max()) / 2)); sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = True
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND').inputs[0].default_value = (.42, .48, .56, 1); so = bpy.data.lights.new('s', 'SUN'); so.energy = 3; so.angle = .03; so.color = (1, .93, .84); l = bpy.data.objects.new('s', so); l.rotation_euler = (.95, .1, -.75); sc.collection.objects.link(l)
        ca = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(ca); sc.camera = ca; ca.data.lens = 150; h = e.dimensions[2]; mira = c + V((0, .06, -.028 * h / 1.7)); ca.location = mira + V((.30, -1.12, .05)); ca.rotation_euler = (mira - ca.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.resolution_x = 540; sc.render.resolution_y = 600; sc.view_settings.view_transform = 'AgX'; sc.render.filepath = os.path.join(OUT, n + '_primo.png'); bpy.ops.render.render(write_still=True); print('FATTO', n)
