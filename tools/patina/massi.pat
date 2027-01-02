# Massi della base delle mura e dei terrapieni, 8 m: pietre di campo enormi, appena sbozzate, zeppe nei vuoti.
size = 0.06
m = masonry(style="rubble", count=(8, 12), length_var=0.8, wear=0.45, seed=611)
s = stone_faces(id=m.id, size=size, joint=0.004, layered=0.3, broken=0.45, rough=0.6, worn=0.4, proud=0.6, seed=612)
j = fill_joints(s.height, id=s.id, size=size, fill=0.38, smear=0.35, grain=0.002, seed=613)
d = fine_detail(size=0.035, specks=0.6, pits=0.7, cracks=0.3, seed=614)
cloud = fbm(freq=3, octaves=7, gain=0.62, seed=615)
w = weather(j.height, id=s.id, amount=0.6, wear=0.4, run_length=0.12, seed=616)
stone = palette(id=s.piece, colors=[(0, "#cdbfa3"), (0.35, "#b5a88e"), (0.6, "#d9ccb2"), (0.85, "#a89b82")], size=0.35, seed=617)
mud = palette(colors=["#9a8765", "#8c7a5a", "#a8946f"], size=0.2, seed=618)
grigio = palette(colors=["#969080", "#878170"], size=0.3, seed=619)
material(relief=0.10, tile_size=8, base=surface(albedo=mix(mud * (0.5 + 0.7 * j.tone), mix(stone, grigio, 0.6 * cloud.smoothstep(0.48, 0.7)) * (0.6 + 0.75 * d.tone) * (0.82 + 0.36 * cloud), j.stone) * (0.42 + 0.58 * j.height.smoothstep(0.12, 0.36)) * (1 - 0.3 * w.grime), roughness=0.9, metallic=0, height=j.height + 0.05 * d.height))
