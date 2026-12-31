# Lamina d'oro battuta sul legno, 1,5 m: martellatura leggera, giunte fra i fogli.
beat = worley(scale=30, seed=41)
wide = fbm(freq=4, octaves=4, seed=42)
soft = fbm(freq=22, octaves=4, seed=43)
hair = scratches(count=200, bundle_size=4, bundle_width=0.02, fan=5, length=(0.03, 0.2), width=0.0008, width_var=0.6, angle=0, angle_spread=360, depth=(0.05, 0.4), breakup=0.5, seed=44)
col  = palette(colors=["#f3c667", "#edbb58", "#f7d07a", "#e6af4c"], size=0.25, seed=45)
h    = 0.4 + 0.22 * beat.f1.clamp(0, 1) + 0.3 * wide + 0.08 * soft
material(relief=0.006, tile_size=1.5, base=surface(albedo=col, roughness=(0.2 + 0.16 * soft + 0.12 * hair).clamp(0.08, 1), metallic=1, height=h))
