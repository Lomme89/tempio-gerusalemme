"""Foglio dei rametti (asset/piante/foglie.png, 4x4 riquadri): foglie disegnate una per una, lungo il rametto, col gambo in basso al centro.
python3 foglio_foglie.py <ktx>   scrive anche public/modelli/piante/foglie.ktx2, con la stessa copertura a ogni riduzione (Castaño, Computing Alpha Mipmaps)."""
import os, sys, math, random, subprocess, tempfile, numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); K = 1024; C = 512; rnd = random.Random(7); u = rnd.uniform
sr = lambda c: tuple(int(255 * (12.92 * x if x < .0031308 else 1.055 * min(1, max(0, x)) ** (1 / 2.4) - .055)) for x in c)
mix = lambda a, b, t: tuple(x + (y - x) * t for x, y in zip(a, b)); per = lambda c, k: tuple(x * k for x in c)
class Ramo:
    def __init__(s): s.i = Image.new('RGBA', (K, K)); s.d = ImageDraw.Draw(s.i)
    def foglia(s, x, y, a, L, W, col, nervo=.25, forma=1., denti=0, lati=.16):
        """a: direzione (0 in su, gradi); W mezza larghezza; forma: dove sta il punto più largo; lati: differenza di luce fra le due metà."""
        a = math.radians(a); dx, dy = math.sin(a), -math.cos(a); n = 14; A, B = [], []
        for i in range(n + 1):
            t = i / n; w = W * math.sin(math.pi * t ** forma) ** .85 if 0 < i < n else 0
            if denti and i % 2: w *= 1 - denti
            c = math.sin(t * math.pi) * L * .05; px, py = x + dx * L * t - dy * c, y + dy * L * t + dx * c; A.append((px - dy * w, py + dx * w)); B.append((px + dy * w, py - dx * w))
        asse = [((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) for p, q in zip(A, B)]; k = 1 if u(0, 1) < .5 else -1
        s.d.polygon(A + asse[::-1], fill=sr(per(col, 1 + lati * k)) + (255,)); s.d.polygon(B + asse[::-1], fill=sr(per(col, 1 - lati * k)) + (255,))
        if nervo: s.d.line(asse, fill=sr(per(col, 1 + nervo * 1.6)) + (255,), width=max(2, int(W * .12)))
    def stelo(s, p, w, col=(.16, .11, .06)): s.d.line(p, fill=sr(col) + (255,), width=int(w), joint='curve')
    def tondo(s, x, y, r, col): s.d.ellipse((x - r, y - r, x + r, y + r), fill=sr(col) + (255,))
def asse(curva=60, alto=.93): k = u(-1, 1) * curva; return [(K / 2 + k * math.sin(t * 2.4), K - 8 - t * K * alto) for t in np.linspace(0, 1, 24)]
def opposte(r, n, L, W, a, b, ang=48, forma=.9, sotto=0, gambi=11, denti=0, primo=.06, lungo=.40, **q):
    """Foglie a coppie lungo l'asse e lungo i rametti laterali: il riquadro si riempie, le foglie restano della loro misura."""
    p = asse(40); rami = [(p, 1.)]
    for i in range(gambi):
        t = .05 + .80 * i / max(1, gambi - 1); x, y = p[int(t * 23)]; v = 1 if i % 2 else -1; l = K * u(.85, 1.1) * lungo * (.72 + .6 * math.sin(math.pi * min(1, t * 1.1)) - .55 * t); g = math.radians(v * u(40, 62) * (1 - .35 * t)); rami.append(([(x + math.sin(g) * l * w, y - math.cos(g) * l * w - 46 * w * w) for w in np.linspace(0, 1, 14)], .92))
    for P, k in rami[::-1]:
        r.stelo(P, 7 * k); lun = sum(math.dist(P[i], P[i + 1]) for i in range(len(P) - 1)); m = max(3, int(lun / (L * n)))
        for i in range(m + 1):
            t = primo + (1 - primo) * i / m; f = t * (len(P) - 1); j = min(len(P) - 2, int(f)); x, y = P[j][0] + (P[j + 1][0] - P[j][0]) * (f - j), P[j][1] + (P[j + 1][1] - P[j][1]) * (f - j); dirz = math.degrees(math.atan2(P[j + 1][0] - P[j][0], -(P[j + 1][1] - P[j][1])))
            for v in (-1, 1) if t < .99 else (0,): c = mix(a, b, u(0, 1)); c = sotto if sotto and u(0, 1) < .28 else c; r.foglia(x, y, dirz + v * ang * u(.75, 1.2), L * u(.8, 1.15) * k, W * u(.85, 1.15) * k, per(c, u(.82, 1.14)), forma=forma, denti=denti, **q)
def olivo(r): opposte(r, .42, 128, 15, (.110, .145, .052), (.215, .250, .098), 42, 1., (.35, .375, .25))
def quercia(r): opposte(r, .50, 92, 28, (.040, .085, .018), (.100, .158, .038), 58, .85, 0, 12, .22)
def terebinto(r): # foglie composte di sette o nove foglioline; quelle in cima, nuove, rossicce
    p = asse(30, .78); r.stelo(p, 9)
    for i in range(17):
        t = .03 + .95 * i / 16; x, y = p[int(t * 23)]; g = math.radians((1 if i % 2 else -1) * u(30, 76) * (1 - t * .6)); l = K * u(.28, .40) * (1 - .25 * t); q = [(x + math.sin(g) * l * w, y - math.cos(g) * l * w - 30 * w * w) for w in np.linspace(0, 1, 6)]; r.stelo(q, 4, (.25, .16, .07)); c = (.070, .135, .030) if t < .86 else (.27, .120, .045)
        for j in range(1, 6):
            for v in (-1, 1) if j < 5 else (0,): r.foglia(*q[j], math.degrees(g) + v * 62, 92 * u(.85, 1.15), 24, per(mix(c, (.155, .225, .055), u(0, .7)), u(.85, 1.15)), forma=.85)
def cipresso(r): # squame fitte su rametti appiattiti
    def ram(x, y, a, l, k):
        n = int(l / 15); q = [(x, y)]
        for i in range(n): a += u(-5, 5); q.append((q[-1][0] + math.sin(math.radians(a)) * 15, q[-1][1] - math.cos(math.radians(a)) * 15))
        for i, (X, Y) in enumerate(q):
            if k and i % 3 == 1 and i < n * .9: ram(X, Y, a + (1 if i % 2 else -1) * u(24, 42), l * u(.36, .55) * (1 - i / n * .6), k - 1)
        for i, (X, Y) in enumerate(q): r.foglia(X, Y, a + u(-24, 24), 38, 11, per(mix((.030, .072, .022), (.085, .140, .045), u(0, 1)), u(.85, 1.2)), 0, .7)
    ram(K / 2, K - 10, 0, K * .88, 2)
def pino(r): # aghi a ciuffi in cima ai rametti
    p = asse(30, .55); cime = [(p, 1.)]; r.stelo(p, 15)
    for i in range(7): t = .2 + .7 * i / 6; x, y = p[int(t * 23)]; g = math.radians((1 if i % 2 else -1) * u(38, 66)); l = K * u(.24, .34); q = [(x + math.sin(g) * l * w, y - math.cos(g) * l * w - 50 * w * w) for w in np.linspace(0, 1, 8)]; r.stelo(q, 9); cime.append((q, .8))
    for P, k in cime:
        for i in range(int(105 * k)): t = u(.25, 1) ** .6; x, y = P[int(t * (len(P) - 1))]; d = math.degrees(math.atan2(P[-1][0] - P[0][0], P[0][1] - P[-1][1])); a = d + u(-1, 1) * (78 - 40 * t); l = u(130, 205); g = math.radians(a); m = (x + math.sin(g) * l * .5, y - math.cos(g) * l * .5); r.d.line([(x, y), m, (m[0] + math.sin(g * .9) * l * .5, m[1] - math.cos(g * .9) * l * .5)], fill=sr(per(mix((.052, .108, .026), (.150, .215, .066), u(0, 1)), u(.8, 1.15))) + (255,), width=5)
    p = asse(40, .62); r.stelo(p, 15)
    for i in range(300): t = u(.10, 1) ** .7; x, y = p[int(t * 23)]; a = (u(-1, 1)) * (82 - 45 * t); l = u(230, 350); g = math.radians(a); m = (x + math.sin(g) * l * .5, y - math.cos(g) * l * .5); r.d.line([(x, y), m, (m[0] + math.sin(g * .86) * l * .5, m[1] - math.cos(g * .86) * l * .5)], fill=sr(per(mix((.060, .120, .030), (.170, .235, .075), u(0, 1)), u(.8, 1.15))) + (255,), width=6)
def lentisco(r): opposte(r, .46, 92, 18, (.060, .110, .024), (.155, .200, .056), 62, .9, 0, 11)
def mirto(r):
    opposte(r, .44, 96, 20, (.046, .100, .024), (.115, .185, .050), 55, .8, 0, 12)
    for _ in range(14):
        x, y = u(200, 820), u(100, 760)
        for k in range(5): r.foglia(x, y, k * 72, 30, 14, (.66, .65, .56), 0, .7, 0, .05)
        r.tondo(x, y, 9, (.62, .48, .16))
def ginestra(r): # steli verdi, fiori gialli
    for i in range(17):
        a = u(-34, 34); q = [(K / 2 + math.sin(math.radians(a)) * K * .9 * t * (1 + .15 * t), K - 8 - math.cos(math.radians(a)) * K * .93 * t) for t in np.linspace(0, u(.72, 1), 12)]; r.stelo(q, 9, per((.105, .165, .038), u(.8, 1.25)))
        for j in range(5, 12):
            if u(0, 1) < .62: x, y = q[j]; c = per((.76, .54, .025), u(.8, 1.15)); r.foglia(x, y, a + u(-90, 90), 62, 25, c, 0, .7); r.foglia(x, y, a + u(-90, 90), 50, 21, per(c, .82), 0, .7)
def salvia(r):
    opposte(r, .5, 140, 25, (.165, .195, .110), (.320, .340, .235), 46, .85, 0, 8)
    for i in range(4): x = K * (.3 + .14 * i); q = [(K / 2, K * .6), (x, K * u(.03, .12))]; r.stelo(q, 6, (.2, .2, .13)); [r.foglia(x + (K / 2 - x) * t, q[1][1] + (K * .6 - q[1][1]) * t, u(-80, 80), 42, 16, per((.34, .22, .43), u(.8, 1.2)), 0, .7) for t in np.linspace(0, .5, 9)]
def melograno(r):
    opposte(r, .44, 122, 20, (.085, .168, .028), (.205, .290, .066), 50, .85, 0, 11)
    for _ in range(4): x, y = u(240, 780), u(140, 680); [r.foglia(x, y, k * 60 + u(-9, 9), 46, 18, per((.68, .070, .022), u(.8, 1.1)), 0, .6) for k in range(6)]
def mandorlo(r):
    opposte(r, .9, 84, 14, (.13, .21, .045), (.25, .33, .09), 44, .9, 0, 10)
    for _ in range(95):
        t = u(.05, 1); x, y = K / 2 + u(-1, 1) * K * .42 * math.sin(math.pi * min(1, .25 + t * .7)), K * (.96 - .9 * t)
        for k in range(5): r.foglia(x, y, k * 72 + 20, 38, 19, per((.86, .72, .73), u(.9, 1.1)), 0, .75, 0, .04)
        r.tondo(x, y, 8, (.55, .16, .20))
def lobata(r, x, y, a, L, col, lobi, prof):
    p = []; n = lobi * 8 + 1
    for i in range(n): t = i / (n - 1); g = math.radians(a - 152 + 304 * t); q = .58 + .42 * math.cos(math.radians(-152 + 304 * t) * .62); w = 1 - prof * (.5 + .5 * math.cos(t * lobi * 2 * math.pi)); p.append((x + math.sin(g) * L * q * w, y - math.cos(g) * L * q * w))
    r.d.polygon([(x, y)] + p, fill=sr(col) + (255,))
    for i in range(lobi): e = p[int((i + .5) * (n - 1) / lobi)]; r.d.line([(x, y), ((x * .12 + e[0] * .88), (y * .12 + e[1] * .88))], fill=sr(per(col, 1.45)) + (255,), width=7)
def fico(r):
    p = asse(30, .6); r.stelo(p, 20, (.3, .26, .19))
    for i in range(11): t = .2 + .8 * i / 10; x, y = p[int(t * 23)]; g = (1 if i % 2 else -1) * u(30, 92) * (1.05 - t); l = u(60, 130); X, Y = x + math.sin(math.radians(g)) * l, y - math.cos(math.radians(g)) * l; r.stelo([(x, y), (X, Y)], 7, (.2, .25, .08)); lobata(r, X, Y, g, u(225, 300), per(mix((.075, .145, .030), (.170, .245, .060), u(0, 1)), u(.85, 1.15)), 5, .42)
def vite(r):
    p = asse(70, .7); r.stelo(p, 11, (.25, .18, .08))
    for i in range(12): t = .08 + .9 * i / 11; x, y = p[int(t * 23)]; g = (1 if i % 2 else -1) * u(36, 100) * (1.05 - t * .8); l = u(70, 130); X, Y = x + math.sin(math.radians(g)) * l, y - math.cos(math.radians(g)) * l; r.stelo([(x, y), (X, Y)], 6, (.25, .28, .09)); lobata(r, X, Y, g, u(190, 250), per(mix((.105, .195, .034), (.245, .340, .080), u(0, 1)), u(.85, 1.15)), 5, .24)
def spinosa(r): # spinaporci (Sarcopoterium) e cisti: cespi bassi e fitti, bruni dentro
    for i in range(60):
        a = u(-66, 66); l = K * u(.35, .92) * (1 - abs(a) / 190); g = math.radians(a); q = [(K / 2 + math.sin(g) * l * t, K - 8 - math.cos(g) * l * t) for t in (0, .5, 1)]; r.stelo(q, 5, (.21, .15, .09))
        for t in np.linspace(.35, 1, 8): r.foglia(K / 2 + math.sin(g) * l * t, K - 8 - math.cos(g) * l * t, a + u(-80, 80), 62, 19, per(mix((.110, .150, .045), (.235, .250, .095), u(0, 1)), u(.8, 1.15)), 0, .8)
def olivo2(r): opposte(r, .46, 136, 15, (.100, .136, .048), (.200, .236, .090), 36, 1., (.33, .355, .235), 9)
TUTTE = [olivo, olivo2, quercia, terebinto, cipresso, pino, lentisco, mirto, ginestra, salvia, melograno, mandorlo, fico, vite, spinosa, quercia]
def riduci(a): a = a.astype(float); k = a[..., 3:]; s = lambda q: (q[::2, ::2] + q[1::2, ::2] + q[::2, 1::2] + q[1::2, 1::2]) / 4; w = s(k); c = s(a[..., :3] * k) / np.maximum(w, 1e-6); return np.where(w > 1e-4, np.concatenate([c, w], -1), np.concatenate([s(a[..., :3]), w], -1))
def riempi(a):
    """I vuoti prendono il colore delle foglie vicine: nelle riduzioni i bordi non diventano neri."""
    c, k = a[..., :3].astype(float), (a[..., 3] > 127).astype(float); P, W = [c * k[..., None]], [k]
    while P[-1].shape[0] > 1: P.append((P[-1][::2, ::2] + P[-1][1::2, ::2] + P[-1][::2, 1::2] + P[-1][1::2, 1::2])); W.append(W[-1][::2, ::2] + W[-1][1::2, ::2] + W[-1][::2, 1::2] + W[-1][1::2, 1::2])
    o = P[-1] / max(1e-6, W[-1].item())
    for p, w in list(zip(P, W))[-2::-1]: o = o.repeat(2, 0).repeat(2, 1); t = np.minimum(1, w)[..., None]; o = np.where(w[..., None] > 0, p / np.maximum(w, 1e-6)[..., None] * t + o * (1 - t), o)
    return o
if __name__ == '__main__':
    f = np.zeros((C * 4, C * 4, 4))
    for n, fn in enumerate(TUTTE):
        r = Ramo(); fn(r); a = np.asarray(r.i).astype(float); lin = (a[..., :3] / 255) ** 2.2; k = np.where(a[..., 3] > 127, 1., 0.); q = np.dstack([riempi(np.dstack([lin, k * 255])), k])
        q = riduci(q)
        m = np.ones((C, C)); m[:2] = m[-1:] = 0; m[:, :2] = m[:, -2:] = 0; q[..., 3] *= m; f[n // 4 * C:n // 4 * C + C, n % 4 * C:n % 4 * C + C] = q; print(fn.__name__, 'pieno', round(q[..., 3].mean(), 2))
    liv = [f]
    for l in range(1, 8):
        q = riduci(liv[-1]); liv.append(q)
    T = .5
    for l in range(1, 8): # copertura per riquadro uguale a quella piena
        liv[l] = liv[l].copy(); c = C >> l
        for n in range(16):
            y, x = n // 4 * c, n % 4 * c; v = (f[n // 4 * C:n // 4 * C + C, n % 4 * C:n % 4 * C + C, 3] > T).mean(); z = np.sort(liv[l][y:y + c, x:x + c, 3].ravel()); s = z[min(len(z) - 1, int((1 - v) * len(z)))]; liv[l][y:y + c, x:x + c, 3] = np.clip(liv[l][y:y + c, x:x + c, 3] * T / max(.04, s), 0, 1)
    im = [Image.fromarray(np.uint8(np.dstack([np.clip(q[..., :3], 0, 1) ** (1 / 2.2), np.clip(q[..., 3], 0, 1)]) * 255 + .5), 'RGBA') for q in liv]
    os.makedirs(R + '/asset/piante', exist_ok=True); im[0].save(R + '/asset/piante/foglie.png')
    if len(sys.argv) > 1:
        t = tempfile.mkdtemp(); p = []
        for l, i in enumerate(im): p.append(f'{t}/{l}.png'); i.save(p[-1])
        o = R + '/public/modelli/piante/foglie.ktx2'; subprocess.run([sys.argv[1], 'create', '--format', 'R8G8B8A8_SRGB', '--assign-tf', 'srgb', '--levels', str(len(p)), '--encode', 'basis-lz', '--clevel', '3', '--qlevel', '230', *p, o], check=True); print(o, os.path.getsize(o) // 1000, 'kB')
