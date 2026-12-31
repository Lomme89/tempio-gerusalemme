# Pietra da macina, scabra e bucherellata, 0.5 m.
d = fine_detail(size=0.06, specks=0.8, pits=1.0, seed=351)
b = fbm(freq=6, octaves=8, gain=0.62, seed=352)
r = broken_plates(size=0.25, stretch=1.3, seed=353)
col = palette(colors=["#8d867a", "#7a746a", "#a29a8b", "#8f8069"], size=0.12, seed=354)
material(relief=0.02, tile_size=0.5, base=surface(albedo=col * (0.45 + 1.0 * d.tone) * (1 - 0.45 * d.pits), roughness=0.92, metallic=0, height=0.4 * b + 0.35 * r.height + 0.25 * d.height))
