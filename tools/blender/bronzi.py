"""Colonna (Iachin/Boaz) e Mare di metallo fuso, modellati in Blender. Unita': metri; misure bibliche in cubiti (C = 0,445 m).
Proporzioni confrontate in sovrapposizione con la tavola B8; forme e dettagli sono originali."""
import bpy, math
from mathutils import Vector, Matrix
C = .445; TAU = math.tau
def liscia(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def spline(P, passi):
    """Catmull-Rom su punti (raggio, altezza)."""
    out = []; Q = [P[0]] + P + [P[-1]]
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i-1:i+3]
        for k in range(passi):
            t = k / passi; out.append(tuple(.5 * (2*b[j] + (c[j]-a[j])*t + (2*a[j]-5*b[j]+4*c[j]-d[j])*t*t + (3*b[j]-a[j]-3*c[j]+d[j])*t**3) for j in (0, 1)))
    return out + [P[-1]]
class Maglia:
    def __init__(s): s.v, s.f, s.uv = [], [], []
    def tornio(s, prof, n, r=None, y=None):
        """Rivoluzione; r(raggio, altezza, angolo) e y(...) la deformano. UV cilindriche in metri."""
        o = len(s.v); m = len(prof); L = [0]
        for a, b in zip(prof, prof[1:]): L.append(L[-1] + math.dist(a, b))
        R = max(p[0] for p in prof) * TAU
        for i in range(n + 1):
            t = i / n * TAU
            for p in prof:
                q, h = (r(p[0], p[1], t) if r else p[0]), (y(p[0], p[1], t) if y else p[1])
                s.v.append((math.cos(t) * q, math.sin(t) * q, h))
        for i in range(n):
            for j in range(m - 1):
                a, b = o + i * m + j, o + (i + 1) * m + j
                s.f.append((a, b, b + 1, a + 1)); s.uv.append([(i/n*R, L[j]), ((i+1)/n*R, L[j]), ((i+1)/n*R, L[j+1]), (i/n*R, L[j+1])])
    def tubo(s, pts, rad, n=6):
        o = len(s.v); P = [Vector(p) for p in pts]; d = 0
        for i, p in enumerate(P):
            t = (P[min(i+1, len(P)-1)] - P[max(i-1, 0)]).normalized(); u = t.cross(Vector((p.x, p.y, 0)).normalized()).normalized(); w = u.cross(t)
            for k in range(n): a = k/n*TAU; s.v.append(tuple(p + (u*math.cos(a) + w*math.sin(a)) * rad))
        for i in range(len(P) - 1):
            e = (P[i+1]-P[i]).length
            for k in range(n):
                k2 = (k+1) % n; s.f.append((o+i*n+k, o+i*n+k2, o+(i+1)*n+k2, o+(i+1)*n+k)); s.uv.append([(k/n*rad*6, d), ((k+1)/n*rad*6, d), ((k+1)/n*rad*6, d+e), (k/n*rad*6, d+e)])
            d += e
    def copia(s, g, M):
        o = len(s.v); s.v += [tuple(M @ Vector(p)) for p in g.v]; s.f += [tuple(o+i for i in f) for f in g.f]; s.uv += g.uv
    def oggetto(s, nome, mat, scena):
        for o in [o for o in bpy.data.objects if o.name == nome]: bpy.data.objects.remove(o)
        me = bpy.data.meshes.new(nome); me.from_pydata(s.v, [], s.f); u = me.uv_layers.new(name="UVMap")
        me.uv_layers["UVMap"].data.foreach_set("uv", [c / 1.2 for f in s.uv for q in f for c in q])
        me.materials.append(mat); me.validate(); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(38))
        ob = bpy.data.objects.new(nome, me); scena.collection.objects.link(ob); return ob
def radiale(a, r, z, incl=0): return Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((r, 0, z)) @ Matrix.Rotation(incl, 4, 'Y')
def melagrana():
    g = Maglia(); g.tornio(spline([(.001, -.052), (.030, -.042), (.040, -.012), (.033, .018), (.013, .032), (.010, .040)], 2) + [(.017, .054), (.009, .046), (.001, .044)], 9, r=lambda q, h, t: q * (1 + (.28 * math.cos(t * 5) if h > .045 else 0))); return g

