# Fondo del canale di Ghihon, 2 m: ciottoli di calcare arrotondati dall'acqua, limo chiaro negli interstizi, un velo d'alga.
r = rocks(size=0.075, smallest=0.012, seed=401)
d = fine_detail(size=0.02, specks=0.5, pits=0.3, seed=402)
cloud = fbm(freq=3, octaves=6, gain=0.6, seed=403)
own = tile_random(r.id, seed=404).value
silt = palette(colors=["#a08a64", "#8f7a56", "#b19b73"], size=0.12, seed=405) * (0.6 + 0.8 * d.tone)
rock = palette(id=r.id, colors=["#cdbf9f", "#b3a27f", "#dcd0b4", "#9c8c70", "#c2a98a"], size=0.05, seed=406) * (0.6 + 0.6 * own)
alga = palette(colors=["#5d6338", "#6d6c42", "#4b5230"], size=0.1, seed=407)
velo = cloud.smoothstep(0.5, 0.72) * 0.55
material(relief=0.035, tile_size=2, base=surface(albedo=silt, roughness=0.9, metallic=0, height=0.25 + 0.15 * cloud + 0.04 * d.height), layers=[
    layer("ciottoli", surface(albedo=mix(rock * (0.7 + 0.6 * d.tone), alga, velo), roughness=0.75, height=r.height), height=height_max(covers=0.72, ragged=0.25)),
])
