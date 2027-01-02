# Lista preasignada: llena 600000 celdas y luego las suma.
a = [0] * 600000
for i in range(600000):
    a[i] = (i * i) % 9973
total = 0
for i in range(600000):
    total += a[i]
print("arrays total=%d" % total)