def colonna(mat, scena):
    R = 12 / TAU * C; c = C; m = Maglia(); y0 = 18 * c
    base = [(.001, 0), (2.72*c, 0), (2.72*c, .22*c), (2.66*c, .28*c)] + spline([(2.60*c, .30*c), (2.70*c, .48*c), (2.66*c, .72*c), (2.42*c, .84*c)], 6) + spline([(2.34*c, .88*c), (2.20*c, 1.02*c), (2.16*c, 1.16*c)], 4) + spline([(2.20*c, 1.20*c), (2.30*c, 1.32*c), (2.20*c, 1.46*c), (R*1.02, 1.52*c)], 5)
    m.tornio(base, 96)
    # Fusto fuso in tre tratte, con cordoni di giunzione e una lievissima entasi
    f = []; H0, H1 = 1.52*c, 17.35*c
    for i in range(61):
        t = i / 60; z = H0 + (H1 - H0) * t; e = .012 * math.sin(math.pi * t) - .03 * t
        f.append((R * (1 + e), z))
    m.tornio(f, 128, r=lambda q, h, t: q * (1 + .0018 * math.sin(t*3 + h*1.7) + .0012 * math.sin(t*7 - h*4)))
    for z in (1.62*c, 6.9*c, 12.2*c, 17.1*c):
        t = (z - H0) / (H1 - H0); q = R * (1 + .012 * math.sin(math.pi*t) - .03*t)
        m.tornio([(q - .004, z - .055), (q + .020, z - .045), (q + .026, z - .022), (q + .012, z - .010), (q + .012, z + .010), (q + .026, z + .022), (q + .020, z + .045), (q - .004, z + .055)], 96)
    Rt = R * .97
    m.tornio(spline([(Rt, 17.3*c), (Rt+.05, 17.45*c), (Rt+.09, 17.62*c), (Rt+.05, 17.8*c), (Rt+.02, 17.92*c), (Rt+.06, 18*c)], 4), 96)
    # Parte panciuta avvolta dalla rete (1Re 7:20), poi il giglio chiuso (1Re 7:19)
    pancia = spline([(Rt+.05, y0), (Rt+.30, y0+.35*c), (Rt+.40, y0+.95*c), (Rt+.36, y0+1.55*c), (Rt+.24, y0+1.95*c)], 8)
    m.tornio(pancia, 112)
    def rag(z):
        for a, b in zip(pancia, pancia[1:]):
            if a[1] <= z <= b[1]: return a[0] + (b[0]-a[0]) * (z-a[1]) / max(b[1]-a[1], 1e-6)
        return pancia[-1][0]
    for i in range(48):
        for s in (-1, 1):
            pt = []
            for k in range(13):
                u = k / 12; z = y0 + (.22 + 1.55*u) * c; a = i/48*TAU + s*u*.52; q = rag(z) + .016 + .008 * s * math.cos(k * math.pi); pt.append((math.cos(a)*q, math.sin(a)*q, z))
            m.tubo(pt, .0125, 5)
    for z in (.20, 1.80): m.tornio([(rag(y0+z*c)-.01, y0+z*c-.030), (rag(y0+z*c)+.028, y0+z*c-.022), (rag(y0+z*c)+.034, y0+z*c), (rag(y0+z*c)+.028, y0+z*c+.022), (rag(y0+z*c)-.01, y0+z*c+.030)], 96)
    g = melagrana()
    for fila, z in ((0, .08), (1, 1.93)):
        for i in range(100): m.copia(g, radiale((i + fila*.5)/100*TAU, rag(max(y0, y0+z*c)) + .045, y0 + z*c - .012*abs(math.sin(i*math.pi/4)), 0) @ Matrix.Rotation(math.pi, 4, 'X') @ Matrix.Scale(1.0, 4))
    # Due giri di petali con nervatura, orlo sfrangiato che si apre appena
    N = 12
    def petali(prof, fase, n, orlo, z0, z1, piega):
        def r(q, h, t):
            v = liscia(z0, z1, h); x = abs(((t/TAU*N + fase) % 1) - .5) * 2; return q * (1 + piega * v * (.55 - x**2.2) + .012 * v * math.cos(x * 9.42))
        def y(q, h, t):
            x = abs(((t/TAU*N + fase) % 1) - .5) * 2; return h - orlo * liscia(z0 + (z1-z0)*.72, z1, h) * x**2.4
        m.tornio(prof, n, r, y)
    A, B = y0 + 2.0*c, y0 + 5.0*c
    est = spline([(Rt+.24, A), (Rt+.33, A+.35*c), (Rt+.30, A+1.0*c), (Rt+.14, A+1.75*c), (Rt+.06, A+2.25*c), (Rt+.13, A+2.72*c), (Rt+.25, A+2.95*c)], 9)
    petali(est + [(Rt+.235, A+2.97*c), (Rt+.10, A+2.74*c), (Rt+.02, A+2.3*c), (Rt+.08, A+1.75*c)], 0, 240, .30, A, B, .085)
    inn = spline([(Rt+.20, A+.3*c), (Rt+.22, A+1.0*c), (Rt+.07, A+1.8*c), (Rt, A+2.3*c), (Rt+.05, A+2.75*c), (Rt+.15, A+3.0*c)], 7)
    petali(inn + [(Rt+.13, A+3.0*c), (Rt, A+2.7*c), (Rt-.06, A+2.2*c), (.001, A+2.1*c)], .5, 192, .22, A, B, .06)
    return m.oggetto("colonna", mat, scena)

