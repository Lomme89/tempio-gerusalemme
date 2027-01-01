"""Rende le ricette con Patina e scrive asset/texture/<nome>_{col,nor,arm}.webp (arm = AO, ruvidità, altezza; il metallo è costante per materiale).
Uso: uv run --project <clone di patina-toolset> python tools/patina/pack.py [nomi...]"""
import re, subprocess, sys, tempfile, pathlib
import numpy as np
from PIL import Image
def sfoca(a, r):  # media su finestra, con i bordi che si ripetono
    r = min(r, len(a) // 3)
    for asse in (0, 1):
        c = np.cumsum(np.concatenate([a.take(range(-r - 1, 0), asse), a, a.take(range(r), asse)], asse, dtype=np.float64), asse); n = a.shape[asse]
        a = (c.take(range(2 * r + 1, 2 * r + 1 + n), asse) - c.take(range(n), asse)) / (2 * r + 1)
    return a
QUI = pathlib.Path(__file__).parent; OUT = QUI.parent.parent / "asset" / "texture"; OUT.mkdir(parents=True, exist_ok=True)
LATO = {**{k: 1024 for k in ("coccio", "vimini", "tela", "ramo", "argilla", "basalto", "paglia", "pane", "manto", "avorio", "cedro_riquadri", "tappeto")}, "rame": 1024, "oro": 1024, "cedro": 1024, "casa": 1024}
for nome in sys.argv[1:] or [p.stem for p in sorted(QUI.glob("*.pat"))]:
    with tempfile.TemporaryDirectory() as t:
        subprocess.run(["patina", "export", str(QUI / f"{nome}.pat"), "--profile", "png", "--size", str(LATO.get(nome, 2048)), "-o", t], check=True, stdout=subprocess.DEVNULL)
        f = lambda k: Image.open(f"{t}/{nome}_{k}.png")
        L = lambda k: (lambda im: im.point(lambda v: v / 257).convert("L") if im.mode.startswith("I") else im.convert("L"))(f(k))
        f("albedo").convert("RGB").save(OUT / f"{nome}_col.webp", quality=88)
        f("normal").convert("RGB").save(OUT / f"{nome}_nor.webp", quality=92)
        # Occlusione dalle altezze a tre raggi; ruvidità più alta nelle cavità, più bassa dove mani e piedi levigano
        testo = (QUI / f"{nome}.pat").read_text(encoding="utf8"); num = lambda k: float(re.search(k + r"=([\d.]+)", testo)[1])
        h = np.asarray(f("height"), np.float64) / 65535; px = h.shape[0] / num("tile_size"); ao = np.ones_like(h); cavo = np.zeros_like(h)
        for r in (.012, .04, .12):
            d = (sfoca(sfoca(h, max(1, int(r * px))), max(1, int(r * px))) - h) * num("relief") / r; ao *= 1 / (1 + 2.2 * np.maximum(d, 0)); cavo += d
        ao = np.minimum(ao, np.asarray(L("ao")) / 255); lum = np.asarray(f("albedo").convert("L")) / 255; lum = lum - sfoca(lum, max(1, int(.25 * px)))
        ruv = np.clip(np.asarray(L("roughness")) / 255 + .22 * np.clip(cavo, -.6, .8) - .25 * lum, .06, 1)
        Image.fromarray((np.stack([ao, ruv, h], -1) * 255 + .5).astype(np.uint8)).save(OUT / f"{nome}_arm.webp", quality=92)
        print(f"{nome}: ao {ao.mean():.2f}±{ao.std():.2f} ruv {ruv.mean():.2f}±{ruv.std():.2f}")
    print(nome, "ok", flush=True)
