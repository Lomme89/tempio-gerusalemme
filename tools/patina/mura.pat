# Mura della città, 8 m: grossi blocchi di calcare sbozzati, corsi disuguali, scaglie nei vuoti, quasi senza calcina (WOL 1200001556).
size = 0.05
m = masonry(count=(6, 10), style="coursed", wear=0.55, mortar=0.2, uneven=0.75, gap=0.006, rounding=0.012, course_var=0.6, length_var=0.85, height_var=0.7, seed=91)
s = stone_faces(id=m.id, size=size, joint=0.004, layered=0.25, broken=0.35, rough=0.5, worn=0.35, proud=0.5, seed=92)
j = fill_joints(s.height, id=s.id, size=size, fill=0.42, smear=0.35, grain=0.002, seed=93)
d = fine_detail(size=0.03, specks=0.5, pits=0.6, cracks=0.3, seed=94)
cloud = fbm(freq=3, octaves=7, gain=0.62, seed=95)
w = weather(j.height, id=s.id, amount=0.5, wear=0.4, run_length=0.16, seed=96)
stone = palette(id=s.piece, colors=[(0, "#d8cbb0"), (0.3, "#c6b799"), (0.55, "#e2d8c2"), (0.75, "#b9ab90"), (0.9, "#d3bd96")], size=0.3, seed=97)
mud = palette(colors=["#a8946f", "#9a8765", "#b5a27e"], size=0.2, seed=98)
grigio = palette(colors=["#a39c8c", "#948d7c"], size=0.3, seed=99)
material(relief=0.07, tile_size=8, base=surface(albedo=mix(mud * (0.5 + 0.7 * j.tone), mix(stone, grigio, 0.5 * cloud.smoothstep(0.5, 0.72)) * (0.6 + 0.75 * d.tone) * (0.82 + 0.36 * cloud), j.stone) * (0.42 + 0.58 * j.height.smoothstep(0.12, 0.36)) * (1 - 0.28 * w.grime), roughness=0.88, metallic=0, height=j.height + 0.05 * d.height))
