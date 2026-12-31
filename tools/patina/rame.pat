# Rame fuso e brunito (1Re 7:45), 1,2 m: pelle di fusione appena mossa, lucidata a mano, ossido scuro nelle cavità.
flow = fbm(freq=5, octaves=5, seed=31)
hand = fbm(freq=16, octaves=4, seed=32)
hair = scratches(count=260, bundle_size=5, bundle_width=0.03, fan=6, length=(0.05, 0.3), width=0.0008, width_var=0.6, angle=0, angle_spread=360, depth=(0.05, 0.5), breakup=0.5, seed=33)
pits = scatter(count=420, size=0.004, scale=(0.3, 1), value=(0.3, 1), profile="dome", seed=34)
ox   = fbm(freq=4, octaves=6, gain=0.62, seed=35).smoothstep(0.48, 0.78)
col  = palette(colors=["#c8764a", "#b9683f", "#d28556", "#a85a35"], size=0.2, seed=36)
h    = (0.5 + 0.28 * flow + 0.16 * hand - 0.05 * hair - 0.35 * pits.height).clamp(0, 1)
material(relief=0.012, tile_size=1.2, base=surface(albedo=mix(col, "#5d3422", 0.22 * ox + 0.3 * pits.height), roughness=(0.16 + 0.24 * hand + 0.2 * ox + 0.12 * hair).clamp(0.1, 1), metallic=1, height=h))
