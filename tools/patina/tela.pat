# Tela grezza di lana e capra, 0.2 m: filo grosso, irregolare, pelosa. Chiara: il colore lo dà il vertice.
v = weave(count=64, rows=52, width=0.86, across_width=0.95, rough=0.7, twist=0.6, fibres=10, hairs=0.7, seed=321)
own = tile_random(v.id, seed=322).value
sporco = fbm(freq=3, octaves=6, gain=0.6, seed=323)
material(relief=0.012, tile_size=0.2, base=surface(albedo=palette(id=v.id, colors=["#cdbb98", "#bfa982", "#d9cbad"], size=0.3, seed=324) * (0.5 + 0.7 * v.tone) * (0.82 + 0.3 * own) * (0.86 + 0.24 * sporco), roughness=0.96, metallic=0, height=v.height))
