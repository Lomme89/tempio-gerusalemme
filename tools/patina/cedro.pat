# Travi e tavole di cedro, 2 m, venatura verticale.
b = planks(count=(8, 1), direction="y", joints=False, width_var=0.25, wear=0.2, seed=61)
w = wood_grain(uv=b.uv, id=b.id, ring_scale=9, ring_strength=0.6, fiber_scale=260, fiber_strength=0.45, splinters=0.2, knots=0.3, checks=0.2, seed=62)
own = tile_random(b.id, seed=63).value
col = ramp(w.grain, [(0, "#6b3d22"), (0.5, "#9a6238"), (1, "#bb8450")])
material(relief=0.012, tile_size=2, base=surface(albedo=col * (0.8 + 0.35 * own) * (1 - 0.55 * w.checks) * (1 - 0.75 * b.gap), roughness=0.48 + 0.32 * (1 - w.grain), metallic=0, height=0.7 * b.height + 0.3 * w.height * (1 - b.gap)))
