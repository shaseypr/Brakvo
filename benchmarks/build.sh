#!/bin/sh
# Construye los cuatro motores de la suite.
# Uso: sh benchmarks/build.sh
#
# Los binarios van a disco local (BRAKVO_BIN, por defecto $TMPDIR/brakvo-bench-bin),
# NO dentro del repo: si viven en una carpeta de red o FUSE, un binario de 18 MB
# tarda ~16 ms mas en arrancar solo por paginar el ejecutable, y eso ensucia el
# arranque medido. Con los binarios en disco local el arranque real del
# interprete es ~2 ms, no ~20 ms.
set -e
cd "$(dirname "$0")"
BIN="${BRAKVO_BIN:-${TMPDIR:-/tmp}/brakvo-bench-bin}"
mkdir -p "$BIN"
echo "binarios en: $BIN"
export PATH="$HOME/.cargo/bin:/usr/local/go/bin:$PATH"

echo "== Brakvo (CLI Go desde cli/) =="
( cd ../cli && CGO_ENABLED=0 go build -trimpath -o "$BIN/brakvo" . )

for f in 00-arranque 01-fib 02-loop 03-strings 04-arrays 05-allocs 06-parse; do
  echo "== $f =="
  "$BIN/brakvo" compilar "$f.brakvo" -o "$BIN/b-$f" >/dev/null
  go build -o "$BIN/g-$f" "$f.go"
  rustc -O -o "$BIN/r-$f" "$f.rs"
done

echo "== verificando que las cuatro salidas coinciden =="
for f in 01-fib 02-loop 03-strings 04-arrays 05-allocs 06-parse; do
  a=$("$BIN/brakvo" ejecutar "$f.brakvo")
  b=$("$BIN/b-$f")
  c=$("$BIN/g-$f")
  d=$("$BIN/r-$f")
  if [ "$a" = "$b" ] && [ "$a" = "$c" ] && [ "$a" = "$d" ]; then
    echo "  $f OK: $a"
  else
    echo "  $f DIFERENTE: int='$a' nat='$b' go='$c' rust='$d'"; exit 1
  fi
done
