"""Ricalco da tavole di riferimento: la forma nasce da volumi misurati in pixel sulla tavola, poi la sagoma viene portata sul contorno
(vista di lato = piano x,z; vista di fronte = piano y,z) e il chiaroscuro interno diventa rilievo. Solo numpy e Blender.
Unità di lavoro: pixel della tavola di lato, z in alto, animale rivolto verso -x."""
import bpy, math, numpy as np
from mathutils import Vector, Matrix

def immagine(p):
    im = bpy.data.images.load(p); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1, :, :3].copy()  # riga 0 in alto, valori sRGB
def sfoca(a, r):
    r = int(r)
    for asse in (0, 1):
        n = a.shape[asse]; q = np.concatenate([np.repeat(a.take([0], asse), r + 1, asse), a, np.repeat(a.take([n - 1], asse), r, asse)], asse); c = np.cumsum(q, asse, dtype=np.float64); a = (c.take(range(2 * r + 1, 2 * r + 1 + n), asse) - c.take(range(n), asse)) / (2 * r + 1)
    return a
def curva(P, n=4): # Catmull-Rom: punti (vettore, raggio) -> più punti
    A = [np.array([*p, *(r if hasattr(r, '__len__') else (r, r))], float) for p, r in P]; A = [2 * A[0] - A[1]] + A + [2 * A[-1] - A[-2]]; out = []
    for a, b, c, d in zip(A, A[1:], A[2:], A[3:]): out += [.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for t in np.arange(n) / n]
    out.append(A[-2]); return [Vector(q[:3]) for q in out], [(max(q[3], .1), max(q[4], .1)) for q in out]
def distanza(m):  # distanza euclidea dal bordo: negativa dentro, positiva fuori
    def edt(m):
        h, w = m.shape; g = np.where(m, 0., 1e4)
        for y in range(1, h): g[y] = np.minimum(g[y], g[y - 1] + 1)
        for y in range(h - 2, -1, -1): g[y] = np.minimum(g[y], g[y + 1] + 1)
        x = np.arange(w); d = (x[:, None] - x[None, :]) ** 2; return np.sqrt(np.stack([(d + g[y] ** 2).min(1) for y in range(h)]))
    return edt(m) - edt(~m)
def riempi(m, buchi=400):
    """Toglie i buchi chiusi più piccoli di tot pixel (riflessi), lasciando i vuoti veri, come fra le zampe."""
    fuori = np.zeros_like(m); fuori[[0, -1]] = ~m[[0, -1]]; fuori[:, [0, -1]] = ~m[:, [0, -1]]
    def allaga(f):
        while True:
            g = f.copy(); g[1:] |= f[:-1]; g[:-1] |= f[1:]; g[:, 1:] |= f[:, :-1]; g[:, :-1] |= f[:, 1:]; g &= ~m
            if (g == f).all(): return f
            f = g
    fuori = allaga(fuori); resto = ~m & ~fuori; out = m.copy()
    while resto.any(): s = np.zeros_like(m); s[tuple(np.argwhere(resto)[0])] = True; s = allaga(s); resto &= ~s; out |= s if s.sum() < buchi else False
    return out

class Vista:
    """box = riquadro in pixel della tavola; centro = colonna dello zero; terra = riga di z 0; k = pixel di lavoro per pixel della tavola."""
    def __init__(s, img, box, centro, terra, maschera, k=1., pieni=()):
        x0, y0, x1, y1 = box; s.rgb = img[y0:y1, x0:x1]; s.m = maschera(s.rgb)
        for a, b, c, d in pieni: s.m[b - y0:d - y0, a - x0:c - x0] = True
        s.c = centro - x0; s.t = terra - y0; s.k = k; s.sdf = distanza(s.m); lum = s.rgb @ np.array([.3, .59, .11]); pieno = sfoca(s.m.astype(float), 7); media = sfoca(np.where(s.m, lum, 0), 7) / np.maximum(pieno, 1e-3)
        s.ril = np.where(s.m, sfoca(lum, 1) - media, 0) * np.clip(-s.sdf / 7, 0, 1)
    def uv(s, a, z): return a / s.k + s.c, s.t - z / s.k
    def leggi(s, campo, a, z):
        u, v = s.uv(a, z); h, w = campo.shape; u = np.clip(u, 0, w - 1.01); v = np.clip(v, 0, h - 1.01); i, j = u.astype(int), v.astype(int); f, g = u - i, v - j
        return (campo[j, i] * (1 - f) + campo[j, i + 1] * f) * (1 - g) + (campo[j + 1, i] * (1 - f) + campo[j + 1, i + 1] * f) * g
    def sagoma(s, a, z, tri):
        """Maschera della maglia vista da qui (punti fitti sulle facce)."""
        u, v = s.uv(a, z); m = np.zeros(s.m.shape, bool)
        for p, q, r in ((1, 0, 0), (0, 1, 0), (0, 0, 1), (.5, .5, 0), (0, .5, .5), (.5, 0, .5), (.34, .33, .33)):
            U = (u[tri] * (p, q, r)).sum(1); V = (v[tri] * (p, q, r)).sum(1); ok = (U >= 0) & (V >= 0) & (U < m.shape[1]) & (V < m.shape[0]); m[V[ok].astype(int), U[ok].astype(int)] = True
        return distanza(~(distanza(m) <= 2)) > 2

