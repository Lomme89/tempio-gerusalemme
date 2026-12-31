# Suolo d'inverno e primavera sui colli di Giudea, 5 m: erba bassa e fitta, terra bruna e calcare che affiora.
r = rocks(size=0.04, smallest=0.003, seed=181)
d = fine_detail(size=0.03, specks=0.6, pits=0.3, seed=182)
cloud = fbm(freq=4, octaves=6, gain=0.6, seed=183)
own = tile_random(r.id, seed=184).value
g = plants(habit="grass", count=5200, size=0.075, fullness=0.30, lean=0.6, dead=0.25, seed=185)
soil = palette(colors=["#8d7048", "#7d6440", "#9a8054"], size=0.15, seed=186) * (0.55 + 0.9 * d.tone)
rock = palette(id=r.id, colors=["#cfc2a2", "#bfae8a", "#d8ccb0"], size=0.05, seed=187) * (0.6 + 0.6 * own)
verde = palette(id=g.id, colors=["#76833f", "#67783a", "#8b914c", "#59692f", "#a39c5a"], size=0.02, seed=188)
material(relief=0.03, tile_size=5, base=surface(albedo=soil * (0.85 + 0.3 * cloud), roughness=0.95, metallic=0, height=0.45 + 0.12 * cloud + 0.05 * d.height), layers=[
    layer("sassi", surface(albedo=rock * (0.6 + 0.8 * d.tone), roughness=0.88, height=r.height), height=height_max(covers=0.12, ragged=0.4)),
    layer("erba", surface(albedo=verde, roughness=0.9, height=g.height), mask=(g.leaf * cloud.smoothstep(0.22, 0.40)).clamp(0, 1), height=add(thickness=0.10)),
])
