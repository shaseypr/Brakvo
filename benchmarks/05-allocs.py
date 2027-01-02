# Asignaciones: 400000 mapas pequenos de dos claves, sumando sus campos.
total = 0
for i in range(400000):
    m = {"a": i, "b": i * 2}
    total += m["a"] + m["b"]
print("allocs total=%d" % total)
