# Muri delle case, 4 m: pietrame legato con fango e malta di calce, intonaco terroso consumato.
size = 0.028
m = masonry(style="rubble", count=(11, 17), length_var=0.7, wear=0.5, seed=71)
s = stone_faces(id=m.id, size=size, joint=0.007, layered=0.35, broken=0.4, rough=0.4, worn=0.3, proud=0.4, seed=72)
j = fill_joints(s.height, id=s.id, size=size, fill=0.68, smear=0.6, grain=0.0015, seed=73)
w = weather(j.height, id=s.id, amount=0.3, wear=0.3, run_length=0.1, seed=74)
stone = palette(id=s.piece, colors=[(0, "#c4b08c"), (0.4, "#b39f7b"), (0.7, "#d0c0a0"), (0.9, "#a88f68")], size=0.08, seed=75)
mud   = palette(colors=["#bfa67c", "#b3986c", "#cab28a"], size=0.2, seed=76)
material(relief=0.028, tile_size=4, base=surface(albedo=mix(mud * (0.6 + 0.8 * j.tone), mix(stone * (0.55 + 0.9 * s.tone), mud, 0.35 * j.film), j.stone) * (1 - 0.25 * w.grime), roughness=0.92, metallic=0, height=j.height))
