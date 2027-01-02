"""Piante di Giudea. Metri, z in alto, base a z 0. Tre gradi: _n vicino, _m medio, _f sagoma lontana. Materie: corteccia, rami (rametti ritagliati da foglio_foglie.py), foglie (lame singole, colori nei vertici).
Da vicino molti rametti piccoli, a media distanza meno e più grandi: la superficie coperta resta quella (Cook e altri, SIGGRAPH 2007).
blender -b --factory-startup --python piante.py -- <uscita> <anteprima.png|-> [nomi]"""
import bpy, os, sys, math, numpy as np
QUI = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(QUI, 'arredi.py'), encoding='utf8').read().split('# ---- vasi')[0])
OUT, ANT = A[0], None if A[1] == '-' else A[1]
def casuale(): return V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
class Pianta:
    def __init__(s, g): s.g = g; s.v = []; s.f = []; s.c = []; s.n = []; s.leg = Cosa(); s.R = ([], [], [], [], [])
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
    def rametto(s, p, d, nor, T, riq, luce, larg=.47, piega=.16):
        """Ritaglio a sei vertici di un riquadro del foglio; d: dal gambo alla cima; luce: quanta ne riceve (le interne sono scure)."""
        v, f, c, n, uv = s.R; d = d.normalized(); t = d.cross(casuale()).normalized(); u = t.cross(d); u = -u if u.dot(nor) < 0 else u; k = len(v); r, q = divmod(riq, 4); h = tuple(luce * x for x in (u_(.92, 1.10), u_(.96, 1.04), u_(.86, 1.10)))
        for y, w, b, l in ((0, .13, 0, .72), (.5, larg, piega, 1.), (1., larg * .72, 0, 1.12)):
            for g in (-1, 1): v.append(p + d * T * y + t * T * w * g + u * T * (b - (abs(g) * .10 if y else 0))); c.append(tuple(min(1, x * l) for x in h)); n.append((nor + u * .22 + t * g * .18).normalized()); uv.append(((q + .5 + w * g) / 4, 1 - (r + 1 - y * .992 - .004) / 4))
        f += [(k, k + 1, k + 3, k + 2), (k + 2, k + 3, k + 5, k + 4)]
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
def frasca(s, centri, per, T, riq, cen, sch=.85, dritto=.3, guscio=.45, cuore=0., larg=.47, pende=0.):
    """Rametti attorno a ogni centro: per = quanti da vicino; cuore: massa scura al centro, per le specie fitte."""
    k, m = {'n': (1, 1), 'm': (.40, 1.48)}[s.g]; riq = riq if isinstance(riq, (list, tuple)) else [riq]; cen = V(cen); W = max((V(c) - cen).length + R for c, R in centri)
    for c, R in centri:
        c = V(c)
        if cuore: # interno fitto: pochi rametti scuri al centro, che chiudono la vista senza far spuntare un solido
            for _ in range(max(2, round(per * k * cuore * .45))): d = casuale(); s.rametto(c + d * R * .18 - d * T * .5, d, d, T * m * 1.15, riq[0], .22, larg)
        for i in range(max(2, round(per * k * (R / .9) ** 2))):
            d = casuale(); d.z = d.z * sch + .10; q = c + d * R * (guscio + (.98 - guscio) * rnd.random() ** .5); fuori = (q - cen).normalized(); nor = ((q - c) / R * .55 + fuori * .75 + V((0, 0, .22))).normalized(); prof = min(1, (q - cen).length / W * 1.12); L = T * m * u_(.78, 1.18)
            ass = (d * .8 + fuori * .5 + casuale() * .55 + V((0, 0, dritto - pende))).normalized(); luce = (.34 + .58 * prof ** 1.3) * (.80 + .20 * max(0, min(1, nor.z * .6 + .5))) * u_(.88, 1.10); s.rametto(q - ass * L * .5, ass, nor, L, rnd.choice(riq), luce, larg)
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
    cen = sum(p, V()) / len(p); p = limita(p, 17); basse = [V((cen.x + (q.x - cen.x) * 1.08, cen.y + (q.y - cen.y) * 1.08, max(1.95, q.z - u_(.5, .9)))) for q in p[::3]]
    k = [(tuple(q + (q - cen) * .06), u_(.78, 1.02)) for q in p] + [(tuple(q), u_(.6, .8)) for q in basse] + [(tuple(cen + V((u_(-.6, .6), u_(-.6, .6), u_(-.1, .6)))), 1.05) for _ in range(3)]
    if s.g == 'f': R = max((q - cen).length for q in p) + .55; s.sagoma(tuple(cen - V((0, 0, .25))), (R, R * .95, R * .74), (.205, .240, .135)); s.leg.tubo('corteccia', [(0, 0, -.2), (0, 0, cen.z)], [.22, .14], 4); return
    frasca(s, [(c, R * 1.10) for c, R in k], 42, .50, [0, 1], cen, .85, .18, pende=.22)
