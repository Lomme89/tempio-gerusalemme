"""Piante di Giudea. Metri, z in alto, base a z 0. Tre gradi: _n vicino, _m medio, _f sagoma lontana. Materie: corteccia, foglie (colori nei vertici).
blender -b --factory-startup --python piante.py -- <uscita> <anteprima.png|-> [nomi]"""
import bpy, os, sys, math, numpy as np
QUI = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(QUI, 'arredi.py'), encoding='utf8').read().split('# ---- vasi')[0])
OUT, ANT = A[0], None if A[1] == '-' else A[1]
def casuale(): return V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
class Pianta:
    def __init__(s, g): s.g = g; s.v = []; s.f = []; s.c = []; s.n = []; s.leg = Cosa(); s.sag = []
    def foglia(s, p, d, su, L, W, col, nor, piega=.25, punte=0):
        """Foglia a sei vertici (o lobata) lungo d; nor = normale della chioma in quel punto."""
        d = d.normalized(); t = d.cross(su); t = t.normalized() if t.length > 1e-4 else V((1, 0, 0)); u = t.cross(d); k = len(s.v)
        if punte: # foglia lobata: vite e fico
            q = [p]; m = punte * 2 + 1
            for i in range(m): a = math.pi * (.08 + .84 * i / (m - 1)) - math.pi / 2; r = (1. if i % 2 == 0 else .58) * (.62 + .38 * math.cos(a)); q.append(p + (d * (.25 + math.cos(a) * r * .75) + t * math.sin(a) * r * .72 * W / L * 1.3 - u * piega * .25 * abs(math.sin(a))) * L)
            s.v += q; s.f += [(k, k + i, k + i + 1) for i in range(1, m)]; n = len(q)
        elif s.g == 'n': s.v += [p, p + d * L * .35 + t * W + u * piega * W, p + d * L * .72 + t * W * .75 + u * piega * W * .6, p + d * L - u * L * .06, p + d * L * .72 - t * W * .75 + u * piega * W * .6, p + d * L * .35 - t * W + u * piega * W]; s.f += [(k, k + 1, k + 2, k + 3), (k, k + 3, k + 4, k + 5)]; n = 6
        else: s.v += [p, p + d * L * .5 + t * W, p + d * L, p + d * L * .5 - t * W]; s.f += [(k, k + 1, k + 2, k + 3)]; n = 4
        s.c += [col] * n; s.n += [(nor + u * .35).normalized()] * n
    def legno(s, pts, rad, n, nodi=.2): s.leg.tubo('corteccia', pts, rad, n if s.g == 'n' else max(4, n // 2), (1, 1, 1), None, nodi)
    def sagoma(s, c, r, col, liv=2, ruv=.3):
        """Massa di fogliame per le distanze lunghe."""
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=liv, radius=1); k = len(s.v)
        for q in bm.verts: d = q.co.normalized(); m = 1 + ruv * 2.6 * rum(d * 1.9, 1, k * .01 + 1) + ruv * 1.7 * rum(d * 5, 1, 4); p = V((c[0] + d.x * r[0] * m, c[1] + d.y * r[1] * m, c[2] + d.z * r[2] * m)); s.v.append(p); b = (.50 + .50 * (d.z * .5 + .5)) * (.62 + 1.1 * abs(rum(d * 6, 1, 7))); s.c.append(tuple(x * b for x in col)); s.n.append((d + V((0, 0, .25))).normalized())
        s.f += [tuple(q.index + k for q in w.verts) for w in bm.faces]; bm.free()
def tinta(a, b, buio=1.): t = rnd.random(); k = u_(.78, 1.18) * buio; return tuple(max(0, x * k) for x in misto(a, b, t))
def chioma(s, centri, n, L, W, a, b, cen, sch=.85, dritto=.3, fiore=None, nf=.0, guscio=.62):
    """Foglie a ciuffi: rametti che escono dalla massa, più scuri verso l'interno."""
    for c, R in centri:
        c = V(c); per = 7 if s.g == 'n' else 1
        for i in range(max(1, n // per)):
            d = casuale(); d.z = d.z * sch + .12; q = c + V((d.x, d.y, d.z)) * R * (guscio + (1.04 - guscio) * rnd.random() ** .6); nor = ((q - c) / R * .7 + (q - V(cen)).normalized() * .6 + V((0, 0, .25))).normalized(); prof = min(1, (q - c).length / R); buio = .42 + .58 * prof ** 1.5; buio *= .74 + .26 * max(0, min(1, nor.z * .5 + .6))
            asse = (d + casuale() * .7 + V((0, 0, dritto))).normalized(); lung = L * per * .28
            for j in range(per):
                e = (asse * .55 + casuale() * .75).normalized(); fio = fiore and rnd.random() < nf; s.foglia(q + asse * lung * (j / per - .4), e, nor, L * u_(.75, 1.2) * (.6 if fio else 1), W * (2.2 if fio else 1), tinta(*fiore) if fio else tinta(a, b, buio), nor)
def rami(s, base, h, r, tronchi, apertura, liv, inclin=.0, storto=.25, lun=1.0):
    """Tronco e rami; restituisce le punte."""
    pun = []
    def ram(p, d, r, L, k):
        q, rr = [tuple(p)], [r]
        for i in range(4): d = (d + casuale() * storto * .6 + V((0, 0, .08))).normalized(); p = p + d * L / 4; q.append(tuple(p)); rr.append(r * (1 - .11 * (i + 1)))
        if s.g != 'f' and (k < 2 or s.g == 'n'): s.legno(catena(q, 2) if s.g == 'n' else q[::2], np.interp(np.linspace(0, 4, len(catena(q, 2)) if s.g == 'n' else 3), range(5), rr).tolist(), 9 - 2 * k, .35 if k == 0 else .15)
        if k == liv: pun.append(V(p)); return
        m = 3 if k else 4
        for i in range(m): a = TAU * (i + u_(0, .6)) / m; ram(p, (d * .55 + V((math.cos(a), math.sin(a), u_(.25, .7))) * apertura).normalized(), r * .56, L * u_(.62, .8) * lun, k + 1)
    for i in range(tronchi): a = TAU * i / tronchi + u_(0, 1); k = V((math.cos(a), math.sin(a), 0)) * (.0 if tronchi == 1 else r * 1.1); ram(V(base) + k + V((0, 0, -.25)), (V((0, 0, 1)) + k.normalized() * inclin if tronchi > 1 else V((u_(-.15, .15), u_(-.15, .15), 1))).normalized(), r, h, 0)
    return pun
def limita(p, n): p = list(p); rnd.shuffle(p); return p[:n]
ARG = ((.150, .190, .095), (.300, .335, .205)) # ulivo: verde grigio, argento sotto
def ulivo(s, sm, tr, hh):
    p = rami(s, (0, 0, 0), hh, .24 if tr == 1 else .17, tr, .95, 2, .45, .5); 
    cen = sum(p, V()) / len(p); p = limita(p, 17); basse = [V((cen.x + (q.x - cen.x) * 1.08, cen.y + (q.y - cen.y) * 1.08, max(1.25, q.z - u_(.7, 1.1)))) for q in p[::2]]
    k = [(tuple(q + (q - cen) * .06), u_(.78, 1.02)) for q in p] + [(tuple(q), u_(.6, .8)) for q in basse] + [(tuple(cen + V((u_(-.6, .6), u_(-.6, .6), u_(-.1, .6)))), 1.05) for _ in range(3)]
    if s.g == 'f': R = max((q - cen).length for q in p) + .55; s.sagoma(tuple(cen - V((0, 0, .25))), (R, R * .95, R * .74), (.205, .240, .135)); s.leg.tubo('corteccia', [(0, 0, -.2), (0, 0, cen.z)], [.22, .14], 4); return
    chioma(s, k, {'n': 154, 'm': 22}[s.g], *{'n': (.135, .021), 'm': (.44, .125)}[s.g], *ARG, tuple(cen))
def ulivo_a(s): ulivo(s, 0, 1, 1.25)
def ulivo_b(s): ulivo(s, 1, 2, 1.45)
def ulivo_c(s): ulivo(s, 2, 3, 1.1)
def quercia(s): # quercia o terebinto: larga, scura, isolata (Gsè 24:26)
    p = rami(s, (0, 0, 0), 1.9, .34, 1, 1.0, 2, 0, .35, 1.1); cen = sum(p, V()) / len(p); a, b = (.060, .105, .032), (.135, .185, .062)
    if s.g == 'f': R = max((q - cen).length for q in p) + .7; s.sagoma(tuple(cen), (R, R, R * .74), (.10, .145, .050)); s.leg.tubo('corteccia', [(0, 0, -.2), (0, 0, cen.z)], [.32, .2], 4); return
    chioma(s, [(tuple(q + (q - cen) * .08 - V((0, 0, .1))), u_(1.15, 1.5)) for q in limita(p, 22)] + [(tuple(cen + casuale() * .9), 1.5) for _ in range(4)], {'n': 205, 'm': 24}[s.g], *{'n': (.155, .046), 'm': (.55, .20)}[s.g], a, b, tuple(cen))
def cipresso(s): # colonna fitta
    H = 9.5; a, b = (.040, .082, .034), (.095, .140, .056); r = lambda z: 1.02 * math.sin(math.pi * min(1, (z / H) ** .62 * .96 + .04)) ** .8 * (1 - .15 * z / H)
    s.legno([(0, 0, -.3), (.02, 0, 1.2), (0, .02, H * .9)], [.20, .15, .02], 8)
    if s.g == 'f':
        n = 7; k = len(s.v); an = 8
        for i in range(an + 1):
            for j in range(n): z = .5 + (H - .5) * i / an; q = TAU * j / n; R = r(z) * (1 + .22 * rum((j, i, 3), .9)) * (0 if i == an else 1); s.v.append(V((R * math.cos(q), R * math.sin(q), z))); m = .7 + .5 * abs(rum((j * 3, i * 3, 1), .9)); s.c.append((.068 * m, .110 * m, .045 * m)); s.n.append(V((math.cos(q), math.sin(q), .3)).normalized())
        s.f += [(k + i * n + j, k + i * n + (j + 1) % n, k + (i + 1) * n + (j + 1) % n, k + (i + 1) * n + j) for i in range(an) for j in range(n)]; return
    N, L, W = {'n': (5200, .21, .038), 'm': (640, .70, .155)}[s.g]
    for i in range(N): z = .45 + (H - .5) * rnd.random() ** 1.12; q = u_(0, TAU); g = .55 + .5 * rnd.random() ** .5; R = r(z) * g * (1 + .16 * math.sin(q * 3 + z * 2.1)); nor = V((math.cos(q), math.sin(q), .28)).normalized(); s.foglia(V((R * math.cos(q), R * math.sin(q), z)), nor * .32 + V((0, 0, 1)) + casuale() * .22, nor, L * u_(.7, 1.2), W, tinta(a, b, .38 + .62 * g ** 2), nor)
def palma(s): # da dattero (Ne 8:15; De 34:3)
    H = 7.6; cur = catena([(0, 0, -.3), (.10, .05, 2.4), (.05, .16, 5), (.22, .20, H)], 6 if s.g == 'n' else 2); m = len(cur)
    s.legno(cur, [.27 - .07 * i / m + (.022 * (i % 2) if s.g == 'n' else 0) + (.05 if i > m - 3 else 0) for i in range(m)], 12, .12); c = V(cur[-1])
    if s.g == 'n':
        for i in range(150): z = .4 + (H - .6) * i / 150; q = i * 2.399; p = V(cur[min(m - 1, int((z + .3) / (H + .3) * (m - 1)))]); p = V((p.x + .235 * math.cos(q), p.y + .235 * math.sin(q), z)); s.leg.sasso('corteccia', tuple(p), (.15, .07, .16), i, 0, .1, 0, (.85, .78, .68), None, q + 1.57)
    nf, nl = {'n': (34, 30), 'm': (24, 13), 'f': (18, 1)}[s.g]
    for i in range(nf):
        q = i * 2.39996; e = 1.25 - 1.75 * (i / nf) ** .9; L = u_(2.7, 3.3); d = V((math.cos(q), math.sin(q), 0)); asse = [c + d * (L * t * math.cos(e * (1 - t * .35)) * .95) + V((0, 0, L * t * math.sin(e) - 1.55 * t * t * (.6 + .5 * math.cos(e)))) for t in np.linspace(0, 1, 9)]; vec = i / nf; ca, cb = ((.16, .205, .075), (.255, .29, .125)) if vec < .82 else ((.33, .27, .14), (.42, .35, .2))
        if s.g == 'n': s.leg.tubo('corteccia', [tuple(x) for x in asse[:8]], [.028 - .003 * k for k in range(8)], 4, (1.1, 1.2, .7))
        if s.g == 'f':
            for w in (-1, 1): k = len(s.v); t = d.cross(V((0, 0, 1))) * w; s.v += [asse[0], asse[4], asse[8], asse[4] + t * .95 - V((0, 0, .30))]; s.f += [(k, k + 1, k + 3), (k + 1, k + 2, k + 3)]; s.c += [tuple(x * .8 for x in ca)] * 4; s.n += [(d * .4 + V((0, 0, 1))).normalized()] * 4
            continue
        for j in range(nl):
            t = .13 + .86 * (j + .5) / nl; f = t * 8; k = min(7, int(f)); p = asse[k].lerp(asse[k + 1], f - k); dd = (asse[k + 1] - asse[k]).normalized(); l = .62 * math.sin(math.pi * min(1, t * .85 + .16)) + .10
            for w in (-1, 1): t_ = dd.cross(V((0, 0, 1))).normalized() * w; s.foglia(p, t_ * .85 + dd * .62 + V((0, 0, .28 - .35 * t)), V((0, 0, 1)), l * u_(.9, 1.08), .019 if s.g == 'n' else .19, tinta(ca, cb, .7 + .3 * t), (d * .35 + V((0, 0, 1))).normalized())
    if s.g == 'n':
        for i in range(5): q = i * 1.3; p = c + V((math.cos(q) * .55, math.sin(q) * .55, -.55)); s.leg.ramo(tuple(c), tuple(p), .02, .05, 4); [s.leg.palla('corteccia', p + V((u_(-.13, .13), u_(-.13, .13), u_(-.5, .0))), .022, (.8, .38, .16), 4) for _ in range(34)]
def cespo(s, R, H, n, L, W, a, b, fiore=None, nf=0., gambi=6):
    if s.g == 'f': s.sagoma((0, 0, H * .42), (R, R, H * .58), tuple((x + y) * .5 * .95 for x, y in zip(a, b)) if not fiore or nf < .2 else tuple(x * .55 + y * .45 for x, y in zip(b, fiore[0])), 1); return
    if s.g == 'n':
        for i in range(gambi): q = u_(0, TAU); s.legno([(0, 0, -.05), (R * .3 * math.cos(q), R * .3 * math.sin(q), H * .35), (R * .65 * math.cos(q), R * .65 * math.sin(q), H * .75)], [.022, .015, .006], 5)
    cc = [((0, 0, H * .5), min(R, H * .5) * 1.0)] + [((R * .52 * math.cos(q), R * .52 * math.sin(q), H * u_(.32, .5)), R * u_(.48, .62)) for q in [TAU * i / 6 + u_(0, .5) for i in range(6)]]; n = int(n * .8); k = {'n': n, 'm': max(5, n // 9)}[s.g]
    chioma(s, cc, k, L * 1.45 if s.g == 'n' else L * 4.6, W * 1.9 if s.g == 'n' else W * 9, a, b, (0, 0, H * .2), .9, .5, fiore, nf); s.v = [V((p.x, p.y, max(p.z, .01))) for p in s.v]
def mirto(s): cespo(s, .85, 1.5, 300, .055, .012, (.062, .110, .036), (.135, .195, .070), ((.75, .72, .62), (.85, .82, .72)), .025)
def lentisco(s): cespo(s, 1.15, 1.25, 260, .06, .014, (.085, .120, .040), (.190, .215, .082))
def ginestra(s): cespo(s, .8, 1.15, 320, .06, .0055, (.110, .150, .042), (.205, .240, .080), ((.72, .52, .03), (.80, .62, .06)), .30)
def salvia(s): cespo(s, .42, .5, 170, .05, .009, (.185, .205, .130), (.310, .320, .225), ((.35, .25, .42), (.45, .33, .52)), .06, 4) # aromatiche grigie, issopo
def melograno(s):
    p = rami(s, (0, 0, 0), .85, .075, 3, .85, 1, .4, .3); cen = sum(p, V()) / len(p); a, b = (.085, .160, .035), (.195, .270, .070)
    if s.g == 'f': s.sagoma(tuple(cen + V((0, 0, .1))), (1.2, 1.2, 1.05), (.13, .20, .05), 1); return
    chioma(s, [(tuple(q), u_(.55, .72)) for q in limita(p, 12)] + [(tuple(cen), .85)], {'n': 240, 'm': 26}[s.g], *{'n': (.085, .021), 'm': (.30, .10)}[s.g], a, b, tuple(cen), .9, .2, ((.62, .07, .025), (.72, .12, .03)), .02)
    if s.g == 'n': [s.leg.palla('corteccia', tuple(q + casuale() * .5 - V((0, 0, .15))), .042, (1.2, .30, .16), 7, picciolo=.4) for q in p[:9]]
def mandorlo(s): # in fiore d'inverno (Ec 12:5; Nu 17:8)
    p = rami(s, (0, 0, 0), 1.15, .13, 1, .95, 2, 0, .4, .95); cen = sum(p, V()) / len(p); a, b = (.13, .19, .05), (.24, .30, .10); fi = ((.78, .62, .62), (.88, .80, .78))
    if s.g == 'f': R = max((q - cen).length for q in p) + .35; s.sagoma(tuple(cen), (R, R, R * .8), (.42, .40, .33)); return
    chioma(s, [(tuple(q), u_(.6, .8)) for q in limita(p, 22)], {'n': 170, 'm': 18}[s.g], *{'n': (.075, .024), 'm': (.28, .10)}[s.g], a, b, tuple(cen), .85, .2, fi, .55)
VITE = ((.105, .185, .040), (.225, .310, .085))
def pergola(s): # pergolato di vite davanti alle case (1Re 4:25; Mic 4:4)
    X, Y, H = 1.7, 1.15, 2.3
    if s.g != 'f':
        for x in (-X, X): [s.legno([(x, y, -.6), (x + u_(-.04, .04), y, H)], [.055, .045], 6) for y in (-Y, Y)]
        for y in (-Y, Y): s.legno([(-X - .2, y, H), (X + .2, y, H + .03)], [.045, .04], 6)
        for i in range(6): x = -X + i * X * .4; s.legno([(x, -Y - .2, H + .06), (x + u_(-.1, .1), Y + .2, H + .06)], [.025, .02], 5)
        s.legno(catena([(X - .1, Y, -.1), (X + .05, Y - .1, .8), (X - .1, Y - .05, 1.7), (X - .4, Y - .4, H + .1), (0, .1, H + .15), (-X + .3, -.3, H + .12)], 3), [.055 - .0026 * i for i in range(16)], 7, .4)
    n = {'n': 900, 'm': 240, 'f': 60}[s.g]
    for i in range(n):
        x, y = u_(-X - .3, X + .35), u_(-Y - .35, Y + .3); pen = rnd.random() < .22; z = H + .13 + .14 * rum((x, y, 0), 1.3) + u_(-.05, .10); 
        if pen: x = u_(-X - .2, X + .2); y = -Y - .3 if rnd.random() < .6 else Y + .28; z -= u_(0, .55)
        nor = V((u_(-.3, .3), u_(-.3, .3) - (.6 if pen and y < 0 else 0), 1)).normalized(); d = V((math.cos(i * 2.4), math.sin(i * 2.4), u_(-.45, .1))); L = {'n': .15, 'm': .30, 'f': .7}[s.g] * u_(.8, 1.2); s.foglia(V((x, y, z)), d, V((0, 0, 1)), L, L, tinta(*VITE, u_(.7, 1.05)), nor, .35, 3 if s.g == 'n' else 0) if s.g == 'n' else s.foglia(V((x, y, z)), d, V((0, 0, 1)), L, L * .42, tinta(*VITE, .9), nor)
    if s.g == 'n':
        for i in range(9): c = V((u_(-X, X), u_(-Y, Y), H - .08)); [s.leg.palla('corteccia', c + V((u_(-.04, .04), u_(-.04, .04), -.17 * j / 20)), .013, (.35, .10, .30), 5) for j in range(20)]
def fico_g(s): # fico (sostituisce quello dagli elementi quadrati)
    p = rami(s, (0, 0, 0), .8, .14, 3, 1., 1, .7, .3, 1.1); cen = sum(p, V()) / len(p) + V((0, 0, .1)); a, b = (.085, .150, .040), (.185, .260, .080)
    if s.g == 'f': s.sagoma(tuple(cen), (1.75, 1.75, 1.15), (.125, .19, .055)); return
    for c, R in [(q, u_(.62, .85)) for q in p] + [(cen + V((0, 0, .35)), 1.0)]:
        for i in range({'n': 100, 'm': 24}[s.g]): d = casuale(); d.z = d.z * .75 + .2; q = c + d * R * (.6 + .45 * rnd.random()); nor = (d + V((0, 0, .5))).normalized(); L = (.24 if s.g == 'n' else .42) * u_(.75, 1.2); s.foglia(q, d * .7 + casuale() * .6 - V((0, 0, .35)), nor, L, L if s.g == 'n' else L * .42, tinta(a, b, .5 + .5 * min(1, (q - c).length / R)), nor, .3, 3 if s.g == 'n' else 0)
def orto(s): # aiuola 2 x 1 m: file di ortaggi, porri e cipolle (1Re 21:2)
    for r in range(4):
        y = -.45 + r * .3; alto = r % 2
        for i in range({'n': 9, 'm': 7, 'f': 4}[s.g]):
            c = V((-.95 + i * 1.9 / ({'n': 8, 'm': 6, 'f': 3}[s.g]) + u_(-.03, .03), y + u_(-.03, .03), 0))
            for j in range({'n': 11, 'm': 5, 'f': 3}[s.g]): q = j * 2.4; d = V((math.cos(q) * (.25 if alto else .8), math.sin(q) * (.25 if alto else .8), 1 if alto else u_(.4, 1.1))); L = u_(.24, .38) if alto else u_(.13, .22); s.foglia(c, d, V((math.cos(q), math.sin(q), .5)), L * (1 if s.g == 'n' else 1.35), .011 if alto and s.g == 'n' else L * .24, tinta((.10, .19, .055), (.21, .31, .10), .9), (d + V((0, 0, .6))).normalized())
def canne(s): # canne lungo l'acqua
    for i in range({'n': 46, 'm': 24, 'f': 10}[s.g]):
        a, r = u_(0, TAU), .75 * math.sqrt(rnd.random()); p = V((r * math.cos(a), r * math.sin(a), 0)); h = u_(1.5, 2.7); inc = V((u_(-.14, .14), u_(-.14, .14), 1)).normalized(); s.foglia(p, inc, V((math.cos(a), math.sin(a), 0)), h, .012 if s.g == 'n' else .03, tinta((.16, .20, .07), (.32, .33, .14)), (inc * .4 + V((math.cos(a), math.sin(a), .3))).normalized())
        for j in range({'n': 7, 'm': 3, 'f': 2}[s.g]): q = u_(0, TAU); s.foglia(p + inc * h * u_(.2, .9), V((math.cos(q), math.sin(q), u_(.2, 1.1))), V((0, 0, 1)), u_(.35, .6), .016 if s.g == 'n' else .04, tinta((.13, .19, .055), (.27, .32, .11)), V((math.cos(q) * .5, math.sin(q) * .5, 1)).normalized())
def cappero(s): # ciuffo che pende dai giunti dei muri; la parete è a y 0, sporge verso -y (Ec 12:5; issopo sul muro, 1Re 4:33)
    for i in range({'n': 26, 'm': 14, 'f': 7}[s.g]):
        x = u_(-.12, .12); L = u_(.35, .95); a = u_(-.9, .9); pts = [V((x + math.sin(a) * L * t * .75, -.05 - .30 * math.sin(math.pi * min(1, t * .8)) , .05 + .10 * math.sin(math.pi * t) - L * t * t * .85)) for t in np.linspace(0, 1, 6)]
        if s.g == 'n': s.leg.tubo('corteccia', [tuple(p) for p in pts], .004, 3, (1, 1, .7))
        for j in range({'n': 15, 'm': 5, 'f': 3}[s.g]): f = 5 * (j + .5) / {'n': 15, 'm': 5, 'f': 3}[s.g]; k = min(4, int(f)); p = pts[k].lerp(pts[k + 1], f - k); nor = V((u_(-.3, .3), -1, .5)).normalized(); s.foglia(p, casuale() + V((0, -.4, -.1)), nor, (.045 if s.g == 'n' else .15) * u_(.8, 1.2), .017 if s.g == 'n' else .055, tinta((.13, .20, .075), (.25, .32, .14)), nor)
TUTTE = [ulivo_a, ulivo_b, ulivo_c, quercia, cipresso, palma, mirto, lentisco, ginestra, salvia, melograno, mandorlo, pergola, fico_g, orto, canne, cappero]
def materia(m):
    mt = bpy.data.materials.get(m)
    if mt: return mt
    mt = bpy.data.materials.new(m); mt.use_nodes = True; t = mt.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .8; c = t.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'Color'; t.links.new(c.outputs[0], b.inputs['Base Color']); return mt
def maglia(nome, v, f, col, nor, uv=None):
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(p) for p in v], [], f); me.update(); me.shade_smooth()
    if uv is not None: ul = me.uv_layers.new(name='UVMap'); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); ul.data.foreach_set('uv', (np.array(uv, float) / .5)[vi].astype(np.float32).ravel())
    if nor: me.normals_split_custom_set_from_vertices([tuple(n) for n in nor])
    me.attributes.new('Color', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[np.clip(np.array(col, float), 0, 1), np.ones(len(v))].astype(np.float32).ravel()); me.color_attributes.active_color_name = 'Color'; me.materials.append(materia(nome.rsplit('_', 1)[0])); o = bpy.data.objects.new(nome, me); bpy.context.collection.objects.link(o); return o
bpy.ops.wm.read_factory_settings(use_empty=True); os.makedirs(OUT, exist_ok=True)
for k, fn in enumerate([f for f in TUTTE if len(A) < 3 or f.__name__ in A[2:]]):
    ris = []; tri = []
    for g in 'nmf':
        rnd.seed(fn.__name__); s = Pianta(g); fn(s); oo = [maglia('foglie_' + g, s.v, s.f, s.c, s.n)] if s.v else []
        if 'corteccia' in s.leg.p: v, f, uv, c = s.leg.p['corteccia']; oo.append(maglia('corteccia_' + g, v, f, [tuple(x * (.8 if not ANT else .8 * y) for x, y in zip(q, (.42, .34, .26))) for q in c], None, uv))
        tri.append(sum(len(p.vertices) - 2 for o in oo for p in o.data.polygons)); ris += [(o, g) for o in oo]
    for x in bpy.data.objects: x.select_set(x in [o for o, _ in ris])
    bpy.context.view_layer.objects.active = ris[0][0]; bpy.ops.export_scene.gltf(filepath=f'{OUT}/{fn.__name__}.glb', use_selection=True, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='PLACEHOLDER'); print('FATTO', fn.__name__, tri, flush=True)
    for o, g in ris:
        if ANT: o.matrix_world = M.Translation(((k % 9) * 6.5 + (3 if k > 8 else 0), -(k // 9) * 9 - 'nmf'.index(g) * 200, 0)); o.name = f'{k}{o.name}'
        else: bpy.data.objects.remove(o)
if ANT:
    sc = bpy.context.scene; me = bpy.data.meshes.new('t'); me.from_pydata([(-90, -550, 0), (140, -550, 0), (140, 80, 0), (-90, 80, 0)], [], [(0, 1, 2, 3)]); t = bpy.data.objects.new('t', me); sc.collection.objects.link(t); g = bpy.data.materials.new('g'); g.use_nodes = True; next(n for n in g.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (.30, .27, .15, 1); me.materials.append(g)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.5, .66, .92, 1); bg.inputs[1].default_value = 1; l = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); l.data.energy = 6; l.rotation_euler = (.8, .1, -.7); sc.collection.objects.link(l)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.lens = 34; sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.use_denoising = True
    try: q = bpy.context.preferences.addons['cycles'].preferences; q.compute_device_type = 'OPTIX'; q.get_devices(); [setattr(d, 'use', True) for d in q.devices]; sc.cycles.device = 'GPU'
    except Exception as e: print(e)
    sc.render.resolution_x, sc.render.resolution_y = 1700, 620; sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = .3
    for i, g in enumerate('nm'): c.location = (27, -46 - 200 * i, 13); c.rotation_euler = ((V((27, -4 - 200 * i, 2.6)) - c.location).to_track_quat('-Z', 'Y')).to_euler(); sc.render.filepath = ANT.replace('.png', f'_{g}.png'); bpy.ops.render.render(write_still=True)
