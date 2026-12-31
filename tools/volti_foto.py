"""Dalle tavole dipinte (asset/volti/13,14,15.png) agli atlanti: ciocche con trasparenza e occhi. python volti_foto.py <asset/volti> <brown_eye.png>  (serve OpenCV)"""
import cv2, numpy as np, sys
D, OCC = sys.argv[1:3]; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def ciocche(src, out, soglia): # 8 colonne: ogni ciocca riempie la sua cella, radice in alto
    im = cv2.imread(f'{D}/{src}.png').astype(np.float32).mean(2) / 255; H, W = im.shape; N = 1024; w = N // 8; L = np.full((N, N), .6, np.float32); A = np.zeros((N, N), np.float32)
    for c in range(8):
        q = im[:, c * W // 8:(c + 1) * W // 8]; m = q > .16; xs = np.where(m.sum(0) > (6 if c < 6 else 2))[0]; ys = np.where(m.sum(1) > 1)[0]; q = q[ys[0]:ys[-1] + 1, max(xs[0] - 2, 0):xs[-1] + 3]; r = np.clip(cv2.resize(q, (w - 6, N - 4), interpolation=cv2.INTER_CUBIC), 0, 1)
        A[2:N - 2, c * w + 3:(c + 1) * w - 3] = ss(.05, soglia, r); L[2:N - 2, c * w + 3:(c + 1) * w - 3] = r
    rg = np.random.default_rng(4); via = cv2.GaussianBlur(rg.uniform(0, 1, (1, N)).astype(np.float32), (0, 0), 1.2)[0]; via = (via - via.min()) / (via.max() - via.min()); A *= ss(0, 1, (np.arange(N)[:, None] / N - .015 - .07 * via[None]) / .07) # radici sfumate, ognuna a un'altezza diversa
    p = A > .5; k = cv2.GaussianBlur(p.astype(np.float32), (0, 0), 5) + 1e-3; med = cv2.GaussianBlur(L * p, (0, 0), 5) / k; L = np.where(A > .25, L, med) # colore pieno fin sotto il bordo: niente aloni scuri
    L = np.clip(L / max(L[p].mean(), .05) * .5, .12, 1); L[N // 2:, 7 * w:] = .42; A[N // 2:, 7 * w:] = 1 # riquadro pieno: sottofondo
    cv2.imwrite(f'{D}/{out}.png', np.dstack([L, L, L, A * 1.])[..., :4] * 255); print(out, 'pieno per colonna', [round(float(A[:512, c * w:(c + 1) * w].mean()), 2) for c in range(8)])
ciocche('13', 'ciocche_capelli', .34); ciocche('14', 'ciocche_barba', .30)
b = cv2.imread(OCC).astype(np.float32); b = cv2.resize(b, (1024, 1024)); g = cv2.imread(f'{D}/15.png').astype(np.float32); H, W = g.shape[:2]
for i in range(6): # sei occhi: sclera calda e venata, iride fotografica, limbo sfumato
    cx, cy = (i % 3 + .5) * W / 3, (i // 3 + .5) * H / 2; cel = g[int(i // 3 * H / 2):int((i // 3 + 1) * H / 2), int(i % 3 * W / 3):int((i % 3 + 1) * W / 3)]; m = cel.mean(2) < 200; ys, xs = np.where(m); x0, x1, y0, y1 = *np.percentile(xs, (.1, 99.9)), *np.percentile(ys, (.1, 99.9)); o = b.copy(); o = o * np.array([.97, 1.02, 1.07]) * 1.10; Y, X = np.mgrid[0:1024, 0:1024].astype(np.float32)
    for ex, ey in ((495 / 700, 208 / 700), (203 / 700, 496 / 700)):
        dx, dy = X - ex * 1024, Y - ey * 1024; r = np.hypot(dx, dy) / (81.5 / 700 * 1024); ma = ((x0 + x1) / 2 + dx / (81.5 / 700 * 1024) * (x1 - x0) / 2 * .985).astype(np.float32), ((y0 + y1) / 2 + dy / (81.5 / 700 * 1024) * (y1 - y0) / 2 * .985).astype(np.float32); ir = cv2.remap(cel, *ma, cv2.INTER_AREA if 0 else cv2.INTER_LINEAR) * .82 * (1 - .55 * ss(.80, 1., r))[..., None]
        vic = r < 1.45; pul = np.array([176, 190, 205], np.float32); f = (ss(1.30, 1.05, r) * .85)[..., None]; o = np.where(vic[..., None], o * (1 - f) + pul * f, o); k = ss(1.05, .93, r)[..., None]; o = o * (1 - k) + ir * k
    cv2.imwrite(f'{D}/occhio_{i}.png', np.clip(o, 0, 255))