def aderisci(o, viste, giri=5, falda=26., massimo=4., tieni=None, passi=14):
    """viste: [(Vista, asse orizzontale 0|1)]. Sposta i vertici vicini al contorno finché le due sagome coincidono."""
    me = o.data; n = len(me.vertices); co = np.empty(n * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); me.calc_loop_triangles(); tri = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', tri); tri = tri.reshape(-1, 3)
    ed = np.empty(len(me.edges) * 2, int); me.edges.foreach_get('vertices', ed); ed = ed.reshape(-1, 2); grado = np.maximum(np.bincount(ed.ravel(), minlength=n), 1)
    def liscia(d, k):
        for _ in range(k):
            s = np.zeros_like(d); np.add.at(s, ed[:, 0], d[ed[:, 1]]); np.add.at(s, ed[:, 1], d[ed[:, 0]]); d = .5 * d + .5 * s / grado[:, None]
        return d
    for g in range(giri):
        for vi, asse in viste:
            M = distanza(vi.sagoma(co[:, asse], co[:, 2], tri)); a, z = co[:, asse], co[:, 2]; r = vi.leggi(vi.sdf, a, z); m = vi.leggi(M, a, z); e = 1.5
            gu = vi.leggi(vi.sdf, a + e, z) - vi.leggi(vi.sdf, a - e, z); gz = vi.leggi(vi.sdf, a, z + e) - vi.leggi(vi.sdf, a, z - e); l = np.maximum(np.hypot(gu, gz), .3)
            q = np.clip((r - m) * vi.k, -massimo, massimo) * np.exp(-np.maximum(-m, 0) * vi.k / falda); d = np.zeros_like(co); d[:, asse] = -q * gu / l; d[:, 2] = -q * gz / l
            if tieni is not None: d *= tieni(co)[:, None]
            no = np.empty(n * 3); me.vertices.foreach_set('co', co.ravel()); me.update(); me.vertex_normals.foreach_get('vector', no); no = no.reshape(-1, 3); orlo = np.exp(-(no[:, 1 - asse] / .45) ** 2) * (abs(m * vi.k) < 7) # comanda chi sta sul contorno, gli altri seguono
            peso = orlo[:, None] + 1e-4; D, W = d * orlo[:, None], orlo[:, None].copy()
            for _ in range(int(passi)): D, W = liscia(D, 1), liscia(W, 1)
            co = co + D / np.maximum(W, .035) * .8
    co[:, 2] = np.maximum(co[:, 2], 0); me.vertices.foreach_set('co', co.ravel()); me.update()
    return [iou(vi, co[:, asse], co[:, 2], tri) for vi, asse in viste]
def iou(vi, a, z, tri): s = vi.sagoma(a, z, tri); return round(float((s & vi.m).sum() / (s | vi.m).sum()), 3)
def rilievo(o, vi, asse, quanto, segno=None):
    """Il chiaroscuro fine della tavola (pieghe, muscoli, occhi) sposta la superficie rivolta verso quella vista."""
    me = o.data; n = len(me.vertices); co = np.empty(n * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); no = np.empty(n * 3); me.vertex_normals.foreach_get('vector', no); no = no.reshape(-1, 3); w = np.clip(abs(no[:, 1 - asse]) * 1.6 - .5, 0, 1)
    if segno: w *= (no[:, 1 - asse] * segno > 0)
    h = np.clip(vi.leggi(vi.ril, co[:, asse], co[:, 2]) * quanto, -quanto * .16, quanto * .12); co += no * (h * w)[:, None]; me.vertices.foreach_set('co', co.ravel()); me.update()

def confronto(nome, oggetti, viste, uscita):
    """Tavola | modello | sovrapposti al 50%, nella stessa proiezione, più il contorno della tavola in rosso sul modello."""
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'SINGLE'; sc.display.shading.single_color = (.62, .36, .22); sc.display.shading.show_cavity = True; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; righe = []
    for vi, asse in viste:
        h, w = vi.m.shape; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(w, h) * vi.k; cam.data.clip_end = 1e5
        a = (w / 2 - vi.c) * vi.k; z = (vi.t - h / 2) * vi.k
        cam.matrix_world = Matrix.Translation((a, -3000, z)) @ Matrix.Rotation(math.pi / 2, 4, 'X') if asse == 0 else Matrix.Translation((-3000, a, z)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X')
        sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100; p = f'{uscita}/_{asse}.png'; sc.render.filepath = p; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(p, check_existing=False); q = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(q); q = q.reshape(h, w, 4)[::-1]
        if asse == 1: pass
        al = q[..., 3:]; mod = q[..., :3] * al + .5 * (1 - al); bordo = abs(vi.sdf) < 1.6; lin = mod.copy(); lin[bordo] = (1, 0, 0); righe.append(np.concatenate([vi.rgb, mod, vi.rgb * .5 + mod * .5, lin], 1))
    W = max(r.shape[1] for r in righe); tot = np.concatenate([np.pad(r, ((0, 0), (0, W - r.shape[1]), (0, 0)), constant_values=.5) for r in righe]); im = bpy.data.images.new(nome, W, tot.shape[0]); im.pixels.foreach_set(np.dstack([tot, np.ones(tot.shape[:2])])[::-1].astype(np.float32).ravel()); im.filepath_raw = f'{uscita}/{nome}_confronto.png'; im.file_format = 'PNG'; im.save()
