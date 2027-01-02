"""Persone vestite: corpo, volto e ossa da MPFB (umani.py), posa, tunica e mantello simulati come stoffa,
barba a strisce, atlanti di pelle e pelo, versione leggera per la distanza.
BLENDER_USER_RESOURCES=<profilo con MPFB> blender -b --python persone.py -- <cartella> <nome...>   (FOTO=<cartella> anteprime, VISO=1 solo volto)"""
import bpy, bmesh, numpy as np, sys, math, os, time
from mathutils import Vector as V, Matrix as M, Quaternion as Q, noise
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import umani as U, proietta_volto as PV
from mathutils.bvhtree import BVHTree
from ossa import OSSA, Schel, n_
A = sys.argv[sys.argv.index('--') + 1:]; OUT, NOMI = A[0], A[1:]
SV = bool(os.environ.get('VISO')); TAU = math.tau; sc = bpy.context.scene
def lin(h): return np.array([((c / 255 + .055) / 1.055) ** 2.4 if c > 10 else c / 255 / 12.92 for c in (h >> 16 & 255, h >> 8 & 255, h & 255)])
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def g(*q): return np.exp(-sum(np.square(t) for t in q))
def cos_(o): v = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', v); return v.reshape(-1, 3)
def metti(o, v): o.data.vertices.foreach_set('co', np.asarray(v, dtype=float).ravel()); o.data.update()
def norm_(o): v = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('normal', v); return v.reshape(-1, 3)
def solo(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def applica(o):
    solo(o)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
def ogg(nome, vs, fs):
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(map(float, v)) for v in vs], [], [tuple(map(int, f)) for f in fs]); me.update(); o = bpy.data.objects.new(nome, me); sc.collection.objects.link(o); return o
def colora(o, c, alfa=1.):
    a = o.data.color_attributes.get('Col') or o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c = np.broadcast_to(c, (len(o.data.vertices), 3)); a.data.foreach_set('color', np.c_[c, np.broadcast_to(alfa, (len(c),))].ravel()); o.data.color_attributes.active_color = a
def unisci(nome, l):
    l = [o for o in l if o]; solo(l[0])
    for o in l: o.select_set(True)
    if len(l) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = o.data.name = nome; return o

# ---------- figure: `posa` orienta busto, testa e gambe; braccia e mani le decide `gesto` ----------
FIG = {
 'uomo_a': dict(s='m', barba=.020, tunica=.30, manto='meil', cinta=1, posa={'testa': (.06, -.10, 1), 'cosciaL': (.10, -.04, -1), 'cosciaR': (-.12, .02, -1)}),
 'uomo_b': dict(s='m', barba=.010, tunica=.47, cinta=1, sacco=1, posa={'cosciaL': (.10, -.34, -1), 'stincoL': (.05, .02, -1), 'cosciaR': (-.08, .30, -1), 'stincoR': (-.05, .48, -1), 'piedeR': (-.1, -.7, -.75), 'petto': (.03, -.10, 1), 'testa': (.10, -.10, 1)}),
 'uomo_c': dict(s='m', barba=.034, tunica=.22, manto='spalla', manica='gomito', cinta=1, posa={'testa': (-.04, -.16, 1), 'cosciaL': (.09, .0, -1), 'cosciaR': (-.12, -.06, -1)}),
 'anziano': dict(s='m', barba=.055, tunica=.20, manto='meil', manica='lunga', cinta=1, posa={'petto': (0, -.26, 1), 'collo': (0, -.62, 1), 'testa': (0, -.22, 1), 'cosciaL': (.08, -.10, -1), 'cosciaR': (-.10, .08, -1)}),
 'donna_a': dict(s='f', manica='gomito', tunica=.09, corta='L', manto='velo_corto', cinta=1, posa={'testa': (-.10, -.04, 1), 'cosciaL': (.08, -.20, -1), 'cosciaR': (-.08, .18, -1), 'stincoR': (-.04, .30, -1)}),
 'donna_b': dict(s='f', manica='gomito', tunica=.08, manto='velo', cinta=0, posa={'testa': (.05, -.12, 1)}),
 'donna_c': dict(s='f', manica='gomito', tunica=.07, manto='velo', cinta=1, posa={'petto': (0, -.12, 1), 'testa': (-.07, -.14, 1), 'cosciaL': (.08, -.06, -1), 'cosciaR': (-.09, .04, -1)}),
 'bambino': dict(s='m', tunica=.42, cinta=1, posa={'cosciaL': (.08, .30, -1), 'stincoL': (.04, .55, -1), 'piedeL': (.1, -.6, -.8), 'cosciaR': (-.08, -.36, -1), 'stincoR': (-.05, -.02, -1), 'petto': (0, -.10, 1)}),
 'bambina': dict(s='f', tunica=.20, cinta=1, manica='mezza', posa={'testa': (.06, -.14, 1), 'cosciaL': (.08, -.04, -1), 'cosciaR': (-.08, .06, -1)}),
 'seduto': dict(s='m', barba=.028, tunica=.36, cinta=1, seduto=.46, posa={'cosciaL': (.30, -1, -.06), 'stincoL': (.06, -.08, -1), 'piedeL': (.25, -1, -.45), 'cosciaR': (-.30, -1, -.06), 'stincoR': (-.04, .10, -1), 'piedeR': (-.25, -1, -.45), 'petto': (0, -.16, 1), 'testa': (.05, -.06, 1)}),
 'sacerdote_1': dict(s='m', barba=.026, tunica=.13, turbante=1, fascia=1, manica='lunga', scalzo=1, posa={'cosciaL': (.08, -.14, -1), 'cosciaR': (-.08, .12, -1), 'testa': (0, -.14, 1)}),
 'sacerdote_2': dict(s='m', barba=.038, tunica=.13, turbante=1, fascia=1, manica='lunga', scalzo=1, posa={'testa': (.03, -.08, 1), 'cosciaL': (.10, -.02, -1), 'cosciaR': (-.12, .03, -1)}),
 # mestieri: corpo e volto di un'altra figura (`volto`), messi dove c'è l'oggetto che usano (src/persone.js)
 'macinatrice': dict(volto='donna_b', s='f', manica='gomito', tunica=.10, manto='velo_corto', cinta=1, terra=1, posa={'petto': (0, -1.55, 1), 'collo': (0, -1.25, 1), 'testa': (0, -.95, 1), 'cosciaL': (.16, -.72, -1), 'stincoL': (.05, 1, -.04), 'piedeL': (.05, 1, -.30), 'cosciaR': (-.16, -.72, -1), 'stincoR': (-.05, 1, -.04), 'piedeR': (-.05, 1, -.30)}),
 'tessitrice': dict(volto='donna_a', s='f', manica='gomito', tunica=.09, manto='velo', cinta=1, posa={'testa': (.03, -.14, 1), 'cosciaL': (.08, -.05, -1), 'cosciaR': (-.10, .05, -1)}),
 'vasaio': dict(volto='seduto', s='m', barba=.028, tunica=.40, cinta=1, seduto=.46, posa={'cosciaL': (.62, -1, -.06), 'stincoL': (.10, -.10, -1), 'piedeL': (.30, -1, -.45), 'cosciaR': (-.62, -1, -.06), 'stincoR': (-.10, -.10, -1), 'piedeR': (-.30, -1, -.45), 'petto': (0, -.34, 1), 'collo': (0, -.55, 1), 'testa': (0, -.38, 1)}),
 'mercante': dict(volto='anziano', s='m', barba=.040, tunica=.30, cinta=1, manica='gomito', seduto=.46, posa={'cosciaL': (.30, -1, -.06), 'stincoL': (.06, -.02, -1), 'piedeL': (.25, -1, -.45), 'cosciaR': (-.26, -1, -.06), 'stincoR': (-.04, .08, -1), 'piedeR': (-.25, -1, -.45), 'petto': (0, -.12, 1), 'testa': (-.08, -.14, 1)}),
 'pastore': dict(volto='uomo_b', s='m', barba=.014, tunica=.40, manto='spalla', cinta=1, posa={'petto': (0, -.14, 1), 'testa': (.08, -.08, 1), 'cosciaL': (.10, -.10, -1), 'cosciaR': (-.14, .06, -1)}),
 'guardia': dict(volto='uomo_c', s='m', barba=.026, tunica=.46, cinta=1, posa={'testa': (.03, -.06, 1), 'cosciaL': (.12, -.03, -1), 'cosciaR': (-.13, .02, -1)}),
}
def fianco(l, avanti=0., presa='riposo', largo=0.): # braccio sciolto lungo il corpo: gomito appena piegato, palmo verso la coscia e un po' indietro
    f = 1 if l == 'L' else -1; return dict(braccio=((.17 + largo) * f, .05 - avanti, -1), avambraccio=((.05 + largo) * f, -.20 - avanti, -1), dir=(.0, -.16 - avanti, -1), palmo=(-f, .30, -.05), presa=presa)
