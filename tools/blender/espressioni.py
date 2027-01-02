"""Porta le espressioni (persone.py con ESPR=1) sui vertici dei GLB già pubblicati: espressioni.py <npz> <f32> <uscita>
f32: per ogni vertice della maglia `pelle`, nell'ordine in cui la legge il sito, x y z e alfa del colore.
Uscita, per figura: n (u32), 6 scale (f32), n indici (u16, pari), n*18 spostamenti (i8): sorride, parla, fronte, palpebre, base (correzione di viso e occhi, applicata una volta), zigomi (sostituisce la variazione storta dei GLB)."""
import sys, os, glob, struct, numpy as np
from scipy.spatial import cKDTree
A, B, C = sys.argv[1:4]
for p in sorted(glob.glob(os.path.join(A, '*_espr.npz'))):
    t = os.path.basename(p)[:-9]; z = np.load(p); gira = lambda q: np.c_[q[:, 0], q[:, 2], -q[:, 1]]; g = np.fromfile(os.path.join(B, t + '.f32'), 'f4').reshape(-1, 4); d, i = cKDTree(gira(z['v'])).query(g[:, :3]); pelle = g[:, 3] > .1
    D = np.stack([gira(z[n])[i] for n in ('sorride', 'parla', 'fronte', 'palpebre', 'base', 'zigomi')], 1); D[~pelle] = 0; do, io = cKDTree(gira(z['occhi'])).query(g[~pelle, :3]); D[~pelle, 4] = gira(z['occhi_base'])[io]; ix = np.where(np.abs(D).max((1, 2)) > 5e-5)[0]; s = np.abs(D).max((0, 2)); q = np.round(D[ix] / s[None, :, None] * 127).astype('i1'); n = len(ix); u = ix.astype('<u2'); u = np.r_[u, np.zeros(n % 2, '<u2')]
    open(os.path.join(C, t + '.espr'), 'wb').write(struct.pack('<I6f', n, *s) + u.tobytes() + q.tobytes()); print(t, 'occhi mm', round(float(do.max()) * 1000, 2), 'scarto mm', round(float(np.percentile(d[pelle], 99.5)) * 1000, 2), 'max', round(float(d[pelle].max()) * 1000, 2), 'punti', n, 'di', len(g), 'KB', os.path.getsize(os.path.join(C, t + '.espr')) // 1024)
