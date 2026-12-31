# Calcare affiorante di Gerusalemme, 4 m: strati spezzati, facce scabre, patina grigia e ocra.
p = broken_plates(size=0.35, stretch=2.4, seed=411)
q = broken_plates(size=0.28, stretch=1.7, seed=412)
d = fine_detail(size=0.04, specks=0.7, pits=0.8, seed=413)
b = fbm(freq=4, octaves=8, gain=0.6, seed=414)
col = palette(colors=[(0, "#c9b896"), (0.35, "#b3a07c"), (0.6, "#d6c8a8"), (0.85, "#9d8f76"), (1, "#a78d62")], size=0.5, seed=415)
grigio = palette(colors=["#8b8471", "#7d7664", "#99907a"], size=0.2, seed=416)
material(relief=0.09, tile_size=4, base=surface(albedo=mix(col, grigio, b.smoothstep(0.5, 0.75) * 0.6) * (0.55 + 0.85 * d.tone) * (1 - 0.3 * d.pits), roughness=0.9, metallic=0, height=0.42 * p.height + 0.28 * q.height + 0.22 * b + 0.08 * d.height))