def gesto(nome, sk):
    """Oggetti portati e dove vanno le mani: p = dove poggia il palmo, dir = verso delle dita, palmo = dove guarda il palmo, gomito = da che parte sta il gomito."""
    k = sk.fig['k']; rg = np.random.default_rng(5); cose = []; bv = lambda o: BVHTree.FromPolygons([V(q) for q in cos_(o)], [tuple(q.vertices) for q in o.data.polygons]); A3 = np.array
    def porta(o, c, R=None): q = cos_(o); metti(o, (q if R is None else q @ A3(R).T) + c); cose.append(o); return o
    pancia = lambda x, z: sk.tocca((x, -1.5, z), (0, 1, 0))[0]; sp = {l: sk.punto('petto', sk.c['spalla' + l]) for l in 'LR'}
    if nome == 'uomo_a': # parla con qualcuno: una mano regge il lembo del mantello sul petto
        p = pancia(.07 * k, 1.16 * k); return cose, dict(R=fianco('R', largo=.08), L=dict(p=p + [0, -.040 * k, 0], dir=(-.80, -.12, .34), palmo=(-.15, 1, .10), gomito=(.65, .25, -1), presa='morbido'))
    if nome == 'uomo_b': # sacco in spalla (Ge 42:25-27), la mano lo tiene davanti
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20); o = bpy.context.object; o.name = 'sacco'; q = A3([V(p) * (1 + .10 * noise.noise(V(p) * 2.2) + .035 * noise.noise(V(p) * 7)) for p in cos_(o)]) * [.15, .27, .135]; q[:, 2] -= .5 * (q[:, 1] ** 2); metti(o, q); colora(o, lin(0xa08a62)); porta(o, sp['R'] + [.015, .05, .175]); b = bv(o); p, n = sk.tocca(sp['R'] + [-.02, -.9, .27], (0, .95, -.16), b)
        return cose, dict(R=dict(p=p, dir=(.10, .25, 1), palmo=-n, gomito=(-.55, -.6, -.8), presa='aperta', su=b), L=dict(braccio=(.16, .24, -1), avambraccio=(.06, .02, -1), dir=(0, -.06, -1), palmo=(-1, .2, 0), presa='morbido'))
    if nome == 'uomo_c': # fermo ad ascoltare, una mano sull'altra davanti alla vita
        z = 1.13 * k; a, b = pancia(.02 * k, z), pancia(.035 * k, z + .03); return cose, dict(L=dict(p=a + [0, -.022, 0], dir=(-1, -.04, .06), palmo=(0, 1, -.05), gomito=(.8, .35, -1), presa='aperta', su=sk.pelle, agio=.018), R=dict(p=b + [0, -.058, .0], dir=(1, -.10, -.10), palmo=(0, 1, -.08), gomito=(-.8, .35, -1), presa='riposo'))
    if nome == 'anziano': # si appoggia al bastone (Zac 8:4)
        x, y, z = sp['R'][0] - .10 * k, sp['R'][1] - .30 * k, 1.04 * k; P = [(x + .010 * math.sin(h * 7) * (h > .1), y + (h - z) * -.05, h) for h in np.linspace(sk.suolo, z + .24, 16)]; o = tubo(P, [.0135 + .002 * math.sin(i * 2.3) for i in range(16)], 10, 0x6a4a2e, 'bastone'); cose.append(o); b = bv(o); c = A3([x + .010 * math.sin(z * 7), y, z]); pa = n_((.75, -.45, 0)); return cose, dict(L=fianco('L', .05), R=dict(p=c - pa * .0155, dir=(-.45, -.75, .12), palmo=pa, gomito=(-.5, .4, -1), presa='aperta', su=b))
    if nome == 'donna_a': # la giara sulla spalla, come Rebecca (Ge 24:15, 45)
        o = tornio([(.001, 0), (.06, .004), (.105, .07), (.135, .16), (.13, .24), (.085, .31), (.048, .345), (.045, .375), (.062, .395), (.055, .397), (.036, .37), (.036, .34)], 28, 0xa8623f, 'giara'); porta(o, sp['L'] + [.015, .035, .055], M.Rotation(.24, 3, 'Y')); b = bv(o); c = sp['L'] + [.015 + .05, .035, .055 + .215]; d = n_((.62, -.78, .10)); p, n = sk.tocca(c + d * .5, -d, b)
        return cose, dict(R=fianco('R', largo=.10), L=dict(p=p, dir=(-.10, .10, 1), palmo=-n, gomito=(.9, -.5, -.5), presa='aperta', su=b))
    if nome in ('donna_b', 'sacerdote_1', 'bambina'): # cesto, bacino o pane retti a due mani, gomiti ai fianchi
        y = pancia(0, 1.08 * k)[1]
        if nome == 'donna_b':
            o = tornio([(.001, .0), (.10, .0), (.135, .05), (.155, .11), (.158, .118), (.148, .118), (.128, .06), (.10, .095), (.05, .115), (.001, .12)], 30, 0xa9854c, 'cesto'); q = cos_(o); cc = np.tile(lin(0xa9854c), (len(q), 1)) * (1 + .3 * np.sin(np.arange(len(q)) * 2.4))[:, None]; cc[-90:] = lin(0xb08a4a) * .9; colora(o, cc); c = A3([0, y - .185, 1.04 * k]); porta(o, c); h, dx = .045, .9
            for i in range(9): a = i * 2.4; r = .085 * math.sqrt(i / 9); porta(tornio([(.001, 0), (.028, .008), (.036, .024), (.026, .042), (.001, .048)], 12, int(rg.choice([0x7a2e2e, 0x8a6a2c, 0x5b2a3a]))), c + [r * math.cos(a), r * math.sin(a), .100])
        elif nome == 'sacerdote_1': o = tornio([(.001, 0), (.05, .002), (.10, .025), (.135, .065), (.142, .068), (.137, .071), (.098, .034), (.001, .010)], 32, 0xb87a3a, 'bacino'); c = A3([0, y - .19, 1.10 * k]); porta(o, c); h, dx = .034, .9
        else: o = tornio([(.001, 0), (.055, .0), (.070, .010), (.066, .020), (.040, .027), (.001, .028)], 24, 0xa87a45, 'pane'); c = A3([0, y - .115, 1.13 * k]); porta(o, c); h, dx = .010, .6
        b = bv(cose[0]); m = {}
        for l, f in (('L', 1), ('R', -1)): d = n_((f, .12, -.75 if nome == 'sacerdote_1' else -.30)); p, n = sk.tocca(c + [0, 0, h] + d * .5, -d, b); m[l] = dict(p=p, dir=(-f * .28, -1, .10), palmo=-n, gomito=(f * .55, .7, -1), presa='aperta', su=b)
        return cose, m
    if nome == 'donna_c': # si tiene il velo sul petto
        p = pancia(-.02 * k, 1.20 * k); return cose, dict(L=fianco('L', largo=.10), R=dict(p=p + [0, -.040 * k, 0], dir=(.72, -.10, .62), palmo=(.10, 1, .05), gomito=(-.6, .25, -1), presa='morbido'))
    if nome == 'bambino': # corre: gomiti piegati, pugni morbidi, braccio opposto alla gamba
        return cose, dict(L=dict(braccio=(.20, -.42, -1), avambraccio=(-.16, -1, .30), dir=(-.18, -1, .34), palmo=(-1, .05, -.1), presa='morbido'), R=dict(braccio=(-.24, .62, -1), avambraccio=(-.06, -.95, -.55), dir=(0, -1, -.55), palmo=(1, 0, .0), presa='morbido'))
    if nome == 'seduto': # anziano alla porta (Ru 4:2): mani posate sulle cosce
        m = {}
        for l, f, av in (('L', 1, .115), ('R', -1, .155)): g_ = sk.punto('coscia' + l, sk.c['ginocchio' + l]); q = g_ + n_(sk.punto('coscia' + l, sk.c['anca' + l]) - g_) * av * k; p, n = sk.tocca(q + [0, 0, .5], (0, 0, -1)); m[l] = dict(p=p + [0, 0, .020], dir=(f * .10, -1, -.10), palmo=(-f * .10, 0, -1), gomito=(f * .9, .5, -.2), presa='aperta', su=sk.pelle, agio=.016)
        return cose, m
    if nome == 'sacerdote_2': # porta la legna per l'altare (Le 1:7; 6:12)
        y = pancia(0, 1.08 * k)[1]; c = A3([0, y - .165, 1.10 * k]); col = (0x7a5a3a, 0x6a4c30, 0x8a6a46)
        for i, (dy, dz) in enumerate(((-.056, 0), (0, 0), (.056, 0), (-.028, .047), (.028, .047), (0, .094))): L = .27 + .03 * rg.random(); s_ = rg.normal(0, .012, 3); cose.append(tubo([c + A3([x * L + s_[0], dy + s_[1] * x + .004 * math.sin(x * 5 + i), dz + s_[2] * x * .6]) for x in np.linspace(-1, 1, 7)], [.027 + .0022 * math.sin(j * 1.9 + i) for j in range(7)], 9, int(col[i % 3]), 'legno'))
        b = BVHTree.FromPolygons(*(lambda V_, F_: (V_, F_))([V(q) for o in cose for q in cos_(o)], [tuple(j + sum(len(w.data.vertices) for w in cose[:i]) for j in q.vertices) for i, o in enumerate(cose) for q in o.data.polygons])); m = {}
        for l, f in (('L', 1), ('R', -1)): p, n = sk.tocca(c + [f * .15, .0, -.5], (0, 0, 1), b); m[l] = dict(p=p, dir=(-f * .12, -1, .06), palmo=(0, 0, 1), gomito=(f * .45, .8, -1), presa='aperta', su=b)
        return cose, m
    if nome == 'macinatrice': # in ginocchio, spinge la pietra avanti e indietro sulla macina a sella (Eso 11:5; Isa 47:2)
        z = sk.suolo + .218; y = (sp['L'][1] + sp['R'][1]) / 2 - .15; g_ = min(sk.punto('coscia' + l, sk.c['ginocchio' + l])[1] for l in 'LR'); print('  pietra della macina a y', round(float(y), 3), 'ginocchia a', round(float(g_), 3))
        return cose, {l: dict(p=A3([f * .10, y, z + .006]), dir=(-f * .22, -1, -.42), palmo=(0, .38, -1), gomito=(f * .9, .5, .25), presa='riposo') for l, f in (('L', 1), ('R', -1))}
    if nome == 'tessitrice': # al telaio verticale: una mano separa i fili, l'altra passa il gomitolo (Pr 31:13, 19)
        o = tornio([(.001, -.026), (.018, -.020), (.026, 0), (.018, .020), (.001, .026)], 14, 0xa8452e, 'gomitolo'); y = sp['L'][1] - .41 * k; c = A3([-.17 * k, y + .030, 1.24 * k]); porta(o, c); b = bv(o)
        return cose, dict(R=dict(p=c + [-.022, .018, -.004], dir=(.30, -.80, .50), palmo=n_((.62, -.55, .2)), gomito=(-.7, .3, -1), presa='aperta', su=b), L=dict(p=A3([.14 * k, y - .012, 1.30 * k]), dir=(-.18, -.30, 1), palmo=(.05, -1, -.28), gomito=(.7, .3, -1), presa='piatta'))
    if nome == 'vasaio': # tornio a due ruote (Ger 18:3, 4): il vaso cresce fra le mani
        g_ = sk.punto('coscia' + 'L', sk.c['ginocchioL']); z = g_[2] - .02; c = A3([0, g_[1] - .06, z]); porta(tornio([(.001, sk.suolo - z + .03), (.27, sk.suolo - z + .03), (.28, sk.suolo - z + .06), (.27, sk.suolo - z + .095), (.03, sk.suolo - z + .10), (.026, -.045), (.14, -.040), (.16, -.02), (.155, 0), (.001, 0)], 30, 0x8a7a66, 'ruota'), c)
        v_ = porta(tornio([(.001, .0), (.052, .0), (.060, .02), (.080, .07), (.082, .105), (.064, .150), (.050, .172), (.058, .190), (.052, .190), (.042, .172), (.05, .14), (.001, .13)], 26, 0x8d5a3c, 'vaso'), c); b = bv(v_); m = {}
        for l, f in (('L', 1), ('R', -1)): d = n_((f, .25, 0)); p, n = sk.tocca(c + [0, 0, .10 if f > 0 else .085] + d * .5, -d, b); m[l] = dict(p=p, dir=(-f * .22, -1, .02), palmo=-n, gomito=(f * .9, .3, -.7), presa='aperta', su=b)
        return cose, m
    if nome == 'mercante': # bilancia a mano con due piatti (Le 19:36; Pr 11:1)
        h = A3([-.10, sp['R'][1] - .36, sp['R'][2] - .13]); q = h - [0, 0, .13]; cose += [tubo([h + [0, 0, .01], q], .0022, 5, 0xb8a67c), tubo([q + [x, 0, .006 * math.cos(x * 12)] for x in np.linspace(-.20, .20, 9)], [.0035 + .004 * (1 - abs(i - 4) / 4) for i in range(9)], 7, 0x6a4a2e)]
        for x, dz in ((-.195, -.235), (.195, -.225)):
            e = q + [x, 0, 0]; f_ = e + [0, 0, dz]; porta(tornio([(.001, 0), (.045, .006), (.068, .022), (.070, .024), (.045, .010), (.001, .004)], 20, 0xb87a3a), f_); cose += [tubo([e, f_ + [.066 * math.cos(a), .066 * math.sin(a), .022]], .0014, 4, 0xb8a67c) for a in (.5, 2.6, 4.7)]
            for i in range(3 if x < 0 else 1): s_ = .016 if x < 0 else .026; porta(tornio([(.001, 0), (s_, .002), (s_ * .95, s_ * 1.1), (.001, s_ * 1.3)], 10, 0xb9b6ac if x < 0 else 0x4a4640), f_ + [.022 * math.cos(i * 2.1) * (x < 0), .022 * math.sin(i * 2.1) * (x < 0), .008]) # argento pesato e peso di pietra
        g_ = sk.punto('cosciaL', sk.c['ginocchioL']); p, n = sk.tocca(g_ + n_(sk.punto('cosciaL', sk.c['ancaL']) - g_) * .13 * k + [0, 0, .5], (0, 0, -1))
        return cose, dict(R=dict(p=h + [-.030, 0, .012], dir=(.34, -1, .10), palmo=(1, .25, -.15), gomito=(-.6, .2, -1), presa='pugno'), L=dict(p=p + [0, 0, .020], dir=(.06, -1, -.10), palmo=(-.10, 0, -1), gomito=(.9, .5, -.2), presa='aperta', su=sk.pelle, agio=.016))
    if nome == 'pastore': # appoggiato alla verga mentre guarda il gregge (1Sa 17:34, 40; Sl 23:4)
        y = pancia(0, 1.1 * k)[1] - .20 * k; P = [(.008 * math.sin(h * 6), y - .05 * (1.2 - h), h) for h in np.linspace(sk.suolo, 1.36 * k, 15)]; X = lambda z: A3([.008 * math.sin(z * 6), y - .05 * (1.2 - z), z]); o = tubo(P, [.0145 + .002 * math.sin(i * 2.1) for i in range(15)], 10, 0x5f452c, 'verga'); cose.append(o); b = bv(o); m = {}
        for l, f, z in (('L', 1, 1.25 * k), ('R', -1, 1.13 * k)): pa = n_((-f * .8, -.60, 0)); m[l] = dict(p=X(z) - pa * .0165, dir=(-f * .60, -.80, .10), palmo=pa, gomito=(f * .7, .25, -1), presa='aperta', su=b)
        return cose, m
    if nome == 'guardia': # lancia e scudo rotondo di cuoio con umbone di rame; la guardia alle porte del re: 2Sa 23:23; 1Re 14:27, 28
        x, y, z = sp['R'][0] - .09 * k, sp['R'][1] - .24 * k, 1.12 * k; o = tubo([(x, y, h) for h in np.linspace(sk.suolo, sk.suolo + 1.98, 9)], .0135, 10, 0x7a5a38, 'asta'); cose.append(o); b = bv(o); pa = n_((.80, -.40, 0)); porta(tornio([(.0145, -.06), (.018, 0), (.015, .03), (.030, .07), (.022, .15), (.001, .25)], 10, 0xa8703a), (x, y, sk.suolo + 1.97)); q = cos_(cose[-1]); q[:, 1] = y + (q[:, 1] - y) * np.where(q[:, 2] > sk.suolo + 2.0, .35, 1); metti(cose[-1], q)
        u = n_((.42, -1, 0)); h = A3([sp['L'][0] + .05, sp['L'][1] - .20, 1.06 * k]); s_ = tornio([(.001, .036), (.055, .035), (.20, .020), (.285, -.012), (.300, -.022), (.297, -.030), (.20, .008), (.001, .022)], 40, 0x5c3320, 'scudo'); R_ = np.array(V((0, 0, 1)).rotation_difference(V(u)).to_matrix()); porta(s_, h + u * .062, R_); porta(tornio([(.001, .062), (.030, .058), (.046, .042), (.060, .037), (.060, .030)], 24, 0xb0743c, 'umbone'), h + u * .062, R_); la = n_(np.cross(u, (0, 0, 1))); cose.append(tubo([h + u * .066 + A3([0, 0, e]) * 1. - u * (.066 if abs(e) < .07 else 0) for e in (-.10, -.06, 0, .06, .10)], .011, 8, 0x5a3a22)); b2 = bv(cose[-1]); pb = n_(A3([-1, -.42, 0]))
        return cose, dict(R=dict(p=A3([x, y, z]) - pa * .0155, dir=(-.35, -.80, .12), palmo=pa, gomito=(-.5, .4, -1), presa='aperta', su=b), L=dict(p=h - pb * .013, dir=u + [0, 0, .02], palmo=pb, gomito=(.5, .6, -1), presa='aperta', su=b2))
    return cose, {l: fianco(l) for l in 'LR'}
CHIAVI = dict(naso={'nose/nose-scale-vert': .5, 'nose/nose-hump': .5}, largo={'head/head-round': .8, 'nose/nose-width3': .5}, mascella={'chin/chin-width': .7, 'head/head-square': .5}, zigomi={'cheek/cheek-bones': .7, 'cheek/cheek-volume': -.5}, labbra={'mouth/mouth-lowerlip-volume': .6, 'mouth/mouth-upperlip-volume': .5, 'nose/nose-point-down': .4})

def collisore(o, sp=.004, attrito=8): o.modifiers.new('C', 'COLLISION'); c = o.collision; c.thickness_outer = sp; c.thickness_inner = .03; c.cloth_friction = attrito
def stoffa(o, fine, massa=.35, pieghe=.6, pin=None, stringi=None, forza=.3, interna=False, taglio=6, attrito=12):
    m = o.modifiers.new('S', 'CLOTH'); q = m.settings; q.quality = 7; q.mass = massa; q.tension_stiffness = 18; q.compression_stiffness = 12; q.shear_stiffness = taglio; q.bending_stiffness = pieghe; q.tension_damping = 8; q.compression_damping = 8; q.air_damping = 1.5
    if pin: q.vertex_group_mass = pin
    if stringi: q.vertex_group_shrink = stringi; q.shrink_min = 0; q.shrink_max = forza
    c = m.collision_settings; c.collision_quality = 3; c.distance_min = .005; c.friction = attrito; c.use_self_collision = interna; c.self_distance_min = .004; m.point_cache.frame_start = 1; m.point_cache.frame_end = fine
    sc.frame_start = 1; sc.frame_end = fine
    for f in range(1, fine + 1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); v = np.empty(len(e.data.vertices) * 3); e.data.vertices.foreach_get('co', v); o.modifiers.clear(); metti(o, v.reshape(-1, 3))

def liscia_bordi(o, giri=10):
    bm = bmesh.new(); bm.from_mesh(o.data); b = [v for v in bm.verts if v.is_boundary]; vic = {v: [e.other_vert(v) for e in v.link_edges if e.is_boundary] for v in b}
    for _ in range(giri):
        n = {v: v.co.lerp(sum((w.co for w in l), V()) / len(l), .5) for v, l in vic.items() if l}
        for v, c in n.items(): v.co = c
    bm.to_mesh(o.data); bm.free(); o.data.update()
def rifinisci(o, lisci=2, sud=0):
    m = o.modifiers.new('l', 'SMOOTH'); m.factor = .4; m.iterations = lisci
    if sud: m = o.modifiers.new('s', 'SUBSURF'); m.levels = sud
    applica(o)
