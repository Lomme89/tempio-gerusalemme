# Lana di pecora, 0.36 m: ciocche arricciate e infeltrite, punte più chiare. Chiaro: il colore lo dà il vertice.
a = warp(aniso_noise(scale=(64, 16), seed=421), amount=0.055, freq=9)
b = warp(aniso_noise(scale=(190, 30), seed=425), amount=0.035, freq=16)
n = fbm(freq=14, octaves=6, gain=0.6, seed=422)
m = fbm(freq=60, octaves=4, gain=0.6, seed=423)
p = 0.5 * a + 0.3 * b + 0.2 * m
material(relief=0.011, tile_size=0.36, base=surface(albedo=rgb("#d8cfbd") * (0.60 + 0.62 * p) * (0.80 + 0.36 * n), roughness=0.95, metallic=0, height=p * 0.65 + 0.35 * n))