def ulivo_a(s): ulivo(s, 0, 1, 1.55)
def ulivo_b(s): ulivo(s, 1, 2, 1.65)
def ulivo_c(s): ulivo(s, 2, 2, 1.45)
def quercia(s): # quercia o terebinto: larga, scura, isolata (Gsè 24:26)
    p = rami(s, (0, 0, 0), 1.35, .34, 1, 1.05, 2, 0, .35, 1.15); cen = sum(p, V()) / len(p); a, b = (.060, .105, .032), (.135, .185, .062)
    if s.g == 'f': R = max((q - cen).length for q in p) + .7; s.sagoma(tuple(cen), (R, R, R * .74), (.10, .145, .050)); s.leg.tubo('corteccia', [(0, 0, -.2), (0, 0, cen.z)], [.32, .2], 4); return
    frasca(s, [(tuple(q + (q - cen) * .08 - V((0, 0, .1))), u_(1.1, 1.4)) for q in limita(p, 20)] + [((q.x * 1.02, q.y * 1.02, max(1.15, q.z - 1.1)), 1.05) for q in p[::5]] + [(tuple(cen + casuale() * .9), 1.4) for _ in range(3)], 28, .58, [2, 15], cen, cuore=.50)
def terebinto(s): # Gsè 24:26; Isa 6:13: largo, foglie composte
    p = rami(s, (0, 0, 0), 1.25, .28, 1, 1.0, 2, 0, .4, 1.2); cen = sum(p, V()) / len(p)
    if s.g == 'f': R = max((q - cen).length for q in p) + .7; s.sagoma(tuple(cen), (R, R, R * .78), (.12, .17, .05)); s.leg.tubo('corteccia', [(0, 0, -.2), (0, 0, cen.z)], [.28, .18], 4); return
    frasca(s, [(tuple(q + (q - cen) * .05), u_(.95, 1.25)) for q in limita(p, 22)] + [(tuple(cen + casuale() * .8), 1.25) for _ in range(3)], 30, .64, 3, cen, cuore=.34)
def pino(s): # pino d'Aleppo: fusto storto, rami radi e palchi di aghi chiari verso la cima
    H = 8.2; fus = catena([(0, 0, -.3), (.12, .05, 2.2), (-.10, .18, 4.6), (.16, .05, 6.6), (.10, .10, H)], 4 if s.g == 'n' else 2); m = len(fus); s.legno(fus, [.27 * (1 - .82 * i / m) for i in range(m)], 9, .2); k = []
    for i in range(15):
        t = .36 + .60 * (i + .5) / 15; b = V(fus[min(m - 1, int(t * (m - 1)))]); a = i * 2.4; L = (2.5 - 1.9 * abs(t - .50) ** 1.1 * 1.5) * u_(.8, 1.15); d = V((math.cos(a), math.sin(a), .35 + .3 * t)); e = b + d.normalized() * L; s.legno([tuple(b), tuple(b.lerp(e, .55) - V((0, 0, .10))), tuple(e)], [.075, .05, .02], 5)
        k += [(tuple(e), u_(.72, .95)), (tuple(b.lerp(e, .62) + V((0, 0, .25))), u_(.60, .80))]
    k.append(((.1, .1, H - .1), .85)); cen = V((0, 0, 5.2))
    if s.g == 'f': s.sagoma(tuple(cen), (2.5, 2.5, 2.7), (.11, .16, .05)); return
    frasca(s, k, 46, .44, 5, cen, .60, .55, .30)