MANICHE = dict(mezza=.80, lunga=1.62, gomito=1.18, senza=.20) # dove finisce la manica: 0-1 sul braccio, 1-2 sull'avambraccio (mezze maniche o lunghe: 1200001224)
def tunica(sk, fig, corpo_r, W, sopra=False):
    """sopra=True: il manto senza maniche aperto davanti (mé'il: 1Sa 2:19; 15:27; 18:4; 24:4), più largo, da mettere sulla tunica."""
    k = fig['k']; s = fig['s']; f = 1; r = 1; c = sk.c; Z_ = [0, c['ancaL'][2], c['petto'][2] + .02 * k, c['spallaL'][2], c['collo'][2], c['cima'][2]]; zm = lambda z: float(np.interp(z, [0, .90, 1.12, 1.345, 1.40, 1.68], Z_)); torso = corpo_r[W[:, [i for i, q in enumerate(OSSA) if q[0][:-1] in ('braccio', 'avambraccio', 'mano', 'dita', 'punte')]].sum(1) < .25]; orlo = (fig['tunica'] + (.13 if sopra else 0)) * k; largo = .30 if fig.get('seduto') else .27; piu = .032 * k if sopra else 0
    prof = [(orlo / k / f, .0, largo + .02, largo - .02), (.75, -.01, .245, .225), (.95, -.012, .222, .195), (1.08, -.012, .205, .182), (1.22, -.012, .208, .178), (1.31, .0, .205, .145), (1.375, .005, .135, .11), (1.425, .005, .082, .085), (1.45, .005, .08, .083)]
    nuovo = [] # ogni anello contiene il corpo con un po' d'agio
    for i, (z, cy, rx, ry) in enumerate(prof):
        z = z * k if i == 0 else zm(z); rx, ry, cy = rx * k, ry * k, cy * k; q = torso[abs(torso[:, 2] - z) < .03 * k]
        if len(q) and .5 * k < z < zm(1.40): y0, y1 = q[:, 1].min(), q[:, 1].max(); cy = (y0 + y1) / 2; rx = max(rx * .92, abs(q[:, 0]).max() + .022 * k); ry = max(ry * .85, (y1 - y0) / 2 + .025 * k)
        elif z >= zm(1.40): q = q[abs(q[:, 0]) < .09 * k]; cy = (q[:, 1].min() + q[:, 1].max()) / 2; rx, ry = .075 * k, max(ry * .8, (q[:, 1].max() - q[:, 1].min()) / 2 + .012 * k)
        nuovo.append((z, cy, rx + piu * (z < zm(1.40)), ry + piu * (1.3 if z < zm(1.40) else .5)))
    prof = nuovo; prof[0] = (prof[0][0], prof[1][1], prof[0][2], prof[0][3]); vs, fs, n = [], [], 56
    for i, (z, cy, rx, ry) in enumerate(prof):
        for j in range(n): a = j / n * TAU; w = 1 + (.045 * math.sin(a * 9 + 1) + .025 * math.sin(a * 16)) * max(0, 1 - i / 3); vs.append((rx * w * math.cos(a), cy + ry * w * math.sin(a), z))
        if i: fs += [((i - 1) * n + j, (i - 1) * n + (j + 1) % n, i * n + (j + 1) % n, i * n + j) for j in range(n)]
    fs += [tuple(range(n))[::-1], tuple(range((len(prof) - 1) * n, len(prof) * n))]; o = ogg('tunica', vs, fs); pezzi = [o]; braccia = []
    for l in 'LR':
        a, b, c = sk.c['spalla' + l], sk.c['gomito' + l], sk.c['polso' + l]; a0 = a + (a - b) * .30 + np.array([0, 0, .012 * k]); qm = MANICHE['senza' if sopra else 'mezza' if l in fig.get('corta', '') else fig.get('manica', 'mezza')]; fine = a + (b - a) * qm if qm <= 1 else b + (c - b) * (qm - 1); vs, fs = [], []
        P = [a0, a, a + (fine - a) * .35, a + (fine - a) * .7, fine] if qm <= 1 else [a0, a, a + (b - a) * .5, b, fine]; Rr = [.085, .098, .104, .108, .112] if sopra else [.070, .073, .070, .071, .076] if qm <= 1 else [.070, .072, .066, .062, .066]
        for i, p in enumerate(P):
            d = V(P[min(i + 1, 4)] - P[max(i - 1, 0)]).normalized(); u = d.orthogonal().normalized(); w = d.cross(u)
            for j in range(28): q = V(p) + (u * math.cos(j / 28 * TAU) + w * math.sin(j / 28 * TAU)) * Rr[i] * k; vs.append(q)
            if i: fs += [((i - 1) * 28 + j, (i - 1) * 28 + (j + 1) % 28, i * 28 + (j + 1) % 28, i * 28 + j) for j in range(28)]
        fs += [tuple(range(28))[::-1], tuple(range(112, 140))]; m = ogg('m', vs, fs); pezzi.append(m); braccia.append((fine, n_(a - b) if sopra else n_(b - a) if qm <= 1 else n_(c - b), a, b)) # il manto si taglia all'indietro: giro manica ampio
    o = unisci('tunica', pezzi); solo(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    m = o.modifiers.new('R', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .0155 * max(k, .75); m2 = o.modifiers.new('L', 'SMOOTH'); m2.factor = .5; m2.iterations = 4; applica(o)
    bm = bmesh.new(); bm.from_mesh(o.data)
    for fine, d, *_ in braccia: # bocca della manica: taglio netto, non a dentini
        g_ = {q for q in bm.faces if np.linalg.norm(np.array(q.calc_center_median()) - fine) < .17 * k}; bmesh.ops.bisect_plane(bm, geom=list(g_) + list({e for q in g_ for e in q.edges}) + list({e for q in g_ for e in q.verts}), plane_co=V(fine - d * .020), plane_no=V(d), dist=1e-4)
    via = []; zc = sk.c['collo'][2] + .016 * k
    for q in list(bm.faces):
        cq, nn = q.calc_center_median(), q.normal
        if cq.z < (orlo + .02) and nn.z < -.6: via.append(q); continue
        if sopra and cq.y < prof[4][1] and abs(cq.x) < (.020 + .05 * max(0, min(1, (cq.z - zm(1.18)) / (zm(1.40) - zm(1.18))))) * k: via.append(q); continue # aperto davanti, scollo a punta
        if cq.z > zc and math.hypot(cq.x, cq.y - prof[-1][1]) < .12 * k: via.append(q); continue
        if any((w := np.array(cq) - fine) @ d > -.020 and np.linalg.norm(w) < .16 * k and np.linalg.norm(w - n_(b - a) * (w @ n_(b - a))) < (.135 if sopra else .098) * k for fine, d, a, b in braccia): via.append(q) # solo la manica, mai il fianco
    bmesh.ops.delete(bm, geom=via, context='FACES')
    isole = set(bm.verts); viste = set(); gruppi = [] # solo il pezzo più grande
    for v in bm.verts:
        if v in viste: continue
        pila = [v]; viste.add(v); gr = []
        while pila:
            q = pila.pop(); gr.append(q)
            for e in q.link_edges:
                w = e.other_vert(q)
                if w not in viste: viste.add(w); pila.append(w)
        gruppi.append(gr)
    gruppi.sort(key=len); bmesh.ops.delete(bm, geom=[v for gr in gruppi[:-1] for v in gr], context='VERTS')
    uv = bm.loops.layers.uv.new('UVMap')
    for q in bm.faces:
        cc = q.calc_center_median(); man = None
        for fine, d, a, b in braccia:
            if abs(cc.x) > .20 * k * r and (cc.x > 0) == (a[0] > 0): man = (a, b)
        ang = []
        for lo in q.loops:
            p = lo.vert.co
            if man: d = V(man[1] - man[0]).normalized(); w = p - V(man[0]); u = d.orthogonal().normalized(); t = d.cross(u); ang.append([math.atan2(w.dot(t), w.dot(u)) * .085, w.dot(d)])
            else: ang.append([math.atan2(p.x, -p.y) * .22, p.z])
        if sopra: # misure del manto steso, per orlo e cordoncino: lungo dalla spalla in giù, largo dalla schiena ai due davanti
            lat = [math.atan2(lo.vert.co.x, lo.vert.co.y - prof[4][1]) for lo in q.loops]; lat = [x if abs(x - lat[0]) < 3 else x - math.copysign(TAU, x) for x in lat]
            for lo, x in zip(q.loops, lat): lo[uv].uv = (.12 + max(0, zm(1.42) - lo.vert.co.z), x / math.pi * .52)
            continue
        per = TAU * (.085 if man else .22); m0 = ang[0][0]
        for lo, (a_, b_) in zip(q.loops, ang): lo[uv].uv = (a_ + round((m0 - a_) / per) * per, b_)
    bm.to_mesh(o.data); bm.free(); liscia_bordi(o, 14); v = cos_(o); vita = zm(1.05)
    if sopra: o.name = o.data.name = 'mantello'; colora(o, 1.); return o, vita
    # orlo: due fili più scuri
    colora(o, np.where(((v[:, 2] > orlo + .035) & (v[:, 2] < orlo + .055))[:, None], .72, 1.) * np.ones(3)); g_ = o.vertex_groups.new(name='vita')
    dentro = np.abs(v[:, 0]) < .235 * k * r
    for i, w in enumerate(ss(.045, .012, np.abs(v[:, 2] - vita)) * dentro):
        if w > 0: g_.add([i], float(w), 'REPLACE')
    return o, vita

def scialle(sk, fig, corpo_v):
    """La simlàh ripiegata sulla spalla sinistra (1200001224): il braccio destro resta libero. Parte già a fisarmonica, così cade in pieghe vere."""
    k = fig['k']; a, b = sk.punto('petto', sk.c['collo']), sk.punto('clavicolaL', sk.c['spallaL']); cx = a[0] + (b[0] - a[0]) * .80; cy = a[1] + (b[1] - a[1]) * .7 + .02; L0, L1, larg = .34 * k, 1.12 * k, .74 * k; passo = .0155; nx, ny = int(larg / passo), int((L0 + L1) / passo); vs, fs = [], []; W2 = .095 * k
    sopra = corpo_v[(abs(corpo_v[:, 0] - cx) < W2) & (abs(corpo_v[:, 1] - cy) < .10 * k) & (corpo_v[:, 2] < b[2] + .09 * k)][:, 2].max() + .034
    for j in range(ny + 1):
        y = -L0 + (L0 + L1) * j / ny; ap = 1 + .55 * min(1, abs(y) / (.5 * k))
        for i in range(nx + 1): s = i / nx * 2 - 1; f = i / nx * TAU * 5.5 + .25 * math.sin(y * 5); vs.append((cx + s * W2 * ap + .006 * math.cos(f * 2), cy + y, sopra + .019 * math.sin(f) + .004 * math.sin(y * 9 + i)))
    for j in range(ny): fs += [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for i in range(nx)]
    o = ogg('mantello', vs, fs); uv = o.data.uv_layers.new(name='UVMap'); colora(o, 1.)
    for lo in o.data.loops: i, j = lo.vertex_index % (nx + 1), lo.vertex_index // (nx + 1); uv.data[lo.index].uv = (j / ny * (L0 + L1), (i / nx - .5) * larg)
    gp = o.vertex_groups.new(name='pin'); [gp.add([j * (nx + 1) + i], .9, 'REPLACE') for j in range(ny + 1) for i in range(nx + 1) if abs(-L0 + (L0 + L1) * j / ny) < .03 * k and abs(i / nx - .5) < .18]
    return o, 'pin', [0, nx, ny * (nx + 1), ny * (nx + 1) + nx]
def vicini_di(P):
    from mathutils.kdtree import KDTree
    kd = KDTree(len(P)); [kd.insert(q, i) for i, q in enumerate(P)]; kd.balance(); return kd
def meil(sk, fig, v0, W, finale): # si taglia sul corpo a riposo, lo si porta in posa con lui, poi cade da fermo appeso alle spalle
    k = fig['k']; m, _ = tunica(sk, fig, v0, W, True); v = cos_(m); br = W[:, [i for i, q in enumerate(OSSA) if q[0][:-1] in ('avambraccio', 'mano', 'dita', 'punte')]].sum(1) < .2; ix = np.where(br)[0]; kd = vicini_di(v0[ix]); d = np.array([np.mean([finale[ix[a]] - v0[ix[a]] for _, a, _ in kd.find_n(q, 6)], axis=0) for q in v])
    ed = np.array([e.vertices[:] for e in m.data.edges]); gr = np.maximum(np.bincount(ed.ravel(), minlength=len(v)), 1)[:, None]
    for _ in range(40): q = np.zeros_like(d); np.add.at(q, ed[:, 0], d[ed[:, 1]]); np.add.at(q, ed[:, 1], d[ed[:, 0]]); d = .5 * d + .5 * q / gr
    metti(m, v + d); z0 = sk.c['spallaL'][2] - .005 * k; gp = m.vertex_groups.new(name='pin'); [gp.add([i], 1., 'REPLACE') for i, q in enumerate(v) if q[2] > z0 and abs(q[0]) < .15 * k]; return m
def libera(o, mani, fm, dentro, df, agio=.0035):
    """La stoffa che entra nelle mani (o nelle dita) arretra verso il corpo quanto basta; le vicine la seguono."""
    B, C = BVHTree.FromPolygons([V(q) for q in mani], fm), BVHTree.FromPolygons([V(q) for q in dentro], df); v = cos_(o); ed = np.array([e.vertices[:] for e in o.data.edges]); gr = np.maximum(np.bincount(ed.ravel(), minlength=len(v)), 1); fa = [tuple(q.vertices) for q in o.data.polygons]
    def sta(q): h = B.find_nearest(V(q), .05); return 9. if h[0] is None else (V(q) - h[0]).dot(h[1]) if (V(q) - h[0]).length > 1e-6 else 0.
    for giro in range(9):
        col = {a for a, b in BVHTree.FromPolygons([V(q) for q in v], fa).overlap(B)}; tocca = {i for a in col for i in fa[a]} | {i for i, q in enumerate(v) if sta(q) < agio * .5}
        if not col: break
        m = np.zeros_like(v); w = np.zeros(len(v))
        for i in tocca:
            h = C.find_nearest(V(v[i])); meta = np.array(h[0] - h[1] * .022) if h[0] is not None else v[i]; passo = meta - v[i]; e = next((t for t in np.linspace(.15, 1, 8) if sta(v[i] + passo * t) >= agio), 1.); m[i] = passo * e; w[i] = 1
        m0, w0 = m.copy(), w.copy()
        for _ in range(4): q = np.zeros_like(m); np.add.at(q, ed[:, 0], m[ed[:, 1]]); np.add.at(q, ed[:, 1], m[ed[:, 0]]); m = np.where(w0[:, None] > 0, m0, .5 * m + .5 * q / gr[:, None])
        v = v + m
    metti(o, v); return len(col)
def telo(sk, fig, tipo, corpo_v, testa_v):
    k = fig['k']; passo = .0165
    if tipo == 'spalla': return scialle(sk, fig, corpo_v)
    if tipo == 'spalle': W_, Y0, Y1, z = 1.06, -.62, .92, None # fino a metà avambraccio: le mani restano fuori
    elif tipo == 'capo': W_, Y0, Y1, z = 1.30, -.0, 1.25, 1
    elif tipo == 'velo': W_, Y0, Y1, z = .92, -.0, 1.28, 1 # lo scialle lungo, dal capo fin sotto i fianchi
    else: W_, Y0, Y1, z = .62, -.0, .86, 1
    if z: cima = testa_v[testa_v[:, 2].argmax()]; fr = testa_v[testa_v[:, 2] > cima[2] - .075 * k]; y0 = fr[:, 1].min() - (.012 if tipo != 'velo_corto' else -.022); zz = cima[2] + .012; Y0, Y1 = y0, y0 + Y1 * k; cx = cima[0]
    else: c = sk.punto('petto', sk.c['collo']); cx = c[0]; zz = c[2] + .040 * k; Y0, Y1 = c[1] + Y0 * k, c[1] + Y1 * k
    nx = int(W_ * k / passo / 2) * 2; ny = int((Y1 - Y0) / passo); vs, fs = [], []
    for j in range(ny + 1):
        for i in range(nx + 1): x = (i / nx - .5) * W_ * k; y = Y0 + (Y1 - Y0) * j / ny; vs.append((cx + x, y, zz + .002 * math.sin(i * 1.7 + j * .6)))
    for j in range(ny):
        for i in range(nx):
            x = ((i + .5) / nx - .5) * W_ * k; y = Y0 + (Y1 - Y0) * (j + .5) / ny - (c[1] if not z else 0)
            if not z and abs(x) < .088 * k and y < .075 * k: continue
            fs.append((j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i))
    P = np.array(vs)
    if z and tipo != 'capo': # il velo parte già appoggiato al capo: i lati scendono e vanno indietro, dietro le spalle, così viso e mani restano liberi
        lat = .088 * k; giu = np.maximum(0, np.abs(P[:, 0] - cx) - lat); Q_ = P.copy(); Q_[:, 0] = cx + np.sign(P[:, 0] - cx) * (np.minimum(np.abs(P[:, 0] - cx), lat) + .10 * giu); Q_[:, 1] += .62 * giu; Q_[:, 2] -= .80 * giu; vs = [tuple(q) for q in Q_]
    o = ogg('mantello', vs, fs); uv = o.data.uv_layers.new(name='UVMap')
    for lo in o.data.loops: uv.data[lo.index].uv = (P[lo.vertex_index, 1] - Y0, P[lo.vertex_index, 0] - cx)
    # bordo: frangia chiara e, sopra, il cordoncino blu (Nu 15:38); sul velo una riga di ricamo
    bordo = np.minimum.reduce([P[:, 0] - P[:, 0].min(), P[:, 0].max() - P[:, 0], P[:, 1] - Y0 if not z else np.full(len(P), 9.), Y1 - P[:, 1]]); col = np.ones((len(P), 3))
    fila = (bordo > passo * 1.5) & (bordo < passo * 2.5); col[fila] = lin(0x2a4a94) if tipo in ('spalle', 'capo') else lin(0xa0583c); col[bordo < passo * .5] = [.8, .78, .7]; colora(o, col)
    ang = [0, nx, ny * (nx + 1), ny * (nx + 1) + nx] if not z else [ny * (nx + 1), ny * (nx + 1) + nx, 0, nx]; pin = None
    if z:
        gp = o.vertex_groups.new(name='pin'); pin = 'pin'; d = np.hypot(P[:, 0] - cx, P[:, 1] - cima[1])
        for i in np.where(d < .018 * k)[0]: gp.add([int(i)], 1., 'REPLACE')
    else:
        gp = o.vertex_groups.new(name='pin'); pin = 'pin'; X, Y = np.abs(P[:, 0] - cx), P[:, 1] - c[1]
        for i in np.where((X < .125 * k) & (Y > -.03 * k) & (Y < .105 * k))[0]: gp.add([int(i)], 1., 'REPLACE'); q = corpo_v[(np.hypot(corpo_v[:, 0] - P[i, 0], corpo_v[:, 1] - P[i, 1]) < .02 * k) & (corpo_v[:, 2] < c[2] + .03 * k)]; o.data.vertices[int(i)].co.z = (q[:, 2].max() if len(q) else c[2] - .05 * k) + .016 * k
    bm = bmesh.new(); bm.from_mesh(o.data); sciolti = [v for v in bm.verts if not v.link_faces]; ang_co = [V(P[a]) for a in ang]; bmesh.ops.delete(bm, geom=sciolti, context='VERTS'); bm.to_mesh(o.data); bm.free(); v = cos_(o); ang = [int(np.linalg.norm(v - np.array(a), axis=1).argmin()) for a in ang_co]
    return o, pin, ang

COL = 8 # colonne dell'atlante di ciocche
def atlante(p): # ogni colonna è una ciocca intera: decine di capelli, corpo pieno, punte divise in gruppetti
    H, L = 512, 1024; a = np.zeros((H, L)); lum = np.zeros((H, L)); rg = np.random.default_rng(5); w = L // COL; t = np.arange(H) / H; X = np.arange(w)[None, :] + .5
    for c in range(COL):
        n = [120, 120, 110, 110, 100, 60, 34, 18][c]; g = [4, 5, 3, 4, 5, 4, 4, 3][c]; cen = (np.arange(g) + .5 + rg.uniform(-.2, .2, g)) / g; fg = rg.uniform(.74, 1., g); tono = rg.uniform(.72, 1.12, g); fas = rg.uniform(0, 6.28, g)
        for i in range(n):
            x0 = .5 + .47 * (2 * rg.beta(1.5, 1.5) - 1); j = int(np.argmin(abs(cen - x0))); fine = fg[j] * rg.uniform(.80, 1.) * (1 - .22 * abs(2 * x0 - 1)); x = x0 + (cen[j] - x0) * .80 * (t / fine).clip(0, 1) ** 2.2 + .022 * np.sin(t * 5 + fas[j]) * t + .010 * np.sin(t * rg.uniform(6, 14) + rg.uniform(0, 6)); sp = rg.uniform(.8, 1.7) * (1 - .8 * (t / fine).clip(0, 1) ** 4); l = tono[j] * rg.uniform(.42, 1.25) * (1 - .35 * abs(x0 - cen[j]) * g)
            k = (sp[:, None] + .5 - abs(X - x.clip(.02, .98)[:, None] * w)).clip(0, 1) * (t < fine)[:, None] * ((t - .05 * rg.random()) / .04).clip(0, 1)[:, None]; q = slice(c * w, (c + 1) * w); lum[:, q] = lum[:, q] * (1 - k) + l * k; a[:, q] = np.maximum(a[:, q], k)
    a[H // 2:, 7 * w:] = 1; lum[H // 2:, 7 * w:] = .55 + .12 * rg.random(w)[None, :] # riquadro pieno per il sottofondo
    pieno = lum.copy(); m = a > .05
    for c in range(COL): q = slice(c * w, (c + 1) * w); pieno[:, q][~m[:, q]] = .7
    im = bpy.data.images.new('ciocche', L, H, alpha=True); px = np.dstack([np.sqrt(pieno.clip(0, 1.3) / 1.3)] * 3 + [a]).astype(np.float32); im.pixels.foreach_set(px.ravel()); im.filepath_raw = p; im.file_format = 'PNG'; im.save()
def gruppi(v0, posa_v, f, m, passo, flusso, lung, larg, alza, seme, bvh, ruota, onda=.25, riccio=0., giri=1., peso=0., nmax=400, carte=((0, 1., 1., 0), (.34, .8, .92, 0), (-.30, .72, 1.1, 1))):
    """Ciocche da videogioco: strisce larghe e bombate, appuntite, posate a tegole dal basso in alto; ogni gruppo ha 2-3 carte."""
    rg = np.random.default_rng(seme); T = np.array([t for q in f if m[list(q)].min() > .3 for t in ([(q[0], q[1], q[2]), (q[0], q[2], q[3])] if len(q) == 4 else [q])]); A_, B_, C_ = posa_v[T[:, 0]], posa_v[T[:, 1]], posa_v[T[:, 2]]; ar = np.linalg.norm(np.cross(B_ - A_, C_ - A_), axis=1); k = rg.choice(len(T), 6000, p=ar / ar.sum()); u, w = rg.random((2, 6000)); ex = u + w > 1; u[ex], w[ex] = 1 - u[ex], 1 - w[ex]; b = np.c_[1 - u - w, u, w]; P0 = np.einsum('ij,ijk->ik', b, v0[T[k]]); P = np.einsum('ij,ijk->ik', b, posa_v[T[k]])
    ric_ = riccio; presi = [] # radici a distanza regolare
    for i in range(6000):
        if len(presi) >= nmax: break
        if not presi or np.min(np.sum((P[presi] - P[i]) ** 2, 1)) > (passo if np.isscalar(passo) else passo(P0[i])) ** 2: presi.append(i)
    presi.sort(key=lambda i: P0[i][2]); vs, fs, uv, cs, nn, rad = [], [], [], [], [], []; seg = 6 if riccio else 10 if peso else 4
    for i in presi:
        riccio = ric_(P0[i]) if callable(ric_) else ric_; L0 = lung(P0[i]) * rg.uniform(.82, 1.2); W0 = (larg if np.isscalar(larg) else larg(P0[i])) * rg.uniform(.82, 1.2); fase = rg.uniform(0, 6.28); vol = rg.choice((-1, 1)); tono = rg.uniform(.84, 1.14); storta = rg.normal(0, .16, 3)
        for sx, ww, ll, rada in carte:
            c = int(rg.integers(5, 7)) if rada else int(rg.integers(0, 5)); W_, L_ = W0 * ww, L0 * ll; al = alza * (1 + .9 * abs(sx) + .8 * rada) * rg.uniform(.85, 1.2); gira = sx * 1.1 + rg.normal(0, .14); u0 = c / COL; sp_ = rg.random() < .5; b0 = len(vs); p = V(P[i]); dirp = None
            for j in range(seg + 1):
                t = j / seg; hit = bvh.find_nearest(p); fuori = p - hit[0]; n_ = hit[1] if fuori.dot(hit[1]) >= 0 or fuori.length < .006 else fuori.normalized(); ql = P0[i] + ruota.T @ (np.array(p) - P[i]); d = V(flusso(ql, t)) + V(storta); d = d - n_ * d.dot(n_) * (1 - .30 * t if not peso else 1); d.normalize(); mo = .55 if not peso else .25; d = d if dirp is None else (dirp * mo + d * (1 - mo)).normalized(); dirp = d; l_ = d.cross(n_).normalized()
                alt = .0006 + al * (.12 + .88 * min(1, t * 1.9)); dist = fuori.dot(n_); q = p + n_ * max(0, alt - dist) if dist < alt else p - fuori.normalized() * max(0, fuori.length - alt - .002 - .022 * max(0, t - .45)) * peso if peso else p; prof = (.62 + .38 * min(1, t / .22)) * (1 - .84 * float(ss(.35, 1, t))); W = W_ * prof; ce = q + l_ * (sx * W0 * .5 * (1 - .4 * t) + onda * W0 * t * math.sin(fase + t * 4.2))
                if riccio: an = vol * 6.283 * giri * t ** 1.3 + fase * .35; r_ = riccio * min(1, .15 + t * 1.5); ce = ce + l_ * (math.cos(an) - math.cos(fase * .35)) * r_ + n_ * (math.sin(an) + 1) * r_ * .8; lat = M.Rotation(gira * .7 + vol * (.9 if riccio > .004 else .35) * t, 3, d) @ l_
                else: lat = M.Rotation(gira * (.4 + .6 * t), 3, d) @ l_
                su = lat.cross(d).normalized(); su = su if su.dot(n_) > 0 or riccio else -su
                for e, uu, bo in ((-1, .02, 0), (0, .5, .24), (1, .98, 0)):
                    x = ce + lat * e * W * .5 + su * bo * .6 * W; h_ = bvh.find_nearest(x); e_ = (x - h_[0]).dot(h_[1]); lim = .0007 + al * .25 * min(1, t * 2)
                    if e_ < lim: x = x + h_[1] * (lim - e_)
                    vs.append(x); uv.append((u0 + (1 - uu if sp_ else uu) / COL, .002 + .994 * t)); cs.append(np.ones(3) * tono * (.40 + .60 * min(1, t * 1.8)) * (1 if e == 0 else .66)); nn.append((su * .45 + lat * e * .42 + n_).normalized()); rad.append(T[k[i]][0])
                p = q + d * L_ / seg
            fs += [(b0 + 3 * j + e, b0 + 3 * j + e + 1, b0 + 3 * j + e + 4, b0 + 3 * j + e + 3) for j in range(seg) for e in (0, 1)]
    o = ogg('pelo', vs, fs); l = o.data.uv_layers.new(name='UVMap'); vi = np.empty(len(o.data.loops), int); o.data.loops.foreach_get('vertex_index', vi); l.data.foreach_set('uv', np.array(uv)[vi].ravel()); colora(o, np.array(cs)); o['righe'] = seg + 1; print('  ciocche', len(presi)); return o, np.array(rad), np.array(nn)
def strisce(v0, posa_v, f, m, n, flusso, lung, larg, alza, col, seme, bvh, off, cols=(0, 5), grappolo=3, torce=.55, rade=(5, 8)):
    """Ciocche come strisce con trasparenza: radice sulla pelle, seguono il flusso e restano sopra la superficie."""
    rg = np.random.default_rng(seme); T = np.array([t for q in f if m[list(q)].max() > .04 for t in ([(q[0], q[1], q[2]), (q[0], q[2], q[3])] if len(q) == 4 else [q])]); A_, B_, C_ = posa_v[T[:, 0]], posa_v[T[:, 1]], posa_v[T[:, 2]]; ar = np.linalg.norm(np.cross(B_ - A_, C_ - A_), axis=1); pr = ar * m[T].mean(1) ** 1.2; k = rg.choice(len(T), n, p=pr / pr.sum()); u, w = rg.random((2, n)); ex = u + w > 1; u[ex], w[ex] = 1 - u[ex], 1 - w[ex]; b = np.c_[1 - u - w, u, w]
    P0 = np.einsum('ij,ijk->ik', b, v0[T[k]]); P = np.einsum('ij,ijk->ik', b, posa_v[T[k]]); mm = (b * m[T[k]]).sum(1); vs, fs, uv, cs, nn, rad = [], [], [], [], [], []; seg = 4; ordine = rg.random(n); gr = np.arange(n) // grappolo * grappolo; P0, P, mm, k = P0[gr], P[gr] + rg.normal(0, larg * .32, (n, 3)) * (np.arange(n) != gr)[:, None], mm[gr], k[gr]; Lg = rg.uniform(.68, 1.22, n)[gr] * rg.uniform(.82, 1.08, n); Dg = rg.normal(0, .13, (n, 3))[gr]; Tg = rg.uniform(.88, 1.14, n)[gr] * rg.uniform(.94, 1.06, n)
    for i in range(n):
        p = V(P[i]); L = lung(P0[i], mm[i]) * Lg[i]; gira0, gira1 = rg.normal(0, torce * .5), rg.normal(0, torce); W_ = larg * rg.uniform(.7, 1.25); c = int(rg.integers(*cols)) if mm[i] > .55 else int(rg.integers(*rade)); u0 = c / COL; tinta = col * Tg[i] * (.74 + .34 * ordine[i]); b0 = len(vs); dirp = None; al = alza * (.25 + ordine[i])
        for j in range(seg + 1):
            t = j / seg; hit = bvh.find_nearest(p); n_ = (hit[1] if (p - hit[0]).dot(hit[1]) >= 0 or (p - hit[0]).length < .004 else (p - hit[0]).normalized()); d = V(flusso(P0[i], t)) + V(Dg[i]) + V(rg.normal(0, .05, 3)); d = d - n_ * d.dot(n_) * (1 - .55 * t); d.normalize(); d = d if dirp is None else (dirp * .45 + d * .55).normalized(); dirp = d; lato = (M.Rotation(gira0 + gira1 * t, 3, d) @ d.cross(n_).normalized()) * W_ * .5 * (1 - .35 * t); lu = lato.normalized(); alt = .0008 + al * min(1, t * 2.2) ; q = p + n_ * 0; dist = (p - hit[0]).dot(n_); q = p + n_ * max(0, alt - dist) if dist < alt else p
            for e, uu in ((-1, .02), (1, .98)): vs.append(q + lato * e - n_ * .0008 * (1 if t else 0)); uv.append((u0 + uu / COL, .002 + .996 * t)); cs.append(tinta * (.55 + .5 * min(1, t * 1.6))); nn.append((n_ + d * .15 + lu * e * .45).normalized()); rad.append(T[k[i]][0])
            for a_ in (-2, -1): # anche i bordi della striscia restano fuori dalla pelle
                h_ = bvh.find_nearest(vs[a_]); e_ = (vs[a_] - h_[0]).dot(h_[1]); lim = .0009 + max(0, alt) * .7
                if e_ < lim: vs[a_] = vs[a_] + h_[1] * (lim - e_)
            p = q + d * L / seg
        fs += [(b0 + 2 * j, b0 + 2 * j + 1, b0 + 2 * j + 3, b0 + 2 * j + 2) for j in range(seg)]
    o = ogg('pelo', vs, fs); l = o.data.uv_layers.new(name='UVMap'); vi = np.empty(len(o.data.loops), int); o.data.loops.foreach_get('vertex_index', vi); l.data.foreach_set('uv', np.array(uv)[vi].ravel()); colora(o, np.array(cs)); return o, np.array(rad), np.array(nn)

def tornio(prof, n, col, nome='o'):
    vs = [(r * math.cos(j / n * TAU), r * math.sin(j / n * TAU), z) for r, z in prof for j in range(n)]; fs = [((i - 1) * n + j, (i - 1) * n + (j + 1) % n, i * n + (j + 1) % n, i * n + j) for i in range(1, len(prof)) for j in range(n)]; o = ogg(nome, vs, fs); colora(o, lin(col)); return o
def tubo(P, r, n, col, nome='t'):
    P = [V(p) for p in P]; vs, fs = [], []
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); u = d.cross(V((.3, 1, .2))).normalized(); w = d.cross(u); q = r[i] if isinstance(r, (list, tuple)) else r
        vs += [p + (u * math.cos(j / n * TAU) + w * math.sin(j / n * TAU)) * q for j in range(n)]
        if i: fs += [((i - 1) * n + j, (i - 1) * n + (j + 1) % n, i * n + (j + 1) % n, i * n + j) for j in range(n)]
    fs += [tuple(range(n))[::-1], tuple(range((len(P) - 1) * n, len(P) * n))]; o = ogg(nome, vs, fs); colora(o, lin(col)); return o
def anello(v, z, alt, sp, col, k, capi=True, righe=False):
    """Fascia tessuta, piatta: abbraccia la tunica giro per giro, sale e scende con lei; i capi cadono sulle pieghe. Righe di trama nei colori dei vertici."""
    q = v[(abs(v[:, 2] - z) < alt * .9)]; c = np.median(q, axis=0); q = q[np.hypot(q[:, 0] - c[0], q[:, 1] - c[1]) < .27 * k]; n = 96; a = np.arctan2(q[:, 1] - c[1], q[:, 0] - c[0]); R = np.hypot(q[:, 0] - c[0], q[:, 1] - c[1]); H = np.linspace(-.5, .5, 9); r = np.zeros((len(H), n))
    for i, h in enumerate(H): # ogni riga della fascia segue la tunica alla sua altezza
        for j in range(n): d = (np.abs((a - j / n * TAU + math.pi) % TAU - math.pi) < .07) & (abs(q[:, 2] - z - h * alt) < .017); r[i, j] = np.percentile(R[d], 90) if d.any() else 0
    med = np.median(r[r > 0]); r[r == 0] = med; r = np.minimum(r, med * 1.35); g_ = lambda m, e: sum(np.roll(m, i, 1) for i in range(-e, e + 1)) / (2 * e + 1); r = np.maximum(g_(r, 3), .6 * g_(r, 1) + .4 * r); r = (np.pad(r, ((1, 1), (0, 0)), 'edge')[:-2] + r * 2 + np.pad(r, ((1, 1), (0, 0)), 'edge')[2:]) / 4; r = .5 * r + .5 * r.max(0) + .0035; base = lin(col); chiara = np.minimum(1, base * 2.6 + .05)
    riga = lambda h: chiara if .20 < abs(h) < .30 else base * (.72 if abs(h) > .46 else 1.)
    vs, fs, co = [], [], []; righe_ = [(h, 0) for h in H] + [(h, 1) for h in H[::-1]]
    for i, (h, f) in enumerate(righe_):
        for j in range(n): t = j / n * TAU; w = r[i if not f else len(H) * 2 - 1 - i, j] + (sp * (1 - .7 * (abs(h) > .45)) if not f else -.004) + .0012 * math.sin(t * 7 + h * 9) * (1 - f); vs.append((c[0] + w * math.cos(t), c[1] + w * math.sin(t), z + h * alt + .005 * math.sin(t * 2 + 1))); co.append(riga(h))
        fs += [(i * n + j, i * n + (j + 1) % n, ((i + 1) % len(righe_)) * n + (j + 1) % n, ((i + 1) % len(righe_)) * n + j) for j in range(n)]
    o = ogg('cinta', vs, fs); colora(o, np.array(co)); pz = [o]
    if capi:
        j = int(n * .72); t = j / n * TAU; rr = r[:, j].max() + sp; p0 = V((c[0] + rr * math.cos(t), c[1] + rr * math.sin(t), z)); la = min(alt * .62, .034 * k)
        nodo = tubo([p0 + V((-la * .55, .002, .006)), p0 + V((-la * .2, -.006, .003)), p0 + V((la * .25, -.006, -.003)), p0 + V((la * .6, .002, -.007))], [.5 * la, .62 * la, .62 * la, .5 * la], 10, col); q_ = cos_(nodo); q_[:, 1] = p0.y - .004 + (q_[:, 1] - p0.y) * .42; metti(nodo, q_); pz.append(nodo)
        for s_, dx, L in ((-1, -la * .42, capi), (1, la * .5, capi * .84)):
            nl, nt = 22, 5; vs, co = [], []
            for i in range(nl):
                h = i / (nl - 1); zz = z - .008 - h * L; lar = la * (.55 + .45 * min(1, h * 6)); storto = s_ * .030 * h * k + .004 * math.sin(h * 9 + s_)
                for e in np.linspace(-.5, .5, nt): x = p0.x + dx + storto + e * lar; vic = v[(abs(v[:, 2] - zz) < .022) & (abs(v[:, 0] - x) < .020)]; y = vic[:, 1].min() if len(vic) else p0.y; vs.append([x, min(y, p0.y + .03), zz]); co.append(chiara if abs(h - .90) < .025 or .93 < h else base * (1.12 if abs(e) < .3 else .9))
            P_ = np.array(vs).reshape(nl, nt, 3); y = P_[..., 1]
            for _ in range(3): y = np.minimum(y, (np.pad(y, ((1, 1), (0, 0)), 'edge')[:-2] + y + np.pad(y, ((1, 1), (0, 0)), 'edge')[2:]) / 3)
            P_[..., 1] = y - .0055; q = ogg('capo', P_.reshape(-1, 3), [(i * nt + e, i * nt + e + 1, (i + 1) * nt + e + 1, (i + 1) * nt + e) for i in range(nl - 1) for e in range(nt - 1)]); colora(q, np.array(co)); m = q.modifiers.new('s', 'SOLIDIFY'); m.thickness = .0035; applica(q); pz.append(q)
    return pz

def valuta(b, extra=None): # corpo a riposo coi lineamenti applicati
    bpy.context.view_layer.update(); e = b.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.data; v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); return me, v.reshape(-1, 3)
def oggu(nome, v, f, uv): # uv: per faccia, lista di coppie
    o = ogg(nome, v, f); l = o.data.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', np.concatenate([np.asarray(q, float) for q in uv]).ravel()); return o
def estrai(o): # maglia valutata di un accessorio: vertici, facce, uv
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.data; v = np.array([o.matrix_world @ q.co for q in me.vertices]); u = me.uv_layers[0].data; return v, [tuple(q.vertices) for q in me.polygons], [[u[i].uv[:] for i in q.loop_indices] for q in me.polygons]
def tieni(v, f, uv, ok):
    k = [i for i, q in enumerate(f) if ok[list(q)].all()]; us = sorted({j for i in k for j in f[i]}); ix = {a: i for i, a in enumerate(us)}; return v[us], [tuple(ix[j] for j in f[i]) for i in k], [uv[i] for i in k], us
def pixel(im): a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)
def salva(a, p, alfa): im = bpy.data.images.new(os.path.basename(p), a.shape[1], a.shape[0], alpha=alfa); im.pixels.foreach_set(a.astype(np.float32).ravel()); im.filepath_raw = p; im.file_format = 'WEBP'; im.save(quality=88); return im
RIQ = dict(ciocche=(0, 0, 1024, 1024), barba=(1024, 0, 1024, 768), ciglia=(1024, 768, 256, 256)) # atlante del pelo 2048x1024
def nel(rq, uv): x, y, w, h = RIQ[rq]; return [[((x + 2 + (min(max(a, 0), 1)) * (w - 4)) / 2048, (y + 2 + (min(max(b, 0), 1)) * (h - 4)) / 1024) for a, b in q] for q in uv]
def atlante_pelo(D, p, tinta, out, tw_=False):
    A = np.zeros((1024, 2048, 4), np.float32); A[..., :3] = np.array(tinta) ** (1 / 2.2)
    for rq, c in (('barba', os.path.join(TUFT, 'barba.png') if tw_ else os.path.join(PV.QUI, 'ciocche_barba.png') if p.get('barba') else None), ('ciglia', 'eyelashes/' + p['ciglia']), ('ciocche', os.path.join(TUFT, 'capelli.png') if tw_ else os.path.join(PV.QUI, 'ciocche_capelli.png'))):
        if not c: continue
        x, y, w, h = RIQ[rq]; im = bpy.data.images.load(c if rq != 'ciglia' else U.immagine(D, c), check_existing=False); im.scale(w, h); a = pixel(im); a = a if rq == 'ciglia' else a[::-1]; # radice in basso
        lum = a[..., :3].mean(-1) ** 2.2; pieno = lum[a[..., 3] > .5]; m = max(float(pieno.mean()), .02); kf = .30 if rq == 'ciglia' else 1.
        A[y:y + h, x:x + w, :3] = np.clip((np.clip(lum / m, .15, 2.6)[..., None] ** .8 * np.array(tinta) * kf), 0, 1) ** (1 / 2.2); A[y:y + h, x:x + w, 3] = a[..., 3]
    return salva(A, out, True)
