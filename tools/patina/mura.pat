# Mura della città, 7 m: grossi blocchi di calcare appena sbozzati, scaglie nei vuoti, terra e intemperie.
m = masonry(count=(6, 11), style="coursed", wear=0.62, mortar=0.15, uneven=0.45, gap=0.003, rounding=0.006, course_var=0.5, length_var=0.7, height_var=0.6, seed=91)
d = fine_detail(id=m.id, size=0.05, specks=0.5, pits=0.6, cracks=0.35, seed=92)
cloud = fbm(freq=3, octaves=7, gain=0.62, seed=93)
w = weather(m.height, id=m.id, amount=0.6, wear=0.5, run_length=0.2, seed=94)
stone = palette(id=m.id, colors=[(0, "#c9b48e"), (0.35, "#b7a17a"), (0.6, "#d6c5a3"), (0.8, "#a8926c"), (0.93, "#c2a57a")], size=0.12, seed=95)
material(relief=0.05, tile_size=7, base=surface(albedo=mix(stone * (0.55 + 0.9 * d.tone) * (0.8 + 0.4 * cloud), "#8d7551", 0.6 * m.gap), roughness=0.88 + 0.08 * d.tint, metallic=0, height=m.height + 0.12 * d.height + 0.08 * cloud), layers=[
    layer("terra", surface(albedo="#8c744f", roughness=0.96), mask=0.4 * w.grime + 0.25 * w.runs),
])
