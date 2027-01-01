# Tessuto di lana a fasce blu, porpora e cremisi con rosette e denti di lupo (le tinte di 2Cr 2:7, 14), 1,6 m. Disegno illustrativo.
@pixel(units=160, out="col filo bianco")
def disegno(x, y):
    nx, ny = floor(x * 2) / 2, floor(y * 2) / 2           # il disegno va a passi di filo
    f = mod(ny, 80)
    c = 0
    if f < 6 or (f > 34 and f < 40):
        c = 1
    if f >= 6 and f <= 34:                                 # denti di lupo
        t = abs(mod(nx, 16) - 8)
        c = 2 if t < (f - 6) * 0.29 else 0
        r = sqrt((mod(nx, 16) - 8) * (mod(nx, 16) - 8) + (f - 27) * (f - 27))
        if r < 2.6:
            c = 3
    if f >= 40:
        px, py = mod(nx, 40) - 20, f - 60
        r = sqrt(px * px + py * py)
        a = atan2(py, px)
        c = 2
        if r < 14:
            c = 1
        if r < 6 + 6.5 * abs(cos(a * 4)):
            c = 3
        if r < 4:
            c = 0
    su = sin(x * 6.2832 * 2) * sin(y * 6.2832 * 2)
    return c, su, 1 if c == 3 else 0
t = disegno()
n = fbm(freq=30, octaves=5, seed=2)
usura = fbm(freq=4, octaves=6, seed=3)
tinta = mix(mix(mix("#7d1523", "#b08a46", (t.col - 0).clamp(0, 1)), "#26356e", (t.col - 1).clamp(0, 1)), "#e0cfa8", (t.col - 2).clamp(0, 1))
material(relief=0.0035, tile_size=1.6, base=surface(albedo=tinta * (0.62 + 0.5 * n) * (0.85 + 0.3 * usura) * (0.9 + 0.12 * t.filo), roughness=0.93, metallic=0, height=0.5 + 0.25 * t.filo + 0.25 * n))