TUFT = os.path.join(PV.QUI, '..', 'capelli') # capelli e barbe modellati con Tuftwork: <nome>.npz (strisce nella posa finale) e due fogli di ciocche
def radici(nome, finale): # dove nascono i capelli di Tuftwork, per l'ombra sulla pelle
    from mathutils.kdtree import KDTree
    d = np.load(os.path.join(TUFT, nome + '.npz')); ini = np.r_[0, np.cumsum(d['forma'].prod(1))][:-1]; r_ = [d['punti'][a:a + c].mean(0) for a, (r, c), b in zip(ini, d['forma'], d['barba']) if not b]; kd = KDTree(len(r_)); [kd.insert(q, i) for i, q in enumerate(r_)]; kd.balance(); return np.array([.8 * float(ss(.011, .003, np.mean([x[2] for x in kd.find_n(q, 3)]))) for q in finale])
def tuft(nome, finale, f, L=.02):
    """Strisce di Tuftwork -> pelo del gioco: mappatura sull'atlante, ombra alla radice, normali morbide, ogni ciocca legata alla pelle dove nasce."""
    from mathutils.kdtree import KDTree
    d = np.load(os.path.join(TUFT, nome + '.npz')); rg = np.random.default_rng(5); kd = KDTree(len(finale)); [kd.insert(q, i) for i, q in enumerate(finale)]; kd.balance(); bv = BVHTree.FromPolygons([V(q) for q in finale], f); vs, fs, uv, cs, nn, dove, k = [], [], [], [], [], [], 0
    ini = np.r_[0, np.cumsum(d['forma'].prod(1))][:-1]; zr = np.array([d['punti'][a:a + c, 2].mean() for a, (r, c), b in zip(ini, d['forma'], d['barba']) if b]); za, zb = np.percentile(zr, [97, 3]) if len(zr) else (0, 0) # basette e mento
    pezzi = [(d['punti'][a:a + r * c].reshape(r, c, 3).astype(float), rq, ba) for a, (r, c), rq, ba in zip(ini, d['forma'], d['riquadro'], d['barba'])]
    for G, rq, ba in list(pezzi): # le basette salgono fino ai capelli
        if ba and rq > 3 and G[0, :, 2].mean() > za - .016:
            for su_ in (.011, .021): q = V(G[0].mean(0) + [0, .0035 * su_ / .011, su_]); h_ = bv.find_nearest(q); pezzi.append((G + np.array(h_[0]) - G[0].mean(0) + np.array(h_[1]) * .0008, rq, ba))
    for G, rq, ba in pezzi:
        r, c = G.shape[:2]; b0 = len(vs)
        if ba and rq > 3: # la barba si allunga quanto chiede la figura: poco sulle basette, molto al mento; le punte cadono
            giu_ = float(ss(za - .012, zb + .012, G[0, :, 2].mean())); ce = G.mean(1, keepdims=True); lung = np.linalg.norm(ce[-1] - ce[0]); t_ = np.linspace(0, 1, r)[:, None, None]; al_ = 1.25 + L * 48 * giu_; G = ce[:1] + (ce - ce[:1]) * al_ + (G - ce) * (1.15 + .5 * giu_) - np.array([0, 0, 1.]) * t_ ** 2 * lung * al_ * .35 * giu_
            for i in range(1, r):
                for j in range(c):
                    h_ = bv.find_nearest(V(G[i, j])); e_ = (V(G[i, j]) - h_[0]).dot(h_[1]); lim = .0008 + .0035 * i / (r - 1) * (.3 + giu_)
                    if e_ < lim: G[i, j] += np.array(h_[1]) * (lim - e_)
        tono = rg.uniform(.82, 1.16); rad = kd.find(G[0].mean(0))[1]; lu = np.gradient(G, axis=0); la = np.gradient(G, axis=1); su = np.cross(la, lu); su /= np.linalg.norm(su, axis=2)[..., None] + 1e-12; la = la / (np.linalg.norm(la, axis=2)[..., None] + 1e-12)
        x0, y0, w, h = ((rq * .5, 0, .5, 1) if rq < 2 else ((rq - 2) % 4 / 4, (2 - (rq - 2) // 4) / 3, .25, 1 / 3)); gira = rg.random() < .5
        for i in range(r):
            for j in range(c):
                t = i / (r - 1); e = j / (c - 1); q = V(G[i, j]); hit = bv.find_nearest(q); n_ = np.array(hit[1]); n = su[i, j] if su[i, j] @ n_ > 0 else -su[i, j]; alto = min(1, hit[3] / (.004 if ba else .014))
                vs.append(G[i, j]); uv.append((x0 + w * (.01 + .98 * (1 - e if gira else e)), y0 + h * (.004 + .992 * t))); cs.append(np.ones(3) * tono * ((.58 + .42 * min(1, t * 1.6)) if ba else (.34 + .30 * min(1, t * 1.8) + .36 * alto))); q = n * .5 + la[i, j] * (e * 2 - 1) * .35 + n_; nn.append(q / np.linalg.norm(q)); dove.append(rad)
        fs += [(b0 + i * c + j, b0 + i * c + j + 1, b0 + i * c + c + j + 1, b0 + i * c + c + j) for i in range(r - 1) for j in range(c - 1)]
    o = ogg('pelo', vs, fs); vi = np.empty(len(o.data.loops), int); o.data.loops.foreach_get('vertex_index', vi); uv = np.array(uv); rb = np.concatenate([np.full(G.shape[0] * G.shape[1], b) for G, _, b in pezzi]); U_ = np.empty_like(uv)
    for q, m in (('ciocche', ~rb), ('barba', rb)): U_[m] = np.array(nel(q, [uv[m]])[0])
    o.data.uv_layers.new(name='UVMap').data.foreach_set('uv', U_[vi].ravel()); colora(o, np.array(cs)); o.data.normals_split_custom_set_from_vertices([tuple(q) for q in nn]); print('  Tuftwork:', len(pezzi), 'strisce,', len(fs) * 2, 'triangoli'); return o, np.array(dove)
# Espressioni, separate dai lineamenti: unità dei muscoli di MPFB, simmetriche: le asimmetrie ci sono già nei lineamenti, sommarne altre dà un ghigno. Con ESPR=1 si calcolano solo queste, sullo stesso corpo in posa (espressioni.py le unisce)
ESPR = dict(sorride={'mouth-corner-puller': 1., 'eye-left-slit': .45, 'eye-right-slit': .45}, parla={'mouth-open': .42, 'eyebrows-left-up': .25, 'eyebrows-right-up': .25}, fronte={'eyebrows-left-inner-up': .85, 'eyebrows-right-inner-up': .85}, palpebre={'eye-left-closure': .60, 'eye-right-closure': .60})
def espressioni(b, p, v1):
    _, TS, _ = U.servizi(); rad = os.path.dirname(os.path.dirname(TS.target_full_path('nose-hump-incr'))); cauc = 1 - p['afr'] - p['asi']; out = {}
    for n, d in ESPR.items():
        nuove = []
        for q, w in d.items():
            for z, m in (('caucasian', cauc), ('african', p['afr']), ('asian', p['asi'])): TS.load_target(b, os.path.join(rad, 'expression', 'units', z, q + '.target.gz'), weight=w * m, name='x_' + z[:2] + q); nuove.append(b.data.shape_keys.key_blocks[-1])
        out[n] = valuta(b)[1] - v1
        for q in nuove: q.value = 0
    return out
def lineamenti(b, TS, v0): # variabili da persona a persona: spostamenti a riposo
    out = {}
    for n, d in CHIAVI.items():
        nuove = []
        for t, w in d.items():
            sez, q = t.split('/')
            for l in (('l-', 'r-') if sez == 'cheek' else ('',)): TS.load_target(b, U.parametro(TS, l + q, w > 0), weight=abs(w), name='tmp' + l + q); nuove.append(b.data.shape_keys.key_blocks[-1])
        out[n] = valuta(b)[1] - v0
        for q in nuove: q.value = 0
    return out
def fai(nome):
    t0 = time.time()
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    fig = dict(FIG[nome]); s = fig['s']; sc.frame_set(1); rng = np.random.default_rng(sum(map(ord, nome))); viso = fig.get('volto', nome); b, PZ, D_, p = U.crea(viso, vecchio=bool(os.environ.get('ESPR'))); HS, TS, _ = U.servizi(); arm = HS.add_builtin_rig(b, 'game_engine', import_weights=True) or b.parent
    me, v0 = valuta(b); f = [tuple(q.vertices) for q in me.polygons]; ul = me.uv_layers[0].data; uvf = [[ul[i].uv[:] for i in q.loop_indices] for q in me.polygons]; k = fig['k'] = v0[:, 2].max() / 1.69; ck = k ** .5
    sk = Schel({q.name: (np.array(q.head_local), np.array(q.tail_local)) for q in arm.data.bones}, fig); W = sk.pesi([[(q.group, q.weight) for q in x.groups] for x in me.vertices], {q.index: q.name for q in b.vertex_groups}); parti = {n: estrai(o) for n, o in PZ.items() if n != 'baffi'}; occhio = bpy.data.images.load(os.path.join(D_, 'eyes/materials/brown_eye.png'))
    solo_espr = bool(os.environ.get('ESPR'))
    if solo_espr: # si parte dal corpo dei GLB pubblicati (v0) e si misura quanto se ne discosta quello giusto
        oc0 = estrai(PZ['occhi'])[0]
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)
        b, PZ, _, p = U.crea(viso); v1 = valuta(b)[1]; oc1 = estrai(PZ['occhi'])[0]; cg, sp_ = estrai(PZ['ciglia']), estrai(PZ['sopracciglia']); dE = {'base': v1 - v0, **espressioni(b, p, v1), 'zigomi': lineamenti(b, TS, v1)['zigomi']}
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)
        sk.busto(v0, f); _, mani = gesto(nome, sk); sk.braccia(mani); q = sk.posa(v0, W, 1); dz = np.array([0, 0, q[:, 2].min()]); fin = q - dz; som_ = lambda W: W[:, [i for i, q in enumerate(OSSA) if q[0] == 'testa']].sum(1); te = lambda u: (u - sk.c['testa']) @ sk.R['testa'].T + sk.T['testa'] - dz
        np.savez_compressed(os.path.join(OUT, nome + '_espr.npz'), v=fin, occhi=te(oc0), occhi_base=(te(oc1) - te(oc0)).astype('f4'), facce=np.array([list(q) + [-1] * (4 - len(q)) for q in f]), riposo=v1, testa=som_(W), R=sk.R['testa'], c=sk.c['testa'], T=sk.T['testa'] - dz, tinta=p['tinta'], occhi1=te(oc1), ciglia=te(cg[0]), ciglia_f=np.array([list(q) + [-1] * (4 - len(q)) for q in cg[1]]), ciglia_u=np.array([list(map(list, q)) + [[0, 0]] * (4 - len(q)) for q in cg[2]]), ciglia_n=p['ciglia'], sop=te(sp_[0]), **{n: (sk.posa(v0 + d, W, 1) - dz - fin).astype('f4') for n, d in dE.items()}); print('FATTO', nome, {n: round(float(np.abs(d).max()) * 1000, 1) for n, d in dE.items()}, 'occhi', round(float(np.abs(oc1 - oc0).max()) * 1000, 1), round(time.time() - t0, 1), 's'); return
    delta0 = lineamenti(b, TS, v0)
    pelle_im = U.pelle_mista(D_, p, os.path.join(OUT, nome + '_mista.jpg'), 2048)
    pelle_im = PV.proietta(viso, v0, f, uvf, pelle_im); IRIDE = dict(uomo_a=1, uomo_b=0, uomo_c=3, anziano=5, donna_a=1, donna_b=2, donna_c=5, bambino=0, bambina=1, seduto=0, sacerdote_1=1, sacerdote_2=4)[viso]; occhio_f = bpy.data.images.load(os.path.join(os.path.abspath(PV.QUI), f'occhio_{IRIDE}.png'))
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    if SV: fig = {a: q for a, q in fig.items() if a not in ('manto', 'cinta', 'fascia', 'seduto', 'giara', 'cesto', 'sacco', 'bacino', 'bastone', 'turbante')}
    sk.busto(v0, f); cose_, mani = gesto(nome, sk); sk.braccia(mani)
    corpo = ogg('corpo', v0, f); ix = {q[0]: i for i, q in enumerate(OSSA)}; som = lambda *n: W[:, [i for q, i in ix.items() if q in n or q[:-1] in n]].sum(1)
    for q in corpo.data.polygons: q.use_smooth = True
    K = 8; corpo.shape_key_add(name='b'); fr = 48 if fig.get('corta') else 26 # la stoffa segue il movimento dalla posa di riposo; più piano se il braccio sale molto
    for i in range(1, K + 1):
        q = sk.posa(v0, W, i / K); dz = q[:, 2].min(); q = q - [0, 0, dz]; ks = corpo.shape_key_add(name='k%d' % i); ks.data.foreach_set('co', q.ravel()); f0 = 1 + (i - 1) * fr / K; f1 = 1 + i * fr / K; ks.value = 0; ks.keyframe_insert('value', frame=f0); ks.value = 1; ks.keyframe_insert('value', frame=f1)
        if i < K: ks.value = 0; ks.keyframe_insert('value', frame=f1 + fr / K)
    finale = q; D = np.array([0, 0, -dz]); an = corpo.data.shape_keys.animation_data.action
    for c in (an.fcurves if hasattr(an, 'fcurves') else [c for l in an.layers for st in l.strips for cb in st.channelbags for c in cb.fcurves]):
        for kp in c.keyframe_points: kp.interpolation = 'LINEAR'
    via = []; tun = man = None; Rt = sk.R['testa']; intesta = lambda q: (np.asarray(q) - sk.c['testa']) @ Rt.T + sk.T['testa'] + D; tw = som('testa') > .5; testa_v = finale[tw]
    if not SV:
        collisore(corpo); tun, vita = tunica(sk, fig, v0, W); busto = np.abs(cos_(tun)[:, 0]) < .245 * k
        if fig.get('terra'): bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -.053), scale=(4, 4, .1)); suolo_ = bpy.context.object; applica(suolo_); bpy.ops.object.transform_apply(); collisore(suolo_); via.append(suolo_) # chi sta in ginocchio ha l'orlo che si posa a terra
        if fig.get('seduto'):
            zs = finale[som('coscia', 'bacino') > .6]; zs = zs[zs[:, 1] > -.12]; zs = zs[:, 2].min() + .015; bpy.ops.mesh.primitive_cube_add(size=1, location=(0, .06, zs / 2 - .004), scale=(.52, .40, zs - .008)); sed = bpy.context.object; applica(sed); bpy.ops.object.transform_apply(); collisore(sed); via.append(sed); print('  sedile', round(zs, 3))
        stoffa(tun, fr + 36, interna=False, pieghe=.35 if not fig.get('fascia') else .5, stringi='vita' if fig.get('cinta', 0) or fig.get('fascia') else None, forza=.34); print('  tunica', len(tun.data.vertices), round(time.time() - t0, 1))
    corpo.shape_key_clear(); metti(corpo, finale); vt = cos_(tun) if tun else None; BV = BVHTree.FromPolygons([V(q) for q in finale], f)
    # --- pelo ---
    tinta = np.array(p['tinta']) * (.62 if max(p['tinta']) < .1 else .55); donna = s == 'f'; pel = []; dove = [] # oggetti e vertice di pelle a cui ogni punto è legato
    from mathutils.kdtree import KDTree
    kd = KDTree(len(v0)); [kd.insert(q, i) for i, q in enumerate(v0)]; kd.balance(); vicino = lambda Q: np.array([kd.find(q)[1] for q in Q])
    def aggiungi(rq, v, fc, uv, ok=None):
        if ok is not None: v, fc, uv, _ = tieni(v, fc, uv, ok)
        o = oggu('pelo', intesta(v), fc, nel(rq, uv)); colora(o, 1.); pel.append(o); dove.append(vicino(v)); return o
    hv, hf, hu = parti['capelli']; ok = np.ones(len(hv), bool); cl = sk.c['collo'][2]
    if fig.get('manto') in ('velo', 'velo_corto', 'capo'): ok &= hv[:, 2] > cl + .02 * k
    if fig.get('turbante'): ok &= hv[:, 2] < v0[:, 2].max() - .062 * k
    def ciocche(o, i, no, rq='ciocche'): q = o.data.uv_layers[0].data; a = np.empty(len(q) * 2); q.foreach_get('uv', a); q.foreach_set('uv', np.array(nel(rq, [a.reshape(-1, 2)])[0]).ravel()); o.data.normals_split_custom_set_from_vertices(no); pel.append(o); dove.append(i)
    # sopra il guscio dei capelli uno strato di ciocche vere: rompe la sagoma e toglie l'effetto plastilina
    c_v, c_f, _, _ = tieni(hv, hf, hu, ok); c_p = intesta(c_v); top = v0[:, 2].max(); lunghi = p['capelli'] in ('long01', 'ponytail01'); riccio = p['capelli'] == 'afro01'; BH = BVHTree.FromPolygons([V(q) for q in finale] + [V(q) for q in c_p], f + [tuple(a + len(finale) for a in q) for q in c_f]); zfr = np.percentile(c_v[c_v[:, 1] < c_v[:, 1].min() + .03][:, 2], 20)
    def fc(q, t):
        if lunghi: # riga in mezzo: di lato (e indietro) sul cranio, poi giù
            giu = float(ss(zt - .018, zt - .062, q[2])); e_ = np.array([q[0] + .003 * verso, max(0, q[1] - .015) + .012, 0]); e_ = e_ / np.linalg.norm(e_); return Rt @ (e_ * (1 - .93 * giu) + np.array([0, .30 * float(ss(.02, -.05, q[1])) * (1 - .6 * giu), -.08 - 1.3 * giu]))
        elif riccio: d = np.array([math.sin(q[0] * 310 + q[2] * 170), math.cos(q[1] * 290 + q[2] * 210), math.sin(q[2] * 260 + q[0] * 120) - .3])
        else: d = np.array([q[0] * 8 + .25 * (q[1] < -.06), (q[1] - .02) * (6 if q[1] > 0 else 3), -.25 - 5 * max(0, top - .03 - q[2])])
        return Rt @ (d / np.linalg.norm(d))
    im_ = pixel(bpy.data.images.load(U.immagine(D_, 'hair/' + p['capelli']), check_existing=True))[..., 3]; alf = np.zeros(len(hv)); nf = np.zeros(len(hv)) # le ciocche nascono solo dove il guscio è pieno
    for q, u in zip(hf, hu):
        for a, (x, y) in zip(q, u): alf[a] += im_[int(y % 1 * (im_.shape[0] - 1)), int(x % 1 * (im_.shape[1] - 1))]; nf[a] += 1
    alf = (alf / np.maximum(nf, 1))[tieni(hv, hf, hu, ok)[3]]; MC = np.array([float(ss(.45, .85, a)) for a in alf]); print('  guscio pieno', round(float((MC > .5).mean()), 2));
    coperto = bool(fig.get('manto') in ('velo', 'velo_corto', 'capo') or fig.get('turbante'))
    Fq = np.array([q if len(q) == 4 else (*q, q[2]) for q in f]); EDG = np.concatenate([Fq[:, [j, (j + 1) % 4]] for j in range(4)]); EDG = np.concatenate([EDG, EDG[:, ::-1]])
    pieno = [q for q in c_f if MC[list(q)].mean() > .5]; BG = BVHTree.FromPolygons([V(q) for q in c_v], pieno); Fq = np.array([q if len(q) == 4 else (*q, q[2]) for q in f]); nq = np.cross(v0[Fq[:, 2]] - v0[Fq[:, 0]], v0[Fq[:, 3]] - v0[Fq[:, 1]]); nv = np.zeros_like(v0); [np.add.at(nv, Fq[:, j], nq) for j in range(4)]; nv /= np.linalg.norm(nv, axis=1)[:, None] + 1e-9; h = np.zeros(len(v0)); SM = np.zeros(len(v0))
    for a in np.where(tw)[0]:
        c = BG.ray_cast(V(v0[a] + nv[a] * .07), V(-nv[a]), .072)
        if c[0] is not None: h[a] = max(.0015, min(.07 - c[3], .007 if lunghi else .016)); SM[a] = 1
    ed = np.concatenate([Fq[:, [j, (j + 1) % 4]] for j in range(4)]); ed = np.concatenate([ed, ed[:, ::-1]])
    for _ in range(5): w = SM[ed[:, 0]] * SM[ed[:, 1]]; su = np.zeros(len(v0)); nu = np.zeros(len(v0)); np.add.at(su, ed[:, 0], h[ed[:, 1]] * w); np.add.at(nu, ed[:, 0], w); h = np.where(nu > 0, .4 * h + .6 * su / np.maximum(nu, 1), h)
    Sp = finale.copy(); q = np.where(SM > 0)[0]; Sp[q] = intesta(v0[q] + nv[q] * h[q][:, None]); Sv, Sf = v0, f; print('  cuoio capelluto', len(q), 'spessore', round(float(h[q].mean()), 4)); BH = BVHTree.FromPolygons([V(q) for q in Sp], f)
    legati = lambda i: i
    zt = v0[:, 2].max(); verso = 1 if len(nome) % 2 else -1; vert = np.array([.012 * verso, .035, zt])
    def onde(q, t): # dalla vertigine verso l'esterno; davanti di lato, dietro e ai lati in giù
        if lunghi: giu = float(ss(.030 * k, .066 * k, abs(q[0]))); return Rt @ np.array([np.sign(q[0] + .004 * verso) * (1 - .92 * giu), .30 + .95 * float(ss(-.02, -.08, q[1])) * (1 - giu) - .25 * giu, -.05 - 1.3 * giu]) # davanti si parte dalla riga e si va indietro, non lungo la fronte
        r = (q - vert) * np.array([1, 1, .35]); r = r / (np.linalg.norm(r) + 1e-6); av = float(ss(-.02, -.07, q[1])); gi = np.array([-r[1], r[0], 0]) * .45 * verso; return Rt @ (r + gi + np.array([verso * .95 * av, .35 * av * float(ss(zt - .02, zt - .07, q[2])), -.25 - 6 * max(0, zt - .05 - q[2])]))
    fronte = lambda q: float(ss(-.045, -.085, q[1])); lun = (lambda q: .045 + max(0, q[2] - zt + (.20 if coperto else .30) * k) * 1.12) if lunghi else (lambda q: .046) if riccio else (lambda q: (.080 - .022 * fronte(q) - .024 * float(ss(zt - .07, zt - .12, q[2]))) * ck)
    o, i, no = gruppi(Sv, Sp, Sf, SM, (.0112 if lunghi else .0100 if riccio else .0092) * ck, onde, lun, (.022 if lunghi else .0125 if riccio else .0150) * ck, .0028 if coperto or lunghi else .0042 if riccio else .0036, 21, BH, Rt, onda=.14 if lunghi else .24, riccio=0. if lunghi else .0060 if riccio else .0026, giri=1.15 if riccio else .8, peso=.75 if lunghi else 0., nmax=480 if lunghi else 620, carte=((0, 1., 1., 0), (.34, .8, .92, 0), (-.30, .72, 1.1, 1)) if lunghi else ((0, 1.15, 1., 0), (.38, .8, 1.12, 1))); ciocche(o, legati(i), no)
    INT = SM.copy()
    for _ in range(2): su = np.zeros(len(v0)); nu = np.zeros(len(v0)); np.add.at(su, EDG[:, 0], INT[EDG[:, 1]]); np.add.at(nu, EDG[:, 0], 1); INT = np.minimum(INT, su / np.maximum(nu, 1))
    if True: # sottofondo scuro aderente alla testa: riempie i vuoti fra le ciocche
        sf = [q for q in f if INT[list(q)].min() > (.40 if lunghi else .9)]; onda_ = lambda t: abs(t % 2 - 1); capello = lambda a: (.020 + .085 * onda_((v0[a][1] * .72 - abs(v0[a][0]) * .69) / .040), .16 + min(.6, max(0, 3.2 * (abs(v0[a][0]) * .72 + (v0[a][1] + .09) * .69)))) if lunghi and v0[a][2] > zt - .07 * k else (.020 + .085 * onda_(v0[a][1] / .040 + v0[a][0] / .055), .2 + .6 * onda_((zt - v0[a][2]) / .12)); cap = aggiungi('ciocche', v0 + nv * np.minimum(h * .45, .004)[:, None], sf, [[(capello(a)[0], .012 + (capello(a)[1] - .012) * float(ss(.46, 1., INT[a])) ** 1.6 if lunghi else capello(a)[1]) for a in q] for q in sf], np.isin(np.arange(len(v0)), np.unique(np.concatenate([list(q) for q in sf])))); colora(cap, .62 if lunghi else .34)
    cose_viso = [aggiungi('ciglia', *parti['ciglia'])] # le sopracciglia sono dipinte nella pelle
    if fig.get('barba'):
        bv, bf, bu = parti['barba']; L = fig['barba']; kb = KDTree(len(bv)); [kb.insert(q, i) for i, q in enumerate(bv)]; kb.balance(); m = np.zeros(len(v0)); cand = np.where(tw | (som('collo') > .3))[0]
        for i in cand: d = kb.find(v0[i])[2]; m[i] = ss(.0125, .0045, d)
        zb, za = bv[:, 2].min(), bv[:, 2].max(); bocca = bv[(abs(bv[:, 0]) < .012)][:, 2]; giu_ = lambda z: float(ss(za - .02, zb + .03, z)); fl = lambda q, t: Rt @ np.array([-q[0] * 4.5 + .10 * math.sin(q[0] * 130 + q[2] * 90), -.32 + .3 * t, -1.])
        pb = intesta(bv); BB = BVHTree.FromPolygons([V(q) for q in finale], f); zz = np.sort(bocca); j = int(np.argmax(np.diff(zz))) if len(zz) > 3 else 0; zm = (zz[j] + zz[j + 1]) / 2 if len(zz) > 3 else za - .02; print('  bocca', round(float(zm), 3), 'vuoto', round(float(zz[j + 1] - zz[j]), 4))
        m_barba = m.copy(); baffo = lambda q: abs(q[0]) < .034 and q[2] > zm - .002 and q[1] < -.05; mb = np.array([m[a] if not baffo(v0[a]) else 0 for a in range(len(v0))]); mf = np.array([m[a] if baffo(v0[a]) and v0[a][2] < zm + .016 * ck else 0 for a in range(len(v0))])
        fb = lambda q, t: Rt @ np.array([-q[0] * 5 + .16 * math.sin(q[0] * 90 + q[2] * 60), -.30 + .45 * t, -1.]); fm = lambda q, t: Rt @ np.array([np.sign(q[0]) * (1.5 + 16 * abs(q[0])), -.10 + .5 * t, -.80])
        bas = lambda q: float(ss(zm + .012, zm + .040, q[2])) # basette e guance: ciocche sottili, fitte e dritte (larghe e ricce parevano squame)
        o, i, no = gruppi(v0, finale, f, mb, lambda q: .0068 * ck * (1 - .42 * bas(q)), fb, lambda q: (.017 + .003 * bas(q) + L * 1.15 * giu_(q[2])) * ck, lambda q: (.0085 + .004 * giu_(q[2])) * (1 - .55 * bas(q)) * ck, .0030 + min(L, .04) * .08, 11, BB, Rt, onda=.15, riccio=lambda q: (.0020 + min(L, .05) * .04) * (1 - .85 * bas(q)), giri=.9, nmax=1150, carte=((0, 1.1, 1., 0), (.32, .85, 1.08, 1))); ciocche(o, i, no, 'barba')
        if mf.max() > .3: o, i, no = gruppi(v0, finale, f, mf, .0034, fm, lambda q: .0195, .0044, .0013, 12, BB, Rt, onda=.10, nmax=170, carte=((0, 1.1, 1., 0), (.3, .8, 1.05, 1))); ciocche(o, i, no, 'barba')
    # --- mantello o velo ---
    nap = []
    if fig.get('manto') == 'meil':
        collisore(tun, .006, 10); man = meil(sk, fig, v0, W, finale); arti = som('avambraccio', 'mano', 'dita', 'punte') > .5; dor = som('bacino', 'petto', 'coscia') > .6; libera(man, finale, [q for q in f if arti[list(q)].all()], finale, [q for q in f if dor[list(q)].all()], .008); stoffa(man, 46, massa=.3, pieghe=.08, pin='pin', taglio=3, attrito=10); rifinisci(man, 2, 0); tun.modifiers.clear(); print('  manto', len(man.data.vertices), round(time.time() - t0, 1))
    elif fig.get('manto'):
        collisore(tun, .004, 6); collisore(cap, .003, 14); vtot = np.vstack([testa_v, cos_(cap)]); man, pin, ang = telo(sk, fig, fig['manto'], finale, vtot); stoffa(man, 74, massa=.22, pieghe=.03, pin=pin, interna=True, taglio=1.5, attrito=5); vm = cos_(man); print('  mantello', len(vm), round(time.time() - t0, 1)); liscia_bordi(man, 3); rifinisci(man, 2, 1)
        if fig['manto'] in ('spalle', 'capo', 'spalla'):
            vf = cos_(man) # la lisciatura ritira gli angoli: la nappa si attacca dove sono ora
            for a in ang: q = V(vf[np.linalg.norm(vf - vm[a], axis=1).argmin()]); nap.append(tubo([q + V((0, 0, .004)), q - V((0, 0, .012)), q - V((0, 0, .022)), q - V((0, 0, .075))], [.0025, .0055, .0035, .0075], 7, 0xd8d0bd)); nap.append(tubo([q, q - V((.003, .002, .08))], .0014, 4, 0x2a4a94))
        tun.modifiers.clear(); cap.modifiers.clear()
        if fig['manto'] not in ('spalle', 'spalla'): # il pelo sotto il velo resta sotto il velo
            vm2 = cos_(man); BM_ = BVHTree.FromPolygons([V(q) for q in vm2], [tuple(q.vertices) for q in man.data.polygons]); ct = V(testa_v.mean(0)); from collections import Counter; cb = Counter(e for q in man.data.polygons for e in q.edge_keys); orlo = [vm2[a] for e, n in cb.items() if n == 1 for a in e]; KO = KDTree(len(orlo)); [KO.insert(V(q), i) for i, q in enumerate(orlo)]; KO.balance()
            def sotto(x): # quanto sporge dal velo, e se lì è coperto lontano dall'orlo
                di = V(x) - ct; h = BM_.ray_cast(ct, di.normalized(), .4); return (0., False) if h[0] is None else (di.length - h[3] + .009, KO.find(h[0])[2] > .045)
            def fuori_pelle(x, m_): g = BV.find_nearest(V(x)); e = (V(x) - g[0]).dot(g[1]); return x if e >= m_ else x + np.array(g[1]) * (m_ - e)
            for o in pel:
                if o in cose_viso: continue
                q = cos_(o); n = o.get('righe'); via_ = 0
                if n: # si ragiona per ciocca intera: spostare i punti uno a uno la strappava a dente di sega
                    Q_ = q.reshape(-1, n, 3, 3)
                    for ci in Q_:
                        st = [[sotto(x) for x in riga] for riga in ci]
                        if all(x[1] for riga in st for x in riga): ci[:] = np.array(ct); via_ += 1; continue # coperta per intero: non si vede mai
                        sp_ = np.array([max(0., *(x[0] for x in riga)) for riga in st])
                        for _ in range(n): m_ = np.pad(sp_, 1, 'edge'); sp_ = np.maximum(sp_, .85 * (m_[:-2] + m_[2:]) / 2)
                        for riga, e in zip(ci, sp_):
                            if e > 0: di = riga.mean(0) - np.array(ct); riga -= di / np.linalg.norm(di) * e
                            riga[:] = [fuori_pelle(x, .0009) for x in riga]
                    print('  ciocche sotto il velo, tolte', via_, 'di', len(Q_))
                else:
                    for i in range(len(q)):
                        e = sotto(q[i])[0]
                        if e > 0: di = q[i] - np.array(ct); q[i] = fuori_pelle(q[i] - di / np.linalg.norm(di) * e, .0006)
                metti(o, q)
                if n and via_: # le ciocche tolte non si disegnano; i punti restano, perché i lineamenti variabili li contano
                    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f_ for f_ in bm.faces if f_.calc_area() < 1e-12], context='FACES_ONLY'); bm.to_mesh(o.data); bm.free()
    pz = nap
    if not SV:
        H_ = som('mano', 'dita', 'punte') > .5; fm_ = [q for q in f if H_[list(q)].all()]; tor = som('bacino', 'petto', 'coscia', 'braccio', 'clavicola') > .6; ft_ = [q for q in f if tor[list(q)].all()]; print('  stoffa nelle mani', [(o.name, libera(o, finale, fm_, finale, ft_)) for o in (tun, man) if o]); vt = cos_(tun)
        if man: # il manto sta sempre sopra la tunica, tranne dove c'è una mano
            tb, mb = BVHTree.FromPolygons([V(q) for q in vt], [tuple(q.vertices) for q in tun.data.polygons]), BVHTree.FromPolygons([V(q) for q in finale], fm_); vm = cos_(man); ed_ = np.array([e.vertices[:] for e in man.data.edges]); cn = np.bincount(ed_.ravel(), minlength=len(vm)).clip(1)[:, None]
            for _ in range(4):
                sp = np.zeros_like(vm)
                for i, q in enumerate(vm):
                    h = tb.find_nearest(V(q), .03)
                    if h[0] is not None and (e_ := (V(q) - h[0]).dot(h[1])) < .005 and mb.find_nearest(V(q), .012)[0] is None: sp[i] = np.array(h[1]) * (.006 - e_)
                m_ = np.zeros_like(vm); np.add.at(m_, ed_[:, 0], sp[ed_[:, 1]]); np.add.at(m_, ed_[:, 1], sp[ed_[:, 0]]); vm = vm + np.where(np.abs(sp).sum(1)[:, None] > 0, sp, m_ / cn)
            metti(man, vm); print('  manto sopra la tunica', int((np.abs(sp).sum(1) > 0).sum()))
    # --- sandali ---
    if not fig.get('scalzo'):
        for l, sg in (('L', 1), ('R', -1)):
            pie = np.where(W[:, ix['piede' + l]] > .4)[0]; q = v0[pie]; y0, y1 = q[:, 1].min(), q[:, 1].max(); sotto = q[q[:, 2] < .022 * k]; cen = sotto.mean(0); bm = bmesh.new()
            for w in sotto:
                for h in (.003, -.012): a = cen + (w - cen) * 1.06; a[2] = h; bm.verts.new(sk.punto('piede' + l, a) + D)
            bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[a for a in bm.verts if not a.link_faces], context='VERTS'); me_ = bpy.data.meshes.new('suola'); bm.to_mesh(me_); bm.free(); o = bpy.data.objects.new('suola', me_); sc.collection.objects.link(o); colora(o, lin(0x5b3a22)); pz.append(o)
            yn = (v0[:, 1] - y0) / (y1 - y0); z_ = v0[:, 2] / k; st = (np.abs(yn - .27) < .050) & (z_ < .10) | (np.abs((yn - .58) + (z_ - .05) * 2.2) < .055) & (yn > .3) & (z_ < .13); st &= som('piede', 'stinco') > .5; st &= v0[:, 0] * sg > 0; fs = [q for q in f if st[list(q)].all()]
            if fs: us = sorted({i for q in fs for i in q}); im_ = {a: i for i, a in enumerate(us)}; o = ogg('strisce', (finale + norm_(corpo) * .0042)[us], [[im_[i] for i in q] for q in fs]); mm_ = o.modifiers.new('s', 'SOLIDIFY'); mm_.thickness = -.003; applica(o); colora(o, lin(0x4d2f1b)); pz.append(o)
    # --- cinture, copricapo, oggetti ---
    dvita = sk.punto('bacino', np.array([0, 0, vita if not SV else 1]))[2] + D[2]
    if fig.get('seduto'): dvita = sk.punto('petto', np.array([0, 0, vita]))[2] + D[2]
    if fig.get('cinta'): pz += anello(vt[busto], dvita, .045 * k, .006, int(rng.choice([0x5a3a22, 0x6b4a2c, 0x7a3b2a, 0x4a4a52])), k, capi=.24 * k if not fig.get('seduto') else 0)
    if fig.get('fascia'): pz += anello(vt[busto], dvita, .085, .010, 0x8c4a4e, k, capi=.62)
    if fig.get('turbante'): # lino avvolto: più giri inclinati
        cT = testa_v[testa_v[:, 2] > testa_v[:, 2].max() - .10]; ce = (cT.max(0) + cT.min(0)) / 2; rx = (cT[:, 0].max() - cT[:, 0].min()) / 2; ry = (cT[:, 1].max() - cT[:, 1].min()) / 2; top = testa_v[:, 2].max(); n, m, vs, co, fs = 88, 72, [], [], []
        zb, H = top - .088, .128 * k; R_ = lambda a, b, s: math.sin(a * 2.3 + s) * .6 + math.sin(a * 5.1 + b * 7 + s * 2) * .4 # una sola fascia di lino a spirale: giri tondi, solchi netti, pieghe lungo il filo
        for i in range(m + 1):
            h = i / m; zc = min(1., h / .93); prof = (1.09 + .09 * math.sin(math.pi * min(1, h * 2.2))) * max(0, 1 - h ** 2.5) ** .5
            for j in range(n):
                t = j / n * TAU; fase = h * 4.4 + t / TAU + .20 * math.sin(t + .7) + .11 * math.sin(2 * t + h * 9) + .05 * math.sin(3 * t - h * 13); g = fase % 1; rot = max(0, 1 - abs(2 * g - 1) ** 2.6); giro = math.floor(fase); fine = .0016 * math.sin(g * 31 + R_(t, giro, giro) * 3) * rot + .0022 * R_(t, giro, giro * 1.7); b_ = (.022 * rot ** .5 + fine) * k * (.45 + .55 * min(1, prof))
                rr = prof; vs.append((ce[0] + (rx * rr + b_) * math.cos(t), ce[1] + .004 + (ry * rr * 1.02 + b_) * math.sin(t), zb + H * (h ** .92) + .012 * math.sin(t) * (1 - h) + (b_ * .8 if h > .7 else 0) - .010 * (1 - rot) * (h > .8))); q = .50 + .50 * rot ** .45; q *= .93 + .10 * R_(t, giro, giro + 3); co.append((q * .74, q * .69, q * .58))
            if i: fs += [((i - 1) * n + j, (i - 1) * n + (j + 1) % n, i * n + (j + 1) % n, i * n + j) for j in range(n)]
        fs.append(tuple(m * n + j for j in range(n))); base = len(vs); vs += [(ce[0] + (v_[0] - ce[0]) * .90, ce[1] + (v_[1] - ce[1]) * .90, v_[2] + .012) for v_ in vs[:n]]; co += [(.25, .23, .20)] * n; fs += [(base + j, base + (j + 1) % n, (j + 1) % n, j) for j in range(n)]
        o = ogg('turbante', vs, fs); colora(o, np.array(co))
        pz.append(o)
    for o in cose_: metti(o, cos_(o) + D); pz.append(o) # già nelle mani: vedi gesto()
    # --- pelle visibile, occhi, atlante ---
    vis = (som('testa', 'collo') > .3) | (som('mano', 'dita', 'punte', 'avambraccio') > .02) | (v0[:, 2] > sk.c['collo'][2] - .13 * k) & (np.abs(v0[:, 0]) < .19 * k) | (v0[:, 2] < max(.5, fig['tunica'] + .14) * k) & (som('stinco', 'piede', 'coscia') > .3)
    if fig.get('sacco'): vis |= som('braccio') > .5
    if tun: # pelle che la stoffa, dopo la caduta, non copre più: maniche risalite, ascelle
        cs = [BVHTree.FromPolygons([V(q) for q in cos_(o)], [tuple(q.vertices) for q in o.data.polygons]) for o in (tun, man) if o]; no_ = np.zeros_like(finale); fa_ = np.array([q[:3] for q in f]); nn_ = np.cross(finale[fa_[:, 1]] - finale[fa_[:, 0]], finale[fa_[:, 2]] - finale[fa_[:, 0]]); [np.add.at(no_, fa_[:, c], nn_) for c in range(3)]; no_ /= np.linalg.norm(no_, axis=1)[:, None] + 1e-12
        nuda = np.array([not w and all(b.ray_cast(V(q) + V(n) * .001, V(n), .14)[0] is None for b in cs) for q, n, w in zip(finale, no_, vis)]) & (som('braccio', 'clavicola', 'petto') > .4); scoperte = int(nuda.sum()); nuda |= vis & (som('braccio', 'avambraccio') > .5) # e un tratto dentro l'imbocco della manica
        for _ in range(8): m_ = nuda.copy(); m_[EDG[:, 0]] |= nuda[EDG[:, 1]]; m_[EDG[:, 1]] |= nuda[EDG[:, 0]]; nuda = m_
        vis |= nuda & (som('braccio', 'clavicola', 'petto') > .4); print('  pelle scoperta', scoperte)
    pv, pf, pu, us = tieni(finale, f, uvf, vis); pelle = oggu('pelle', pv, pf, pu); og = v0[tw]; orl = np.abs(v0[:, 0]) > np.percentile(np.abs(og[:, 0]), 96.5); cuf = np.maximum(SM * .75, m_barba * .30 if fig.get('barba') else np.zeros(len(v0)))
    if os.path.exists(os.path.join(TUFT, nome + '.npz')): cuf = np.maximum(radici(nome, finale), m_barba * .45 if fig.get('barba') else 0)
    for _ in range(2): su = np.zeros(len(v0)); nu = np.zeros(len(v0)); np.add.at(su, EDG[:, 0], cuf[EDG[:, 1]]); np.add.at(nu, EDG[:, 0], 1); cuf = .5 * cuf + .5 * su / np.maximum(nu, 1)
    tn = np.clip(np.array(tinta) * .8 / np.array([.34, .20, .13]), .10, .95); print('  tinta', np.round(tinta, 3), 'cuffia', np.round(tn, 2)); colora(pelle, (1 - cuf[:, None] * .92 * (1 - tn))[us], np.where(orl & tw, .5, 1.)[us]); ov, of, ou = parti['occhi']; oc = oggu('occhi', intesta(ov), of, ou); print('  cornea', U.senza_cornea(oc, occhio), len(oc.data.polygons)); ovr = cos_(oc); colora(oc, 1., 0.)
    n0 = len(us); testa = atlante_pelle(pelle, oc, pelle_im, occhio_f, som('testa', 'collo')[us], os.path.join(OUT, nome + '_pelle.webp')); tw_ = os.path.exists(os.path.join(TUFT, nome + '.npz'))
    if tw_: # restano solo le ciglia, il resto viene da Tuftwork
        cg = next(i for i, o in enumerate(pel) if o is cose_viso[0]); [bpy.data.objects.remove(o) for i, o in enumerate(pel) if i != cg]; o, r_ = tuft(nome, finale, f, fig.get('barba') or 0); pel, dove = [pel[cg], o], [dove[cg], r_]
    PE = unisci('pelo', pel); RA = np.concatenate(dove); atl = atlante_pelo(D_, p, tinta, os.path.join(OUT, nome + '_pelo.webp'), tw_)
    vv = cos_(testa); vp = cos_(PE); testa.shape_key_add(name='Basis'); PE.shape_key_add(name='Basis'); lato = vv[n0:, 0] > np.median(vv[n0:, 0]); ovo = parti['occhi'][0]; orb = [[i for i in np.where(tw)[0] if np.linalg.norm(v0[i] - ovo[ovo[:, 0] * g_ > 0].mean(0)) < .021 * k] for g_ in (1, -1)]
    for n, d0 in delta0.items():
        dd = sk.posa(v0 + d0, W, 1) + D - finale; q = np.zeros_like(vv); q[:n0] = dd[us]; q[n0:][lato] = dd[orb[0]].mean(0); q[n0:][~lato] = dd[orb[1]].mean(0)
        a = testa.shape_key_add(name=n); a.data.foreach_set('co', (vv + q).ravel()); a = PE.shape_key_add(name=n); a.data.foreach_set('co', (vp + dd[RA]).ravel())
    bpy.data.objects.remove(corpo); altri = [o for o in pz if o]; cose = unisci('cose', altri) if altri else None; fuori = [o for o in (testa, PE, tun, man, cose) if o]
    for o in fuori:
        for q in o.data.polygons: q.use_smooth = True
        o.vertex_groups.clear(); o.data.materials.clear(); o.data.materials.append(bpy.data.materials.get(o.name + '_m') or bpy.data.materials.new(o.name + '_m'))
    def riduci(o, facce, n2):
        d = o.copy(); d.data = o.data.copy(); d.name = d.data.name = n2; sc.collection.objects.link(d)
        if d.data.shape_keys: d.shape_key_clear()
        n = sum(len(q.vertices) - 2 for q in d.data.polygons)
        if n > facce: m = d.modifiers.new('d', 'DECIMATE'); m.ratio = facce / n; m.use_collapse_triangulate = True
        if o.name in ('tunica', 'mantello'): t = d.modifiers.new('n', 'DATA_TRANSFER'); t.object = o; t.use_loop_data = True; t.data_types_loops = {'CUSTOM_NORMAL'}; t.loop_mapping = 'POLYINTERP_NEAREST'
        applica(d); return d
    def campiona(o, im): # colore dell'atlante sui vertici, per la versione lontana
        a = pixel(im); n = len(o.data.vertices); u = np.empty(len(o.data.loops) * 2); o.data.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2); vi = np.empty(len(o.data.loops), int); o.data.loops.foreach_get('vertex_index', vi); c = a[(np.clip(u[:, 1], 0, .999) * a.shape[0]).astype(int), (np.clip(u[:, 0], 0, .999) * a.shape[1]).astype(int), :3] ** 2.2; t = np.zeros((n, 3)); w = np.zeros(n); np.add.at(t, vi, c); np.add.at(w, vi, 1); colora(o, t / np.maximum(w, 1)[:, None])
    l1 = riduci(testa, 1300, 'pelle_l'); campiona(l1, testa['atl'] and bpy.data.images[testa['atl']]); sod = [o for o in (riduci(PE, 1500, 'pl'),)]; campiona(sod[0], atl); l1 = unisci('pelle_l', [l1] + sod); vicini = [testa, PE] + [riduci(o, 7000, o.name + '_v') for o in (tun, man) if o] + ([cose] if cose else []); lon = [l1] + [riduci(o, n, o.name + '_l') for o, n in ((tun, 700), (man, 600), (cose, 350)) if o]
    bpy.ops.object.select_all(action='DESELECT')
    for o in vicini + lon: o.select_set(True)
    bpy.context.view_layer.objects.active = testa; print('  triangoli', {o.name: sum(len(q.vertices) - 2 for q in o.data.polygons) for o in vicini + lon})
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, nome + '.glb'), export_format='GLB', use_selection=True, export_yup=True, export_morph=True, export_morph_normal=False, export_normals=True, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_materials='PLACEHOLDER')
    if os.environ.get('FOTO'): anteprima(nome, fig, vicini, lon + [o for o in (tun, man) if o] + via, testa, PE, bpy.data.images[testa['atl']], atl, intesta(parti['occhi'][0]).mean(0), k)
    print('FATTO', nome, 'alto', round(k * 1.69, 2), round(time.time() - t0, 1), 's')
