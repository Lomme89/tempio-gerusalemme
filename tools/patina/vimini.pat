# Intreccio di vimini, 0.3 m: montanti radi e trame fitte orizzontali.
v = weave(count=10, rows=30, width=0.55, across_width=1.02, rough=0.55, twist=0.1, fibres=9, hairs=0.12, seed=311)
d = fine_detail(id=v.id, size=0.03, specks=0.4, pits=0.4, seed=312)
own = tile_random(v.id, seed=313).value
col = palette(id=v.id, colors=[(0, "#a98350"), (0.35, "#8f6b3d"), (0.6, "#bd9a63"), (0.85, "#745230")], size=0.1, seed=314)
material(relief=0.03, tile_size=0.3, base=surface(albedo=col * (0.55 + 0.75 * v.tone) * (0.8 + 0.4 * own) * v.height.smoothstep(0.02, 0.45).clamp(0.12, 1), roughness=0.78, metallic=0, height=v.height * 0.9 + 0.1 * d.height))