def mare(mat, scena):
    c = C; m = Maglia(); H = 5*c; R = 5*c; o = 3.2*c   # 10 cubiti da orlo a orlo, 5 di altezza (1Re 7:23); poggia sui tori
    est = spline([(.001, o), (1.7*c, o+.02*c), (3.1*c, o+.32*c), (4.35*c, o+1.05*c), (5.0*c, o+2.1*c), (5.02*c, o+2.9*c), (4.72*c, o+3.55*c)], 10) + spline([(4.66*c, o+3.60*c), (4.80*c, o+3.70*c), (4.80*c, o+3.86*c), (4.58*c, o+3.96*c)], 5) + spline([(4.50*c, o+4.02*c), (4.46*c, o+4.3*c), (4.66*c, o+4.72*c), (R, o+H)], 7)
    sp = .074
    inter = spline([(R-.02, o+H+.012), (R-sp, o+H-.01), (4.50*c-sp*.6, o+4.45*c), (4.40*c-sp, o+4.0*c), (4.75*c-sp, o+2.9*c), (4.7*c-sp, o+2.0*c), (3.0*c, o+.55*c), (.001, o+.3*c)], 8)
    N = 24
    def r(q, h, t):
        v = liscia(o+4.1*c, o+5*c, h); x = abs(((t/TAU*N) % 1) - .5) * 2; return q * (1 + .022 * v * (.6 - x**2.2) + .0012 * math.sin(t*5 + h*3))
    def y(q, h, t):
        x = abs(((t/TAU*N) % 1) - .5) * 2; return h - .085 * liscia(o+4.45*c, o+5*c, h) * x**2.6
    m.tornio(est + inter, 288, r, y)
    # Due file di decorazioni a forma di colochinta sotto l'orlo, dieci per cubito (1Re 7:24)
    g = Maglia(); g.tornio(spline([(.001, -.024), (.017, -.017), (.021, 0), (.015, .016), (.004, .022), (.001, .023)], 1), 6)
    for z, q in ((3.42, 4.79), (3.24, 4.90)):
        for i in range(300): m.copia(g, radiale((i + (.5 if z < 3.3 else 0))/300*TAU, q*c + .004, o + z*c))
    for z, q, s in ((1.55, 4.72, .035), (2.98, 5.01, .022)): m.tornio([(q*c-.012, o+z*c-s), (q*c+.016, o+z*c-s*.7), (q*c+.022, o+z*c), (q*c+.016, o+z*c+s*.7), (q*c-.012, o+z*c+s)], 192)
    return m.oggetto("mare", mat, scena)
