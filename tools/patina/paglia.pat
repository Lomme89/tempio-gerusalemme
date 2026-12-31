# Paglia e frasche secche pestate, 0.8 m: migliaia di steli.
g = plants(habit="litter", count=5000, size=0.16, leaf=0.0065, fullness=0.25, dead=1, scale=(0.4, 1), seed=361)
own = tile_random(g.id, seed=363).value
col = palette(id=g.id, colors=[(0, "#e0c888"), (0.4, "#cdb06c"), (0.7, "#eedcab"), (0.9, "#a88a52")], size=0.05, seed=364)
material(relief=0.02, tile_size=0.8, base=surface(albedo=col * (0.5 + 0.7 * own) * (0.6 + 0.4 * g.height.smoothstep(0.0, 0.2)), roughness=0.9, metallic=0, height=g.height))
