# Lastricato dei cortili, 6 m: grandi lastre di calcare levigate dai passi, terra chiara nei giunti.
m = masonry(count=(5, 4), style="coursed", wear=0.4, mortar=0.35, uneven=0.3, gap=0.003, rounding=0.0015, course_var=0.4, length_var=0.6, height_var=0.3, seed=21)
d = fine_detail(id=m.id, size=0.025, specks=0.5, pits=0.45, cracks=0.3, seed=22)
cloud = fbm(freq=4, octaves=6, gain=0.6, seed=23)
w = weather(m.height, id=m.id, amount=0.45, wear=0.5, seed=24)
stone = palette(id=m.id, colors=[(0, "#cdbd9d"), (0.4, "#d8cbb0"), (0.7, "#bfab88"), (0.9, "#c7b08a")], size=0.15, seed=25)
material(relief=0.022, tile_size=6, base=surface(albedo=mix(stone * (0.65 + 0.7 * d.tone) * (0.88 + 0.24 * cloud), "#9a835e", 0.7 * m.gap), roughness=0.58 + 0.30 * d.tint, metallic=0, height=m.height + 0.06 * d.height + 0.05 * cloud), layers=[
    layer("polvere", surface(albedo="#b9a27a", roughness=0.95), mask=0.45 * w.grime),
    layer("levigato", surface(albedo="#e3d9c4", roughness=0.38), mask=0.3 * w.worn),
])
