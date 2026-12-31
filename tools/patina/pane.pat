# Pane azzimo cotto su pietra, 0.4 m: farina, bolle scure, crosta.
b = fbm(freq=9, octaves=7, gain=0.58, seed=371)
m = fbm(freq=5, octaves=6, gain=0.6, seed=372)
d = fine_detail(size=0.03, specks=0.6, pits=0.8, seed=373)
crosta = palette(colors=["#d2a96f", "#c79a5e", "#dcb982"], size=0.2, seed=374) * (0.7 + 0.55 * d.tone)
material(relief=0.016, tile_size=0.4, base=surface(albedo=mix(mix(crosta, "#7c4a24", m.smoothstep(0.55, 0.74)), "#3b2112", 0.85 * m.smoothstep(0.7, 0.86)), roughness=0.88, metallic=0, height=0.7 * b + 0.3 * d.height))