def atlante_pelle(pelle, oc, im_p, im_o, wt, out): # nuova mappatura: volto grande, mani e piedi piccoli; si cuoce in 1024
    for o, im in ((pelle, im_p), (oc, im_o)):
        o.data.uv_layers[0].name = 'UVMap'; n = o.data.uv_layers.new(name='A'); o.data.uv_layers.active = n; u = np.empty(len(o.data.loops) * 2); o.data.uv_layers['UVMap'].data.foreach_get('uv', u); u = u.reshape(-1, 2)
        if o is pelle: vi = np.empty(len(o.data.loops), int); o.data.loops.foreach_get('vertex_index', vi); gr = np.concatenate([[float(wt[list(q.vertices)].min() > .5)] * len(q.vertices) for q in o.data.polygons]); u = u * np.where(gr > .5, 1., .36)[:, None] # la misura vale per faccia intera: niente triangoli stirati al confine
        else: u = u * .24
        n.data.foreach_set('uv', u.ravel()); m = bpy.data.materials.new('b'); m.use_nodes = True; N = m.node_tree; N.nodes.clear(); a = N.nodes.new('ShaderNodeUVMap'); a.uv_map = 'UVMap'; t = N.nodes.new('ShaderNodeTexImage'); t.image = im; e = N.nodes.new('ShaderNodeEmission'); u_ = N.nodes.new('ShaderNodeOutputMaterial'); N.links.new(a.outputs[0], t.inputs[0]); N.links.new(t.outputs[0], e.inputs[0]); N.links.new(e.outputs[0], u_.inputs[0]); d = N.nodes.new('ShaderNodeTexImage'); d.name = 'dest'; o.data.materials.clear(); o.data.materials.append(m)
    nocc = len(oc.data.polygons); T = unisci('pelle', [pelle, oc]); LA = 2048; im = bpy.data.images.new(os.path.basename(out), LA, LA)
    for m in T.data.materials: d = m.node_tree.nodes['dest']; d.image = im; m.node_tree.nodes.active = d
    T.data.uv_layers.active = T.data.uv_layers['A']; solo(T); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=False, scale=True, margin=.004); bpy.ops.object.mode_set(mode='OBJECT'); sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.render.bake.margin = 6; bpy.ops.object.bake(type='EMIT')
    # occhi: l'ombra delle palpebre (occlusione vicina) entra nel colore
    ao = bpy.data.images.new('ao', LA, LA); w = sc.world or bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .011; sc.cycles.samples = 48
    for m in T.data.materials: m.node_tree.nodes['dest'].image = ao
    bpy.ops.object.bake(type='AO'); a, o_ = pixel(im), pixel(ao)[..., 0]; u = np.empty(len(T.data.loops) * 2); T.data.uv_layers['A'].data.foreach_get('uv', u); u = u.reshape(-1, 2); po = T.data.polygons[-nocc:]; Tq, Uq = PV.triangola([list(range(len(q.vertices))) for q in po], [[u[i] for i in q.loop_indices] for q in po]); _, mo = PV.stendi(np.zeros_like(Tq), Uq, np.ones((1, 1)), LA); a[mo, :3] *= (np.array([.42, .30, .27]) ** (1 / 2.2) + (1 - np.array([.42, .30, .27]) ** (1 / 2.2)) * np.clip(o_[mo] * 1.12, 0, 1)[:, None]); im.pixels.foreach_set(a.ravel()); print('  atlante: volto', LA, 'occhi px', int(mo.sum()))
    T.data.uv_layers.remove(T.data.uv_layers['UVMap']); im.filepath_raw = out; im.file_format = 'WEBP'; im.save(quality=90); T['atl'] = im.name; return T
