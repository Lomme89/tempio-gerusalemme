"""Scheletro, braccia e prese delle figure (usato da persone.py). Il corpo guarda -y, x+ = sinistra della figura, metri.
- Gomito: cinematica inversa a due ossa; la cerniera resta quella anatomica del modello a riposo (già piegato di 46 gradi).
- Avambraccio: la rotazione del polso si distribuisce dal gomito al polso, come il radio che gira attorno all'ulna; così il polso non si strozza.
- Spalla: oltre i 30 gradi di alzata la clavicola segue il braccio (ritmo scapolo-omerale, circa un terzo).
- Dita: ognuna con le sue tre articolazioni; l'ultima falange si piega 2/3 della media (rapporto misurato: circa 0,7). Dal dito indice al mignolo la piega cresce.
- Presa: partendo aperta, ogni falange si chiude finché tocca l'oggetto (chiusura a contatto, come nei simulatori di presa).
Fonti: docs/FONTI.md, "Pose e mani"."""
import math, numpy as np
from mathutils import Vector as V, Matrix as M, Quaternion as Q
from mathutils.bvhtree import BVHTree
OSSA = [('bacino', None, 'bacino', 'petto'), ('petto', 'bacino', 'petto', 'collo'), ('collo', 'petto', 'collo', 'testa'), ('testa', 'collo', 'testa', 'cima')]
for s in 'LR': OSSA += [(n + s, p if p in ('petto', 'bacino') else p + s, a + s, b + s) for n, p, a, b in [('clavicola', 'petto', 'sterno', 'spalla'), ('braccio', 'clavicola', 'spalla', 'gomito'), ('avambraccio', 'braccio', 'gomito', 'polso'), ('mano', 'avambraccio', 'polso', 'nocca'), ('dita', 'mano', 'nocca', 'dito'), ('punte', 'dita', 'dito', 'punta'), ('coscia', 'bacino', 'anca', 'ginocchio'), ('stinco', 'coscia', 'ginocchio', 'caviglia'), ('piede', 'stinco', 'caviglia', 'piede')]]
CAPO = {x[0]: x[2] for x in OSSA}; PADRE = {x[0]: x[1] for x in OSSA}
MAPPA = [('spine_02', 'petto'), ('spine_03', 'petto'), ('clavicle', 'clavicola'), ('pelvis', 'bacino'), ('spine_01', 'bacino'), ('Root', 'bacino'), ('neck', 'collo'), ('head', 'testa'), ('upperarm', 'braccio'), ('lowerarm', 'avambraccio'), ('hand', 'mano'), ('thumb', 'mano'), ('thigh', 'coscia'), ('calf', 'stinco'), ('foot', 'piede'), ('ball', 'piede')]
DITA = ('index', 'middle', 'ring', 'pinky')
# prese: piega di nocche (m) e seconde falangi (p) in gradi, dall'indice al mignolo; apri = ventaglio rispetto al riposo; pollice: opposizione, accostamento, pieghe
PRESE = dict(
    riposo=dict(m=(24, 30, 35, 40), p=(30, 36, 40, 42), apri=.25, pol=(22, 16, 12, 14)),
    morbido=dict(m=(42, 48, 52, 56), p=(58, 62, 64, 64), apri=.15, pol=(42, 14, 22, 24)),
    pugno=dict(m=(62, 68, 72, 76), p=(84, 88, 90, 90), apri=.1, pol=(52, 16, 30, 34)),
    piatta=dict(m=(8, 9, 10, 12), p=(10, 10, 12, 14), apri=.45, pol=(8, 8, 6, 8)),
    aperta=dict(m=(0, 0, 0, 0), p=(8, 8, 8, 8), apri=.32, pol=(38, 0, 4, 4)))
def osso_di(n):
    l = {'_l': 'L', '_r': 'R'}.get(n[-2:], '')
    if n.startswith(DITA): return ('dita' if '_01_' in n else 'punte') + l
    return next((b + (l if b not in ('petto', 'bacino', 'collo', 'testa') else '') for a, b in MAPPA if n.startswith(a)), None)
