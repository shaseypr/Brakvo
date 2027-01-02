# Bucle aritmetico: suma de (i*3)%7 en 1..=1_000_000.
total = 0
for i in range(1, 1000001):
    total += (i * 3) % 7
print("loop=%d" % total)