def anteprima(nome, fig, vicini, nascosti, testa, PE, ip, ic, occhi, k):
    for o in nascosti: o.hide_render = True
    for o in vicini:
        m = bpy.data.materials.new('p'); m.use_nodes = True; N = m.node_tree; b = next(n for n in N.nodes if n.type == 'BSDF_PRINCIPLED'); a = N.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; mx = N.nodes.new('ShaderNodeVectorMath'); mx.operation = 'MULTIPLY'; N.links.new(a.outputs['Color'], mx.inputs[0]); mx.inputs[1].default_value = {'tunica_v': (.55, .45, .33) if not fig.get('fascia') else (.8, .77, .7), 'mantello_v': (.28, .16, .11) if fig['s'] == 'm' else (.35, .37, .42)}.get(o.name, (1, 1, 1)); N.links.new(mx.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .9
        if o in (testa, PE): t = N.nodes.new('ShaderNodeTexImage'); t.image = ip if o is testa else ic; N.links.new(t.outputs['Color'], mx.inputs[1])
        if o is testa: b.inputs['Subsurface Weight'].default_value = .22; b.inputs['Subsurface Scale'].default_value = 1; b.inputs['Subsurface Radius'].default_value = (.010, .0035, .0018); mr = N.nodes.new('ShaderNodeMath'); mr.operation = 'MULTIPLY_ADD'; mr.inputs[1].default_value = .42; mr.inputs[2].default_value = .08; N.links.new(a.outputs['Alpha'], mr.inputs[0]); N.links.new(mr.outputs[0], b.inputs['Roughness'])
        if o is PE: N.links.new(t.outputs['Alpha'], b.inputs['Alpha']); b.inputs['Roughness'].default_value = .72; b.inputs['Specular IOR Level'].default_value = .25
        o.data.materials.clear(); o.data.materials.append(m)
    sc.render.engine = 'CYCLES'; sc.cycles.transparent_max_bounces = 96; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.45, .52, .62, 1); so = bpy.data.lights.new('s', 'SUN'); so.energy = 3.4; so.angle = .02; so.color = (1, .93, .84); ls = bpy.data.objects.new('s', so); ls.rotation_euler = (.85, .1, -.65); sc.collection.objects.link(ls); ca = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(ca); sc.camera = ca
    for tag, mira, dist, dx, lente, rx, ry in (('corpo', V((0, 0, .84 * k)), 3.6 * max(k, .75), .45, 50, 420, 800), ('primo', V(occhi) + V((0, .06, -.03)), 1.15, .30, 120, 540, 600)):
        if SV and tag == 'corpo': continue
        ca.location = mira + V((dx * dist, -dist, .05 * dist)); ca.rotation_euler = (mira - ca.location).to_track_quat('-Z', 'Y').to_euler(); ca.data.lens = lente; sc.render.resolution_x = rx; sc.render.resolution_y = ry; sc.render.filepath = os.path.join(os.environ['FOTO'], f'{nome}_{tag}.png'); bpy.ops.render.render(write_still=True)
os.makedirs(OUT, exist_ok=True); CIO = os.path.join(OUT, 'ciocche.png')
if not os.path.exists(CIO): atlante(CIO)
for n in NOMI:
    try: fai(n)
    except Exception: import traceback; traceback.print_exc(); print('ERRORE', n)
