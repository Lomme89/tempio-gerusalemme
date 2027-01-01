# Rivestimento di cedro a riquadri (1Re 7:7 "pannelli di cedro dal pavimento alle travi"; Ger 22:14): telaio rientrante a tre gradini,
# come le cornici del modellino di Khirbet Qeiyafa, e rosetta intagliata al centro. Un riquadro = 1,2 m. Il disegno della rosetta è illustrativo.
@pixel(units=120, out="high id u v")
def riquadro(x, y):
    ax, ay = abs(x - 60), abs(y - 60)
    e = 60 - max(ax, ay)                                  # distanza dal bordo del modulo
    h = 1.0
    for k in range(3):                                    # tre cornici, una dentro l'altra
        h -= 0.26 * smoothstep(e, 8.6 + k * 4.2, 9.4 + k * 4.2)
    r = sqrt(ax * ax + ay * ay)
    a = atan2(y - 60, x - 60)
    petalo = abs(cos(a * 4))
    bordo = 9 + 11 * sqrt(petalo)
    f = (1 - smoothstep(r, bordo - 1.6, bordo)) * smoothstep(r, 5.0, 6.4)
    vena = 1 - smoothstep(abs(sin(a * 4)) * r, 0.2, 1.1)
    h = max(h, 0.22 + f * (0.34 + 0.16 * petalo - 0.12 * vena))
    h = max(h, 0.22 + 0.5 * sqrt(max(0, 1 - r * r / 27)))
    anello = abs(r - 25)
    h = max(h, 0.22 + 0.24 * (1 - smoothstep(anello, 1.0, 1.9)))
    traverso = 1 if ay > ax else 0                        # le fibre seguono il pezzo: traverse orizzontali, montanti in piedi
    if e > 22:
        traverso = 0
        me = 5
    else:
        me = 1 + traverso * 2 + (1 if (y > 60 if traverso else x > 60) else 0)
    giunto = (1 - smoothstep(abs(ax - ay), 0.1, 0.5)) * (1 - smoothstep(e, 20, 22))
    return h - 0.10 * giunto, me, (y if traverso else x) / 120, traverso
q = riquadro()
ritto  = aniso_noise(scale=(90, 5), octaves=5, seed=3)
steso  = aniso_noise(scale=(5, 90), octaves=5, seed=4)
vena   = mix(ritto, steso, q.v)
largo  = mix(aniso_noise(scale=(22, 2), octaves=3, seed=5), aniso_noise(scale=(2, 22), octaves=3, seed=6), q.v)
own    = tile_random(q.id, seed=7).value
d      = fine_detail(id=q.id, size=0.02, specks=0.3, pits=0.25, seed=8)
w      = weather(q.high, id=q.id, amount=0.2, seed=9)
legno  = mix("#6e3f22", "#a9683c", vena.levels(0.25, 0.75)) * (0.78 + 0.3 * own) * (0.82 + 0.36 * largo)
material(relief=0.022, tile_size=1.2, base=surface(albedo=legno * (0.85 + 0.3 * d.tone), roughness=0.48 + 0.16 * vena, metallic=0, height=q.high + 0.03 * vena + 0.03 * d.height), layers=[
    layer("ombra", surface(albedo="#2c170c", roughness=0.75), mask=0.55 * w.grime),
])
