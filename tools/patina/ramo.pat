# Legno grezzo stagionato, pali e rami scortecciati, 0.5 m, fibra verticale.
w = wood_grain(ring_scale=6, ring_strength=0.45, fiber_scale=240, fiber_strength=0.85, splinters=0.8, knots=0.35, knot_size=0.022, checks=0.6, direction="y", seed=331)
tono = fbm(freq=3, octaves=6, gain=0.6, seed=332)
col = mix(ramp(w.grain, [(0, "#54402d"), (0.5, "#856a4c"), (1, "#a98f6c")]), ramp(w.grain, [(0, "#5a5148"), (1, "#a59a88")]), tono.smoothstep(0.35, 0.7))
material(relief=0.012, tile_size=0.5, base=surface(albedo=col * (1 - 0.65 * w.checks) * (1 - 0.35 * w.knots), roughness=0.88, metallic=0, height=w.height))