def cipresso(s): # colonna fitta
    H = 9.5; a, b = (.040, .082, .034), (.095, .140, .056); r = lambda z: 1.02 * math.sin(math.pi * min(1, (z / H) ** .62 * .96 + .04)) ** .8 * (1 - .15 * z / H)
    s.legno([(0, 0, -.3), (.02, 0, 1.2), (0, .02, H * .9)], [.20, .15, .02], 8)
    if s.g == 'f':
        n = 7; k = len(s.v); an = 8
        for i in range(an + 1):
            for j in range(n): z = .5 + (H - .5) * i / an; q = TAU * j / n; R = r(z) * (1 + .22 * rum((j, i, 3), .9)) * (0 if i == an else 1); s.v.append(V((R * math.cos(q), R * math.sin(q), z))); m = .7 + .5 * abs(rum((j * 3, i * 3, 1), .9)); s.c.append((.068 * m, .110 * m, .045 * m)); s.n.append(V((math.cos(q), math.sin(q), .3)).normalized())
        s.f += [(k + i * n + j, k + i * n + (j + 1) % n, k + (i + 1) * n + (j + 1) % n, k + (i + 1) * n + j) for i in range(an) for j in range(n)]; return
    for i in range(6): z = .9 + i * 1.45; s.leg.sasso('corteccia', (0, 0, z), (r(z) * 1.25, r(z) * 1.25, 1.9), i, 1, .15, 0, (.16, .26, .12))
    N, T = {'n': (860, .62), 'm': (360, .92)}[s.g]
    for i in range(N): z = .35 + (H - .75) * ((i + rnd.random()) / N) ** 1.08; q = i * 2.39996 + u_(-.3, .3); g = .62 + .40 * rnd.random() ** .6; R = r(z) * g * (1 + .15 * math.sin(q * 3 + z * 2.1)); nor = V((math.cos(q), math.sin(q), .28)).normalized(); s.rametto(V((R * math.cos(q), R * math.sin(q), z - T * .3)), nor * .30 + V((0, 0, 1)) + casuale() * .16, nor, T * u_(.8, 1.15), 4, (.30 + .62 * (g - .3) ** 2 * 1.9) * u_(.88, 1.08), .40)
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
def cespo(s, R, H, n, T, riq, a, b, fiore=None, nf=0., gambi=6, cuore=.5):
    if s.g == 'f': s.sagoma((0, 0, H * .42), (R, R, H * .58), tuple((x + y) * .5 * .95 for x, y in zip(a, b)) if not fiore or nf < .2 else tuple(x * .55 + y * .45 for x, y in zip(b, fiore[0])), 1); return
    if s.g == 'n':
        for i in range(gambi): q = u_(0, TAU); s.legno([(0, 0, -.05), (R * .3 * math.cos(q), R * .3 * math.sin(q), H * .35), (R * .65 * math.cos(q), R * .65 * math.sin(q), H * .75)], [.022, .015, .006], 5)
    cc = [((0, 0, H * .5), min(R, H * .5) * 1.0)] + [((R * .52 * math.cos(q), R * .52 * math.sin(q), H * u_(.32, .5)), R * u_(.48, .62)) for q in [TAU * i / 6 + u_(0, .5) for i in range(6)]]
    frasca(s, cc, n / sum((r / .9) ** 2 for _, r in cc), T, riq, (0, 0, H * .15), .9, .55, .35, cuore); [setattr(p, 'z', max(p.z, .01)) for p in s.R[0]]
