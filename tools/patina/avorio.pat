# Avorio intagliato (1Re 10:18; Sl 45:8; 1Re 22:39), un registro di rosette, come negli intarsi trovati a Gerusalemme (Givati), e uno di palmette, come negli avori levantini di Nimrud e Samaria. 0,30 m, due registri.
@pixel(units=100, out="high fondo")
def fregio(x, y):
    yy = mod(y, 50)
    xx = mod(x + 12.5 * floor(y / 50), 25) - 12.5
    h = 0.25
    filo = min(yy, 50 - yy)
    h = max(h, 0.9 * (1 - smoothstep(filo, 2.6, 3.4)))    # listelli fra i registri
    perla = sqrt((mod(x, 5) - 2.5) * (mod(x, 5) - 2.5) + (min(abs(yy - 6.3), abs(yy - 43.7))) * (min(abs(yy - 6.3), abs(yy - 43.7))))
    h = max(h, 0.25 + 0.5 * sqrt(max(0, 1 - perla * perla / 3.2)))
    palma = h
    for i in range(7):                                    # palmetta: sette foglie dal calice
        a = (i - 3) * 0.42
        lungo = 20 - 1.3 * abs(i - 3)
        d, t = line(xx, yy, 0, 33, sin(a) * lungo * 0.62, 33 - cos(a) * lungo)
        largo = 0.5 + 1.9 * sqrt(sin(3.1416 * clamp(t * 0.9 + 0.08, 0, 1)))
        palma = max(palma, 0.25 + 0.55 * (1 - smoothstep(d, largo - 0.8, largo)) * (1 - 0.35 * (1 - smoothstep(d, 0.1, 0.55))))
    for s in [-1, 1]:                                     # volute ai lati del calice
        r = sqrt((xx - s * 5.6) * (xx - s * 5.6) + (yy - 35.5) * (yy - 35.5))
        palma = max(palma, 0.25 + 0.55 * (1 - smoothstep(abs(r - 2.9), 0.7, 1.3)))
        palma = max(palma, 0.25 + 0.55 * (1 - smoothstep(r, 0.9, 1.4)))
    rr = sqrt(xx * xx + (yy - 25) * (yy - 25))             # rosetta a dodici petali nel suo cerchio
    an = mod(atan2(yy - 25, xx), 0.5236) - 0.2618
    fuori = abs(rr * sin(an)) - min(0.215 * rr, 0.9 * sqrt(max(0, 9.9 - rr)) + 0.1)
    rosa = max(h, 0.25 + 0.5 * (1 - smoothstep(fuori, -0.25, 0.25)) * smoothstep(rr, 2.4, 3.0) * (1 - smoothstep(rr, 9.3, 9.9)))
    rosa = max(rosa, 0.25 + 0.55 * (1 - smoothstep(rr, 1.5, 2.1)))
    rosa = max(rosa, 0.25 + 0.5 * (1 - smoothstep(abs(rr - 11), 0.4, 0.8)))
    h = mix(palma, rosa, step(50, y))
    return h, 1 - smoothstep(h, 0.26, 0.4)
f = fregio()
fibra = aniso_noise(scale=(60, 4), octaves=4, seed=2)
macchia = fbm(freq=4, octaves=5, seed=3)
w = weather(f.high, amount=0.35, seed=4)
av = mix("#d9c39a", "#f1e6cf", 0.55 * f.high + 0.3 * macchia + 0.15 * fibra)
material(relief=0.016, tile_size=0.3, base=surface(albedo=av, roughness=0.34 + 0.12 * fibra, metallic=0, height=f.high + 0.03 * fibra), layers=[
    layer("patina", surface(albedo="#8a6433", roughness=0.6), mask=0.5 * f.fondo + 0.25 * w.grime),
])
