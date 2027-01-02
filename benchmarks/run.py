#!/usr/bin/env python3
"""Mide la suite de benchmarks de Brakvo contra Go y Rust.

Metodo (igual para los cuatro motores):
  - misma maquina, mismo momento, un proceso por corrida;
  - 1 corrida de calentamiento que NO se cuenta;
  - N corridas medidas; se reporta la MEDIANA y el MINIMO en milisegundos;
  - la salida de cada programa se compara con la esperada: si no coincide,
    la corrida se marca FALLO y no se reporta tiempo.
Escribe resultados.json y la tabla en Markdown.
"""
import json, os, platform, shutil, statistics, subprocess, sys, tempfile, time

RAIZ = os.path.dirname(os.path.abspath(__file__))
# Binarios en disco local: en una carpeta de red un binario de 18 MB tarda
# ~16 ms mas en arrancar solo por paginar el ejecutable (ver LEEME.md).
BIN = os.environ.get("BRAKVO_BIN") or os.path.join(tempfile.gettempdir(), "brakvo-bench-bin")
CORRIDAS = int(os.environ.get("CORRIDAS", "9"))

# nombre: (esperado, descripcion)
PRUEBAS = [
    ("00-arranque", "", "arranque del proceso (main vacio)"),
    ("01-fib", "fib27=196418", "fibonacci recursivo fib(27)"),
    ("02-loop", "loop=3000000", "bucle aritmetico 1..=1_000_000 con (i*3)%7"),
    ("03-strings", "strings largo=228890", "20,000 concatenaciones de texto interpolado"),
    ("04-arrays", "arrays total=2991398610", "600,000 celdas: llenar y sumar"),
    ("05-allocs", "allocs total=239999400000", "400,000 mapas de 2 claves"),
    ("06-parse", "parse total=299978300000", "600,000 enteros texto->numero"),
]

MOTORES = [
    ("brakvo-int", "Brakvo interprete (brakvo ejecutar)", lambda n: [os.path.join(BIN, "brakvo"), "ejecutar", os.path.join(RAIZ, n + ".brakvo")]),
    ("brakvo-nat", "Brakvo compilado (brakvo compilar)", lambda n: [os.path.join(BIN, "b-" + n)]),
    ("go", "Go", lambda n: [os.path.join(BIN, "g-" + n)]),
    ("rust", "Rust", lambda n: [os.path.join(BIN, "r-" + n)]),
    # Python entra como rival interpretado directo: si el interprete de Brakvo
    # le gana en algo, esa es una victoria real del lenguaje. Se ejecuta el
    # .py con el mismo python3 del sistema, un proceso por corrida.
    ("python3", "Python", lambda n: [sys.executable or "python3", os.path.join(RAIZ, n + ".py")]),
]


def version(cmd):
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
        return (r.stdout + r.stderr).strip().splitlines()[0]
    except Exception as e:  # noqa: BLE001
        return "no disponible (%s)" % e


def cpu():
    try:
        with open("/proc/cpuinfo") as f:
            for l in f:
                if l.startswith("model name"):
                    return l.split(":", 1)[1].strip()
    except OSError:
        pass
    return platform.processor() or platform.machine()


def medir(cmd):
    subprocess.run(cmd, capture_output=True, timeout=600)  # calentamiento
    tiempos, salidas = [], []
    for _ in range(CORRIDAS):
        t0 = time.perf_counter()
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
        t1 = time.perf_counter()
        tiempos.append((t1 - t0) * 1000.0)
        salidas.append((r.stdout + r.stderr).strip())
    return tiempos, salidas


def main():
    datos = {
        "fecha": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "maquina": {
            "cpu": cpu(),
            "nucleos": os.cpu_count(),
            "ram_gb": round(os.sysconf("SC_PAGE_SIZE") * os.sysconf("SC_PHYS_PAGES") / 1e9, 1),
            "kernel": platform.release(),
            "distro": platform.platform(),
        },
        "herramientas": {
            "go": version(["go", "version"]),
            "rustc": version([os.path.expanduser("~/.cargo/bin/rustc"), "--version"]),
            "brakvo": version([os.path.join(BIN, "brakvo"), "--version"]),
            "python3": version([sys.executable or "python3", "--version"]),
        },
        "metodo": {
            "corridas_medidas": CORRIDAS,
            "calentamiento": 1,
            "estadistico": "mediana (y minimo) de tiempo de pared por proceso",
            "incluye_arranque": True,
        },
        "pruebas": {},
    }
    for nombre, esperado, desc in PRUEBAS:
        fila = {"descripcion": desc, "esperado": esperado, "motores": {}}
        for clave, etiqueta, cmd in MOTORES:
            cmd = cmd(nombre)
            if not os.path.exists(cmd[0]):
                fila["motores"][clave] = {"estado": "SIN_BINARIO"}
                continue
            tiempos, salidas = medir(cmd)
            ok = all(s == esperado for s in salidas)
            fila["motores"][clave] = {
                "estado": "OK" if ok else "FALLO_SALIDA",
                "mediana_ms": round(statistics.median(tiempos), 3),
                "minimo_ms": round(min(tiempos), 3),
                "corridas_ms": [round(t, 3) for t in tiempos],
                "salida": salidas[0][:200],
            }
        datos["pruebas"][nombre] = fila

    with open(os.path.join(RAIZ, "resultados.json"), "w") as f:
        json.dump(datos, f, indent=2, ensure_ascii=False)

    # tabla markdown (se guarda en resultados.md y se copia en BENCHMARKS.md)
    arranque = {k: datos["pruebas"]["00-arranque"]["motores"].get(k, {}).get("mediana_ms") for k, _, _ in MOTORES}
    lineas = []
    lineas.append("| Prueba | Brakvo intérprete | Python | Brakvo compilado | Go | Rust | intérp. / Go | intérp. / Python |")
    lineas.append("|---|---:|---:|---:|---:|---:|---:|---:|")
    for nombre, _, desc in PRUEBAS[1:]:
        m = datos["pruebas"][nombre]["motores"]
        def cel(k):
            v = m.get(k, {})
            if v.get("estado") != "OK":
                return v.get("estado", "?")
            return "%.1f" % v["mediana_ms"]
        bi, bg = m.get("brakvo-int", {}).get("mediana_ms"), m.get("go", {}).get("mediana_ms")
        bp = m.get("python3", {}).get("mediana_ms")
        ratio = "%.1fx" % (bi / bg) if bi and bg else "?"
        ratiopy = "%.2fx" % (bi / bp) if bi and bp else "?"
        lineas.append("| %s | %s | %s | %s | %s | %s | %s | %s |" % (nombre, cel("brakvo-int"), cel("python3"), cel("brakvo-nat"), cel("go"), cel("rust"), ratio, ratiopy))
    lineas.append("")
    lineas.append("Arranque del proceso (mediana, ms): " + " · ".join("%s %.2f" % (k, v) for k, v in arranque.items() if v))
    tabla = "\n".join(lineas)
    with open(os.path.join(RAIZ, "resultados.md"), "w") as f:
        f.write(tabla + "\n")
    print(tabla)


if __name__ == "__main__":
    main()
