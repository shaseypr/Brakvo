# Parseo: convertir 600000 enteros a texto y de vuelta a entero.
total = 0
for i in range(600000):
    s = str((i * 7919) % 1000000)
    total += int(s)
print("parse total=%d" % total)
