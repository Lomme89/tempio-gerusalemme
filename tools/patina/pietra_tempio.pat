# Pietra squadrata del tempio, 5 m: blocchi grandi già tagliati nella cava (1Re 6:7), giunti sottili come un capello, calcare chiaro, opera nuova.
@pixel(units=500, out="id edge high")
def blocchi(x, y):
    row = floor(y / 100)                                  # corsi da 1 m
    r = mod(row, 5)
    a = x / 166.667 + 0.5 * mod(r, 2) + 0.24 * rnd(r, 1, 3)
    c = floor(a)
    f = a - c
    lo, hi = 0.3 * (rnd(r, mod(c, 3), 5) - 0.5), 1 + 0.3 * (rnd(r, mod(c + 1, 3), 5) - 0.5)
    if f < lo:
        c, f = c - 1, f + 1
        lo, hi = 0.3 * (rnd(r, mod(c, 3), 5) - 0.5), 1 + 0.3 * (rnd(r, mod(c + 1, 3), 5) - 0.5)
    if f > hi:
        c, f = c + 1, f - 1
        lo, hi = 0.3 * (rnd(r, mod(c, 3), 5) - 0.5), 1 + 0.3 * (rnd(r, mod(c + 1, 3), 5) - 0.5)
    me = r * 3 + mod(c, 3) + 1
    ex = min(f - lo, hi - f) * 166.667
    ey = min(y - row * 100, row * 100 + 100 - y)
    e = min(ex, ey) - 0.45 + 0.35 * fbm(x, y, 5, 5, 7, 4, 0.55)
    chip = smoothstep(fbm(x, y, 14, 14, 9, 4), 0.34, 0.5) * (1 - smoothstep(e, 0.5, 4))
    margine = 1 - smoothstep(e, 7, 8.5)                   # bordo rifinito a scalpello lungo i lati
    face = 0.5 + 0.16 * fbm(x, y, 40, 40, 20, 6, 0.55) + 0.1 * (rnd(me, 1, 5) - 0.5)
    return me, e, smoothstep(e, -0.4, 0.8) * (face + 0.1 * (1 - margine) - 0.25 * chip)
s = blocchi()
d = fine_detail(id=s.id, size=0.018, specks=0.45, pits=0.5, cracks=0.1, seed=12)
swell = fbm(freq=5, octaves=6, gain=0.6, seed=13)
tool  = aniso_noise(scale=(120, 14), octaves=3, seed=14)
w = weather(s.high, id=s.id, amount=0.16, wear=0.2, run_length=0.14, seed=15)
joint = 1 - s.edge.smoothstep(-0.2, 0.7)
stone = palette(id=s.id, colors=[(0, "#dccfb6"), (0.35, "#e6dcc6"), (0.65, "#d6c6a8"), (0.88, "#cdb893")], size=0.14, seed=16)
h = s.high + 0.09 * tool + 0.10 * d.height
material(relief=0.02, tile_size=5, base=surface(albedo=mix(stone * (0.74 + 0.52 * d.tone) * (0.9 + 0.2 * swell), "#7d6b4f", 0.75 * joint), roughness=0.66 + 0.22 * d.tint + 0.1 * swell, metallic=0, height=h), layers=[
    layer("patina", surface(albedo="#a88f68", roughness=0.9), mask=0.28 * w.grime + 0.2 * w.runs),
])
