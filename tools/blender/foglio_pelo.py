"""Foglio unico del pelo (2048x1024), grigio: la tinta la mette il materiale. foglio_pelo.py <cartella ciglia MPFB> <uscita.png>
Riquadri: capelli di Tuftwork | capelli fini disegnati qui | barba di Tuftwork | ciglia 01-03 (MPFB, CC0) | sopracciglia."""
import sys, os, numpy as np
from PIL import Image
Q = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'asset', 'capelli'); L = np.full((1024, 2048), .38); A = np.zeros((1024, 2048)); rg = np.random.default_rng(4)
def metti(x, y, lum, al): h, w = al.shape; m = max(lum[al > .5].mean(), .02); L[y:y + h, x:x + w] = np.clip(np.clip(lum / m, .15, 2.6) ** .8 * .38, 0, 1); A[y:y + h, x:x + w] = al
def leggi(f): a = np.asarray(Image.open(f).convert('RGBA'), float) / 255; return a[..., :3].mean(-1) ** 2.2, a[..., 3]
def peli(W, H, n, largo, inizio, fine, curva, scala=4, punta=.35):
    """Peli veri: sottili alla radice e in punta, ognuno col suo tono; disegnati a scala doppia."""
    w, h = W * scala, H * scala; de = np.zeros((h, w)); al = np.zeros((h, w)); y = np.arange(h) / h; xs = np.arange(w)
    for k in range(n):
        x0 = rg.uniform(.03, .97); a = rg.uniform(*inizio); b = rg.uniform(*fine); t = np.clip((y - a) / (b - a), 0, 1); cx = (x0 + curva * (rg.normal(0, .5) * t ** 2 + .35 * np.sin(t * rg.uniform(3, 7) + rg.random() * 6) * t)) * w; r = largo * scala * rg.uniform(.7, 1.3) * np.minimum(1, t / .06) ** .6 * np.minimum(1, (1 - t) / punta) ** .7 / 2; to = rg.uniform(.45, 1.25)
        for i in np.flatnonzero((y > a) & (y < b)):
            lo, hi = int(max(0, cx[i] - r[i] - 1)), int(min(w, cx[i] + r[i] + 2)); d = np.abs(xs[lo:hi] - cx[i]); m = np.clip(r[i] + .5 - d, 0, 1); q = to * (1 - .35 * (d / max(r[i], 1)) ** 2); de[i, lo:hi] = np.where(m > .4, q, de[i, lo:hi]); al[i, lo:hi] = np.maximum(al[i, lo:hi], m)
    b = lambda a: a.reshape(H, scala, W, scala).mean((1, 3)); a = b(al); return b(de * al) / np.maximum(a, 1e-4), a
l, a = leggi(os.path.join(Q, 'capelli.png')); metti(0, 0, l[:, :512], a[:, :512])
l, a = peli(512, 1024, 300, 3.2, (0, .09), (.62, .99), .05, 2); a = np.clip(a * 1.25, 0, 1); a[:, :3] = a[:, -3:] = 0; metti(512, 0, l, a)
l, a = leggi(os.path.join(Q, 'barba.png')); metti(1024, 0, l, a)
for i in range(3):
    d = os.path.join(sys.argv[1], f'eyelashes0{i + 1}'); f = next(x for x in sorted(os.listdir(d)) if x.lower().endswith('.png') and 'thumb' not in x.lower()); im = Image.open(os.path.join(d, f)).convert('RGBA').resize((256, 256), Image.LANCZOS); a = np.asarray(im, float)[..., 3] / 255; metti(1024 + i * 256, 768, np.full(a.shape, 1.), a); L[768:, 1024 + i * 256:1280 + i * 256] = .12
l, a = peli(256, 256, 9, 11, (0, .22), (.72, .99), .10, 4, .7); a = np.clip(a * 1.2, 0, 1); a[:3] = a[-3:] = 0; metti(1792, 768, l, a); L[768:, 1792:] *= .8
im = np.dstack([np.round(np.clip(L, 0, 1) ** (1 / 2.2) * 255)] * 3 + [np.round(A * 255)]).astype('u1'); Image.fromarray(im, 'RGBA').save(sys.argv[2]); print('foglio', A.mean().round(3))
