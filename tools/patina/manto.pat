# Pelo raso, 0.3 m: peli fini pettinati in giù, a ciocche appena mosse; nessun intreccio. Chiaro: il colore lo dà il vertice.
a = aniso_noise(scale=(260, 9), seed=411)
b = aniso_noise(scale=(110, 7), seed=415)
c = aniso_noise(scale=(34, 5), seed=416)
p = warp(0.50 * a + 0.32 * b + 0.18 * c, amount=0.012, freq=5)
n = fbm(freq=6, octaves=6, gain=0.6, seed=412)
m = fbm(freq=30, octaves=4, gain=0.6, seed=413)
material(relief=0.004, tile_size=0.3, base=surface(albedo=rgb("#cbc2b4") * (0.62 + 0.62 * p) * (0.84 + 0.28 * n) * (0.88 + 0.22 * m), roughness=0.80, metallic=0, height=p * 0.75 + 0.25 * n))
