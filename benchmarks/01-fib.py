# Fibonacci recursivo: mide llamadas de funcion y recursion.
def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)

print("fib27=%d" % fib(27))
