# Suolo dei colli di Giudea, 5 m: terra chiara, sassi di calcare, erba secca.
r = rocks(size=0.035, smallest=0.002, seed=81)
d = fine_detail(size=0.03, specks=0.6, pits=0.3, seed=82)
cloud = fbm(freq=4, octaves=6, gain=0.6, seed=83)
own = tile_random(r.id, seed=84).value
g = plants(habit="grass", count=1600, size=0.05, fullness=0.12, lean=0.6, dead=0.75, seed=85)
soil = palette(colors=["#b8945f", "#a98350", "#c4a472", "#9c7a4c"], size=0.15, seed=86) * (0.55 + 0.9 * d.tone)
rock = palette(id=r.id, colors=["#d3c19a", "#c4ae84", "#ddcfae"], size=0.05, seed=87) * (0.6 + 0.6 * own)
straw = palette(id=g.id, colors=["#c2a968", "#a89655", "#8b864a", "#d0ba7e"], size=0.02, seed=88)
material(relief=0.03, tile_size=5, base=surface(albedo=soil * (0.85 + 0.3 * cloud), roughness=0.95, metallic=0, height=0.45 + 0.12 * cloud + 0.05 * d.height), layers=[
    layer("sassi", surface(albedo=rock * (0.6 + 0.8 * d.tone), roughness=0.88, height=r.height), height=height_max(covers=0.38, ragged=0.4)),
    layer("erba", surface(albedo=straw, roughness=0.9, height=g.height), mask=(g.leaf * cloud.smoothstep(0.4, 0.55)).clamp(0, 1)),
])
