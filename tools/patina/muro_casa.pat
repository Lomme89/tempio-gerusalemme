# Muro delle case, 6 m: pietrame legato con fango, intonaco steso a mano e in parte caduto.
size = 0.028
m = masonry(style="rubble", count=(17, 24), length_var=0.7, wear=0.5, seed=471)
s = stone_faces(id=m.id, size=size, joint=0.007, layered=0.35, broken=0.4, rough=0.4, worn=0.3, proud=0.4, seed=472)
j = fill_joints(s.height, id=s.id, size=size, fill=0.68, smear=0.6, grain=0.0015, seed=473)
stone = palette(id=s.piece, colors=[(0, "#c4b08c"), (0.4, "#b39f7b"), (0.7, "#d0c0a0"), (0.9, "#a88f68")], size=0.08, seed=475)
mud   = palette(colors=["#bfa67c", "#b3986c", "#cab28a"], size=0.2, seed=476)
d = fine_detail(size=0.03, specks=0.55, pits=0.35, cracks=0.35, seed=461)
onda = fbm(freq=4, octaves=6, gain=0.55, seed=463)
caduto = fbm(freq=3, octaves=8, gain=0.58, seed=464)
crosta = caduto.smoothstep(0.345, 0.365)
bordo  = caduto.smoothstep(0.345, 0.45)
fango = palette(colors=["#cdb285", "#c0a273", "#d6bf96", "#c8ab7d"], size=0.4, seed=466)
hi = 0.60 + 0.10 * onda + 0.05 * d.height + 0.06 * bordo
w = weather(hi, amount=0.5, wear=0.5, run_length=0.25, seed=465)
material(relief=0.028, tile_size=6, base=surface(albedo=mix(mud * (0.6 + 0.8 * j.tone), mix(stone * (0.55 + 0.9 * s.tone), mud, 0.35 * j.film), j.stone), roughness=0.92, metallic=0, height=0.55 * j.height), layers=[
    layer("intonaco", surface(albedo=fango * (0.70 + 0.5 * d.tone) * (0.84 + 0.3 * onda), roughness=0.95, height=hi), mask=crosta, height=height_max(level=0.22, follow=0.2, fillet=0.03)),
    layer("sporco", surface(albedo="#92764d", roughness=0.97), mask=0.28 * w.grime + 0.30 * w.runs),
])
