# Intonaco di fango e paglia steso a mano, 4 m: ondulato, screpolato, rappezzato, scolorito dal sole.
d = fine_detail(size=0.03, specks=0.55, pits=0.35, cracks=0.3, seed=61)
mano  = aniso_noise(scale=(10, 34), octaves=4, seed=62)
onda  = fbm(freq=3, octaves=6, gain=0.55, seed=63)
toppe = fbm(freq=2, octaves=7, gain=0.6, seed=64).smoothstep(0.5, 0.56)
h = 0.5 + 0.3 * onda + 0.1 * mano + 0.1 * d.height + 0.05 * toppe
w = weather(h, amount=0.5, wear=0.5, run_length=0.25, seed=65)
fango = palette(colors=["#c9ac7c", "#bd9d6b", "#d4bb90", "#c4a677"], size=0.3, seed=66)
material(relief=0.035, tile_size=4, base=surface(albedo=mix(fango, "#d9c7a4", 0.6 * toppe) * (0.72 + 0.5 * d.tone) * (0.86 + 0.28 * onda), roughness=0.95, metallic=0, height=h), layers=[
    layer("sporco", surface(albedo="#92764d", roughness=0.97), mask=0.35 * w.grime + 0.35 * w.runs),
])
