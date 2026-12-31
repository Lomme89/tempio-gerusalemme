# Selciato di una via di Giuda, 3 m: pietre di campo calcaree di misure diverse, consumate dai passi, terra battuta nei giunti.
size = 0.05
m = masonry(style="rubble", count=(13, 13), length_var=0.6, wear=0.8, seed=501)
s = stone_faces(id=m.id, size=size, joint=0.012, layered=0.15, broken=0.2, rough=0.25, worn=0.8, proud=0.35, seed=502)
j = fill_joints(s.height, id=s.id, size=size, fill=0.62, smear=0.5, grain=0.002, seed=503)
w = weather(j.height, id=s.id, amount=0.35, wear=0.5, run_length=0.05, seed=504)
cloud = fbm(freq=3, octaves=6, gain=0.6, seed=505)
stone = palette(id=s.piece, colors=[(0, "#cbbb99"), (0.35, "#b5a37f"), (0.6, "#d8caa9"), (0.85, "#a4937a"), (1, "#c0a884")], size=0.08, seed=506)
earth = palette(colors=["#a88a5e", "#977a51", "#b89a6c"], size=0.12, seed=507)
material(relief=0.045, tile_size=3, base=surface(albedo=mix(earth * (0.6 + 0.8 * j.tone), mix(stone * (0.55 + 0.9 * s.tone), earth, 0.30 * j.film + 0.22 * cloud), j.stone) * (1 - 0.2 * w.grime), roughness=0.86, metallic=0, height=j.height))
