# Pelo corto di capra e asino, 0.3 m: steli fitti pettinati in giù. Chiaro: il colore lo dà il vertice.
v = weave(count=90, rows=16, width=0.95, across_width=0.98, rough=1.0, twist=0.9, fibres=12, hairs=1.0, seed=411)
n = fbm(freq=6, octaves=6, gain=0.6, seed=412)
m = fbm(freq=40, octaves=4, gain=0.6, seed=413)
material(relief=0.006, tile_size=0.3, base=surface(albedo=palette(id=v.id, colors=["#cfc6b8", "#bdb3a4", "#ddd6ca"], size=0.4, seed=414) * (0.62 + 0.5 * v.tone) * (0.8 + 0.35 * n) * (0.85 + 0.3 * m), roughness=0.86, metallic=0, height=v.height * 0.6 + 0.4 * n))
