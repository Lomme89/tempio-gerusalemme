# Argilla e paglia di forni e pareti, 1 m: crepe di essiccazione, fili di paglia, ditate.

d = fine_detail(size=0.04, specks=0.6, pits=0.7, seed=342)
g = plants(habit="litter", count=900, size=0.035, leaf=0.0022, fullness=0.1, dead=1, seed=343)
onde = fbm(freq=5, octaves=6, gain=0.55, seed=344)
col = palette(colors=["#b08a5e", "#a27b50", "#bf9c70", "#936c45"], size=0.2, seed=345) * (0.55 + 0.9 * d.tone)
material(relief=0.014, tile_size=1, base=surface(albedo=mix(col, "#cdb27c", 0.7 * g.leaf), roughness=0.95, metallic=0, height=0.5 * onde + 0.2 * d.height + 0.1 * g.leaf))
