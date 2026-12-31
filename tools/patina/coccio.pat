# Terracotta tornita a mano, 0.6 m: righe del tornio orizzontali, granelli chiari, macchie di cottura, polvere.
d = fine_detail(size=0.05, specks=0.7, pits=0.5, seed=301)
giri = aniso_noise(scale=(3, 90), octaves=3, gain=0.55, seed=302)
fumo = fbm(freq=3, octaves=6, gain=0.6, seed=303)
sali = fbm(freq=6, octaves=7, gain=0.65, seed=304)
h = 0.4 + 0.35 * giri + 0.25 * d.height
w = weather(h, amount=0.35, seed=305)
creta = palette(colors=[(0, "#b0693f"), (0.4, "#a55f39"), (0.7, "#bd7a4d"), (0.92, "#8f4f31")], size=0.3, seed=306)
material(relief=0.004, tile_size=0.6, base=surface(albedo=mix(mix(creta * (0.62 + 0.7 * d.tone) * (0.86 + 0.28 * giri), "#54382a", 0.45 * fumo.smoothstep(0.62, 0.85)), "#d3b592", 0.5 * sali.smoothstep(0.56, 0.78)) * (1 - 0.3 * w.grime), roughness=0.86 + 0.1 * d.tint, metallic=0, height=h))