def mirto(s): cespo(s, .85, 1.5, 190, .40, 7, (.062, .110, .036), (.135, .195, .070))
def lentisco(s): cespo(s, 1.15, 1.25, 210, .46, 6, (.085, .120, .040), (.190, .215, .082))
def ginestra(s): cespo(s, .8, 1.15, 120, .52, 8, (.110, .150, .042), (.205, .240, .080), ((.72, .52, .03), (.80, .62, .06)), .30, 6, 0)
def salvia(s): cespo(s, .42, .5, 62, .30, 9, (.185, .205, .130), (.310, .320, .225), None, 0, 4, .4) # aromatiche grigie, issopo
def spinosa(s): cespo(s, .48, .48, 74, .30, 14, (.110, .150, .045), (.235, .250, .095), None, 0, 4, .55) # spinaporci: cuscini bassi e spinosi dei pendii magri
def melograno(s):
    p = rami(s, (0, 0, 0), .85, .075, 3, .85, 1, .4, .3); cen = sum(p, V()) / len(p); a, b = (.085, .160, .035), (.195, .270, .070)
    if s.g == 'f': s.sagoma(tuple(cen + V((0, 0, .1))), (1.2, 1.2, 1.05), (.13, .20, .05), 1); return
    frasca(s, [(tuple(q), u_(.58, .76)) for q in limita(p, 12)] + [(tuple(cen), .85)], 46, .46, 10, cen, .9, .25, cuore=.3)
    if s.g == 'n': [s.leg.palla('corteccia', tuple(q + casuale() * .5 - V((0, 0, .15))), .042, (1.2, .30, .16), 7, picciolo=.4) for q in p[:9]]
def mandorlo(s): # in fiore d'inverno (Ec 12:5; Nu 17:8)
    p = rami(s, (0, 0, 0), 1.15, .13, 1, .95, 2, 0, .4, .95); cen = sum(p, V()) / len(p); a, b = (.13, .19, .05), (.24, .30, .10); fi = ((.78, .62, .62), (.88, .80, .78))
    if s.g == 'f': R = max((q - cen).length for q in p) + .35; s.sagoma(tuple(cen), (R, R, R * .8), (.42, .40, .33)); return
    frasca(s, [(tuple(q), u_(.62, .82)) for q in limita(p, 22)], 38, .52, 11, cen, .85, .3)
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
    frasca(s, [(tuple(q), u_(.70, .92)) for q in p] + [(tuple(cen + V((0, 0, .35))), 1.0)], 26, .80, 12, cen, .8, .1, cuore=.3)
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
TUTTE = [ulivo_a, ulivo_b, ulivo_c, quercia, terebinto, pino, cipresso, palma, mirto, lentisco, ginestra, salvia, melograno, mandorlo, pergola, fico_g, orto, canne, cappero, spinosa]
def materia(m):
    mt = bpy.data.materials.get(m)
    if mt: return mt
    mt = bpy.data.materials.new(m); mt.use_nodes = True; t = mt.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .8; c = t.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'Color'; t.links.new(c.outputs[0], b.inputs['Base Color']); return mt
def maglia(nome, v, f, col, nor, uv=None, passo=.5):
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(p) for p in v], [], f); me.update(); me.shade_smooth()
    if uv is not None: ul = me.uv_layers.new(name='UVMap'); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); ul.data.foreach_set('uv', (np.array(uv, float) / passo)[vi].astype(np.float32).ravel())
    if nor: me.normals_split_custom_set_from_vertices([tuple(n) for n in nor])
    me.attributes.new('Color', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[np.clip(np.array(col, float), 0, 1), np.ones(len(v))].astype(np.float32).ravel()); me.color_attributes.active_color_name = 'Color'; me.materials.append(materia(nome.rsplit('_', 1)[0])); o = bpy.data.objects.new(nome, me); bpy.context.collection.objects.link(o); return o
bpy.ops.wm.read_factory_settings(use_empty=True); os.makedirs(OUT, exist_ok=True)
for k, fn in enumerate([f for f in TUTTE if len(A) < 3 or f.__name__ in A[2:]]):
    ris = []; tri = []
    for g in 'nmf':
        rnd.seed(fn.__name__); s = Pianta(g); fn(s); oo = [maglia('foglie_' + g, s.v, s.f, s.c, s.n)] if s.v else []
        if s.R[0]: oo.append(maglia('rami_' + g, *s.R, 1))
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