n_ = lambda a: np.asarray(a, float) / max(1e-9, np.linalg.norm(a))
def rot(a, b): return np.array(V(a).rotation_difference(V(b)).to_matrix())
def giro(asse, a): return np.array(M.Rotation(a, 3, V(asse)))
def base(d, h): d = n_(d); h = np.asarray(h, float); h = n_(h - d * (h @ d)); return np.column_stack([d, h, np.cross(d, h)])
def torsione(R, asse): q = V(asse); k = M(R.tolist()).to_quaternion(); a = 2 * math.atan2(V((k.x, k.y, k.z)).dot(q), k.w); return (a + math.pi) % (2 * math.pi) - math.pi
def quat(R): return M(R.tolist()).to_quaternion()
def piega(a, b, asse): return math.atan2(np.cross(a, b) @ asse, a @ b)
class Schel:
    def __init__(s, B, fig): # B: nome dell'osso -> (testa, coda) a riposo
        c = {}; h = lambda n: B[n][0]; s.fig = fig; s.palmo = {}; s.dita = {}; s.lato = {}
        c.update(bacino=h('pelvis'), petto=h('spine_02'), collo=np.array([0, h('neck_01')[1], (h('neck_01')[2] + h('clavicle_l')[2]) / 2]), testa=h('head'), cima=B['head'][1])
        for l, q in (('L', '_l'), ('R', '_r')):
            m = lambda i, e: np.mean([B[f'{d}_0{i}{q}'][e] for d in DITA], axis=0)
            c.update({'sterno' + l: h('clavicle' + q), 'spalla' + l: h('upperarm' + q), 'gomito' + l: h('lowerarm' + q), 'polso' + l: h('hand' + q), 'nocca' + l: m(1, 0), 'dito' + l: m(2, 0), 'punta' + l: m(3, 1), 'anca' + l: h('thigh' + q), 'ginocchio' + l: h('calf' + q), 'caviglia' + l: h('foot' + q), 'piede' + l: h('ball' + q)})
            lat = h('index_01' + q) - h('pinky_01' + q); a = n_(np.cross(c['nocca' + l] - c['polso' + l], lat)); s.palmo[l] = a if a @ np.array([-1 if l == 'L' else 1, 0, -.6]) > 0 else -a; s.lato[l] = n_(lat)
            s.dita[l] = {d: [np.array(h(f'{d}_0{i}{q}')) for i in (1, 2, 3)] + [np.array(B[f'{d}_03{q}'][1])] for d in DITA + ('thumb',)}
        s.c = c; s.Lo = {}; s.Ld = {}; s.pronto = False
    def pesi(s, W_, gruppi): # W_: per vertice, lista di (gruppo, peso)
        W = np.zeros((len(W_), len(OSSA))); ix = {x[0]: i for i, x in enumerate(OSSA)}; fi = {}; s.FI = []
        for l, q in (('L', '_l'), ('R', '_r')):
            for d in DITA + ('thumb',):
                for i in range(3): fi[f'{d}_0{i + 1}{q}'] = len(s.FI); s.FI.append((l, d, i))
        F = np.zeros((len(W_), len(s.FI))); gi = {i: ix[osso_di(n)] for i, n in gruppi.items() if osso_di(n)}; gf = {i: fi[n] for i, n in gruppi.items() if n in fi}
        for v, l in enumerate(W_):
            for g, w in l:
                if g in gi: W[v, gi[g]] += w
                if g in gf: F[v, gf[g]] += w
        t = W.sum(1); print('  vertici senza osso', int((t < 1e-4).sum())); W[t < 1e-4, 0] = 1; t = W.sum(1, keepdims=True); s.F = F / t; s.W = W / t
        s.P = s.W.copy() # pesi delle ossa grosse senza la parte che va alle singole dita
        for l in 'LR': s.P[:, ix['dita' + l]] = s.P[:, ix['punte' + l]] = 0; s.P[:, ix['mano' + l]] -= s.F[:, [i for i, x in enumerate(s.FI) if x[0] == l and x[1] == 'thumb']].sum(1)
        return s.W
    # ---- posa finale: prima busto e gambe, poi le mani sugli oggetti
    def busto(s, v=None, f=None):
        s.G, s.T = {}, {}; posa = s.fig['posa']
        for n, p, a, b in OSSA:
            if n[:-1] in ('braccio', 'avambraccio', 'mano', 'dita', 'punte', 'clavicola'): continue
            s._osso(n, rot(n_(s.G[p] @ n_(s.c[b] - s.c[a]) if p else s.c[b] - s.c[a]), n_(posa[n])) @ (s.G[p] if p else np.eye(3)) if n in posa else s.G[p] if p else np.eye(3))
        if v is not None: # il corpo già in posa, senza braccia: per appoggiarci le mani
            ix = [i for i, x in enumerate(OSSA) if x[0] in s.G]; br = s.W[:, [i for i in range(len(OSSA)) if i not in ix and not OSSA[i][0].startswith('clavicola')]].sum(1); w = s.W.copy(); w[:, 1] += br
            for i, x in enumerate(OSSA):
                if x[0].startswith('clavicola'): w[:, 1] += w[:, i]
            q = sum(w[:, i:i + 1] * ((v - s.c[CAPO[OSSA[i][0]]]) @ s.G[OSSA[i][0]].T + s.T[OSSA[i][0]]) for i in ix); s.suolo = q[:, 2].min(); s.pelle = BVHTree.FromPolygons([V(x) for x in q], [x for x in f if br[list(x)].max() < .05])
    def _osso(s, n, R):
        p = PADRE[n]; s.G[n] = R; a = s.c[CAPO[n]]; s.T[n] = a if p is None else s.T[p] + s.G[p] @ (a - s.c[CAPO[p]])
    def tocca(s, da, verso, bvh=None): # primo punto incontrato e normale
        h = (bvh or s.pelle).ray_cast(V(da), V(verso).normalized(), 3.); assert h[0] is not None, ('nessun contatto', da, verso); return np.array(h[0]), np.array(h[1])
    def braccia(s, mani):
        k = s.fig['k']; posa = s.fig['posa']
        for l, sg in (('L', 1), ('R', -1)):
            m = mani.get(l, {}); S, E, P = (s.c[x + l] for x in ('spalla', 'gomito', 'polso')); u0, f0 = n_(E - S), n_(P - E); h0 = n_(np.cross(u0, f0)); d0 = n_(s.c['nocca' + l] - P); n0 = s.palmo[l]; La, Lb = np.linalg.norm(E - S), np.linalg.norm(P - E)
            dm, nm = (np.asarray(m[x], float) for x in ('dir', 'palmo')); Rm = base(dm, nm) @ base(d0, n0).T; s._osso('clavicola' + l, s.G['petto'])
            for _ in range(3):
                Sp = s.T['clavicola' + l] + s.G['clavicola' + l] @ (S - s.c['sterno' + l])
                if 'p' in m: # due ossa: il gomito sta sul cerchio possibile, dalla parte indicata
                    w = np.asarray(m['p']) - Rm @ ((P + s.c['nocca' + l]) / 2 + n0 * .016 * k - P); D = w - Sp; L = np.linalg.norm(D)
                    if L > .995 * (La + Lb): print('  ! braccio', l, 'corto di', round((L - .995 * (La + Lb)) * 100, 1), 'cm') if _ == 2 else None; L = .995 * (La + Lb)
                    D = n_(D); co = np.clip((La * La + L * L - Lb * Lb) / (2 * La * L), -1, 1); g = np.asarray(m['gomito'], float); g = n_(g - D * (g @ D)); du = D * co + g * math.sqrt(1 - co * co); df = n_(D * L - du * La)
                else: du, df = n_(m['braccio']), n_(m['avambraccio'])
                alz = math.degrees(math.acos(np.clip(-du[2], -1, 1))); s._osso('clavicola' + l, giro((0, 1, 0), -sg * math.radians(min(22, max(0, alz - 30) * .30))) @ s.G['petto'])
            h = np.cross(du, df); h = h if np.linalg.norm(h) > .06 else s.G['petto'] @ h0
            s._osso('braccio' + l, base(du, h) @ base(u0, h0).T); s._osso('avambraccio' + l, base(df, h) @ base(f0, h0).T); s._osso('mano' + l, Rm)
            R = s.G['avambraccio' + l].T @ Rm; t = math.degrees(torsione(R, f0)); pol = math.degrees(math.acos(np.clip(n_(Rm @ d0) @ n_(s.G['avambraccio' + l] @ f0), -1, 1))); gom = math.degrees(math.acos(np.clip(du @ df, -1, 1))); print(f'  braccio {l}: alzata {alz:.0f} gomito {gom:.0f} rotazione {t:.0f} polso {pol:.0f}' + (' !' if abs(t) > 95 or pol > 65 or gom > 150 else ''))
            s._dita(l, m.get('presa', 'riposo'), m.get('su'), m.get('agio', .0), k)
        G = s.G; s.Lo = {n: quat((G[PADRE[n]].T if PADRE[n] else np.eye(3)) @ G[n]) for n in G}; s.pronto = True
    def _dita(s, l, presa, su, agio, k):
        P = PRESE[presa]; n0 = s.palmo[l]; lat = s.lato[l]; Rm = s.G['mano' + l]; Tm = s.T['mano' + l]; c0 = s.c['polso' + l]; D = s.dita[l]; u = n_(s.c['nocca' + l] - c0); rad = math.radians
        vm = n_(D['middle'][1] - D['middle'][0]); vent = {d: piega(n_(vm - n0 * (vm @ n0)), n_((D[d][1] - D[d][0]) - n0 * ((D[d][1] - D[d][0]) @ n0)), n0) for d in DITA}
        def catena(d, L): # matrici e giunti delle tre falangi
            p = D[d]; R = Rm; T = Tm + Rm @ (p[0] - c0); o = []
            for i in range(3): R = R @ L[i]; o.append((R, T)); T = T + R @ (p[i + 1] - p[i])
            return o, T
        def libero(d, L, i, r): # la falange i non entra nell'oggetto
            o, T = catena(d, L); a = o[i][1]; b = o[i + 1][1] if i < 2 else T
            for t in (.35, .65, 1. if i == 2 else .9):
                q = V(a + (b - a) * t); w = su.find_nearest(q)
                if w[0] is not None and ((q - w[0]).dot(w[1]) < r if (q - w[0]).length < .05 else False): return False
            return True
        for j, d in enumerate(DITA):
            p = D[d]; d1, d2, d3 = (n_(p[i + 1] - p[i]) for i in range(3)); ax = n_(np.cross(d1, n0)); r1, r2, r3 = math.asin(np.clip(d1 @ n0, -1, 1)), piega(d1, d2, ax), piega(d2, d3, ax); ap = giro(n0, vent[d] * (P['apri'] - 1))
            leva = lambda m, q, e=None: [giro(ax, rad(m) - r1) @ ap, giro(ax, rad(q) - r2), giro(ax, rad(e if e is not None else q * 2 / 3) - r3)]
            m, q, e = P['m'][j], P['p'][j], None
            if su: # chiusura a contatto
                r = (.0085 if j < 3 else .0075) * k + agio; m = m0 = -12.; q = 4.
                while m < 84 and all(libero(d, leva(m + 2, q), i, r) for i in range(3)): m += 2
                while q < 104 and all(libero(d, leva(m, q + 2, q * .5), i, r) for i in (1, 2)): q += 2
                e = q * .5
                while e < max(12, q * .72) and libero(d, leva(m, q, e + 2), 2, r): e += 2
            L = leva(m, q, e); s.Ld[l, d] = [quat(x) for x in L]
        p = D['thumb']; d1, d2, d3 = (n_(p[i + 1] - p[i]) for i in range(3)); opp, acc, a, b = P['pol']; ao = n_(np.cross(lat, n0)); ac = n_(np.cross(d1, u)); verso = n_(-lat * .8 + n0 * .45); ax = n_(np.cross(d2, verso))
        leva = lambda o, x, y: [giro(ao, rad(o)) @ giro(ac, rad(acc)), giro(ax, rad(x)), giro(ax, rad(y))]
        if su:
            r = .0100 * k + agio; opp = max(opp, 30); a = b = -8.
            while opp > 0 and not all(libero('thumb', leva(opp, a, b), i, r) for i in (1, 2)): opp -= 4
            while a < 46 and all(libero('thumb', leva(opp, a + 2, b), i, r) for i in (1, 2)): a += 2
            while b < 56 and libero('thumb', leva(opp, a, b + 2), 2, r): b += 2
        s.Ld[l, 'thumb'] = [quat(x) for x in leva(opp, a, b)]
    def matrici(s, t): # t 0..1 dalla posa di riposo a quella voluta: ogni giunto gira con continuità
        I = Q(); R, T = {}, {}; s.tor = {}; s.R, s.T = R, T
        for n, p, a, b in OSSA:
            if n[:-1] in ('dita', 'punte'): continue
            L = np.array(I.slerp(s.Lo[n], t).to_matrix()); R[n] = (R[p] if p else np.eye(3)) @ L; T[n] = s.c[a] if p is None else T[p] + R[p] @ (s.c[a] - s.c[CAPO[p]])
            if n[:-1] in ('braccio', 'mano'): q = s.c['gomito' + n[-1]] - s.c['spalla' + n[-1]] if n[0] == 'b' else s.c['polso' + n[-1]] - s.c['gomito' + n[-1]]; s.tor[n] = torsione(L, n_(q))
        s.RF, s.TF = [None] * len(s.FI), [None] * len(s.FI)
        for i, (l, d, j) in enumerate(s.FI):
            P = s.dita[l][d]; A, B, c = (R['mano' + l], T['mano' + l], s.c['polso' + l]) if j == 0 else (s.RF[i - 1], s.TF[i - 1], P[j - 1]); s.TF[i] = B + A @ (P[j] - c); s.RF[i] = A @ np.array(I.slerp(s.Ld[l, d][j], t).to_matrix())
        for l in 'LR':
            i = s.FI.index((l, 'middle', 0))
            for n, j in (('dita', i), ('punte', i + 1)): R[n + l] = s.RF[j]; T[n + l] = s.TF[j] + s.RF[j] @ (s.c[CAPO[n + l]] - s.dita[l]['middle'][j - i])
        return R, T
    def posa(s, v, W, t):
        R, T = s.matrici(t); o = np.zeros_like(v)
        for i, (n, p, a, b) in enumerate(OSSA):
            x = v - s.c[a]
            if n[:-1] in ('braccio', 'avambraccio'): # torsione distribuita lungo l'osso
                q = s.c[b] - s.c[a]; L = np.linalg.norm(q); q = q / L; f = x @ q / L; an = np.clip(f, 0, 1) * s.tor['mano' + n[-1]] if n[0] == 'a' else -(1 - np.clip(f / .7, 0, 1)) * s.tor[n] * .85; co, se = np.cos(an)[:, None], np.sin(an)[:, None]; x = x * co + np.cross(q, x) * se + q * (x @ q)[:, None] * (1 - co)
            o += s.P[:, i:i + 1] * (x @ R[n].T + T[n])
        for i, (l, d, j) in enumerate(s.FI): o += s.F[:, i:i + 1] * ((v - s.dita[l][d][j]) @ s.RF[i].T + s.TF[i])
        return o
    def punto(s, osso, p): R = s.R if s.pronto else s.G; return R[osso] @ (np.asarray(p, float) - s.c[CAPO[osso]]) + s.T[osso]
