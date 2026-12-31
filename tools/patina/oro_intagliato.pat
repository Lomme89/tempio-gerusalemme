# Pareti interne: cedro intagliato con cherubini, palme e fiori e rivestito d'oro (1Re 6:18, 29; 2Cr 3:5, 7).
# Un riquadro = 10 x 10 cubiti (4,45 m), 100 unità = 10 cubiti. Il disegno delle figure è una libera interpretazione.
@helper
def step_in(t):
    return smoothstep(t, 0.02, 0.1)

@pixel(units=100, out="high deep")
def intaglio(x, y):
    h = 0
    # --- palma, asse x = 25
    px = x - 25
    tw = 1.5 + 0.9 * smoothstep(y, 40, 86)
    if y > 38 and y < 87:
        t = 1 - smoothstep(abs(px), tw - 0.7, tw)
        h = max(h, t * (0.75 + 0.25 * abs(sin(y * 1.25 + abs(px) * 0.8))) * sqrt(max(0, 1 - (px / (tw + 0.6)) * (px / (tw + 0.6)))))
    for i in range(11):
        a = (i - 5) * 0.36
        ex, ey = 25 + sin(a) * 21, 38 - cos(a) * 19 + abs(a) * abs(a) * 5.5
        mx, my = 25 + sin(a) * 11, 38 - cos(a) * 15
        d1, t1 = line(x, y, 25, 38, mx, my)
        d2, t2 = line(x, y, mx, my, ex, ey)
        s = t1 * 0.5
        d = d1
        if d2 < d1:
            s, d = 0.5 + 0.5 * t2, d2
        wide = 0.5 + 2.5 * sin(3.1416 * clamp(s * 0.93 + 0.05, 0, 1))
        leaf = (1 - smoothstep(d, wide - 0.8, wide)) * (0.55 + 0.45 * abs(sin(s * 46 + d * 1.1)))
        rib = 1 - smoothstep(d, 0.12, 0.5)
        h = max(h, max(leaf * 0.72, rib * 0.95))
    for k in range(2):
        cx = 25 + (k * 2 - 1) * 3.4
        r = sqrt((x - cx) * (x - cx) + (y - 42.5) * (y - 42.5) * 0.45)
        h = max(h, (1 - smoothstep(r, 1.6, 2.5)) * (0.7 + 0.3 * abs(sin(x * 3) * sin(y * 2.4))))
    # --- cherubino, asse x = 75
    qx = x - 75
    ax = abs(qx)
    for i in range(10):                                   # ali spiegate: un ventaglio di penne dalla spalla
        a = 0.62 + i * 0.245
        long = min(17.5 / max(sin(a), 0.38), 40)
        d, t = line(ax, y, 3.4, 36, 3.4 + sin(a) * long, 36 - cos(a) * long)
        wide = 0.5 + 1.75 * sqrt(max(0, sin(3.1416 * clamp(t * 0.8 + 0.16, 0, 1))))
        pen = (1 - smoothstep(d, wide - 0.6, wide)) * (0.42 + 0.02 * i + 0.1 * abs(sin(t * 60 - d * 2)))
        h = max(h, max(pen, (1 - smoothstep(d, 0.1, 0.45)) * (0.7 + 0.02 * i) * step_in(t)))
    r = sqrt((ax - 6.5) * (ax - 6.5) + (y - 37.5) * (y - 37.5) * 0.55)
    h = max(h, (1 - smoothstep(r, 3.4, 5)) * (0.74 + 0.1 * abs(sin(ax * 2.2) * sin(y * 1.8))))   # piume corte sulla spalla
    if y > 32 and y < 87:
        bw = 5.6 - 1.7 * smoothstep(y, 33, 47) + 5.2 * smoothstep(y, 47, 87) + 0.25 * sin(qx * 2)
        round_ = sqrt(max(0, 1 - (qx / bw) * (qx / bw)))
        fold = 0.12 * sin(qx * (3.4 - 1.6 * smoothstep(y, 47, 87))) * smoothstep(y, 48, 56)
        if ax < bw:
            h = max(h, 0.62 + 0.3 * round_ + fold)
    db, tb = line(x, y, 70.6, 47.5, 79.4, 47.5)
    h = max(h, (1 - smoothstep(db, 0.8, 1.3)) * 0.98)     # cintura
    d1, t1 = line(ax, y, 5.0, 36, 6.4, 44)
    d2, t2 = line(ax, y, 6.4, 44, 1.2, 41.5)
    h = max(h, 1 - smoothstep(min(d1, d2), 1.1, 1.8))     # braccia raccolte sul petto
    r = sqrt(qx * qx + (y - 26) * (y - 26) * 0.7)
    h = max(h, (1 - smoothstep(r, 3.1, 4.3)) * 0.85)      # capelli
    r = sqrt(qx * qx * 1.25 + (y - 26.6) * (y - 26.6) * 0.72)
    face = 1 - smoothstep(r, 2.2, 2.9)
    h = max(h, face * (0.97 - 0.12 * (1 - smoothstep(sqrt((ax - 1.05) * (ax - 1.05) + (y - 26) * (y - 26)), 0.25, 0.6))))
    # --- fascia di fiori sbocciati e zucche in alto e in basso, catenella
    bx = mod(x, 12.5) - 6.25
    by = y - 6
    r, a = sqrt(bx * bx + by * by), atan2(by, bx)
    petal = 3.9 * (0.72 + 0.28 * abs(cos(a * 4)))
    h = max(h, (1 - smoothstep(r, petal - 0.7, petal)) * (0.45 + 0.4 * smoothstep(r, 0.8, 3)))
    h = max(h, (1 - smoothstep(r, 0.8, 1.3)) * 0.95)
    gx = mod(x + 6.25, 12.5) - 6.25
    r = sqrt(gx * gx * 1.7 + by * by * 0.7)
    h = max(h, (1 - smoothstep(r, 1.3, 2.4)) * (0.8 + 0.12 * cos(gx * 5)))
    cx = mod(x, 2.5) - 1.25
    r = abs(sqrt(cx * cx + (y - 93.5) * (y - 93.5) * 1.6) - 0.95)
    h = max(h, (1 - smoothstep(r, 0.2, 0.5)) * 0.7)
    for k in range(4):
        yy = 1.0
        if k == 1:
            yy = 11.2
        if k == 2:
            yy = 89.8
        if k == 3:
            yy = 97.4
        h = max(h, (1 - smoothstep(abs(y - yy), 0.45, 0.85)) * 0.8)
    return h, 1 - smoothstep(h, 0.02, 0.4)

s    = intaglio()
beat = fbm(freq=60, octaves=4, seed=51)
wide = fbm(freq=5, octaves=4, seed=52)
form = s.high.blur(0.0012)
low  = cavity(form, radius=0.012)
col  = palette(colors=["#f0c062", "#e9b552", "#f5cb74", "#dfa646"], size=0.2, seed=53)
material(relief=0.012, tile_size=4.45, base=surface(albedo=mix(col, "#8a5520", 0.5 * (1 - low) + 0.12 * s.deep), roughness=(0.24 + 0.18 * beat + 0.2 * s.deep).clamp(0.1, 1), metallic=1, height=0.9 * form + 0.035 * beat + 0.05 * wide))
