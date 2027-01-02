# Concatenacion de texto: 20000 vueltas acumulando una linea interpolada.
s = ""
for i in range(20000):
    s = s + "linea " + str(i) + "\n"
print("strings largo=%d" % len(s))
